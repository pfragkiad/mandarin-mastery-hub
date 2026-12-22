"""Import independent Facts mnemonics and Wiktionary glyph-origin handoffs.

--prepare freezes a lossless, small subset of the existing local Kaikki archive.
--write / --check use only pinned offline inputs and the shared identity exporter.
No catalogue, existing etymology shard, pronunciation or geometry is modified.
"""
import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'importer/data/glyph-notes'
MMH = ROOT / 'importer/data/stroke-names/materials'
IDIOMS = ROOT / 'importer/data/idioms/sources'
OUTPUTS = {
    'makemeahanzi': ROOT / 'public/data/character-mnemonics',
    'wiktionary': ROOT / 'public/data/etymology/wiktionary',
}
REPORT = ROOT / 'reports/glyph-notes-import.json'
# Only these explicit source templates establish glyph-origin evidence. A plain
# etymology_text, zh-see redirect, borrowing or dialectal contraction does not.
GLYPH_TEMPLATES = frozenset({
    'Han compound', 'Han simp', 'Han simplified', 'Han phonetically borrowed',
    'liushu', 'zh-etym-double', 'zh-etym-triple', 'zh-etym-quadruple',
})


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def encode(value):
    return (json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n').encode('utf-8')


def read_json(path):
    return json.loads(path.read_bytes())


def relative(path):
    return path.relative_to(ROOT).as_posix()


def verified(path, expected):
    raw = path.read_bytes()
    if sha(raw) != expected:
        raise ValueError(f'Source checksum mismatch: {relative(path)}')
    return raw


def deterministic_gzip(raw):
    stream = io.BytesIO()
    with gzip.GzipFile(filename='', mode='wb', fileobj=stream, mtime=0) as zipped:
        zipped.write(raw)
    return stream.getvalue()


def prepare():
    """Preserve complete original JSONL lines, including whitespace and order."""
    path = SOURCE / 'manifest.json'
    if path.exists():
        raise ValueError('Snapshot already frozen; intentional source updates require a new manifest review')
    archive = read_json(IDIOMS / 'manifest.json')['files']['kaikki-Chinese.jsonl.gz']
    raw = verified(IDIOMS / 'kaikki-Chinese.jsonl.gz', archive['sha256'])
    selected, locators = [], []
    with gzip.GzipFile(fileobj=io.BytesIO(raw)) as stream:
        for number, line in enumerate(stream, 1):
            row = json.loads(line)
            if len(row.get('word', '')) == 1 and row.get('etymology_text'):
                selected.append(line)
                locators.append(number)
    subset = deterministic_gzip(b''.join(selected))
    subset_path = SOURCE / 'wiktionary-single-character.jsonl.gz'
    mmh_files = read_json(MMH / 'manifest.json')['resources']
    dictionary = next(item for item in mmh_files if item['id'] == 'makemeahanzi-dictionary-txt')
    verified(MMH / dictionary['file'], dictionary['sha256'])
    # Freeze this reused notice here: its existing public copy follows checkout
    # line endings, whereas our source-bound inputs must retain exact bytes.
    gpl = SOURCE / 'GPL-3.0.txt'
    if not gpl.exists():
        gpl.write_bytes((ROOT / 'public/data/character-enrichment/notices/GPL_V3.txt').read_bytes())
    notices = []
    notice_specs = [
        (MMH / 'raw/makemeahanzi-COPYING', 'makemeahanzi', dictionary['resolvedUrl'].rsplit('/', 1)[0] + '/COPYING'),
        (MMH / 'raw/makemeahanzi-LGPL', 'makemeahanzi', dictionary['resolvedUrl'].rsplit('/', 1)[0] + '/LGPL'),
        (gpl, 'makemeahanzi', 'https://www.gnu.org/licenses/gpl-3.0.txt'),
        (SOURCE / 'CC-BY-SA-4.0.txt', 'wiktionary', 'https://creativecommons.org/licenses/by-sa/4.0/legalcode.txt'),
    ]
    for file, source_id, url in notice_specs:
        notices.append({'sourceId': source_id, 'path': relative(file), 'sha256': sha(file.read_bytes()), 'url': url})
    manifest = {
        'format': 'mandarin-glyph-notes-sources', 'schemaVersion': 1,
        'preparedAt': datetime.now(timezone.utc).isoformat(),
        'makemeahanzi': {**dictionary, 'path': relative(MMH / dictionary['file']),
                         'revision': dictionary['resolvedUrl'].split('/')[-2]},
        'wiktionary': {'archive': archive, 'subset': relative(subset_path),
                       'subsetSha256': sha(subset), 'subsetBytes': len(subset),
                       'rawSubsetSha256': sha(b''.join(selected)), 'records': len(selected),
                       'sourceLines': locators,
                       'selection': 'All exact one-code-point headwords with nonempty etymology_text; complete original JSONL lines, unchanged source order.'},
        'notices': notices,
    }
    SOURCE.mkdir(parents=True, exist_ok=True)
    subset_path.write_bytes(subset)
    path.write_bytes(encode(manifest))
    print(json.dumps({'preparedRecords': len(selected), 'compressedBytes': len(subset)}))


def load_wiktionary_subset(section, label):
    subset = verified(ROOT / section['subset'], section['subsetSha256'])
    raw_subset = gzip.decompress(subset)
    lines = raw_subset.splitlines(keepends=True)
    if sha(raw_subset) != section['rawSubsetSha256'] or len(lines) != section['records']:
        raise ValueError(f'Invalid decompressed {label} subset')
    if len(section['sourceLines']) != len(lines) or section['sourceLines'] != sorted(set(section['sourceLines'])):
        raise ValueError(f'Invalid original {label} line locators')
    return lines


def load_wiktionary_redirects(manifest):
    return load_wiktionary_subset(manifest['wiktionaryRedirects'], 'Wiktionary redirects')


def load_sources():
    manifest = read_json(SOURCE / 'manifest.json')
    if manifest.get('format') != 'mandarin-glyph-notes-sources' or manifest.get('schemaVersion') != 1:
        raise ValueError('Unsupported glyph-note source manifest')
    mmh = manifest['makemeahanzi']
    dictionary = verified(ROOT / mmh['path'], mmh['sha256'])
    for notice in manifest['notices']:
        verified(ROOT / notice['path'], notice['sha256'])
    lines = load_wiktionary_subset(manifest['wiktionary'], 'Wiktionary')
    return manifest, dictionary.splitlines(keepends=True), lines


NOISE_TEMPLATES = frozenset({'zh-pron', 'q'})


def wiktionary_selection(row):
    if row.get('lang_code') != 'zh':
        return [], 'not-Chinese-section'
    if row.get('pos') != 'character':
        return [], 'not-character-POS'
    evidence = [template for template in row.get('etymology_templates', [])
                if template.get('name') in GLYPH_TEMPLATES and template.get('expansion', '').strip()]
    return evidence, None if evidence else 'no-explicit-glyph-origin-template'


def wiktionary_fallback_eligible_text(row):
    templates = {template.get('name') for template in row.get('etymology_templates', [])}
    if templates & NOISE_TEMPLATES:
        return False
    lines = [line.strip() for line in row.get('etymology_text', '').splitlines() if line.strip()]
    return any(not line.startswith(';') for line in lines)


def displayable_wiktionary_texts(texts):
    if not texts:
        return []
    import subprocess
    script = (
        "import { readFileSync } from 'node:fs';\n"
        "import { pathToFileURL } from 'node:url';\n"
        "import { createJiti } from 'jiti';\n"
        "const root = process.cwd();\n"
        "const jiti = createJiti(root + '/package.json', { alias: { '@': root + '/src' }, fsCache: false });\n"
        "const { wiktionaryDisplayText } = await jiti.import(pathToFileURL(root + '/src/lib/wiktionary-structure.ts').href);\n"
        "const items = JSON.parse(readFileSync(0, 'utf8'));\n"
        "process.stdout.write(JSON.stringify(items.map(t => wiktionaryDisplayText(t).trim().length > 0)));\n"
    )
    return json.loads(subprocess.run(
        ['node', '--input-type=module', '-e', script],
        input=json.dumps(texts, ensure_ascii=False).encode('utf-8'),
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=ROOT, check=True,
    ).stdout)


def make_wiktionary_entry(wiki, number, subset_line, line, row, scope, evidence):
    glyph, text = row['word'], row['etymology_text']
    url = f'https://en.wiktionary.org/wiki/{quote(glyph, safe="")}#Chinese'
    return {
        'id': f'wiktionary:zh:{ord(glyph):x}:line-{number}', 'sourceId': 'wiktionary',
        'headword': glyph, 'contentKind': 'glyph-origin-explanation', 'language': 'en', 'text': text,
        'textSha256': sha(text.encode('utf-8')), 'textScope': scope,
        'sourceLanguage': row['lang_code'], 'sourcePos': row['pos'],
        'etymologyNumber': row.get('etymology_number'),
        'etymologyTemplates': row.get('etymology_templates', []), 'glyphOriginEvidence': evidence,
        'reviewStatus': 'unreviewed-source-material', 'historicalRoleVerified': False,
        'sourceUrl': url, 'historyUrl': url.split('#')[0] + '?action=history',
        'sourceRecord': {'file': wiki['subset'], 'sha256': wiki['subsetSha256'],
                         'revision': 'sha256:' + wiki['archive']['sha256'],
                         'locator': {'sourceLine': number, 'subsetLine': subset_line, 'rawLineSha256': sha(line)}},
    }


def characters_with_no_etymology(wiktionary_primary):
    cat_chars = read_json(ROOT / 'public/data/catalog_ids.json')['characters']
    etym_idx = read_json(ROOT / 'public/data/etymology/index.json')
    shard_cache = {}
    missing = set()
    for glyph in cat_chars:
        if glyph in wiktionary_primary:
            continue
        target = etym_idx['records'].get(f'Characters:{glyph}')
        if target and target['glyph'] == glyph:
            if target['status'] == 'exact-headword':
                continue
            if target['status'] == 'no-exact-headword':
                rel = target['file']
                if rel not in shard_cache:
                    shard_cache[rel] = read_json(ROOT / 'public/data/etymology' / rel)['characters']
                ch = shard_cache[rel].get(glyph, {})
                if any(sug.get('entryIds') for sug in ch.get('relatedFormSuggestions', [])):
                    continue
        missing.add(glyph)
    return missing


def text_scope(text, evidence):
    # Some Kaikki fields concatenate glyph history with lexical/dialect history.
    # Mark all extra prose as additional context; never guess paragraph boundaries
    # or strip uncertainty to manufacture a pure glyph-origin explanation.
    remainder = text
    for expansion in sorted({item['expansion'] for item in evidence}, key=len, reverse=True):
        remainder = remainder.replace(expansion, '')
    return 'glyph-origin-only' if not re.sub(r'[\s.,;:–—-]', '', remainder) else 'origin-section-with-additional-context'


def source_entries(manifest, mmh_lines, wiki_lines):
    by_source = {'makemeahanzi': defaultdict(list), 'wiktionary': defaultdict(list)}
    held = []
    mmh = manifest['makemeahanzi']
    for number, line in enumerate(mmh_lines, 1):
        row = json.loads(line)
        glyph, mnemonic = row['character'], row.get('etymology')
        if not mnemonic:
            continue
        if len(glyph) != 1 or by_source['makemeahanzi'][glyph]:
            raise ValueError('Invalid/duplicate Make Me a Hanzi headword')
        by_source['makemeahanzi'][glyph].append({
            'id': f'makemeahanzi:{ord(glyph):x}', 'sourceId': 'makemeahanzi',
            'headword': glyph, 'contentKind': 'pedagogical-mnemonic', 'language': 'en',
            'text': mnemonic.get('hint', ''), 'mnemonic': mnemonic,
            'reviewStatus': 'unreviewed-source-material', 'historicalRoleVerified': False,
            'sourceUrl': f'https://github.com/skishore/makemeahanzi/blob/{mmh["revision"]}/dictionary.txt#L{number}',
            'sourceRecord': {'file': mmh['path'], 'sha256': mmh['sha256'], 'revision': mmh['revision'],
                             'locator': {'line': number, 'rawLineSha256': sha(line)}},
        })
    wiki = manifest['wiktionary']
    fallback_pool = []
    for subset_line, (number, line) in enumerate(zip(wiki['sourceLines'], wiki_lines), 1):
        row = json.loads(line)
        glyph, text = row['word'], row['etymology_text']
        if len(glyph) != 1 or not text:
            raise ValueError('Invalid frozen Wiktionary headword/text')
        evidence, reason = wiktionary_selection(row)
        if reason:
            held_item = {'headword': glyph, 'sourceLine': number, 'subsetLine': subset_line,
                         'pos': row.get('pos'), 'etymologyNumber': row.get('etymology_number'),
                         'reason': reason, 'textSha256': sha(text.encode('utf-8'))}
            if reason == 'no-explicit-glyph-origin-template' and wiktionary_fallback_eligible_text(row):
                fallback_pool.append((number, subset_line, line, row, held_item))
            else:
                held.append(held_item)
            continue
        by_source['wiktionary'][glyph].append(
            make_wiktionary_entry(wiki, number, subset_line, line, row, text_scope(text, evidence), evidence))
    missing_glyphs = characters_with_no_etymology(by_source['wiktionary'])
    missing_pool = [item for item in fallback_pool if item[3]['word'] in missing_glyphs]
    for item in fallback_pool:
        if item[3]['word'] not in missing_glyphs:
            held.append(item[4])
    keep_flags = displayable_wiktionary_texts([item[3]['etymology_text'] for item in missing_pool])
    for (number, subset_line, line, row, held_item), keep in zip(missing_pool, keep_flags):
        if not keep:
            held.append(held_item)
            continue
        by_source['wiktionary'][row['word']].append(
            make_wiktionary_entry(wiki, number, subset_line, line, row, 'chinese-etymology-without-glyph-template', []))
    still_missing = characters_with_no_etymology(by_source['wiktionary'])
    etym_records = read_json(ROOT / 'public/data/etymology/index.json')['records']
    own_etym_glyphs = {
        *(t['glyph'] for k, t in etym_records.items() if k.startswith('Characters:') and t['status'] == 'exact-headword'),
        *by_source['wiktionary'].keys(),
    }
    redir_meta = manifest['wiktionaryRedirects']
    for subset_line, (number, line) in enumerate(zip(redir_meta['sourceLines'], load_wiktionary_redirects(manifest)), 1):
        row = json.loads(line)
        glyph = row['word']
        if glyph not in still_missing or row.get('lang_code') != 'zh' or row.get('pos') != 'soft-redirect':
            continue
        targets = list(dict.fromkeys(t for t in row.get('redirects', []) if isinstance(t, str) and len(t) == 1 and t in own_etym_glyphs))
        if not targets:
            continue
        joined = ' or '.join(targets)
        text = f'Wiktionary (zh) soft-redirect: see {joined}.'
        url = f'https://en.wiktionary.org/wiki/{quote(glyph, safe="")}#Chinese'
        by_source['wiktionary'][glyph].append({
            'id': f'wiktionary:zh:{ord(glyph):x}:line-{number}', 'sourceId': 'wiktionary',
            'headword': glyph, 'contentKind': 'glyph-origin-explanation', 'language': 'en', 'text': text,
            'textSha256': sha(text.encode('utf-8')), 'textScope': 'chinese-soft-redirect-to-etymology',
            'sourceLanguage': row['lang_code'], 'sourcePos': row['pos'],
            'etymologyNumber': row.get('etymology_number'),
            'etymologyTemplates': [], 'glyphOriginEvidence': [], 'redirectTargets': targets,
            'reviewStatus': 'unreviewed-source-material', 'historicalRoleVerified': False,
            'sourceUrl': url, 'historyUrl': url.split('#')[0] + '?action=history',
            'sourceRecord': {'file': redir_meta['subset'], 'sha256': redir_meta['subsetSha256'],
                             'revision': 'sha256:' + redir_meta['archive']['sha256'],
                             'locator': {'sourceLine': number, 'subsetLine': subset_line, 'rawLineSha256': sha(line)}},
        })
    held.sort(key=lambda item: item['sourceLine'])
    return by_source, held


def association(target, entries):
    ids = [entry['id'] for entry in entries.get(target['glyph'], [])]
    status = ('no-exact-headword' if not ids else
              'blocked-contextual-identity' if target.get('contextualIdentity') else
              'exact-headword' if target.get('kind') == 'Characters' else 'context-review-required')
    return {**target, 'status': status, 'entryIds': ids if status == 'exact-headword' else [],
            'candidateEntryIds': ids if status in ('context-review-required', 'blocked-contextual-identity') else [],
            'historicalRoleVerified': False}


def metadata(source_id, manifest):
    mnemonic = source_id == 'makemeahanzi'
    notices = [{**notice, 'text': (ROOT / notice['path']).read_bytes().decode('utf-8')}
               for notice in manifest['notices'] if notice['sourceId'] == source_id]
    return {
        'source_id': source_id, 'source_name': 'Make Me a Hanzi' if mnemonic else 'English Wiktionary via Kaikki / Wiktextract',
        'label': 'Make Me a Hanzi mnemonic hint' if mnemonic else 'Wiktionary glyph origin',
        'content_kind': 'pedagogical-mnemonic' if mnemonic else 'glyph-origin-explanation',
        'intended_ui_section': 'Facts' if mnemonic else 'Etymology',
        'version': '1.0.0', 'import_date': (manifest['makemeahanzi']['retrievedAt'] if mnemonic else manifest['wiktionary']['archive']['downloadedAt'])[:10],
        'review_status': 'unreviewed-source-material',
        'license': 'LGPL-3.0-or-later' if mnemonic else 'CC-BY-SA-4.0',
        'license_url': 'https://www.gnu.org/licenses/lgpl-3.0.html' if mnemonic else 'https://creativecommons.org/licenses/by-sa/4.0/',
        'attribution': 'Make Me a Hanzi contributors; dictionary derived from Unihan and CJKlib.' if mnemonic else
                       'English Wiktionary contributors; extracted by Kaikki / Wiktextract (Tatu Ylonen). Individual page and history links accompany every entry.',
        'source_urls': [manifest['makemeahanzi']['resolvedUrl']] if mnemonic else [
            manifest['wiktionary']['archive']['url'], 'https://kaikki.org/dictionary/Chinese/',
            'https://en.wiktionary.org/wiki/Wiktionary:Copyrights'],
        'changes': 'Exact source field selection and JSON packaging; no rewritten explanations. Source-specific fields and original records remain available offline.',
        'disclaimer': 'Pedagogical hints, including visual mnemonics; not verified historical etymology. Component roles are source annotations, not IDS or stroke bindings.' if mnemonic else
                      'Unreviewed source interpretations. Template evidence establishes subject scope, not historical correctness. Full source text may also discuss word/dialect origins; preserve textScope and context. Historical reconstructions are not lexical Mandarin readings.',
        'license_notices': notices,
    }


def shard_for(glyph):
    return f'glyphs/{ord(glyph) >> 8:04x}.json'


def build(snapshot, manifest, entries, held):
    result, summaries = {}, {}
    base = read_json(ROOT / 'public/data/etymology/index.json')
    inputs = {**snapshot['inputs'], 'importer/data/glyph-notes/manifest.json': sha((SOURCE / 'manifest.json').read_bytes())}
    for source_id, notes in entries.items():
        output = OUTPUTS[source_id]
        meta = metadata(source_id, manifest)
        records = [association(target, notes) for target in snapshot['records']]
        forms = [association({**target, 'kind': 'RadicalVariant'}, notes) for target in snapshot['forms']]
        associations, radical_forms = defaultdict(list), defaultdict(list)
        for target in records:
            associations[target['glyph']].append(target)
        for target in forms:
            radical_forms[target['glyph']].append(target)
        grouped = defaultdict(dict)
        for glyph in sorted(set(notes) | set(associations) | set(radical_forms)):
            grouped[shard_for(glyph)][glyph] = {'glyph': glyph, 'entries': notes.get(glyph, []),
                'associations': associations[glyph], 'radicalForms': radical_forms[glyph]}
        shards = {}
        for file, characters in sorted(grouped.items()):
            raw = encode({'$schema': schema_ref(output / file, 'shard'), 'format': 'mandarin-glyph-notes-shard',
                          'schemaVersion': 1, 'sourceId': source_id, 'dataset_metadata': meta, 'characters': characters})
            result[output / file] = raw
            shards[file] = {'sha256': sha(raw), 'bytes': len(raw)}
        # Index targets retain the full exact identity so callers can fail closed
        # before fetching, including duplicate radical forms in different families.
        index = {'$schema': schema_ref(output / 'index.json', 'index'), 'format': 'mandarin-glyph-notes-index',
                 'schemaVersion': 1, 'sourceId': source_id, 'dataset_metadata': meta, 'inputs': inputs,
                 'shards': shards, 'records': {target['id']: {**target, 'file': shard_for(target['glyph'])} for target in records},
                 'radicalForms': {f'{target["familyId"]}/{target["formKey"]}': {**target, 'file': shard_for(target['glyph'])} for target in forms},
                 'sourceHeadwords': {glyph: shard_for(glyph) for glyph in sorted(notes)}}
        result[output / 'index.json'] = encode(index)
        character_targets = [target for target in records if target['kind'] == 'Characters']
        summaries[source_id] = {
            'entries': sum(map(len, notes.values())), 'headwords': len(notes),
            'characterExactMatches': sum(target['status'] == 'exact-headword' for target in character_targets),
            'characterMatchesWithoutExactHowellShuowen': sum(target['status'] == 'exact-headword' and
                base['records'].get(target['id'], {}).get('status') == 'no-exact-headword' for target in character_targets),
            'associationStatuses': dict(Counter(target['status'] for target in records)),
            'radicalFormStatuses': dict(Counter(target['status'] for target in forms)),
            'textScopes': dict(Counter(entry['textScope'] for group in notes.values() for entry in group if 'textScope' in entry)),
            'shards': len(shards), 'runtimeBytes': sum(len(raw) for path, raw in result.items() if output in path.parents),
        }
    audit = {'format': 'mandarin-glyph-notes-import-audit', 'schemaVersion': 1,
             'sourceManifestSha256': inputs['importer/data/glyph-notes/manifest.json'],
             'baseEtymologyIndexSha256': sha((ROOT / 'public/data/etymology/index.json').read_bytes()),
             'summary': summaries, 'wiktionaryHeldCounts': dict(Counter(row['reason'] for row in held)),
             'wiktionaryHeld': held,
             'policy': 'Make Me a Hanzi → Facts; Wiktionary glyph origins → Etymology. Separate sources, exact headwords only, unreviewed. No UI integration in this import.'}
    result[REPORT] = encode(audit)
    return result, audit


def schema_ref(path, definition):
    import os
    return Path(os.path.relpath(ROOT / 'public/data/glyph-notes.schema.json', path.parent)).as_posix() + '#/$defs/' + definition


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    for flag in ('prepare', 'write', 'check'):
        mode.add_argument('--' + flag, action='store_true')
    args = parser.parse_args()
    if args.prepare:
        prepare()
        return
    manifest, mmh_lines, wiki_lines = load_sources()
    entries, held = source_entries(manifest, mmh_lines, wiki_lines)
    with tempfile.TemporaryDirectory(prefix='glyph-notes-') as directory:
        path = Path(directory) / 'context.json'
        subprocess.run(['node', str(ROOT / 'scripts/export-etymology-context.mjs'), str(path)], cwd=ROOT, check=True)
        snapshot = read_json(path)
    outputs, audit = build(snapshot, manifest, entries, held)
    for output in OUTPUTS.values():
        stale = set((output / 'glyphs').glob('*.json')) - set(outputs)
        if stale:
            raise ValueError(f'Unexpected stale shards require review: {sorted(map(str, stale))}')
    for path, raw in outputs.items():
        if args.check:
            if not path.exists() or path.read_bytes() != raw:
                raise ValueError(f'Missing or stale output: {relative(path)}; run --write')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
    print(json.dumps({'mode': 'checked' if args.check else 'written', 'files': len(outputs),
                      'summary': audit['summary'], 'wiktionaryHeldCounts': audit['wiktionaryHeldCounts']}))


if __name__ == '__main__':
    main()
