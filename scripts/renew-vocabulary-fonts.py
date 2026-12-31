"""Install/check the reviewed F1 range extensions and exact WenKai derivative.

Existing fonts, upstream CSS and notices remain byte-exact. The recorded cmap
intersection proves coverage; historical hashes and newly observed hashes remain
distinguished in coverage.json. Repository CSS compares UTF-8 CRLF-to-LF only.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
from vocabulary_font_css import FACE, candidate_order, group_vocabulary_faces, points, unicode_range, vocabulary_faces

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'public/fonts/vocabulary-renewal'
MANIFEST = DIRECTORY / 'coverage.json'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def install(css, manifest):
    additions = {(row['family'], row['url']): points(row['unicodeRange']) for row in manifest['additions']}
    pieces, end = [], 0
    for face in vocabulary_faces(css):
        pieces.append(css[end:face.match.start()])
        selected = additions.pop((face.family, face.url), set())
        pieces.append(re.sub(r'unicode-range:\s*[^;]+;', 'unicode-range: ' + unicode_range(face.points | selected) + ';', face.match[0]))
        end = face.match.end()
    pieces.append(css[end:])
    updated = ''.join(pieces)
    if additions:
        newline = '\r\n' if '\r\n' in css else '\n'
        rules = ['/* F1: verified same-style vocabulary ranges; original font bytes retained. */']
        for (family, url), selected in additions.items():
            rules.append(f"@font-face {{ font-family: '{family}'; src: url('{url}') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; unicode-range: {unicode_range(selected)}; }}")
        updated = newline.join(rules) + newline + updated
    return group_vocabulary_faces(updated)


def verify(css, manifest, cache=None):
    records = {row['url']: row for row in manifest['fonts']}
    for row in records.values():
        pointer = ROOT / row['pointer']
        if pointer.name.endswith('.asset.json'):
            binding = json.loads(pointer.read_bytes())
            assert binding['url'] == row['url'] and binding['size'] == row['bytes'], 'Font pointer changed'
        else:
            raw = pointer.read_bytes()
            assert len(raw) == row['bytes'] and sha(raw) == row['sha256'], 'Local font changed'
        if row.get('historicalHashBinding'):
            assert row['historicalHashBinding'] == row['sha256'], 'Historical font hash changed'
            recorded = json.loads((ROOT / row['historicalManifest']).read_bytes())
            def bound(value):
                if isinstance(value, dict):
                    return (value.get('file') == pointer.name.removesuffix('.asset.json') and value.get('sha256') == row['historicalHashBinding']) or any(bound(item) for item in value.values())
                return isinstance(value, list) and any(bound(item) for item in value)
            assert bound(recorded), 'Historical manifest binding changed'
        if cache:
            from fontTools.ttLib import TTFont
            binary = cache / (sha(row['url'].encode()) + '.woff2')
            raw = binary.read_bytes() if binary.exists() else pointer.read_bytes() if not pointer.name.endswith('.asset.json') else None
            assert raw is not None, 'Missing verified font cache: ' + row['url']
            assert len(raw) == row['bytes'] and sha(raw) == row['sha256'], 'Exact font bytes changed'
            assert set(TTFont(io.BytesIO(raw)).getBestCmap()) == points(row['cmapRange']), 'Recorded cmap changed'
    assert sha((ROOT / manifest['license']['path']).read_bytes()) == manifest['license']['sha256'], 'Original license changed'
    source = json.loads((ROOT / 'public/fonts/wenkai-coverage/manifest.json').read_bytes())
    assert source['sourceSha256'] == manifest['sourceFont']['sha256'], 'Pinned WenKai source changed'
    order = candidate_order(vocabulary_faces(css))
    for protected in manifest['protectedCandidates']:
        values = [[cp, order.get((protected['family'], cp), [])] for cp in sorted(points(protected['unicodeRange']))]
        assert sha(json.dumps(values, separators=(',', ':')).encode()) == protected['candidateOrderSha256'], 'Existing candidate priority changed'
    text = ''.join(path.read_text(encoding='utf-8') for path in (ROOT / 'src/data/vocabulary').glob('*.json'))
    han = {ord(c) for c in text if 0x3400 <= ord(c) <= 0x9fff or 0x20000 <= ord(c) <= 0x3ffff}
    for family in ['Tutor Vocabulary Kai', 'Tutor Vocabulary Serif']:
        covered = set()
        for face in vocabulary_faces(css):
            if face.family == family:
                assert face.url in records, 'Unreviewed font URL'
                covered |= face.points & points(records[face.url]['cmapRange'])
        expected = set(manifest['approvedKaiFallback']['codepoints']) if family.endswith('Kai') else set()
        assert han - covered == expected, family + ' effective coverage changed'
        print(f'{family}: {len(han - covered)} effective missing points ({len(expected)} explicitly approved fallback)')
    fallback = set()
    fallback_faces = []
    for face in FACE.finditer(css):
        if "font-family: 'Tutor Rare Han'" not in face[0]:
            continue
        url = re.search(r"url\(['\"]?([^'\")]+)", face[0])[1]
        selected = points(re.search(r'unicode-range:\s*([^;]+);', face[0])[1])
        fallback_faces.append((url, selected))
        if url in records:
            fallback |= selected & points(records[url]['cmapRange'])
    assert set(manifest['approvedKaiFallback']['codepoints']) <= fallback, 'Existing Rare Han fallback lost coverage'
    candidates = [[cp, list(dict.fromkeys(url for url, selected in reversed(fallback_faces) if cp in selected))] for cp in manifest['approvedKaiFallback']['codepoints']]
    assert sha(json.dumps(candidates, separators=(',', ':')).encode()) == manifest['fallbackCandidateOrderSha256'], 'Existing fallback priority changed'


def rebuild(source_font, manifest):
    from fontTools.ttLib import TTFont
    from fontTools import subset
    raw = source_font.read_bytes()
    assert sha(raw) == manifest['sourceFont']['sha256'], 'Pinned source bytes changed'
    row = next(font for font in manifest['fonts'] if font['url'] == '/fonts/vocabulary-renewal/kai.woff2')
    font = TTFont(io.BytesIO(raw), recalcTimestamp=False)
    options = subset.Options()
    options.flavor = 'woff2'
    options.name_IDs = ['*']
    worker = subset.Subsetter(options)
    worker.populate(unicodes=points(row['cmapRange']))
    worker.subset(font)
    for name in font['name'].names:
        if name.nameID in (1, 4, 6, 16):
            name.string = ('TutorVocabularyKaiRenewal' if name.nameID == 6 else 'Tutor Vocabulary Kai Renewal').encode(name.getEncoding())
    font.flavor = 'woff2'
    result = io.BytesIO()
    font.save(result)
    assert sha(result.getvalue()) == row['sha256'], 'Rebuilt font differs from the reviewed derivative'
    return result.getvalue()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--write', action='store_true')
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--source-font', type=Path)
    args = parser.parse_args()
    manifest = json.loads(MANIFEST.read_bytes())
    path = ROOT / 'src/fonts.css'
    current = path.read_bytes().decode('utf-8')
    expected = install(current, manifest)
    verify(expected, manifest, args.cache)
    if args.source_font:
        rebuilt = rebuild(args.source_font, manifest)
        if args.write:
            (DIRECTORY / 'kai.woff2').write_bytes(rebuilt)
    if args.check:
        assert current == expected, 'Run renew-vocabulary-fonts.py --write'
    else:
        path.write_bytes(expected.encode('utf-8'))
