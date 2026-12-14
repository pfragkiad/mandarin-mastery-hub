"""Preserve Han Dian evidence for Characters with pinyin but empty imported English.

Acquisition only: never invent definitions or update runtime records. Run --write
once for a new review; existing snapshots are retained byte for byte.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import urllib.request
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/character-meanings'


class PageText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.ignored = 0

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'):
            self.ignored += 1

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            self.ignored -= 1

    def handle_data(self, data):
        if not self.ignored and data.strip():
            self.parts.append(data.strip())


def acquire(row, source_url=None, source_key=None):
    glyph = row[0]
    url = source_url or 'https://www.zdic.net/hans/' + quote(glyph)
    path = INPUT / 'sources' / f'{source_key or format(ord(glyph), "x")}.html.gz'
    if path.exists():
        raw = gzip.decompress(path.read_bytes())
    else:
        request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (dictionary source preservation)'})
        raw = urllib.request.urlopen(request, timeout=25).read()
        assert glyph.encode() in raw and len(raw) > 4000, f'Invalid dictionary response: {glyph}'
        path.write_bytes(gzip.compress(raw, mtime=0))
    return source_key or glyph, {'path': path.relative_to(ROOT).as_posix(), 'url': url,
                   'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                   'sourceBytesSha256': hashlib.sha256(raw).hexdigest(),
                   'sourceBytes': len(raw), 'acquired': '2026-12-14'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', required=True)
    parser.add_argument('--show-excerpts', action='store_true')
    args = parser.parse_args()
    rows = json.loads((ROOT / 'public/data/characters.json').read_text(encoding='utf8'))['characters']
    missing = [row for row in rows if row[1].strip() and not row[2].strip()]
    (INPUT / 'sources').mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        sources = dict(pool.map(acquire, missing))
    key, source = acquire(['㹜'], 'https://www.zdic.net/hant/' + quote('㹜'), '3e5c-zdic')
    sources[key] = source
    for key in ['5153-moe', '96a1-dong']:
        path = INPUT / 'sources' / f'{key}.json'
        raw = path.read_bytes()
        excerpt = json.loads(raw)
        sources[key] = {'path': path.relative_to(ROOT).as_posix(), 'url': excerpt['url'],
                        'sha256': hashlib.sha256(raw).hexdigest(), 'sourceBytes': len(raw),
                        'acquired': excerpt['acquired'], 'captureMethod': excerpt['captureMethod']}
    manifest = {'schemaVersion': 1, 'source': 'Han Dian; preserved dictionary evidence, not an upstream English translation', 'sources': sources}
    (INPUT / 'missing-definitions-sources.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(f'Preserved {len(sources)} sources for {len(missing)} empty-English Characters tuples.')
    if not args.show_excerpts:
        raise SystemExit(0)
    for row in missing:
        raw = gzip.decompress((ROOT / sources[row[0]]['path']).read_bytes()).decode('utf8')
        page = PageText()
        page.feed(raw)
        text = ' '.join(page.parts)
        start = text.find(row[0] + ' 基本解释')
        if start < 0:
            start = text.find(row[0] + ' 康熙字典')
        print(row[0], row[1], text[start:start + 450])
