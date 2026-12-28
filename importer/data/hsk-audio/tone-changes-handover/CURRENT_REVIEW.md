# Current Tone changes recording review

The owner approved all three pending clips on 2026-12-28 and confirmed that 一
stays yī. [listening-review.json](listening-review.json) binds those observations
to the original media SHA-256/size, exact entry IDs and preserved upload pointers:

| Word | Confirmed reading | Speaker | Application scope |
| --- | --- | --- | --- |
| 周一 | zhōu yī | Congcong | Monday, one exact record |
| 第一 | dì yī | CanonNi | first/primary, one exact record |
| 十一 | shí yī | Shangkuanlc | Both existing records: eleven and PRC National Day, kept separate |

These four real application attachments are applied through
[pinyin-application-review.json](../pinyin-application-review.json) by
`python scripts/import-preferred-pinyin-audio.py --write`. Reapply that command
after vocabulary/audio imports; `--check` requires the exact applied states.
`--verify-reviewed-audio` rechecks the three original source responses in
addition to the earlier listening batches. Changed identities, senses, readings,
recordings, provenance or upload pointers fail closed rather than being replaced.

Together with the two source-attested 之一/忍不住 clips added by Lovable, six of
the original 22 entries now have recordings. The remaining 16 entries still have
no confirmed reusable recording. This approval does not certify other clips or
add meanings, readings or inferred regional scope.

The original [handover.json](handover.json), [checksums.json](checksums.json),
[README.md](README.md), sources and archived helper retain their original bytes
and historical held states. `listening-review.json` is a separately bound follow-up,
not an edit of that archive. Use the current pronunciation importer for this
follow-up; the historical `apply-recordings.py` owns only its original two eligible
attachments and intentionally does not understand the four later approvals.

All media/ZIPs remain outside Git. Runtime data contains existing Lovable CDN
URLs and each recording's actual source/speaker/licence. Congcong is CC BY 3.0 US,
CanonNi is CC0 and Shangkuanlc is CC BY-SA 4.0; source pages remain in the original
handover. The JSON review and generated reports are repository-owned UTF-8 text;
portable comparisons canonicalize CRLF to LF only, preserving exact glyphs,
Unicode identities, meaningful whitespace and order. The original archive,
upstream metadata, notices and recordings retain exact original byte checksums.
