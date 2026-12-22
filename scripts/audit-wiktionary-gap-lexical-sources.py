"""Report lexical-source availability for the exact Wiktionary library gaps.

No catalogue writes. Held glyph-origin rows may still supply lexical fields;
their selection status, POS, sounds and senses remain separate and unmodified.
"""
import argparse
from collections import Counter, defaultdict
import csv
import gzip
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
GAPS = 'reports/wiktionary-missing-characters.json'
PREFIX = 'reports/wiktionary-gap-lexical-sources'
ARCHIVE = 'importer/data/stroke-names/component-review/raw/Unihan-17.0.0.zip'
ARCHIVE_SHA = 'f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e'
MEMBER_SHA = '575e69c9ad85a4737a889a4f94cbd987042a90a1a6cc16dd3f4ed995c715b17c'
PINYIN_FIELDS = ('kMandarin', 'kHanyuPinyin', 'kHanyuPinlu', 'kXHC1983', 'kTGHZ2013')
spec = importlib.util.spec_from_file_location('glyph_note_importer', Path(__file__).with_name('import-glyph-notes.py'))
importer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(importer)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def build(archive):
    audit_raw = (ROOT / GAPS).read_bytes()
    audit = json.loads(audit_raw)
    rows = [r for r in audit['records'] if r['absentFromAllSectionEntries']]
    wanted = {r['glyph'] for r in rows}
    assert len(rows) == len(wanted), 'Duplicate candidate identity'
    manifest_raw = (ROOT / 'importer/data/glyph-notes/manifest.json').read_bytes()
    wiki_manifest = json.loads(manifest_raw)['wiktionary']
    subset = (ROOT / wiki_manifest['subset']).read_bytes()
    assert sha(subset) == wiki_manifest['subsetSha256'], 'Changed Wiktionary archive'
    raw_subset = gzip.decompress(subset)
    assert sha(raw_subset) == wiki_manifest['rawSubsetSha256'], 'Changed Wiktionary rows'
    lines = raw_subset.splitlines(keepends=True)
    assert len(lines) == len(wiki_manifest['sourceLines'])
    wiki = defaultdict(list)
    for subset_line, (source_line, raw) in enumerate(zip(wiki_manifest['sourceLines'], lines), 1):
        row = json.loads(raw)
        if row.get('word') not in wanted or row.get('lang_code') != 'zh':
            continue
        sounds = [{'field': f'sounds/{i}', **sound} for i, sound in enumerate(row.get('sounds', []))
                  if 'Mandarin' in sound.get('tags', []) and 'Pinyin' in sound.get('tags', [])
                  and sound.get('zh_pron', sound.get('other', ''))]
        senses = [{'field': f'senses/{i}', **sense} for i, sense in enumerate(row.get('senses', []))
                  if any(sense.get('glosses', []))]
        if not sounds and not senses:
            continue
        _, reason = importer.wiktionary_selection(row)
        wiki[row['word']].append({'id': f'wiktionary:zh:{ord(row["word"]):x}:line-{source_line}',
            'sourceLine': source_line, 'subsetLine': subset_line, 'rawLineSha256': sha(raw),
            'pos': row.get('pos'), 'selectedForGlyphOrigins': reason is None,
            'glyphOriginHoldReason': reason, 'mandarinPinyin': sounds, 'senses': senses})

    cedict = audit['cedictAttribution']
    assert sha((ROOT / cedict['path']).read_bytes()) == cedict['sha256'], 'Changed CC-CEDICT archive'
    archive_raw = archive.read_bytes()
    assert sha(archive_raw) == ARCHIVE_SHA, 'Expected the pinned Unicode 17 archive'
    with zipfile.ZipFile(io.BytesIO(archive_raw)) as source:
        raw_readings = source.read('Unihan_Readings.txt')
    assert sha(raw_readings) == MEMBER_SHA, 'Changed Unihan readings member'
    unihan = defaultdict(dict)
    for number, line in enumerate(raw_readings.decode('utf-8').splitlines(), 1):
        if not line or line.startswith('#'):
            continue
        cp, field, value = line.split('\t', 2)
        glyph = chr(int(cp[2:], 16))
        if glyph in wanted and field in (*PINYIN_FIELDS, 'kDefinition'):
            assert field not in unihan[glyph], 'Duplicate Unihan field'
            unihan[glyph][field] = {'line': number, 'value': value, 'rawLine': line}

    result = []
    for row in rows:
        glyph = row['glyph']
        cc = bool(row['cedictEntries'])
        wp = any(e['mandarinPinyin'] for e in wiki[glyph])
        we = any(e['senses'] for e in wiki[glyph])
        wb = any(e['mandarinPinyin'] and e['senses'] for e in wiki[glyph])
        up = any(unihan[glyph].get(k) for k in PINYIN_FIELDS)
        ue = bool(unihan[glyph].get('kDefinition'))
        sources = [name for name, available in [('CC-CEDICT', cc), ('Wiktionary', wb), ('Unihan', up and ue)] if available]
        pinyin, english = bool(cc or wp or up), bool(cc or we or ue)
        status = ('both-in-source-entry' if sources else 'split-sources' if pinyin and english
                  else 'pinyin-only' if pinyin else 'english-only' if english else 'neither')
        result.append({'glyph': glyph, 'codePoint': row['codePoint'], 'status': status,
            'ownSelectedHeadword': row['ownSelectedHeadword'],
            'displayRetainedForExistingCharacter': row['displayRetainedForExistingCharacter'],
            'completeSources': '; '.join(sources), 'pinyinAvailable': pinyin, 'englishAvailable': english,
            'wiktionaryUrl': 'https://en.wiktionary.org/wiki/' + importer.quote(glyph, safe='') + '#Chinese' if wiki[glyph] else '',
            'cedictEntries': row['cedictEntries'], 'wiktionaryEntries': wiki[glyph], 'unihanFields': unihan[glyph]})

    fields = list(result[0])

    def csv_bytes(records):
        out = io.StringIO(newline='')
        writer = csv.DictWriter(out, fields, lineterminator='\n')
        writer.writeheader()
        for record in records:
            writer.writerow({k: compact(v) if isinstance(v, (list, dict)) else v for k, v in record.items()})
        return out.getvalue().encode('utf-8')

    complete = [r for r in result if r['status'] == 'both-in-source-entry']
    remaining = [r for r in result if r['status'] != 'both-in-source-entry']
    scopes = [('All absent forms', result), ('Own selected glyph-origin headwords', [r for r in result if r['ownSelectedHeadword']]),
              ('References without a selected headword', [r for r in result if not r['ownSelectedHeadword']]),
              ('Retained in existing character notes', [r for r in result if r['displayRetainedForExistingCharacter']])]
    md = ['# Lexical sources for missing Wiktionary character entries', '',
        'Exact candidates from [the missing-entry audit](wiktionary-missing-characters.md). '
        'These are source-field availability checks, not imported or linguistically reviewed entries.', '',
        '[Pinyin and English together in a source entry](wiktionary-gap-lexical-sources-available.csv) · '
        '[Remaining and partial cases](wiktionary-gap-lexical-sources-remaining.csv)', '',
        '| Scope | Total | Both in source entry | Across separate sources only | Pinyin only | English only | Neither |',
        '| --- | ---: | ---: | ---: | ---: | ---: | ---: |']
    for name, records in scopes:
        count = Counter(r['status'] for r in records)
        md.append('| ' + name + ' | ' + ' | '.join(str(v) for v in [len(records), *(count[k] for k in
            ['both-in-source-entry', 'split-sources', 'pinyin-only', 'english-only', 'neither'])]) + ' |')
    md += ['', '## Source coverage', '', '| Source | Forms with both fields |', '| --- | ---: |']
    for name in ['CC-CEDICT', 'Wiktionary', 'Unihan']:
        md.append(f'| {name} | {sum(name in r["completeSources"].split("; ") for r in result):,} |')
    md += ['', 'Counts overlap; a form is counted once in each scope total. '
        'The retained-notes row overlaps both headword/reference rows.', '',
        'Wiktionary lexical coverage uses all exact Chinese headword rows in the frozen subset, '
        'including rows held out of glyph-origin selection. A lexical sound/gloss does not qualify '
        'that row as an etymology. POS, tags, original senses, origin-selection status and source '
        'locators remain in the CSV. Only explicitly Mandarin/Pinyin-tagged sounds qualify.', '',
        'Unihan reads kMandarin and alternative Mandarin dictionary fields kHanyuPinyin, '
        'kHanyuPinlu, kXHC1983 and kTGHZ2013, plus kDefinition. Dictionary-location prefixes '
        'remain raw; they are not pinyin. Each selected field retains its exact member line. '
        'kDefinition is a character-level gloss, not a reading-to-sense mapping.', '',
        'CC-CEDICT preserves each exact traditional/simplified tuple, reading and gloss. '
        'Wiktionary preserves separate source rows and sense tags. Component/variant descriptions, '
        'dialect labels, multisyllabic readings and multiple senses still require review. '
        'No readings are reordered; Taiwan/script priority must be applied during a separately '
        'reviewed import. Missing fields mean unavailable in these snapshots, not absent everywhere.', '',
        'The four split-source cases have pinyin and English available separately; their fields '
        'must not be treated as a verified reading/meaning pair. Neither etymology prose nor '
        'another glyph supplies lexical information. No catalogue, index, audio, geometry or '
        'frontend data changes are made.', '', '## Provenance and reproduction', '',
        f'- Candidate audit SHA-256: `{sha(audit_raw)}`.',
        f'- Wiktionary manifest SHA-256: `{sha(manifest_raw)}`; subset: `{wiki_manifest["subsetSha256"]}`. '
        'Its source attribution/license notices remain in the [source guide](../importer/data/glyph-notes/README.md) '
        'and candidate JSON dataset metadata.',
        f'- CC-CEDICT archive SHA-256: `{cedict["sha256"]}`. '
        f'{cedict["attribution"]}; {cedict["license"]}. [Source]({cedict["url"]}).',
        f'- [Unicode 17 Unihan archive](https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip) '
        f'SHA-256: `{ARCHIVE_SHA}`; `Unihan_Readings.txt`: `{MEMBER_SHA}`. '
        '[Unicode License V3](https://www.unicode.org/license.txt).', '',
        'First check `python scripts/audit-wiktionary-character-gaps.py --check`. Then run '
        '`python scripts/audit-wiktionary-gap-lexical-sources.py --write` or `--check`. '
        f'The original Unihan archive is an ignored local input at `{ARCHIVE}`; '
        '`--unihan-archive PATH` accepts another local copy of exactly the pinned bytes. '
        'No network access or live dictionary lookup is used.', '']
    return {f'{PREFIX}-available.csv': csv_bytes(complete), f'{PREFIX}-remaining.csv': csv_bytes(remaining),
            f'{PREFIX}.md': '\n'.join(md).encode('utf-8')}, Counter(r['status'] for r in result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    parser.add_argument('--unihan-archive', type=Path, default=ROOT / ARCHIVE)
    args = parser.parse_args()
    outputs, counts = build(args.unihan_archive)
    for relative, content in outputs.items():
        path = ROOT / relative
        if args.write:
            path.write_bytes(content)
        else:
            assert path.read_bytes() == content, f'Stale {relative}; regenerate with --write'
    print(json.dumps(counts, sort_keys=True))


if __name__ == '__main__':
    main()
