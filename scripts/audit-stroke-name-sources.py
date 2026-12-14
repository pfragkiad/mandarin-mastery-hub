"""Offline source audit, not a runtime stroke-name importer.

Downloads pinned libraries only with --download. Builds a temporary SQLite
database from hanzilib's original tables and calls its real C-locale lookup API.
cnchar runs in an isolated Node process. Count agreement measures coverage only;
it does not establish agreement with Hanzi Writer's shapes or stroke order.
Requires hanzilib==0.0.12 (and its SQLAlchemy dependency) plus Node.
"""
import argparse
import csv
from contextlib import ExitStack
import hashlib
import io
import json
from pathlib import Path
import sqlite3
import subprocess
import tarfile
import tempfile
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / 'importer/data/stroke-names'
REPORT = ROOT / 'reports/stroke-name-source-audit.json'
VERSION = '0.0.12'
NPM_VERSION = '3.2.6'
NPM_SHA = {
    'cnchar': '4d02768878d178b5944b54b1bb92b319111d06082e3978347ab2305902af6d92',
    'cnchar-order': '98112307108d5815203d6eeafae05fac332f2040433f006782e305e96e729d58',
    'cnchar-trad': '89904ebd94780c89be07f39f67be3c1734314a0fbb08e7f8388e5b3b907231f4',
}
WHEEL_URL = 'https://files.pythonhosted.org/packages/9c/13/44a3098f59a059067e04935589b2af9e6b5aed352eb9236ceee293d92903/hanzilib-0.0.12-py3-none-any.whl'
WHEEL_SHA = '51a5b54f283b5ba3c90e1ebbf6aa72d22e87acff46f48345ceeb9f6bb88d8a70'
TABLES = ['strokeorder', 'strokes', 'characterdecomposition', 'localecharacterglyph']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def fetch(url):
    with urllib.request.urlopen(url, timeout=90) as response:
        return response.read()


def acquire():
    SOURCES.mkdir(parents=True, exist_ok=True)
    files = []
    for package in ['cnchar', 'cnchar-order', 'cnchar-trad']:
        url = f'https://registry.npmjs.org/{package}/-/{package}-{NPM_VERSION}.tgz'
        data = fetch(url)
        if sha(data) != NPM_SHA[package]:
            raise ValueError(f'{package} distribution checksum mismatch')
        name = f'{package}-{NPM_VERSION}.tgz'
        (SOURCES / name).write_bytes(data)
        files.append({'file': name, 'url': url, 'sha256': sha(data), 'version': NPM_VERSION, 'license': 'MIT'})
    wheel = fetch(WHEEL_URL)
    if sha(wheel) != WHEEL_SHA:
        raise ValueError('hanzilib distribution checksum mismatch')
    with zipfile.ZipFile(io.BytesIO(wheel)) as archive:
        wanted = [f'hanzilib/data/{table}.csv' for table in TABLES]
        wanted += [name for name in archive.namelist() if '/licenses/' in name or name.endswith(('/LICENSE', '/COPYING', '/COPYING.LESSER'))]
        for original in wanted:
            data = archive.read(original)
            name = 'hanzilib-' + Path(original).name
            (SOURCES / name).write_bytes(data)
            files.append({'file': name, 'archiveMember': original, 'url': WHEEL_URL, 'distributionSha256': WHEEL_SHA,
                          'sha256': sha(data), 'version': VERSION, 'license': 'LGPL-3.0-or-later; retain individual source notices'})
    (SOURCES / 'manifest.json').write_text(json.dumps({'format': 'stroke-name-research-sources', 'files': files}, indent=2) + '\n', encoding='utf-8')


def verify():
    manifest = json.loads((SOURCES / 'manifest.json').read_text(encoding='utf-8'))
    for row in manifest['files']:
        if sha((SOURCES / row['file']).read_bytes()) != row['sha256']:
            raise ValueError(f"Source checksum mismatch: {row['file']}")
    return manifest


def rows(table):
    text = (SOURCES / f'hanzilib-{table}.csv').read_text(encoding='utf-8')
    return list(csv.reader(line for line in text.splitlines() if line and not line.startswith('#')))


def database(path):
    # Only the tables used by stroke lookup; no Unihan download or inferred names.
    definitions = {
        'strokeorder': ('StrokeOrder', 'ChineseCharacter TEXT, StrokeOrder TEXT, Glyph INTEGER, Flags TEXT'),
        'strokes': ('Strokes', 'StrokeAbbrev TEXT, Name TEXT, Stroke TEXT'),
        'characterdecomposition': ('CharacterDecomposition', 'ChineseCharacter TEXT, Decomposition TEXT, Glyph INTEGER, SubIndex INTEGER, Flags TEXT'),
        'localecharacterglyph': ('LocaleCharacterGlyph', 'ChineseCharacter TEXT, Glyph INTEGER, Locale TEXT'),
    }
    # Accept an existing in-memory connection for research consumers as well as
    # a path. Avoiding a file prevents pooled reflection connections locking it
    # during temporary-directory cleanup on Windows.
    connection = path if isinstance(path, sqlite3.Connection) else sqlite3.connect(path)
    with connection as db:
        glyphs = set()
        for key, (table, columns) in definitions.items():
            data = rows(key)
            width = len(columns.split(','))
            if any(len(row) != width for row in data):
                raise ValueError(f'Unexpected CSV schema: {key}')
            db.execute(f'CREATE TABLE {table} ({columns})')
            db.executemany(f'INSERT INTO {table} VALUES ({",".join("?" for _ in range(width))})', data)
            if key in ['strokeorder', 'characterdecomposition']:
                glyphs.update((row[0], int(row[2])) for row in data)
        db.execute('CREATE TABLE Glyphs (ChineseCharacter TEXT, Glyph INTEGER)')
        db.executemany('INSERT INTO Glyphs VALUES (?,?)', sorted(glyphs))
        for table in ['StrokeOrder', 'CharacterDecomposition', 'Glyphs', 'LocaleCharacterGlyph']:
            db.execute(f'CREATE INDEX {table}CharacterGlyph ON {table} (ChineseCharacter, Glyph)')


def node_names(directory, spell_characters=''):
    # Extract the pinned npm packages only inside this temporary directory.
    for package in ['cnchar', 'cnchar-order', 'cnchar-trad']:
        target = directory / package
        target.mkdir()
        with tarfile.open(SOURCES / f'{package}-{NPM_VERSION}.tgz') as archive:
            archive.extractall(target, filter='data')
    js = r'''
const path = require('node:path');
const base = process.argv[1];
const cn = require(path.join(base, 'cnchar/package'));
const order = require(path.join(base, 'cnchar-order/package'));
const trad = require(path.join(base, 'cnchar-trad/package'));
cn.use(order);
// Name API retains source alternatives such as 横撇|横钩; never select one here.
const read = glyph => { const result = cn.stroke(glyph, 'order', 'name'); return Array.isArray(result?.[0]) ? result[0] : null; };
const simpleKeys = Object.keys(order.dict.orders);
const simple = Object.fromEntries(simpleKeys.map(glyph => [glyph, read(glyph)]));
cn.use(trad);
const tradKeys = Object.keys(trad.dict.order);
const traditional = Object.fromEntries(tradKeys.map(glyph => [glyph, read(glyph)]));
const nameReadings = Object.fromEntries([...(process.argv[2] ?? '')].map(char => [char, String(cn.spell(char, 'low', 'tone'))]));
process.stdout.write(JSON.stringify({ simple, traditional, nameReadings }));
'''
    result = subprocess.run(['node', '-e', js, str(directory), spell_characters], check=True, capture_output=True, encoding='utf-8')
    return json.loads(result.stdout)


def audit():
    from hanzilib.characterlookup import CharacterLookup
    from hanzilib.dbconnector import getDBConnector
    from hanzilib.exception import NoInformationError
    from importlib.metadata import version
    if version('hanzilib') != VERSION:
        raise ValueError(f'Requires hanzilib=={VERSION}')
    verify()
    geometry = {}
    for file in sorted((ROOT / 'public/data/hanzi-writer-data').glob('*.json')):
        if file.stem not in ['manifest', 'package']:
            try:
                glyph = chr(int(file.stem, 16))
            except ValueError:
                continue
            geometry[glyph] = {'count': len(json.loads(file.read_text(encoding='utf-8'))['strokes']), 'sha256': sha(file.read_bytes())}
    print(f'Loaded {len(geometry)} exact Hanzi Writer files.', flush=True)
    with tempfile.TemporaryDirectory(prefix='stroke-name-audit-') as temporary, ExitStack() as cleanup:
        directory = Path(temporary)
        npm = node_names(directory)
        connector = getDBConnector('sqlite:///:memory:')
        database(connector.connection.connection.driver_connection)
        lookup = CharacterLookup('C', dbConnectInst=connector)
        # Windows cannot remove the temporary database while SQLAlchemy holds it.
        cleanup.callback(lookup.db.engine.dispose)
        cleanup.callback(lookup.db.connection.close)
        # Use the library's shared recursion cache; results still retain glyph indices.
        orders = lookup.getStrokeOrderAbbrevDict()
        print(f'Resolved {len(orders)} hanzilib glyph-qualified sequences.', flush=True)
        explicit = {(r[0], int(r[2])) for r in rows('strokeorder')}
        names = {r[0]: r[1] for r in rows('strokes')}
        entries = []
        for glyph, binding in geometry.items():
            record = {'character': glyph, 'hanziWriter': binding}
            for source, table in [('cncharOrder', npm['simple']), ('cncharTraditional', npm['traditional'])]:
                sequence = table.get(glyph)
                record[source] = None if not sequence else {'names': sequence, 'countMatches': len(sequence) == binding['count']}
            try:
                selected = lookup.getDefaultGlyph(glyph)
                sequence = orders.get((glyph, selected))
            except NoInformationError:
                selected, sequence = None, None
            record['hanzilib'] = None if not sequence else {
                'glyph': selected, 'locale': 'C', 'sequence': sequence,
                'names': [names[code] for code in sequence.replace(' ', '-').split('-')],
                'evidence': 'explicit-table-row' if (glyph, selected) in explicit else 'component-derived',
                'countMatches': len(sequence.replace(' ', '-').split('-')) == binding['count'],
            }
            entries.append(record)
    def available(record, key):
        return bool(record[key] and record[key]['countMatches'])
    counts = {key: {'available': sum(bool(r[key]) for r in entries), 'countMatches': sum(available(r, key) for r in entries)}
              for key in ['cncharOrder', 'cncharTraditional', 'hanzilib']}
    counts['traditionalAdditionalToOrder'] = sum(available(r, 'cncharTraditional') and not available(r, 'cncharOrder') for r in entries)
    counts['hanzilibAdditionalToBothCncharTables'] = sum(available(r, 'hanzilib') and not any(available(r, k) for k in ['cncharOrder', 'cncharTraditional']) for r in entries)
    examples = {r['character']: r for r in entries if r['character'] in '\u9c7b\u9b5a\u6728\u6797\u68ee\u6751'}
    # Keep full names for the focused examples. The preserved source files and
    # generator reproduce all other names without a large repeated-name report.
    coverage = []
    for record in entries:
        row = {'character': record['character'], 'hanziWriter': record['hanziWriter']}
        for key in ['cncharOrder', 'cncharTraditional', 'hanzilib']:
            value = record[key]
            row[key] = None if value is None else {k: v for k, v in value.items() if k != 'names'}
            if value is not None:
                row[key]['strokeCount'] = len(value['names'])
        coverage.append(row)
    return {'format': 'stroke-name-source-audit', 'hanzilibVersion': VERSION, 'cncharVersion': NPM_VERSION,
            'scope': 'Exact glyphs with self-hosted Hanzi Writer geometry; source coverage, not shape/order validation or approval.',
            'sourceManifestSha256': sha((SOURCES / 'manifest.json').read_bytes()),
            'geometryCharacters': len(entries), 'counts': counts, 'examples': examples, 'entries': coverage}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--download', action='store_true')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.download:
        acquire()
    if args.write or args.check:
        result = audit()
        output = json.dumps(result, ensure_ascii=False, indent=2) + '\n'
        if args.write:
            REPORT.write_text(output, encoding='utf-8')
        elif REPORT.read_text(encoding='utf-8') != output:
            raise SystemExit('Stroke-name audit is stale')
        print(json.dumps({'geometryCharacters': result['geometryCharacters'], 'counts': result['counts']}, indent=2))
