# Vocabulary unification handover

## Status

**The vocabulary unification is not implemented.** The user requested that
the reviewed entries appear unified in the application and that the completed
changes be pushed. Restoring dependencies and investigating test failures did
not implement that request. This document and the review are a handover, not
the implementation.

The user approved proceeding with the recommendations in
[the overlap review](vocabulary-hsk-overlap-review.md). Preserve the
reviewer's edits and update the status when implementing the decision.

At the last fetch, local `main` and `origin/main` were both at
`33b9f01e7e1b783d11959ad588ceea168757529d`. `origin/lovable-sync` was at
`845ed831c8345a7c460c44675014e2fc2d1b95a4`, already an ancestor of
`origin/main`. Fetch **all** branches again before pushing and check for
newer Lovable work; do not rewrite published history.

Worktree state when this handover was prepared:

- `reports/vocabulary-hsk-overlap-review.md` and this handover: documentation
  for this task, including the external reviewer's edits. Preserve them.
- `reports/README.md`: modified to link the documentation.
- `src/routeTree.gen.ts`, `src/styles.css` and
  `src/test/css-build-safety.test.ts`: unrelated user changes. Do not revert
  or stage them as part of this task.

No vocabulary data or grouping code was changed in this work. Do not push
only the review while suggesting that grouping has been implemented.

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

## Implementation starting points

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

Use explicit, source-bound reviewed associations. A single `traditional`
field cannot represent all approved forms. Design the grouped display and
lazy hydration so related unlevelled records can be loaded without bundling
the whole reference dataset. Compact browsing, hydrated cards and global
search must agree. Check filters, paging, games, lessons, exact links,
bookmarks, pronunciation and tone pairs without treating a grouped identity
as permission to replace or delete its source IDs.

## Validation baseline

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

Add focused grouping regression tests, including `没有`, the four exclusions,
the multiple `恶心` forms, alternative readings/audio, exact old IDs and
bookmarks, lazy search/browse parity and exact frequency behavior. Address
or clearly account for the existing parity failure, run appropriate targeted
tests and build/type checks, and run data regeneration/checks required by
any files changed. Update the review and directly affected documentation.

## Before pushing

1. Fetch all remote branches, inspect `origin/main` and `origin/lovable-sync`,
   and reconcile any new work without rewriting either published history.
2. Verify the actual grouped application behavior and preserve unrelated
   worktree changes. Stage only task-owned files.
3. Include the following commit trailer, push without force, and verify the
   resulting remote branch:

   `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`
