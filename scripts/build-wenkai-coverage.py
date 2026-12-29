"""Build disjoint original-WenKai web subsets behind the existing Kai coverage.

Usage: python3 scripts/build-wenkai-coverage.py --source-font <v1.530.ttf>
       --output-dir /tmp/wenkai-build [--check]
The preserved Google range snapshot is a coverage boundary, not glyph geometry.
Existing exact-form overrides keep priority. No source outlines are edited and
no font supplies Hanzi Writer strokes. Raw source/font hashes stay byte-exact.
"""
import argparse
import hashlib
import io
import json
import re
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = ROOT / 'public/fonts/wenkai-coverage'
START = '/* Original WenKai coverage: begin */'
END = '/* Original WenKai coverage: end */'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def ranges(points):
    spans = []
    for point in sorted(points):
        if spans and point == spans[-1][1] + 1:
            spans[-1][1] = point
        else:
            spans.append([point, point])
    return ', '.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in spans)


def expand(text):
    result = set()
    for part in text.split(','):
        a, _, b = part.strip()[2:].partition('-')
        result.update(range(int(a, 16), int(b or a, 16) + 1))
    return result


def existing_coverage(css):
    # Ignore our own generated block when computing what still needs a glyph.
    css = re.sub(re.escape(START) + r'.*?' + re.escape(END), '', css, flags=re.S)
    result = expand(json.loads((FONT_DIR / 'google-coverage.json').read_text())['unicodeRange'])
    for block in re.findall(r'@font-face\s*\{([^}]+)\}', css):
        if not any(f"font-family: '{family}'" in block for family in
                   ['Tutor Vocabulary Kai', 'Tutor Kai Variants', 'Tutor Kai Extras', 'LXGW WenKai TC']):
            continue
        match = re.search(r'unicode-range:\s*([^;]+)', block)
        if match:
            result.update(expand(match[1]))
    return result


def used_points():
    result = set()
    for folder in ['src/data', 'public/data']:
        for path in (ROOT / folder).rglob('*.json'):
            result.update(ord(c) for c in path.read_text(encoding='utf8')
                          if 0x2E80 <= ord(c) <= 0x2FDF or 0x31C0 <= ord(c) <= 0x31EF
                          or 0x3400 <= ord(c) <= 0x9FFF or 0xF900 <= ord(c) <= 0xFAFF
                          or 0x20000 <= ord(c) <= 0x3FFFF)
    return result


def build(source, output, check):
    original = json.loads((ROOT / 'importer/data/pinyin-character-coverage/font-sources.json').read_text())['kai-original']
    raw = source.read_bytes()
    assert sha(raw) == original['sourceSha256'], 'Pinned WenKai v1.530 source changed'
    css = (ROOT / 'src/styles.css').read_text(encoding='utf8')
    cmap = TTFont(io.BytesIO(raw)).getBestCmap()
    points = sorted((used_points() - existing_coverage(css)) & set(cmap))
    output.mkdir(parents=True, exist_ok=True)
    chunks = []
    for offset in range(0, len(points), 100):
        selected = points[offset:offset + 100]
        font = TTFont(io.BytesIO(raw), recalcTimestamp=False)
        options = subset.Options()
        options.flavor = 'woff2'
        options.layout_features = ['*']
        options.name_IDs = ['*']
        worker = subset.Subsetter(options)
        worker.populate(unicodes=selected)
        worker.subset(font)
        # Use an app-owned internal family; retain copyright/licence records.
        for name in font['name'].names:
            if name.nameID in (1, 3, 4, 6, 16):
                # PostScript names must be ASCII and contain no spaces.
                value = 'TutorKaiCoverage' if name.nameID == 6 else 'Tutor Kai Coverage'
                name.string = value.encode(name.getEncoding())
        font.flavor = 'woff2'
        buffer = io.BytesIO()
        font.save(buffer)
        compiled = buffer.getvalue()
        filename = f'kai-{offset // 100:02d}.woff2'
        (output / filename).write_bytes(compiled)
        chunks.append({'file': filename, 'codepoints': selected, 'sha256': sha(compiled), 'bytes': len(compiled)})
    manifest = {'sourceUrl': original['sourceUrl'], 'sourceSha256': original['sourceSha256'],
                'licensePath': '../pinyin-character-coverage/OFL.txt', 'licenseSha256': original['licenseSha256'],
                'sourceUnicodeRange': ranges(cmap), 'chunks': chunks}
    if check:
        saved = json.loads((FONT_DIR / 'manifest.json').read_text())
        assert manifest == saved, 'Stale subset manifest; rebuild instead of rebinding hashes'
        assert sha((FONT_DIR / manifest['licensePath']).read_bytes()) == manifest['licenseSha256']
        for chunk in chunks:
            pointer = json.loads((FONT_DIR / (chunk['file'] + '.asset.json')).read_text())
            rule = f"@font-face {{ font-family: 'Tutor Kai Extras'; src: url('{pointer['url']}') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; unicode-range: {ranges(chunk['codepoints'])}; }}"
            assert rule in css, f"Missing shared font face: {chunk['file']}"
    else:
        (output / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(f'{len(points)} disjoint glyphs, {len(chunks)} subsets, {sum(c["bytes"] for c in chunks):,} bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-font', type=Path, required=True)
    parser.add_argument('--output-dir', type=Path, required=True)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    build(args.source_font, args.output_dir, args.check)
