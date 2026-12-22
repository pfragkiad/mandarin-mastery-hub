"""Audit exact missing library forms in the pinned Wiktionary glyph-origin handoff.

Writes reports only. Uses the importer's existing scope gate, keeping held rows,
headwords, explicit written references and prose mentions separate. No historical
account, template argument or word reading becomes lexical data or an identity.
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
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'reports/wiktionary-missing-characters'
spec = importlib.util.spec_from_file_location('glyph_note_importer', Path(__file__).with_name('import-glyph-notes.py'))
importer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(importer)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def han_reference(glyph):
    """Code-point inventory only, including Unicode 17 extensions unknown to Python 16.

    These ranges never establish a lexical character, pronunciation or family.
    U+3007 is retained explicitly; it must not disappear as a non-unified numeral.
    """
    return len(glyph) == 1 and (glyph == '〇' or 0x3400 <= ord(glyph) <= 0x4DBF
        or 0x4E00 <= ord(glyph) <= 0x9FFF or 0xF900 <= ord(glyph) <= 0xFAFF
        or 0x20000 <= ord(glyph) <= 0x3347F)


def build():
    inputs = {path: sha((ROOT / path).read_bytes().replace(b'\r\n', b'\n')) for path in
              ['scripts/audit-wiktionary-character-gaps.py', 'scripts/import-glyph-notes.py',
               'scripts/export-wiktionary-display-characters.mjs', 'src/lib/wiktionary-structure.ts',
               'src/components/tutor/wiktionary-entry.tsx', 'src/components/tutor/glyph-notes.tsx']}

    def read(path, binary=False):
        raw = (ROOT / path).read_bytes()
        # Runtime/repository JSON may follow checkout line endings. Archive and
        # source-manifest checks below still compare their exact recorded bytes.
        inputs[path] = sha(raw if binary else raw.replace(b'\r\n', b'\n'))
        return raw if binary else json.loads(raw)

    index = read('public/data/etymology/wiktionary/index.json')
    ids = read('public/data/catalog_ids.json')['characters']
    identity = defaultdict(list)
    for record_id, target in index['records'].items():
        identity[target['glyph']].append(record_id)
    for row in read('public/data/strokes.json')['strokes']:
        identity[row[0]].append('Strokes:' + row[0])
    assert {target['glyph'] for target in index['records'].values() if target['kind'] == 'Characters'} == set(ids), 'Shared character index and Wiktionary routing disagree'
    manifest_path = 'importer/data/glyph-notes/manifest.json'
    manifest_raw = read(manifest_path, True)
    manifest = json.loads(manifest_raw)
    wiki = manifest['wiktionary']
    subset = read(wiki['subset'], True)
    assert sha(subset) == wiki['subsetSha256'], 'Pinned Wiktionary subset changed'
    raw_subset = gzip.decompress(subset)
    assert sha(raw_subset) == wiki['rawSubsetSha256'], 'Uncompressed Wiktionary source changed'
    lines = raw_subset.splitlines(keepends=True)
    assert len(lines) == wiki['records'] == len(wiki['sourceLines']), 'Wiktionary source locators changed'

    selected = defaultdict(list)
    held = defaultdict(list)
    evidence = defaultdict(lambda: defaultdict(list))
    counts = defaultdict(Counter)
    display_groups = defaultdict(list)
    locators = {}

    def reference(glyph, category, owner, locator, source_field, text):
        if glyph in identity or not han_reference(glyph):
            return
        counts[glyph][category] += 1
        # Counts cover all fields. Examples stay small and retain their exact
        # source row/field; excerpts do not claim independent scholarly review.
        if len(evidence[glyph][category]) < 4:
            at = text.find(glyph)
            excerpt = text[max(0, at - 45):at + 90] if at >= 0 else text[:135]
            evidence[glyph][category].append({'owner': owner, 'sourceLine': locator['sourceLine'],
                'sourceEntryId': f'wiktionary:zh:{ord(owner):x}:line-{locator["sourceLine"]}',
                'ownerSourceUrl': 'https://en.wiktionary.org/wiki/' + importer.quote(owner, safe='') + '#Chinese',
                'subsetLine': locator['subsetLine'], 'field': source_field, 'excerpt': excerpt})

    for subset_line, (source_line, raw) in enumerate(zip(wiki['sourceLines'], lines), 1):
        row = json.loads(raw)
        glyph = row['word']
        templates, reason = importer.wiktionary_selection(row)
        locator = {'sourceLine': source_line, 'subsetLine': subset_line, 'rawLineSha256': sha(raw)}
        if reason:
            held[glyph].append({'reason': reason, **locator})
            continue
        assert len(glyph) == 1 and row.get('etymology_text'), 'Invalid selected headword'
        entry_id = f'wiktionary:zh:{ord(glyph):x}:line-{source_line}'
        locators[entry_id] = locator
        sounds = [{'text': sound.get('zh_pron', sound.get('other', '')), 'tags': sound['tags'],
                   'field': f'sounds/{i}'} for i, sound in enumerate(row.get('sounds', []))
                  if 'Mandarin' in sound.get('tags', []) and 'Pinyin' in sound.get('tags', [])]
        glosses = list(dict.fromkeys(gloss for sense in row.get('senses', []) for gloss in sense.get('glosses', [])))
        selected[glyph].append({'id': entry_id, **locator,
            'file': index['sourceHeadwords'].get(glyph),
            'textScope': importer.text_scope(row['etymology_text'], templates),
            'mandarinPinyin': sounds, 'recordedGlosses': glosses})
        owner_known = glyph in ids
        if owner_known:
            display_groups[glyph].append({'id': entry_id, 'headword': glyph,
                'text': row['etymology_text'], 'glyphOriginEvidence': templates})
        category_suffix = 'from-existing-character' if owner_known else 'from-source-only-headword'
        text = row['etymology_text']
        for target in set(text):
            reference(target, 'prose-' + category_suffix, glyph, locator, 'etymology_text', text)
        for i, link in enumerate(row.get('etymology_links', [])):
            if not isinstance(link, list) or len(link) < 2 or not isinstance(link[1], str):
                continue
            # Only the exact link target title, never its displayed alias. Do not
            # normalize script, trim numbered tokens or parse a reconstruction.
            target = link[1].partition('#')[0]
            reference(target, 'explicit-link-' + category_suffix, glyph, locator, f'etymology_links/{i}/1', link[1])
        for i, template in enumerate(templates):
            for key, value in template.get('args', {}).items():
                if isinstance(value, str):
                    reference(value, 'exact-glyph-template-argument-' + category_suffix,
                              glyph, locator, f'glyphOriginEvidence/{i}/args/{key}', value)

    display_rows = json.loads(subprocess.run(['node', str(ROOT / 'scripts/export-wiktionary-display-characters.mjs')],
        input=json.dumps(display_groups, ensure_ascii=False).encode(), stdout=subprocess.PIPE,
        stderr=subprocess.PIPE, cwd=ROOT, check=True).stdout)
    for row in display_rows:
        for glyph in row['glyphs']:
            reference(glyph, 'display-retained-character-from-existing-character', row['owner'],
                      locators[row['entryId']], 'presentation/visibleGlyphs', glyph)

    extra_fallbacks = set(index['sourceHeadwords']) - set(selected)
    assert set(selected) <= set(index['sourceHeadwords']), 'Selected Wiktionary headwords missing from index'
    fallback_shards = {}
    for glyph in extra_fallbacks:
        assert glyph in ids, 'Fallback Wiktionary entry imported for non-Characters glyph'
        rel = index['sourceHeadwords'][glyph]
        if rel not in fallback_shards:
            fallback_shards[rel] = json.loads((ROOT / 'public/data/etymology/wiktionary' / rel).read_bytes())['characters']
        entries = fallback_shards[rel][glyph]['entries']
        assert entries and all(entry['textScope'] in ('chinese-etymology-without-glyph-template', 'chinese-soft-redirect-to-etymology') for entry in entries), 'Unexpected non-fallback entry outside selected gate'
    for glyph in set(selected) & set(ids):
        target = index['records'][ids[glyph]]
        assert target['status'] == 'exact-headword' and target['entryIds'] == [entry['id'] for entry in selected[glyph]], 'Exact source row bindings differ'
    missing_heads = set(selected) - set(ids)
    absent_heads = missing_heads - set(identity)
    absent_references = set(evidence)
    universe = missing_heads | absent_references

    # Existing historical headwords are compared as exact source coverage only.
    # This is not a new inheritance/identity rule or an approval of either source.
    base = read('public/data/etymology/index.json')
    base_heads = set()
    for relative, meta in base['shards'].items():
        raw = read('public/data/etymology/' + relative, True)
        assert sha(raw) == meta['sha256'] and len(raw) == meta['bytes'], 'Existing etymology shard integrity mismatch'
        base_heads.update(glyph for glyph, item in json.loads(raw)['characters'].items() if item['entries'])
    prior = read('reports/missing-character-usage.json')
    prior_gaps = {row['glyph']: row for row in prior['records']}
    frequency = read('public/data/usage-order.json')['characterFrequencySources']
    dictionary = defaultdict(list)
    dictionary_path = 'importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz'
    archive = read(dictionary_path, True)
    cedict_meta = read('importer/data/character-expansion/sources.json')['cedict']
    assert sha(archive) == cedict_meta['sha256'], 'Pinned CC-CEDICT changed'
    for line_number, line in enumerate(gzip.decompress(archive).decode('utf8').splitlines(), 1):
        match = re.fullmatch(r'(\S+) (\S+) \[([^]]+)\] /(.*)/', line)
        if not match:
            continue
        for glyph in set(match.group(1, 2)) & universe:
            dictionary[glyph].append({'line': line_number, 'rawLine': line,
                'traditional': match[1], 'simplified': match[2], 'reading': match[3], 'gloss': match[4]})

    def record(glyph):
        source_rows = selected.get(glyph, [])
        return {'glyph': glyph, 'codePoint': f'U+{ord(glyph):04X}',
            'ownSelectedHeadword': glyph in selected, 'presentRecordIds': identity.get(glyph, []),
            'absentFromAllSectionEntries': glyph not in identity,
            'wiktionaryEntries': source_rows, 'wiktionarySourceUrl': ('https://en.wiktionary.org/wiki/' + importer.quote(glyph, safe='') + '#Chinese') if source_rows else None,
            'hasExactHowellOrShuowenHeadword': glyph in base_heads,
            'listedInEarlierCedictGapAudit': glyph in prior_gaps,
            'earlierGapAuditCategories': list(prior_gaps.get(glyph, {}).get('evidence', {})),
            'cedictEntries': dictionary.get(glyph, []),
            'recordedMandarinPinyinAvailable': any(entry['mandarinPinyin'] for entry in source_rows) or bool(dictionary.get(glyph)),
            'wiktionaryGlossesAvailable': any(entry['recordedGlosses'] for entry in source_rows),
            'displayRetainedForExistingCharacter': 'display-retained-character-from-existing-character' in counts[glyph],
            'frequency': {key: values['characters'].get(glyph) for key, values in frequency.items()},
            'referenceCounts': dict(counts[glyph]), 'referenceExamples': dict(evidence[glyph])}

    records = [record(glyph) for glyph in sorted(universe, key=ord)]
    missing = [row for row in records if row['ownSelectedHeadword'] and row['absentFromAllSectionEntries']]
    from_existing = {glyph for glyph, values in counts.items() if any(key.endswith('from-existing-character') for key in values)}
    explicit_from_existing = {glyph for glyph, values in counts.items() if any(key.startswith(('explicit-link-', 'exact-glyph-template-argument-')) and key.endswith('from-existing-character') for key in values)}
    summary = {'selectableCharacters': len(ids), 'selectedWiktionaryRows': sum(map(len, selected.values())),
        'selectedHeadwords': len(selected), 'alreadyCharacters': len(set(selected) & set(ids)),
        'headwordsMissingCharactersTab': len(missing_heads), 'alreadyOtherSectionEntries': len(missing_heads & set(identity)),
        'headwordsAbsentAllSectionEntries': len(absent_heads),
        'absentHeadwordsWithCedictEntry': sum(bool(row['cedictEntries']) for row in missing),
        'absentHeadwordsWithRecordedMandarinPinyin': sum(row['recordedMandarinPinyinAvailable'] for row in missing),
        'absentHeadwordsWithWiktionaryGlosses': sum(row['wiktionaryGlossesAvailable'] for row in missing),
        'absentHeadwordsWithFrequencyBySource': {key: sum(row['frequency'][key] is not None for row in missing) for key in frequency},
        'absentHeadwordsNotInEarlierCedictGapAudit': len(absent_heads - set(prior_gaps)),
        'absentHeadwordsWithoutHowellShuowenHeadword': len(absent_heads - base_heads),
        'missingFormsReferencedByExistingCharacterNotes': len(from_existing),
        'missingExplicitReferencesFromExistingCharacterNotes': len(explicit_from_existing),
        'missingFormsRetainedByCurrentDisplayForExistingCharacters': sum('display-retained-character-from-existing-character' in values for values in counts.values()),
        'missingReferencedFormsWithoutOwnSelectedHeadword': len(absent_references - set(selected)),
        'allUniqueAbsentHeadwordsOrReferences': len(absent_heads | absent_references),
        'heldOnlyHeadwordsWithoutCharactersEntry': len(set(held) - set(selected) - set(ids))}
    return {'schemaVersion': 1, 'source': 'Frozen English Wiktionary/Kaikki Chinese glyph-origin selection',
        'summary': summary, 'inputs': inputs,
        'scope': ['Reports only; no catalogue, pronunciation, etymology, identity, geometry, font or frontend changes.',
                  'The importer scope gate is reused. Held rows are counted separately and never promoted.',
                  'Written references and prose mentions do not verify lexical component identity or grant import approval.',
                  'CC-CEDICT tuples and raw Wiktionary Mandarin/Pinyin-tagged sound fields are availability evidence, not reviewed reading/meaning bindings. All other languages and reconstructions stay outside that availability flag.',
                  '〇 and Unicode 17 ideographs are retained exactly, without normalization or dependence on local Unicode-name availability.',
                  'Raw source references and current display-retained characters are separate. The Node bridge reuses the renderer helpers for exact passage deduplication and owner-requested omission; no layout, scrolling, script preference or hint-open state is simulated.',
                  'Earlier-gap comparisons refer to the checksum-bound earlier CC-CEDICT-only report; absence there does not establish that a glyph was never known elsewhere.'],
        'dataset_metadata': index['dataset_metadata'], 'cedictAttribution': cedict_meta,
        'otherSectionHeadwords': [row for row in records if row['presentRecordIds']],
        'heldOnlyHeadwords': [{'glyph': glyph, 'rows': held[glyph]} for glyph in sorted(set(held) - set(selected) - set(ids), key=ord)],
        'records': records}


def render(report):
    s = report['summary']
    missing = [row for row in report['records'] if row['ownSelectedHeadword'] and row['absentFromAllSectionEntries']]
    lines = ['# Missing library forms in Wiktionary glyph origins', '',
        f"The selected Wiktionary handoff has **{s['selectedHeadwords']:,}** exact headwords. **{s['alreadyCharacters']:,}** already have Characters entries; **{s['headwordsMissingCharactersTab']:,}** do not.", '',
        f"Of those, **{s['alreadyOtherSectionEntries']}** already exist elsewhere in the library. **{s['headwordsAbsentAllSectionEntries']:,}** exact headword forms are absent from every section entry. These are candidates, not an approved character import.", '',
        '| Already available elsewhere | Exact destination |', '| --- | --- |',
        *[f"| {row['glyph']} | {' / '.join(row['presentRecordIds'])} |" for row in report['otherSectionHeadwords']], '',
        '## Source availability and novelty', '',
        f"- **{s['absentHeadwordsWithCedictEntry']:,}** missing headwords have exact CC-CEDICT entries.",
        f"- **{s['absentHeadwordsWithRecordedMandarinPinyin']:,}** have CC-CEDICT tuples or explicit Wiktionary Mandarin/Pinyin-tagged sound fields; **{s['absentHeadwordsWithWiktionaryGlosses']:,}** have recorded Wiktionary glosses. These still need source/sense/script review before import.",
        f"- **{s['absentHeadwordsNotInEarlierCedictGapAudit']:,}** were outside the earlier CC-CEDICT-only gap list.",
        f"- **{s['absentHeadwordsWithoutHowellShuowenHeadword']:,}** also lack an exact headword in the existing Howell/Shuowen shards.", '',
        '## Characters mentioned in the new notes', '',
        f"The full imported notes for characters already in the library reference **{s['missingFormsReferencedByExistingCharacterNotes']:,}** forms absent from all section entries, including **{s['missingExplicitReferencesFromExistingCharacterNotes']:,}** with exact one-character link targets or exact glyph-template arguments. Prose and template evidence do not establish lexical identity or historical correctness.", '',
        f"After the current frontend's passage deduplication and display omission, **{s['missingFormsRetainedByCurrentDisplayForExistingCharacters']:,}** missing forms remain in the displayed text for existing Characters. This uses the shared renderer helpers and stays separate from the broader raw-source reference counts.", '',
        f"Across all selected notes, **{s['missingReferencedFormsWithoutOwnSelectedHeadword']:,}** missing referenced forms have no selected Wiktionary headword of their own. The union of absent headwords and absent referenced forms is **{s['allUniqueAbsentHeadwordsOrReferences']:,}**. These overlap the headword list and must not be added as separate counts.", '',
        f"The **{s['heldOnlyHeadwordsWithoutCharactersEntry']:,}** held-only headwords without Characters entries are separate diagnostics, not glyph-origin-approved candidates.", '',
        '## Examples referenced by notes for existing Characters', '',
        'These are source reference-field counts, not corpus frequency or confirmed component identities. Review the correct library kind as well as lexical readings before import.', '',
        '| Glyph | Code point | Explicit reference fields | Recorded pinyin evidence |', '| --- | --- | ---: | --- |']
    def direct_count(row):
        return sum(count for key, count in row['referenceCounts'].items() if key.startswith(('explicit-link-', 'exact-glyph-template-argument-')) and key.endswith('from-existing-character'))
    examples = sorted((row for row in missing if direct_count(row)), key=lambda row: (-direct_count(row), ord(row['glyph'])))
    for row in examples[:20]:
        readings = list(dict.fromkeys(entry['reading'] for entry in row['cedictEntries']))
        if not readings:
            readings = list(dict.fromkeys(sound['text'] for entry in row['wiktionaryEntries'] for sound in entry['mandarinPinyin']))[:2]
        lines.append(f"| {row['glyph']} | {row['codePoint']} | {direct_count(row)} | {' / '.join(readings).replace('|', '/')} |")
    lines += ['', 'Frequency matches among the missing headwords: ' + ', '.join(f'{key}: {value:,}' for key, value in s['absentHeadwordsWithFrequencyBySource'].items()) + '. Unavailable source measurements remain null; this is not an inferred zero frequency.']
    lines += ['', '## Reproduction and limits', '',
        'The [CSV](wiktionary-missing-characters.csv) and [JSON](wiktionary-missing-characters.json) contain every candidate, exact source locators, source fields and separate written/subtitle/podcast measurements. Missing ranks stay null; no corpus or script forms are combined.', '',
        'The selected source contains rare, historical and regional forms, plus forms discussed as variants. A Chinese Wiktionary section or glyph-origin template alone does not establish modern Mandarin usage, a script classification, a lexical reading or the correct library kind. The numeral 〇 is retained; newer ideographs remain present even when Python cannot name them.', '',
        'Wiktionary is integrated as an independent Etymology source. Source glyph origins remain attributed/unreviewed, and Make Me a Hanzi mnemonics remain a separate Facts source. The raw source is preserved even where display filters omit context. No catalogue or UI was changed by this audit.', '',
        'English Wiktionary contributors via Kaikki/Wiktextract: CC BY-SA 4.0, with full notices in the JSON dataset metadata. CC-CEDICT: MDBG/community contributors, based on CEDICT by Paul Denisowski, CC BY-SA 4.0. See the [source guide](../importer/data/glyph-notes/README.md).', '',
        '```text', 'node scripts/export-catalog-ids.mjs --check', 'python scripts/import-glyph-notes.py --check',
        'python scripts/audit-wiktionary-character-gaps.py --write', 'python scripts/audit-wiktionary-character-gaps.py --check', '```', '']
    output = io.StringIO(newline='')
    columns = ['glyph', 'codePoint', 'ownSelectedHeadword', 'absentFromAllSectionEntries', 'presentRecordIds',
               'hasExactHowellOrShuowenHeadword', 'listedInEarlierCedictGapAudit', 'recordedMandarinPinyinAvailable',
               'wiktionaryGlossesAvailable', 'displayRetainedForExistingCharacter', 'cedictReadings', 'wiktionaryPinyin', 'writtenRank', 'subtlexRank', 'chipolaRank', 'referenceCategories', 'wiktionarySourceUrl']
    writer = csv.DictWriter(output, fieldnames=columns, lineterminator='\n')
    writer.writeheader()
    for row in report['records']:
        item = {key: row[key] for key in columns if key in row}
        item.update(presentRecordIds=' | '.join(row['presentRecordIds']),
                    cedictReadings=' | '.join(dict.fromkeys(entry['reading'] for entry in row['cedictEntries'])),
                    wiktionaryPinyin=' | '.join(dict.fromkeys(sound['text'] for entry in row['wiktionaryEntries'] for sound in entry['mandarinPinyin'])),
                    referenceCategories=' | '.join(row['referenceCounts']))
        for key in ['written', 'subtlex', 'chipola']:
            item[key + 'Rank'] = (row['frequency'][key] or {}).get('rank', '')
        writer.writerow(item)
    return {PREFIX + '.json': json.dumps(report, ensure_ascii=False, indent=2) + '\n',
            PREFIX + '.md': '\n'.join(lines), PREFIX + '.csv': output.getvalue()}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    report = build()
    for path, text in render(report).items():
        raw = text.encode('utf8')
        if args.write:
            (ROOT / path).write_bytes(raw)
        else:
            assert (ROOT / path).read_bytes() == raw, 'Stale Wiktionary gap report: ' + path
    print(json.dumps(report['summary'], indent=2))
