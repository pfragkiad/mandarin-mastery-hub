"""Compile reviewed script-pair gloss normalizations without rewriting imported rows.

Run --write after an editorial review; --check verifies the committed sidecar/report.
Changed source tuples or contextual associations require a new explicit review.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-meanings'
SECTIONS = ('Characters', 'Components', 'Radicals')


def display_gloss(text):
    # Match the existing UI's removal of separate radical-index notes for comparison.
    parts = [part for part in re.split(r';\s*', text) if not re.fullmatch(r'(?:(?:(?:simplified\s+form\s+of\s+(?:the\s+)?)?Kang[xz]i\s+)?rad(?:ical)?\.?\s*(?:no\.?|number)?\s*#?\s*\d+)', part.strip(), re.I)]
    return '; '.join(parts) if parts else text


def audit_associations(rows, variants, metadata, accepted, deferred):
    """Exhaustive current-pair review inventory. Token overlap prioritizes review only."""
    characters = {row[0]: row for row in rows['Characters']}
    approved = {(pair['simplified'], pair['traditional']) for pair in accepted}
    held = {(pair['simplified'], pair['traditional']): pair['reason'] for pair in deferred}
    shared = 0
    differences = []
    for simplified, forms in variants['groups'].items():
        for traditional in forms:
            left, right = characters.get(simplified), characters.get(traditional)
            if not left or not right:
                continue
            readings = [r for r in left[1].split(' / ') if r in right[1].split(' / ')]
            if not readings:
                continue
            shared += 1
            meanings = [display_gloss(row[2]) for row in [left, right]]
            if meanings[0] == meanings[1]:
                continue
            tokens = [set(re.findall(r'[a-z]+', text.lower())) - {'a', 'an', 'the', 'to'} for text in meanings]
            union = tokens[0] | tokens[1]
            overlap = len(tokens[0] & tokens[1]) / len(union) if union else 0
            contextual = any(note.get('classification') == 'context_dependent_not_error' for note in variants.get('associationNotes', {}).get(simplified, {}).values())
            strip_hexagram = lambda text: re.sub(r'; (?:hexagram [\u4dc0-\u4dff]|trigram [\u2630-\u2637])', '', text)
            hexagram_only = meanings[0] != meanings[1] and strip_hexagram(meanings[0]) == strip_hexagram(meanings[1])
            key = (simplified, traditional)
            extra = [sorted(tokens[0] - tokens[1]), sorted(tokens[1] - tokens[0])]
            per_reading = any(glyph in metadata.get('readingMeanings', {}) for glyph in key)
            disposition = 'per-reading-augmentation' if key in approved and per_reading else 'normalized' if key in approved else 'deferred-supplied' if key in held else 'context-dependent' if contextual else 'per-reading-review-required' if per_reading else 'surname-reading-review-required' if 'surname' in extra[0] + extra[1] else 'unreviewed-distinct-or-added-senses'
            differences.append({'simplified': simplified, 'traditional': traditional, 'sharedReadings': readings, 'meanings': meanings, 'tokenOverlap': round(overlap, 4), 'extraWords': extra, 'hexagramAnnotationOnly': hexagram_only, 'disposition': disposition, **({'reason': held[key]} if key in held else {})})
    return {
        'method': 'All current recorded associations with an exact shared reading and differing display glosses. English token Jaccard overlap ignores a/an/the/to and is only a review aid; never a runtime equivalence rule. The supplied 108-pair count cannot be reconstructed exactly without its pair list and scoring method.',
        'recordedAssociations': sum(map(len, variants['groups'].values())),
        'sharedReadingPairs': shared,
        'differingDisplayGlossPairs': len(differences),
        'hexagramAnnotationOnlyPairs': sum(pair['hexagramAnnotationOnly'] for pair in differences),
        'pairs': differences,
    }


def compile_review(root=ROOT, input_dir=INPUT):
    review = json.loads((input_dir / 'review.json').read_text(encoding='utf8'))
    supplied = (input_dir / 'supplied-audit.txt').read_bytes()
    assert hashlib.sha256(supplied).hexdigest() == review['suppliedAuditSha256'], 'Supplied audit bytes changed'
    assert review['schemaVersion'] == 1
    rows = {kind: json.loads((root / f'public/data/{kind.lower()}.json').read_text(encoding='utf8'))[kind.lower()] for kind in SECTIONS}
    variants = json.loads((root / 'public/data/character-variants-v1.4.0.json').read_text(encoding='utf8'))
    metadata = json.loads((root / 'public/data/catalog.json').read_text(encoding='utf8'))
    seen = set()
    accepted = []
    reading_review = None
    per_reading_pairs = []
    for pair in review['pairs']:
        simplified, traditional = pair['simplified'], pair['traditional']
        assert simplified != traditional and len(simplified) == len(traditional) == 1
        assert not {simplified, traditional} & seen, f'Duplicate reviewed form: {simplified}/{traditional}'
        seen.update((simplified, traditional))
        assert pair['meaning'].strip() and pair['reason'].strip()
        assert traditional in variants['groups'].get(simplified, []), f'Changed association: {simplified}/{traditional}'
        assert not any(note.get('classification') == 'context_dependent_not_error' for note in variants.get('associationNotes', {}).get(simplified, {}).values()), f'Contextual pair: {simplified}/{traditional}'
        recorded = pair['recordedRows']
        assert [row[0] for row in recorded['Characters']] == [simplified, traditional]
        assert len({row[1] for row in recorded['Characters']}) == 1 and recorded['Characters'][0][1]
        for kind in SECTIONS:
            expected = recorded.get(kind, [])
            actual = [row for row in rows[kind] if row[0] in (simplified, traditional)]
            assert sorted(actual) == sorted(expected), f'Changed {kind} tuple: {simplified}/{traditional}; review before regenerating'
            assert all(row[1] == recorded['Characters'][0][1] for row in expected)
        # Preserve the reviewed pair itself. An explicit, exact-tuple pronunciation
        # expansion may supersede its combined display with sourced per-reading
        # senses; the browser already gives those separate meanings precedence.
        augmented = [glyph for glyph in (simplified, traditional) if glyph in metadata.get('readingMeanings', {})]
        if augmented:
            if reading_review is None:
                directory = root / 'importer/data/character-readings'
                review_raw = (directory / 'review.json').read_bytes()
                manifest = json.loads((directory / 'manifest.json').read_bytes())
                assert hashlib.sha256(review_raw).hexdigest() == manifest['reviewSha256'], 'Separate per-reading review checksum changed'
                reading_review = json.loads(review_raw)
            for glyph in augmented:
                item = reading_review['entries'].get(glyph, {})
                assert item.get('additionalInformation', {}).get('supersedesMeaningNormalization') == pair, 'Per-reading meanings need a separate exact-pair review'
                assert item.get('recorded') in recorded['Characters'], 'Separate per-reading source tuple differs'
                actual = metadata['readingMeanings'][glyph]
                assert actual['combined'] == item['recorded'][2] and actual['readings'] == item['readings'], 'Separate per-reading meanings differ'
                assert item['readingRevision'] in metadata.get('readingRevisions', []), 'Separate per-reading revision differs'
            per_reading_pairs.append({'simplified': simplified, 'traditional': traditional, 'augmentedGlyphs': augmented})
        accepted.append(pair)
    deferred = review['deferred']
    assert sum(pair['category'] == 'supplied-cosmetic-or-order' for pair in accepted) + len(deferred) == 52, 'Every supplied candidate needs a disposition'
    report = {
        'schemaVersion': 1,
        'reviewSha256': hashlib.sha256((input_dir / 'review.json').read_bytes()).hexdigest(),
        'suppliedAuditSha256': review['suppliedAuditSha256'],
        'suppliedCandidates': 52,
        'normalizedPairs': len(accepted),
        'perReadingAugmentedPairs': per_reading_pairs,
        'deferred': deferred,
        'pairs': [{'simplified': pair['simplified'], 'traditional': pair['traditional'], 'meaning': pair['meaning'], 'reason': pair['reason'], 'category': pair['category']} for pair in accepted],
        'associationAudit': audit_associations(rows, variants, metadata, accepted, deferred),
    }
    return accepted, report


def outputs(root=ROOT, input_dir=INPUT):
    pairs, report = compile_review(root, input_dir)
    return {
        root / 'public/data/character-meaning-normalizations.json': json.dumps({'schemaVersion': 1, 'reviewSha256': report['reviewSha256'], 'pairs': pairs}, ensure_ascii=False, separators=(',', ':')) + '\n',
        root / 'reports/character-meaning-normalizations.json': json.dumps(report, ensure_ascii=False, indent=2) + '\n',
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, content in outputs().items():
        if args.write:
            path.write_text(content, encoding='utf8')
        else:
            assert path.read_text(encoding='utf8') == content, f'Stale output: {path.relative_to(ROOT)}'
    print('Verified reviewed gloss sidecar and audit; source rows unchanged.')
