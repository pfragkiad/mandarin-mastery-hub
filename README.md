# Mandarin Mastery Hub

i want to improve my interface for a mandarin tutor (overview, vocabulary, strokes, references, settings)    . Check the screenshots of the existing

This project was built with [Lovable](https://lovable.dev).

## Data documentation

Start with [catalog.md](public/data/catalog.md) for the split glyph catalogue, JSON schemas, loading behavior, exact record identities, and importer migration instructions.

| Directory | Usage guide |
| --- | --- |
| Glyph source-note handoffs | [Facts mnemonics](public/data/character-mnemonics/README.md), [Wiktionary glyph origins](public/data/etymology/wiktionary/README.md) and [frontend integration handoff](reports/glyph-notes-frontend-handoff.md) |
| Wiktionary-related character additions | [Frozen 2,311-record import](importer/data/wiktionary-character-expansion/README.md), [frontend handover](reports/wiktionary-character-expansion-frontend-handoff.md), [import report](reports/wiktionary-character-import.md) and [demand-loaded fallback fonts](public/fonts/wiktionary-character-expansion/README.md) |
| Character style coverage | [Handwritten WenKai](public/fonts/wenkai-coverage/README.md) and [matching sans/print subsets](public/fonts/style-coverage/README.md), exact sources and regeneration |
| `public/data/` | [Public JSON datasets and lazy sidecars](public/data/README.md) |
| `public/data/hanzi-writer-data/` | [Self-hosted stroke outlines, source checksums and regeneration](public/data/hanzi-writer-data/README.md) |
| `public/data/word-frequency.json` | [Independent SUBTLEX/Chipola word-frequency handoff](public/data/WORD_FREQUENCY.md), separate from HSK curriculum metadata |
| `src/data/` | [Data imported through TypeScript](src/data/README.md) |
| Lesson word-bank example reconciliation | [Source-bound Pass/held review and regeneration](importer/data/lessons/example-reconciliation/README.md), [complete reconciliation report](reports/lesson-example-reconciliation.md) |
| Reference-only word translations | [Source-bound English prefixes and regeneration](importer/data/vocabulary-glosses/README.md) |
| Words referenced by meanings | [Exact dictionary targets, source-context limits and complete coverage](importer/data/vocabulary-references/README.md) |
| `src/assets/mnemonics/` | [Memory pictures and their naming](src/assets/mnemonics/README.md) |
| `importer/data/` | [Importer-only source inputs](importer/data/README.md) |
| `importer/data/stroke-names/` | [Pinned stroke-name libraries and reference downloads](importer/data/stroke-names/README.md) and [missing-name audit](reports/missing-stroke-names.md) |
| `public/data/stroke-names/` | [Complementary naming data](public/data/stroke-names/README.md), [import report](reports/stroke-name-import.md) and [visual batch review](reports/stroke-name-review-batches.html) |
| `importer/data/spoken-frequency/` | [Spoken character/word sources](importer/data/spoken-frequency/README.md) and [offline rankings/statistics](reports/spoken-frequency/README.md) |
| `importer/hsk/` | [HSK Level 1–6 handoffs, official 7–9 seed and import commands](importer/hsk/README.md) |
| `reports/` | [Offline audits, reports, and notes](reports/README.md) |
| `reports/babelstone-stroke-candidates/` | [Unverified compound-occurrence stroke candidates and the 𠂆/厂 audit](reports/babelstone-stroke-candidates/README.md) |
| `public/data/inferred-stroke-orders.json` | [123 inferred glyph forms with actual Draw/Trace/Recall geometry and evidence](public/data/INFERRED_STROKE_ORDERS.md) |
| `scripts/` | [Importers and font builders](scripts/README.md) |

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0c46b9ee-9d06-49c0-b59e-9197ea6e6754).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Optional Fish Audio

For local use, put `FISH_AUDIO_API_KEY=your-key` in the Git-ignored `.env.local` file and restart the development server. Local Fish does not require the admin code; optionally put `ADMIN_ACCESS_CODE` in the same file to enable local admin access. The published site needs its own backend secrets: set `FISH_AUDIO_API_KEY` and a separate `ADMIN_ACCESS_CODE` in Lovable **More → Secrets**. Use a randomly generated 32–128 character code containing only letters, numbers, `_` or `-` and at least 12 distinct characters. Never reuse the API key as the code. Republish after configuring production secrets.

On the published site, enter the admin access code under Preferences → Pronunciation & audio to unlock protected features in the current tab; currently this enables Fish Audio. The code is kept in session storage until the tab closes or you lock it. Without a configured key and valid code, the site uses its existing audio behavior. The app uses recordings first, then Fish Audio for Mandarin text, and then a device Mandarin voice if Fish is unavailable. Fish receives only the requested text. Choose **Device only** to disable Fish. Both server paths use `s3-pro-free` and the selected Fish voice; the API key never reaches the browser. The free model is subject to Fish's fair-use limits. Speech synthesis can choose an incorrect reading for an ambiguous character.

Never commit the key, share it in chat, or use a `VITE_` variable for it. If it is exposed, revoke it and replace it in `.env.local`.
