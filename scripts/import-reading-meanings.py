#!/usr/bin/env python3
"""Apply the source-reviewed multi-reading audit without changing imported glyph rows.

The review binds every explicitly multi-reading Characters tuple, including unresolved
cases, to exact source snapshots. It is an editorial mapping, never an automatic split
of a combined English definition. Run with --write or --check from the repository root.
"""
import argparse
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
INPUT = Path('importer/data/character-readings')
CATALOG = Path('public/data/catalog.json')
AUDIT = Path('reports/character-reading-meanings-audit.json')
REPORT = Path('reports/character-reading-meanings-audit.md')
ADDITIONS_AUDIT = Path('reports/catalogue-pronunciation-additions.json')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def numbered(reading):
    """Compare exact tones; only Unicode composition and case are normalized."""
    marks = {'\u0304': '1', '\u0301': '2', '\u030c': '3', '\u0300': '4'}
    tone = '5'
    base = ''
    for char in unicodedata.normalize('NFD', reading.lower()):
        if char in marks:
            tone = marks[char]
        elif char == '\u0308':
            base = base[:-1] + 'u:'
        else:
            base += char
    return base + tone


def attests_reading(line, reading):
    """Exact headword or an explicit pronunciation notice, including lists.
    Ordinary bracketed references to words/variants never attest a glyph reading.
    This verifies the reading only; each notice retains its separately reviewed
    regional, compound or sense scope in the authored augmentation.
    """
    target = numbered(reading)
    head = re.match(r'^\S+ \S+ \[([A-Za-z:]+[1-5])\]', line)
    if head and head[1].lower() == target:
        return True
    notes = re.finditer(r'(?:Taiwan pr\.|also pr\.|colloquial pr\.|commonly pr\.|old pr\.|ancient pr\.|(?:often|usually|sometimes|commonly) pronounced)\s*'
                        r'((?:\[[A-Za-z:]+[1-5]\](?:(?:,\s*|\s+or\s+))?)+)', line, re.I)
    return any(target in [part.lower() for part in re.findall(r'\[([A-Za-z:]+[1-5])\]', note[1])]
               for note in notes)


def build(root=ROOT):
    review_bytes = (root / INPUT / 'review.json').read_bytes()
    review = json.loads(review_bytes)
    manifest = json.loads((root / INPUT / 'manifest.json').read_bytes())
    require(review['schemaVersion'] == manifest['schemaVersion'] == 1, 'unknown review/source schema')
    require(digest(review_bytes) == manifest['reviewSha256'], 'review checksum changed; review changes explicitly')
    for key, source in manifest['sources'].items():
        raw = (root / source['path']).read_bytes()
        require(digest(raw) == source['sha256'], f'{key}: source bytes changed')
        if 'sourceBytesSha256' in source:
            original = gzip.decompress(raw) if source['path'].endswith('.gz') else raw
            require(digest(original) == source['sourceBytesSha256'], f'{key}: original source bytes changed')

    character_bytes = (root / 'public/data/characters.json').read_bytes()
    rows = json.loads(character_bytes)['characters']
    raw = (root / CATALOG).read_bytes()
    catalog = json.loads(raw)
    # Later source-bound batches may retain several readings with an unpartitioned
    # character gloss. Their source primary is independent of editorial sense review.
    # Exempt only exact tuples; every pre-existing reviewed row remains mandatory.
    def unpartitioned_addition(row):
        addition = catalog.get('characterAdditions', {}).get('records', {}).get(row[0], {})
        return (catalog.get('characterAdditions', {}).get('schemaVersion') == 1
                and addition.get('recordedRow') == row and not addition.get('readings')
                and addition.get('primaryReading') in [value.strip() for value in row[1].split('/')]
                and row[0] not in review['entries'])
    multi = {row[0]: row for row in rows if len([part for part in row[1].split('/') if part.strip()]) > 1
             and not unpartitioned_addition(row)}
    # Missing readings require an explicit exact-tuple revision; never discover or
    # attach dictionary polyphones automatically to other single-reading rows.
    additions = {glyph: item['recorded'] for glyph, item in review['entries'].items()
                 if glyph not in multi and item.get('readingRevision')}
    require(set(multi) | set(additions) == set(review['entries']), 'multi-reading inventory changed; audit every added/removed record')
    for glyph, recorded in additions.items():
        require(next((row for row in rows if row[0] == glyph), None) == recorded,
                f'{glyph}: exact imported tuple changed; re-review required')
    multi.update(additions)
    source = manifest['sources']['cc-cedict']
    cedict = gzip.decompress((root / source['path']).read_bytes()).decode('utf-8')
    evidence = {glyph: [] for glyph in multi}
    for line in cedict.splitlines():
        if not line or line.startswith('#'):
            continue
        for glyph in dict.fromkeys(line.split(' ', 2)[:2]):
            if glyph in evidence:
                evidence[glyph].append(line)

    revisions = list(catalog.get('readingRevisions', []))
    records, cases = {}, []
    for glyph, row in multi.items():
        item = review['entries'][glyph]
        require(row == item['recorded'], f'{glyph}: exact imported tuple changed; re-review required')
        readings = [part.strip() for part in row[1].split('/')]
        revision = item.get('readingRevision')
        if revision:
            require(revision['glyph'] == glyph and revision['recordedRow'] == row and revision['previous'] == row[1],
                    f'{glyph}: reading revision is not bound to the exact original row')
            require(item.get('references') and item.get('note'), f'{glyph}: reading revision requires sources and disclosure')
            readings = [part.strip() for part in revision['reading'].split('/')]
            require(len(readings) > 1, f'{glyph}: revision must supply multiple readings')
            for section, recorded in revision.get('recordedSections', {}).items():
                require(section in ('radicals', 'components'), f'{glyph}: unknown reviewed section')
                section_rows = json.loads((root / f'public/data/{section}.json').read_bytes())[section]
                require(recorded[0] == glyph and recorded[2] == row[2] and
                        set(part.strip() for part in recorded[1].split('/')) <= set(part.strip() for part in row[1].split('/')) and
                        next((value for value in section_rows if value[0] == glyph), None) == recorded,
                        f'{glyph}: exact {section} tuple changed; re-review required')
            for reading, recording in revision.get('readingAudio', {}).items():
                require(reading in readings and recording in catalog['audio'] and
                        any(bindings.get(reading) == recording for bindings in catalog['readingAudio'].values()),
                        f'{glyph}: revised audio lacks an existing exact-reading binding')
            prior = [r for r in revisions if r['glyph'] == glyph]
            if prior and prior != [revision]:
                require(prior == [item.get('supersedesReadingRevision')],
                        f'{glyph}: existing revision differs from the reviewed choice')
                # An explicit review update binds the complete previous metadata;
                # retain that superseded record in the authored review history.
                revisions[revisions.index(prior[0])] = revision
            if not prior:
                revisions.append(revision)
        status = item['status']
        require(status in ('existing', 'shared', 'distinct', 'unresolved'), f'{glyph}: unknown review status')
        case = {'glyph': glyph, 'id': f'Characters:{glyph}', 'recorded': row, 'status': status,
                'note': item.get('note', item.get('zdic', '')), 'ccCedictEntries': evidence[glyph],
                'references': item.get('references', [])}
        if item.get('readingEvidence'):
            require(set(item['readingEvidence']) == set(readings), f'{glyph}: evidence must cover every exact reading')
            for reading, source_ids in item['readingEvidence'].items():
                require(source_ids and all(source_id in manifest['sources'] for source_id in source_ids),
                        f'{glyph} {reading}: evidence source is not preserved')
            case['readingEvidence'] = item['readingEvidence']
        if revision:
            case['readingRevision'] = revision
        addition = item.get('additionalInformation')
        if addition:
            require(set(addition['sourcesByReading']) == set(readings), f'{glyph}: every added/displayed reading needs individual sources')
            for reading, sources in addition['sourcesByReading'].items():
                require(sources and {value['sourceId'] for value in sources} == set(item['readingEvidence'][reading]),
                        f'{glyph} {reading}: source evidence IDs differ')
                for value in sources:
                    require(value['sourceId'] in manifest['sources'], f'{glyph}: unpinned additional source')
                    if value['kind'] == 'exact-headword-or-explicit-alternate':
                        require(value['sourceId'] == 'cc-cedict' and value['entries'] and
                                all(line in evidence[glyph] and attests_reading(line, reading) for line in value['entries']),
                                f'{glyph} {reading}: source entry does not attest this exact reading')
                    elif value['kind'] in ('browser-verified-summary', 'source-reviewed-summary'):
                        source_path = manifest['sources'][value['sourceId']]['path']
                        source_review = json.loads((root / source_path).read_bytes())
                        example = next((entry for entry in source_review['examples'] if entry['glyph'] == value['exampleGlyph']), None)
                        require(example and example['recorded'].get(f'Characters:{glyph}') == row and
                                example['readingsReviewed'].get(reading) == {'summary': value['summary'], 'references': value['references']},
                                f'{glyph} {reading}: supplementary summary/tuple is not bound to the preserved review')
                    elif value['kind'] == 'retained-imported-reading':
                        # Retention is not new linguistic verification. This route
                        # can preserve only an unchanged original reading/gloss;
                        # it cannot authorize an additional tone or sense.
                        retained = json.loads((root / manifest['sources'][value['sourceId']]['path']).read_bytes())
                        require(retained['recorded'].get(glyph) == row and
                                reading in [part.strip() for part in row[1].split('/')] and
                                value['summary'] == row[2] == item['readings'][reading] and
                                value.get('verification') == 'original-import-retained-not-independently-reverified',
                                f'{glyph} {reading}: retained import cannot authorize a new reading or meaning')
                    else:
                        raise ValueError(f'{glyph}: unknown additional evidence kind')
            case['additionalInformation'] = addition
        if status == 'unresolved':
            require(item.get('note') and item.get('references') and 'readings' not in item,
                    f'{glyph}: unresolved cases need a reason/sources and cannot assign meanings')
            cases.append(case)
            continue
        if status == 'existing':
            record = item['record']
        else:
            require(set(item['readings']) == set(readings), f'{glyph}: exact reading keys differ')
            require(all(value.strip() for value in item['readings'].values()), f'{glyph}: empty assigned meaning')
            shared = len(set(item['readings'].values())) == 1
            require(shared == (status == 'shared'), f'{glyph}: shared/distinct classification differs')
            # Exact dictionary headword entries and explicit alternative-pronunciation notes
            # can attest a reading. Neither spelling similarity nor traditional substitution
            # supplies evidence; exceptional historical senses have their reviewed references.
            if not item.get('zdic') and not item.get('references'):
                for reading in readings:
                    require(any(attests_reading(line, reading) for line in evidence[glyph]),
                            f'{glyph} {reading}: no exact reading or explicit alternate-pronunciation evidence')
            if item.get('zdic'):
                require(glyph in manifest['sources'], f'{glyph}: missing preserved dictionary page')
                case['references'].append({'label': 'Han Dian dictionary', 'url': manifest['sources'][glyph]['url']})
            uses_cedict = not addition or any('cc-cedict' in values for values in item['readingEvidence'].values())
            links = ([{'label': 'CC-CEDICT entry', 'url': 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=' + quote(glyph)}]
                     if uses_cedict else [])
            links += case['references']
            if uses_cedict:
                links.append({'label': 'CC BY-SA 4.0', 'url': source['licenseUrl']})
            unique_links = {}
            for link in links:
                unique_links.setdefault(link['url'], link)
            links = list(unique_links.values())
            record = {
                'readings': {reading: item['readings'][reading] for reading in readings},
                'combined': row[2],
                'source': 'CC-CEDICT (MDBG), 24 November 2026 release; adapted English glosses under CC BY-SA 4.0.'
                          + (' Han Dian basic, detailed and Guoyu dictionary entries also consulted.' if item.get('zdic') else '')
                          + (' Additional historical evidence is linked below.' if item.get('references') else ''),
                'sourceUrl': links[0]['url'], 'sourceLinks': links, 'date': item.get('date', review['date']),
                'approvedBy': item.get('approvedBy', 'project-owner-requested editorial audit'),
                **({'note': item.get('note', item.get('zdic'))} if item.get('note') or item.get('zdic') else {}),
            }
            # Supplemental specialist sources can supply a reading absent from CC-CEDICT;
            # attribute that source explicitly instead of implying the export supplied it.
            if item.get('source'):
                record['source'] = item['source']
            if item.get('sourceUrl'):
                require(any(link['url'] == item['sourceUrl'] for link in links), f'{glyph}: unlinked primary source')
                record['sourceUrl'] = item['sourceUrl']
        require(record['combined'] == row[2] and set(record['readings']) == set(readings), f'{glyph}: stale reviewed record')
        records[glyph] = record
        case['readings'] = record['readings']
        case['source'] = record['source']
        case['references'] = record.get('sourceLinks', [{'label': 'Dictionary source', 'url': record['sourceUrl']}])
        cases.append(case)

    # Replace only the reviewed metadata objects: on-disk source rows, IDs, geometry,
    # etymology, original recordings and unrelated metadata retain their exact bytes.
    compact = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    old = compact(catalog.get('readingMeanings', {}))
    require(raw.count(old) == 1, 'catalogue format changed; cannot safely replace only readingMeanings')
    updated = raw.replace(old, compact(records), 1)
    old_revisions = compact(catalog.get('readingRevisions', []))
    require(updated.count(old_revisions) == 1, 'cannot safely replace reading revision metadata')
    updated = updated.replace(old_revisions, compact(revisions), 1)
    counts = Counter(case['status'] for case in cases)
    report = {'schemaVersion': 1, 'date': review.get('updated', review['date']), 'scope': review['scope'], 'policy': review['policy'],
              'charactersSha256': digest(character_bytes), 'reviewSha256': digest(review_bytes),
              'sources': manifest['sources'], 'counts': {'total': len(cases), 'covered': len(records),
              **{status: counts[status] for status in ('existing', 'distinct', 'shared', 'unresolved')}},
              'cases': cases}
    lines = ['# Character reading and meaning audit', '', f"Audit date: {review.get('updated', review['date'])}.", '',
             review['scope'], '', review['policy'], '',
             f"{len(cases)} records scanned; {len(records)} have source-backed reading meanings: "
             f"{counts['existing']} existing, {counts['distinct']} new distinct/overlapping senses, "
             f"{counts['shared']} new shared-meaning alternate pronunciations. "
             + (f"{counts['unresolved']} remain unresolved and retain their original display." if counts['unresolved'] else
              'Every recorded case now has a sourced disposition; source disagreements and overlapping uses remain disclosed.'), '',
             '## Source and presentation boundaries', '',
             '- CC-CEDICT supplies dictionary entries that already bind pinyin to English senses; English glosses are edited/adapted under CC BY-SA 4.0.',
             '- Han Dian entries and explicit historical references supplement rare or regional readings; original downloaded bytes and SHA-256 hashes are preserved under the importer source guide.',
             '- A recorded reading can be regional, archaic or compound-bound; it need not have a unique meaning. Identical meanings share a line with one speaker per reading.',
             '- Original on-disk readings, meanings, row IDs/order, historical-source text, etymology notes, script associations, audio and stroke data remain unchanged.',
             '- Explicit pronunciation choices are stored in readingRevisions, applied only to an exact matching original tuple at hydration, and disclosed with the original reading in the source popup. Their audio can use only an existing exact-reading attachment.',
             '- Definitions do not establish etymology. Existing historical/decomposition cards retain their own sources and identities.',
             '- This audit covers readings explicitly present in the catalogue plus exact owner-requested missing-reading revisions, not every pronunciation found in external dictionaries.', '',
             '## Cases requiring exact-reading evidence', '']
    for case in cases:
        if case['status'] == 'unresolved':
            lines += [f"- **{case['glyph']} ({case['recorded'][1]})**: {case['note']}",
                      '  Sources: ' + ', '.join(f"[{ref['label']}]({ref['url']})" for ref in case['references']) + '.']
    if not counts['unresolved']:
        lines.append('None. This describes the reviewed presentation, not universal agreement among dictionaries or regions.')
    lines += ['', '## Explicit pronunciation choices', '']
    for case in cases:
        if case.get('readingRevision'):
            revision = case['readingRevision']
            lines.append(f"- **{case['glyph']}**: original `{revision['previous']}` retained; card uses `{revision['reading']}`. {case['note']}")
    lines += ['', '## Complete inventory', '', '| Character | Recorded readings | Outcome | Display meanings |', '| --- | --- | --- | --- |']
    for case in cases:
        meanings = ' / '.join(f"{reading}: {meaning}" for reading, meaning in case.get('readings', {}).items()) or 'Original combined display retained; see unresolved notes.'
        lines.append(f"| {case['glyph']} | {case['recorded'][1]} | {case['status']} | {meanings.replace('|', '/')} |")
    lines += ['', 'Machine-readable evidence: [audit JSON](character-reading-meanings-audit.json).',
              'Preserved inputs, license and checks: [source guide](../importer/data/character-readings/README.md).',
              'Regenerate with `python scripts/import-reading-meanings.py --write`; verify with `--check`.', '']
    # One final additions audit: no unchanged rows or merely unreviewed candidates.
    # Every pinyin/meaning retains its own original dictionary entries or explicitly
    # captured supplementary evidence, rather than a blanket source label.
    additions = []
    for case in cases:
        if not case.get('additionalInformation') or case['status'] == 'unresolved':
            continue
        revision = case.get('readingRevision')
        before = {f"Characters:{case['glyph']}": case['recorded']}
        before.update({f"{section.title()}:{case['glyph']}": value for section, value in (revision or {}).get('recordedSections', {}).items()})
        additions_by_record = {id: [reading for reading in case['readings']
                                   if reading not in {value.strip() for value in row[1].split('/')}]
                               for id, row in before.items()}
        additional_readings = [reading for reading in case['readings']
                               if any(reading in values for values in additions_by_record.values())]
        require(additional_readings, f"{case['glyph']}: additions audit cannot include an unchanged entry")
        changed_rows = {id: row for id, row in before.items() if additions_by_record[id]}
        additions.append({
            'glyph': case['glyph'], 'recordIds': list(changed_rows), 'originalRows': changed_rows,
            **({'sourceCharacterRow': case['recorded']}
               if f"Characters:{case['glyph']}" not in changed_rows else {}),
            'reviewMethod': case['additionalInformation'].get('reviewMethod', 'browser-assisted dictionary source review'),
            **({'supersededMeaningNormalization': case['additionalInformation']['supersedesMeaningNormalization']}
               if case['additionalInformation'].get('supersedesMeaningNormalization') else {}),
            'displayPinyin': (revision or {}).get('reading', case['recorded'][1]),
            'additionalReadings': additional_readings,
            'additionalReadingsByRecord': {id: values for id, values in additions_by_record.items() if values},
            'meaningsByReading': case['readings'], 'qualification': case['note'],
            'sourcesByReading': {
                reading: [{**value, 'sourceFile': manifest['sources'][value['sourceId']]['path'],
                           'sourceSha256': manifest['sources'][value['sourceId']]['sha256'],
                           **({'dictionaryUrl': 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=' + quote(case['glyph'])}
                              if value['sourceId'] == 'cc-cedict' else {})} for value in sources]
                for reading, sources in case['additionalInformation']['sourcesByReading'].items()
            },
            'sourceLinksShownInApp': [link for link in case['references'] if 'creativecommons.org' not in link['url']],
            'sourceLicenses': [link for link in case['references'] if 'creativecommons.org' in link['url']],
            'exactReadingAudioBindings': (revision or {}).get('readingAudio', {}),
            'historicalMaterial': 'Existing Howell/Shuowen text, source identities and historical sections are preserved. Historical dictionary senses are qualified in their own reading-specific glosses and notes.',
            'runtimeFormat': 'catalog.readingMeanings plus exact-row catalog.readingRevisions',
        })
    used_sources = {value['sourceId'] for entry in additions for values in entry['sourcesByReading'].values() for value in values}
    unified = {'schemaVersion': 1, 'date': review.get('updated', review['date']),
               'scope': 'Only entries with source-reviewed additional pronunciations, pinyin and corresponding meanings applied in the owner-requested catalogue expansion. Unchanged entries and unreviewed candidates are excluded.',
               'verification': 'AI-assisted source review; exact source entries and captured supplementary findings are individually identified. This does not claim independent external certification.',
               'sourceNotices': {key: manifest['sources'][key] for key in sorted(used_sources)},
               'entriesWithAdditionalInformation': len(additions),
               'additionalPronunciations': sum(len(entry['additionalReadings']) for entry in additions),
               'entries': additions}
    return {CATALOG: updated, AUDIT: (json.dumps(report, ensure_ascii=False, indent=2) + '\n').encode('utf-8'),
            REPORT: '\n'.join(lines).encode('utf-8'),
            ADDITIONS_AUDIT: (json.dumps(unified, ensure_ascii=False, indent=2) + '\n').encode('utf-8')}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, expected in build().items():
        destination = ROOT / path
        if args.write:
            destination.write_bytes(expected)
            print(f'wrote {path}')
        else:
            require(destination.exists() and destination.read_bytes() == expected, f'{path}: stale generated output')
            print(f'checked {path}')


if __name__ == '__main__':
    main()
