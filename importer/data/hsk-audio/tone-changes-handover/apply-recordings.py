"""Run from the extracted handover; upload originals, then attach source-matched clips.

Only the two metadata-attested exact-reading clips are eligible. Other clips stay
held for listening review even when uploaded. This helper never edits pinyin,
tokens, meanings, identities, examples or existing different recordings.
"""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

PACKAGE = Path(__file__).resolve().parent


def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def validate_pointer(pointer, clip, project):
    if (pointer.get('project_id') != project or pointer.get('size') != clip['bytes']
            or pointer.get('content_type') != clip['mimeType']
            or not re.fullmatch(r'/__l5e/assets-v1/[0-9a-f-]{36}/[^/]+\.(?:mp3|wav)', pointer.get('url', ''))):
        raise ValueError('Upload pointer project/size/media type/URL differs: '+clip['recordedHeadword'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--uploads', type=Path, default=PACKAGE / 'uploads')
    parser.add_argument('--upload', action='store_true')
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    handover = load(PACKAGE / 'handover.json')
    clips = {c['clipId']: c for c in handover['recordings']}
    # Validate all original files and exact application tuples before any upload
    # or mutation. Original sources/media are byte-bound, never newline-normalized.
    for path, bound in load(PACKAGE / 'checksums.json')['files'].items():
        raw = (PACKAGE / path).read_bytes()
        if len(raw) != bound['bytes'] or hashlib.sha256(raw).hexdigest() != bound['sha256']:
            raise ValueError('Package file changed: '+path)
    sys.path.insert(0, str(args.repo.resolve() / 'scripts'))
    import vocabulary_store
    vocabulary_path = args.repo.resolve() / 'src/data/vocabulary'
    vocabulary = vocabulary_store.read_vocabulary(vocabulary_path)
    by_id = {entry['id']: entry for entry in vocabulary['entries']}
    pointers = {}
    for cid, clip in clips.items():
        path = args.uploads / (cid+'.json')
        if path.exists():
            pointers[cid] = load(path)
            validate_pointer(pointers[cid], clip, handover['projectId'])
    for row in handover['entries']:
        entry = by_id.get(row['entryId'])
        if entry is None or any(entry.get(k) != v for k, v in row['expectedEntry'].items() if k != 'audio'):
            raise ValueError('Exact vocabulary tuple changed: '+row['entryId'])
        if entry.get('audio') is not None:
            clip = clips.get(row['clipId'])
            pointer = pointers.get(row['clipId'])
            expected = ({**row['attachmentTemplate'], 'url': pointer['url']}
                        if row['status'] == 'source-reading-match-awaiting-upload' and pointer else None)
            if entry['audio'] != expected:
                raise ValueError('A different recording is already attached: '+row['entryId'])
    if args.upload:
        executable = shutil.which('lovable-assets')
        if not executable:
            raise ValueError('lovable-assets is unavailable; no uploads attempted')
        args.uploads.mkdir(parents=True, exist_ok=True)
        for cid, clip in clips.items():
            if cid in pointers:
                continue
            result = subprocess.run([executable, 'create', '--file', str(PACKAGE / clip['archivePath']),
                                     '--filename', Path(clip['archivePath']).name],
                                    check=True, capture_output=True, text=True)
            pointer = json.loads(result.stdout)
            validate_pointer(pointer, clip, handover['projectId'])
            (args.uploads / (cid+'.json')).write_text(json.dumps(pointer, indent=2)+'\n', encoding='utf-8')
            pointers[cid] = pointer
    pending = []
    for row in handover['entries']:
        if row['status'] != 'source-reading-match-awaiting-upload':
            continue
        pointer = pointers.get(row['clipId'])
        if pointer is None:
            print('Pending upload: '+row['expectedEntry']['simplified'])
            continue
        attachment = {**copy.deepcopy(row['attachmentTemplate']), 'url': pointer['url']}
        entry = by_id[row['entryId']]
        if entry.get('audio') != attachment:
            pending.append((entry, attachment))
    if args.write:
        # Retain exact archive/source bindings and returned CDN pointers so a
        # future reimport can reproduce the attachments without uploading again.
        target = args.repo.resolve() / 'importer/data/hsk-audio/tone-changes-handover'
        target.mkdir(parents=True, exist_ok=True)
        for name in ['handover.json', 'checksums.json', 'README.md', 'apply-recordings.py']:
            shutil.copy2(PACKAGE / name, target / name)
        for source in (PACKAGE / 'sources').iterdir():
            (target / 'sources').mkdir(exist_ok=True)
            shutil.copy2(source, target / 'sources' / source.name)
        (target / 'uploads.json').write_text(json.dumps(pointers, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
        for entry, attachment in pending:
            entry['audio'] = attachment
        if pending:
            vocabulary_store.write_vocabulary(vocabulary, vocabulary_path)
    print(json.dumps({'mode': 'write' if args.write else 'audit', 'changed' if args.write else 'wouldChange': len(pending),
                      'sourceMatchedEntries': 2, 'heldListeningEntries': 4, 'noConfirmedSourceEntries': 16}, ensure_ascii=False))


if __name__ == '__main__':
    main()
