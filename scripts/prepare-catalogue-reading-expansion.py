"""Compile explicitly selected dictionary-source batches into the existing review JSON.

Exact dictionary headwords attest both the single-glyph reading and its own senses.
No word pronunciation, shape, script normalization or variant target is used to infer
a reading. Existing curated review entries require separate explicit reconciliation.
The normal reading importer remains responsible for runtime data and the unified audit.
"""
import argparse
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import sys
import unicodedata

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-readings'
spec = importlib.util.spec_from_file_location('reading_meanings', Path(__file__).with_name('import-reading-meanings.py'))
reading_importer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reading_importer)


def accented_pinyin(value):
    """Change explicit numbered syllables to marked pinyin, retaining tone and spaces."""
    marks = '\u0304\u0301\u030c\u0300'
    result = []
    for token in value.split():
        if not re.fullmatch(r'[A-Za-z:]+[1-5]', token):
            raise ValueError(f'Unsupported source transcription: {value}')
        letters = token[:-1].replace('u:', '\u00fc').replace('U:', '\u00dc')
        lower, tone = letters.lower(), int(token[-1])
        if lower == 'r':
            raise ValueError('Non-syllabic r requires a separate contextual review')
        if tone != 5:
            if 'a' in lower:
                index = lower.index('a')
            elif 'e' in lower:
                index = lower.index('e')
            elif 'ou' in lower:
                index = lower.index('o')
            else:
                vowels = [index for index, char in enumerate(lower) if char in 'iou\u00fc']
                if vowels:
                    index = vowels[-1]
                elif lower in {'m', 'n', 'ng', 'hm', 'hng'}:
                    index = next(index for index, char in enumerate(lower) if char in 'mn')
                else:
                    raise ValueError(f'Unsupported syllabic reading: {value}')
            letters = unicodedata.normalize('NFC', letters[:index + 1] + marks[tone - 1] + letters[index + 1:])
        result.append(letters)
    return ' '.join(result)


def render_gloss(value):
    """Present dictionary form/pinyin references readably; retain scope and all words.
    The unchanged original entry is separately retained in the evidence. A referenced
    word's pinyin is context only and never becomes the selected glyph's reading.
    """
    def reference(match):
        try:
            return f"{match[1].replace('|', ' / ')} ({accented_pinyin(match[2])})"
        except ValueError:
            return match[0]  # Unsupported notation stays verbatim, never guessed.
    return re.sub(r'(\S+?)\[([A-Za-z: 1-5]+)\]', reference, value).replace('|', ' / ')


def build():
    plan_raw = (INPUT / 'expansion-batches.json').read_bytes()
    plan = json.loads(plan_raw)
    manifest = json.loads((INPUT / 'manifest.json').read_bytes())
    require = reading_importer.require
    require(plan['schemaVersion'] == manifest['schemaVersion'] == 1, 'Unknown expansion/source schema')
    require(hashlib.sha256(plan_raw).hexdigest() == manifest['expansionBatchesSha256'], 'Expansion selection changed; review its exact source bindings')
    source = manifest['sources']['cc-cedict']
    archive = (ROOT / source['path']).read_bytes()
    require(hashlib.sha256(archive).hexdigest() == source['sha256'] == plan['sourceSha256'], 'Dictionary source changed')
    entries = {}
    for line in gzip.decompress(archive).decode('utf8').splitlines():
        match = re.fullmatch(r'(\S+) (\S+) \[([A-Za-z:]+[1-5])\] /(.*)/', line)
        if match:
            for glyph in dict.fromkeys(match.group(1, 2)):
                if len(glyph) == 1:
                    entries.setdefault(glyph, []).append({'numbered': match[3].lower(), 'senses': match[4].split('/'), 'raw': line})
    rows = {key: json.loads((ROOT / f'public/data/{key}.json').read_bytes())[key] for key in ('characters', 'radicals', 'components')}
    catalog = json.loads((ROOT / 'public/data/catalog.json').read_bytes())
    normalization_review = json.loads((ROOT / 'importer/data/character-meanings/review.json').read_bytes())
    normalized = {glyph: pair for pair in normalization_review['pairs'] for glyph in (pair['simplified'], pair['traditional'])}
    generated = {}
    for batch in plan['batches']:
        require(batch['method'] == 'exact-headword-reading-verification', 'Unknown source-verification method')
        for glyph, selected in batch['entries'].items():
            require(glyph not in generated, f'{glyph}: duplicate batch selection')
            row = next((value for value in rows['characters'] if value[0] == glyph), None)
            require(row == selected['recordedRow'], f'{glyph}: source character tuple changed')
            evidence = entries.get(glyph, [])
            require([value['raw'] for value in evidence] == selected['dictionaryEntries'], f'{glyph}: exact dictionary selection changed')
            original = [value.strip() for value in row[1].split('/') if value.strip()]
            source_numbers = list(dict.fromkeys(value['numbered'] for value in evidence))
            require(original and all(reading_importer.numbered(value) in source_numbers for value in original),
                    f'{glyph}: original reading requires supplemental evidence before a full split')
            additions = [number for number in source_numbers if number not in {reading_importer.numbered(value) for value in original}]
            require(additions, f'{glyph}: no additional headword reading')
            readings = original + [accented_pinyin(number) for number in additions]
            meanings, individual_sources, audio = {}, {}, {}
            for reading in readings:
                number = reading_importer.numbered(reading)
                bound = [value for value in evidence if value['numbered'] == number]
                require(bound, f'{glyph} {reading}: no exact headword evidence')
                senses = list(dict.fromkeys(sense for value in bound for sense in value['senses']))
                meanings[reading] = '; '.join(render_gloss(sense) for sense in senses)
                individual_sources[reading] = [{'sourceId': 'cc-cedict', 'kind': 'exact-headword-or-explicit-alternate', 'entries': [value['raw'] for value in bound]}]
                ids = {id for bindings in catalog['readingAudio'].values() for py, id in bindings.items() if py == reading and id in catalog['audio']}
                # The browser quarantines the old yan2 clip and ignores the known
                # bad tone-5 syllable set. Never propose either as added audio.
                if number[-1] != '5' and len(ids) == 1 and 'cmn-syl-yan2' not in ids:
                    audio[reading] = next(iter(ids))
            sections = {}
            for section in ('radicals', 'components'):
                sibling = next((value for value in rows[section] if value[0] == glyph), None)
                if sibling and sibling[1:3] == row[1:3]:
                    sections[section] = sibling
            require(sections == selected['recordedSections'], f'{glyph}: reviewed sibling tuples changed')
            superseded_normalization = normalized.get(glyph)
            require(selected.get('supersedesMeaningNormalization') == superseded_normalization,
                    f'{glyph}: separately reviewed gloss normalization must be preserved and explicitly superseded')
            note = 'CC-CEDICT explicitly binds each displayed pronunciation to its own senses. Historical, literary, regional, name and compound labels retain their source scope. Original imported text and the existing historical sections remain preserved.'
            source_text = 'CC-CEDICT (MDBG), 24 November 2026 preserved release; exact single-glyph headword entries. English glosses adapted only for source-reference typography under CC BY-SA 4.0; source-derived import, not independent linguistic certification.'
            generated[glyph] = {
                'status': 'shared' if len(set(meanings.values())) == 1 else 'distinct',
                'date': plan['date'], 'recorded': row, 'readings': meanings,
                'note': note, 'source': source_text,
                'readingEvidence': {reading: ['cc-cedict'] for reading in readings},
                'approvedBy': 'project-owner-requested dictionary import; source-attested, not independently certified',
                'readingRevision': {'glyph': glyph, 'previous': row[1], 'reading': ' / '.join(readings), 'recordedRow': row,
                    'recordedSections': sections, 'readingAudio': audio, 'source': source_text,
                    'sourceUrl': 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=' + reading_importer.quote(glyph), 'date': plan['date'],
                    'approvedBy': 'project-owner-requested dictionary-source augmentation'},
                'references': [{'label': 'CC-CEDICT exact headword entry', 'url': 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=' + reading_importer.quote(glyph)}],
                'additionalInformation': {'batch': batch['id'], 'reviewMethod': batch['method'], 'sourcesByReading': individual_sources,
                    **({'supersedesMeaningNormalization': superseded_normalization} if superseded_normalization else {})},
            }
    return generated


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    generated = build()
    review_path = INPUT / 'review.json'
    review_raw = review_path.read_bytes()
    current_manifest = json.loads((INPUT / 'manifest.json').read_bytes())
    reading_importer.require(hashlib.sha256(review_raw).hexdigest() == current_manifest['reviewSha256'],
                             'Existing review checksum changed; preserve and reconcile it before preparing additions')
    review = json.loads(review_raw)
    for glyph, expected in generated.items():
        current = review['entries'].get(glyph)
        if current:
            reading_importer.require(current == expected or current.get('supersedesHeadwordReview') == expected,
                                     f'{glyph}: existing curated decision differs; reconcile explicitly')
        elif args.write:
            review['entries'][glyph] = expected
        else:
            raise ValueError(f'{glyph}: source batch has not been applied to the review')
    if args.write:
        review['updated'] = '2026-12-13'
        review_path.write_bytes((json.dumps(review, ensure_ascii=False, indent=2) + '\n').replace('\n', '\r\n').encode('utf8'))
        manifest_path = INPUT / 'manifest.json'
        manifest = json.loads(manifest_path.read_bytes())
        manifest['reviewSha256'] = hashlib.sha256(review_path.read_bytes()).hexdigest()
        manifest_path.write_bytes((json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').replace('\n', '\r\n').encode('utf8'))
    print(f'Verified {len(generated)} explicit source-backed additional-reading decisions.')


if __name__ == '__main__':
    main()
