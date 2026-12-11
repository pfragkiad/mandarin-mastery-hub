"""Verify returned AI review files structurally without applying proposals or approvals."""
import argparse
from collections import Counter
import csv
import hashlib
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / 'reports/tatoeba-word-review'
OUTPUT = REPORT / 'returned-review-validation.json'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def read_rows(path, separator='\t'):
    return list(csv.DictReader(io.StringIO(path.read_text(encoding='utf-8-sig')), delimiter=separator))


def verify(folder):
    baseline = {r['id']: r for r in read_rows(folder / 'review.tsv')}
    chain_path = folder / 'reviews/chain.json'
    chain = json.loads(chain_path.read_bytes())
    versions, previous, prior_outputs, prior_rows = [], None, None, None
    for version in chain['versions']:
        path = (folder / 'reviews' / version['path']).resolve()
        if not path.is_relative_to(folder.resolve()):
            raise ValueError('Review path outside its handoff')
        rows = read_rows(path / 'review.tsv')
        if rows != read_rows(path / 'review.csv', ',') or len(rows) != len(baseline) or len({r['id'] for r in rows}) != len(rows):
            raise ValueError('CSV/TSV coverage or identity mismatch')
        if {r['id'] for r in rows} != set(baseline):
            raise ValueError('Changed reviewed ID set')
        summary = json.loads((path / 'summary.json').read_bytes())
        for name, metadata in version['outputs'].items():
            raw = (path / name).read_bytes()
            if sha(raw) != metadata['sha256'] or len(raw) != metadata['bytes'] or summary['outputs'][name] != metadata:
                raise ValueError('Changed review output checksum')
        result = {'version': version['version'], 'rows': len(rows), 'outputHashesVerified': True}
        if previous is not None:
            if version['parentVersion'] != previous or version['parentOutputsSha256'] != prior_outputs:
                raise ValueError('Changed review predecessor binding')
            for row in rows:
                if any(row[k] != baseline[row['id']][k] for k in row if not k.startswith('reviewer_')):
                    raise ValueError('Review overwrote original/source/AI columns')
                if row['reviewer_status'] not in {'Pass', 'Minor_Review', 'Needs_Fix', 'Uncertain'}:
                    raise ValueError('Missing or unknown returned review status')
            statuses = dict(Counter(r['reviewer_status'] for r in rows))
            if statuses != summary['reviewerStatus']:
                raise ValueError('Returned status counts mismatch')
            if dict(Counter(r['reviewer_spoken_suitability'] for r in rows)) != summary['reviewerSpokenSuitability']:
                raise ValueError('Returned register counts mismatch')
            for key in ('sentence', 'pinyin', 'translation'):
                if sum(bool(r['reviewer_proposed_' + key]) for r in rows) != summary['proposals'][key]:
                    raise ValueError('Returned proposal counts mismatch')
            if (path / 'delta.json').exists():
                delta = json.loads((path / 'delta.json').read_bytes())
                changed = {r['id'] for r in rows if r != prior_rows[r['id']]}
                if changed != {r['id'] for r in delta['changes']}:
                    raise ValueError('Delta does not identify every changed review row')
                indexed = {r['id']: r for r in rows}
                for change in delta['changes']:
                    if any(indexed[change['id']][k] != v for k, v in change['after'].items()) or any(prior_rows[change['id']][k] != v for k, v in change['before'].items()):
                        raise ValueError('Delta before/after cells mismatch')
                result['changesFromParent'] = len(changed)
            result.update(statuses=statuses, proposals=summary['proposals'], originalBindingsPreserved=True,
                passRowsWithChineseOrEnglishChanges=sum(r['reviewer_status'] == 'Pass' and any(r['reviewer_proposed_' + field] and r['reviewer_proposed_' + field] != r[original] for field, original in [('sentence', 'sentence'), ('translation', 'translation')]) for r in rows))
        versions.append(result)
        previous, prior_outputs, prior_rows = version['version'], version['outputs'], {r['id']: r for r in rows}
    if chain['latestVersion'] != previous:
        raise ValueError('Latest review version mismatch')
    return {'path': folder.relative_to(ROOT).as_posix(), 'chainSha256': sha(chain_path.read_bytes()), 'latestVersion': previous, 'versions': versions}


def generate():
    data = {'schemaVersion': 1, 'date': '2026-12-11',
        'scope': 'Structural verification of returned AI reviews: coverage, exact original/source bindings, CSV/TSV equivalence, checksums, predecessor links, counts and deltas. Not a new linguistic review, independent external certification or publication.',
        'chains': [verify(path) for path in (REPORT, REPORT / 'batch-002', REPORT / 'review-500')],
        'runtimeChanges': False, 'proposalsApplied': False}
    return (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    raw = generate()
    if args.write:
        OUTPUT.write_bytes(raw)
    elif not OUTPUT.exists() or OUTPUT.read_bytes() != raw:
        raise SystemExit('Stale returned-review verification')
    print('Verified all three returned AI review chains; no proposals applied')
