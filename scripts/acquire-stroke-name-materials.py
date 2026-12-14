"""Preserve the bounded stroke-name reference collection and its original bytes.

Large raw archives remain local under the documented, Git-ignored raw directory.
The checked-in plan and acquisition manifest record URLs, fallback provenance,
SHA-256, byte sizes and failed attempts. --check is entirely offline.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import urllib.request
import urllib.error

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'importer/data/stroke-names/materials'
RAW = DIRECTORY / 'raw'
PLAN = DIRECTORY / 'sources.json'
MANIFEST = DIRECTORY / 'manifest.json'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def valid_kind(data, kind):
    if kind == 'pdf':
        return data.startswith(b'%PDF-')
    if kind in ['zip', 'snapshot']:
        return data.startswith(b'PK')
    if kind == 'gzip':
        return data.startswith(b'\x1f\x8b')
    if kind == 'image':
        return data.startswith((b'\xff\xd8', b'\x89PNG', b'GIF8'))
    return bool(data) and (kind == 'html' or not data.lstrip().lower().startswith((b'<!doctype html', b'<html')))


def download(row, previous):
    name = row['file']
    if Path(name).name != name:
        raise ValueError('Reference filenames must be flat')
    path = RAW / name
    old = previous.get(row['id'])
    if old and old['status'] == 'downloaded' and path.exists() and sha(path.read_bytes()) == old['sha256']:
        return old
    attempts = list(old.get('attempts', [])) if old and old['status'] != 'downloaded' else []
    for source in row['urls']:
        url = source['url']
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'MandarinMasteryStrokeSourceAudit/1.0'})
            transport = 'python-verified-tls'
            try:
                with urllib.request.urlopen(request, timeout=25) as response:
                    data = response.read(180 * 1024 * 1024 + 1)
                    resolved, content_type = response.url, response.headers.get('Content-Type')
            except urllib.error.URLError as error:
                if os.name != 'nt' or 'CERTIFICATE_VERIFY_FAILED' not in str(error):
                    raise
                # Windows curl uses Schannel's system trust store. TLS verification
                # remains enabled; do not bypass certificate checks to acquire data.
                with tempfile.TemporaryDirectory(prefix='stroke-reference-tls-') as temporary:
                    target = Path(temporary) / 'response.bin'
                    result = subprocess.run(['curl.exe', '--fail', '--location', '--silent', '--show-error',
                                             '--max-time', '90', '--max-filesize', str(180 * 1024 * 1024),
                                             '--output', str(target), '--write-out', '%{json}', url],
                                            capture_output=True, check=True, encoding='utf-8')
                    transfer = json.loads(result.stdout)
                    data = target.read_bytes()
                    resolved, content_type = transfer['url_effective'], transfer['content_type']
                    transport = 'windows-curl-verified-system-trust'
            if len(data) > 180 * 1024 * 1024 or not valid_kind(data, row['kind']):
                raise ValueError('Unexpected content type/signature or oversized resource')
            digest = sha(data)
            if source.get('sha256') and digest != source['sha256']:
                raise ValueError('Pinned SHA-256 mismatch')
            if source.get('gitBlobSha'):
                git_digest = hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()
                if git_digest != source['gitBlobSha']:
                    raise ValueError('Pinned Git blob mismatch')
            if old and old['status'] == 'downloaded' and digest != old['sha256']:
                raise ValueError('Previously acquired bytes changed; explicit source-version review required')
            path.write_bytes(data)
            return {'id': row['id'], 'file': 'raw/' + name, 'category': row['category'], 'status': 'downloaded',
                    'requestedUrl': url, 'resolvedUrl': resolved, 'provenance': source['provenance'],
                    'transport': transport,
                    'contentType': content_type, 'bytes': len(data), 'sha256': digest,
                    'retrievedAt': datetime.now(timezone.utc).isoformat(), 'attempts': attempts}
        except Exception as error:
            attempts.append({'url': url, 'error': f'{type(error).__name__}: {error}'})
    return {'id': row['id'], 'file': 'raw/' + name, 'category': row['category'], 'status': 'unavailable', 'attempts': attempts}


def check():
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    assert manifest['planSha256'] == sha(PLAN.read_bytes()), 'Acquisition plan changed'
    for row in manifest['resources']:
        if row['status'] != 'downloaded':
            continue
        data = (DIRECTORY / row['file']).read_bytes()
        assert sha(data) == row['sha256'] and len(data) == row['bytes'], row['id']
    print(json.dumps(manifest['summary'], indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--download', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.check:
        check()
    else:
        RAW.mkdir(parents=True, exist_ok=True)
        plan = json.loads(PLAN.read_text(encoding='utf-8'))
        previous = {row['id']: row for row in json.loads(MANIFEST.read_text(encoding='utf-8'))['resources']} if MANIFEST.exists() else {}
        results = {}
        with ThreadPoolExecutor(max_workers=5) as pool:
            futures = {pool.submit(download, row, previous): row for row in plan['materials']}
            for future in as_completed(futures):
                row = future.result()
                results[row['id']] = row
                print(f"{row['status']}: {row['id']} ({row.get('bytes', 0)} bytes)", flush=True)
        resources = [results[row['id']] for row in plan['materials']]
        summary = {'planned': len(resources), 'downloaded': sum(r['status'] == 'downloaded' for r in resources),
                   'unavailable': sum(r['status'] != 'downloaded' for r in resources),
                   'bytes': sum(r.get('bytes', 0) for r in resources)}
        MANIFEST.write_text(json.dumps({'format': 'stroke-name-reference-acquisition', 'planSha256': sha(PLAN.read_bytes()),
                                       'summary': summary, 'resources': resources}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(json.dumps(summary, indent=2))
