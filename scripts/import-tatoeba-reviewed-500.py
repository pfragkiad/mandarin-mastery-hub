"""Publish the application-checked Pass subset of the returned 500-row AI review.

Chinese and direct English remain exact Tatoeba text. Returned pinyin is checked
against the application-review binding; two explicit annotation corrections stay
separate from the preserved review. Flagged rows/rewrites remain offline.
"""
import argparse
import copy
import csv
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess

from vocabulary_store import read_vocabulary, write_vocabulary

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'importer/data/tatoeba/word-review'
APPLICATION = INPUT / 'review-500-application.json'
FOLDER = ROOT / 'reports/tatoeba-word-review/review-500'
REVIEW = FOLDER / 'reviews/v2-secondary-review/review.tsv'
REPORT = FOLDER / 'import.json'
spec = importlib.util.spec_from_file_location('handoff_500', ROOT / 'scripts/export-tatoeba-review-500.py')
handoff = importlib.util.module_from_spec(spec)
spec.loader.exec_module(handoff)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')


def load_inputs():
    outputs, _ = handoff.generate()
    baseline = {r['id']: r for r in csv.DictReader(io.StringIO(outputs[FOLDER / 'review.tsv'].decode()), delimiter='\t')}
    raw = REVIEW.read_bytes()
    application = json.loads(APPLICATION.read_bytes())
    if application['reviewPath'] != REVIEW.relative_to(ROOT).as_posix() or sha(raw) != application['reviewSha256']:
        raise ValueError('Changed returned review/application binding')
    reviewed = list(csv.DictReader(io.StringIO(raw.decode()), delimiter='\t'))
    if len(reviewed) != 500 or len({r['id'] for r in reviewed}) != 500 or {r['id'] for r in reviewed} != set(baseline):
        raise ValueError('Incomplete returned review IDs')
    for row in reviewed:
        if any(row[k] != baseline[row['id']][k] for k in row if not k.startswith('reviewer_')):
            raise ValueError('Changed source or target in returned review')
    passes = {r['id']: r for r in reviewed if r['reviewer_status'] == 'Pass'}
    if set(passes) != set(application['decisions']):
        raise ValueError('Application check must cover the exact returned Pass set')
    for identity, row in passes.items():
        decision = application['decisions'][identity]
        if decision['entry_id'] != row['entry_id'] or decision['binding_sha256'] != row['binding_sha256'] or decision['status'] != 'Pass':
            raise ValueError('Changed application target/source identity')
        if decision['returned_pinyin'] != row['reviewer_proposed_pinyin'] or not decision['pinyin'].strip():
            raise ValueError('Changed or missing application pinyin')
        if any(row['reviewer_proposed_' + field] and row['reviewer_proposed_' + field] != row[original] for field, original in [('sentence', 'sentence'), ('translation', 'translation')]):
            raise ValueError('Cannot publish a Chinese/English rewrite as unchanged Tatoeba')
    pools, _ = handoff.load_pools()
    candidates = {r['candidate']['id']: r['candidate'] for r in pools}
    return reviewed, application, candidates


def examples(reviewed, application, candidates):
    payload = [{'id': row['id'], 'text': row['sentence'], 'pinyin': application['decisions'][row['id']]['pinyin']}
               for row in reviewed if row['reviewer_status'] == 'Pass']
    result = subprocess.run(['node', str(ROOT / 'scripts/align-tatoeba-word-examples.mjs'), '--allow-unpaired'],
                            input=json.dumps(payload, ensure_ascii=False).encode(), capture_output=True, cwd=ROOT, check=False)
    if result.returncode:
        raise ValueError(result.stderr.decode('utf-8'))
    tokens = json.loads(result.stdout)
    output = {}
    for row in reviewed:
        if row['reviewer_status'] != 'Pass':
            continue
        d, c = application['decisions'][row['id']], candidates[row['id']]
        conversational = d['spoken_suitability'] in {'everyday_conversation', 'context_dependent'}
        source_ref = lambda value: {'id': value['id'], 'author': value['contributor'], 'url': value['url']}
        output[row['id']] = {'id': row['id'], 'simplified': row['sentence'], 'english': row['translation'],
            'pinyinDisplay': d['pinyin'], 'tokens': tokens[row['id']], 'notes': 'Tatoeba contributors (CC BY 2.0 FR).', 'audio': None,
            'source': {'sourceName': 'Tatoeba', 'sourceVersion': '2026-11-21', 'sourceId': row['chinese_source_id']},
            'style': 'conversational' if conversational else 'written', 'register': 'neutral_spoken' if conversational else 'plain_written',
            'linguisticSource': 'tatoeba', 'provenance': 'selected_corpus_example', 'reviewStatus': 'ai_review_pass',
            'sourceReference': {'chinese': source_ref(c['chinese']), 'english': source_ref(c['english']), 'license': 'CC BY 2.0 FR',
                'license_url': 'https://creativecommons.org/licenses/by/2.0/fr/', 'snapshot_manifest': 'importer/data/tatoeba/manifest.json',
                'source_pinyin': [t for t in c['chinese']['transcriptions'] if t['script'] == 'Latn'],
                'review': {'kind': 'ai', 'status': 'Pass', 'batch': 'review-500', 'version': 'v2-secondary-review',
                    'evidence': REVIEW.relative_to(ROOT).as_posix(), 'evidenceSha256': sha(REVIEW.read_bytes()),
                    'applicationEvidence': APPLICATION.relative_to(ROOT).as_posix(), 'applicationEvidenceSha256': sha(APPLICATION.read_bytes()),
                    'bindingSha256': row['binding_sha256'], 'spokenSuitability': d['spoken_suitability'], 'spokenOriginVerified': False,
                    'pinyin': 'Application-checked returned AI transcription; raw source transcription retained separately',
                    'tokenAlignment': 'paired' if tokens[row['id']] else 'unavailable; whole text/pinyin retained without guessed character bindings'}}}
    return output


def apply(data, planned, reviewed, candidates):
    data = copy.deepcopy(data)
    entries = {e['id']: e for e in data['entries']}
    for row in reviewed:
        identity = row['id']
        if identity not in planned:
            if any(ex['id'] == identity for e in data['entries'] for ex in e['examples']):
                raise ValueError('A held review-500 example is present in runtime')
            continue
        candidate = candidates[identity]
        entry = entries[candidate['entry_id']]
        if any(entry.get(k) != v for k, v in candidate['target'].items()):
            raise ValueError('Changed target context before publication')
        current = next((x for x in entry['examples'] if x['id'] == identity), None)
        if current:
            if any(current.get(k) != v for k, v in planned[identity].items() if k != 'audio'):
                raise ValueError('Changed imported example; refusing to overwrite')
        else:
            if any(x['simplified'] == planned[identity]['simplified'] for x in entry['examples']):
                raise ValueError('Would duplicate an existing source sentence')
            entry['examples'].append(copy.deepcopy(planned[identity]))
    return data


def generate(data):
    reviewed, application, candidates = load_inputs()
    planned = examples(reviewed, application, candidates)
    updated = apply(data, planned, reviewed, candidates)
    corrections = [{'id': identity, 'entry_id': d['entry_id'], 'returnedPinyin': d['returned_pinyin'], 'appliedPinyin': d['pinyin'], 'notes': d['notes']}
                   for identity, d in application['decisions'].items() if d['returned_pinyin'] != d['pinyin']]
    audit = {'schemaVersion': 1, 'date': application['date'], 'reviewedRows': len(reviewed), 'accepted': len(planned),
        'acceptedIds': list(planned), 'heldRows': [{'id': r['id'], 'entry_id': r['entry_id'], 'status': r['reviewer_status']} for r in reviewed if r['reviewer_status'] != 'Pass'],
        'pinyinAnnotationCorrections': corrections, 'unpairedTokenIds': [identity for identity, e in planned.items() if not e['tokens']],
        'runtimeTatoebaExamples': sum(x.get('linguisticSource') == 'tatoeba' for e in updated['entries'] for x in e['examples']),
        'sourceChineseAndEnglishUnchanged': True, 'newRecordings': 0, 'frontendChanges': False,
        'inputsSha256': {p.relative_to(ROOT).as_posix(): sha(p.read_bytes()) for p in (REVIEW, APPLICATION)},
        'scope': 'Only returned Pass rows after application review; exact target/source identities, original Chinese/English, reviewed pinyin annotations; held rows and rewrites stay offline.'}
    return updated, encoded(audit), audit


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = parser.parse_args()
    current = read_vocabulary()
    updated, raw, audit = generate(current)
    if args.write:
        write_vocabulary(updated)
        REPORT.write_bytes(raw)
    elif current != updated or not REPORT.exists() or REPORT.read_bytes() != raw:
        raise SystemExit('Stale reviewed-500 publication or audit')
    print(f"{'Imported' if args.write else 'Verified'} {audit['accepted']} application-checked Pass examples; {len(audit['heldRows'])} held; {audit['runtimeTatoebaExamples']} total Tatoeba vocabulary examples")
