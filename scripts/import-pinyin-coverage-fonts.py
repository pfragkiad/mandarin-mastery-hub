"""Install/check exact rare-character web-font ranges in the existing three styles.

Google Fonts' standard ranges omit these points. Preserved text-subset responses
supply Noto; a deterministic web-only subset of the pinned original WenKai font
supplies Kai (the TC design does not contain every exact point). Never substitute
another code point or edit outlines. Font requests remain browser-demand driven.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/pinyin-character-coverage'
START = '/* Pinyin character coverage fonts: begin */'
END = '/* Pinyin character coverage fonts: end */'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def build(source_font=None):
    manifest = json.loads((INPUT / 'font-sources.json').read_bytes())
    selection = json.loads((INPUT / 'selection.json').read_bytes())
    chosen = {ord(item['glyph']) for item in selection['glyphs']}
    outputs = {}
    if source_font:
        from fontTools.ttLib import TTFont
        from fontTools import subset
        raw = Path(source_font).read_bytes()
        assert sha(raw) == manifest['kai-original']['sourceSha256'], 'Original WenKai source changed'
        font = TTFont(io.BytesIO(raw), recalcTimestamp=False)
        assert chosen <= set(font.getBestCmap()), 'Exact glyph absent from source font'
        options = subset.Options()
        options.flavor = 'woff2'
        options.name_IDs = ['*']
        worker = subset.Subsetter(options)
        worker.populate(unicodes=chosen)
        worker.subset(font)
        font.flavor = 'woff2'
        buffer = io.BytesIO()
        font.save(buffer)
        outputs[ROOT / 'public/fonts/pinyin-character-coverage/kai.woff2'] = buffer.getvalue()
    rules = [START]
    for key, family in [('kai-original', 'Tutor Kai Extras'), ('serif', 'Tutor Serif Extras'), ('sans', 'Tutor Sans Extras')]:
        item = manifest[key]
        if item.get('cssPath'):
            assert sha((INPUT / item['cssPath']).read_bytes()) == item['cssSha256'], 'Recorded font CSS changed'
        points = set(item['runtimeCodepoints'])
        assert points <= chosen, 'Font range exceeds the selected exact characters'
        assert points <= {point for font in item['fonts'] for point in font['codepoints']}, 'No recorded exact glyph for font range'
        for font in item['fonts']:
            selected = sorted(points & set(font['codepoints']))
            if font.get('path'):
                path = ROOT / font['path']
                raw = outputs[path] if path in outputs else path.read_bytes()
                assert sha(raw) == font['sha256'], 'Compiled Kai subset changed'
            ranges = ', '.join(f'U+{point:X}' for point in selected)
            rules.append(f"@font-face {{ font-family: '{family}'; src: url('{font['url']}') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; unicode-range: {ranges}; }}")
    assert sha((ROOT / 'public/fonts/pinyin-character-coverage/OFL.txt').read_bytes()) == manifest['kai-original']['licenseSha256'], 'Font license changed'
    rules.append(END)
    block = '\n'.join(rules)
    path = ROOT / 'src/styles.css'
    raw = path.read_bytes()
    newline = '\r\n' if b'\r\n' in raw else '\n'
    current = raw.decode('utf8').replace('\r\n', '\n')
    if START in current:
        before, tail = current.split(START, 1)
        _, after = tail.split(END, 1)
        updated = before + block + after
    else:
        updated = current.rstrip('\n') + '\n\n' + block + '\n'
    outputs[path] = updated.replace('\n', newline).encode('utf8')
    return outputs


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    parser.add_argument('--source-font', help='Optional pinned original v1.530 TTF to rebuild the Kai subset (fonttools + brotli required)')
    args = parser.parse_args()
    for path, raw in build(args.source_font).items():
        if args.write:
            path.write_bytes(raw)
        else:
            assert path.read_bytes() == raw, f'Stale font output: {path}'
    print('Verified exact rare-glyph font ranges and the 20-glyph Kai subset.')
