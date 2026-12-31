#!/usr/bin/env python3
"""Mirror the app's public Google font slices without changing their glyphs.

prepare downloads the existing CSS-referenced WOFF2 files and the root Google
stylesheet into a cache outside the repository, verifies each font, and writes
public/fonts/self-hosted/{google-source.css,sources.json} plus an upload manifest.
The source CSS is provenance only; it is never linked by the app.

After `lovable-assets create --batch <cache>/uploads.json`, install replaces every
runtime Google URL with its asset pointer and removes the root Google stylesheet.
check verifies the installed block, pointer sizes, source/license hashes, and
(optionally) the cached original font bytes. No font outlines or Unicode ranges
are regenerated, and no repository text is sent to Google.
"""
import argparse
import concurrent.futures
import hashlib
import io
import json
from pathlib import Path
import re
import time
import urllib.request
from fontTools.ttLib import TTFont
from vocabulary_font_css import group_vocabulary_faces

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = ROOT / 'public/fonts/self-hosted'
START = '/* Self-hosted Google Fonts: begin */'
END = '/* Self-hosted Google Fonts: end */'
GOOGLE_STYLESHEET_URL = ('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700'
    '&family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500'
    '&family=Noto+Sans+SC:wght@400;500&family=Noto+Serif+SC:wght@400;500'
    '&family=LXGW+WenKai+TC&display=swap')
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36'}
LICENSES = {
    'DM Sans': ('dm-sans-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/dmsans/OFL.txt'),
    'Lora': ('lora-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/lora/OFL.txt'),
    'Noto Sans SC': ('noto-sans-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/OFL.txt'),
    'Noto Serif SC': ('noto-serif-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/OFL.txt'),
    'LXGW WenKai TC': ('lxgw-wenkai-tc-OFL.txt', 'https://raw.githubusercontent.com/google/fonts/main/ofl/lxgwwenkaitc/OFL.txt'),
}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def fetch(url):
    for attempt in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=45).read()
        except Exception:
            if attempt == 2:
                raise
            time.sleep(attempt + 1)


def font_urls(css):
    return set(re.findall(r'https://fonts\.gstatic\.com/[^)\'\"]+', css))


def compact_faces(css):
    # Keep each original declaration exactly, changing only whitespace and dropping
    # Google's subset comments. Repeated weights intentionally remain repeated.
    return '\n'.join(re.sub(r'\s+', ' ', block).strip()
                     for block in re.findall(r'@font-face\s*\{[^}]+\}', css)) + '\n'


def load_json(path):
    return json.loads(path.read_text(encoding='utf8'))


def prepare(cache):
    cache = cache.resolve()
    if cache == ROOT or ROOT in cache.parents:
        raise ValueError('Font cache must remain outside the repository')
    (cache / 'files').mkdir(parents=True, exist_ok=True)
    (cache / 'licenses').mkdir(parents=True, exist_ok=True)
    google_raw = fetch(GOOGLE_STYLESHEET_URL)
    google_css = google_raw.decode('utf8')
    css = (ROOT / 'src/fonts.css').read_text(encoding='utf8')
    previous_path = FONT_DIR / 'sources.json'
    previous = load_json(previous_path) if previous_path.exists() else {'fonts': []}
    urls = font_urls(css) | font_urls(google_css) | {font['url'] for font in previous['fonts']}

    # A URL can serve both a base family and a Tutor subset. Name it after the
    # original base design, while retaining every runtime family in the manifest.
    owners = {}
    for font in previous['fonts']:
        owners[font['url']] = set(font.get('families', []))
    for text in (css, google_css):
        for block in re.findall(r'@font-face\s*\{([^}]+)\}', text):
            family = re.search(r"font-family:\s*'([^']+)'", block)
            if not family:
                continue
            for url in font_urls(block):
                owners.setdefault(url, set()).add(family.group(1))

    records = []
    for url in sorted(urls):
        families = sorted(owners.get(url, []))
        base = next((family for family in families if not family.startswith('Tutor ')), families[0] if families else 'font')
        slug = re.sub(r'[^a-z0-9]+', '-', base.lower()).strip('-')
        filename = f'{slug}-{sha(url.encode())[:12]}.woff2'
        records.append({'file': filename, 'url': url, 'families': families})

    def download(record):
        path = cache / 'files' / record['file']
        raw = path.read_bytes() if path.exists() else fetch(record['url'])
        font = TTFont(io.BytesIO(raw), lazy=True)
        try:
            if font.flavor != 'woff2' or font.getBestCmap() is None:
                raise ValueError(f"Not a usable WOFF2 font: {record['file']}")
        finally:
            font.close()
        path.write_bytes(raw)
        return {**record, 'bytes': len(raw), 'sha256': sha(raw)}

    fonts = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for count, record in enumerate(pool.map(download, records), 1):
            fonts.append(record)
            if count % 25 == 0 or count == len(records):
                print(f'Verified {count}/{len(records)} font files', flush=True)

    FONT_DIR.mkdir(parents=True, exist_ok=True)
    licenses = []
    for family, (filename, url) in LICENSES.items():
        path = cache / 'licenses' / filename
        raw = path.read_bytes() if path.exists() else fetch(url)
        path.write_bytes(raw)
        (FONT_DIR / filename).write_bytes(raw)
        licenses.append({'family': family, 'file': filename, 'url': url,
                         'bytes': len(raw), 'sha256': sha(raw)})

    FONT_DIR.mkdir(parents=True, exist_ok=True)
    (FONT_DIR / 'google-source.css').write_bytes(google_raw)
    sources = {
        'stylesheet': {'url': GOOGLE_STYLESHEET_URL, 'bytes': len(google_raw), 'sha256': sha(google_raw)},
        'fonts': sorted(fonts, key=lambda font: font['file']),
        'licenses': licenses,
    }
    (FONT_DIR / 'sources.json').write_text(json.dumps(sources, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    uploads = [{'file': str(cache / 'files' / font['file']),
                'pointer': f'public/fonts/self-hosted/{font["file"]}.asset.json'} for font in fonts]
    (cache / 'uploads.json').write_text(json.dumps(uploads, indent=2) + '\n', encoding='utf8')
    print(f'{len(fonts)} unique fonts, {sum(font["bytes"] for font in fonts):,} bytes')
    print(f'Upload with: lovable-assets create --batch {cache / "uploads.json"}')


def pointers(sources):
    result = {}
    for font in sources['fonts']:
        pointer_path = FONT_DIR / f'{font["file"]}.asset.json'
        if not pointer_path.exists():
            raise ValueError(f'Missing uploaded font pointer: {pointer_path.name}')
        pointer = load_json(pointer_path)
        if pointer.get('size') != font['bytes'] or not str(pointer.get('url', '')).startswith('/__l5e/assets-v1/'):
            raise ValueError(f'Font pointer does not match its source: {font["file"]}')
        result[font['file']] = pointer
    return result


def replace_urls(text, sources, uploaded):
    for font in sources['fonts']:
        text = text.replace(font['url'], uploaded[font['file']]['url'])
    return text


def expected_block(sources, uploaded):
    source = (FONT_DIR / 'google-source.css').read_text(encoding='utf8')
    return START + '\n' + compact_faces(replace_urls(source, sources, uploaded)) + END


def install():
    sources = load_json(FONT_DIR / 'sources.json')
    uploaded = pointers(sources)
    css_path = ROOT / 'src/fonts.css'
    css = css_path.read_text(encoding='utf8')
    css = replace_urls(css, sources, uploaded)
    block = expected_block(sources, uploaded)
    # Renewal/extension faces can precede this block. Replacing it in place
    # preserves their recorded candidate order and makes installer replay stable.
    if START in css:
        css = re.sub(re.escape(START) + r'[\s\S]*?' + re.escape(END), lambda _: block, css, count=1)
    else:
        css = block + '\n' + css
    css_path.write_text(group_vocabulary_faces(css), encoding='utf8')

    root_path = ROOT / 'src/routes/__root.tsx'
    root = root_path.read_text(encoding='utf8')
    root = '\n'.join(line for line in root.splitlines()
                     if 'fonts.googleapis.com' not in line and 'fonts.gstatic.com' not in line) + '\n'
    root_path.write_text(root, encoding='utf8')
    print(f'Installed {len(sources["fonts"])} self-hosted fonts and removed the Google stylesheet link')


def check(cache):
    sources = load_json(FONT_DIR / 'sources.json')
    uploaded = pointers(sources)
    google_raw = (FONT_DIR / 'google-source.css').read_bytes()
    assert sha(google_raw) == sources['stylesheet']['sha256'], 'Google source CSS changed'
    assert len(google_raw) == sources['stylesheet']['bytes'], 'Google source CSS size changed'
    for license in sources['licenses']:
        raw = (FONT_DIR / license['file']).read_bytes()
        assert sha(raw) == license['sha256'], f'License changed: {license["file"]}'
        assert len(raw) == license['bytes'], f'License size changed: {license["file"]}'
    css = (ROOT / 'src/fonts.css').read_text(encoding='utf8')
    css += (ROOT / 'src/styles.css').read_text(encoding='utf8')
    root = (ROOT / 'src/routes/__root.tsx').read_text(encoding='utf8')
    assert 'fonts.googleapis.com' not in css and 'fonts.gstatic.com' not in css, 'Runtime CSS still uses Google'
    assert 'fonts.googleapis.com' not in root and 'fonts.gstatic.com' not in root, 'Root still uses Google'
    actual = css.split(START, 1)[1].split(END, 1)[0]
    assert START + actual + END == expected_block(sources, uploaded), 'Installed self-hosted CSS block is stale'
    for font in sources['fonts']:
        assert uploaded[font['file']]['url'] in css, f'Font is not referenced: {font["file"]}'
        if cache:
            raw = (cache / 'files' / font['file']).read_bytes()
            assert len(raw) == font['bytes'] and sha(raw) == font['sha256'], f'Cached font changed: {font["file"]}'
            pointer_raw = (FONT_DIR / f'{font["file"]}.asset.json').read_bytes()
            assert json.loads(pointer_raw)['size'] == len(raw)
    print(f'OK: {len(sources["fonts"])} fonts, {len(sources["licenses"])} licenses, no runtime Google font dependency')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['prepare', 'install', 'check'])
    parser.add_argument('--cache', type=Path, required=True)
    args = parser.parse_args()
    if args.command == 'prepare':
        prepare(args.cache)
    elif args.command == 'install':
        install()
    else:
        check(args.cache)
