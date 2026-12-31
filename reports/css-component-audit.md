# CSS and component audit

Reviewed 2026-12-31 against `641d3c1e8`. This is an audit and proposed cleanup order; application files were not changed. Before publishing, the checkout was fast-forwarded to `0df1a04b5`; references below were refreshed for its practice reset and chevron-alignment changes. Measurements and validation in the audit remain those of the original reviewed baseline.

The first changes should repair unresolved CSS tokens. The largest simplification opportunities are removing styles for retired markup, removing unused UI scaffolding, and narrowing the practice component to its current callers. Existing shared record, audio, meaning and measured-layout components should remain the foundation.

**Confirmed styling defects**

| Priority | Finding and evidence | Suggested repair |
| --- | --- | --- |
| High | The unified search focus rule uses undefined `--ring`, while its input suppresses its own outline. In an isolated browser fixture with the production stylesheet, focusing the input leaves the wrapper's `box-shadow` at `none`. Supplying the intended primary colour restores the halo. [Focus rule and input](../src/styles.css#L2658), [shared search component](../src/components/tutor/filter-form.tsx#L41). | Use the existing `--primary` token for the focus border/halo and other custom focus rules that use `--ring`. Check keyboard focus on search, result rows and disclosure controls. |
| Medium | Toolbar segments use undefined `--input` for their outer border and internal dividers. The browser resolves the outer border to the foreground text colour rather than the intended subtle border colour. [Toolbar rules](../src/styles.css#L7039), [frequency divider](../src/styles.css#L4032). | Use `--border`, matching the theme's input-colour mapping. |
| Medium | Loading cards use undefined `--grid-card-pad` and `--card-radius` without fallbacks. A production-CSS fixture computes `padding: 0px` and `border-radius: 0px`. These are rendered by the active `SectionPlaceholder` cards branch. [Rule](../src/styles.css#L6806), [consumer](../src/components/tutor/section-placeholder.tsx#L91). | Reuse the actual small-card spacing and frame tokens, `--small-card-edge-gap` and `--form-radius`, and check the loaded/placeholder transition. |
| Medium | The course lesson checklist hover background falls back from undefined `--surface-hover` to an expression containing another undefined token, `--ink`. The entire background declaration is invalid. [Hover rule](../src/styles.css#L7715), [active checklist](../src/components/tutor/course-lesson-collection.tsx#L145). | Use an existing surface token or a colour mix based on `--foreground`/`--primary`, consistent with adjacent selection controls. |

The theme's `@theme inline` block maps Tailwind's ring colour to `--primary` and input colour to `--border`; it does **not** create runtime aliases named `--ring` and `--input`. Replacing these custom-CSS references with `--color-ring` or `--color-input` would also be unsafe: the compiled fixture has neither variable, since the inline theme resolves utilities directly. [Theme mapping](../src/styles.css#L975).

These are invalid-at-computed-value failures. A declaration using an unresolved variable does not simply expose an earlier declaration of the same property: it can resolve to the property's initial or inherited value. This explains the zero padding and text-coloured border despite otherwise reasonable base styles.

**Simplification opportunities, in recommended order**

1. **Remove confirmed retired selectors and exact duplicates.** A scan of production TypeScript/TSX finds no literal consumers for `.practice-intro`, `.journey-banner`, `.stroke-guide-top` or `.stroke-guide-actions`. Those names occur respectively 27, 11, 9 and 7 times in stylesheet selectors. The last two also accumulate mutually superseding layout rules, ending with `wrap-reverse` and `nowrap`. Review/remove these individual selector branches, preserving live siblings in shared selector lists. The identical `.component-reuse-label` declarations at [1450](../src/styles.css#L1450) and [1454](../src/styles.css#L1454) are a particularly small cleanup.

   A literal scan is a candidate finder, not a deletion tool. For example, `reveal-hide-*` classes are constructed by [cardRevealClasses](../src/components/tutor/card-reveal-toggle.tsx#L139), and Lucide supplies `lucide-volume-2` at runtime. Both look unused in a naive exact-string search and must remain.

2. **Finish retiring Compact defaults without removing the protected specificity.** There is one supported display size, but several root tokens still define an unconditional old value immediately before the winning standard value:

   | Token | Superseded value | Current standard value | Evidence |
   | --- | --- | --- | --- |
   | `--reference-glyph-box-size` / `--reference-glyph-size` | 46px / 32px | 64px / 44px | [3777–3778](../src/styles.css#L3777) |
   | `--grid-card-edge-gap` / `--grid-card-inner-gap` | 10px / 10px | 18px / 14px | [6335–6336](../src/styles.css#L6335) |
   | `--card-pinyin-size` / `--card-meaning-size` | 14px / 15px | 15px / 16px | [7324–7336](../src/styles.css#L7324) |

   Consolidate these always-overridden declarations into the existing standard-size `html:root` rules, preserving unrelated tokens. Update obsolete Compact/Comfortable comments as each affected block is audited. Do not blanket-strip `html:root`: [the source instructions](../src/AGENTS.md) explicitly preserve its cascade priority, and live responsive overrides still need individual review.

3. **Give shared controls one sizing contract.** [Button](../src/components/ui/button.tsx#L7) defines size variants in utilities, while [the global control rule](../src/styles.css#L3758) forces the text size with `!important`. Several surfaces then counter it with another important declaration: [card footer fitting](../src/styles.css#L6364), [metadata disclosure](../src/styles.css#L8382), [readings badges](../src/styles.css#L8402), and [Apply](../src/styles.css#L9238).

   Keep the shared Button and introduce one explicit control-text-size contract for ordinary controls, card actions and compact badges. Let the relevant role supply the value, instead of maintaining a growing global exclusion list plus local counter-overrides. Migrate one role at a time; retain special Hanzi tiles, bookmarks, speakers and pair markers under their existing shared contracts. This can simplify both component class lists and the cascade without changing the owner-approved sizes.

4. **Remove unused generated UI components before abstracting active domain components further.** An import/export graph of production `.ts`/`.tsx`/`.js`/`.jsx` files, including literal dynamic imports and `@/` aliases, found 47 UI modules. Twenty-three have no incoming production imports; 26 are unreachable from the router/start/server/root entry graph when their unused helper chains are included. The two existing `import.meta.glob` patterns load data, not UI modules.

   The unreachable set is:

   ```text
   alert, aspect-ratio, avatar, badge, breadcrumb, calendar, card,
   carousel, chart, command, context-menu, form, input-otp, label,
   menubar, navigation-menu, pagination, progress, resizable,
   scroll-area, sidebar, skeleton, slider, table, toggle-group, toggle
   ```

   The unused [UI sidebar](../src/components/ui/sidebar.tsx) alone is 744 lines; navigation actually lives in [the tutor shell](../src/components/tutor/shell.tsx). Remove unused modules in a separate cleanup, then check whether their exclusive dependencies can leave the package manifest/lockfile. Examples include `recharts`, `embla-carousel-react`, `react-day-picker`, `cmdk` and several Radix packages. A package-level usage check remains necessary before uninstalling anything, including config/scripts/test consumers.

   This is a source/dependency-maintenance opportunity. The import findings alone do not prove these modules contribute JavaScript to the production bundle. The broad [Tailwind source scan](../src/styles.css#L3) is another reason to remove unused scaffolding, but CSS savings should be measured rather than assumed.

5. **Narrow the practice presentation to the supported embedded path.** [StrokesPage](../src/components/tutor/writing-practice.tsx#L1441) has only two production JSX consumers: [CharacterDetails](../src/components/tutor/characters-page.tsx#L472) and [WordDetails](../src/components/tutor/word-card.tsx#L278). Both supply `embedded`. [The `/strokes` route](../src/routes/strokes.tsx) resolves to record cards rather than mounting a standalone writer. Nevertheless, `StrokesPage` retains an optional embedded prop, standalone heading/form assembly, origin-dependent logic, and [a second presentation branch](../src/components/tutor/writing-practice.tsx#L1648).

   Make its supported contract explicit, remove the unused standalone presentation and then prune its now-unused calculations/imports/styles. Keep `WritingPractice`, recorded geometry validation, native animation/quiz lifecycle, word-position mounting and saved progress intact. Preserve the upstream shared `resetSignal` that resets hidden mounted writers, and the stage-owned spacing that centres navigation chevrons on the writing square. Split the remaining module by responsibility if needed: writer lifecycle, stroke drawer, and word-character selection. Preserve the mounting boundary while extracting files; changing it could reset rounds or writers.

   Do not delete `PracticeHeader` merely because this branch uses it: [StrokePractice](../src/components/tutor/stroke-practice.tsx#L173) still consumes it. Likewise, `.practice-page-content` remains an active scope.

6. **Separate generated font declarations from hand-maintained layout CSS as a later organizational change.** The stylesheet contains 1,128 `@font-face` blocks, about 977 KB of its 1.81 MB source. They are interleaved with application styles. Moving those blocks to a clearly owned font stylesheet would make the layout rules easier to review, but must be coordinated with [the font updater](../scripts/self-host-google-fonts.py), font builders and font coverage tests, which currently inspect or update `src/styles.css`.

   Preserve every face, range, URL, family ordering and recorded font asset. A file split alone does not reduce required font coverage or guarantee a smaller initial CSS download. Start with an order-preserving extraction; evaluate caching/loading separately.

**What is already shared well**

The app already has reusable boundaries for the main sources of visual drift: `RecordDetailTitle`, `RecordRowHeading`/`RecordRowTools`, `RailBookmark`, `CardDetailsAction`, `CloseButton`, `DraftFilterForm`, `ExampleCardMeta`, `DetailExampleReference`, `SmallGridMeaning` and the shared pronunciation controls. Reuse these instead of introducing a second card/button/filter system.

Glyph and vocabulary cards share measured fitting hooks. Their different data identities, reading rules and provenance are reasons to retain separate domain adapters, rather than forcing everything into one large generic card. The same applies to the distinct layout measurements: sense trimming, side fitting, top-row fitting and footer fitting have separate responsibilities. Their sequencing and resize/font handling are owner requirements, not incidental CSS complexity.

**Scope and validation**

- Parsed `src/styles.css` with PostCSS and inspected production component imports with the TypeScript parser. The stylesheet has 9,646 lines, 5,297 style rules, 117 repeated selector groups in the same at-rule context, and 54 `!important` declarations. These counts locate review hotspots; they are not counts of bugs. Repeated `:root` blocks, responsive rules and deliberate colour fallbacks can be valid.
- Ran seven existing targeted suites: `css-build-safety`, `detail-card-gaps`, `shared-icon-controls`, `record-row`, `filter-select`, `record-detail-title`, and `small-grid-meaning`. **55 tests passed.**
- Ran `npm run build`: **passed**, including client, SSR and Nitro output. The emitted stylesheet was approximately 1.74 MB, 428 KB gzip. Build output included asset-resolution, bundling and configuration warnings; this audit did not change those areas.
- Loaded that emitted CSS in headless Chrome with isolated search, segmented-control and loading-card DOM fixtures. Verified the focus halo, border, padding and radius failures, and checked that supplying the missing variables changes the computed styles as expected. These were stylesheet fixtures, not a visual regression run across full application routes. The checklist hover finding is based on token resolution and the active consumer, not a full-page hover screenshot.
- No source hashes were compared or refreshed, no data/font bytes were changed, and source byte totals above describe this checkout rather than portable fingerprints. The pre-existing untracked `reports/image.png` was left untouched.

For implementation, repair the tokens first and add targeted rendered-style coverage for those failures. Then remove confirmed dead code, consolidate the unconditional size defaults, migrate control sizing, and finally extract styles by responsibility while preserving cascade order. Check Grid/List, narrow/wide layouts, light/dark themes, keyboard focus, portalled forms and Recall after the relevant change. The existing published-build CSS guards remain necessary.
