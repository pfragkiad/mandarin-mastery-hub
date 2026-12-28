"""Apply reviewed English prefixes to reference-only word meanings; preserve raw notes.

Run with --write after base imports, then regenerate lesson/vocabulary summaries,
public mirrors and word frequencies. --check rejects unapplied or changed tuples.
Only the exact reviewed meanings field is written; no readings/audio are inferred.
"""
import argparse
import copy
import gzip
import hashlib
import json
from pathlib import Path
import re

from vocabulary_store import read_vocabulary, write_vocabulary

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / 'importer/data/vocabulary-glosses/review.json'
REPORT = ROOT / 'reports/vocabulary-reference-glosses.json'
NOTE = re.compile(r'^(?:see\s+[^\x00-\x7f]|(?:old |erhua |Taiwan )?variant of\s|used in\s|abbr\. for\s)', re.I)


def canonical_bytes(raw):
    """Repository-owned UTF-8 text: CRLF -> LF only, preserving every other byte."""
    raw.decode('utf-8')
    return raw.replace(b'\r\n', b'\n')


def encode(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def identity(entry):
    """Bind exact record/form/reading/source; pronunciation notation is never normalized."""
    return {key: entry.get(key) for key in ('id', 'simplified', 'traditional', 'pinyinDisplay', 'entryKind')} | {
        'meaningSource': (entry.get('studyMetadata') or {}).get('meaningSource')}


def load_review(path=REVIEW):
    raw = Path(path).read_bytes()
    review = json.loads(raw)
    source = review['dictionary']
    source_raw = (ROOT / source['path']).read_bytes()
    require(hashlib.sha256(source_raw).hexdigest() == source['sha256'], 'Changed exact-byte CC-CEDICT input')
    lines = set(gzip.decompress(source_raw).decode('utf-8').splitlines())
    require(review['schemaVersion'] == 1, 'Unsupported vocabulary gloss review')
    require(len({r['identity']['id'] for r in review['rows']}) == len(review['rows']), 'Duplicate reviewed record')
    for row in review['rows']:
        require(row['identity']['entryKind'] == 'word', 'Only explicit word records qualify')
        require(row['originalMeanings'] and all(NOTE.match(m) for m in row['originalMeanings']), 'Review requires reference-only original meanings')
        require(row['identity']['meaningSource']['source_entry'] in lines, 'Changed original dictionary tuple')
        require(all(line in lines for line in row['evidenceEntries']), 'Changed intermediate dictionary evidence')
        require(row['prefixes'], 'Missing reviewed English prefix')
        for prefix in row['prefixes']:
            evidence = prefix['sourceEntry']
            require(evidence in lines, 'Changed prefix dictionary evidence')
            glosses = evidence.split('] /', 1)[1][:-1].split('/')
            # CEDICT's literal fraction 1/15 contains a slash too. A reviewed contiguous
            # span may retain several slash-separated units verbatim, never truncate it.
            require(any(prefix['text'] == '/'.join(glosses[start:end])
                        for start in range(len(glosses)) for end in range(start + 1, len(glosses) + 1)),
                    'Prefix must be an exact dictionary gloss span')
            require(not NOTE.match(prefix['text']), 'A reference is not an English translation')
            require(prefix['scope'] == '' or prefix['scope'].startswith('(in ')
                    and prefix['scope'].endswith(') '), 'Compound translations require explicit context')
    return review


def prefixed_meanings(row):
    return list(dict.fromkeys(p['scope'] + p['text'] for p in row['prefixes'])) + row['originalMeanings']


def original_meanings(entry, rows):
    """Accept only exact reviewed prefixes when comparing a replay to its raw base import."""
    row = rows.get(entry['id'])
    if row and identity(entry) == row['identity'] and entry['meanings'] == prefixed_meanings(row):
        return row['originalMeanings']
    return entry['meanings']


def apply(data, review):
    updated = copy.deepcopy(data)
    entries = {e['id']: e for e in updated['entries']}
    for row in review['rows']:
        entry = entries.get(row['identity']['id'])
        require(entry is not None, 'Missing reviewed vocabulary record: ' + row['identity']['id'])
        require(identity(entry) == row['identity'], 'Changed reviewed vocabulary identity: ' + entry['id'])
        expected = prefixed_meanings(row)
        require(entry['meanings'] in (row['originalMeanings'], expected), 'Changed reviewed meanings: ' + entry['id'])
        entry['meanings'] = expected
    return updated


def audit(data, review):
    """Account for every original reference-only record, including already translated variants."""
    entries = {e['id']: e for e in data['entries']}
    rows = {r['identity']['id']: r for r in review['rows']}
    variants = json.loads((ROOT / 'src/data/vocabulary/variant-glosses.json').read_text('utf-8'))
    variants = {r['id']: r for r in variants['rows']}
    inventory = {r['id']: r for r in review['inventory']}
    actual = {e['id'] for e in data['entries'] if e.get('entryKind') == 'word' and e.get('meanings')
              and all(NOTE.match(m) for m in original_meanings(e, rows))}
    require(actual == inventory.keys(), 'Reference-only word inventory changed; review new or changed records')
    results = []
    for record_id, item in inventory.items():
        entry = entries[record_id]
        require(original_meanings(entry, rows) == item['originalMeanings'], 'Changed reference inventory meanings')
        if record_id in rows:
            require(entry['meanings'] == prefixed_meanings(rows[record_id]), 'Unapplied reviewed translation')
        elif item['disposition'] == 'existing-variant-gloss':
            require(record_id in variants and variants[record_id]['recordedMeanings'] == entry['meanings'], 'Missing existing variant translation')
        else:
            require(item['disposition'] in ('explicit-English-abbreviation', 'naming-function'), 'Unresolved reference-only record')
        results.append({'id': record_id, 'headword': entry['simplified'], 'pinyin': entry['pinyinDisplay'],
                        'disposition': item['disposition'], 'meanings': entry['meanings'], 'reason': item['reason']})
    return {'schemaVersion': 1, 'reviewSha256Utf8CrlfToLf': hashlib.sha256(canonical_bytes(REVIEW.read_bytes())).hexdigest(),
            'dictionary': review['dictionary'], 'wordRecordsChecked': sum(e.get('entryKind') == 'word' for e in data['entries']),
            'referenceOnlyRecordsReviewed': len(results), 'prependedRecords': len(rows), 'rows': results}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    review = load_review()
    current = read_vocabulary()
    updated = apply(current, review)
    report = encode(audit(updated, review))
    if args.write:
        write_vocabulary(updated)
        REPORT.write_bytes(report)
    else:
        require(current == updated, 'Unapplied reviewed vocabulary translations')
        require(REPORT.exists() and canonical_bytes(REPORT.read_bytes()) == report, 'Stale vocabulary gloss report')
    print(f'{"Applied" if args.write else "Verified"} English prefixes for {len(review["rows"])} word records')


if __name__ == '__main__':
    main()
