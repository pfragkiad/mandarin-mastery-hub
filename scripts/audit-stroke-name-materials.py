"""Join missing-name identities to preserved detailed and contextual references.

Produces offline JSON/CSV/Markdown only. Count-compatible source candidates,
regional labels and component membership never become validated runtime names.
Run the baseline generator first; requires hanzilib 0.0.12 and Node.
"""
import argparse
from collections import Counter, defaultdict
from contextlib import ExitStack
import csv
import gzip
import importlib.util
import io
import json
from pathlib import Path
import re
import tempfile
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'importer/data/stroke-names'
MATERIAL = SOURCE / 'materials'
RAW = MATERIAL / 'raw'
OUTPUT = ROOT / 'reports'
BASELINE = OUTPUT / 'missing-stroke-names-baseline.json'
spec = importlib.util.spec_from_file_location('stroke_sources', ROOT / 'scripts/audit-stroke-name-sources.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)


def load_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def options(name):
    # Normalize name typography only, never target/donor glyph identity or type.
    spelling = str.maketrans({'橫': '横', '豎': '竖', '鉤': '钩', '彎': '弯', '點': '点'})
    return {part.strip().translate(spelling).replace('点2', '点') for part in re.split(r'\|| / ', name)}


def compare(a, b):
    if len(a) != len(b):
        return {'status': 'different-count', 'indices': []}
    indices = [i + 1 for i, (left, right) in enumerate(zip(a, b)) if not options(left).intersection(options(right))]
    return {'status': 'conflicting-name-types' if indices else 'compatible-name-options', 'indices': indices}


def cns_tables():
    mapping = defaultdict(list)
    with zipfile.ZipFile(RAW / 'CNS-20261028-MapingTables.zip') as archive:
        for member in archive.namelist():
            if member.startswith('Unicode/') and member.endswith('.txt'):
                for line in archive.read(member).decode('utf-8-sig').splitlines():
                    parts = line.split('\t')
                    if len(parts) == 2 and re.fullmatch(r'[0-9A-Fa-f]{4,6}', parts[1]):
                        glyph = chr(int(parts[1], 16))
                        mapping[glyph].append({'cns': parts[0], 'mappingMember': member})
    with zipfile.ZipFile(RAW / 'CNS-20261028-Properties.zip') as archive:
        def table(member):
            return dict(line.split('\t', 1) for line in archive.read(member).decode('utf-8-sig').splitlines() if '\t' in line)
        sequences = table('CNS_strokes_sequence.txt')
        counts = table('CNS_stroke.txt')
        components = table('CNS_component.txt')
        references = table('CNS_component_ref.txt')
    output = {}
    for glyph, rows in mapping.items():
        output[glyph] = []
        for row in rows:
            key = row['cns']
            sequence = sequences.get(key)
            if not sequence and not components.get(key):
                continue
            ids = components.get(key, '').split(',') if components.get(key) else []
            output[glyph].append({**row, 'fiveClassSequence': sequence, 'sourceStrokeCount': counts.get(key),
                                  'componentIds': ids, 'componentReferences': {key: references.get(key) for key in ids},
                                  'detailNamesAvailable': False, 'region': 'Taiwan'})
    return output


def kvg_tables():
    name_definitions = defaultdict(list)
    for abbreviation, name, symbol in base.rows('strokes'):
        name_definitions[symbol].append(name)
    tree = ET.fromstring(gzip.decompress((RAW / 'kanjivg-20260714.xml.gz').read_bytes()))
    output = defaultdict(list)
    namespace = '{http://kanjivg.tagaini.net}'
    for character in tree:
        match = re.fullmatch(r'kvg:kanji_([0-9a-f]+)(.*)', character.attrib.get('id', ''))
        if not match:
            continue
        glyph = chr(int(match[1], 16))
        paths = [path for path in character.iter('path') if namespace + 'type' in path.attrib]
        raw_types = [path.attrib[namespace + 'type'] for path in paths]
        if not raw_types:
            continue
        names = []
        for value in raw_types:
            # Alphabetical suffixes are undocumented in KanjiVG; retain them and
            # do not invent a name for unknown numeric/alphabetic types.
            symbols = re.findall(r'[\u31c0-\u31ef]', value)
            names.append(sorted({name for symbol in symbols for name in name_definitions[symbol]}))
        output[glyph].append({'id': character.attrib['id'], 'variant': match[2] or None,
                              'strokeTypes': raw_types, 'namesFromTypeDefinitions': names,
                              'region': 'Japan', 'strokeCount': len(paths), 'sameGeometryBinding': False})
    return output


def build():
    from hanzilib.characterlookup import CharacterLookup
    from hanzilib.dbconnector import getDBConnector
    from hanzilib.exception import NoInformationError
    from importlib.metadata import version
    from pypdf import PdfReader
    assert version('hanzilib') == base.VERSION
    base.verify()
    acquisition = load_json(MATERIAL / 'manifest.json')
    assert acquisition['planSha256'] == base.sha((MATERIAL / 'sources.json').read_bytes())
    assert acquisition['summary']['unavailable'] == 0, 'Complete the acquired collection before final audit'
    material_verification = []
    for row in acquisition['resources']:
        data = (MATERIAL / row['file']).read_bytes()
        assert base.sha(data) == row['sha256'], row['id']
        item = {'id': row['id'], 'file': row['file'], 'sha256': row['sha256'], 'bytes': len(data)}
        if row['file'].endswith('.pdf'):
            item['pdfPages'] = len(PdfReader(io.BytesIO(data)).pages)
        if row['file'].endswith('snapshot.zip'):
            with zipfile.ZipFile(io.BytesIO(data)) as archive:
                manifest = json.loads(archive.read('snapshot-manifest.json'))
                for member, evidence in manifest['files'].items():
                    assert base.sha(archive.read(member)) == evidence['sha256'], member
                item['verifiedOriginalMembers'] = len(manifest['files'])
                item['originalSourceBaseUrl'] = manifest['base_url']
        material_verification.append(item)
    baseline = load_json(BASELINE)
    for row in baseline['inputs']:
        assert base.sha((ROOT / row['path']).read_bytes()) == row['sha256'], row['path']
    for row in baseline['glyphs']:
        if row['geometry']:
            assert base.sha((ROOT / row['geometry']['path']).read_bytes()) == row['geometry']['sha256'], row['glyph']
    glyphs = {row['glyph']: row for row in baseline['glyphs']}
    target_glyphs = set(baseline['targets'])
    cns, kvg = cns_tables(), kvg_tables()
    mmh = {row['character']: row for row in map(json.loads, (RAW / 'makemeahanzi-dictionary.txt').read_text(encoding='utf-8').splitlines())}
    enrichment_manifest = load_json(ROOT / 'public/data/character-enrichment/manifest.json')
    assert base.sha((RAW / 'makemeahanzi-dictionary.txt').read_bytes()) == enrichment_manifest['sources']['dictionary']['sha256']
    historical = defaultdict(list)
    definitions = {abbreviation: name for abbreviation, name, symbol in csv.reader(
        line for line in (RAW / 'cjklib-strokes.csv').read_text(encoding='utf-8').splitlines() if line and not line.startswith('#'))}
    for row in csv.reader(line for line in (RAW / 'cjklib-strokeorder.csv').read_text(encoding='utf-8').splitlines() if line and not line.startswith('#')):
        historical[row[0]].append({'glyph': int(row[2]), 'flags': row[3], 'sequence': row[1],
                                   'names': [definitions[code] for code in row[1].replace(' ', '-').split('-')],
                                   'binding': 'historical-source-glyph-only; not cross-version-equivalent'})
    with tempfile.TemporaryDirectory(prefix='stroke-material-audit-') as temporary, ExitStack() as cleanup:
        directory = Path(temporary)
        npm = base.node_names(directory)
        connector = getDBConnector('sqlite:///:memory:')
        base.database(connector.connection.connection.driver_connection)
        lookup = CharacterLookup('C', dbConnectInst=connector)
        cleanup.callback(lookup.db.engine.dispose)
        cleanup.callback(lookup.db.connection.close)
        orders = lookup.getStrokeOrderAbbrevDict()
        explicit = {(row[0], int(row[2])): row for row in base.rows('strokeorder')}
        names = {row[0]: row[1] for row in base.rows('strokes')}
        print(f'Loaded source tables and {len(orders)} glyph-qualified sequences.', flush=True)
        records = []
        for glyph in sorted(target_glyphs, key=ord):
            current = glyphs[glyph]
            count = current['geometry']['strokeCount'] if current['geometry'] else None
            candidates = []
            for source, table in [('cnchar-order', npm['simple']), ('cnchar-trad', npm['traditional'])]:
                sequence = table.get(glyph)
                if sequence:
                    candidates.append({'source': source, 'evidence': 'exact-whole-character-table', 'names': sequence,
                                       'countMatches': len(sequence) == count if count is not None else None,
                                       'hasNameAlternatives': any('|' in name for name in sequence)})
            try:
                selected = lookup.getDefaultGlyph(glyph)
            except NoInformationError:
                selected = None
            sequence = orders.get((glyph, selected))
            if sequence:
                sequence_names = [names[code] for code in sequence.replace(' ', '-').split('-')]
                candidates.append({'source': 'hanzilib', 'glyph': selected, 'locale': 'C',
                                   'evidence': 'exact-whole-glyph-table' if (glyph, selected) in explicit else 'component-derived',
                                   'sequence': sequence, 'names': sequence_names,
                                   'countMatches': len(sequence_names) == count if count is not None else None,
                                   'hasNameAlternatives': False})
            comparisons = []
            comparable = [candidate for candidate in candidates if candidate['countMatches']]
            for i, candidate in enumerate(comparable):
                for other in comparable[i + 1:]:
                    comparisons.append({'sources': [candidate['source'], other['source']], **compare(candidate['names'], other['names']),
                                        'independentCertification': False})
            occurrence_candidates = []
            evidence = current.get('occurrenceEvidence')
            if evidence and evidence['validated']:
                for group in evidence['groups']:
                    donor = glyphs.get(group['glyph'])
                    if not donor or donor['current']['status'] != 'recorded' or not donor['geometry']:
                        continue
                    sequence_names = donor['current']['sequence']
                    if len(sequence_names) != len(group['strokeIndices']):
                        continue
                    donor_checksum_matches = group.get('standaloneGeometryChecksum') == donor['geometry']['sha256']
                    occurrence_candidates.append({'donor': group['glyph'], 'path': group['path'], 'strokeIndices': group['strokeIndices'],
                                                  'donorGeometrySha256': donor['geometry']['sha256'],
                                                  'donorChecksumMatches': donor_checksum_matches,
                                                  'standaloneFit': group['standaloneFit'],
                                                  'sourceStandaloneReuseAllowed': group['standaloneReuseAllowed'],
                                                  'names': sequence_names, 'nameTransferValidated': False})
            exact = [candidate for candidate in comparable if candidate['evidence'] != 'component-derived']
            if count is None:
                disposition = 'no-current-outline'
            elif current['current']['status'] == 'count-mismatch':
                disposition = 'current-sequence-count-conflict'
            elif current['current']['status'] == 'recorded-alternatives':
                disposition = 'existing-recorded-alternatives'
            elif current['current']['status'] == 'derived-unverified':
                disposition = 'existing-unverified-derivation'
            elif exact:
                disposition = 'exact-table-candidate'
            elif comparable:
                disposition = 'component-derived-candidate'
            elif occurrence_candidates:
                disposition = 'mapped-component-review-candidate'
            elif kvg.get(glyph):
                disposition = 'regional-label-reference-only'
            elif cns.get(glyph):
                disposition = 'five-class-reference-only'
            else:
                disposition = 'no-reference-found'
            regional = [{**entry, 'countMatches': entry['strokeCount'] == count if count is not None else None}
                        for entry in kvg.get(glyph, [])]
            taiwan = [{**entry, 'countMatches': len(entry['fiveClassSequence']) == count if count is not None and entry['fiveClassSequence'] else None}
                      for entry in cns.get(glyph, [])]
            source_mmh = mmh.get(glyph)
            records.append({'glyph': glyph, 'codePoint': current['codePoint'], 'recordIds': current['recordIds'],
                            'familySelections': current['familySelections'], 'current': current['current'], 'geometry': current['geometry'],
                            'disposition': disposition, 'candidates': candidates, 'sourceComparisons': comparisons,
                            'historicalCjklibRows': historical.get(glyph, []),
                            'hanzilibDecompositionEntries': lookup.getDecompositionEntries(glyph, selected) if selected is not None else [],
                            'kanjiVG': regional, 'cns': taiwan,
                            'makeMeAHanzi': {'decomposition': source_mmh.get('decomposition'), 'matches': source_mmh.get('matches')} if source_mmh else None,
                            'occurrenceCandidates': occurrence_candidates,
                            'occurrenceMappingValidated': bool(evidence and evidence['validated']),
                            'ownerApprovedNameTransfer': False})
    for row in records:
        for candidate in row['candidates']:
            if row['current']['sequence'] and candidate['countMatches']:
                candidate['comparedWithCurrentNames'] = compare(candidate['names'], row['current']['sequence'])
    counts = dict(Counter(row['disposition'] for row in records))
    source_coverage = {}
    for source in ['cnchar-order', 'cnchar-trad', 'hanzilib']:
        entries = [candidate for row in records for candidate in row['candidates'] if candidate['source'] == source]
        source_coverage[source] = {'available': len(entries), 'countMatches': sum(entry['countMatches'] is True for entry in entries),
                                   'countMismatches': sum(entry['countMatches'] is False for entry in entries)}
    summary = {'baseline': baseline['counts'], 'dispositions': counts, 'detailedSourceCoverageOfTargets': source_coverage,
               'targetsWithCrossSourceNameConflicts': sum(any(c['status'] == 'conflicting-name-types' for c in row['sourceComparisons']) for row in records),
               'targetsWithCNSReference': sum(bool(row['cns']) for row in records),
               'targetsWithKanjiVGReference': sum(bool(row['kanjiVG']) for row in records),
               'targetsWithCountCompatibleKanjiVGReference': sum(any(k['countMatches'] for k in row['kanjiVG']) for row in records),
               'targetsWithMappedDonorCandidates': sum(bool(row['occurrenceCandidates']) for row in records),
               'rawDownloads': acquisition['summary']}
    family_issues = [row for row in baseline['familySelections'] if row['sourceStatus'] != 'recorded' or not row['geometryAvailable'] or row['countMatches'] is False]
    return {'format': 'missing-stroke-name-material-audit', 'date': '2026-12-14',
            'scope': baseline['scope'], 'summary': summary,
            'bindings': {'baselineSha256': base.sha(BASELINE.read_bytes()),
                         'acquisitionManifestSha256': base.sha((MATERIAL / 'manifest.json').read_bytes()),
                         'nameSourcesManifestSha256': base.sha((SOURCE / 'manifest.json').read_bytes())},
            'limits': ['Count agreement does not validate shape, order or names.', 'CNS five-class sequences cannot resolve detailed names.',
                       'KanjiVG uses Japanese conventions; its labels are not Hanzi Writer bindings.',
                       'hanzilib and cjklib share source lineage.', 'Component membership and source standalone-fit flags are not name-transfer approval.',
                       'Downloading a reference does not independently certify its content; no runtime changes or owner approvals were made.'],
            'materialVerification': material_verification,
            'familySelectionIssues': family_issues, 'records': records}


def render_csv(audit):
    output = io.StringIO(newline='')
    writer = csv.writer(output, lineterminator='\n')
    writer.writerow(['record_id', 'glyph', 'code_point', 'disposition', 'current_name_status', 'geometry_strokes',
                     'count_compatible_detailed_sources', 'count_mismatched_sources', 'cross_source_name_conflict',
                     'mapped_component_candidates', 'cns_reference', 'kanjivg_reference'])
    for row in audit['records']:
        for identity in row['recordIds'] + row['familySelections']:
            writer.writerow([identity, row['glyph'], row['codePoint'], row['disposition'], row['current']['status'],
                             row['geometry']['strokeCount'] if row['geometry'] else '',
                             ';'.join(c['source'] + ':' + c['evidence'] for c in row['candidates'] if c['countMatches']),
                             ';'.join(c['source'] for c in row['candidates'] if c['countMatches'] is False),
                             any(c['status'] == 'conflicting-name-types' for c in row['sourceComparisons']),
                             len(row['occurrenceCandidates']), bool(row['cns']), bool(row['kanjiVG'])])
    return output.getvalue()


def render_markdown(audit):
    summary = audit['summary']
    counts = summary['baseline']
    dispositions = summary['dispositions']
    pdfs = [row for row in audit['materialVerification'] if 'pdfPages' in row]
    originals = sum(row.get('verifiedOriginalMembers', 0) for row in audit['materialVerification'])
    rows = [
        '# Missing stroke names: material collection and audit', '',
        'Completed source collection and offline audit, 2026-12-14. No runtime names, catalogue records, '
        'pronunciation, IDS, geometry or owner approvals were changed.', '',
        f"Downloaded **{summary['rawDownloads']['downloaded']} selected resources**, "
        f"**{summary['rawDownloads']['bytes']:,} bytes** ({summary['rawDownloads']['bytes'] / 1024**2:.1f} MiB). "
        f"All downloads have byte/checksum verification; {len(pdfs)} PDFs were opened and counted, and "
        f"all {originals:,} original files inside the three Taiwan manual snapshots passed their individual checksums.", '',
        '## Scope and current gaps', '',
        f"The baseline uses the actual shared library/name adapters for all **{counts['rawRecords']:,} raw records** "
        '(9,575 Characters, 1,843 Components, 214 Radicals), plus **303 family-qualified form selections**. '
        f"It preserves raw tuples, row positions, visibility and identities across **{counts['uniqueGlyphs']:,} exact glyphs**. "
        'Pure component rows excluded from the visible Characters tab remain in this raw-record audit.', '',
        f"**{counts['targets']:,} glyphs / {counts['rawRecordsInTargets']:,} raw records** need gap or uncertainty review: "
        '2,705 Character rows, 523 Component rows and 20 Radical rows. The selected scope includes '
        'missing names, rejected count mismatches, unverified derivations, alternatives and absent outlines.', '',
        '| Current exact-glyph name status | Glyphs |', '| --- | ---: |',
    ]
    rows += [f'| {key} | {value:,} |' for key, value in counts['currentNameStatus'].items()]
    rows += ['', '**24 glyphs have no current outline.** This overlaps the name-status counts; two of those '
             'already have recorded names. Missing geometry is not evidence that no stroke-name reference exists.', '',
             '## Findings by next review action', '',
             'These categories are mutually exclusive. Every candidate remains offline and unapproved.', '',
             '| Disposition | Glyphs | Meaning |', '| --- | ---: | --- |']
    explanations = {
        'exact-table-candidate': 'A detailed exact-character/glyph table has the same count; verify shape and order before binding.',
        'component-derived-candidate': 'hanzilib can assemble a count-compatible sequence; contextual stroke changes remain unverified.',
        'mapped-component-review-candidate': 'Current validated occurrence groups have recorded donor-name candidates; transfer is not validated.',
        'regional-label-reference-only': 'KanjiVG has Japanese per-path labels, but no qualifying whole-character naming candidate.',
        'five-class-reference-only': 'CNS provides broad stroke classes/context, not the detailed missing names.',
        'current-sequence-count-conflict': 'Existing names disagree with the actual current outline count; do not align by index.',
        'existing-unverified-derivation': 'The current form source already marks the names as derived.',
        'existing-recorded-alternatives': 'The source records alternatives; preserve that ambiguity.',
        'no-current-outline': 'References can be collected, but there is no current geometry to bind them to.',
        'no-reference-found': 'No naming candidate or contextual reference was identified in this collection.',
    }
    rows += [f'| {key} | {dispositions.get(key, 0):,} | {value} |' for key, value in explanations.items()]
    rows += ['', '## Source coverage of the selected targets', '',
             '| Detailed naming source | Sequence available | Count agrees | Count disagrees |', '| --- | ---: | ---: | ---: |']
    rows += [f"| {key} | {value['available']:,} | {value['countMatches']:,} | {value['countMismatches']:,} |"
             for key, value in summary['detailedSourceCoverageOfTargets'].items()]
    rows += ['', 'These columns overlap across sources; unknown counts for missing outlines are neither matches nor mismatches. '
             'The original broad library audit remains [available separately](stroke-name-sources.md).', '',
             f"**{summary['targetsWithCrossSourceNameConflicts']:,} targets have cross-source name-type disagreements** "
             'among count-compatible sequences, even after explicitly limited name-typography comparison and '
             'preserving source alternatives. This is a review queue, not proof that one source is wrong. '
             'cjklib/hanzilib share a lineage and cannot count as two independent confirmations.', '',
             f"CNS has exact encoded references for **{summary['targetsWithCNSReference']:,}** targets. Its five values "
             'represent horizontal, vertical, left-falling, dot and turning categories; value 5 does not identify 横撇. '
             'All CNS identifiers, duplicate mappings, component IDs and PUA references remain explicit.', '',
             f"KanjiVG has per-path type references for **{summary['targetsWithKanjiVGReference']:,}** targets; "
             f"**{summary['targetsWithCountCompatibleKanjiVGReference']:,}** have a count-compatible entry. "
             'Japanese stroke types/order cannot be attached to Hanzi Writer by count alone.', '',
             f"**{summary['targetsWithMappedDonorCandidates']:,}** targets have at least one current recorded component donor "
             'candidate through validated occurrence groups. Tree/geometry checksums, exact paths, stroke indices, donor '
             'checksums and original standalone-fit flags are retained. Even a source fit flag does not establish '
             'a conventional name transfer or owner approval.', '',
             f"**{len(audit['familySelectionIssues'])} family-qualified selections** have missing/unverified/ambiguous names, "
             'a count conflict or no outline; the JSON retains each exact family and form key separately.', '',
             '## Concrete cases', '',
             '- **鱻:** no exact cnchar entry, including Traditional. hanzilib derives 33 strokes but calls strokes '
             '2, 13 and 24 横鉤. CNS agrees on 33 broad classes but cannot settle the detailed type. The three '
             '魚 occurrences have valid current bindings and matching donor checksums; all three still record '
             '`fit-not-established` / standalone reuse false. Their reviewed 魚 names provide 横撇 review candidates, not approvals.',
             '- **木 / 林 / 村 / 森:** the Python source has a specific 木[1] ending in 點 and uses it in 林/村, '
             'but its 森 decomposition omits that variant and derives 捺 for the lower-left final stroke. '
             'The [earlier API comparison](stroke-name-source-audit.json) preserves these complete sequences.',
             '- **棻、濛、皙、脩:** the current ordinary-character name tables each have one fewer stroke than the '
             'Hanzi Writer file. **禸** is an additional exact-form count conflict: four recorded names against '
             'five outline strokes. It is rejected by the form adapter and must not be reported as a missing source entry.',
             '- **莊 and related forms:** count-compatible Japanese labels can remain available as comparison '
             'even when a Chinese sequence has a different count. This does not authorize replacing Chinese geometry or labels.', '',
             '## Collected material and evidence limits', '',
             'The collection includes the pinned cnchar/order/Traditional packages, a full hanzilib release, '
             'historical cjklib naming/variant tables, the exact Make Me a Hanzi dictionary used by existing '
             'enrichment, Unicode 17 stroke terminology, Mainland stroke/component documents, Hong Kong '
             'component/teaching references, Taiwan manuals/name charts, the 20261028 CNS property/mapping '
             'release and KanjiVG r20260714. Unrelated fonts, speech binaries and other-language curricula '
             'are outside this bounded missing-name collection.', '',
             'The downloaded GF 3002-1999 and GF 3003-1999 files are **eight-page excerpts**, not complete '
             '20,902-character databases. GF 2001-2001 addresses turning-stroke classification in its stated '
             'printed-form context; GF 0014-2009 supplies component/naming context, not arbitrary occurrence '
             'stroke bindings. The 1997 stroke-order document is historical alongside GF 0023-2020. '
             'Taiwan teaching terminology, CNS sorting classes and Japanese path types retain their own scopes.', '',
             'Mirrors and archival packaging are labeled in the acquisition manifest. Download success and '
             'official hosting do not constitute independent linguistic review or a blanket redistribution licence. '
             'Original notices and the manuals’ individual URL/checksum manifests are preserved.', '',
             '| Download | Original bytes | PDF pages / verified snapshot members |', '| --- | ---: | --- |']
    for item in audit['materialVerification']:
        verification = f"{item['pdfPages']} pages" if 'pdfPages' in item else f"{item['verifiedOriginalMembers']:,} members" if 'verifiedOriginalMembers' in item else 'SHA-256 verified'
        rows.append(f"| [{item['id']}](../importer/data/stroke-names/materials/{item['file']}) | {item['bytes']:,} | {verification} |")
    rows += ['', '## Recommended stable policy', '',
             '1. Keep reviewed exact-form names and their provenance first.',
             '2. Expand exact Traditional naming lookup before using geometry estimates. Preserve source alternatives.',
             '3. Bind any supplementary exact sequence only after checking actual Hanzi Writer count, order and shape. '
             'Keep all conflicting source candidates in the review record.',
             '4. Treat component-derived sequences and donor transfers as a separate review tier, retaining exact '
             'glyph variants and occurrence scope. Approvals must be explicit and checksum-bound.',
             '5. Keep correct animation with an unavailable name when support is insufficient. A broad CNS class '
             'or geometry estimate must not be presented as a recorded detailed name.', '',
             '## Artifacts and regeneration', '',
             '- [Full per-glyph audit JSON](missing-stroke-names.json): every selected exact glyph, candidate names, '
             'conflicts, geometry bindings, component context and family issues.',
             '- [Per-record CSV](missing-stroke-names.csv): exact library IDs and family audit keys for filtering/review.',
             '- [Complete baseline JSON](missing-stroke-names-baseline.json): raw tuples/order/visibility and actual current adapters.',
             '- [Source guide](../importer/data/stroke-names/README.md), '
             '[download plan](../importer/data/stroke-names/materials/sources.json), '
             '[acquisition manifest](../importer/data/stroke-names/materials/manifest.json).', '',
             'Large original downloads are present locally under the documented Git-ignored `materials/raw/` directory; '
             'the checked-in plan and manifests provide exact recovery and verification. None are deployed or loaded by the app.', '',
             'Use Node plus an isolated Python environment containing `hanzilib==0.0.12`, SQLAlchemy and '
             '`pypdf[crypto]==7.4.0`. From the repository root:', '', '```text',
             'python scripts/acquire-stroke-name-materials.py --download',
             'node scripts/audit-missing-stroke-names.mjs --write',
             'python scripts/audit-stroke-name-materials.py --write',
             'python scripts/acquire-stroke-name-materials.py --check',
             'node scripts/audit-missing-stroke-names.mjs --check',
             'python scripts/audit-stroke-name-materials.py --check', '```', '',
             'Only acquisition needs network access. The final check verifies source archives, original snapshot '
             'members, current catalogue/code inputs, every current geometry checksum and all generated report bytes.']
    return '\n'.join(rows) + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    audit = build()
    outputs = {'missing-stroke-names.json': json.dumps(audit, ensure_ascii=False, separators=(',', ':')) + '\n',
               'missing-stroke-names.csv': render_csv(audit),
               'missing-stroke-names.md': render_markdown(audit)}
    for name, value in outputs.items():
        path = OUTPUT / name
        if args.write:
            path.write_text(value, encoding='utf-8', newline='')
        else:
            assert path.read_text(encoding='utf-8') == value, f'Stale report: {name}'
    print(json.dumps(audit['summary'], ensure_ascii=False, indent=2))
