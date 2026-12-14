"""Check the frozen remaining groups smaller than 133 positions.

Reuses checksum-verified pages already acquired today; new snapshots have their
own directory and manifest. The earlier 531-position review stays unchanged.
Only exact-position choices supported by explicit detailed names are eligible.
"""
import argparse
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('stroke_web', ROOT / 'scripts/review-stroke-name-web-evidence.py')
web = importlib.util.module_from_spec(spec)
spec.loader.exec_module(web)
TARGETS = web.DIRECTORY / 'targets-smaller.json'
MANIFEST = web.DIRECTORY / 'manifest-smaller.json'
REPORT = ROOT / 'reports/stroke-name-smaller-groups-web-review.json'


def freeze_scope():
    if TARGETS.exists():
        return
    batches_path = ROOT / 'reports/stroke-name-review-batches.json'
    batches = web.policy.load(batches_path)
    groups = [g for g in batches['groups'] if g['scope'] == 'whole-character' and g['occurrences'] < 133]
    assert len(groups) == 17 and sum(g['occurrences'] for g in groups) == 408
    web.save(TARGETS, {'auditSha256': web.sha(web.policy.INPUT.read_bytes()),
                      'batchSnapshotSha256': web.sha(batches_path.read_bytes()),
                      'description': 'Frozen 408-position smaller-group scope after the earlier 398 website choices; not owner approvals.',
                      'groups': groups})


def build(verify_raw=False):
    return web.build(TARGETS, MANIFEST, verify_median_order=True, verify_raw=verify_raw)


def markdown(data):
    text = web.markdown(data)
    text = text.replace('# Website review of three stroke-name pairs', '# Website review of the 17 smaller stroke-name groups')
    text = text.replace('stroke-name-web-review.', 'stroke-name-smaller-groups-web-review.')
    text = text.replace('all 531 parent-character occurrences', 'all 408 parent-character occurrences')
    text = text.replace('scripts/review-stroke-name-web-evidence.py', 'scripts/review-smaller-stroke-name-groups.py')
    text += ('\n## Hanzi Writer order checks\n\n'
             'The app’s actual Hanzi Writer sequence is the position reference. In addition to count and '
             'source-sequence compatibility, this review rejects whole website sequences containing a '
             'clear basic-direction contradiction against the bound Hanzi Writer medians. The ledger '
             'lists each rejected source position and trajectory. Dot length is never used to assign a '
             'name; curved/compound conventions remain unassessed. A sequence without a detected '
             'contradiction is compatible with this check, not independently certified. No source '
             'names are shifted to another position to conceal a regional order difference.\n')
    return text


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    for name in ['acquire', 'write', 'check']:
        mode.add_argument('--' + name, action='store_true')
    parser.add_argument('--verify-raw', action='store_true', help='Require and reparse the original local source snapshots.')
    args = parser.parse_args()
    if args.acquire:
        freeze_scope()
        web.acquire(TARGETS, MANIFEST, seed_manifest=web.MANIFEST, raw_directory='raw/smaller', extra_glyphs=web.EXTRA_GLYPHS)
    else:
        data = build(verify_raw=args.verify_raw)
        files = {REPORT: (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode(),
                 REPORT.with_suffix('.md'): markdown(data).encode(), REPORT.with_suffix('.csv'): web.spreadsheet(data)}
        for path, raw in files.items():
            if args.write:
                path.write_bytes(raw)
            else:
                assert path.read_bytes() == raw, f'Stale smaller-group review: {path}'
        print(json.dumps(data['summary'], indent=2))
