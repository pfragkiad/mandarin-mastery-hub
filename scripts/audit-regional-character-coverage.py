"""Inventory every ordered TW/HK character-table difference, independently of app groups.

This is a read-only source-coverage audit, not a converter or an orthography review.
Run with --write to refresh the offline reports, or --check to verify them.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-variants/opencc-1.4.2'
OUT = ROOT / 'reports/taiwan-hong-kong-character-coverage'
TABLES = ['TWVariants.txt', 'HKVariants.txt']
# These fields are displayed by AssociationNoteRow, including its evidence popup.
# Other metadata (notably additionalRegionalCaveat) is not rendered there.
SHOWN_FIELDS = ['explanation', 'example', 'usageCaveat', 'unchangedSense', 'evidenceScope']


def input_checksum(raw, mode):
    """Keep upstream bytes exact; ignore Git checkout newlines only for repo text."""
    if mode == 'repository-text-lf':
        raw = raw.replace(b'\r\n', b'\n')
    elif mode != 'source-bytes':
        raise ValueError(f'Unknown checksum mode: {mode}')
    return hashlib.sha256(raw).hexdigest()


def load_table(name):
    result = {}
    for number, line in enumerate((INPUT / name).read_text(encoding='utf-8').splitlines(), 1):
        if not line or line.startswith('#'):
            continue
        key, value = line.split('\t', 1)
        targets = value.split(' ')
        if key in result or len(key) != 1 or any(len(target) != 1 for target in targets):
            raise ValueError(f'Unsupported or duplicate character row: {name}:{number}')
        result[key] = {'targets': targets, 'line': number}
    return result


def build_report():
    tw, hk = (load_table(name) for name in TABLES)
    variants_path = ROOT / 'public/data/character-variants-v1.4.0.json'
    variants = json.loads(variants_path.read_text(encoding='utf-8'))
    inventory = {}
    for kind in ['characters', 'components', 'radicals']:
        inventory[kind] = {
            row[0] for row in json.loads((ROOT / f'public/data/{kind}.json').read_text(encoding='utf-8'))[kind]
        }
    pairs = [(s, t) for s, forms in variants['groups'].items() for t in forms]
    entries = []
    for base in sorted(tw.keys() | hk.keys()):
        taiwan = tw.get(base, {'targets': [base]})['targets']
        hong_kong = hk.get(base, {'targets': [base]})['targets']
        if taiwan == hong_kong:
            continue
        involved = {base, *taiwan, *hong_kong}
        associations = []
        for simplified, traditional in pairs:
            if not involved.intersection([simplified, traditional]):
                continue
            note = variants.get('associationNotes', {}).get(simplified, {}).get(traditional)
            shown = {key: note[key] for key in SHOWN_FIELDS if note and note.get(key)}
            associations.append({
                'simplified': simplified, 'traditional': traditional,
                'verifiedRow': variants.get('verified1to1', {}).get(simplified, {}).get(traditional),
                'classification': note.get('classification') if note else None,
                'shownNoteFields': shown,
                'metadataOnlyRegionalCaveat': note.get('lexicalEvidence', {}).get('additionalRegionalCaveat') if note else None,
            })
        entries.append({
            'sourceGlyph': base,
            'taiwan': {'targets': taiwan, 'recordedLine': tw.get(base, {}).get('line')},
            'hongKong': {'targets': hong_kong, 'recordedLine': hk.get(base, {}).get('line')},
            'difference': 'first_target' if taiwan[0] != hong_kong[0] else 'alternatives_only',
            'multipleCandidates': len(taiwan) > 1 or len(hong_kong) > 1,
            'catalogueForms': {kind: sorted(involved & glyphs) for kind, glyphs in inventory.items()},
            'associatedPairs': associations,
            # Finding related notes is not proof that they accurately cover this difference.
            'hasAssociation': bool(associations),
        })
    counts = Counter(entry['difference'] for entry in entries)
    paths = [INPUT / name for name in TABLES] + [
        variants_path,
        *(ROOT / f'public/data/{kind}.json' for kind in inventory),
        ROOT / 'src/components/tutor/script-forms.tsx',
        ROOT / 'src/lib/character-variants.ts',
    ]
    checksum_modes = {
        path.relative_to(ROOT).as_posix(): 'source-bytes' if path.parent == INPUT else 'repository-text-lf'
        for path in paths
    }
    missing_characters = sorted({
        glyph for entry in entries
        for glyph in [entry['sourceGlyph'], *entry['taiwan']['targets'], *entry['hongKong']['targets']]
    } - inventory['characters'])
    return {
        'schemaVersion': 2,
        'scope': 'Every exact key in the union of pinned OpenCC 1.4.2 TWVariants and HKVariants, compared once with ordered targets retained.',
        'limitations': [
            'An absent row means the input stays unchanged at this dictionary stage only; it is not evidence of an official regional standard.',
            'First target means first recorded candidate, not an independently verified regional preference.',
            'This does not execute full OpenCC configurations, phrase dictionaries, vocabulary substitutions or reverse conversion.',
            'Catalogue matches are exact raw section rows, not selectable-library counts or script/reading/meaning equivalence.',
            'Associated pairs are discovery links through any shared exact glyph, not a finding that the current notes fully or accurately explain the regional difference.',
            'No character, relationship, pronunciation, meaning or geometry is imported or changed by this audit.',
        ],
        'summary': {
            'taiwanRows': len(tw), 'hongKongRows': len(hk), 'differingKeys': len(entries),
            'firstTargetDiffers': counts['first_target'], 'alternativesOnlyDiffer': counts['alternatives_only'],
            'multipleCandidateKeys': sum(entry['multipleCandidates'] for entry in entries),
            'touchingRawCharacters': sum(bool(entry['catalogueForms']['characters']) for entry in entries),
            'touchingAnyRawSection': sum(any(entry['catalogueForms'].values()) for entry in entries),
            'withAssociatedPair': sum(entry['hasAssociation'] for entry in entries),
            'withoutAssociatedPair': sum(not entry['hasAssociation'] for entry in entries),
            'touchingRawCharactersWithoutAssociatedPair': sum(bool(entry['catalogueForms']['characters']) and not entry['hasAssociation'] for entry in entries),
            'missingExactCharacterForms': len(missing_characters),
        },
        'sourceChecksumModes': checksum_modes,
        'sourceChecksums': {
            path.relative_to(ROOT).as_posix(): input_checksum(path.read_bytes(), checksum_modes[path.relative_to(ROOT).as_posix()])
            for path in paths
        },
        'missingExactCharacterForms': missing_characters,
        'entries': entries,
    }


def markdown(report):
    summary = report['summary']
    lines = [
        '# Taiwan / Hong Kong character coverage audit', '',
        'Checking all 2,006 existing script pairs does not cover regional forms outside those groups; this inventory lists every such difference.', '',
        'Generator: [`audit-regional-character-coverage.py`](../scripts/audit-regional-character-coverage.py). '
        'Exact source lines, ordered candidates, existing notes and checksums: [JSON report](taiwan-hong-kong-character-coverage.json).', '',
        f"The pinned tables contain **{summary['differingKeys']} differing keys**: **{summary['firstTargetDiffers']}** with a different first target and **{summary['alternativesOnlyDiffer']}** with the same first target but different alternatives. "
        f"**{summary['multipleCandidateKeys']}** have multiple candidates on at least one side; they must not automatically become one-to-one pairs.", '',
        f"**{summary['touchingRawCharacters']}** differences touch an exact row in `characters.json`. "
        f"**{summary['touchingRawCharactersWithoutAssociatedPair']}** of those have no associated pair in the current group dataset. "
        f"Across all {summary['differingKeys']} keys, {summary['withAssociatedPair']} have an associated group and {summary['withoutAssociatedPair']} do not. "
        'An associated group is only a way to locate existing notes; it does not establish that the difference is explained.', '',
        f"**{summary['missingExactCharacterForms']} exact forms** in this inventory are absent from Characters: "
        + '、'.join(report['missingExactCharacterForms']) + '. Their [lexical-source availability](regional-character-import-sources.md) is separate from regional relationship coverage.', '',
        '## Presentation status', '',
        'The app now shows these differences through a separate exact-form layer (`regionalForms` in `character-variants-v1.4.0.json`, written by `audit-character-variants.py` from the same pinned tables; `RegionalForms` in `script-forms.tsx`). It adds one plain sentence per difference and links forms that have their own Characters record; no card, reading, meaning, rank or geometry is merged.', '',
        '- **Unpaired regional forms** (峰/峯, 群/羣, 檐/簷, 污/汙, 泄/洩 …) link to each other under “Regional forms”.',
        '- **Notes without the regional explanation** (里/裏/裡, 啓/啟, 鉤/鈎, 卫/衛, 嫺/嫻, 溼/濕, 台/檯, 台/臺) keep their reviewed text unchanged and gain the regional sentence beside it.',
        '- **Context and alternatives** (臺/台, 蔘/參, 麪/麵; 只, 妝, 棱, 糉, 線, 纔, 覈, 麼) are worded from the side that keeps the form, or list every recorded candidate; none is presented as a one-to-one pair.',
        '- **Still open:** the forms absent from Characters appear in sentences only and cannot be opened until imported.', '',
        '## Scope and limits', '',
        *[f'- {item}' for item in report['limitations']], '',
        'Source-table SHA-256 values bind exact upstream bytes. Repository JSON/TypeScript fingerprints '
        'normalize CRLF to LF only, so Windows and Unix checkouts agree. No glyph, Unicode normalization, '
        'whitespace, source-row or target-order normalization is applied.', '',
        'Do not add these forms to `verified1to1` or merge their lexical data on the strength of this inventory. '
        'Preserve the existing reviewed notes and source bindings; regional annotations need a separate exact-form presentation layer or individually reviewed additions.', '',
        '## Complete character-table inventory', '',
        'Targets retain source order. A singleton input with no row is unchanged at that table stage. '
        '“Existing pairs” locates related app notes; “none” identifies absence from the group dataset, not absence from every app surface.', '',
        '| Input | Taiwan targets | Hong Kong targets | Difference | Exact character rows | Existing pairs |',
        '| --- | --- | --- | --- | --- | --- |',
    ]
    for entry in report['entries']:
        pairs = ', '.join(f"{pair['simplified']}/{pair['traditional']}" for pair in entry['associatedPairs']) or 'none'
        lines.append(f"| {entry['sourceGlyph']} | {', '.join(entry['taiwan']['targets'])} | {', '.join(entry['hongKong']['targets'])} | {'first target' if entry['difference'] == 'first_target' else 'alternatives only'} | {', '.join(entry['catalogueForms']['characters']) or 'none'} | {pairs} |")
    lines += ['', '## Verify', '', '```powershell',
              'python scripts/audit-regional-character-coverage.py --write',
              'python scripts/audit-regional-character-coverage.py --check', '```', '']
    return '\n'.join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    report = build_report()
    outputs = {
        OUT.with_suffix('.json'): json.dumps(report, ensure_ascii=False, indent=2) + '\n',
        OUT.with_suffix('.md'): markdown(report),
    }
    for path, content in outputs.items():
        if args.write:
            path.write_text(content, encoding='utf-8', newline='\n')
        elif not path.exists() or path.read_text(encoding='utf-8') != content:
            raise SystemExit(f'Stale report: {path.relative_to(ROOT)}; run --write')
    print(json.dumps(report['summary'], ensure_ascii=False))


if __name__ == '__main__':
    main()
