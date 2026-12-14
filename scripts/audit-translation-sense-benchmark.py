"""Compare the frozen old heuristic with the separately authored 50-reading benchmark.

Pair counts measure gloss grouping disagreements, not independent linguistic
certification. Metadata units are excluded from semantic grouping comparisons.
"""
import argparse
import hashlib
import json
from pathlib import Path
import importlib.util

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-readings/senses'
spec = importlib.util.spec_from_file_location('sense_compiler', Path(__file__).with_name('import-translation-senses.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def build():
    plan = json.loads((INPUT / 'benchmark-review.json').read_bytes())
    baseline = json.loads((INPUT / 'benchmark-baseline.json').read_bytes())
    decisions = {(e['glyph'], e['pinyin']): e for e in plan['entries'] if e.get('benchmark')}
    assert len(decisions) == len(baseline['entries']) == 50
    cases = []
    for old in baseline['entries']:
        selected = decisions[(old['glyph'], old['pinyin'])]
        assert old['meaningSha256'] == selected['meaningSha256']
        units = module.gloss_units(selected['recordedMeaning'])
        expected = {unit: group for group, sense in enumerate(selected['groups']) for unit in sense['units']}
        actual, seen = {}, set()
        for group, sense in enumerate(old['grouping']):
            for gloss in sense['glosses']:
                index = next(i for i, unit in enumerate(units) if i not in seen and unit['text'] == gloss['text'])
                seen.add(index)
                actual[index] = group
        assert set(expected) <= set(actual)
        pairs = [(left, right) for left in expected for right in expected if left < right]
        over = [(l, r) for l, r in pairs if expected[l] == expected[r] and actual[l] != actual[r]]
        under = [(l, r) for l, r in pairs if expected[l] != expected[r] and actual[l] == actual[r]]
        cases.append({'glyph': old['glyph'], 'pinyin': old['pinyin'],
                      'beforeSenseCount': len(old['grouping']), 'reviewedSenseCount': len(selected['groups']),
                      'overSplitPairs': over, 'underSplitPairs': under})
    return {'schemaVersion': 1, 'date': plan['date'], 'baselineCommit': baseline['baselineCommit'],
            'method': 'Pairwise grouping disagreement against 50 AI-authored manual editorial partitions; not independent external accuracy certification. The same source units retain their exact texts. Every pair of lexical gloss units is compared; pronunciation/measure-word metadata is excluded.',
            'baselineSha256': hashlib.sha256((INPUT / 'benchmark-baseline.json').read_bytes()).hexdigest(),
            'summary': {'readings': 50, 'readingsWithOverSplitting': sum(bool(c['overSplitPairs']) for c in cases),
                        'readingsWithUnderSplitting': sum(bool(c['underSplitPairs']) for c in cases),
                        'overSplitPairs': sum(len(c['overSplitPairs']) for c in cases),
                        'underSplitPairs': sum(len(c['underSplitPairs']) for c in cases)},
            'cases': cases}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--write', action='store_true')
    modes.add_argument('--check', action='store_true')
    args = parser.parse_args()
    report = build()
    target = ROOT / 'reports/catalogue-translation-sense-benchmark.json'
    expected = (json.dumps(report, ensure_ascii=False, indent=2) + '\n').encode('utf8')
    if args.write:
        target.write_bytes(expected)
    else:
        assert target.read_bytes() == expected, 'Stale sense benchmark report'
    print(json.dumps(report['summary']))
