# Vocabulary unification handover

## Status

**Implemented as display-time grouping, not record deletion.** The 72 reviewed
unindexed records appear on 71 primary HSK cards; their original records and
IDs remain in the vocabulary. The four exclusions remain separate.

The user approved proceeding with the recommendations in
[the overlap review](vocabulary-hsk-overlap-review.md). Its reviewer edits and
the original lexical decisions remain intact.

[`reviewed-hsk-groups.json`](../src/data/vocabulary/reviewed-hsk-groups.json)
binds the explicit associations to source tuples.
[`vocabulary-groups.ts`](../src/lib/vocabulary-groups.ts) validates them and
groups complete pairs. Old related IDs resolve to the primary card and existing
bookmarks remain usable. Browse, search and study pools group the same records;
level-filtered pools load the corresponding source parts. The ordinary card heading combines same-reading senses and shows recorded
forms; distinct readings and their source-scoped meanings use the existing
readings control. Attribution stays in the source information control. Audio
and frequency remain scoped to their exact records; no vocabulary source row changes.
The shared idiom selector presents recorded script alternatives on the detail
card. A word's 1-1 badge requires a single Traditional alternative and verified
one-to-one relationships for every changed character; it does not certify
identical dictionary glosses.

## Approved scope and invariants

The [review](vocabulary-hsk-overlap-review.md) contains the exact IDs, HSK
indices, evidence, qualifications and implementation requirements:

- Group **72 unindexed records into 71 HSK-oriented cards**, retaining the
  indexed record as the primary card. Two `恶心` records share one HSK card.
- Keep four unindexed records separate: the proper-name senses for `大学`,
  `苹果`, and `老板`, and `笼子` *lǒng zi* (trunk/chest).
- Only explicitly reviewed associations qualify. Never automatically group
  entries by spelling or merge distinct HSK-indexed records.
- Keep every original record, exact ID, source tuple, source-specific meaning,
  example, attribution and licence. Additional senses must not disappear.
  Exact old links and bookmarks must remain usable.
- Display and search all exact recorded forms, including `了解`/`瞭解`,
  `胡同`/`衚衕`, `惡心`/`噁心` and the Traditional twins in the review.
  Do not infer script forms or readings. Preserve source-specific scope.
- Preserve reading/audio bindings: the HSK `恶心` recording belongs to
  *ěxin*, not the separately recorded dictionary reading *ě xīn*.
- Frequency is bound to an exact record and written form. Do not combine
  ranks, corpus counts or denominators, or borrow frequency across records.

The prior review verified all 76 unindexed IDs against the repository and
spot-checked consequential dictionary evidence; it does not claim independent
external certification of every pair.

## Implementation locations

- [`src/lib/mandarin.ts`](../src/lib/mandarin.ts): lazy vocabulary loading,
  browse descriptors, search cache and publication of hydrated records.
- [`src/lib/data-contract.ts`](../src/lib/data-contract.ts): exact entry
  contract and per-part loading.
- [`src/components/tutor/vocabulary.tsx`](../src/components/tutor/vocabulary.tsx),
  [`vocabulary-record.tsx`](../src/components/tutor/vocabulary-record.tsx)
  and [`word-card.tsx`](../src/components/tutor/word-card.tsx): browsing,
  hydration, selection and card rendering.
- [`src/components/tutor/workspace.tsx`](../src/components/tutor/workspace.tsx):
  shared records, search and session bookmarks.
- [`src/lib/word-forms.ts`](../src/lib/word-forms.ts),
  [`site-search.ts`](../src/lib/site-search.ts) and
  [`word-frequency.ts`](../src/lib/word-frequency.ts): exact forms, search
  and record-bound frequency.
- [`scripts/generate-vocabulary-browse.py`](../scripts/generate-vocabulary-browse.py)
  and [`scripts/generate-vocabulary-summary.py`](../scripts/generate-vocabulary-summary.py):
  compact browse and global-search handoffs.

The associations are source-bound and lazy record loading includes the related
parts; no full reference vocabulary is included in page bundles. Compact
browsing, hydrated cards and global search use the same reviewed identities.

## Validation and baseline

The focused grouping, Vocabulary, workspace, flashcards, drawing, global-search
and pronunciation suites passed 120 tests. Two focused grouped detail tests
passed, including the distinct `恶心` secondary reading and its audio request.
`npx tsc --noEmit --pretty false`, an isolated `npm run build`,
`python scripts/vocabulary_meaning_references.py --check` and
`python scripts/import-word-frequency.py --check` passed.
In an isolated development server, opening the former `没有` source ID showed
the unified HSK card, integrated meanings and shared form selector. The
`没有`/`沒有` 1-1 hint identifies the independently verified character pair.
The isolated Vite preview returned HTTP 500 because it looked for
`dist/server/server.js` despite the Nitro build writing `.output`; the successful
build and development-server check do not establish that preview works locally.

The full existing word-card example-pills suite has an unrelated assertion
about the idiom section for `爱`; the existing overview-hint suite has a
separate HSK-pill assertion failure. The focused changed cases pass. The
following dependency and compact-search baseline was established before
implementation:

`npm ci` restored the locked local dependencies: Zod `4.6.7`, Vite `8.4.2`
and Vitest `4.1.12`. It reported seven dependency advisories and warned that
`html2canvas-pro@2.6.6` requires Node 24 or newer. This machine uses Node
`22.14.0` and Unicode `16.0`; no Node upgrade was performed.

After restoring dependencies:

```powershell
npm test -- --run src/lib/vocabulary-browse.test.ts src/components/tutor/vocabulary.test.tsx
```

Result: **25 passed, one failed**. The component suite previously failed
with installed Zod 3; it passes with locked Zod 4. The remaining
`vocabulary-browse.test.ts` search/runtime parity assertion differs for
three source-context records: `𲐇惹熊曲`, `亞爾惹熊曲` and `亚尔惹熊曲`.
The Python search generator's character range accepts `𲐇` (U+32407), while
this Node runtime's `\p{Script=Han}` does not. The committed search index
matches the current Python generator exactly, so regeneration alone does
not resolve this discrepancy. Do not infer that the same failure has been
confirmed in Lovable; its runtime has not been inspected.

## Before pushing

1. Fetch all remote branches, inspect `origin/main` and `origin/lovable-sync`,
   and reconcile any new work without rewriting either published history.
2. Verify the actual grouped application behavior and preserve unrelated
   worktree changes. Stage only task-owned files.
3. Include the following commit trailer, push without force, and verify the
   resulting remote branch:

   `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`
