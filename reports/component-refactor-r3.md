# R3 — Finish shared control sizing

Completed in `7db7b18db` against `67f1711c3`. This completes R3 and the four core [refactoring batches](component-refactor-plan.md). Optional presentation extraction and font/CSS separation were not started.

The shared Button consumer and all six legacy card/badge rules now work without important priority. The `html:root` specificity, content exclusions, component typography utilities and native-control fallbacks remain. No production component, DOM structure, ref, router state or fitting hook changed.

**Migration and reduction**

Fitted footers and labelled Open controls pass `--card-foot-size` through `--button-text-size`. The ineffective hero-action, Facts and Button badge font-size overrides are removed; these controls retain their measured 15px default. Static pills keep their existing typography. The readings disclosure is a native Radix AccordionTrigger, not Button: its required `font-size: inherit` remains with normal priority, preserving its 16px reading-form text without adding a marker or wrapper. The two unused grid-card-action-size assignments are removed.

The [sizing inventory](component-refactor-button-sizing.json) preserves the baseline selectors/values and records each R3 resolution.

| R2/R3 inventory | Before R2 | After R2 | After R3 |
| --- | ---: | ---: | ---: |
| Scoped font-size declarations | 19 | 7 | 2 |
| Scoped important font-size declarations | 10 | 7 | 0 |
| Whole stylesheet font-size declarations | 1,071 | 1,059 | 1,054 |
| Whole stylesheet important font-size declarations | 12 | 9 | 2 |

The two remaining scoped declarations are the shared property consumer and the native readings disclosure's inheritance rule. No transitional compatibility sizing rules remain. The two important declarations outside this scope were left untouched.

**Intentional fix: restore the cramped-footer fallback**

This is not entirely a no-change migration. Before R3, the shared important selector kept footer controls at 15px even when the existing fitter requested 14px or 13px. R3 deliberately makes those requested steps effective. The fitter itself is unchanged: it keeps a smaller size only when that prevents wrapping, returns to 15px when shrinking cannot help, and gives fewer wider columns priority over shrinking text. The header's independent size remains unaffected.

Chrome checks used real shared Trace/Recall/Open controls and the existing fitting hooks in the library styling context. At a 1280px viewport:

| Test container width | Forced previous 15px behavior | R3's selected step |
| --- | --- | --- |
| 330px | Wraps | 14px, one line |
| 322px | Wraps | 13px, one line |
| 420px | One line | 15px, one line |
| 160px | Too narrow | Returns to 15px and allows wrapping |

The 15px comparison was applied to the same controls at the same cramped widths, reproducing the previous blocked-size behavior. At 15px, 14px and 13px, all three controls remain **32px high**, their icons remain **16 × 16px**, and icon centre offsets are exactly **0px**. The largest label centre offset is **0.0078125px**, below a visible pixel. Widening restores 15px; a two-column test grid chooses one wider column with 15px controls before shrinking text. A fixed 13px header stays 13px throughout.

At a **390px viewport**, explicit 15 → 14 → 13 → 15px requests in the library context retain the same 32px controls, centred 16px icons and existing single-line placement. The narrow layout's existing nowrap behavior and the fitter's selection logic were preserved; this check does not claim that mobile layouts must automatically select a smaller step.

**Validation**

- **89 tests across 12 suites passed:** record-card actions, independent header/footer fitting, column fitting, record rows, readings popups, metadata, small-card headers/bookmarks, shared icons and CSS safety/tokens. TypeScript, production build and `git diff --check` passed. The local test invocation uses `NODE_OPTIONS=--no-experimental-webstorage` for JSDOM storage.
- **88 published-CSS checks passed** across exact 390px/1280px and light/dark themes via [check-css-controls.py](../scripts/check-css-controls.py). The added footer checks reproduced the former 15px failure before the change, then passed at 14px/13px. They also cover header independence, unchanged hero/badge/Facts/Open sizes and native reading inheritance.
- Actual Button/Accordion component markup against the built stylesheet passed **192 comparisons** across narrowing/widening and both themes: 120 unchanged control comparisons matched exactly; 72 fitted-state comparisons showed the intentional 14px/13px correction.
- **42 full-page scenarios and 524 control comparisons matched the pre-change baseline exactly**, including grid tracks/counts and control size, font, line-height, padding and radius. These cover Glyphs and Vocabulary Grid/List, Start's hero, details/small cards and readings popup/sheet at 390/960/1280px in both themes. Facts and readings disclosure interactions passed. Those ordinary page samples did not need the cramped-footer fallback; its behavior and alignment were checked separately above.
- All **1,128 ordered font-face declarations** remain unchanged under UTF-8 CRLF-to-LF-only comparison, verified with LF and CRLF representations. No glyph, other whitespace or ordering normalization occurred. Font assets, source/catalogue data, geometry, recordings, packages and locks were untouched; no fingerprints were refreshed.

The development preview initially stalled during cold startup and later recovered; the full route checks completed successfully. Existing build configuration/bundling and development-console markup warnings are not claimed resolved. Temporary browser fixtures/logs stayed outside the commits. The pre-existing untracked `reports/image.png` remains local and untouched.
