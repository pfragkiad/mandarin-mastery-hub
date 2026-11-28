# HSK short-sentence release inputs

`replacements.json` contains 32 owner-requested editorial replacements with
Chinese, pinyin and English. The ceilings are **16 conversational / 20 written
characters, including punctuation**. These exactly match the reported outliers:
one each in Levels 2, 3 and 4, plus 29 in Level 5. Other written examples of
17–20 characters remain unchanged.

`source-manifest.json` pins the original handoff and audio-manifest bytes and the
replacement ledger checksum. `scripts/build-hsk-short-sentence-release.py`
generates/checks new source versions: Level 2 **1.1.3**, Level 3 **1.1.4**,
Level 4 **1.1.3** and Level 5 **1.0.7**, plus matching versioned audio manifests.
The original files remain historical inputs. No new audio is uploaded.

Run from the repository root:

```sh
python scripts/build-hsk-short-sentence-release.py --write
python scripts/build-hsk-short-sentence-release.py --check
node scripts/import-hsk-level2.mjs --write
node scripts/import-hsk-level3.mjs --write
node scripts/import-hsk-level4.mjs --write
node scripts/import-hsk-level5.mjs --write
python scripts/sync-hsk-short-sentence-lessons.py --write
node scripts/validate-hsk-sentence-lengths.mjs
```

The shared importer accepts exact checksum-bound preceding sources in the same
official numbering, preserving every word UUID and recording. Changed sentences
receive new example IDs and inherit no sentence audio. Unchanged examples keep
their exact identities. The two borrowed lesson copies and their HTML/Markdown
companions use the same revised language while retaining local progress IDs.

See the [replacement report](../../../reports/hsk-short-sentence-replacements.md),
[source build audit](../../../reports/hsk-short-sentence-release.json),
[runtime validation](../../../reports/hsk-short-sentence-validation.json) and
[lesson synchronization](../../../reports/hsk-short-sentence-lessons.json).
All new examples remain editorial drafts requiring language review.
