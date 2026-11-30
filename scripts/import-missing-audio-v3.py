#!/usr/bin/env python3
"""Third-round global missing-audio import across HSK Levels 1-9.

Screens out polyphones and real tone mismatches before CDN upload, preserving
exact source attribution and existing vocabulary records/audio.
"""
import argparse
import copy
import hashlib
import json
import re
import subprocess
import sys
import unicodedata
from collections import Counter
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
import vocabulary_store  # noqa: E402

INPUT = ROOT / 'importer/data/missing-audio/v3'
MANIFEST = INPUT / 'manifest.json'
UPLOADS = INPUT / 'uploads.json'
REPORT = ROOT / 'reports/missing-audio-v3-import.json'
SOURCE_PRIORITY = {
    'shtooka-cmn-caen-tan': 0,
    'shtooka-cmn-balm-hsk1': 1,
    'shtooka-cmn-balm-congcong': 2,
    'wikimedia-lingualibre-cmn': 3,
}
SOURCE_LABELS = {
    'shtooka-cmn-caen-tan': 'Shtooka cmn-caen-tan',
    'shtooka-cmn-balm-hsk1': 'Shtooka cmn-balm-hsk1',
    'shtooka-cmn-balm-congcong': 'Shtooka cmn-balm-congcong',
    'wikimedia-lingualibre-cmn': 'Wikimedia Commons / Lingua Libre',
}
VERIFIED_SINGLE_CHAR_MONOPHONES = {'荤', '挠', '舔', '坠'}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def git_blob_sha1(data: bytes) -> str:
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


def norm_reading(r: str | None) -> str:
    return re.sub(r"[\s'’·-]+", '', (r or '').strip().lower())


def strip_tones(r: str) -> str:
    nfd = unicodedata.normalize('NFD', norm_reading(r))
    return ''.join(c for c in nfd if unicodedata.category(c) != 'Mn')


def sandhi_matches(term: str, source: str, target: str) -> bool:
    source, target = norm_reading(source), norm_reading(target)
    if term.startswith('不') and source.startswith('bù'):
        tail = source[2:]
        first_mark = next((c for c in tail if c in 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'), '')
        return bool(first_mark) and first_mark in 'àèìòùǜ' and target == 'bú' + tail
    if term.startswith('一') and source.startswith('yī'):
        tail = source[2:]
        first_mark = next((c for c in tail if c in 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'), '')
        if not first_mark:
            return False
        return target == ('yí' if first_mark in 'àèìòùǜ' else 'yì') + tail
    return False


def is_neutral_diff(a: str, b: str) -> bool:
    a, b = norm_reading(a), norm_reading(b)
    if strip_tones(a) != strip_tones(b):
        return False

    def split_base(s: str):
        out = []
        for ch in s:
            nfd = unicodedata.normalize('NFD', ch)
            base = ''.join(c for c in nfd if unicodedata.category(c) != 'Mn')
            tone = ''.join(c for c in nfd if unicodedata.category(c) == 'Mn')
            out.append((base, tone))
        return out

    sa, sb = split_base(a), split_base(b)
    if len(sa) != len(sb):
        return False
    return all(ba == bb and (ta == tb or ta == '' or tb == '') for (ba, ta), (bb, tb) in zip(sa, sb))


def clean_speaker(raw: str | None) -> str:
    if not raw:
        return 'Unknown'
    first = raw.splitlines()[0].strip()
    return re.sub(r'^Speaker:\s*', '', first).strip() or 'Unknown'


def load_existing_uploads() -> dict:
    merged = {}
    candidates = [
        *sorted((ROOT / 'importer/data/hsk-audio').glob('*-uploads.json')),
        ROOT / 'importer/data/missing-audio/uploads.json',
        ROOT / 'importer/data/missing-audio/v2/uploads.json',
        UPLOADS,
    ]
    for path in candidates:
        if path.exists():
            data = json.loads(path.read_text(encoding='utf-8'))
            if isinstance(data, dict):
                merged.update(data)
    return merged


def verify_package(package: Path, manifest: dict) -> int:
    for clip_id, clip in manifest['clips'].items():
        path = (package / clip['archivePath']).resolve()
        if not path.is_relative_to(package.resolve()):
            raise ValueError(f'Audio path escapes package: {clip_id}')
        data = path.read_bytes()
        if (len(data), sha256_bytes(data), git_blob_sha1(data)) != (clip['bytes'], clip['sha256'], clip['gitBlob']):
            raise ValueError(f'Changed recording bytes: {clip_id}')
    return len(manifest['clips'])


def screen_entries(vocabulary: dict, manifest: dict):
    by_id = {e['id']: e for e in vocabulary['entries']}
    headword_counts = Counter(e['simplified'] for e in vocabulary['entries'] if e.get('entryKind') == 'word')
    selected = []
    held = []

    for row in manifest['entries']:
        entry = by_id.get(row['entryId'])
        if not entry:
            held.append({**row, 'holdReason': 'entry_not_found'})
            continue

        hw = row['headword']
        rd_variants = [norm_reading(part) for part in row['reading'].split('/') if part.strip()]
        clips = sorted(
            [manifest['clips'][cid] for cid in row['clipIds']],
            key=lambda c: (SOURCE_PRIORITY.get(c['sourceId'], 99), c['clipId']),
        )
        tagged = [c for c in clips if c.get('recordedReading')]
        untagged = [c for c in clips if not c.get('recordedReading')]

        chosen = None
        reason = None

        # 1. Exact Shtooka reading match (including slash-listed reading variants)
        for c in tagged:
            if norm_reading(c['recordedReading']) in rd_variants:
                chosen, reason = c, 'exact_shtooka_reading'
                break

        # 2. Documented initial 一/不 sandhi match
        if not chosen:
            for c in tagged:
                if any(sandhi_matches(hw, c['recordedReading'], rv) for rv in rd_variants):
                    chosen, reason = c, 'sandhi_shtooka_reading'
                    break

        # 3. Neutral-tone vs full-tone notation only (multi-character words)
        if not chosen and len(hw) > 1:
            for c in tagged:
                if any(is_neutral_diff(c['recordedReading'], rv) for rv in rd_variants):
                    chosen, reason = c, 'neutral_tone_shtooka_reading'
                    break

        # 4. Untagged Congcong / Wikimedia Lingua Libre for unambiguous headwords
        if not chosen and untagged and not tagged:
            if headword_counts[hw] == 1 and (len(hw) > 1 or hw in VERIFIED_SINGLE_CHAR_MONOPHONES):
                chosen, reason = untagged[0], 'untagged_unique_word'

        if chosen:
            selected.append({
                'entryId': row['entryId'],
                'hskLevel': row['hskLevel'],
                'hskIndex': row['hskIndex'],
                'headword': hw,
                'reading': row['reading'],
                'clipId': chosen['clipId'],
                'matchReason': reason,
            })
        else:
            held.append({
                **row,
                'holdReason': 'polyphone_or_tone_mismatch',
                'taggedReadings': [c.get('recordedReading') for c in tagged],
            })

    return selected, held


def build_attachment(pointer: dict, clip: dict) -> dict:
    url = pointer.get('url') or pointer.get('cdnUrl')
    if not url:
        raise ValueError(f"Missing CDN URL in pointer for {clip['clipId']}")
    att = {
        'url': url,
        'recordingKind': 'word',
        'source': SOURCE_LABELS.get(clip['sourceId'], clip['sourceId']),
        'speaker': clean_speaker(clip.get('speaker')),
        'license': clip.get('license') or 'CC BY-SA 4.0',
    }
    if clip.get('licenseUrl'):
        att['licenseUrl'] = clip['licenseUrl']
    return att


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--package', type=Path)
    parser.add_argument('--upload', action='store_true')
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--report', type=Path, default=REPORT)
    args = parser.parse_args()

    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    vocabulary = vocabulary_store.read_vocabulary()

    if args.package:
        verified = verify_package(args.package, manifest)
        print(f'Verified {verified} clips in {args.package}', flush=True)

    selected, held = screen_entries(vocabulary, manifest)
    all_uploads = load_existing_uploads()
    v3_uploads = json.loads(UPLOADS.read_text(encoding='utf-8')) if UPLOADS.exists() else {}

    if args.upload:
        if not args.package:
            parser.error('--upload requires --package')
        to_upload = []
        seen_blobs = set()
        for row in selected:
            clip = manifest['clips'][row['clipId']]
            blob = clip['gitBlob']
            if blob not in all_uploads and blob not in seen_blobs:
                seen_blobs.add(blob)
                to_upload.append(clip)
        print(f'Uploading {len(to_upload)} new clips to CDN...', flush=True)
        for i, clip in enumerate(to_upload, 1):
            src_path = args.package / clip['archivePath']
            ext = src_path.suffix.lower() or '.mp3'
            fname = f"missing-v3-{clip['sha256'][:16]}{ext}"
            out = subprocess.run(
                ['lovable-assets', 'create', '--file', str(src_path), '--filename', fname],
                check=True, capture_output=True, text=True,
            )
            pointer = json.loads(out.stdout)
            v3_uploads[clip['gitBlob']] = pointer
            all_uploads[clip['gitBlob']] = pointer
            if i % 20 == 0 or i == len(to_upload):
                UPLOADS.write_text(json.dumps(v3_uploads, indent=2) + '\n', encoding='utf-8')
                print(f'uploaded {i}/{len(to_upload)}', flush=True)
        UPLOADS.write_text(json.dumps(v3_uploads, indent=2) + '\n', encoding='utf-8')

    data = copy.deepcopy(vocabulary)
    by_id = {e['id']: e for e in data['entries']}
    pending = []
    attached = 0
    reused = 0
    by_level = Counter()
    by_reason = Counter()

    for row in selected:
        clip = manifest['clips'][row['clipId']]
        pointer = all_uploads.get(clip['gitBlob'])
        if not pointer:
            pending.append(row['entryId'])
            continue
        if clip['gitBlob'] not in v3_uploads:
            reused += 1
        att = build_attachment(pointer, clip)
        entry = by_id[row['entryId']]
        existing = entry.get('audio')
        if existing and existing.get('url') != att['url']:
            raise ValueError(f"Refusing to replace existing audio on {row['entryId']}")
        if existing != att:
            entry['audio'] = att
            attached += 1
            by_level[str(row['hskLevel'])] += 1
            by_reason[row['matchReason']] += 1

    if args.write:
        if pending:
            raise ValueError(f'Refusing partial import: {len(pending)} pending uploads')
        vocabulary_store.write_vocabulary(data)

    summary = {
        'mode': 'write' if args.write else 'audit-only',
        'totalPackageEntries': len(manifest['entries']),
        'selected': len(selected),
        'held': len(held),
        'attached': attached,
        'reusedExisting': reused,
        'pendingUploads': len(pending),
        'attachedByLevel': dict(sorted(by_level.items())),
        'attachedByReason': dict(sorted(by_reason.items())),
    }
    args.report.write_text(
        json.dumps({**summary, 'selectedRows': selected, 'heldRows': held}, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    print(json.dumps(summary, indent=2))


if __name__ == '__main__':
    main()