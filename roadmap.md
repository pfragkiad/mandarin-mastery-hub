## Handwritten font source preference
- [x] Merge Character style and Handwritten font into one preference with 4 live sentence preview choices (Device Kai, App web Kai, Clean sans, Print) showing 学无止境，一步一步。 by default and overriding all 4 previews when custom hanzi is typed or pasted.
- [x] Label the three Character style choices and use 我 instead of 永; verified the shared control at 1280/390px, with seven focused tests and build OK.
- [x] Combine the Handwritten font choice with a larger 64px 我 preview in one block; the source choice stays visible and disables under other styles, verified at 1280/390px.
- [x] Add a Handwritten-only Device Kai (default) / App web choice, applied before first paint and preserved on reload.
- [x] Enlarge the three 永 Preferences style-picker glyphs to 28px with the existing shared control; verified wide/narrow against Theme, with 27 focused tests passing and build OK.
- [x] Move the 学无止境，一步一步。 preview below the Handwritten font choice so it sits under the last font selection; shared .settings-row + .font-preview spacing retained, verified wide/narrow in the browser, 27 focused tests pass, build OK.
- [x] Keep the Handwritten font row visible under Clean sans and Print with its options disabled (shared Button disabled look) instead of hiding it; verified wide/narrow in the browser, 27 focused tests pass, build OK.

## Device-independent self-hosted fonts
- [x] Put every app-hosted handwritten face before KaiTi/STKaiti and centralize the three style stacks so Preferences buttons and all Hanzi surfaces share the same complete fallbacks.
- [x] Mirror 426 exact Google WOFF2 sources (18,872,352 bytes) onto the Lovable CDN with five retained OFL notices; remove the root Google stylesheet/preconnects and all runtime Google font URLs.
- [x] Rebuild/check the complete installed CSS block and all 426 CDN response hashes; 17 focused font/license tests plus both updated stack assertions pass. Browser verified 𥐞碭 at 1280/390px and all three Preferences style buttons, with no Google requests and Tutor Kai Coverage + LXGW WenKai TC selected. Build OK. Self-hosting removes the third-party dependency but does not provide offline support by itself.

## Sans and print font coverage
- [x] Generate disjoint matching Extras subsets from full Noto Sans + Plangothic and BabelStone + Jigmo; preserve handwritten forms and existing coverage. 73 sans + 74 print slices total 3,864,692 bytes, loaded only for displayed ranges; every catalogue character has matching style coverage.
- [x] Independent rebuild verifies exact source/license/subset hashes and installed ranges; all 11 focused font/handoff tests pass. Browser verified actual custom fonts and hints for 𥐞碭, 㺑㺝 and 蠄蟝 in both styles at 1280/390/restored-1280px; all 147 font response hashes match. Compared before/after tile appearance; shared borders, colour, spacing and alignment retained. Build OK; existing nested-button warnings unchanged. Not every catalogue glyph was visually inspected.

## Rare-character font coverage
- [x] Compare the full LXGW WenKai fonts against the same gaps. Full LXGW WenKai TC v1.330 (the design the app already serves) fixes 48 of 156 handwritten gaps and 35 of 53 every-style gaps, and does not contain 𥐞 or 蟝. Full LXGW WenKai v1.530 fixes 155 of 156 handwritten gaps (only 𠩺 left), 52 of 53 every-style gaps, covers 𥐞 and 蟝, and would move 2,869 characters off the geometric Tutor Rare Han fallback. PlanKai P1 fixes 17 of 156.
- [x] Check the two LXGW variants visually side by side: the v1.530 default variant draws the same handwritten design as the TC variant the app uses, so its subsets can sit behind the existing Kai faces without a style change.
- [x] Owner selected full original LXGW WenKai v1.530, not PlanKai.
- [x] Generate and store disjoint demand-loaded subsets through the shared Kai Extras family, retaining existing exact-form overrides and fallback.
- [x] Verify deterministic source/subset hashes, all 43 stored-font response hashes and exact runtime coverage; 13 focused tests pass. Browser verified matching handwritten 𥐞碭, 㺑㺝, 𬌷㺝 and 蠄蟝 plus exact character hints at 1280/390/1280px. Build OK. Existing nested-button warnings remain unchanged; 𠩺 still has no original-WenKai glyph.

## Unicode character hints
- [x] Fix the shared Han-character check so 𥐞 opens its exact hint in Vocabulary grid and details.
- [x] Check every included Characters Han form plus examples across supplementary blocks; 123 focused tests pass. Browser verified 𥐞 grid/detail hints at 1280/390px and later-block 𱉵. Shared sentence/writing hints inherit the fix; lessons already use Unicode-aware checks. Correct source-note boxes and print-sheet selection too, without changing recorded data or deliberate common-character browser speech substitutions.

## Source-context word cards
- [x] Verify full-word browser TTS for 䗚蟭 and 𥐞碭 in grid/detail speakers; 47 focused tests pass. Browser requests checked with a simulated Mandarin voice; actual device speech remains unverified. Original records and exact syllable/tone scope preserved.
- [x] Verify 媞媞 uses its context-specific secondary tí reading, not primary shì.
- [x] Remove repeated own-word scope, offer source-qualified implied pinyin and retain left-aligned unavailable audio.
- [x] Verify contextual grid/detail cards and narrow/wide Grid/List alignment; test unchanged source records and missing/ambiguous handling. Browser speech requests verified with a simulated Mandarin voice; audible pronunciation was not checked.

# Current request
## Component refactoring
- [x] Repair unresolved CSS tokens and conservatively remove retired stylesheet rules (`ad4d5ed69`); 101 tests, 32 computed-style browser checks and production build pass.
- [x] Complete [R1](reports/component-refactor-r1.md): remove 26 unused UI modules, their mobile hook and 19 dependencies in separate source/dependency commits (`f5c87b1db`, `02bd67b4e`); 145 tests, TypeScript, production build, lock checks and 32 browser style checks pass.
- [x] Complete [R4](reports/component-refactor-r4.md): require the record-card host and remove dormant practice presentation (`f8d9603d1`, `af6530abb`); 194 tests, TypeScript, build, 32 CSS checks and card/navigation/resize browser checks pass. Live hand-drawn Recall remains unverified.
- [x] Complete [R2](reports/component-refactor-r2.md) (`69cfb4141`): shared Button text-size property, 12 redundant declarations and three important overrides removed; 82 tests, TypeScript, build, 56 CSS checks and browser comparisons/interactions pass with unchanged rendered sizes.
- [x] Complete [R3](reports/component-refactor-r3.md) (`7db7b18db`): remove important priority from the shared Button consumer and all six legacy rules; intentionally restore 14px/13px fitted footers with unchanged icon alignment. 89 tests, TypeScript, build, 88 CSS checks, 524 page comparisons and live fitter checks pass.
- [x] Complete owner-selected [R5](reports/component-refactor-r5.md) (`eb1bc5d76`, `f9a36cf41`): extract progress/pictures, drawer and word selector with a type-only contract and shared unchanged lookup; parent 591 lines shorter, all functions unchanged. 253 tests, TypeScript, build, 88 CSS checks and browser navigation/Reveal/reset/resize checks pass; emitted CSS byte-identical.
- [x] Implement owner-selected [R6 font/CSS separation](reports/component-refactor-r6.md): 1,128 ordered faces in `src/fonts.css`, layout CSS 54.64% smaller, updated tooling/guides, unchanged compiled fonts/layout. Build, TypeScript, 88 CSS checks and installer replay pass; two baseline primary-vocabulary-subset test failures and incomplete local CDN font verification remain documented. All selected [refactoring batches](reports/component-refactor-plan.md) are implemented.
- [x] Complete [R7 vocabulary CSS grouping](reports/component-refactor-r7.md) (`825fac3b6`): 324 → 176 vocabulary rules, identical candidate order/descriptors/URLs, automated regeneration guard, no binary merge. Total font rules 980; built CSS 33,322 bytes smaller with unchanged layout. Coverage renewal, authenticated CDN checks and manual hand-drawn Recall remain open.
- [x] Audit [post-R7 loading and remaining checks](reports/frontend-loading-open-checks.md): compressed CSS saves only 1.3–3.7 KB; local cold-load traffic points to data/JS as the larger target. Existing exact cmaps cover 2,224/2,194 of the 2,665 missing primary Kai/Serif points. No application/font changes made.
- [x] Complete [loading batch 1 and published-site verification](reports/frontend-loading-batch-1.md): separate exact lesson-character references from shared summaries and keep Drawing route validation independent of deck data. Shared JS 2.76 MB → 595 KB raw, 340 KB → 115 KB gzip; all six ordinary local cold loads omit the reference chunk and save about 136 KB Brotli JS. All 16 live font URLs pass access/type/size checks; 11 recorded hash/cmap bindings match.
- [x] Complete [loading batch 2 — catalogue/usage demand](reports/frontend-loading-batch-2.md): keep first-entry metadata eager, defer character ranks off Vocabulary grids and catalogue/usage off light routes. Controlled local cold loads avoid 658 KB Brotli on Vocabulary and 1.78 MB on Preferences, Lessons index, plain Sound chart and Tone quiz; preserve first-click rare-Han speech and the newer Lovable hint-ref fix.
- [x] Complete [D3 Vocabulary loading](reports/frontend-loading-batch-3.md): whole-pool compact index, exact visible/selected part loading and full-record card/game guards. Default Words data falls 7.0 MB → 3.9 MB Brotli locally; five cases keep identical card IDs/text. Align all 30,118 Search rows with complete runtime order/fields.
- [x] Complete [F1 font renewal](reports/vocabulary-font-renewal-f1.md): Serif effective gap 3,039 → 0; Kai 3,039 → the owner-approved 50 existing fallback points. Reuse verified font bytes and add a 7,488-byte original-WenKai 17-point subset; retain Kai Variants priority.
- [x] Verify [published D3/F1 loading and fonts](reports/published-d3-f1-verification.md): default Words 10.46 → 4.82 MB gzip versus the earlier published baseline, unchanged record IDs/order, and 306/306 exact font responses.
- [x] Resolve the four stale D2 assertions (`1fd31dd0a`): role labels keep rank metadata and exact links/speakers; whole-form idioms receive exact Vocabulary identities. All 61 related tests and TypeScript pass.
- [x] Recheck Start and reviewed Vocabulary grouping after repo sync: fix retained-ID hydration, duplicate Start bookmark aliases and Roadpath full/compact grouping; retain the latest Roadpath layout and shared Finder overlay. See [the sync audit](reports/frontend-resync-audit.md).
- [ ] Publish the synced Start/grouping UI and repeat live acceptance: the audit still finds the prior D3/F1 build and `/roadpath` returns 404.
- [ ] Reconcile the topic-lesson example handoff with reviewed Vocabulary examples: 287 items have later Tatoeba additions and 249 have other tuple differences; preserve Pass/held decisions and exact source identities.
- [ ] Owner hand-drawn native Recall acceptance remains open. Any further Kai source work must preserve the exact reviewed 50-point fallback scope until a separately reviewed handwriting source is available.

## Practice Reset all
- [x] Reset every mounted character writer through one shared reset signal, not only the dropdown's saved progress; selecting the second and third characters after Reset all must show fresh writing areas.
- [x] Add a completed-writer reset regression and retain the parent Reset all progress-tile test; both focused checks pass. The owner will perform the running Recall check.
## Tone changes recording handover
- [x] Validate the uploaded package and attach only the two source-matched recordings (之一, 忍不住); keep 周一, 第一 and both 十一 entries held for listening review.
- [x] Regenerate public vocabulary/search and frequency outputs; only the changed vocabulary input size/checksum changed in frequency metadata, with every corpus measurement unchanged.
- [x] Pass 81 focused tone/audio tests and vocabulary storage tests; browser-play both new recordings with exact SHA-256-verified CDN responses and confirm 第一 keeps the Mandarin fallback.
- [x] Record that the handover's `import-preferred-pinyin-audio.py` command is absent in this checkout; no unrelated importer was substituted.
- [x] Add Sound chart Compact/Expanded grid switch with original badges and direct exact-recording playback; 23 focused tests pass. Browser verified playback and spelling-click details, shared 32px speaker diameter, original colours, reload, both themes, and 320/390/850/1280/1718px layouts.
- [x] Match decomposition reveal audio to the visible tile reading using the shared primary-reading adapter. Radical 2 regression and all 34 decomposition tests pass; 他 browser check confirms reveal and speaker request the identical gǔn recording, with hide silent.
- [x] Allow main record tabs to wrap as Usage/Draw and Decomposition/Etymology; keep other tab rows unchanged. Verified 320–1280px narrowing/widening, no clipping and tab switching; 16 existing tab tests pass.
- [x] Disable hints on blurred decomposition occurrences and keep owning roots visible; 39 focused tests pass, pictured Vocabulary card verified at 1280px/390px and 我 character card at 1280px.
- [x] Match decomposition grouping mockup with shared Separator after Minimal and Hide translation before Audio on reveal; verified wrapping and zero toggle/thumb movement at 1520px/1280px/390px.
- [x] Prevent decomposition toggle/thumb movement when Hide again appears; measured zero movement at 1520px/1280px/390px, using shared control heights and removing the extra wrapper.
- [x] Add shared Audio on reveal toggle, default off; exact-reading and unavailable-part tests pass, playback triggers verified in both source trees at 1520px/1280px/390px.
- [x] Add the shared revealed-count / Hide again control beside decomposition hiding; reset both sources without changing collapse/depth. Verified on 我 at 1280px/390px and in the focused regression test.
- [x] Add spacing below the common Base/Full depth settings row; measured 12px to the source heading at 1280px/390px.
- [x] Keep the shared collapse chevron beside nested layout icons with names hidden; verified 我/我们 in both source trees at wide/narrow widths.
- [x] Keep tiles visible when collapsed layout names are hidden; preserve glyph collapse.
- [x] Reuse the overlaid slot icon for nested BabelStone groups; verified 我 and 我们 in both source trees at 1280px/390px.
- [x] Make Grid rail icon buttons equal 32×32 squares, including unavailable sections.
- [x] Match Minimal card top bookmark clearance and bottom Trace/Recall/Open clearance; measured equal 14px at wide/narrow widths.
- [x] Space named Hanzi references from parenthesized pinyin/audio in shared meanings; verified the pictured 是的 popup wide and narrow.
- [x] Keep meanings audio circles fully visible; measured complete circle clearance within the expanded accordion and checked the narrow form.
- [x] Remove the independent facts/rank relocation; verified 462 actual resizes, narrow/wide viewports, Vocabulary and optimized CSS with Facts disclosure intact.
- [x] Keep detail-heading identity pills clear of translations; shared heading regression tests and narrow/wide browser checks pass.
- [x] Move identity pills directly from the pinyin line to below the translation; checked 922 actual pointer resizes pixel by pixel in both directions and optimized-CSS transitions.
- [x] Keep shared record backdrops unblurred at every width with stronger dimming.
- [x] Hide the background grid completely while the visible writing mode is Recall.
- [x] Add and verify the shared Structure names toggle for compact decomposition views.
- [x] Show useful variant-only meanings in decomposition/cards and in the readings form; preserve recorded sources.
- [x] Replace per-word recording corrections with one generic rule driven by a generated source-label check.
- [x] Fix remaining mismatched one-character words (长, 得, 为, 哪, 歌, 地).
- [ ] 了 le and 啊 a: need the owner to listen; no other exact recording exists.

- [x] Show the main card first, then preload its selectable forms; immediate switches reuse pending loads.
- [x] Verify cached switching, exact identities, and retained Recall/filter state.
- [x] Reuse word and character lookups and measure example cards together, so a warm form switch redraws in about 0.2–0.4 seconds in the preview.

- [x] Match main-grid Open buttons to footer action styling, with green background and right/final-row alignment.

- [x] Tint main-grid Open buttons green; keep shape/alignment and use solid green on hover/focus.
- [x] Remove grid hide/reveal blur animation, preserving blur and click cycles.

- [x] Skip reserved-space hide-mode fitting; zero layout reads on switches, unchanged grid geometry verified in Glyphs/Vocabulary.

- [x] Skip list filtering, sorting, counts and closed filter-panel choices on hide/blur switches; verify Vocabulary and Glyphs.

- [x] Verify non-focusable Glyphs/Vocabulary containers with no persistent or temporary frame; keep the top fading notice and interactive control focus intact.

- [x] Move library history, text clear and Apply inside the full-width search box; mode-aware eight-entry history, individual removal, Reset beside Filters; verify wide and narrow layouts.
- [x] Apply the same embedded history and whole-box focus treatment to Search everything; preserve Enter-to-open behavior.

- [x] Unify every Apply button and prevent filter popup horizontal overflow after draft changes; verify Glyphs, Vocabulary and global/Start search.
- [x] Show one contextual Apply only: search edits in the search box, filter edits in Filters; never duplicate while the panel is open.

- [x] Separate popover Clear filters from the search-box ×; preserve each other’s settings and verify both library pages.

- [x] Give Hide radicals and Secondary entries matching separate switches; put Reset/Apply on their own line and verify wide/narrow Filters.

- [x] Match Filters and View switch labels to the shared control font size; verified wide and narrow panels.

- [x] Move Glyph quick cards out of View into Preferences; keep default on and verify the global choice survives View Apply/Reset.

- [x] Add and verify immediate R/S filter shortcuts outside search typing; preserve manual draft behavior.
- [x] Add click-open keyboard help in Filters for the R/S shortcuts.

- [x] Add T for immediate Traditional toggling with typing protection, matching draft Filters switch and keyboard help; verify shared Preferences and wide/narrow panels.

- [x] Allow 0–4 and R/S/T in both Filters/View shells; verified wide/narrow panels, typing and nested-card protection.

- [x] Compact Howell and Wiktionary etymology parts into minimal tile-left, reading/translation-right cards; verified 此 at wide and narrow widths.

- [x] Remove outer translation parentheses inside etymology part cards and compact prefaced text parts such as “line up”; source scope preserved and 此 verified wide/narrow.
- [x] Detail heading: three unbreakable blocks — pinyin + reading pill, translation + meanings pill, Traditional + Radical pills (owner 2026-12-25)
- [x] Detail heading: unbreakable blocks must never overlap each other or the top-right corner (audio / reading pill overlay, owner 2026-12-25)
- [x] Detail heading: same arrangement at the same width when narrowing and widening (corner-above state differs around 520–550px)
- [x] Detail heading: Traditional + Radical pills sit below the pinyin (above the translation), like decomposition tiles (owner 2026-12-25, replaces "below the translation")
- [x] Same layout narrowing and widening elsewhere: Usage list height on full-screen cards, glyph grid at ~1000px, lessons fold title at ~900px
- [x] Decomposition and similar tiles: Traditional + Radical pills break onto the next line together, never one alone (owner 2026-12-25)
- [x] Add Minimal decomposition switch with small-space default; verified independent manual overrides and widening.
- [x] Confirm decomposition tiles show the primary meaning through the shared glyph lead; checked visible text with Minimal on.
- [x] Add shared grid Minimal View switch and M shortcut; hide only the requested pills and verify typing/open-card guards in both libraries.
- [x] Preserve all tile badges (including 1–1) in Minimal; hide only the requested text pills.
- [x] Keep Filters Reset/Apply visible with default, draft and applied-state eligibility; verify quiet disabled Apply.
- [x] Make View controls immediate with a persistent Reset-to-defaults button; verify both libraries and panel sizes.

## Hanzi input in Pinyin search
- [x] Share exact recorded-reading matching across Glyphs, Vocabulary and Search everything; containing words only for the typed Hanzi.
- [x] Keep typed forms first, then containing words, then primary and other same-tone reading groups with clear labels.
- [x] Test ordering, tone discrimination, other readings and missing readings; 163 focused tests passed and both grids/global search verified wide and narrow.

## Own words and list entries the library lacks
- [x] Own-words form (Hanzi, numbered pinyin, translation; single or `Hanzi | pinyin | translation` list), kept in this browser and in the workspace file.
- [x] Pasted lists: barred lines add own words; "Not in the library" block edits failed lines in place.
- [x] Verified both forms in the running app, including reload.

## Collection preview and search tabs
- [x] Match add-form preview rows to shared Search everything results.
- [x] Replace Search everything’s tab scrollbar with chevron controls; both changes verified wide/narrow, 15 tests passed.
- [x] Mark exact records already in the destination in both add previews; separate new-card counts, disable all-existing imports, and verify pasted lists plus destination switching.

## Exclude cards held by selected workspace collections
- [x] Share switch and multiselection before pasted-list and library previews, for new/existing destinations.
- [x] Keep excluded rows visible with collection names; ensure counts and submissions omit them.
- [x] Test exact-ID exclusion and verify both destination paths in the running app; 26 focused tests passed.

## List alignment and Minimal controls
- [x] Align List translations across each page and use four wide action columns; verify shared Glyphs/Vocabulary layouts.
- [x] Minimal hides grid usage/phrase/idiom/lesson section buttons, preserving other actions and badges.
- [x] Move keyboard help beside the View popover heading; verify wide and narrow panels.
- [x] Add a shared click-open Minimal hint naming hidden pills and section buttons, and preserved audio/badges.
- [x] Keep collection-count corner badges fully visible on Grid and List bookmarks; verify two-collection cards.
- [x] Minimal also hides frequency ranks and HSK pills, with updated explanatory hint.

## Fixed card section columns
- [x] Keep Decomposition and Etymology below bookmark; other section actions always left; verified Minimal on/off in the browser.
- [x] Extend Minimal section-action hiding to List and its narrow menus; updated hint and verified both layouts.

## Radical badge hints
- [x] Use “Component form of <family Hanzi>” for non-character radical variants across shared stamp hints; reserve dictionary-character wording for exact Characters.
- [x] Verify variant and actual-character hints in tests and the Radicals library; 28 tests passed, 忄/心 live checks passed.

## Substitute stamps and word-internal parentheses
- [x] Preserve word-internal parentheses such as west(ern) as ordinary translation text across shared meanings.
- [x] Replace the separate Substitute pill hint with click-open 代 corner badges on substitute Grid/List and small cards, detail glyphs and form selectors; standalone Practice uses the same stamp.
- [x] Verify translation and badge behavior: 80 focused tests passed; Grid/List, detail glyph and selector verified in the running app.
- [x] Match substitute hints to the radical badge format: “Substitute form of <family>.”, one divider and only the variant/interchangeability clarification; verified Grid/List and detail stamps, 22 focused tests passed.

## Five/six-icon List rows
- [x] Six icons: Trace, Recall, Bookmark above Usage, Decomposition, Etymology; verify standard and Minimal layouts.
- [x] Five icons: Trace, Recall, Bookmark above Decomposition and Etymology; verified Radicals, six-icon Characters and unchanged single-row Minimal.

## List wrapping clarification
- [x] Restore non-Minimal wrapped actions; Minimal remains space-based. Verified Characters, Radicals and Vocabulary in both modes, narrowing and widening.

## Decomposition text visibility
- [x] Rename the switch to “Hide translation and pinyin”; verified grid-style text/audio blur, unchanged tree dimensions and restoration in the app; 33 focused tests pass.

## Detail card container gaps
- [x] Make the detail card's right gap equal to its left gap and the bottom gap the same; verified wide, narrow and back to wide.

## Single-line detail tabs
- [x] Reuse Search chevron scrolling for main detail and shared example tabs; verified 𠂆 and 他 at narrow/wide widths, scrolling without selection changes, and 25 focused tests.
- [x] Hide the left chevron at the start and right chevron at the end, globally; verified both edges on the exact 𠂆 card and Search, with 26 focused tests passing.

## Search short-results layout
- [x] Prevent remembered short heights from clipping results or pushing the pager outside the form; verified a 280px remembered height with one result and a larger result set.
- [x] Match record forms' unblurred dimmed backdrop; verified auto/remembered height, narrow/wide and short viewports, including widening again; all seven Search tests pass.

## Content-calculated Search height
- [x] Calculate height before/after search from controls, at least four rows, section gaps and bottom padding; verified oversized remembered height is ignored for short results.
- [x] Verify empty, one/two/many results, tab switches, clearing and narrow/wide resizing with unblurred background; shared legacy Search sizing also checked in code.
- [x] Remove Draw from Search everything; verified recalculated controls, exact bottom padding, and all seven Search tests.
- [x] Search everything: four rows is only the minimum; longer results keep the earlier height behaviour (auto up to the screen, dragged height remembered); top-align the window like other detail forms.

## Detail shortcuts and shared keyboard keycaps
- [x] Add U/T/R/D/E detail shortcuts; verified character/word modes, offscreen scrolling, typing, modifiers, IME and modal guards.
- [x] Share muted Search-style keycaps across View, Filter and navigation hints; verified View/Filter appearance and hidden inline keys on touch.
- [x] Give all single-character keycaps identical centred 18 × 18 boxes, including “1”; browser dimensions verified.

## Sound chart immediate filtering
- [x] Apply Sound chart search and dropdown filters immediately, keeping URL/history and exact-tone selection.
- [x] Embed recent searches in the Sound chart search bar; verified wide and narrow screens, with 38 focused tests passing.

## Neutral warning placement
- [x] Show triangle on the Neutral tone tile inside the sound detail card, including while another tone is selected.
- [x] Remove triangles from the small grid tiles; verified detail warning with tone 2/neutral selected and at narrow width.

## Sound card hint and tabs
- [x] Replace native neutral-warning title with the shared formatted click hint; remove repeated text below tiles.
- [x] Keep Secondary entries at the right of the shared single-line tab row with overflow arrows.
- [x] Verified hint interaction and tab placement wide, narrow and back to wide.

## Shared readings audio alignment
- [x] Align All readings capsules after a shared pinyin column; verified identical left edges in wide and narrow forms.
- [x] Preserve the shared 8px inline pinyin/audio gap in meanings and etymology; verified 的, 是的 and 此.

## List Open action
- [x] Reuse the shared circled Open control at the far edge with a wider gap/divider; exact record navigation verified.
- [x] Keep all options in narrow ⋯ menus even in Minimal; verified all four glyph libraries and Words/Phrases/Idioms, roomy and narrow, both modes.

## Consistent Minimal card edge gaps
- [x] Match left Hanzi/Trace clearance to right Bookmark/Open clearance using the shared spacing token.
- [x] Verify all four edges are 14px on Characters, Components, Radicals and Vocabulary at 1368px, 630px, 390px and restored 1368px widths.

## Narrow List chevron placement
- [x] Place the shared Open circle directly below Bookmark in narrow List rows; preserve roomy layouts.
- [x] Checked Characters, Components, Radicals and Words/Phrases/Idioms at 833px, 390px and restored roomy widths in both modes; verified shared circle styling, complete menus and Open navigation.

## Wrapped List pronunciation pairs
- [x] Stack each translation below its own pinyin/audio when pairs move below Hanzi (owner’s revised choice), retaining roomy aligned columns.
- [x] Reduce within-record divider opacity to 30%; verified 发 and 干 at 959px, 390px and restored roomy widths in Minimal and non-Minimal.

## One bookmark circle and one Open circle everywhere
- [x] Small Grid/List cards reuse the shared Open action and bookmark circle; Grid rail icons use the same circle as List rows.
- [x] Measured identical size, border, shape and icon size on List (1280/833), Grid (1017) and "In a word" small Grid (1017/390/1017) and small List; added a stylesheet guard test.

## Central icon controls (bookmarks, audio circles)
- [x] Detail heading, Start cards/rows, game result rows use the shared bookmark circle; old footer bookmark, game-row toggle and their styles deleted.
- [x] Start shuffle button reuses the same quiet circle so it matches the bookmark beside it.
- [x] Removed overridden/dead audio size rules; standalone speakers measure 32px everywhere checked; guard test lists the only permitted size rules.
- [ ] Not checked in the browser: game result rows (Flashcards/Drawing) and hint popups.

## Sounds alike and audio capsule spacing
- [x] Remove the speaker-only hover fill; checked the pictured piāo control at 1280px and 482px.
- [x] Centralize audio-line target spacing for both links and card-internal spans; measured equal 11.5px outer clearance in Grid, List and details, with narrow/wide restoration.

## Character of the day Open
- [x] Reuse the main-grid labelled Open styling with the existing shared action; verified wide/narrow appearance and record navigation.

## Random phrase and idiom audio
- [x] Single-speaker capsules use the shared 32px circle and 16px icon; verified Phrases and Idioms wide/narrow/restored wide, with balanced two-control capsules retained.

## Random Sounds card audio spacing
- [x] Give the recorded-tones label the shared 8px gap before its audio circle; measured wide/restored wide and preserved the compact layout’s hidden count and shared 32px speaker.

## Restore Minimal Decomposition
- [x] Restore the existing Decomposition action in Minimal Grid and List; keep Etymology hidden.
- [x] Verify Bookmark remains on the right at roomy and narrow widths (1867/390/1867); narrow List menu retains Decomposition.

## Narrow tone-pair browsing
- [x] Reuse the shared dropdown and tone pills for First-tone / Second-tone filtering, with URL history.
- [x] Stack cards before audio wraps; verified both modes, Neutral, reload/Back, wide/narrow resizing and shared tone-control appearance.

## Tone-pair navigation transition
- [x] Keep selector mode through the side-menu → bottom-navigation change without changing the shared controls.
- [x] Verified 824 actual resizes across full/slim menus and both tone filters: one switch per direction, no audio wraps, same layout at the same width; fresh loads retain Neutral. Browser regression saved.
- [x] First-tone column now says Tone 1–4, sharing the top-row axis styling; verified matching size, weight, colour and gap.

## Tone-pair mockup axes
- [x] Add the mockup’s horizontal Second syllable axis and vertical First syllable axis; preserve card styling and narrow selector mode.
- [x] Compare the running matrix with the mockup at 1946/1280px; verify axis alignment, narrow hiding, and one transition per direction with full/slim menus and both filters.

## Derived stroke orders in Draw
- [x] Load the exact-ID sidecar lazily and validate every parent binding; focused tests cover missing and changed evidence.
- [x] Initial read-only display superseded by the updated drawable-geometry handoff below.
- [x] Place the shared warning triangle beside the Draw tab label and omit “(unverified)” from displayed text.
- [x] Verify 𠂆 and the Components record wide/narrow, normal writing, reload and invalidated parent geometry in the preview.

## Drawable inferred forms (updated handoff)
- [x] Validate schema-v2 practice geometry and exact parent/asset bindings; all 53 assets checked.
- [x] Connect the existing Trace/Recall writer, preserve recorded-outline priority and Recall locks; replace report-only content.
- [x] Verify native practice (106 engine rounds plus real mouse Trace/Recall on 𠂆), Play/Pause/Resume/Reset, 390/949/1280px layouts, Components, recorded outlines and corrupted parent/asset rejection.

## Shared decomposition controls
- [x] Share depth, Minimal/names and hidden-content controls above both source headings.
- [x] Verify independent tile reveal and shared settings in focused tests and the selected word’s 1280/390px preview.

## Half third tone
- [x] Mark 3+1, 3+2 and 3+4 cells with shared hints and add one Tone changes case using “Half third tone”.
- [x] Verify exact pools and unchanged recordings: 44 focused tests pass; all three shared hints and the collected case checked at 1280px/390px.

- [x] Replace half-third cell hints with a shared footer remark and faint green borders; detail wording retained, 1280/390/1280px checked and 44 focused tests pass.

## Tone-pair warning markers
- [x] Replace all special borders/glows with top-right shared clickable warning triangles and case-specific hints; all eight hints verified at 1280/390px without changing selection, equal resting borders checked, 44 focused tests pass.

## Library audio on reveal
- [x] Reuse View switch with default-on audio, retaining exact card readings and existing reveal cycles; no added styles.
- [x] 60 focused tests pass. Browser checks Glyphs/Vocabulary Grid and List, identical reveal/manual recording URLs, silent later clicks/off, Reset and matching switch sizes at 1280px/390px; build OK.

## Practice chevron mid-alignment
- [x] Centre the Trace/Recall previous/next character chevrons on the writing square's own mid line, in both switch placements (switches inside the square, and switches above it when the square is small).
- [x] Keep the resize grip in sync: the room around the square lives on the stage, so dragging the square's size moves the chevrons with it. Verified 328px, 430px (switches inside), 248px narrow and 143px after a shrink drag — offset 0.0 in every case.
- [x] Guard test for the alignment contract plus the existing 41 practice page tests pass; build OK.

## Reviewed vocabulary UI alignment
- [x] Replace added grouped controls with existing reading/speaker controls, expose recorded alternatives consistently, and remove inline licence text. No new components or styles.
- [x] Verify focused tests and wide/narrow UI against the shared reference controls; preserve Simplified headings, exact audio bindings and compatible form URLs.

- Verified grouped 恶心 popup speakers and exact 噁心 URL at 1280/390px; primary heading retained. Shared-popup and changed card/search tests pass. Known unrelated 爱 idiom assertion remains unchanged; audible playback and live hand-drawn Recall were not tested.

## Roadpath shared UI
- [x] Remove Roadpath-only CSS and chip component; reuse shared cards, selectors, buttons, audio and HSK pills.
- [x] Check shared-control appearance and Roadpath navigation at wide/narrow widths; no overflow or page errors.

## Start mastery-path card
- [x] Add a stationary neon edge and match the resolved library-card width without changing random records.
- [x] Keep the card short with square corners, as clarified by the owner; verify wide/narrow layouts.

## Roadpath layout regression
- [x] Restore original Roadpath structure and compact strips after the incompatible full-card replacement.
- [x] Change only the Roadpath speaker to the existing common audio control; leave other original controls and layout unchanged. Verified 32px foreground speaker, tone selection/URL and compact tiers at 1280/1962/390px.

## Character of the day card span
- [x] Span the card across two library columns when the grid below has three or more, one when it has two, and full width once the hero stacks; shorten it at the same time.
- [x] Verify the card's left and right edges against the grid below at 1962/1390/1100/700/390px with no overflow; focused span test, shared control tests and build pass.
