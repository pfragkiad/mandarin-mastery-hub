#!/usr/bin/env python3
"""Generate public/data/vocabulary/vocabulary-summary.json (~30-50 KB).

Provides exact total word/phrase counts and a compact Level 1-3 seed pool so the Start
page (/) renders immediately without downloading all 45+ MB of vocabulary JSONs.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOCAB_DIR = ROOT / 'src/data/vocabulary'
OUT_PATH = ROOT / 'public/data/vocabulary/vocabulary-summary.json'


def sample_evenly(items: list[dict], limit: int) -> list[dict]:
    if len(items) <= limit:
        return items
    step = len(items) / limit
    return [items[int(i * step)] for i in range(limit)]


def main():
    index = json.loads((VOCAB_DIR / 'index.json').read_text('utf-8'))
    entries = []
    for part in index['parts']:
        entries.extend(json.loads((VOCAB_DIR / part).read_text('utf-8')))

    word_count = 0
    phrase_count = 0
    seen_sentences: set[str] = set()
    for e in entries:
        if e.get('entryKind') == 'phrase':
            phrase_count += 1
        elif e.get('entryKind') == 'word':
            word_count += 1
            for ex in e.get('examples') or []:
                s = (ex.get('simplified') or '').strip()
                if s and s not in seen_sentences:
                    seen_sentences.add(s)
                    phrase_count += 1

    seed_entries = []
    for lvl in (1, 2, 3):
        part_entries = json.loads((VOCAB_DIR / f'level-{lvl}.json').read_text('utf-8'))
        words_with_ex = [e for e in part_entries if e.get('entryKind') == 'word' and e.get('examples')]
        seed_entries.extend(sample_evenly(words_with_ex, 20))
        seed_entries.extend([e for e in part_entries if e.get('entryKind') == 'phrase'])

    payload = {
        'wordCount': word_count,
        'phraseCount': phrase_count,
        'seedEntries': seed_entries,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    encoded = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    OUT_PATH.write_bytes(encoded)
    print(f'Wrote {OUT_PATH.relative_to(ROOT)}: {len(seed_entries)} seed entries, wordCount={word_count}, phraseCount={phrase_count} ({len(encoded):,} bytes)')


if __name__ == '__main__':
    main()
