#!/usr/bin/env python3
"""Generate src/data/vocabulary/variant-glosses.json.

Some HSK records carry only a CC-CEDICT "variant of <form>[<reading>]" note where a
translation should be (HSK 7358 艰巨 → "variant of 艱鉅|艰巨[jian1 ju4]"). This resolves each
such note to the gloss recorded for the referenced form in the supplied CC-CEDICT export, so
the learner reads a translation while the raw note stays untouched in the vocabulary record
and is shown as source detail.

Nothing is invented. A record is emitted only when:
  * every recorded meaning of the entry is a variant note (a record that already has a real
    gloss keeps it and is skipped),
  * every referenced form matches exactly one CC-CEDICT line by headword and reading, and
  * that line's own gloss is not another variant note (no chains, no circular lookups).
Any record failing one of those checks keeps its note unchanged (fail closed).

Run after editing vocabulary meanings, then `scripts/sync-public-data.py`.
"""
import gzip
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CEDICT_PATH = ROOT / 'importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz'
VOCAB_DIR = ROOT / 'src/data/vocabulary'
OUT_PATH = VOCAB_DIR / 'variant-glosses.json'

# "variant of 艱鉅|艰巨[jian1 ju4]" / "variant of 雕[diao1], to engrave"
VARIANT_NOTE = re.compile(
    r'^\s*variant of\s+(?P<head>[^\[\]|]+?)\s*(?:\|\s*(?P<simplified>[^\[\]]+?)\s*)?\[(?P<pinyin>[^\]]+)\](?P<rest>.*)$',
    re.IGNORECASE,
)
# "艱鉅 艰巨 [jian1 ju4] /(of a task, mission or responsibility) extremely difficult; .../"
CEDICT_LINE = re.compile(r'^(?P<traditional>\S+) (?P<simplified>\S+) \[(?P<pinyin>[^\]]+)\] /(?P<gloss>.*)/$')


def load_cedict() -> dict[tuple[str, str], list[dict]]:
    """Index every CC-CEDICT line by (headword, reading) for both script columns.

    The two columns are keyed separately (traditional lines carry a "~t" suffix in the key) so a
    note naming one form can prefer the line where that form is the headword itself, instead of
    any of the variant lines that merely list it as an alternative spelling.
    """
    index: dict[tuple[str, str], list[dict]] = {}
    with gzip.open(CEDICT_PATH, 'rt', encoding='utf-8') as handle:
        for raw in handle:
            line = raw.rstrip('\n')
            if not line or line.startswith('#'):
                continue
            match = CEDICT_LINE.match(line)
            if not match:
                continue
            entry = {
                'traditional': match.group('traditional'),
                'simplified': match.group('simplified'),
                'pinyin': match.group('pinyin'),
                'glosses': [g.strip() for g in match.group('gloss').split('/') if g.strip()],
                'sourceEntry': line,
            }
            index.setdefault((entry['traditional'], entry['pinyin'], 't'), []).append(entry)
            index.setdefault((entry['simplified'], entry['pinyin'], 's'), []).append(entry)
    return index


def parse_note(meaning: str) -> dict | None:
    """Exact identity of the form a note points at, or None when the text is not a note."""
    match = VARIANT_NOTE.match(meaning or '')
    if not match:
        return None
    return {
        'headword': match.group('head'),
        'simplified': match.group('simplified'),
        'pinyin': match.group('pinyin').strip(),
        'trailing': match.group('rest').strip(),
    }


def resolve(note: dict, cedict: dict[tuple[str, str, str], list[dict]]) -> dict | None:
    """The CC-CEDICT line for the referenced form, or None when it is missing or ambiguous.

    A note names one form, so the line tried first is the one whose headword column holds that
    form (the traditional column, under which CEDICT files the variant spellings); the simplified
    column is tried only when nothing is recorded there. A column with no line, or with more than
    one line for the same form and reading, is ambiguous, so the record keeps its note unchanged.
    """
    for column in ('t', 's'):
        hits = cedict.get((note['headword'], note['pinyin'], column), [])
        if len(hits) != 1:
            continue
        target = hits[0]
        # A referenced form whose own gloss is just another variant note resolves to nothing.
        if any(VARIANT_NOTE.match(gloss) for gloss in target['glosses']):
            return None
        return {
            'headword': target['traditional'],
            'simplified': target['simplified'],
            'pinyin': target['pinyin'],
            'glosses': target['glosses'],
            'sourceEntry': target['sourceEntry'],
        }
    return None


def main() -> None:
    cedict = load_cedict()
    rows: list[dict] = []
    skipped: list[tuple[str, str, str]] = []

    for part in sorted(VOCAB_DIR.glob('*.json')):
        if part.name in ('index.json', OUT_PATH.name):
            continue
        data = json.loads(part.read_text(encoding='utf-8'))
        entries = data if isinstance(data, list) else data.get('entries') or data.get('words') or []
        for entry in entries:
            if not isinstance(entry, dict):
                continue
            meanings = entry.get('meanings') or []
            if not meanings:
                continue
            notes = [parse_note(meaning) for meaning in meanings]
            if not all(note is not None for note in notes):
                continue  # the record already carries a real gloss (or a mix): leave it alone
            variants = []
            for note in notes:
                target = resolve(note, cedict)
                if target is None:
                    skipped.append((part.name, str(entry.get('hsk_index')), entry.get('simplified') or ''))
                    break
                variants.append(target)
            else:
                rows.append({
                    'id': entry['id'],
                    'hsk_index': entry.get('hsk_index'),
                    'headword': entry.get('simplified'),
                    'recordedMeanings': meanings,
                    'variants': variants,
                    'meaningSource': (entry.get('studyMetadata') or {}).get('meaningSource'),
                })

    rows.sort(key=lambda row: (row['hsk_index'] is None, row['hsk_index'], row['headword'] or ''))
    OUT_PATH.write_text(json.dumps({'schemaVersion': 1,
                                    'source': 'CC-CEDICT (MDBG) importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz',
                                    'rows': rows}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'resolved {len(rows)} records -> {OUT_PATH.relative_to(ROOT)}')
    for name, index, headword in skipped:
        print(f'  kept as recorded: {name} hsk_index={index} {headword}')


if __name__ == '__main__':
    main()
