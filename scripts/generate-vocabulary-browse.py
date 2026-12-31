"""Generate a complete filter/sort index; full cards still use unchanged level parts.

Repository-text fingerprints canonicalize UTF-8 CRLF to LF only. This never
normalizes glyphs, source fields, meaningful whitespace or recorded entry order.
"""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'src/data/vocabulary'
OUTPUT = ROOT / 'public/data/vocabulary/browse-index.json'
FIELDS = ('id', 'simplified', 'traditional', 'pinyinDisplay', 'meanings', 'entryKind',
          'hskLevel', 'hskVersion', 'hsk_index', 'categoryId', 'categoryIds',
          'partOfSpeech', 'sourceName', 'style', 'sentenceSource')
META_FIELDS = ('posLabels', 'primarySubtopicId', 'subtopicIds')


def canonical(data):
    return data.replace(b'\r\n', b'\n')


def generate():
    raw_index = (SOURCE / 'index.json').read_bytes()
    index = json.loads(raw_index)
    entries, parts, fingerprints = [], {}, {'index.json': hashlib.sha256(canonical(raw_index)).hexdigest()}
    for name in index['parts']:
        raw = (SOURCE / name).read_bytes()
        fingerprints[name] = hashlib.sha256(canonical(raw)).hexdigest()
        for entry in json.loads(raw):
            if entry['id'] in parts:
                raise ValueError('Duplicate exact vocabulary ID: ' + entry['id'])
            parts[entry['id']] = name
            compact = {key: entry[key] for key in FIELDS if key in entry}
            metadata = entry.get('studyMetadata') or {}
            selected = {key: metadata[key] for key in META_FIELDS if key in metadata}
            # These exact occurrences drive source-context meaning resolution;
            # unrelated importer evidence stays in the unchanged full record.
            if entry.get('sourceName') == 'Meaning reference context' and 'meaningSource' in metadata:
                selected['meaningSource'] = metadata['meaningSource']
            if selected:
                compact['studyMetadata'] = selected
            entries.append(compact)
    order = index.get('entryOrder')
    if order:
        by_id = {entry['id']: entry for entry in entries}
        if len(set(order)) != len(entries) or set(order) != set(by_id):
            raise ValueError('Invalid recorded vocabulary order')
        entries = [by_id[record_id] for record_id in order]
    data = {'schemaVersion': 1, 'fingerprintPolicy': 'UTF-8 CRLF-to-LF only',
            'sourceFiles': fingerprints, 'entries': entries, 'partsById': parts}
    return (json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n').encode('utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    generated = generate()
    if args.check:
        if not OUTPUT.exists() or canonical(OUTPUT.read_bytes()) != generated:
            raise SystemExit('Vocabulary browse index needs regeneration')
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_bytes(generated)
    print(f'Verified vocabulary browse index ({len(generated):,} bytes)')
