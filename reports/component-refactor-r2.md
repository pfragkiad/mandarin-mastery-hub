# R2 — Shared Button text sizing

Completed in `69cfb4141` against `6fae3ffc0`. This implements R2 of the [batch plan](component-refactor-plan.md). R3 is next; its card and badge migration was not included in this batch.

[Button](../src/components/ui/button.tsx) now documents and types `style['--button-text-size']`. The shared CSS consumer reads that property, with `--ui-control-size` (15px) reset on each marked control. A role sets the property on its own control; a containing role's size cannot leak into a nested Button. The existing `html:root` specificity, important priority and content exclusions remain. DOM structure, refs, linked `asChild` behavior, height variants, padding and hit areas are unchanged.

**Measured reduction**

The [frozen sizing inventory](component-refactor-button-sizing.json) records full selectors, original values and priority, the remaining R3 targets, native fallbacks and browser comparison metrics.

| Inventory | Before R2 | After R2 |
| --- | ---: | ---: |
| Font-size declarations in the R2/R3 scope | 19 | 7 |
| Important font-size declarations in that scope | 10 | 7 |
| Font-size declarations in the whole stylesheet | 1,071 | 1,059 |
| Important font-size declarations in the whole stylesheet | 12 | 9 |

Removed 12 redundant font-size declarations from toolbar/mobile toolbar controls, game choices, Clear filters, level pills, range reset/Done, game Start, the Components selector and shared Apply. This includes three important declarations. Clear filters, level pills and Done retain their actual 15px text; their former 12px/13px declarations did not determine the rendered size. The Components selector also measured 15px despite its narrower 13px important declaration: priority alone did not overcome the shared selector's specificity.

The base text utilities remain because they supply line-height, excluded content-role fallbacks and typography for primitives that use buttonVariants without rendering Button. In particular, a small Button has the same 15px text but a different line-height from a default Button; deleting text-xs would have changed its metrics. The two writer-speed-options font-size fallbacks also remain: the handwriting try-pad uses native buttons. This batch does not replace those buttons or alter their styling contract.

**Compatibility for R3**

No new compatibility counter-overrides were added. Six pre-existing important font-size declarations remain: fitted word-card footers, daily-hero actions, record-metadata triggers, more-readings badges, reading-translation triggers and labelled Open actions. Their exact selectors/values are in the inventory. R3 should capture each live role's computed sizes, express those sizes through the shared property where appropriate, and remove superseded overrides while retaining native link/button consumers and fitting behavior.

The global important consumer remains deliberately: dropping it while leaving those six declarations could change which rule wins. Any later priority reduction needs its own rendered comparison. The broad rules that also size native controls/inputs and preserve minimum heights remain necessary. The current declaration reduction is already measurable; a new variable alone is not being counted as cleanup.

**Validation**

- **82 tests across 11 suites passed:** filter forms/selects, game controls, Search Apply, saved filters, Preferences font/admin behavior, CloseButton, shared icon controls and CSS safety/tokens. Search's existing missing useOptionalWorkspace mock export was reproduced on unchanged HEAD, then repaired in its test fixture. Invocation uses local `NODE_OPTIONS=--no-experimental-webstorage` for JSDOM storage.
- TypeScript, the production build and `git diff --check` passed. Existing build configuration/bundling warnings remain.
- **56 published-CSS browser checks passed** at exact 390px/1280px in light/dark themes. [check-css-controls.py](../scripts/check-css-controls.py) now also covers default, disabled, focused and linked Button text, a 19px role override and a nested Button that stays at 15px.
- Before/after Chrome comparisons rendered the actual Button component in **25 cases**, including all size variants, settings/game/toolbar roles, protected content roles, linked/disabled controls and card/badge samples. Across 390 → 960 → 1280 → 960 → 390 → 1280px, both themes and rest/focus states, all **600 control comparisons** matched exactly for font size, line-height, height, minimum height, padding, border width, radius, tag and disabled state. The custom-property override and nested-default isolation passed separately. Temporary fixture/scripts stayed outside the committed implementation.
- Full-page checks at 390/960/1280px passed Components selectors, library toolbar text, search Apply and URL submission, Filters Reset, Flashcards choice state and Preferences theme switching. Ordinary controls measured 15px in both themes; no uncaught page errors occurred. Existing development-console markup warnings are not claimed resolved.
- All **1,128 ordered font-face declarations** agree before/after under UTF-8 CRLF-to-LF-only comparison, verified with LF and CRLF representations. No glyph, other whitespace or ordering normalization was used. Font assets, catalogue/source data, geometry, recordings, packages and lockfiles were untouched; no fingerprints were refreshed.

The pre-existing untracked `reports/image.png` remains local and untouched. No runtime-speed or bundle-size improvement is claimed.
