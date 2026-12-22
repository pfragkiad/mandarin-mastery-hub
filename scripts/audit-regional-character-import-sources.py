"""Check lexical source fields for missing exact regional forms; never import them."""
import argparse
from collections import Counter, defaultdict
import gzip
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import zipfile


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'reports/regional-character-import-sources'
ARCHIVE = ROOT / 'importer/data/stroke-names/component-review/raw/Unihan-17.0.0.zip'
ARCHIVE_SHA = 'f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e'
READING_FIELDS = ['kMandarin', 'kHanyuPinyin', 'kHanyuPinlu', 'kXHC1983', 'kTGHZ2013']


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def build():
    coverage = json.loads((ROOT / 'reports/taiwan-hong-kong-character-coverage.json').read_text(encoding='utf-8'))
    spec = importlib.util.spec_from_file_location('regional_coverage', Path(__file__).with_name('audit-regional-character-coverage.py'))
    audit = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(audit)
    if coverage != audit.build_report():
        raise ValueError('Regional coverage inventory is stale; regenerate it first')
    known = {row[0] for row in json.loads((ROOT / 'public/data/characters.json').read_text(encoding='utf-8'))['characters']}
    wanted = {glyph for entry in coverage['entries'] for glyph in [entry['sourceGlyph'], *entry['taiwan']['targets'], *entry['hongKong']['targets']]} - known
    archive_raw = ARCHIVE.read_bytes()
    if sha(archive_raw) != ARCHIVE_SHA:
        raise ValueError('Expected the pinned Unicode 17 source archive')
    fields = defaultdict(dict)
    member_checksums = {}
    with zipfile.ZipFile(io.BytesIO(archive_raw)) as archive:
        for member in ['Unihan_Readings.txt', 'Unihan_IRGSources.txt', 'Unihan_Variants.txt']:
            raw = archive.read(member)
            member_checksums[member] = sha(raw)
            for number, line in enumerate(raw.decode('utf-8').splitlines(), 1):
                if not line or line.startswith('#'):
                    continue
                cp, field, value = line.split('\t', 2)
                glyph = chr(int(cp[2:], 16))
                if glyph in wanted and field in [*READING_FIELDS, 'kDefinition', 'kRSUnicode', 'kTotalStrokes', 'kSimplifiedVariant', 'kTraditionalVariant']:
                    if field in fields[glyph]:
                        raise ValueError(f'Duplicate Unihan field for {glyph}: {field}')
                    fields[glyph][field] = {'member': member, 'line': number, 'value': value, 'rawLine': line}

    cc_source = json.loads((ROOT / 'importer/data/character-readings/manifest.json').read_text(encoding='utf-8'))['sources']['cc-cedict']
    cc_raw = (ROOT / cc_source['path']).read_bytes()
    if sha(cc_raw) != cc_source['sha256']:
        raise ValueError('Changed CC-CEDICT archive')
    cc_rows = defaultdict(list)
    for number, line in enumerate(gzip.decompress(cc_raw).decode('utf-8').splitlines(), 1):
        if not line or line.startswith('#'):
            continue
        match = re.fullmatch(r'(\S+) (\S+) \[([^\]]+)\] /(.+)/', line)
        if not match:
            raise ValueError(f'Unsupported CC-CEDICT row {number}')
        traditional, simplified, pinyin, english = match.groups()
        for glyph in wanted.intersection([traditional, simplified]):
            cc_rows[glyph].append({'line': number, 'rawLine': line, 'traditional': traditional,
                                   'simplified': simplified, 'pinyin': pinyin, 'glosses': english.split('/')})

    wiki_source = json.loads((ROOT / 'importer/data/glyph-notes/manifest.json').read_text(encoding='utf-8'))['wiktionary']
    wiki_raw = (ROOT / wiki_source['subset']).read_bytes()
    if sha(wiki_raw) != wiki_source['subsetSha256']:
        raise ValueError('Changed Wiktionary subset')
    wiki_rows = defaultdict(list)
    raw_hash = hashlib.sha256()
    line_count = 0
    for number, raw in enumerate(gzip.GzipFile(fileobj=io.BytesIO(wiki_raw)), 1):
        raw_hash.update(raw)
        line_count = number
        row = json.loads(raw)
        if row.get('word') in wanted and row.get('lang_code') == 'zh':
            wiki_rows[row['word']].append({'sourceLine': wiki_source['sourceLines'][number - 1],
                                           'subsetLine': number, 'rawLineSha256': sha(raw)})
    if raw_hash.hexdigest() != wiki_source['rawSubsetSha256'] or line_count != len(wiki_source['sourceLines']):
        raise ValueError('Changed original Wiktionary rows')

    entries = []
    for glyph in sorted(wanted):
        unihan_complete = bool(fields[glyph].get('kDefinition') and any(fields[glyph].get(field) for field in READING_FIELDS))
        complete_sources = (['Unihan'] if unihan_complete else []) + (['CC-CEDICT'] if cc_rows[glyph] else [])
        flags = []
        if glyph == '叄':
            flags.append('Unihan pairs cān with take part/ginseng; CC-CEDICT records sān as a variant of the numeral. Preserve these source-specific senses; do not attach one source’s gloss to the other reading.')
        if glyph == '搵':
            flags.append('CC-CEDICT labels wěn to look for as Cantonese; keep that separate from the wèn literary Mandarin senses and do not infer a Mandarin secondary reading from it.')
        if glyph in ['梲', '棁']:
            flags.append('The two forms have different recorded primary tones (梲 zhuó; 棁 zhuō). Regional table mapping does not authorize sharing pronunciation.')
        if not complete_sources:
            flags.append('Pinyin is available, but no English was found in the checked Unihan/CC-CEDICT sources. Another exact-headword source is needed.')
        if fields[glyph].get('kHanyuPinyin'):
            flags.append('Additional kHanyuPinyin readings retain source scope; they are not automatically split into per-reading definitions.')
        entries.append({'glyph': glyph, 'codePoint': f'U+{ord(glyph):04X}',
                        'status': 'reading-and-English-in-source' if complete_sources else 'pinyin-only-in-checked-sources',
                        'completeSources': complete_sources, 'unihanFields': fields[glyph], 'cedictEntries': cc_rows[glyph],
                        'wiktionarySubsetMatches': wiki_rows[glyph], 'reviewFlags': flags})
    counts = Counter(entry['status'] for entry in entries)
    return {'schemaVersion': 1,
            'scope': 'Exact regional-table forms absent from raw Characters; offline field availability, not import approval or lexical reconciliation.',
            'summary': {'missingForms': len(entries), 'withReadingAndEnglish': counts['reading-and-English-in-source'],
                        'pinyinOnlyInCheckedSources': counts['pinyin-only-in-checked-sources'],
                        'withExactWiktionarySubsetRows': sum(bool(entry['wiktionarySubsetMatches']) for entry in entries)},
            'sources': {'unihan': {'path': ARCHIVE.relative_to(ROOT).as_posix(), 'sha256': ARCHIVE_SHA,
                                   'url': 'https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip', 'memberSha256': member_checksums},
                        'cedict': cc_source,
                        'wiktionary': {key: wiki_source[key] for key in ['archive', 'subset', 'subsetSha256', 'rawSubsetSha256', 'records']}},
            'entries': entries}


def markdown(report):
    s = report['summary']
    lines = ['# Sources for missing regional character entries', '',
             f"**{s['missingForms']} exact forms** are absent from Characters. **{s['withReadingAndEnglish']}** have a reading and English together in pinned Unihan or CC-CEDICT; **{s['pinyinOnlyInCheckedSources']}** have pinyin only in those sources. "
             f"The preserved Wiktionary single-character subset has exact rows for **{s['withExactWiktionarySubsetRows']}** of these forms.", '',
             'This is source-field availability, not approval to import or evidence of unconditional regional interchangeability. '
             'Exact dictionary lines, archive/member checksums, attribution and review flags are retained in the [JSON evidence](regional-character-import-sources.json). '
             'The original Unihan ZIP is an ignored importer input; no source archive or runtime data is rewritten.', '',
             '## Reading and sense cautions', '',
             '- **叄:** Unihan cān and its take-part/ginseng gloss differ from CC-CEDICT sān, the numeral variant. These must remain source-specific reading/meaning pairs.',
             '- **搵:** the CC-CEDICT wěn search/look-for entry is labelled Cantonese. Keep it separate from its wèn literary Mandarin entry.',
             '- **梲 / 棁:** their recorded primary readings have different tones, zhuó / zhuō. Do not copy one form’s pronunciation to the other.',
             '- Additional Unihan readings require sense review. Every form has exact Unihan radical/count fields; these do not supply stroke geometry or create a radical-family form.', '',
             '| Missing form | Unihan kMandarin | English/readings available together | Status |',
             '| --- | --- | --- | --- |']
    for entry in report['entries']:
        lines.append(f"| {entry['glyph']} | {entry['unihanFields'].get('kMandarin', {}).get('value', 'not recorded')} | {', '.join(entry['completeSources']) or 'none in checked sources'} | {'source-backed fields; review required' if entry['completeSources'] else 'English still needed'} |")
    lines += ['', '## Reproduce', '', '```text',
              'python scripts/audit-regional-character-coverage.py --write',
              'python scripts/audit-regional-character-import-sources.py --write',
              'python scripts/audit-regional-character-import-sources.py --check', '```', '']
    return '\n'.join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    report = build()
    outputs = {OUT.with_suffix('.json'): json.dumps(report, ensure_ascii=False, indent=2) + '\n',
               OUT.with_suffix('.md'): markdown(report)}
    for path, content in outputs.items():
        if args.write:
            path.write_text(content, encoding='utf-8', newline='\n')
        elif not path.exists() or path.read_text(encoding='utf-8') != content:
            raise SystemExit(f'Stale report: {path.relative_to(ROOT)}; run --write')
    print(json.dumps(report['summary']))


if __name__ == '__main__':
    main()
