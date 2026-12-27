# Practical English before usage-only character definitions

Owner request (2026-12-27): lead with a practical English translation, then retain
the exact original usage note. For 䖃 yuè the result is **water rippling in the
wind; only used in 䖃䖃**.

The first review adds **526 reading-specific leads on 478 Characters**. It checks all
588 usage-leading senses on 540 characters, including all **81** beginning
“only used in…”. Remaining entries retain their naming/transcription functions,
an already supplied practical definition, or a sense belonging to another
reading; no translation is invented to fill a name or phonetic role.

The 2026-12-28 follow-up adds **112 further leads on 112 Characters** (86 newly
covered glyphs), for **638 leads on 564 distinct Characters** in total. It expands
qualified usage notes, “see…” pointers and individually reviewed explicit variants.
For example 尛 mó leads with “tiny; insignificant”, 薄 bò with “mint (the plant)
(in 薄荷)”, and 𧊭 yīn with “a kind of wasp (in 𧊭䗸)”. The complete
[runtime coverage audit](../../../../reports/character-translation-coverage.md)
checks 12,461 browsable Characters / 14,469 reading rows, including secondary
readings. It distinguishes literal blanks, unattested meanings, naming functions
and usage/reference review candidates; those candidates are not all missing senses.

| File | Purpose / consumer |
| --- | --- |
| `review.json` | Exact imported Characters rows, complete original reading/meaning maps, authored English prefixes, unchanged usage text, exact evidence excerpts and the exhaustive ordered inventory. AI-assisted source review, not owner certification of every entry. |
| `manifest.json` | Exact source-byte SHA-256, individual source URLs, capture methods, acquisition dates, original response hashes, upstream notices and the scoped Han Dian CC0 statement. |
| `followup-review.json` | Independently bound qualified-usage, compound-pointer and explicit-variant review. Binds the first review and its own manifest; overlapping glyphs may add other reading leads but never overwrite an earlier change. |
| `followup-manifest.json` | Four additional exact-byte responses (鷫鷞, 謦欬, 𧊭, 蚵). Reuses the first manifest's pinned CC-CEDICT archive and existing source/credit terms. |
| `4583-zdic.json` | Short exact browser/search excerpt supporting the yuè water-rippling sense. Explicitly an excerpt, not a complete HTML snapshot. |
| [sources/](sources/README.md) | Original dictionary HTML / raw Wiktextract JSONL inside deterministic gzip wrappers, plus clearly labeled short excerpts and the Han Dian terms snapshot. |

`scripts/practical_character_glosses.py` is called by
`python scripts/import-missing-character-definitions.py --write` / `--check`.
It augments the existing `definitionSupplements` metadata in
[`public/data/catalog.json`](../../../../public/data/catalog.json), writes the
[audit](../../../../reports/practical-character-glosses.md), and never changes
the frozen section rows, character-addition batches, pronunciation, audio,
variants, etymology, IDS or stroke geometry. Earlier blank/uncertain definition
reviews remain independently generated and intact.

The shared catalogue adapter validates the whole original tuple and complete
reading map before applying a lead. It retains all other senses and reading
order. Compounds keep explicit `(in …)` scope where their definition supplies
the English; a word's pinyin never becomes a new character pronunciation.
Named character dictionary senses may supply their own English directly.
Unpartitioned polyphones stay combined; any newly documented reading-specific
context is labeled in the English instead of silently assigning it to all sounds.
No live Vocabulary lookup or general character-to-word meaning inheritance is added.

Follow-up variant translations require an explicit recorded relationship and an
individually selected same-reading dictionary sense. They are authored prefixes,
not aliases or wholesale transfers of a target's modern senses. Qualified compound
translations bind the original regional note separately from the dictionary word's
pronunciation; for instance 垃 lè keeps its Taiwan scope and never becomes lā from
the Mainland word reading. Unattested meanings and other reading/variant cases
remain in the coverage report rather than being silently filled.

## Attribution and reuse terms

- **CC-CEDICT**, Paul Denisowski, MDBG and community contributors: CC BY-SA 4.0.
  The existing pinned archive is reused unchanged; exact word tuples and context
  accompany each selected compound translation.
- **English Wiktionary contributors**, extracted by **Kaikki / Wiktextract,
  Tatu Ylonen**: the recorded CC BY-SA / source notices are retained in the
  manifest. Individual raw JSONL responses bind to the 2026-10-01 dump / 2026-10-30
  extraction advertised by Kaikki when acquired. English selection/adaptation
  and compound context are separate from the original response bytes.
- **Han Dian (漢典 / ZDIC.NET)** and the historical dictionary authors/compilers
  individually named in its entries: its [terms](https://zdic.net/terms/) dedicate
  **rights held by Han Dian** under CC0 1.0, expressly excluding third-party rights.
  The original terms response is pinned here; this is not a blanket open licence
  for every third-party work quoted by the site. English adaptations remain
  explicitly AI-assisted and do not claim independent scholarly certification.

These sources and their scope are also listed in the learner-facing **Preferences
→ Sources and licenses** register, `src/lib/license-information.ts`.

Repository-text fingerprints use UTF-8 with **CRLF converted to LF only**;
tests verify both checkout styles. Downloaded/pinned source bytes, archives and
decompressed response hashes remain exact. Whitespace, glyph identities, source
ordering and upstream bytes are never normalized to repair a hash mismatch.
HTML whitespace extraction is only for checking readable evidence excerpts;
it never changes the original response or its checksum.

Tests: `python scripts/import-missing-character-definitions.test.py` and
`npx vitest run src/lib/catalog-store.test.ts src/lib/glyph-presentation.test.ts
src/lib/license-information.test.ts`.
The full runtime audit is generated/checked with
`node scripts/audit-character-translation-coverage.mjs --write` / `--check`;
its classification/newline regressions use
`node --test scripts/audit-character-translation-coverage.test.mjs`.
