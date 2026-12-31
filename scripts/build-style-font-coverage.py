"""Build exact sans/print Extras slices, reusing the shared subset machinery.

Usage: python3 scripts/build-style-font-coverage.py --source-dir /tmp/style-fonts
       --output-dir /tmp/style-build [--check]
Sources stay byte-bound; text is read as UTF-8 (CRLF/LF are equivalent). Existing
style faces retain priority. No geometry, script or catalogue identity is inferred.
"""
import argparse
import importlib.util
import io
import json
import re
import zipfile
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'public/fonts/style-coverage'
START = '/* Sans and print coverage: begin */'
END = '/* Sans and print coverage: end */'


def load(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


common = load('wenkai_coverage', 'build-wenkai-coverage.py')
subsets = load('rare_subsets', 'import-wiktionary-character-fonts.py')


def existing(css, style):
    css = re.sub(re.escape(START) + r'.*?' + re.escape(END), '', css, flags=re.S)
    result = common.expand(json.loads((DIRECTORY / (style + '-google.json')).read_text())['unicodeRange'])
    families = ['Noto Sans SC', 'Tutor Sans Extras'] if style == 'sans' else [
        'Tutor Vocabulary Serif', 'Noto Serif SC', 'Tutor Serif Extras']
    for block in re.findall(r'@font-face\s*\{([^}]+)\}', css):
        if any(f"font-family: '{family}'" in block for family in families):
            match = re.search(r'unicode-range:\s*([^;]+)', block)
            if match:
                result.update(common.expand(match[1]))
    return result


def build(source_dir, output, check):
    sources = json.loads((DIRECTORY / 'sources.json').read_text())
    fonts = []
    for source in sources:
        assert common.sha((DIRECTORY / source['license']).read_bytes()) == source['licenseSha256'], 'Pinned license changed'
        raw = (source_dir / source['file']).read_bytes()
        assert common.sha(raw) == source['sha256'], 'Pinned source bytes changed'
        if source.get('member'):
            raw = zipfile.ZipFile(io.BytesIO(raw)).read(source['member'])
        font = TTFont(io.BytesIO(raw), recalcTimestamp=False)
        cmap = set(font.getBestCmap())
        if 'fvar' in font:
            font = instantiateVariableFont(font, {'wght': 400})
            buffer = io.BytesIO()
            font.save(buffer)
            raw = buffer.getvalue()
        fonts.append((raw, cmap))
    css = (ROOT / 'src/fonts.css').read_text(encoding='utf8')
    used = common.used_points()
    characters = {ord(row[0]) for row in json.loads((ROOT / 'public/data/characters.json').read_text())['characters']}
    output.mkdir(parents=True, exist_ok=True)
    manifest = {'sources': sources, 'styles': {}, 'chunks': []}
    for style, family in [('sans', 'Tutor Sans Extras'), ('serif', 'Tutor Serif Extras')]:
        previous = existing(css, style)
        remaining = used - previous
        for index, source in enumerate(sources):
            if source['style'] != style:
                continue
            raw, cmap = fonts[index]
            points = sorted(remaining & cmap)
            remaining -= set(points)
            for offset in range(0, len(points), 100):
                selected = points[offset:offset + 100]
                filename = f'{style}-{index}-{offset // 100:02d}.woff2'
                compiled = subsets.subset_font(raw, selected, filename[:-6], family.replace('Extras', 'Coverage'))
                (output / filename).write_bytes(compiled)
                manifest['chunks'].append({'file': filename, 'family': family, 'source': index,
                                          'codepoints': selected, 'sha256': common.sha(compiled), 'bytes': len(compiled)})
        selected = used - previous - remaining
        manifest['styles'][style] = {'addedPoints': len(selected), 'catalogueAdded': len(characters & selected),
                                    'catalogueMissing': sorted(characters & remaining), 'remainingUsed': sorted(remaining)}
    if check:
        assert manifest == json.loads((DIRECTORY / 'manifest.json').read_text()), 'Stale style subsets; rebuild explicitly'
        for chunk in manifest['chunks']:
            pointer = json.loads((DIRECTORY / (chunk['file'] + '.asset.json')).read_text())
            rule = f"@font-face {{ font-family: '{chunk['family']}'; src: url('{pointer['url']}') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; unicode-range: {common.ranges(chunk['codepoints'])}; }}"
            assert rule in css, 'Missing exact shared font face'
    else:
        (output / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(json.dumps(manifest['styles']))
    print(f"{len(manifest['chunks'])} subsets, {sum(c['bytes'] for c in manifest['chunks']):,} bytes")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', type=Path, required=True)
    parser.add_argument('--output-dir', type=Path, required=True)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    build(args.source_dir, args.output_dir, args.check)