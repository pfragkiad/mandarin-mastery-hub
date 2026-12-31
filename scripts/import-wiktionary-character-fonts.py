"""Build/check demand-loaded, exact-code-point fallback fonts for the new characters.

Original font bytes are checksum-pinned local inputs. Subsets retain licensing and
outlines, get distinct names, and never supply lexical identity or stroke geometry.
Ordinary replay checks committed subsets without fonttools or network access.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/wiktionary-character-expansion'
OUTPUT = ROOT / 'public/fonts/wiktionary-character-expansion'
START = '/* Wiktionary character fallback fonts: begin */'
END = '/* Wiktionary character fallback fonts: end */'
SOURCES = [
    {'path': 'raw/BabelStoneHan-16.0.3.zip', 'sha256': '6a928e436ee52d1857c32b5e4d5e71f4f0a9d13ccf660fc4f1ff08df930e12dc',
     'member': 'BabelStoneHan.ttf', 'name': 'BabelStone Han 16.0.3 / Andrew West and Arphic Technology',
     'url': 'https://www.babelstone.co.uk/Fonts/Download/BabelStoneHan-16.0.3.zip', 'license': 'arphic-license.txt'},
    {'path': 'raw/PlangothicP1-Regular.ttf', 'sha256': '322a96735fd2ee13bb58337e338d891eda3c3a8231f866222e684c9a4b1b5833',
     'name': 'Plangothic P1 V2.9.5795 / Plangothic Project contributors',
     'url': 'https://github.com/Losketch/Plangothic-Project/releases/download/V2.9.5795/PlangothicP1-Regular.ttf', 'license': 'plangothic-license.txt'},
    {'path': 'raw/PlangothicP2-Regular.ttf', 'sha256': '33d6a17c587fcce54bab5d0aeeeacd0c632e0d2fd4754c89af401d859207d44c',
     'name': 'Plangothic P2 V2.9.5795 / Plangothic Project contributors',
     'url': 'https://github.com/Losketch/Plangothic-Project/releases/download/V2.9.5795/PlangothicP2-Regular.ttf', 'license': 'plangothic-license.txt'},
]


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def originals():
    from fontTools.ttLib import TTFont
    result = []
    for source in SOURCES:
        raw = (INPUT / source['path']).read_bytes()
        assert sha(raw) == source['sha256'], 'Original font changed'
        if source.get('member'):
            with zipfile.ZipFile(io.BytesIO(raw)) as archive:
                raw = archive.read(source['member'])
        result.append((raw, set(TTFont(io.BytesIO(raw)).getBestCmap())))
    return result


def subset_font(raw, points, index, family='Tutor Rare Han'):
    from fontTools.ttLib import TTFont
    from fontTools import subset
    font = TTFont(io.BytesIO(raw), recalcTimestamp=False)
    options = subset.Options()
    options.name_IDs = ['*']
    worker = subset.Subsetter(options)
    worker.populate(unicodes=points)
    worker.subset(font)
    # A renamed derivative keeps the original copyright/license/designer fields.
    names = {1: 'Tutor Rare Han', 2: 'Regular', 3: f'TutorRareHan-{index}',
             4: f'Tutor Rare Han {index}', 6: f'TutorRareHan-{index}', 16: 'Tutor Rare Han',
             17: 'Regular', 18: f'Tutor Rare Han {index}', 21: 'Tutor Rare Han', 22: 'Regular'}
    if family != 'Tutor Rare Han':
        names = {key: value.replace('Tutor Rare Han', family).replace('TutorRareHan', family.replace(' ', ''))
                 for key, value in names.items()}
    for record in font['name'].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
    font.flavor = 'woff2'
    buffer = io.BytesIO()
    font.save(buffer)
    compiled = buffer.getvalue()
    assert set(TTFont(io.BytesIO(compiled)).getBestCmap()) == set(points), 'Compiled cmap differs from exact selection'
    return compiled


def prepare():
    assert not (INPUT / 'font-sources.json').exists(), 'Refusing to overwrite pinned font selection'
    selection = (INPUT / 'selection.json').read_bytes()
    remaining = {ord(g) for g in json.loads(selection)['glyphs']}
    manifest = {'schemaVersion': 1, 'selectionSha256': sha(selection), 'sources': SOURCES,
                'licenseChecksums': {name: sha((INPUT / name).read_bytes()) for name in {s['license'] for s in SOURCES}},
                'fontFamily': 'Tutor Rare Han', 'chunks': []}
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for source_index, (raw, cmap) in enumerate(originals()):
        points = sorted(remaining & cmap)
        remaining -= set(points)
        for offset in range(0, len(points), 100):
            chosen = points[offset:offset + 100]
            index = len(manifest['chunks']) + 1
            data = subset_font(raw, chosen, index)
            name = f'rare-{index:02}.woff2'
            (OUTPUT / name).write_bytes(data)
            manifest['chunks'].append({'file': name, 'source': source_index, 'codepoints': chosen, 'bytes': len(data), 'sha256': sha(data)})
    assert not remaining, 'No exact glyph in recorded source fonts: ' + repr(sorted(remaining))
    (INPUT / 'font-sources.json').write_bytes((json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode('utf8'))
    print(f'Prepared {len(manifest["chunks"])} exact font subsets')


def build(rebuild=False, verify_cmaps=False):
    manifest = json.loads((INPUT / 'font-sources.json').read_bytes())
    selection = (INPUT / 'selection.json').read_bytes()
    assert sha(selection) == manifest['selectionSha256'], 'Character/font selection changed'
    wanted = {ord(g) for g in json.loads(selection)['glyphs']}
    assert manifest['sources'] == SOURCES, 'Pinned font provenance changed'
    points = [p for chunk in manifest['chunks'] for p in chunk['codepoints']]
    assert len(set(points)) == len(points) and set(points) == wanted, 'Font selection is not exact/complete'
    source_fonts = originals() if rebuild else None
    rules, outputs = [START], {}
    for index, chunk in enumerate(manifest['chunks'], 1):
        path = OUTPUT / chunk['file']
        raw = subset_font(source_fonts[chunk['source']][0], chunk['codepoints'], index) if rebuild else path.read_bytes()
        assert sha(raw) == chunk['sha256'] and len(raw) == chunk['bytes'], 'Compiled font changed'
        if verify_cmaps:
            from fontTools.ttLib import TTFont
            assert set(TTFont(io.BytesIO(raw)).getBestCmap()) == set(chunk['codepoints']), 'Font cmap changed'
        outputs[path] = raw
        ranges = ', '.join(f'U+{p:X}' for p in chunk['codepoints'])
        rules.append(f"@font-face {{ font-family: 'Tutor Rare Han'; src: url('/fonts/wiktionary-character-expansion/{chunk['file']}') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; unicode-range: {ranges}; }}")
    for name, checksum in manifest['licenseChecksums'].items():
        raw = (INPUT / name).read_bytes()
        assert sha(raw) == checksum, 'Source license changed'
        outputs[OUTPUT / name] = raw
    rules.append(END)
    path = ROOT / 'src/fonts.css'
    raw = path.read_bytes()
    newline = '\r\n' if b'\r\n' in raw else '\n'
    css = raw.decode('utf8').replace('\r\n', '\n')
    block = '\n'.join(rules)
    if START in css:
        before, tail = css.split(START, 1)
        _, after = tail.split(END, 1)
        css = before + block + after
    else:
        css = css.rstrip('\n') + '\n\n' + block + '\n'
    outputs[path] = css.replace('\n', newline).encode('utf8')
    # Font declarations and layout stacks have separate owners.
    path = ROOT / 'src/styles.css'
    raw = path.read_bytes()
    newline = '\r\n' if b'\r\n' in raw else '\n'
    css = raw.decode('utf8').replace('\r\n', '\n')
    for family in ['Tutor Sans Extras', 'Tutor Kai Extras', 'Tutor Serif Extras']:
        old = f"'{family}',"
        new = f"'{family}', 'Tutor Rare Han',"
        if new not in css:
            assert css.count(old) == 1, 'Expected exactly one shared font stack'
            css = css.replace(old, new, 1)
    outputs[path] = css.replace('\n', newline).encode('utf8')
    return outputs, manifest


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    for flag in ['prepare', 'write', 'check']:
        mode.add_argument('--' + flag, action='store_true')
    parser.add_argument('--rebuild-fonts', action='store_true')
    parser.add_argument('--verify-cmaps', action='store_true')
    parser.add_argument('--fonttools', type=Path, help='Optional directory containing the pinned fonttools/brotli installation')
    args = parser.parse_args()
    if args.fonttools:
        sys.path.insert(0, str(args.fonttools))
    if args.prepare:
        prepare()
    else:
        outputs, manifest = build(args.rebuild_fonts, args.verify_cmaps)
        for path, content in outputs.items():
            if args.write:
                path.write_bytes(content)
            else:
                assert path.read_bytes() == content, f'Stale font output: {path}'
        print(f'Verified {len(manifest["chunks"])} demand-loaded subsets covering all 2,311 exact glyphs')
