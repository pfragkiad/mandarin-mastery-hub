#!/usr/bin/env python3
"""Prefer existing Yue Tan single-character word recordings for exact chart sounds.

Source-index checks and separately bound owner listening observations remain
distinct. Original syllable recordings remain in audio.json. No media is rewritten
or uploaded; --verify-reviewed-audio rechecks the exact upstream review bytes.
Run with --write after vocabulary/audio imports, or --check to verify the handoff.
--write applies the exact reviewed pinyin/token/audio fields to actual vocabulary
parts before generating reports. Raw source tuples stay in the application review.
"""
import argparse
import bz2
import copy
import hashlib
import json
from pathlib import Path
import re
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET

import vocabulary_store

ROOT = Path(__file__).resolve().parent.parent
OUT = 'src/data/pinyin/preferred-audio.json'
REPORT = 'reports/pinyin-preferred-audio.json'
SOURCE = 'audio-cmn / Shtooka (cmn-caen-tan) / Yue Tan'
LICENSE = 'CC BY-SA 3.0 US'
INDEX = 'importer/data/hsk-audio/cmn-caen-tan-index.xml.bz2'
NOTICE = 'importer/data/hsk-audio/cmn-caen-tan-readme.txt'
REVIEW = 'importer/data/hsk-audio/pinyin-listening-review.json'
WORD_REVIEW = 'importer/data/hsk-audio/pinyin-word-listening-review.json'
WORD_REPORT = 'reports/pinyin-word-listening-review.json'
COVERAGE_REVIEW = 'importer/data/hsk-audio/pinyin-reading-coverage-review.json'
COVERAGE_REPORT = 'reports/pinyin-reading-coverage-review.json'
APPLICATION_REVIEW = 'importer/data/hsk-audio/pinyin-application-review.json'
APPLICATION_REPORT = 'reports/pinyin-application-review.json'
TONE_CHANGE_REVIEW = 'importer/data/hsk-audio/tone-changes-handover/listening-review.json'
SOURCE_AUDIO_BASE = 'https://fsi-languages.yojik.eu/audiocollections/detailled/cmn-caen-tan/mp3/'
PINNED = {
    INDEX: '59052c11fcdfd0f0f21fcaf9618371f269f4a0228eaed920c3923e827f8d81a6',
    NOTICE: '11584998323723287f6922af24006a794efcb02d0fc1ded75e9c6589e18ff95b',
}


def read(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def sound_id(reading):
    """Parse one recorded pinyin syllable; never derive readings from its glyph."""
    base, tone = '', None
    for char in unicodedata.normalize('NFD', reading.lower()):
        if char in '\u0304\u0301\u030c\u0300':
            if tone is not None:
                return None
            tone = '\u0304\u0301\u030c\u0300'.index(char) + 1
        else:
            base += char
    base = unicodedata.normalize('NFC', base)
    base = re.sub(r'^([jqxy])ü', r'\1u', base)
    if not re.fullmatch('[a-zü]+', base) or tone is None:
        return None  # Neutral recordings keep their separate existing source policy.
    return f'{base}{tone}'


def reviewed_recordings(document, words, source_words, *, single_character=True):
    """Bind each owner's source observation to its unchanged exact runtime tuple.

    A source observation can settle a mislabeled source reading, but cannot move
    to another word, clip, licence or source row after a vocabulary reimport.
    """
    assert document['schemaVersion'] == 1 and document['reviewer'] == 'owner', 'Unexpected review authority'
    assert document['sourceIndex'] == {'path': INDEX, 'sha256': PINNED[INDEX]}, 'Review source index changed'
    by_id = {word['id']: word for word in words}
    reviews = {}
    for row in document['reviews']:
        entry = by_id.get(row['entryId'])
        assert entry is not None, f"Reviewed entry missing: {row['entryId']}"
        assert (entry['simplified'], entry['pinyinDisplay']) == (row['word'], row['expectedReading']), 'Reviewed word/reading changed'
        assert entry['entryKind'] == 'word', 'Review is not a vocabulary word'
        if single_character:
            assert len(row['word']) == 1, 'Word recording cannot become a single chart sound'
        else:
            assert len(row['word']) > 1, 'Compound review needs a whole word'
            assert row['reviewDecision'] == 'retain-as-valid-variant', 'Unexpected word-review decision'
            assert row['dictionaryEvidence'] and all(e.get('url', '').startswith('https://') and e.get('reading') for e in row['dictionaryEvidence']), 'Word variants need individually scoped dictionary evidence'
        audio = entry.get('audio') or {}
        assert {k: audio.get(k) for k in ('url', 'source', 'license', 'recordingKind')} == row['attachment'], 'Reviewed attachment changed'
        assert row['attachment']['source'] == SOURCE and row['attachment']['license'] == LICENSE, 'Reviewed source/licence changed'
        assert row['sourceFiles'] == source_words.get(row['word'], []), 'Reviewed source labels/files changed'
        assert len(row['sourceFiles']) == 1, 'Listening review must name one exact source file'
        media = row['reviewedMedia']
        assert media['url'] == SOURCE_AUDIO_BASE + row['sourceFiles'][0]['file'], 'Reviewed media URL changed'
        assert media['bytes'] > 0 and re.fullmatch('[0-9a-f]{64}', media['sha256']), 'Missing exact reviewed-media checksum'
        assert row['entryId'] not in reviews, 'Duplicate listening review'
        reviews[row['entryId']] = row
    return reviews


def verify_reviewed_audio(document):
    """Checksums apply to original response bytes, without text/newline conversion."""
    for row in document['reviews']:
        media = row['reviewedMedia']
        request = urllib.request.Request(media['url'], headers={'User-Agent': 'MandarinMasteryRecordingReview/1.0'})
        with urllib.request.urlopen(request, timeout=30) as response:
            data = response.read()
        assert len(data) == media['bytes'] and hashlib.sha256(data).hexdigest() == media['sha256'], f"Reviewed media changed: {media['url']}"


def reviewed_tone_change_attachments(document):
    """Resolve newly approved whole-word clips from the unchanged upload handover.

    The three owner observations cover four exact records, not new meanings or
    chart syllables. Original archive/source bytes and returned CDN pointers stay
    pinned; repository JSON parsing never normalizes glyphs, tones or senses.
    """
    assert document['schemaVersion'] == 1 and document['reviewer'] == 'owner', 'Unexpected tone-change review authority'
    folder = Path(TONE_CHANGE_REVIEW).parent
    for path, digest in document['pinnedInputs'].items():
        assert hashlib.sha256((ROOT / path).read_bytes()).hexdigest() == digest, f'Reviewed handover changed: {path}'
    handover = read(folder / 'handover.json')
    uploads = read(folder / 'uploads.json')
    # Original archive inventory includes offline media. Those exact responses
    # are checked separately by --verify-reviewed-audio, never committed here.
    for path, binding in read(folder / 'checksums.json')['files'].items():
        if path.startswith('recordings/'):
            continue
        raw = (ROOT / folder / path).read_bytes()
        assert len(raw) == binding['bytes'] and hashlib.sha256(raw).hexdigest() == binding['sha256'], f'Original handover source changed: {path}'
    clips = {c['clipId']: c for c in handover['recordings']}
    expected = {e['entryId']: e for e in handover['entries']}
    key = lambda text: ''.join(unicodedata.normalize('NFC', text).lower().split())
    attachments = {}
    for row in document['reviews']:
        clip = clips[row['clipId']]
        assert row['word'] == clip['recordedHeadword'], 'Reviewed headword changed'
        assert row['reviewedMedia'] == {'url': clip['sourceUrl'].split('?')[0], 'bytes': clip['bytes'], 'sha256': clip['sha256']}, 'Reviewed media binding changed'
        assert row['decision'] == 'approve-exact-reading' and key(row['observedReading']).endswith('yī'), 'Unapproved recording reading'
        assert set(row['entryIds']) == {e['entryId'] for e in handover['entries'] if e['clipId'] == row['clipId']}, 'Reviewed entry scope changed'
        pointer = uploads[row['clipId']]
        assert pointer['project_id'] == handover['projectId'] and pointer['size'] == clip['bytes'] and pointer['content_type'] == clip['mimeType'], 'Uploaded asset metadata changed'
        assert re.fullmatch(r'/__l5e/assets-v1/[0-9a-f-]{36}/[^/]+\.(?:mp3|wav)', pointer['url']), 'Invalid reviewed CDN pointer'
        for eid in row['entryIds']:
            assert eid not in attachments, 'Duplicate reviewed tone-change entry'
            original = expected[eid]['expectedEntry']
            assert original['audio'] is None and key(original['pinyinDisplay']) == key(row['observedReading']), 'Reviewed reading differs from the original entry'
            attachments[eid] = {'original': original, 'audio': {
                'url': pointer['url'], 'source': clip['source'], 'speaker': clip['speaker'],
                'license': clip['license'], 'licenseUrl': clip['licenseUrl'],
                'recordingKind': 'word', 'reading': original['pinyinDisplay'],
            }}
    return attachments


def application_review(document, words):
    """Accept only exact recorded-or-reviewed states and retain the raw import view.

    This layer owns display pinyin, word-context tokens and recording bindings.
    Earlier source checks still see their archived exact original tuples.
    """
    assert document['schemaVersion'] == 1 and document['reviewer'] == 'owner', 'Unexpected application review'
    rows = {r['entryId']: r for r in document['rows']}
    assert len(rows) == len(document['rows']), 'Duplicate reviewed application entry'
    new_attachments = reviewed_tone_change_attachments(read(TONE_CHANGE_REVIEW))
    assert {eid for eid, row in rows.items() if row.get('recordingReview') == TONE_CHANGE_REVIEW} == set(new_attachments), 'Tone-change application scope changed'
    originals, states, found = [], [], set()
    for word in words:
        row = rows.get(word['id'])
        if row is None:
            originals.append(word)
            continue
        found.add(word['id'])
        recorded, applied = row['recordedEntry'], row['applied']
        assert set(applied) == {'pinyinDisplay', 'tokens', 'audio'}, 'Unexpected owned application field'
        assert {k: word[k] for k in ('id', 'simplified', 'entryKind', 'meanings')} == {k: recorded[k] for k in ('id', 'simplified', 'entryKind', 'meanings')}, 'Reviewed record/sense changed'
        before = {k: recorded[k] for k in applied}
        current = {k: word[k] for k in applied}
        intermediate = {**before, 'audio': applied['audio']}
        assert current in (before, applied, intermediate), 'Reviewed data changed; do not overwrite a new edit/recording'
        if applied['audio'] is not None:
            if recorded['audio'] is None:
                binding = new_attachments.get(word['id'])
                assert binding is not None and row.get('recordingReview') == TONE_CHANGE_REVIEW, 'New recording needs an exact owner review'
                assert recorded == {k: binding['original'][k] for k in recorded}, 'Reviewed original tuple changed'
                assert all(word.get(k) == v for k, v in binding['original'].items() if k != 'audio'), 'Reviewed tone-change entry changed'
                assert applied['audio'] == binding['audio'], 'Reviewed recording was substituted'
            else:
                assert applied['audio'] == {**recorded['audio'], 'reading': row['observedReading']}, 'Recording was substituted without evidence'
            assert row['observedReading'] in [s.strip() for s in applied['pinyinDisplay'].split('/')], 'Recorded reading must be an explicit displayed alternative'
        originals.append({**word, **recorded})
        states.append({'entryId': word['id'], 'word': word['simplified'], 'observedReading': row['observedReading'],
                       'before': before, 'applied': applied, 'state': 'applied' if current == applied else 'pending'})
    assert found == set(rows), 'Reviewed application entry missing'
    return originals, {'sourceReview': APPLICATION_REVIEW, 'entries': states,
                       'pendingChanges': [r['entryId'] for r in states if r['state'] == 'pending']}


def reviewed_reading_coverage(document, words, source_words):
    """Keep a reviewed clip on its exact reading and archive mismatching bindings.

    Only the original attachment or its explicitly applied null state is accepted.
    A new recording, changed lexical sense or changed source must be reviewed again.
    No reading/meaning is inferred from the glyph or an alternative pronunciation.
    """
    assert document['schemaVersion'] == 1 and document['reviewer'] == 'owner', 'Unexpected review authority'
    assert document['sourceIndex'] == {'path': INDEX, 'sha256': PINNED[INDEX]}, 'Review source index changed'
    by_id = {word['id']: word for word in words}
    manifest = read('importer/data/missing-audio/v3/manifest.json')
    clips = list(manifest['clips'].values()) if isinstance(manifest['clips'], dict) else manifest['clips']
    results, seen = [], set()
    for row in document['reviews']:
        assert row['sourceFiles'] == source_words.get(row['word'], []), 'Reviewed source labels/files changed'
        media = row['reviewedMedia']
        if media['url'].startswith(SOURCE_AUDIO_BASE):
            assert len(row['sourceFiles']) == 1 and media['url'] == SOURCE_AUDIO_BASE + row['sourceFiles'][0]['file'], 'Reviewed mirror clip changed'
        else:
            assert any(c['sourceId'] == 'shtooka-cmn-caen-tan' and c['term'] == row['word']
                       and c['url'] == media['url'] and c['sha256'] == media['sha256'] and c['bytes'] == media['bytes']
                       for c in clips), 'Reviewed clip no longer matches the original source manifest'
        assert media['bytes'] > 0 and re.fullmatch('[0-9a-f]{64}', media['sha256']), 'Missing exact reviewed-media checksum'
        for binding in row['bindings']:
            eid = binding['entryId']
            assert eid not in seen, 'Duplicate reviewed reading binding'
            seen.add(eid)
            entry = by_id.get(eid)
            assert entry is not None and entry['entryKind'] == 'word', 'Reviewed word missing'
            assert (entry['simplified'], entry['pinyinDisplay'], entry['meanings']) == (row['word'], binding['reading'], binding['meanings']), 'Reviewed lexical tuple changed'
            alternatives = [r.strip() for r in binding['reading'].split('/')]
            covered = row['observedReading'] in alternatives
            variant = binding['action'] == 'retain-as-reviewed-variant'
            if variant:
                # A listening observation alone cannot add a lexical variant.
                # Bind dictionary-supported alternatives to the same exact sense
                # and to the explicit application patch, retaining the import.
                evidence = row.get('dictionaryEvidence', [])
                assert evidence and all(e.get('url', '').startswith('https://') and e.get('reading') and e.get('scope') for e in evidence), 'Reviewed variants need scoped dictionary evidence'
                application = next((r for r in read(APPLICATION_REVIEW)['rows'] if r['entryId'] == eid), None)
                assert application is not None and application['observedReading'] == row['observedReading'], 'Variant application binding missing'
                assert application['recordedEntry'] == {k: entry[k] for k in application['recordedEntry']}, 'Variant original tuple changed'
                applied_alternatives = [r.strip() for r in application['applied']['pinyinDisplay'].split('/')]
                assert row['observedReading'] in applied_alternatives and set(alternatives) <= set(applied_alternatives), 'Reviewed variant must retain the original reading'
                covered = True
            else:
                assert binding['action'] == ('retain' if covered else 'set-aside-for-reading'), 'Review action does not match the observed exact reading'
            if len(alternatives) > 1:
                assert binding['unverifiedReadings'] == [r for r in alternatives if r != row['observedReading']], 'Other readings are not covered by this clip'
            original = binding['originalAudio']
            assert original.get('license') == LICENSE and original.get('recordingKind') == 'word', 'Reviewed attachment metadata changed'
            assert original.get('source') == SOURCE or (original.get('source') == 'Shtooka cmn-caen-tan' and original.get('speaker') == 'Yue Tan'), 'Reviewed collection identity changed'
            assert re.fullmatch(r'/__l5e/assets-v1/[0-9a-f-]{36}/[^/]+\.mp3', original['url']), 'Invalid original CDN pointer'
            current = entry.get('audio')
            assert current == original or (not covered and current is None), 'Reviewed recording changed; do not overwrite a new attachment'
            results.append({'word': row['word'], 'observedReading': row['observedReading'],
                            'sourceFiles': row['sourceFiles'], 'reviewedMedia': media, **binding,
                            'state': 'retained' if covered else ('pending' if current is not None else 'set-aside')})
    return {'sourceReview': COVERAGE_REVIEW, 'reviewer': document['reviewer'], 'reviewedAt': document['reviewedAt'],
            'scope': document['scope'], 'bindings': results,
            'pendingChanges': [r['entryId'] for r in results if r['state'] == 'pending']}


def build():
    for path, digest in PINNED.items():
        assert hashlib.sha256((ROOT / path).read_bytes()).hexdigest() == digest, path
    index = ET.fromstring(bz2.decompress((ROOT / INDEX).read_bytes()))
    assert index.find('group').get('swac_coll_copyright') == '(c) 2009 Yue Tan'
    source_words = {}
    for file in index.findall('.//file'):
        tag = file.find('tag')
        if tag is not None:
            source_words.setdefault(tag.get('swac_text'), []).append({
                'reading': tag.get('swac_pron_phon'), 'file': file.get('path'),
            })
    inventory = {f"{s['base']}{t}" for s in read('src/data/pinyin/inventory.json')['syllables']
                 for t in s['tones'] if t != 5}
    original = read('src/data/pinyin/audio.json')['recordings']
    current_words = vocabulary_store.read_vocabulary()['entries']
    words, application_report = application_review(read(APPLICATION_REVIEW), current_words)
    coverage_report = reviewed_reading_coverage(read(COVERAGE_REVIEW), words, source_words)
    current_by_id = {word['id']: word for word in current_words}
    for binding in coverage_report['bindings']:
        if binding['action'] == 'set-aside-for-reading':
            binding['state'] = 'set-aside' if current_by_id[binding['entryId']]['audio'] is None else 'pending'
    coverage_report['pendingChanges'] = [r['entryId'] for r in coverage_report['bindings'] if r['state'] == 'pending']
    review_document = read(REVIEW)
    reviews = reviewed_recordings(review_document, words, source_words)
    # Whole-word observations are audited separately. They never enter the
    # single-syllable selector or change the vocabulary's imported readings.
    word_review_document = read(WORD_REVIEW)
    word_reviews = reviewed_recordings(word_review_document, words, source_words, single_character=False)
    # Lowest recorded HSK index, then unchanged vocabulary order: repeatable without
    # inferring word frequency or silently merging homophones' lexical identities.
    words = sorted(words, key=lambda e: (e.get('hsk_index') is None, e.get('hsk_index') or 0))
    candidates, excluded = {}, []
    for word in words:
        audio = word.get('audio') or {}
        if word.get('entryKind') != 'word' or len(word['simplified']) != 1 or audio.get('source') != SOURCE:
            continue
        reading, glyph = word['pinyinDisplay'], word['simplified']
        sid = sound_id(reading)
        if sid is None:
            continue
        sources = source_words.get(glyph, [])
        review = reviews.get(word['id'])
        approved = review is not None and sound_id(review['observedReading']) == sid
        reason = None
        if sid not in inventory or sid not in original:
            reason = 'not-an-attested-recorded-chart-sound'
        elif audio.get('license') != LICENSE or audio.get('recordingKind') != 'word':
            reason = 'attachment-source-metadata-mismatch'
        elif not re.fullmatch(r'/__l5e/assets-v1/[0-9a-f-]{36}/[^/]+\.mp3', audio.get('url', '')):
            reason = 'not-an-existing-project-cdn-recording'
        elif review is not None and not approved:
            reason = 'owner-listening-confirmed-reading-mismatch'
        elif not approved and (not sources or any(sound_id(s['reading'] or '') != sid for s in sources)):
            # A matching headword alone cannot select one of several source readings.
            reason = 'source-reading-mismatch-or-ambiguity'
        item = {'word': glyph, 'reading': reading, 'entryId': word['id'], 'hskIndex': word.get('hsk_index'),
                'url': audio.get('url'), 'source': SOURCE, 'license': LICENSE,
                'recordingKind': 'word', 'speaker': 'Yue Tan', 'sourceFiles': sources}
        if review is not None:
            item['listeningReview'] = {'reviewer': review_document['reviewer'], 'reviewedAt': review_document['reviewedAt'],
                                       'observedReading': review['observedReading'], 'matchesExpectedReading': approved,
                                       'reviewedMedia': review['reviewedMedia'], 'scope': review_document['scope']}
        if reason:
            excluded.append({'soundId': sid, 'reason': reason, **item})
        else:
            candidates.setdefault(sid, []).append(item)
    # Never publish a clip that the current data assigns to incompatible sounds.
    url_sounds = {}
    for sid, rows in candidates.items():
        for row in rows:
            url_sounds.setdefault(row['url'], set()).add(sid)
    for sid in list(candidates):
        valid = []
        for row in candidates[sid]:
            if len(url_sounds[row['url']]) != 1:
                excluded.append({'soundId': sid, 'reason': 'attachment-shared-across-different-readings', **row})
            else:
                valid.append(row)
        if valid:
            candidates[sid] = valid
        else:
            del candidates[sid]
    recordings = {sid: rows[0] for sid, rows in sorted(candidates.items())}
    source = {'generator': 'scripts/import-preferred-pinyin-audio.py', 'speaker': 'Yue Tan',
              'policy': 'Prefer existing single-character Yue Tan word recordings only for their exact source-index-attested syllable and tone or an exact source-bound owner listening confirmation; retain original chart clips otherwise. Neutral tones remain separate.',
              'selection': 'Lowest recorded HSK index, then existing vocabulary order.',
              'verification': 'Exact word/reading/source/licence/CDN attachment and pinned source-index metadata. Individually labeled owner listening observations apply only to their checksum-bound upstream media and associated exact runtime tuples; other clips remain metadata-checked. No new media checksum or duration is inferred for an existing CDN attachment.',
              'listeningReview': REVIEW,
              'license': LICENSE, 'licenseUrl': 'https://creativecommons.org/licenses/by-sa/3.0/us/',
              'pinnedInputs': PINNED}
    report = {'source': source, 'originalChartSounds': len(original), 'preferredSounds': len(recordings),
              'retainedOriginalSounds': len(original) - len(recordings),
              'remainingOriginalRecordings': {sid: clip for sid, clip in original.items() if sid not in recordings},
              'preferredByTone': {str(t): sum(s.endswith(str(t)) for s in recordings) for t in range(1, 5)},
              'selections': {sid: {'originalUrl': original[sid]['url'], 'selected': rows[0],
                                   'otherExactWordCandidates': rows[1:]} for sid, rows in sorted(candidates.items())},
              'excluded': excluded}
    word_report = {
        'sourceReview': WORD_REVIEW, 'reviewer': word_review_document['reviewer'],
        'reviewedAt': word_review_document['reviewedAt'], 'scope': word_review_document['scope'],
        'ownerGuidance': word_review_document['ownerGuidance'], 'pinnedInputs': PINNED,
        'acceptedWordVariants': len(word_reviews),
        'reviews': [{**row, 'matchesImportedReading': row['observedReading'] == row['expectedReading'],
                     'matchesSourceLabel': row['observedReading'] in {s['reading'] for s in row['sourceFiles']}}
                    for row in word_reviews.values()],
    }
    for row in word_report['reviews']:
        actual = current_by_id[row['entryId']]
        row['appliedReading'] = actual['pinyinDisplay']
        row['appliedRecordingReading'] = (actual.get('audio') or {}).get('reading')
    return {OUT: {'source': source, 'recordings': recordings}, REPORT: report, WORD_REPORT: word_report,
            COVERAGE_REPORT: coverage_report, APPLICATION_REPORT: application_report}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    parser.add_argument('--verify-reviewed-audio', action='store_true', help='Re-download and hash only the original upstream clips in the owner reviews')
    args = parser.parse_args()
    outputs = build()
    if args.verify_reviewed_audio:
        verify_reviewed_audio(read(REVIEW))
        verify_reviewed_audio(read(WORD_REVIEW))
        verify_reviewed_audio(read(COVERAGE_REVIEW))
        verify_reviewed_audio(read(TONE_CHANGE_REVIEW))
    pending = outputs[APPLICATION_REPORT]['pendingChanges']
    if args.check:
        assert not pending, 'Reviewed attachment corrections are pending; run --write'
    elif pending:
        data = vocabulary_store.read_vocabulary()
        by_id = {entry['id']: entry for entry in data['entries']}
        # Source observations above validate archived raw tuples; only the
        # explicitly reviewed display/token/audio fields below become app data.
        for eid in pending:
            applied = next(row['applied'] for row in outputs[APPLICATION_REPORT]['entries'] if row['entryId'] == eid)
            by_id[eid].update(copy.deepcopy(applied))
        vocabulary_store.write_vocabulary(data)
        outputs = build()
    for path, value in outputs.items():
        expected = (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
        target = ROOT / path
        if args.check:
            # Repository-owned generated text: CRLF -> LF only. Original pinned
            # source index/notice bytes above always retain their exact SHA-256.
            assert target.read_bytes().replace(b'\r\n', b'\n') == expected, f'{path} is stale; run --write'
        elif not target.exists() or target.read_bytes().replace(b'\r\n', b'\n') != expected:
            target.write_bytes(expected)
    report = outputs[REPORT]
    set_aside = sum(row['applied']['audio'] is None for row in outputs[APPLICATION_REPORT]['entries'])
    print(f"{report['preferredSounds']} exact Yue Tan sounds; {report['retainedOriginalSounds']} original clips retained; {len(report['excluded'])} candidates held; {outputs[WORD_REPORT]['acceptedWordVariants']} accepted whole-word variants; {set_aside} mismatching reading attachments set aside")


if __name__ == '__main__':
    main()
