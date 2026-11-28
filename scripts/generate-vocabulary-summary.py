#!/usr/bin/env python3
"""Generate public/data/vocabulary/vocabulary-summary.json and search-index.json.

- vocabulary-summary.json (~30 KB gzipped): exact word/phrase counts + compact Level 1-3 seed
  for instant Start (/) rendering.
- search-index.json (< 1 MB gzipped): compact tuple index of all words and sentence phrases
  so Global Search (Ctrl+K) searches all HSK 1-9 words & sentences without downloading 45 MB.
"""
import gzip
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOCAB_DIR = ROOT / 'src/data/vocabulary'
SUMMARY_PATH = ROOT / 'public/data/vocabulary/vocabulary-summary.json'
SEARCH_PATH = ROOT / 'public/data/vocabulary/search-index.json'

LATIN_PUNCT = str.maketrans({'。': '.', '？': '?', '！': '!', '，': ',', '、': ',', '；': ';', '：': ':', '（': '(', '）': ')'})


def sample_evenly(items: list[dict], limit: int) -> list[dict]:
    if len(items) <= limit:
        return items
    step = len(items) / limit
    return [items[int(i * step)] for i in range(limit)]


def example_pinyin(ex: dict) -> str:
    if ex.get('pinyinDisplay') is not None:
        return ex['pinyinDisplay']
    joined = ' '.join((tok.get('pinyin') or tok.get('text') or '') for tok in ex.get('tokens') or [])
    joined = re.sub(r'\s+([,.!?;:%，。！？；：、])', r'\1', joined)
    return joined.translate(LATIN_PUNCT)


def align_sentence_ending(pinyin: str, translation: str) -> str:
    py = (pinyin or '').strip()
    tr = (translation or '').strip()
    if not py or not tr:
        return translation or ''
    mark = py[-1]
    if mark not in '.!?':
        return translation or ''
    if tr[-1] in '.!?':
        return tr[:-1] + mark
    return tr + mark


def order_examples(examples: list[dict]) -> list[dict]:
    rank = {'conversational': 0, 'written': 1}
    return sorted(examples, key=lambda ex: rank.get(ex.get('style'), 2))


def entry_type_label(e: dict) -> str:
    pos = (e.get('partOfSpeech') or '').strip()
    style = (e.get('sentenceSource') or {}).get('style') or e.get('style')
    if not pos and e.get('entryKind') == 'phrase' and style in ('conversational', 'written'):
        return 'Example Phrase'
    return pos or 'Unspecified'


def build_search_rows(entries: list[dict]) -> list[list]:
    rows: list[list] = []
    # 1. All recorded entries (words + standalone phrases)
    for e in entries:
        ordered_ex = order_examples(e.get('examples') or [])
        first = ordered_ex[0] if ordered_ex else None
        translation = align_sentence_ending(example_pinyin(first), first.get('english', '')) if first else ''
        meaning = '; '.join(e.get('meanings') or [])
        rows.append([
            e['id'],
            e['simplified'],
            e['pinyinDisplay'],
            meaning,
            translation,
            entry_type_label(e),
            1 if e.get('entryKind') == 'phrase' else 0,
            e.get('hskLevel'),
        ])

    # 2. Distinct sentence phrases derived from words (matching sentencePhraseEntries)
    groups: dict[str, tuple[dict, list[dict]]] = {}
    for w in entries:
        if w.get('entryKind') != 'word':
            continue
        for ex in w.get('examples') or []:
            s = (ex.get('simplified') or '').strip()
            if not s:
                continue
            if s not in groups:
                groups[s] = (ex, [w])
            elif all(p['id'] != w['id'] for p in groups[s][1]):
                groups[s][1].append(w)

    for ex, parents in groups.values():
        owner = max(parents, key=lambda p: p.get('hskLevel') or 0)
        py = example_pinyin(ex)
        meaning = align_sentence_ending(py, ex.get('english', ''))
        style = ex.get('style')
        typ = 'Example Phrase' if style in ('conversational', 'written') else 'Unspecified'
        rows.append([
            f"sentence-{ex['id']}",
            ex['simplified'],
            py,
            meaning,
            '',
            typ,
            1,
            owner.get('hskLevel'),
        ])
    return rows


def main():
    index = json.loads((VOCAB_DIR / 'index.json').read_text('utf-8'))
    entries = []
    for part in index['parts']:
        entries.extend(json.loads((VOCAB_DIR / part).read_text('utf-8')))

    search_rows = build_search_rows(entries)
    word_count = sum(1 for r in search_rows if r[6] == 0)
    phrase_count = sum(1 for r in search_rows if r[6] == 1)

    seed_entries = []
    for lvl in (1, 2, 3):
        part_entries = json.loads((VOCAB_DIR / f'level-{lvl}.json').read_text('utf-8'))
        words_with_ex = [e for e in part_entries if e.get('entryKind') == 'word' and e.get('examples')]
        seed_entries.extend(sample_evenly(words_with_ex, 20))
        seed_entries.extend([e for e in part_entries if e.get('entryKind') == 'phrase'])

    SUMMARY_PATH.parent.mkdir(parents=True, exist_ok=True)
    summary_bytes = json.dumps(
        {'wordCount': word_count, 'phraseCount': phrase_count, 'seedEntries': seed_entries},
        ensure_ascii=False, separators=(',', ':')
    ).encode('utf-8')
    SUMMARY_PATH.write_bytes(summary_bytes)

    search_bytes = json.dumps(
        {'rows': search_rows},
        ensure_ascii=False, separators=(',', ':')
    ).encode('utf-8')
    SEARCH_PATH.write_bytes(search_bytes)
    gz_len = len(gzip.compress(search_bytes))
    print(f'Summary: {len(seed_entries)} seed entries ({len(summary_bytes):,} bytes)')
    print(f'Search index: {len(search_rows)} rows ({len(search_bytes):,} bytes raw, {gz_len:,} bytes gzipped)')


if __name__ == '__main__':
    main()
