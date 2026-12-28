# Tone changes: missing human recordings

This temporary package contains five original human-recording candidates for the
owner's 22 exact missing vocabulary entries. `handover.json` binds each entry ID,
unchanged lexical tuple, clip, provenance, licence and source checksum.

Two entries have exact source-index reading matches: 之一 (Yue Tan, zhīyī) and
忍不住 (Yue Tan, rěnbuzhù). They can receive the included recordings after upload.
周一 (Congcong), 第一 (CanonNi) and 十一 (Shangkuanlc) remain held for listening
review; 十一 maps to two independent entry IDs. The other 16 entries have no
confirmed reusable recording in this search. The package does not fill all 22.

Files and consumers:
- handover.json: authoritative frozen entry tuples, recording inventory,
  attribution/licences, exact hashes, eligibility and downstream instructions.
- recordings/: five original MP3/WAV responses; no synthesis, concatenation,
  resampling, normalization or transcoding. Temporary only; never commit media.
- sources/: preserved original Shtooka indexes/notices and Wikimedia metadata.
  Some .xml files contain BZip2 bytes; detect BZh before parsing, never rewrite.
- checksums.json: SHA-256 and size for every other package file, including this
  README, the helper, handover and all original source/media files. Original-byte
  checksums always stay exact. Repository-text fingerprints elsewhere may use
  UTF-8 CRLF-to-LF only; do not silently change these source/media bindings.
- apply-recordings.py: audit by default, optionally upload originals and attach
  only the two source-attested exact-reading clips. Requires this repository's
  scripts/vocabulary_store.py, Python 3 and the authenticated lovable-assets CLI.
  It rejects changed lexical tuples or newer/different existing recordings.

Extract outside the repository and run from this directory:

    python apply-recordings.py --repo /path/to/mandarin-mastery-hub
    python apply-recordings.py --repo /path/to/mandarin-mastery-hub --upload
    python apply-recordings.py --repo /path/to/mandarin-mastery-hub --write

The upload command writes the returned JSON pointers under uploads/ and can be
retried. Uploads use the project ID, exact byte size and media type in handover.
The write command archives handover/source/pointers and this guide under
importer/data/hsk-audio/tone-changes-handover, changes only the two audio fields,
and is idempotent. No timestamp, example, pinyin, sense or ID is rewritten.
It does not attach held clips, even after upload; get a separately source-bound
owner review and implement the exact reviewed changes before enabling those.

After attachment, run handover.json's regeneration/check commands. A frequency
input mismatch needs a newline-only check and proof that corpus measurements
are unchanged before refreshing input snapshots. Verify the app's CDN playback
and actual Tone changes examples before deleting the external media cache.
Update repository data guides and source attribution if adding later clips.

Wikimedia per-file licences differ: 第一 is CanonNi / CC0; 十一 is Shangkuanlc /
CC BY-SA 4.0. Yue Tan is CC BY-SA 3.0 US; Congcong is CC BY 3.0 US. Do not apply a
collection-wide licence to a different source. This package certifies bytes and
metadata only, not owner listening approval of these new recordings.

The four earlier listening responses (买卖 mǎimài, 媳妇 xífù, 费用 fèiyòng,
教训 jiàoxun) were already applied to actual source/public vocabulary and search
data separately. This package concerns the 22 missing-entry request.
