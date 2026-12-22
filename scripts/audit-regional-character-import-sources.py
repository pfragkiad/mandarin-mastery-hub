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
import subprocess
import zipfile


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'reports/regional-character-import-sources'
ARCHIVE = ROOT / 'importer/data/stroke-names/component-review/raw/Unihan-17.0.0.zip'
ARCHIVE_SHA = 'f7a48b2b545acfaa77b2d607ae28747404ce02baefee16396c5d2d7a8ef34b5e'
CC_REVIEW_SHA = 'dbb9d79208dec5149c73834c10ec7cb21cf3cd96d7f8b2a7b53d701a3bdcece8'
READING_FIELDS = ['kMandarin', 'kHanyuPinyin', 'kHanyuPinlu', 'kXHC1983', 'kTGHZ2013']
# Editorial observations of these pinned fields, not owner approvals or new senses.
FINDINGS = {
    '叄': 'The sources give different readings and lexical coverage: Unihan records cān plus a character-level take-part/ginseng overview; CC-CEDICT has an exact sān numeral-variant entry. This may reflect distinct uses, not proof that either source is wrong. The available fields do not justify cān = three or cān = ginseng.',
    '嫺': 'Both sources record xián. Unihan supplies descriptive English; CC-CEDICT supplies a variant description. These are different kinds of definition, not an observed primary-reading conflict.',
    '搵': 'The wěn look-for entry is explicitly Cantonese-scoped. The wèn literary entry supplies its own wipe/press/soak senses. Unihan mixes Mandarin and marked Cantonese senses in its aggregate overview; do not merge all of them under wèn.',
    '敓': 'CC-CEDICT supplies duó and an old-variant description. Unihan supplies duó but no English definition. The source gives a variant description, not a separately worded direct translation for this form.',
    '敚': 'Both sources record duó. Unihan supplies take-by-force/rob; CC-CEDICT supplies an old-variant description. No primary-reading disagreement is shown.',
    '枴': 'Both sources record guǎi. Unihan supplies cane; CC-CEDICT gives cane, walking stick, crutch and old man’s staff. The latter is more detailed, not an observed reading conflict.',
    '梲': 'Both sources record zhuó. Unihan lists joist/cane/club/king-post; CC-CEDICT lists club/small pillar. Their sense coverage differs. Regional counterpart 棁 has the different recorded primary tone zhuō.',
    '棁': 'Unihan kMandarin and CC-CEDICT agree on zhuō. Unihan additionally records tuō and ruì in kHanyuPinyin, without per-reading English. Do not copy 梲 zhuó or distribute these glosses among the extra readings.',
    '溼': 'Both sources record shī. Unihan supplies damp/moist/moisture; CC-CEDICT supplies a variant description. No primary-reading disagreement is shown.',
    '糭': 'Both sources record zòng. Unihan supplies rice dumpling; CC-CEDICT identifies an old variant of 粽. No primary-reading disagreement is shown.',
    '蔘': 'The primary field and CC-CEDICT agree on shēn, and both include ginseng. Unihan also has huge in its aggregate definition and sān/sǎn in kHanyuPinyin; those fields do not bind huge to any specific reading.',
    '輼': 'CC-CEDICT supplies wēn and a variant/hearse description; Unihan has no English definition. Unihan also records yūn without reading-specific English. Do not assign hearse to yūn by inference.',
    '醖': 'Both sources record yùn. Unihan supplies liquor; CC-CEDICT supplies a variant description. Preserve those exact source choices rather than silently replacing one with an expanded target definition.',
    '鋭': 'Unihan is the only checked English source: ruì plus the character-level definition sharp. Its additional duì/yuè readings are not supplied with per-reading definitions; no exact CC-CEDICT row was found.',
    '閲': 'Unihan supplies yuè and examine. No exact CC-CEDICT row was found, so there is no second checked English entry to compare.',
    '鰛': 'Both sources record wēn. Unihan supplies sardine; CC-CEDICT supplies a variant/sardine description. No primary-reading disagreement is shown.',
    '鰮': 'Both sources record wēn and sardine. No primary-reading disagreement is shown.',
}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def build():
    coverage = json.loads((ROOT / 'reports/taiwan-hong-kong-character-coverage.json').read_text(encoding='utf-8'))
    spec = importlib.util.spec_from_file_location('regional_coverage', Path(__file__).with_name('audit-regional-character-coverage.py'))
    audit = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(audit)
    if coverage != audit.build_report():
        raise ValueError('Regional coverage inventory is stale; regenerate it first')
    official_path = ROOT / 'importer/data/character-variants/official-lexical-review.json'
    official_raw = official_path.read_bytes()
    official = json.loads(official_raw)
    if official['schemaVersion'] != 1:
        raise ValueError('Unsupported official lexical review')
    for record in official['records'].values():
        if not record['primaryProposal'] or not record['englishProposal']:
            raise ValueError('An official follow-up proposal is incomplete')
        for source_id in record['sourceIds']:
            if source_id not in official['sources']:
                raise ValueError(f'Unbound official source: {source_id}')
        for binding in record['sourceSenseBindings']:
            if binding['sourceId'] not in record['sourceIds'] or any(source_id not in record['sourceIds'] for source_id in binding.get('contextSourceIds', [])):
                raise ValueError('Sense proposal cites evidence outside its exact record review')
            evidence = official['sources'][binding['sourceId']]
            if binding['reading'] not in evidence.get('readings', []):
                raise ValueError('Sense proposal lacks its recorded source reading')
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
    if sha(cc_raw) != cc_source['sha256'] or cc_source['sha256'] != CC_REVIEW_SHA:
        raise ValueError('Changed CC-CEDICT archive; recheck source-comparison findings before changing this review binding')
    cc_rows = defaultdict(list)
    pinyin_spec = importlib.util.spec_from_file_location('review_pinyin', Path(__file__).with_name('prepare-catalogue-reading-expansion.py'))
    pinyin_helper = importlib.util.module_from_spec(pinyin_spec)
    pinyin_spec.loader.exec_module(pinyin_helper)
    for number, line in enumerate(gzip.decompress(cc_raw).decode('utf-8').splitlines(), 1):
        if not line or line.startswith('#'):
            continue
        match = re.fullmatch(r'(\S+) (\S+) \[([^\]]+)\] /(.+)/', line)
        if not match:
            raise ValueError(f'Unsupported CC-CEDICT row {number}')
        traditional, simplified, pinyin, english = match.groups()
        for glyph in wanted.intersection([traditional, simplified]):
            cc_rows[glyph].append({'line': number, 'rawLine': line, 'traditional': traditional,
                                   'simplified': simplified, 'pinyin': pinyin,
                                   'displayPinyin': pinyin_helper.accented_pinyin(pinyin), 'glosses': english.split('/')})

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

    # Locate existing records only through exact source mentions. Context is not
    # an alias, replacement rule or authority to borrow a target's lexical data.
    references = {}
    for glyph in wanted:
        refs = set()
        for entry in coverage['entries']:
            forms = {entry['sourceGlyph'], *entry['taiwan']['targets'], *entry['hongKong']['targets']}
            if glyph in forms:
                refs.update(forms)
        for name in ['kSimplifiedVariant', 'kTraditionalVariant']:
            refs.update(chr(int(value, 16)) for value in re.findall(r'U\+([0-9A-F]+)', fields[glyph].get(name, {}).get('value', '')))
        for row in cc_rows[glyph]:
            refs.update([row['traditional'], row['simplified']])
            gloss_text = ' '.join(row['glosses'])
            refs.update(form for form in known if form in gloss_text)
        references[glyph] = sorted((refs & known) - {glyph})
    query = sorted(wanted | {glyph for refs in references.values() for glyph in refs})
    context = json.loads(subprocess.run(
        ['node', str(ROOT / 'scripts/export-regional-review-context.mjs')],
        input=json.dumps(query, ensure_ascii=False), capture_output=True, text=True,
        encoding='utf-8', cwd=ROOT, check=True,
    ).stdout)

    entries = []
    for glyph in sorted(wanted):
        unihan_complete = bool(fields[glyph].get('kDefinition') and any(fields[glyph].get(field) for field in READING_FIELDS))
        complete_sources = (['Unihan'] if unihan_complete else []) + (['CC-CEDICT'] if cc_rows[glyph] else [])
        flags = []
        if glyph == '叄':
            flags.append('Unihan records separate character-level fields cān and take part in, intervene; ginseng, not a per-reading sense split. CC-CEDICT records an exact sān variant entry. Do not infer that ginseng is pronounced cān or that cān means three.')
        if glyph == '搵':
            flags.append('CC-CEDICT labels wěn to look for as Cantonese; keep that separate from the wèn literary Mandarin senses and do not infer a Mandarin secondary reading from it.')
        if glyph in ['梲', '棁']:
            flags.append('The two forms have different recorded primary tones (梲 zhuó; 棁 zhuō). Regional table mapping does not authorize sharing pronunciation.')
        if not complete_sources:
            flags.append('Pinyin is available, but no English was found in the checked Unihan/CC-CEDICT sources. Another exact-headword source is needed.')
        if fields[glyph].get('kHanyuPinyin'):
            flags.append('Additional kHanyuPinyin readings retain source scope; they are not automatically split into per-reading definitions.')
        if fields[glyph].get('kDefinition'):
            flags.append('Unihan kDefinition is a character-level overview, not an explicit mapping of each gloss to each reading.')
        entries.append({'glyph': glyph, 'codePoint': f'U+{ord(glyph):04X}',
                        'status': 'reading-and-English-in-source' if complete_sources else 'pinyin-only-in-checked-sources',
                        'completeSources': complete_sources, 'unihanFields': fields[glyph], 'cedictEntries': cc_rows[glyph],
                        'wiktionarySubsetMatches': wiki_rows[glyph], 'reviewFlags': flags,
                        'reviewFinding': FINDINGS.get(glyph, 'No English was found in the checked Unihan/CC-CEDICT sources. The recorded pinyin and any extra readings are shown below; no translation is borrowed from another form.'),
                        'officialFollowup': official['records'].get(glyph),
                        'currentApp': {'exactCharactersRecord': context[glyph],
                                       'sourceMentionedRecords': [context[ref] for ref in references[glyph] if context[ref]]}})
    counts = Counter(entry['status'] for entry in entries)
    return {'schemaVersion': 2,
            'scope': 'Exact regional-table forms absent from raw Characters; offline field availability, not import approval or lexical reconciliation.',
            'summary': {'missingForms': len(entries), 'withReadingAndEnglish': counts['reading-and-English-in-source'],
                        'pinyinOnlyInCheckedSources': counts['pinyin-only-in-checked-sources'],
                        'withExactWiktionarySubsetRows': sum(bool(entry['wiktionarySubsetMatches']) for entry in entries),
                        'withOfficialFollowup': sum(bool(entry['officialFollowup']) for entry in entries),
                        'previousEnglishGapsWithOfficialDescription': sum(not entry['completeSources'] and bool(entry['officialFollowup']) for entry in entries),
                        'withoutEnglishOrOfficialDescription': sum(not entry['completeSources'] and not entry['officialFollowup'] for entry in entries)},
            'sources': {'unihan': {'path': ARCHIVE.relative_to(ROOT).as_posix(), 'sha256': ARCHIVE_SHA,
                                   'url': 'https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip', 'memberSha256': member_checksums},
                        'cedict': cc_source,
                        'wiktionary': {key: wiki_source[key] for key in ['archive', 'subset', 'subsetSha256', 'rawSubsetSha256', 'records']},
                        'officialReview': {'path': official_path.relative_to(ROOT).as_posix(), 'sha256': sha(official_raw),
                                           'reviewDate': official['reviewDate'], 'captureMethod': official['captureMethod'],
                                           'englishPolicy': official['englishPolicy'], 'sources': official['sources']}},
            'entries': entries}


def markdown(report):
    s = report['summary']
    lines = ['# Sources for missing regional character entries', '',
             f"**{s['missingForms']} exact forms** are absent from Characters. **{s['withReadingAndEnglish']}** have a reading and English together in pinned Unihan or CC-CEDICT; **{s['pinyinOnlyInCheckedSources']}** have pinyin only in those sources. "
             f"The preserved Wiktionary single-character subset has exact rows for **{s['withExactWiktionarySubsetRows']}** of these forms.", '',
             'This is source-field availability, not approval to import or evidence of unconditional regional interchangeability. '
             'Exact dictionary lines, archive/member checksums, attribution and review flags are retained in the [JSON evidence](regional-character-import-sources.json). '
             'The original Unihan ZIP is an ignored importer input; no source archive or runtime data is rewritten.', '',
             'CC-CEDICT text: MDBG and community contributors, based on CEDICT by Paul Denisowski, '
             '[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); preserved release 24 November 2026. '
             'Unihan: Unicode 17.0.0, Unicode License V3. Current app records retain their existing source attribution.', '',
             f"**Official follow-up:** {s['withOfficialFollowup']} candidates now have alternative official evidence, covering all {s['previousEnglishGapsWithOfficialDescription']} previous English-description gaps through Chinese definitions or exact variant descriptions. "
             'English proposals translated from those pages are editorial drafts, not official English. '
             'See [the official-source review](regional-character-official-review.md). No character has been imported by this audit.', '',
             '## How to read the comparisons', '',
             '- **Unihan:** kMandarin and kDefinition are separate character-level fields. Their presence together does not assign every English sense to that reading. Extra kHanyuPinyin readings are reproduced without inventing sense splits.',
             '- **CC-CEDICT:** each displayed reading and definition belongs to that exact dictionary row. Tone-marked pinyin is a presentation of the retained numbered transcription. A reference such as `參|叁[san1]` names the dictionary’s traditional/simplified target forms and reading; it does not lend all of those records’ senses to the candidate.',
             '- **Current app:** the candidate’s own presence is explicit. Existing source-mentioned Characters records are read through the shared hydration/reading adapters, including validated reading revisions and per-reading meanings. They are context, not imported definitions for the missing form.',
             '- Exact source English is shown below, including variant descriptions and regional/literary labels. Different wording or narrower coverage is identified without assuming that one source is wrong.', '',
             '## Source-by-source review', '']
    for entry in report['entries']:
        fields = entry['unihanFields']
        reading = fields.get('kMandarin', {})
        definition = fields.get('kDefinition', {})
        lines += [f"### {entry['glyph']} — {entry['codePoint']}", '',
                  '**In the app:** no exact Characters entry.' if not entry['currentApp']['exactCharactersRecord'] else '**In the app:** exact Characters entry exists.', '',
                  '| Source | Recorded reading | Exact recorded English | Scope |',
                  '| --- | --- | --- | --- |',
                  f"| Unihan 17 | {cell(reading.get('value', 'not recorded'))} | {cell(definition.get('value', 'not recorded'))} | Separate character-level fields; no per-reading sense split |"]
        for row in entry['cedictEntries']:
            lines.append(f"| CC-CEDICT line {row['line']} | {cell(row['displayPinyin'])} (`{row['pinyin']}`) | {cell('; '.join(row['glosses']))} | Exact entry `{row['traditional']} {row['simplified']}` |")
        if not entry['cedictEntries']:
            lines.append('| CC-CEDICT | no exact entry | no exact entry | No definition to compare |')
        lines += ['', f"**Unihan/CC-CEDICT comparison:** {entry['reviewFinding']}", '']
        extras = [f"`{name}`: {fields[name]['value']}" for name in READING_FIELDS if name != 'kMandarin' and fields.get(name)]
        if extras:
            lines += ['Additional recorded reading fields: ' + '; '.join(extras) + '. Their English senses are not partitioned by these fields.', '']
        locators = [f"`{fields[name]['member']}:{fields[name]['line']}` ({name})" for name in ['kMandarin', 'kDefinition'] if fields.get(name)]
        lines += ['Unihan locators: ' + '; '.join(locators) + '.', '']
        followup = entry.get('officialFollowup')
        if followup:
            lines += ['**Official-source follow-up:**', '',
                      f"Proposed primary: **{followup['primaryProposal']}**. English: **{followup['englishProposal']}**. "
                      f"Provenance: {followup['englishKind']}.", '',
                      followup['resolution'], '']
            for source_id in followup['sourceIds']:
                source = report['sources']['officialReview']['sources'][source_id]
                excerpt = ' / '.join(source.get('shortChinese', []))
                lines.append(f"- [{source['publisher']}: {source['locator']}]({source['url']})" + (f". Short Chinese extract: {excerpt}." if excerpt else '.'))
            if followup['sourceSenseBindings']:
                lines += ['', '| Official source reading | English draft / scope |', '| --- | --- |']
                for binding in followup['sourceSenseBindings']:
                    lines.append(f"| {binding['reading']} | {cell(binding['englishDraft'])}" + (f" (only in {binding['scope']})" if binding.get('scope') else '') + ' |')
            if followup['remaining']:
                lines += ['', '**Scope still retained:**', *[f'- {item}' for item in followup['remaining']]]
            lines.append('')
        records = entry['currentApp']['sourceMentionedRecords']
        if records:
            lines += ['**Existing source-mentioned app records** (each keeps its own data):', '',
                      '| App form | Current reading | Current English | Binding |',
                      '| --- | --- | --- | --- |']
            for record in records:
                if record['readingMeanings']:
                    for meaning in record['readingMeanings']:
                        lines.append(f"| {record['glyph']} | {cell(meaning['reading'])} | {cell(meaning['meaning'])} | Validated per-reading meaning |")
                else:
                    lines.append(f"| {record['glyph']} | {cell(record['currentPinyin'])} | {cell(record['combinedMeaning'])} | Recorded definition; no reviewed per-reading split |")
            lines.append('')
        else:
            lines += ['**Existing source-mentioned app records:** none in Characters.', '']
    lines += ['', '## Reproduce', '', '```text',
              'python scripts/audit-regional-character-coverage.py --write',
              'python scripts/audit-regional-character-import-sources.py --write',
              'python scripts/audit-regional-character-import-sources.py --check', '```', '']
    return '\n'.join(lines)


def cell(value):
    """Escape Markdown table delimiters without changing the displayed source text."""
    return str(value).replace('\\', '\\\\').replace('|', '\\|').replace('\n', '<br>')


def official_markdown(report):
    summary = report['summary']
    lines = ['# Official alternatives for regional character lexical gaps', '',
             f"Checked official sources for **{summary['withOfficialFollowup']}** of the 23 missing forms. "
             f"All **{summary['previousEnglishGapsWithOfficialDescription']}** previous description gaps now have an official Chinese definition or an exact official variant description. "
             'The other ten candidates already have baseline lexical-source fields; this pass does not claim to have newly verified their definitions in official dictionaries.', '',
             'The newly checked government pages provide Chinese, not English definitions. English proposals below are clearly labelled editorial translations/descriptions or unchanged earlier dictionary English. '
             'These are concrete import proposals, not imported records. Existing source fields and unresolved secondary-reading scope remain unchanged.', '',
             'Exact source comparisons, short Chinese evidence and current app definitions are in '
             '[the per-character review](regional-character-import-sources.md); source locators and capture details are also in '
             '[the pinned evidence](../importer/data/character-variants/official-lexical-review.json).', '',
             '| Missing form | Proposed primary | English proposal | Evidence / English provenance |',
             '| --- | --- | --- | --- |']
    for entry in report['entries']:
        record = entry['officialFollowup']
        if not record:
            continue
        sources = report['sources']['officialReview']['sources']
        links = ', '.join(f"[{source_id}]({sources[source_id]['url']})" for source_id in record['sourceIds'])
        lines.append(f"| {entry['glyph']} | {record['primaryProposal']} | {cell(record['englishProposal'])} | {links}; {record['englishKind']} |")
    lines += ['', '## Reading and scope decisions', '',
              '- **叄:** an exact MOE headword supplies sān and the formal-numeral definition. Its additional variant indexing under 參 does not assign all 參 readings to 叄. Retain the original Unihan overview as source disagreement.',
              '- **The six description gaps:** 挩 and 涗 have direct definitions; 蒕 has explicitly compound-scoped definitions. 捝, 涚 and 蒀 have exact official variant descriptions. These descriptions do not clone every meaning or pronunciation of their linked headword.',
              '- **搵:** MOE directly binds wèn to immersion/pressing/wiping. The earlier CC-CEDICT wěn look-for entry keeps its Cantonese qualifier.',
              '- **梲 / 棁:** Taiwan MOE distinguishes 梲 zhuó (pillar) and tuō (staff). The Hong Kong committee document quotes 棁 zhuō/tuō/ruì with aggregated meanings. Preserve regional/source distinctions and the exact CC-CEDICT tuples.',
              '- **蔘:** MOE supplies shēn and compound-bound sān senses. The additional Unihan sǎn is not newly assigned an English definition.',
              '- **Held secondary mappings:** 輼 yūn and 鋭 duì/yuè still lack a new exact-form English sense binding here. The Hong Kong 棁 inventory also does not partition each gloss by reading.', '',
              '## Source and capture limits', '',
              'Taiwan MOE dictionary entries establish their own regional dictionary evidence. CNS11643 supplies exact-codepoint readings, not English definitions. '
              'The Hong Kong source is an April 2016 committee preliminary analysis quoting a character-query system, not a newly verified final standard. '
              'Its applicant zhou1 transcription is kept separate from the query-system zhuo1 reading. The PDF browser text was checked; the screenshot tool returned no image and a direct download returned HTML, so no PDF-byte checksum or visual-check claim is made.', '',
              'Short official-page extracts and factual summaries are preserved with individual URLs and locators, not complete page snapshots. '
              'The collected JSON evidence is kept byte-exact with a Git attribute; its SHA-256 is recorded in the source audit. '
              'No script role, radical identity, outline, pronunciation recording or lexical sense is inferred from appearance or a conversion table.', '']
    return '\n'.join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    report = build()
    outputs = {OUT.with_suffix('.json'): json.dumps(report, ensure_ascii=False, indent=2) + '\n',
               OUT.with_suffix('.md'): markdown(report),
               ROOT / 'reports/regional-character-official-review.md': official_markdown(report)}
    for path, content in outputs.items():
        if args.write:
            path.write_text(content, encoding='utf-8', newline='\n')
        elif not path.exists() or path.read_text(encoding='utf-8') != content:
            raise SystemExit(f'Stale report: {path.relative_to(ROOT)}; run --write')
    print(json.dumps(report['summary']))


if __name__ == '__main__':
    main()
