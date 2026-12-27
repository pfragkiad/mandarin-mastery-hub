"""Occurrence-bound audit and separate derived practice assets.

Never changes catalogue records, original geometry or source occurrence bindings.

Generate/check reports and the runtime metadata handoff with --write / --check. --inspect emits provisional
segmentation suggestions for review, never candidates. Node reads the exact
checksum-pinned cnchar-order dictionary; Python owns selection and validation.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import html
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'reports/babelstone-stroke-candidates'
REVIEW = OUT / 'occurrence-review.json'
RUNTIME = ROOT / 'public/data/inferred-stroke-orders.json'
OUTLINES = ROOT / 'public/data/inferred-stroke-outlines'
ARITIES = {**{c: 2 for c in '⿰⿱⿴⿵⿶⿷⿸⿹⿺⿻⿼⿽㇯'}, '⿲': 3, '⿳': 3, '⿾': 1, '⿿': 1}
LIMITATION = ('Derived from recorded compound occurrences, not a recorded standalone stroke-order standard. '
              'Parent-extracted paths and medians support Trace/Recall with the inference note and retained exceptions. '
              'No missing paths, lexical identity, pronunciation or radical assignments are invented.')


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def fingerprint(raw, mode='repository-text-lf'):
    """Only CRLF -> LF for repo text; byte-bound upstream geometry stays exact."""
    if mode == 'repository-text-lf':
        raw = raw.decode('utf-8').replace('\r\n', '\n').encode('utf-8')
    elif mode != 'source-bytes':
        raise ValueError(mode)
    return sha(raw)


def encoded(value, compact=False):
    options = {'separators': (',', ':')} if compact else {'indent': 2}
    return (json.dumps(value, ensure_ascii=False, **options) + '\n').encode('utf-8')


def parse_ids(expression):
    """Strict prefix IDS, opaque numbered/PUA tokens, no identity substitution."""
    tokens = re.findall(r'\{[0-9]+\}|.', expression)
    cursor = 0

    def read():
        nonlocal cursor
        if cursor >= len(tokens):
            raise ValueError('incomplete IDS')
        glyph = tokens[cursor]
        cursor += 1
        if glyph in ARITIES:
            return {'glyph': glyph, 'children': [read() for _ in range(ARITIES[glyph])]}
        if glyph in '{}〾' or glyph.isspace():
            raise ValueError('unsupported IDS token')
        if not (re.fullmatch(r'\{[0-9]+\}', glyph) or glyph in ('?', '？') or len(glyph) == 1 and
                (unicodedata.name(glyph, '').startswith(('CJK UNIFIED IDEOGRAPH', 'CJK COMPATIBILITY IDEOGRAPH'))
                 or 0x2E80 <= ord(glyph) <= 0x2EFF or 0x31C0 <= ord(glyph) <= 0x31EF
                 or 0xE000 <= ord(glyph) <= 0xF8FF or 0xF0000 <= ord(glyph) <= 0x10FFFF)):
            raise ValueError('unsupported leaf notation')
        return {'glyph': glyph}

    try:
        tree = read()
        return tree if cursor == len(tokens) else None
    except ValueError:
        return None


def leaves(tree, path=()):
    if tree.get('children'):
        for i, child in enumerate(tree['children']):
            yield from leaves(child, (*path, i))
    else:
        yield tree['glyph'], list(path)


def node_at(tree, path):
    try:
        for i in path:
            tree = tree['children'][i]
        return tree
    except (KeyError, IndexError, TypeError):
        return None


def tree_encoding(node):
    if node is None:
        return None
    if node.get('children'):
        return [node['glyph'], *map(tree_encoding, node['children'])]
    return None if node['glyph'] in ('?', '？') else node['glyph']


def tree_checksum(tree):
    return sha((json.dumps(tree_encoding(tree), ensure_ascii=False, separators=(',', ':')) + '\n').encode())


def opaque(glyph):
    return len(glyph) != 1 or 0xE000 <= ord(glyph) <= 0xF8FF or 0xF0000 <= ord(glyph) <= 0x10FFFF


def bound_mapping(record, tree, geometry, raw):
    """Match the runtime's strict bindings; no newline forgiveness for geometry."""
    binding = record['bindings']
    if tree_checksum(tree) != binding['treeChecksum']:
        return 'current-tree-checksum-mismatch'
    if sha(raw) != binding['geometryChecksum']:
        return 'original-geometry-byte-checksum-mismatch'
    count = binding['strokeCount']
    if len(geometry['strokes']) != count or len(geometry['medians']) != count:
        return 'recorded-geometry-count-mismatch'
    indices = list(record['mapping']['unknownStrokeIndices'])
    paths = set()
    for group in record['mapping']['groups']:
        path = tuple(group['path'])
        node = node_at(tree, path)
        seq = group['strokeIndices']
        if path in paths or not node or node['glyph'] != group['glyph'] or not seq or seq != sorted(set(seq)):
            return 'invalid-recorded-occurrence-mapping'
        paths.add(path)
        if group['noncontiguous'] != (seq != list(range(seq[0], seq[-1] + 1))):
            return 'invalid-recorded-contiguity'
        indices.extend(seq)
    if sorted(indices) != list(range(count)):
        return 'recorded-mapping-does-not-partition-strokes'
    if any(len(median) < 2 for median in geometry['medians']):
        return 'recorded-median-unavailable'
    return None


class Inputs:
    """Track portable repo fingerprints separately from immutable source bytes."""
    def __init__(self):
        self.bindings = {}

    def raw(self, path, mode='repository-text-lf'):
        path = Path(path)
        if not path.is_absolute():
            path = ROOT / path
        raw = path.read_bytes()
        self.bindings[path.relative_to(ROOT).as_posix()] = {'mode': mode, 'sha256': fingerprint(raw, mode)}
        return raw

    def json(self, path, mode='repository-text-lf'):
        return json.loads(self.raw(path, mode))


def cnchar_dictionary(inputs):
    source_root = Path('importer/data/stroke-names')
    manifest = inputs.json(source_root / 'manifest.json')
    name = 'cnchar-order-3.2.6.tgz'
    expected = next(row['sha256'] for row in manifest['files'] if row['file'] == name)
    archive_path = source_root / name
    if sha(inputs.raw(archive_path, 'source-bytes')) != expected:
        raise ValueError('Pinned cnchar-order archive bytes changed')
    installed = ROOT / 'node_modules/cnchar-order/cnchar.order.min.js'
    with tarfile.open(ROOT / archive_path) as archive:
        source = archive.extractfile('package/cnchar.order.min.js').read()
    if installed.read_bytes() != source:
        raise ValueError('Installed cnchar-order differs from the pinned 3.2.6 archive')
    result = subprocess.run(['node', '--input-type=module', '-e',
        "import order from 'cnchar-order'; process.stdout.write(JSON.stringify(order.dict));"],
        cwd=ROOT, capture_output=True, check=True, encoding='utf-8')
    return json.loads(result.stdout)


def geometry_file(glyph, manifests):
    for manifest in manifests:
        item = manifest.get(glyph)
        if item and item.get('recordedAs') == glyph:
            return 'public' + item['file']
    path = f'public/data/hanzi-writer-data/{ord(glyph):x}.json'
    return path if (ROOT / path).exists() else None


def identities(glyph, rows, families):
    return ([{'recordId': f'{kind}:{glyph}', 'recordKind': kind,
              'familyForms': families.get(glyph, [])} for kind in rows.get(glyph, [])]
            + [{'recordId': f"Radicals:{f['heading']}:variant:{f['formKey']}",
                'recordKind': 'Components', 'identityScope': 'family-qualified-form',
                'family': f['family'], 'formKey': f['formKey']} for f in families.get(glyph, [])
               if glyph != f['heading']])


def suggestion(glyph, occurrence_path, gtree, tree, record):
    """Propose a residual only when all other parts match exact tree identities.

    Target slots are wildcards solely for generating an inspection suggestion.
    A suggestion is never evidence until its raw geometry has been reviewed.
    Different target-slot glyphs retain their original mapping labels.
    """
    target_path = tuple(occurrence_path)

    def compatible(g, r, path=()):
        if path == target_path:
            return True
        if not r or g['glyph'] != r['glyph']:
            return False
        gc, rc = g.get('children', []), r.get('children', [])
        if not gc:
            return True
        return len(gc) == len(rc) and all(compatible(a, b, (*path, i)) for i, (a, b) in enumerate(zip(gc, rc)))

    if not compatible(gtree, tree):
        return None
    other = [group for group in record['mapping']['groups']
             if tuple(group['path'][:len(target_path)]) != target_path]
    # Every unknown stroke outside this exact wildcard slot blocks automation.
    for other_glyph, path in leaves(gtree):
        if path == occurrence_path:
            continue
        covered = [x for x in other if x['path'][:len(path)] == path]
        if not covered:
            return None
    outside = {i for group in other for i in group['strokeIndices']}
    indices = [i for i in range(record['bindings']['strokeCount']) if i not in outside]
    return indices or None


def resample(points, n=17):
    lengths = [0.0]
    for a, b in zip(points, points[1:]):
        lengths.append(lengths[-1] + math.dist(a, b))
    if lengths[-1] == 0:
        raise ValueError('Degenerate source median')
    out, segment = [], 0
    for i in range(n):
        target = lengths[-1] * i / (n - 1)
        while segment < len(points) - 2 and lengths[segment + 1] < target:
            segment += 1
        a, b = points[segment:segment + 2]
        length = lengths[segment + 1] - lengths[segment]
        t = (target - lengths[segment]) / length if length else 0
        out.append([a[k] + t * (b[k] - a[k]) for k in (0, 1)])
    return out


def normalized_sequence(medians, indices, names):
    """Describe source medians in occurrence coordinates; create no stroke paths.

    Normalize each axis of the entire selected occurrence, retaining stroke
    order and every median turn. Writer coordinates have y increasing upward.
    """
    selected = [medians[i] for i in indices]
    points = [p for stroke in selected for p in stroke]
    mins = [min(p[k] for p in points) for k in (0, 1)]
    spans = [max(p[k] for p in points) - mins[k] for k in (0, 1)]
    scale = [max(value, 1) for value in spans]
    result = []
    for index, stroke in zip(indices, selected):
        normalized = [[round((p[k] - mins[k]) / scale[k], 5) for k in (0, 1)] for p in stroke]
        points17 = [[round(v, 5) for v in p] for p in resample(normalized)]
        dx, dy = [normalized[-1][k] - normalized[0][k] for k in (0, 1)]
        angle = math.degrees(math.atan2(dy, dx))
        direction = ['right', 'up-right', 'up', 'up-left', 'left', 'down-left', 'down', 'down-right'][round(angle / 45) % 8]
        recorded_name = names[index] if names else None
        compatible = name_direction_compatible(recorded_name, stroke)
        alignment = ('unavailable' if recorded_name is None else 'recorded-name-contradicts-median-direction' if not compatible else
                     'basic-direction-compatible' if recorded_name in ('横', '竖', '撇', '竖撇', '捺') else 'not-certified-for-complex-types')
        result.append({'name': recorded_name if compatible else None, 'recordedName': recorded_name,
                       'nameAlignment': alignment,
                       'direction': direction,
                       'start': normalized[0], 'end': normalized[-1],
                       'normalizedMedian': normalized, 'comparisonSamples': points17})
    return result


def name_direction_compatible(name, stroke):
    """Reject clear basic-name/direction contradictions; invent no replacement.

    Matching glyph and sequence length alone cannot bind a name sequence to a
    differently interleaved geometry. Complex labels remain unverified source
    labels; this check does not claim their turns/hooks have been certified.
    """
    dx, dy = [stroke[-1][k] - stroke[0][k] for k in (0, 1)]
    if name == '横':
        return dx > 0 and abs(dy) <= dx * 0.7
    if name == '竖':
        return dy < 0 and abs(dx) <= -dy * 0.7
    if name in ('撇', '竖撇'):
        return dx <= 0 and dy < 0
    if name == '捺':
        return dx > 0 and dy < 0
    return True


def validate_review(reviewed, occurrence):
    """Never rebind a prior inspection to changed source or parent geometry."""
    for field in ('expression', 'qualifiers', 'treeChecksum', 'geometryChecksum', 'strokeCount'):
        if reviewed[field] != occurrence[field]:
            raise ValueError(f'Stale occurrence review for {occurrence["parent"]}: {field}')
    if not occurrence['usableGeometry']:
        raise ValueError('Review parent no longer has matching recorded geometry')
    indices = reviewed['strokeIndices']
    count = occurrence['strokeCount']
    if reviewed['boundaryStatus'] not in ('exact-boundary', 'ambiguous-boundary'):
        raise ValueError('Unsupported boundary status')
    if reviewed['boundaryStatus'] == 'exact-boundary' and not indices:
        raise ValueError('A clear boundary requires independently inspected strokes')
    if indices is not None and (not indices or indices != sorted(set(indices)) or indices[0] < 0 or indices[-1] >= count):
        raise ValueError('Invalid reviewed stroke indices')
    if reviewed['boundaryStatus'] == 'exact-boundary':
        other = [i for part in reviewed['otherPartsAccounting'] for i in part['remainingStrokeIndices']]
        if sorted([*indices, *other]) != list(range(count)):
            raise ValueError('Selected and other-part strokes must partition the original parent exactly once')


def compare_sequences(a, b):
    if len(a) != len(b):
        return {'agrees': False, 'reason': 'stroke-count-disagreement', 'maxRms': None,
                'strokeCounts': [len(a), len(b)]}
    rms_values = [math.sqrt(sum(math.dist(p, q) ** 2 for p, q in zip(x['comparisonSamples'], y['comparisonSamples'])) / 17)
                  for x, y in zip(a, b)]
    # Names are compared verbatim, not converted through alleged glyph equivalence.
    name_conflict = any(x['name'] is not None and y['name'] is not None and x['name'] != y['name'] for x, y in zip(a, b))
    missing_names = any(x['name'] is None or y['name'] is None for x, y in zip(a, b))
    # Sector labels are readable summaries; a boundary between sectors must not
    # invent a direction conflict for two almost parallel recorded medians.
    def angle(stroke):
        return math.degrees(math.atan2(stroke['end'][1] - stroke['start'][1], stroke['end'][0] - stroke['start'][0]))
    direction_differences = [abs((angle(x) - angle(y) + 180) % 360 - 180) for x, y in zip(a, b)]
    direction_conflict = any(value > 20 for value in direction_differences)
    maximum = max(rms_values)
    checks = {'strokeCounts': [len(a), len(b)], 'medianRmsPerStroke': [round(v, 5) for v in rms_values],
              'endpointDirectionDifferencesDegrees': [round(v, 5) for v in direction_differences],
              'recordedNameDifferences': [{'position': i, 'left': x['name'], 'right': y['name']}
                  for i, (x, y) in enumerate(zip(a, b)) if x['name'] != y['name']]}
    if name_conflict or direction_conflict or maximum > 0.18:
        return {'agrees': False, 'reason': ('recorded-stroke-name-disagreement' if name_conflict else
                  'median-direction-disagreement' if direction_conflict else 'normalized-median-shape-disagreement'),
                'maxRms': round(maximum, 5), **checks}
    ambiguous_names = any(re.search(r'[|/]', x['name'] or '') for x in [*a, *b])
    return {'agrees': None if missing_names else True, 'geometryAgrees': True,
            'recordedNamesComplete': not missing_names and not ambiguous_names,
            'reason': 'recorded-names-incomplete' if missing_names else 'same-recorded-names-order-and-median-direction-within-tolerance',
            'maxRms': round(maximum, 5), **checks}


def classify(evidence):
    clear = [e for e in evidence if e['boundaryStatus'] == 'exact-boundary' and e.get('sequence')]
    if not clear:
        return ('ambiguous-boundary' if any(e['usableGeometry'] for e in evidence) else 'insufficient-evidence'), None
    # A parent has one vote; duplicated occurrences never count as two parents.
    rankings = []
    for anchor in clear:
        matches = [e for e in clear if e is anchor or compare_sequences(anchor['sequence'], e['sequence']).get('geometryAgrees') is True
                   or compare_sequences(anchor['sequence'], e['sequence'])['agrees'] is True]
        rankings.append((len({e['parent'] for e in matches}), anchor, matches))
    votes, anchor, _ = max(rankings, key=lambda x: x[0])
    parents = {e['parent'] for e in clear}
    if len(parents) == 1:
        if any(compare_sequences(anchor['sequence'], e['sequence'])['agrees'] is False for e in clear):
            return 'conflict', None
        return 'derived-candidate-single-parent', anchor
    comparisons = [compare_sequences(anchor['sequence'], e['sequence']) for e in clear]
    if votes <= len(parents) / 2:
        return 'conflict', None
    pairwise = [compare_sequences(a['sequence'], b['sequence']) for i, a in enumerate(clear) for b in clear[i + 1:]]
    exceptions = any(x['agrees'] is not True or x.get('recordedNamesComplete') is False for x in [*comparisons, *pairwise]) or any(
        e['usableGeometry'] and e['boundaryStatus'] != 'exact-boundary' for e in evidence)
    return ('derived-candidate-with-exceptions' if exceptions else 'derived-candidate-unanimous'), anchor


def inference_note(status, evidence, excluded, position_bias):
    """Attach the provenance note to inferred orders only, retaining exceptions."""
    if not status.startswith('derived-candidate-'):
        return None
    supporting = list(dict.fromkeys(e['parent'] for e in evidence if e['agreesWithCandidate'] is True))
    note = 'Derived from character occurrences (unverified). Inferred from: ' + '、'.join(supporting) + '.'
    if status == 'derived-candidate-single-parent':
        note += ' Based on one clear parent.'
    elif status == 'derived-candidate-with-exceptions':
        note += ' Parent-specific variants or incomplete stroke-name evidence are retained in the audit.'
    if excluded:
        note += ' Exceptions or unresolved occurrences: ' + '、'.join(dict.fromkeys(e['parent'] for e in excluded)) + '.'
    if position_bias:
        note += ' All clear examples occupy the same compound position.'
    return note


def collect():
    inputs = Inputs()
    catalog = inputs.json('public/data/catalog.json')
    index = inputs.json('public/data/character-enrichment/g-source-parents.json')
    enrichment_manifest = inputs.json('public/data/character-enrichment/manifest.json')
    hanzi_manifest = inputs.json('public/data/hanzi-writer-data/manifest.json')
    rows = defaultdict(list)
    recorded_counts = {}
    for kind in ('Characters', 'Components'):
        for row in inputs.json(f'public/data/{kind.lower()}.json')[kind.lower()]:
            rows[row[0]].append(kind)
            count = re.match(r'(\d+) strokes?', row[3])
            recorded_counts[f'{kind}:{row[0]}'] = int(count[1]) if count else None
    radical = inputs.json('public/data/radical-strokes.json')
    families, form_records = defaultdict(list), {}
    for family in radical['families']:
        for form in family['forms']:
            identity = {'family': family['id'], 'formKey': form['key'], 'heading': family['kangxiHeading']}
            families[form['character']].append(identity)
            form_records[form['key']] = form['record']
            recorded_counts[f"Radicals:{family['kangxiHeading']}:variant:{form['key']}"] = form['strokeCount']
    manifests = [inputs.json(f'src/data/{name}.json') for name in
                 ('supplementary-outlines', 'component-stroke-outlines', 'character-stroke-outlines')]
    dictionary = cnchar_dictionary(inputs)
    supplements = [inputs.json(f'public/data/stroke-names/{name}.json')['records'] for name in
                   ('supplements', 'component-supplements', 'character-supplements')]
    eligibility, targets = [], {}
    for glyph in index:
        ids = identities(glyph, rows, families)
        reasons = []
        path = None if opaque(glyph) else geometry_file(glyph, manifests)
        if opaque(glyph):
            reasons.append('opaque-numbered-or-PUA-token-kept-raw; no-lexical-identity-inferred')
        if not ids:
            reasons.append('no-exact-Characters-Components-or-family-form-record; source-token-only')
        if path:
            reasons.append('exact-recorded-standalone-outline: ' + path)
        if glyph in dictionary['orders']:
            reasons.append('exact-recorded-cnchar-order-sequence')
        # A family record is checked by its own key; one duplicate form cannot authorize another.
        family_checks = [{**f, 'status': form_records[f['formKey']]['status'],
                          'sequence': form_records[f['formKey']]['strokes']} for f in families.get(glyph, [])]
        ids = [identity for identity in ids if not (identity.get('formKey') and form_records[identity['formKey']]['status'] in ('recorded', 'ambiguous'))]
        if not ids and family_checks:
            reasons.append('all-exact-family-form-selections-have-recorded-sequences')
        # Ordinary Characters/Components records that name a radical form retain exact-key checks too.
        if family_checks and all(x['status'] in ('recorded', 'ambiguous') for x in family_checks):
            reasons.append('exact-radical-family-form-sequence-already-recorded')
        item = {'targetGlyph': glyph, 'recordIdentities': ids, 'eligible': not reasons,
                'reasons': reasons, 'exactFamilyFormChecks': family_checks}
        eligibility.append(item)
        if not reasons:
            targets[glyph] = item

    envelopes, primary, secondary, unsupported = {}, defaultdict(list), defaultdict(list), []
    inventory_digest = hashlib.sha256()
    for path in sorted((ROOT / 'public/data/character-enrichment').glob('*.json')):
        if not re.fullmatch('[a-f0-9]+', path.stem):
            continue
        raw_envelope = path.read_bytes()
        inventory_digest.update((path.name + '\0' + fingerprint(raw_envelope) + '\n').encode('utf-8'))
        envelope = json.loads(raw_envelope)
        parent = envelope['character']
        if path.stem != f'{ord(parent):x}':
            raise ValueError('Enrichment filename/character mismatch')
        record = envelope['record']
        envelopes[parent] = envelope
        for alternative_index, alternative in enumerate(record['comparison']['alternatives']):
            tree = parse_ids(alternative['expression'])
            if tree is None:
                unsupported.append({'parent': parent, **alternative, 'reason': 'unsupported-IDS-kept-raw'})
                continue
            for glyph, occurrence_path in leaves(tree):
                if glyph not in targets:
                    continue
                row = {'parent': parent, 'alternativeIndex': alternative_index, **alternative,
                       'occurrencePath': occurrence_path, 'gTree': tree}
                (primary if alternative['directG'] else secondary)[glyph].append(row)
    # Reconcile the index without silently ignoring parents absent from its listing.
    for glyph in targets:
        actual = {e['parent'] for e in primary[glyph]}
        expected = set(index[glyph])
        if actual != expected:
            raise ValueError(f'Index/direct-G occurrence mismatch for {glyph}: {actual ^ expected}')

    review = inputs.json(REVIEW) if REVIEW.exists() else {'schemaVersion': 1, 'occurrences': []}
    if review['schemaVersion'] != 1 or review.get('ownerApproved', False) is not False:
        raise ValueError('This audit only accepts its unapproved, schema-1 occurrence inspections')
    reviews = {}
    for row in review['occurrences']:
        key = (row['targetGlyph'], row['parent'], row['alternativeIndex'], tuple(row['occurrencePath']))
        if key in reviews:
            raise ValueError('Duplicate occurrence review')
        reviews[key] = row
    used_reviews = set()
    records, inspection = [], []
    for glyph, target in targets.items():
        evidence = []
        for occurrence in primary[glyph]:
            parent = occurrence['parent']
            record = envelopes[parent]['record']
            binding = record['bindings']
            envelope_path = f'public/data/character-enrichment/{ord(parent):x}.json'
            inputs.raw(envelope_path)
            geometry_path = geometry_file(parent, manifests)
            geometry, reason, raw = None, None, None
            if not identities(parent, rows, families):
                reason = 'parent-has-no-exact-character-component-or-family-form-record'
            elif geometry_path is None:
                reason = 'parent-has-no-recorded-exact-standalone-geometry; derived-chains-excluded'
            else:
                raw = inputs.raw(geometry_path, 'source-bytes')
                geometry = json.loads(raw)
                if geometry_path.startswith('public/data/hanzi-writer-data/'):
                    expected = hanzi_manifest['files'].get(parent)
                    if not expected or sha(raw) != expected['sha256']:
                        reason = 'pinned-Hanzi-Writer-manifest-byte-checksum-mismatch'
                elif geometry.get('character') != parent or geometry.get('source', {}).get('recordedAs') != parent:
                    reason = 'supplementary-outline-not-recorded-as-this-exact-parent'
                reason = reason or bound_mapping(record, catalog['trees'].get(parent), geometry, raw)
            usable = reason is None
            names, name_source = None, None
            raw_order = dictionary['orders'].get(parent)
            if usable and raw_order and len(raw_order) == binding['strokeCount']:
                names = [dictionary['strokeTable'][letter]['name'] for letter in raw_order]
                name_source = 'cnchar-order 3.2.6 (verbatim; ambiguous labels retained)'
            elif usable:
                for supplement in supplements:
                    named = supplement.get(parent)
                    if named and named['geometrySha256'] == sha(raw) and len(named['strokes']) == binding['strokeCount']:
                        names = [x['name'] for x in named['strokes']]
                        name_source = {'sourceId': named['sourceId'], 'provisional': named.get('provisional', True)}
                        break
            item = {key: occurrence[key] for key in ('parent', 'expression', 'qualifiers', 'occurrencePath', 'alternativeIndex')}
            item.update({'parentCodePoint': f'U+{ord(parent):04X}', 'parentRecordIdentities': identities(parent, rows, families),
                'parentFamilyForms': families.get(parent, []), 'directG': True,
                'treeChecksum': binding['treeChecksum'] if usable else None,
                'geometryChecksum': binding['geometryChecksum'] if usable else None,
                'strokeCount': binding['strokeCount'] if usable else None, 'bindingsUsable': usable,
                'recordedEnvelopeBindings': binding,
                'geometryFile': geometry_path, 'usableGeometry': usable, 'strokeIndices': None,
                'contiguous': None, 'boundaryStatus': 'ambiguous-boundary' if usable else 'unavailable',
                'strokeNames': None, 'strokeNameSource': name_source, 'agreesWithCandidate': 'unclear',
                'notes': [reason] if reason else [], 'sequence': None,
                'recordedDecomposition': record['decomposition'], 'recordedMapping': record['mapping']})
            proposed = suggestion(glyph, occurrence['occurrencePath'], occurrence['gTree'], catalog['trees'].get(parent), record) if usable else None
            item['inspectionSuggestion'] = proposed
            key = (glyph, parent, occurrence['alternativeIndex'], tuple(occurrence['occurrencePath']))
            reviewed = reviews.get(key)
            if reviewed:
                used_reviews.add(key)
                validate_review(reviewed, item)
                indices = reviewed['strokeIndices']
                item.update({'strokeIndices': indices,
                    'contiguous': indices == list(range(indices[0], indices[-1] + 1)) if indices else None,
                    'boundaryStatus': reviewed['boundaryStatus'], 'boundaryReview': reviewed['reviewMethod']})
                item['notes'].append(reviewed['notes'])
                item['otherPartsAccounting'] = reviewed.get('otherPartsAccounting', [])
                if indices:
                    item['strokeNames'] = [names[i] for i in indices] if names else None
                    item['sequence'] = normalized_sequence(geometry['medians'], indices, names)
                    concerns = [{'strokeIndex': index, 'recordedName': entry['recordedName'], 'reason': entry['nameAlignment']}
                                for index, entry in zip(indices, item['sequence'])
                                if entry['nameAlignment'] == 'recorded-name-contradicts-median-direction']
                    item['strokeNameAlignmentConcerns'] = concerns
                    if concerns:
                        item['notes'].append('Count-matched recorded names contradict selected median direction at some indices; original names retained, candidate names left null at those positions.')
            elif usable:
                item['notes'].append('No independent geometry/boundary review for this occurrence; suggestion is not an accepted mapping.')
            if geometry:
                inspection.append({'targetGlyph': glyph, **item,
                    'recordedDecomposition': record['decomposition'], 'recordedMappings': record['mapping'],
                    'strokes': geometry['strokes'], 'medians': geometry['medians'], 'allStrokeNames': names})
            evidence.append(item)
        status, anchor = classify(evidence)
        for item in evidence:
            if anchor and item['boundaryStatus'] == 'exact-boundary' and item['sequence']:
                comparison = compare_sequences(anchor['sequence'], item['sequence'])
                if item is anchor:
                    comparison = {'agrees': True, 'reason': 'candidate-reference-occurrence', 'maxRms': 0.0}
                item['comparison'] = comparison
                item['agreesWithCandidate'] = comparison['agrees'] if comparison['agrees'] is not None else 'unclear'
                if comparison['agrees'] is not True:
                    item['notes'].append(comparison['reason'])
        pairwise = []
        clear = [e for e in evidence if e['boundaryStatus'] == 'exact-boundary' and e.get('sequence')]
        for i, left in enumerate(clear):
            for right in clear[i + 1:]:
                pairwise.append({'left': {k: left[k] for k in ('parent', 'expression', 'occurrencePath')},
                                 'right': {k: right[k] for k in ('parent', 'expression', 'occurrencePath')},
                                 **compare_sequences(left['sequence'], right['sequence'])})
        if not anchor:
            for item in clear:
                item['notes'].append('No strict-majority candidate: retain pairwise count/name/direction/shape disagreements verbatim.')
        rejected = [{**{k: e[k] for k in ('parent', 'expression', 'qualifiers', 'occurrencePath')},
                     'reason': '; '.join(e['notes']) or 'no-clear-boundary', 'boundaryStatus': e['boundaryStatus']}
                    for e in evidence if not e['usableGeometry'] or e['boundaryStatus'] != 'exact-boundary' or e['agreesWithCandidate'] is not True]
        contexts = sorted({position_context(parse_ids(e['expression']), e['occurrencePath']) for e in evidence if e['boundaryStatus'] == 'exact-boundary'})
        record = {'targetGlyph': glyph, 'codePoint': f'U+{ord(glyph):04X}', 'recordIdentities': target['recordIdentities'],
                  'recordedStrokeCounts': {i['recordId']: recorded_counts.get(i['recordId']) for i in target['recordIdentities']},
                  'status': status, 'confidenceNote': 'Unreviewed AI audit of recorded compound geometry; not owner approval. '
                     + ('A representative occurrence supplies the candidate; exceptions and missing names remain explicit.' if anchor else 'No candidate emitted without a clear, reviewed boundary and a cross-parent majority where applicable.'),
                  'candidateStrokeCount': len(anchor['strokeIndices']) if anchor else None,
                  'candidateSequence': anchor['sequence'] if anchor else None,
                  'inferred': anchor is not None,
                  'inferenceNote': inference_note(status, evidence, rejected, len(contexts) <= 1),
                  'candidateReference': {k: anchor[k] for k in ('parent', 'expression', 'qualifiers', 'occurrencePath', 'strokeIndices', 'strokeCount', 'treeChecksum', 'geometryChecksum')} if anchor else None,
                  'evidence': evidence, 'pairwiseComparisons': pairwise, 'excludedOrConflictingParents': rejected,
                  'secondaryContext': [{**{k: e[k] for k in ('parent', 'expression', 'qualifiers', 'occurrencePath', 'directG')},
                                        'parentCodePoint': f'U+{ord(e["parent"]):04X}',
                                        'parentRecordIdentities': identities(e['parent'], rows, families),
                                        'exclusionReason': 'directG:false; secondary context only, excluded from all candidate votes'} for e in secondary[glyph]],
                  'compoundPositions': contexts, 'compoundPositionBias': len(contexts) <= 1,
                  'limitations': [LIMITATION, 'Position-specific compound compression, stroke variants and independent source naming remain possible. '
                                  + ('All clear evidence occupies one structural slot; a standalone form may differ.' if len(contexts) <= 1 else 'Multiple slots do not establish standalone convention.')]}
        records.append(record)
    if used_reviews != set(reviews):
        raise ValueError('Occurrence review contains an out-of-scope or absent source tuple')
    summary = {'indexedTokens': len(index), 'targets': len(records), 'targetRecordIdentities': sum(len(r['recordIdentities']) for r in records),
               'parentOccurrences': sum(len(r['evidence']) for r in records), 'reviewedOccurrences': len(reviews),
               'statuses': dict(sorted(Counter(r['status'] for r in records).items())),
               'candidateRecords': sum(r['candidateSequence'] is not None for r in records)}
    audit = {'schemaVersion': 1, 'reviewStatus': 'unreviewed-derived-candidate-audit',
             'displayLabel': 'Derived from character occurrences (unverified)', 'summary': summary,
             'sources': {key: enrichment_manifest['sources'][key] for key in ('babelstone', 'geometry')},
             'scope': 'Exact recorded Characters, Components and family-qualified component forms in direct-G expressions; parent kinds retained independently.',
             'checksumPolicy': {'repository-text-lf': 'UTF-8; replace CRLF with LF only. Preserve glyph identities, all other whitespace and ordering.',
                                'source-bytes': 'Exact original bytes for upstream npm archives and recorded parent geometry. No normalization or hash refresh.'},
             'comparisonPolicy': 'Zero-based ordered stroke indices. Normalize x/y separately to the whole selected occurrence bounds (writer y-up), retain original median vertices and resample 17 arc-length points. '
                 'Require verbatim recorded names and relative order, endpoint directions within 20 degrees and per-stroke RMS <= 0.18 in normalized coordinates; readable eight-sector direction labels are retained. '
                 'This tolerance is an audit heuristic, not certification of exact shape. Names are exact-glyph/count-matched source sequences; obvious basic-name/median-direction contradictions are retained as recordedName but leave candidate name null. '
                 'Complex type labels retain their source uncertainty; no replacement type is inferred. Missing/ambiguous names prevent unanimous classification; missing names alone never establish a conflict. '
                 'One vote per distinct parent; no strict majority is conflict. One clear parent is single-parent. Additional usable ambiguous occurrences are exceptions.',
             'inputs': dict(sorted(inputs.bindings.items())), 'eligibilityInventory': eligibility,
             'enrichmentInventory': {'files': len(envelopes), 'sha256': inventory_digest.hexdigest(),
                 'method': 'Sort lowercase-hex JSON filenames; SHA-256 of UTF-8 filename + NUL + repository-text-lf SHA-256 + LF for each envelope.'},
             'unsupportedExpressions': unsupported, 'records': records}
    return audit, inspection


def path_segments(path):
    """Read recorded absolute curves without inventing, flattening or joining paths."""
    token = r'[MLCQZ]|[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?'
    if re.sub(token, '', path).strip(' ,\t\r\n'):
        raise ValueError('Unsupported recorded path command')
    tokens = re.findall(token, path)
    segments, cursor = [], 0
    while cursor < len(tokens):
        command = tokens[cursor]
        cursor += 1
        if command not in ('M', 'L', 'C', 'Q', 'Z'):
            raise ValueError('Missing absolute path command')
        values = []
        while cursor < len(tokens) and tokens[cursor] not in ('M', 'L', 'C', 'Q', 'Z'):
            values.append(float(tokens[cursor]))
            cursor += 1
        arity = {'M': 2, 'L': 2, 'Q': 4, 'C': 6, 'Z': 0}[command]
        if (arity and (not values or len(values) % arity)) or (not arity and values):
            raise ValueError('Invalid recorded path coordinates')
        segments.append((command, values))
    return segments


def extract_geometry(row, identity):
    """Fit actual selected parent curves into writer space using one affine transform.

    Every source command, control point, median vertex and stroke order survives.
    Only a common positive uniform scale and translation changes coordinates.
    Catalogue counts remain source facts; differences are explicit practice notes.
    """
    ref = row['candidateReference']
    evidence = next(e for e in row['evidence'] if all(e[k] == ref[k] for k in
        ('parent', 'expression', 'qualifiers', 'occurrencePath', 'treeChecksum', 'geometryChecksum')))
    if evidence['boundaryStatus'] != 'exact-boundary' or evidence['agreesWithCandidate'] is not True:
        raise ValueError('Practice extraction requires a clear supporting occurrence')
    raw = (ROOT / evidence['geometryFile']).read_bytes()
    if sha(raw) != evidence['geometryChecksum']:
        raise ValueError('Parent geometry bytes changed before extraction')
    parent = json.loads(raw)
    indices = evidence['strokeIndices']
    segments = [path_segments(parent['strokes'][i]) for i in indices]
    medians = [parent['medians'][i] for i in indices]
    points = [p for median in medians for p in median]
    points += [[values[i], values[i + 1]] for stroke in segments for _, values in stroke for i in range(0, len(values), 2)]
    low = [min(p[k] for p in points) for k in (0, 1)]
    high = [max(p[k] for p in points) for k in (0, 1)]
    extent = max(high[k] - low[k] for k in (0, 1))
    if extent <= 0 or len(indices) != row['candidateStrokeCount']:
        raise ValueError('Invalid selected parent geometry')
    scale = 832 / extent
    shift = [512 - scale * (low[0] + high[0]) / 2, 388 - scale * (low[1] + high[1]) / 2]
    transform = lambda p: [round(p[k] * scale + shift[k], 6) for k in (0, 1)]
    strokes = []
    for stroke in segments:
        parts = []
        for command, values in stroke:
            coordinates = [v for i in range(0, len(values), 2) for v in transform(values[i:i + 2])]
            parts.append(' '.join([command, *[format(v, '.6f').rstrip('0').rstrip('.') if v != 0 else '0' for v in coordinates]]))
        strokes.append(' '.join(parts))
    geometry = {'format': 'mandarin-parent-extracted-strokes', 'schemaVersion': 1,
        'character': row['targetGlyph'], 'recordId': identity['recordId'], 'derived': True,
        'source': {**ref, 'parentGeometryFile': evidence['geometryFile'], 'kind': 'recorded-parent-occurrence',
                   'name': parent.get('source', {}).get('name', 'Hanzi Writer Data / Make Me a Hanzi') + ' · parent-extracted strokes',
                   'license': parent.get('source', {}).get('license', 'Arphic Public License')},
        'transform': {'kind': 'uniform-scale-and-translate', 'scale': scale, 'translate': shift,
                      'sourceBounds': [*low, *high], 'writerBounds': [96, -28, 928, 804]},
        'strokes': strokes, 'medians': [[transform(p) for p in median] for median in medians]}
    stem = f"{identity['recordKind'].lower()}-{ord(row['targetGlyph']):x}"
    if identity.get('formKey'):
        stem += f"-{identity['family']}-{identity['formKey']}"
    path = OUTLINES / f'{stem}.json'
    raw_export = encoded(geometry, compact=True)
    return path, raw_export


def runtime_data(audit, geometry_outputs=None):
    """Export drawable inferred orders with exact parent evidence and derived provenance."""
    if geometry_outputs is None:
        geometry_outputs = {}
    records, glyphs = {}, {}
    parent_fields = ('parent', 'parentCodePoint', 'parentRecordIdentities', 'parentFamilyForms',
                     'expression', 'qualifiers', 'occurrencePath', 'directG',
                     'treeChecksum', 'geometryChecksum', 'strokeCount', 'geometryFile',
                     'bindingsUsable', 'usableGeometry', 'strokeIndices', 'contiguous',
                     'boundaryStatus', 'strokeNames', 'strokeNameSource', 'agreesWithCandidate', 'notes')
    stroke_fields = ('name', 'recordedName', 'nameAlignment', 'direction', 'start', 'end')
    for row in audit['records']:
        if row['candidateSequence'] is None:
            continue
        for identity in row['recordIdentities']:
            record_id = identity['recordId']
            if record_id in records:
                raise ValueError(f'Duplicate runtime record identity: {record_id}')
            path, raw_geometry = extract_geometry(row, identity)
            geometry_outputs[path] = raw_geometry
            recorded_count = row['recordedStrokeCounts'].get(record_id)
            count_difference = recorded_count is not None and recorded_count != row['candidateStrokeCount']
            note = row['inferenceNote']
            if count_difference:
                note += f" Practice uses the {row['candidateStrokeCount']}-stroke compound-derived form; the catalogue records {recorded_count} strokes."
            records[record_id] = {**identity, 'glyph': row['targetGlyph'], 'codePoint': row['codePoint'],
                'status': row['status'], 'inferred': True,
                'displayLabel': audit['displayLabel'], 'inferenceNote': note,
                'strokeCount': row['candidateStrokeCount'],
                'recordedStrokeCount': recorded_count, 'countDifference': count_difference,
                'practice': {'drawAllowed': True, 'traceAllowed': True, 'recallAllowed': True,
                             'scoringAllowed': True, 'scoringScope': 'this-parent-extracted-derived-form'},
                'geometry': {'file': '/data/inferred-stroke-outlines/' + path.name,
                             'sha256': sha(raw_geometry), 'checksumMode': 'source-bytes', 'derived': True},
                'sequence': [{k: stroke[k] for k in stroke_fields} for stroke in row['candidateSequence']],
                'referenceOccurrence': row['candidateReference'],
                'parentOccurrences': [{k: parent[k] for k in parent_fields} for parent in row['evidence']],
                'excludedOrConflictingParents': row['excludedOrConflictingParents'],
                'compoundPositions': row['compoundPositions'], 'compoundPositionBias': row['compoundPositionBias'],
                'limitations': row['limitations']}
            glyphs.setdefault(row['targetGlyph'], []).append(record_id)
    return {'format': 'mandarin-inferred-stroke-orders', 'schemaVersion': 2,
            'displayLabel': audit['displayLabel'], 'inferredGlyphCount': len(glyphs), 'recordCount': len(records),
            'drawableGlyphCount': len(glyphs),
            'sources': audit['sources'],
            'auditBinding': {'file': 'reports/babelstone-stroke-candidates/audit.json',
                'sha256': fingerprint(encoded(audit, compact=True)), 'checksumMode': 'repository-text-lf'},
            'consumerPolicy': {'loadLazily': True, 'validateParentBindings': True,
                'preserveExactRecordIdentity': True, 'standaloneGeometry': False, 'parentExtractedGeometry': True,
                'traceAllowed': True, 'recallAllowed': True, 'scoringAllowed': True,
                'scoringScope': 'validated-parent-extracted-derived-form',
                'normalization': 'Direction start/end coordinates are normalized within the selected parent occurrence, with writer y increasing upward; they are not standalone paths.'},
            'glyphs': glyphs, 'records': records}


def position_context(tree, path):
    if not path:
        return 'root'
    parent = node_at(tree, path[:-1])
    return f"{parent['glyph']}:{path[-1]}"


def render_inspection(inspection):
    """Render the original compound paths and medians, never a standalone form."""
    parts = ['<!doctype html><meta charset="utf-8"><title>BabelStone occurrence audit</title>',
        '<style>body{font:14px system-ui;margin:20px}section{break-inside:avoid;border-top:2px solid #999;padding-top:8px}.grid{display:flex;flex-wrap:wrap;gap:12px}article{width:205px}svg{width:200px;height:200px;border:1px solid #bbb}pre{white-space:pre-wrap;font:12px monospace}h2{margin-bottom:6px}</style>',
        '<h1>Compound occurrence geometry — unverified audit</h1><p>Blue: reviewed/suggested indices. Gray: other recorded strokes. Red: original median start/order. A suggestion is not a mapping. Original paths: Hanzi Writer Data / Make Me a Hanzi (Arphic Public License); supplementary outlines: AnimCJK, see repository notices.</p>']
    groups = defaultdict(list)
    for row in inspection:
        groups[row['targetGlyph']].append(row)
    for glyph, rows in groups.items():
        parts.append(f'<section id="u{ord(glyph):x}"><h2>{glyph} U+{ord(glyph):04X}</h2><div class="grid">')
        for row in rows:
            selected = row['strokeIndices'] if row['strokeIndices'] is not None else row['inspectionSuggestion'] or []
            paths, numbers = [], []
            for i, (path, median) in enumerate(zip(row['strokes'], row['medians'])):
                color = '#2864b8' if i in selected else '#c6c6c6'
                paths.append(f'<path fill="{color}" d="{html.escape(path, quote=True)}"/>')
                xy = ' '.join(f'{x},{y}' for x, y in median)
                paths.append(f'<polyline points="{xy}" fill="none" stroke="#b63232" stroke-width="3"/>')
                x, y = median[0]
                numbers.append(f'<text x="{x}" y="{900-y}" fill="#a00000" font-size="51">{i}</text>')
            parts.append('<article><b>' + html.escape(row['parent'] + ' ' + row['expression']) + '</b>'
                + '<svg viewBox="0 0 1024 1024"><g transform="translate(0,900) scale(1,-1)">' + ''.join(paths) + '</g>' + ''.join(numbers) + '</svg><pre>'
                + html.escape(f"{row['recordedDecomposition']}\nselected {selected}\n" + '\n'.join(f'{i}:{n}' for i, n in enumerate(row['allStrokeNames'] or []))) + '</pre></article>')
        parts.append('</div></section>')
    return '\n'.join(parts).encode('utf-8')


def markdown(audit):
    summary = audit['summary']
    lines = ['# BabelStone-derived stroke candidate audit', '',
        '**Derived from character occurrences (unverified).** This audit and its separate runtime metadata handoff change no catalogue, source trees, occurrence bindings, recorded outlines or frontend behavior.', '',
        f"{summary['targets']} exact target glyphs / {summary['targetRecordIdentities']} record identities; {summary['parentOccurrences']} direct-G occurrences. {summary['candidateRecords']} candidate sequences.", '',
        'The [JSON audit](audit.json) retains every source tuple, path, rejected/secondary occurrence, exact record kind and checksum. [Candidates](candidates.json) contain the derived subset only. [Geometry inspection](geometry.html) renders the original compound paths, medians and zero-based stroke numbers; blue selections are occurrence-scoped.', '',
        'Each inferred case carries its own `inferred: true` flag and `inferenceNote`, naming its supporting parent examples and retaining any exceptions. The other cases receive no inferred-order note.', '',
        'The frontend data handoff is [`/data/inferred-stroke-orders.json`](../../public/data/inferred-stroke-orders.json); its [contract](../../public/data/INFERRED_STROKE_ORDERS.md) describes exact-ID lookup and required parent-binding checks. UI implementation is separate.', '',
        '## 𠂆 test case', '',
        'BabelStone records **反 → ⿸𠂆又** (direct-G). Its Hanzi decomposition is **⿸厂又**. **厂 and 𠂆 remain different exact glyphs.** The 厂 mapping is not renamed, transferred or treated as identity evidence. Candidate strokes require independent inspection of the original compound geometry, with 又 and the other parent parts accounted for. 戶 → ⿸𠂆{50} retains opaque token {50}; the 尸 mapping does not define 𠂆’s boundary.', '',
    ]
    example = next((r for r in audit['records'] if r['targetGlyph'] == '𠂆'), None)
    if example:
        lines.extend([f"Result: **{example['status']}**, with a **{example['candidateStrokeCount']}-stroke** candidate **撇 → 撇** from 反/斤/盾/质. Both strokes travel leftward/downward: a short upper sweep followed by the long descending left stroke. These are descriptions of compound medians, not standalone paths.", '',
            '| Parent | Direct-G expression / qualifiers | Selected indices (zero-based) | Recorded names | Finding |',
            '| --- | --- | --- | --- | --- |'])
        for item in example['evidence']:
            names = ' · '.join(item['strokeNames'] or []).replace('|', '\\|') or '—'
            finding = item.get('comparison', {}).get('reason', item['boundaryStatus'])
            lines.append(f"| {item['parent']} | {item['expression']} / {item['qualifiers']} | {item['strokeIndices']} | {names} | {finding} |")
        lines.extend(['', '㐆 and 虒 retain **撇 → 竖撇** as recorded name exceptions. 戶 stays **ambiguous-boundary**: its 尸 mapping already consumes [1,2,3], leaving only [0]. A putative [0,3] span would split that mapping and change the upper-stroke direction; it is not accepted. All clear occurrences are in an upper-left enclosure, so **compound-position bias remains**.', ''])
    lines.extend(['## Results', '', '| Target | Record identities | Status | Candidate strokes | Clear / all occurrences |', '| --- | --- | --- | --- | --- |'])
    for row in audit['records']:
        names = ' · '.join((x['name'] or '(name unavailable)').replace('|', '\\|') for x in row['candidateSequence']) if row['candidateSequence'] else '—'
        clear = sum(e['boundaryStatus'] == 'exact-boundary' for e in row['evidence'])
        ids = ', '.join(x['recordId'] for x in row['recordIdentities'])
        lines.append(f"| {row['targetGlyph']} {row['codePoint']} | {ids} | {row['status']} | {names} | {clear} / {len(row['evidence'])} |")
    lines.extend(['', '## Method and limits', '', audit['comparisonPolicy'], '',
        'A reviewed boundary is an AI audit finding, never owner approval. Graphical membership alone cannot establish boundaries. Original mapping labels and unknown strokes remain in the inspection evidence. All other strokes must be accounted for before accepting a boundary; overlapping or partly consumed neighboring components stay ambiguous. Parent kinds are separate identities, but one glyph never supplies two independent parent votes.', '',
        'Only exact recorded standalone parent geometry with matching tree, raw geometry SHA-256, count and a valid full recorded mapping partition is usable. Missing/derived parent geometry cannot feed another derivation. Secondary non-direct-G expressions contribute no primary votes. Numbered/PUA tokens remain opaque. Source-only tokens without an exact catalogue/family-form record remain in the eligibility inventory.', '',
        'Checksums for repository-owned text use UTF-8 with CRLF converted to LF **only**; Unicode, meaningful whitespace and ordering remain exact. Downloaded/pinned archives and all recorded geometry use original bytes. A stale review fails generation/checking; neither geometry nor historical bindings are normalized or refreshed.', '',
        LIMITATION, '',
        '## Reproduce', '', 'From the repository root:', '', '```sh',
        'python scripts/audit-babelstone-stroke-candidates.py --write',
        'python scripts/audit-babelstone-stroke-candidates.py --check',
        'python scripts/audit-babelstone-stroke-candidates.test.py', '```', '',
        'Requires local repository data, Node and the installed cnchar-order 3.2.6 bytes matching the pinned npm archive. No network, runtime regeneration or source downloads occur.', ''])
    return '\n'.join(lines).encode('utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--write', action='store_true')
    modes.add_argument('--check', action='store_true')
    modes.add_argument('--inspect', action='store_true')
    args = parser.parse_args()
    audit, inspection = collect()
    geometry_outputs = {}
    runtime = runtime_data(audit, geometry_outputs)
    from source_derived_strokes import extend_runtime
    construction_report = extend_runtime(sys.modules[__name__], runtime, geometry_outputs)
    candidates = {'schemaVersion': 1, 'displayLabel': audit['displayLabel'], 'limitations': LIMITATION,
                  'records': [row for row in audit['records'] if row['candidateSequence'] is not None]}
    outputs = {OUT / 'audit.json': encoded(audit, compact=True), OUT / 'candidates.json': encoded(candidates, compact=True),
               OUT / 'audit.md': markdown(audit), OUT / 'geometry.html': render_inspection(inspection),
               RUNTIME: encoded(runtime, compact=True), **geometry_outputs}
    if args.inspect:
        OUT.mkdir(exist_ok=True)
        (OUT / 'inspection.json').write_bytes(encoded(inspection))
        (OUT / 'geometry.html').write_bytes(outputs[OUT / 'geometry.html'])
    elif args.write:
        OUT.mkdir(exist_ok=True)
        OUTLINES.mkdir(exist_ok=True)
        for path, raw in outputs.items():
            path.write_bytes(raw)
    elif args.check:
        for path, expected in outputs.items():
            mode = 'source-bytes' if path.parent == OUTLINES else 'repository-text-lf'
            if not path.exists() or fingerprint(path.read_bytes(), mode) != fingerprint(expected, mode):
                raise ValueError(f'Generated output differs: {path.relative_to(ROOT).as_posix()}')
    else:
        parser.error('Choose --write, --check or --inspect')
    print(json.dumps({'babelStone': audit['summary'], 'sourceConstructions': construction_report['summary'],
                      'totalDrawableInferredGlyphs': runtime['drawableGlyphCount']}, ensure_ascii=True))


if __name__ == '__main__':
    main()
