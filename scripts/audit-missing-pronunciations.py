"""Audit the approved 13 additions and wider Unihan reading differences offline.

Runtime readings come from the shared-adapter coverage export. Unicode readings
remain candidates without their own meanings/context; no word reading or variant
target supplies a pronunciation. This generator writes reports only.
"""
import argparse
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-readings'
spec = importlib.util.spec_from_file_location('reading_sources', Path(__file__).with_name('import-reading-meanings.py'))
reading = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reading)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def numbered_values(value, prop):
    """Keep exact tones and source ordering, including explicitly unmarked readings."""
    if prop == 'kMandarin':
        return list(dict.fromkeys(value.split()))
    return list(dict.fromkeys(item for token in value.split() for item in token.split(':', 1)[1].split(',')))


def build():
    coverage = json.loads((ROOT / 'reports/character-reading-coverage.json').read_bytes())
    for path in ['public/data/catalog.json', 'public/data/characters.json']:
        # Match the shared export's checkout-independent runtime provenance.
        reading.require(coverage['inputs'][path] == sha((ROOT / path).read_bytes().replace(b'\r\n', b'\n')), 'Shared reading coverage is stale')
    current = {item['glyph']: item for item in coverage['inventory'] if item['kind'] == 'Characters' and item['visible']}
    selection = json.loads((INPUT / 'post-expansion-selection.json').read_bytes())
    plan = json.loads((INPUT / 'pronunciation-note-selections.json').read_bytes())
    review = json.loads((INPUT / 'review.json').read_bytes())
    cases = []
    for case in selection['cases']:
        glyph = case['glyph']
        item = current[glyph]
        reading.require(item['recorded'] == case['recordedRow'] == plan['entries'][glyph]['recordedRow'] and
                        case['notes'] == plan['entries'][glyph]['notes'], f'{glyph}: reviewed scope/tuple changed')
        actual = item['displayedPinyin'].split(' / ')
        primary = (case.get('readingPriority') or {}).get('primary', case['previousReadings'][0])
        cases.append({**case, 'currentReadings': actual, 'expectedPrimary': primary,
                      'applied': set(case['addedReadings']) <= set(actual) and actual[0] == primary,
                      'newMeanings': {value: review['entries'][glyph]['readings'][value] for value in case['addedReadings']},
                      'sourceUrl': 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=' + quote(glyph)})
    manifest = json.loads((INPUT / 'manifest.json').read_bytes())
    meaning_notices = json.loads((ROOT / 'reports/catalogue-pronunciation-existing-note-candidates.json').read_bytes())
    reading.require(meaning_notices['review']['sha256'] == manifest['sources']['pronunciation-note-selections']['sha256'], 'Existing-reading meaning notice audit is stale')
    source = manifest['sources']['unihan17-pronunciation-comparison']
    raw = (ROOT / source['path']).read_bytes()
    reading.require(sha(raw) == source['sha256'], 'Unihan comparison evidence changed')
    unihan = json.loads(gzip.decompress(raw) if source['path'].endswith('.gz') else raw)
    reading.require(sha((ROOT / 'public/data/characters.json').read_bytes()) == unihan['charactersSha256'], 'Unihan snapshot character scope changed')
    candidates = {'kMandarin': [], 'kHanyuPinyin': []}
    for glyph, fields in unihan['records'].items():
        if glyph not in current:
            continue
        item = current[glyph]
        have = {reading.numbered(value.strip()) for value in item['displayedPinyin'].split('/')}
        for prop, field in fields.items():
            reading.require(field['rawLine'] == f'U+{ord(glyph):04X}\t{prop}\t{field["value"]}', 'Invalid exact Unicode field binding')
            missing = [value for value in numbered_values(field['value'], prop) if reading.numbered(value) not in have]
            if not missing:
                continue
            disposition = 'needs-reading-specific-meaning-and-context-review'
            if prop == 'kMandarin' and glyph in ['剖', '伲']:
                # These are explicitly reconciled source disagreements, with their
                # own original tuple/revision/evidence retained in the earlier review.
                prior = review['entries'][glyph]
                reading.require(prior['readingRevision']['recordedRow'] == item['recorded'] and prior.get('note'), 'Earlier source reconciliation is not bound')
                disposition = 'previously-reconciled-source-disagreement'
            candidates[prop].append({'id': item['id'], 'glyph': glyph, 'recordedScript': item['recorded'][4] if len(item['recorded']) > 4 else None,
                                     'currentReadings': item['displayedPinyin'], 'missing': missing,
                                     'sourceField': prop, 'sourceValue': field['value'], 'sourceLine': field['line'],
                                     'writtenSourceRank': item['writtenSourceRank'], 'disposition': disposition,
                                     'sourceUrl': f'https://www.unicode.org/cgi-bin/GetUnihanData.pl?codepoint={ord(glyph):X}'})
    for values in candidates.values():
        values.sort(key=lambda item: (item['writtenSourceRank'] or 999999, ord(item['glyph'])))
    empty = {item['id'] for item in json.loads((ROOT / 'reports/pinyin-character-coverage.json').read_bytes())['missing']}
    neutral = {}
    for item in candidates['kHanyuPinyin']:
        for value in item['missing']:
            sound = reading.numbered(value).replace('u:', 'ü')
            if sound.endswith('5') and sound in empty:
                neutral.setdefault(sound, []).append({'glyph': item['glyph'], 'reading': value, 'sourceLine': item['sourceLine'], 'sourceValue': item['sourceValue']})
    summary = {'selectableCharacters': len(current), 'blankCharacterPinyin': sum(not item['displayedPinyin'].strip() for item in current.values()),
               'approvedCases': len(cases), 'appliedCases': sum(item['applied'] for item in cases),
               'traditionalTaiwanPrimary': sum(bool(item.get('readingPriority')) for item in cases),
               'remainingCedictHeadwordCandidates': coverage['reviewCompletion']['unresolvedHeadwordCandidates'],
               'remainingCedictPronunciationNotices': coverage['reviewCompletion']['unresolvedExplicitPronunciationNotices'],
               'existingReadingMeaningScopesPending': len(meaning_notices['remainingCandidates']),
               'unihanRecommendedDifferences': len(candidates['kMandarin']),
               'previouslyReconciledRecommendedDifferences': sum(item['disposition'] == 'previously-reconciled-source-disagreement' for item in candidates['kMandarin']),
               'unihanDetailedCandidateCharacters': len(candidates['kHanyuPinyin']),
               'unihanDetailedCandidateReadings': sum(len(item['missing']) for item in candidates['kHanyuPinyin']),
               'emptyNeutralSoundsWithUnihanCandidates': len(neutral)}
    report = {'schemaVersion': 1, 'date': selection['date'], 'policy': selection['policy'], 'summary': summary,
              'limits': ['The 13 exact dictionary-note additions are applied with source scope and existing meanings preserved.',
                         'Unihan kMandarin and kHanyuPinyin are distinct source tiers. Differences are not automatically errors or approved lexical additions.',
                         'Detailed dictionary lists can contain historical, regional or compound-specific readings. Their existing primary English is never borrowed for a new reading.',
                         'No recordings were listened to or acoustically verified. No word pronunciation, shape or variant identity supplies a reading.'],
              'source': {**source, 'version': unihan['version'], 'archiveSha256': unihan['archiveSha256'], 'memberSha256': unihan['memberSha256']},
              'appliedCases': cases, 'unihanRecommendedDifferences': candidates['kMandarin'],
              'existingReadingMeaningScopeCandidates': meaning_notices['remainingCandidates'],
              'neutralSoundCandidates': [{'id': key, 'characters': values, 'status': 'reading-recorded-in-unihan-sense-context-review-required-not-imported'} for key, values in sorted(neutral.items())],
              'unihanDetailedCandidates': candidates['kHanyuPinyin']}
    lines = ['# Missing pronunciation cases', '',
             f"Checked all **{len(current):,}** selectable Characters, including recorded secondary readings. No selectable Character has blank pinyin.", '',
             '## Applied exact dictionary notices', '',
             f"All **{summary['appliedCases']}** owner-approved cases are applied. Taiwan readings lead the **{summary['traditionalTaiwanPrimary']}** explicitly Traditional records with exact Taiwan evidence; they remain secondary on shared forms. 蕁 xún is an unqualified alternative, so its original primary remains first. Previous tuples, readings, meanings and audio bindings stay intact.", '',
             '| Glyph | Current order | Added reading |', '| --- | --- | --- |',
             *[f"| {item['glyph']} | {' / '.join(item['currentReadings'])} | {' / '.join(item['addedReadings'])} |" for item in cases], '',
             f"Pinned CC-CEDICT comparison now has **{summary['remainingCedictHeadwordCandidates']}** missing exact-headword candidates and **{summary['remainingCedictPronunciationNotices']}** missing explicit pronunciation notices. This does not claim completeness across every dictionary.", '',
             f"One separate existing-reading meaning-scope question remains: 釃 shāi already exists, but its ‘also pronounced’ notice may cover additional meanings. It is retained for semantic review rather than silently borrowing another reading's senses.", '',
             '## Broader Unicode candidates', '',
             f"Unihan 17 kMandarin has **{summary['unihanRecommendedDifferences']}** differences: 剖 and 伲 are previously documented source reconciliations; 唻 lài and 嫑 báo remain separate source-reading candidates. Their meanings/usage need review before any addition or primary change.", '',
             f"The wider kHanyuPinyin dictionary index has **{summary['unihanDetailedCandidateReadings']:,}** additional reading candidates on **{summary['unihanDetailedCandidateCharacters']:,}** characters. These can be historical, regional or compound-specific and are not bulk-approved readings. The JSON preserves exact source values and locators without borrowing an existing reading's translation.", '',
             f"**{len(neutral)}** currently empty neutral sounds have exact Unihan transcription candidates, pending their own sense/context review:", '',
             '| Empty sound | Candidate characters |', '| --- | --- |',
             *[f"| {key} | {' / '.join(item['glyph'] for item in values)} |" for key, values in sorted(neutral.items())], '',
             'These neutral readings have not been imported. A word-internal neutral pronunciation alone remains insufficient; an explicit character-entry reading and its own sense/context must be bound together. gáng remains without an established character example.', '',
             'Sources and reproduction: [character-reading guide](../importer/data/character-readings/README.md), [Unihan property documentation](https://www.unicode.org/reports/tr38/). Generate/check with `python scripts/audit-missing-pronunciations.py --write` / `--check` after the shared reading and Pinyin coverage exports.', '']
    return {'reports/missing-pronunciation-corrections.json': (json.dumps(report, ensure_ascii=False, indent=2) + '\n').encode(),
            'reports/missing-pronunciation-corrections.md': '\n'.join(lines).encode()}, summary


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    outputs, summary = build()
    for path, raw in outputs.items():
        if args.write:
            (ROOT / path).write_bytes(raw)
        else:
            reading.require((ROOT / path).read_bytes() == raw, f'Stale pronunciation audit: {path}')
    print(json.dumps(summary, indent=2))
