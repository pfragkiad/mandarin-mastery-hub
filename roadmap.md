# Current request
- [x] Correct case-insensitive lowercase pronunciation headings and exact-tone recording lookup; 舍 retains separate surname/residence word entries under shè. Hint, residence All meanings and All readings verified at 1280/662px; 71 focused tests pass.
- [x] Enable shared perfect-score confetti in the Preferences handwriting preview; real recorded 大 strokes verified in Trace/Recall and with the setting off, seven focused tests pass and build OK.
- [x] Match Admin access to the four-state mockup; empty, typed, retained error, visibility, Enter and simulated unlocked/Lock states verified at 1280/1594/390px; 12 focused tests pass and build OK.
- [x] Match Finder tile reading/audio spacing and speaker border to the shared small reference card; single/multiple readings measured at 1280/390px, Grid/List verified and 16 Finder tests pass.
- [x] Replace etymology History symbols with the shared two-handled, three-legged 鼎 icon; history icons retained, character/vocabulary rails and quick-card actions verified live; 17 focused tests pass.
- [x] Match all form resize handles to the outside solid-grey pill mockup, keeping internal scrollbars separate. Details/readings/hints/search/collections/sounds/Finder verified at 1594 and 1280px; hint 1:1 drag, fixed left edge and reset pass; 47 focused tests pass, build OK.
- [x] Strip classification-only Kangxi wording from primary/fallback meanings and the Unihan overview while retaining exact source metadata; 鸟 verified live and 49 focused tests pass.
- [x] Use one bordered 16×56 visual resize handle for readings and detail forms, preserving positioning and drag behavior; identical live styles at 1639/1280px and 71 focused tests pass.
- [x] Match hint resizing to the readings grip: 90px drag adds 90px, left edge stays fixed including width limit; four screen sizes and 53 tests pass.
- [x] Restore 400px hint default with a viewport-limited maximum and shared width grip; drag, keyboard resize, reset, reopen and fixed hero/footer verified at four screen sizes; 52 shared tests pass, build OK.
- [x] Keep hint hero/X and footer actions fixed outside scrolling readings; verified stationary controls and dismissal at four screen sizes, with 24 hint tests passing.
- [x] Reflect exact matched reading/meaning in detail headings, with secondary pills before counts; 尽/令 headings, both popup Current markers and reload verified at 1280/390px.
- [x] Name the red hint pill Secondary reading, distinct from Secondary meaning; dual 行 hint browser and two focused tests pass.
- [x] Carry exact secondary-meaning matches into Characters/Search cards and hints with an independent green pill; 令 honorific title and 行 commercial firm verified.
- [x] Mark exact meaning Current in both forms, expanding on every opening while retaining secondary-reading Current; repeated wide/narrow grid/hint/Search openings pass.
- [x] Test primary/secondary reading-plus-meaning cases and verify 令 honorific title wide/narrow; 83 shared tests, two focused hint tests and 16 heading tests pass, build OK.
- [x] Move the hint Secondary pill into the count row directly before +N readings. Browser verified 令 at 1280/390px and repeated Current openings; focused hint test passes.
- [x] Make Secondary a bordered shared pill in secondary-card hints; omit redundant Secondary pills in All readings while retaining Primary and repeatable Current. Verified 令 lǐng at 1280/390px, repeated openings, seven focused tests and build OK.
- [x] Preserve secondary-card quick hints with the exact reading’s main meaning and Secondary pill; repeat +N readings openings restore Current in wide and narrow forms. Ten focused checks pass; browser verified 令 lǐng twice at both sizes.
- [x] Mark the exact secondary-card opener with a red Current pill in All readings, retaining green Primary. Shared Glyphs Grid/List, Search everything and Sound chart openers audited and wired; 令 lǐng verified in wide popup/narrow sheet, nine focused tests pass and build OK.
- [x] Keep tall quick-card hints inside the viewport with vertical scrolling; verified 行 at 1741×1215, 1280×1800, 390×844 and 740×480, top Close/bottom actions and nested All readings. Shared provider audited across libraries, Start, lessons, Flashcards, sentences, decomposition and etymology; four readings tests pass, build OK.
- [x] Correct 只 zhī word-form playback and its hint speakers without substituting the character's primary zhǐ reading. Browser verified word form, hint hero/group, distinct zhǐ word and Saved flashcard; 54 focused audio/hint/flashcard tests pass and build OK. An unrelated existing 好 translation-group count assertion fails in the broader hint file; left unchanged.
- [x] Add shared exact-ID bookmarks to idiom small cards; browser saving verified.
- [x] Add shared exact-record Details chevrons to idiom small cards; browser navigation verified.
- [x] Apply three-line idiom fit and row-synchronized stacking; 黑 idiom rows verified, 33 shared tests pass.
- [x] Arrange example search, Frequency and Grid/List in one shared toolbar with pagination below, matching the mockup. Browser verified wide/narrow alignment, List switching and source changes; 14 existing tests pass.
- [x] Add local frequency-source selectors to applicable In a… lists, sharing existing menus and preserving outer library/Preferences. Verified glyph parent/word, graphical and Sound chart/Tone changes lists, local rank labels and reload restoration; 59 focused tests pass and build OK.
- [x] Make depth controls source-specific, with independent expansion and completed comparison for a single combined view. 雨 separate expansion/reset and 永 combined expansion verified in the browser; 31 focused tests pass.
- [x] Keep the current decomposition mounted while expanding, with delayed overlay feedback outside layout. Browser verified identical tree dimensions during controlled slow loading at 1280/390px and successful expansion/reset; 27 shared tests pass, strengthened retention regression passes, build OK.
- [x] Keep Full depth immediately next to each source title with an 8px gap, not at the far edge; browser verified 1280/390px and expansion/reset, build OK.
- [x] Place Full depth at the right of both decomposition source titles; verified alignment at 1280/390px and unchanged expansion/base reset, four focused tests pass and build OK.
- [x] Render owning root glyphs through the shared decomposition row with identity colour, pinyin/audio and meaning. 雨 gold radical #173, yǔ and rain verified in both sources at 1280/390px; expansion preserved, 27 shared tests pass, build OK.
- [x] Add independent partial/full decomposition extension, owning glyph roots, collapsible nodes and waiting feedback. Verified 雨 partial/full expansion, collapse/reopen, base reset and contained 390px trees; 30 focused tests pass and build OK.
- [x] Resolve exact reviewed component primary meanings in details/cards; 占 heading and popup verified at 1280/390px, with 26 focused tests passing. Distinct definitions retained.
- [x] Explain the universal primary-meaning rule and check radicals: confirmed combined original definitions can remain there; no radical behavior changed during discussion. The radical-family versus lexical-reading boundary awaits owner clarification before any extension.
- [x] Centre copy icons beside Hanzi in conversations and all sentence examples, including ordinary teaching examples; exact copying and text-centre alignment verified at 1280/390px, with shared sentence tests passing.
- [x] Use the existing bordered speaker + AudioLines control in reading hints; exact 占 zhān/zhàn links and shared border verified in wide popup/narrow sheet, with seven focused tests passing.
- [x] Add shared copy icons beside conversation sentences in lessons; exact Chinese/punctuation copying and no hint opening verified at wide/narrow widths, with focused copy tests passing.
- [x] Mask embedded Hanzi in Recall translations/notes, progress hover text and Drawing prompts, preserving English/pinyin and raw records. Browser verified 多少 Recall/Trace switching, narrow layout and a controlled Drawing clue.
- [x] Match Recall's current-stroke hint after three failed Drawing attempts; browser verified no hint before three, current-stroke highlight after three, hidden outline and no automatic advance; 25 drawing tests pass.
- [x] Hide single-character word context in Drawing; retain multi-character clues and use the shared bordered-speaker spacing. Browser verified both round types and narrow layout; 25 drawing tests pass.
- [x] Keep shared small-card List selection borders inset; supplied 一般 and Tone pairs verified at wide/narrow widths, Grid unchanged and build OK.
- [x] Include both 一 cases in the shared following-tone selector; browser-verified separate pools and disabled unavailable cases.
- [x] Add following-tone choices above 不/一 detail word lists; 不 starts with tone 4, neon tone-4 emphasis, All tones comparison and URL/reload restoration verified at 1280/390px; 43 related tests pass.
- [x] Colour each Tone changes “In a word” Hanzi tile with its syllable’s original dictionary-tone colour; browser-verified 儿 orange / 子 neutral grey at wide and narrow widths, with 17 focused tests passing.
- [x] Make each Tone pairs/Tone changes word-grid speaker both play its exact recording and select that word card; browser-verified playback without a selection-triggered pause, exact selection and URL behavior on both pages.
- [x] Enlarged Shuowen passage characters and enabled shared character hints without direct navigation. Browser-verified English click and Advanced Chinese keyboard hints at 1280/390px; 20 source-text and hint tests pass.
- [x] Unified decomposition, source, etymology, vocabulary/reference and form-selector tile stamps with the shared independent click hint and smaller inner hover target. Browser-verified 前’s exact ⺝/刂 tiles, contextual 月 #130 in 腰, wide/narrow views, form selection, Recall exclusions, Finder and Start/main-grid regression; 72 focused tests pass. Also corrected remaining facts/quick-card radical labels and Finder/progress overlay styles.
- [x] Main Glyphs/Start radical stamps share independent click/keyboard hints; main Hanzi hover frames use the same smaller glyph-relative size as Words/small cards. Browser-verified Start and wide/narrow Glyphs; 21 focused tests pass.
- [x] Matched sidebar/bottom navigation order; Lessons and Collections follow all games below their divider. Added shared random Tone changes card; browser-verified shuffle, exact Details and narrow expansion; 13 sampling/navigation tests pass. Existing unrelated HSK hint test still fails.
- [x] Replaced Merge with Add / New collection dialogs using shared checklists and exact-ID summaries. Verified both actions, cancellation, unchanged sources, reload persistence and narrow layout; 39 focused tests pass.
- [x] Hide empty topics/subtopics after Apply; retain additional classifications only from matching multi-topic entries. Verified Leisure, Sports and Numbers menus against recorded memberships, All topics clearing and the narrow drawer; 58 focused tests pass.
- [x] Restored duplicate-display suppression for source-modified BabelStone trees: 七 and 永 show only the matching G-source breakdown, genuinely different structures remain, and strict parsing/identity/geometry stay unchanged. Browser verified at 1280/478px; 101 focused tests pass.
- [x] Restored 七 and 永’s modified-source breakdowns as trees, retaining their full source notation in the information note without changing strict matching, contextual identity evidence or geometry. Browser-verified both at 1280/478px; 67 focused tests pass.
- [x] Separated pinyin helper from Hanzi/EN, enforced an identifying prompt (including legacy saves and shortcuts), and verified hand cursors and two-click reveal behavior in both libraries; 320px View controls fit; 30 focused tests pass.
- [x] Added direct PDF download and A4/Letter paper sizing; browser downloads verified with exact PDF dimensions, reviewed rendered A4/Letter pages, tested multi-page exports and Letter printing; 10 focused tests pass.
- [x] Shrank the tone-change cards' Hanzi symbol to the shared grid-card size so two characters (轻声) stay inside their column; browser-checked all five cards at 1202/407/320px in print and handwritten styles with no overlap; 33 tone tests pass.
- [x] Fixed structured translation references before pinyin segmentation; 子’s zi meaning now shows 椅子 with exact pinyin/audio and chair below. Verified at 1280/407px; 27 meaning tests pass.
- [x] Preserved one/two-form selectors and fixed available-width wrapping for larger groups; browser-verified 网, 襾/西, 刀, 马 and idiom pairs at 320/407/580/1280px, equal widths, readable labels and exact substitute selection; 11 focused tests pass.
- [x] Audited every search box and kept the typing field on a full row on smaller screens, with other controls below. Browser-verified Search everything, Glyphs, Vocabulary, Lessons, Sound chart, Graphical components and detail examples at 407/320px; wide Search everything remains one row.
- [x] Kept Search everything's typing box usable by wrapping its whole action group below when space runs out; fixed the inherited 260px basis found at 320px and verified phone/wide layouts.
- [x] Showed the shared 1-1 pill between recorded Simplified/Traditional idiom forms with idiom-specific evidence text and unchanged character-pair validation. Browser-verified 后顾之忧／後顧之憂, its hint and centred marker at 407/1280px.
- [x] Replaced the tall List Forms strip with the approved dedicated Forms column on wide rows, retaining full-size tiles and compact equal-height closed rows; narrow wrapping, all glyph tabs, expanded meanings, four-variant 网, copy/reveal behavior and Grid verified in the browser; 20 focused tests pass.
- [x] Fixed List metadata inheriting the Hanzi font. Browser comparison with a real small reference card confirms DM Sans, 12px, weight 500 and 16px line-height for List rank and Radical pills.
- [x] Confirmed List rank and Radical pill retain shared 12px/500/16px typography, original rank-tier colour, and gold outlined Radical pill; verified hide/reveal and exact variant copying in the browser.
- [x] Applied Option B: one primary full-size List tile and a wrapping Forms strip below meanings. Browser-checked Characters/Components/Radicals at 1280/1387/2200/400/320px, expansion, exact copy, inert source-only forms, hide/reveal and unchanged Grid; 20 focused tests pass.
- [x] Removed action-induced gaps in expanded List meanings and restored the selected rank/identity pills below pinyin. Checked wide/current/narrow screens, all seven List tabs, source switching, whole pills and unchanged Grid; 29 focused tests pass.
- [x] Applied the designer's List layout: wide Hanzi/reading + central meanings + right action grid and two-column expanded examples; narrow meaning below with bookmark/menu, one-column examples and separate long-phrase reading rows. Preserved fonts, colours, pills and Grid. Browser-checked all seven tabs at 1642/400px plus Characters/Words/Idioms/Phrases at 1280/1000/800/320px; 29 focused tests pass.
- [x] Gave List rows' Hanzi tile equal breathing room by raising the space under the action line to the original 18px space below the tile (bottom space unchanged). Browser-checked both libraries; pills stay centred.
- [x] Kept the readings-form resize grip outside its scrollbar; browser-checked scrolling, resizing and viewport clearance at 1280/1642/640px with a reserved scrollbar, and 11 focused tests pass.
- [x] Removed the entire rank/strokes secondary header from both libraries’ List view; browser-checked 1642/1280/360px, with the action line intact, no overflow and Grid headers unchanged.
- [x] Put all List actions on one left-aligned first line in Trace/Recall/usage/decomposition/etymology/bookmark order, selected rank/strokes on the second. Both libraries checked at 1642/1280/360px: one action line, no overflow, Grid unchanged; 9 tests pass.
- [x] Show only the selected frequency rank in all List items; browser-verified Subtitles/Podcasts source switching in both libraries.
- [x] Capped Glyphs and Vocabulary at 1400px on large screens, keeping their headings, controls, pagination and Grid/List records aligned; browser-checked both pages at 2200px, the current 1553px viewport and 420px with no overflow.
- [x] Checked meaning-pill identification against the frontend handover: all 164 terms and the exact-context audit match; readings-form pill example and 98 focused tests pass.
- [x] Checked Grid/List and folded menus across Characters, Components, Radicals, Strokes, Words, Phrases and Idioms; disabled labels now match available section names.
- [x] Restrict Web search links and the Preferences option to verified admins; non-admins receive an off effective preference even with an older enabled save.
- [x] Keep Draw’s character selector, square and controls in a fixed left column independently of Strokes visibility; browser-check locked/revealed Recall and pinned/hidden/floating Strokes at wide and narrow widths.
- [x] Draw and Decomposition/Etymology character selectors now show 要’s primary reading yào and primary meaning “to want”; Draw has exact-reading audio in both views and decomposition retains audio on its selected card. Browser-verified both closed cards and dropdowns; 10 focused tests pass.
- [x] Allow horizontal-only resizing of the anchored readings form through the shared width grip; the width is not remembered after it closes. Browser-verified the form widens without flipping to the other viewport edge, the phone sheet keeps no grip, and 50 focused tests pass.
- [x] Trace/Recall: the headword no longer shows the "Reveal this character?" confirmation once the practised character is finished or revealed. Browser-verified on 不要 (hero target disappears after revealing 要); 4 focused tests pass.
- [x] Restore the original side-by-side reading/meaning alignment without changing the approved typography or content.
- [x] Add subtle alternating grey backgrounds per reading section, stable during expansion.
- [x] Show "possessive particle" as a pill in the reviewed readings form.
- [x] Refine stacked examples: larger Hanzi, bare pinyin, unquoted translations, closing parenthesis after translation, and grey upright parenthetical explanations.
- [x] Remove parentheses from standalone explanatory notes; keep them grey/upright and leave translation-internal parentheses unchanged.
- [x] Restored All readings and All meanings titles to the meaning text's body font at semibold weight; browser-verified matching font/size in popup and sheet.
- [x] Stacked recognised dictionary examples in readings forms as exact Hanzi + pinyin/audio above their translations; preserved source text, audio bindings, alignment and no horizontal overflow. Browser-verified both forms at 1280/420px; 58 focused tests pass.
- [x] Scoped the readings title font away from the accordion's first-meaning heading; browser-verified matching meaning typography and pinyin/translation alignment for All readings and All meanings in popup and sheet at 1280/420px.
- [x] Aligned readings pinyin with translation text and kept the default audio gap; browser-verified at 1280/1190/420px in popup and sheet.
- [x] Removed reading expansion background tint, preserving the Unihan overview; verified unchanged colours in popup and sheet.
- [x] Aligned readings audio borders with meaning text and removed empty alternative-only tracks; measured matching left edges and 8px note gap at 1280/1190/420px.
- [x] Show 的’s grammar once under de with scoped dì/di references and distinct meanings/audio retained. Checked shared card/search/sound/lesson/practice/game entry points; browser verified at 1280/886/420px; 33 tests pass.
- [x] Removed readings resize handles and saved sizing; browser-verified title dragging and no horizontal overflow; four focused tests pass.
- [x] Made the readings popup draggable by its heading and aligned Unihan definition with numbered meaning text; checked both popup placements.
- [x] Put List meanings pills beside the primary meaning when room permits, otherwise below; browser-checked both libraries at wide/narrow widths.
- [x] Make List meaning pills count the additional items actually displayed; checked 的 and 谢 at wide and narrow widths.
- [x] Reused shared pinyin/audio spacing and corrected above-pill resizing with a top-edge grip; browser-checked inward/outward drags and saved size.
- [x] Removed overflowing negative list margins and horizontal scrolling; checked expanded 360px popup and 420px sheet.
- [x] Unified actual small-grid cards and List rows through one shared content style. Compared the same 有 word: pinyin, meaning, rank and pill font size/weight/line-height/color now match, as do the glyph box dimensions. Checked both libraries at wide and narrow widths.
- [x] Stacked each readings-form pinyin/audio header above its numbered meanings; Primary follows audio; single-sense entries show 1. Confirmed matching number/text edges, retained expand arrows and resizing at 1280px/420px; 14 existing readings tests pass.
- [x] Corrected List rows to SMALL reference-card styles (64px glyph boxes, shared 15px pinyin/16px meaning), pinyin above the primary meaning, and aligned numbered meanings on expansion. Checked both libraries at 1280px and 420px; closed previews retain two-line ellipses; 15 focused tests pass.
- [x] Replaced the earlier main-grid comparison with the owner's clarified SMALL reference-card styles; the List-only fold-out, ⋯ menu and Details controls remain.
- [x] Rebuilt the List row from the owner's mockup: header pills + bookmark + "⋯" actions menu (Usage, Trace, Recall, Decomposition, Etymology only when recorded, divider, Web search), fold-out arrow for further meanings (primary repeated only when its two-line lead is cut), first meaning on two lines max, large Details arrow on the right.
- [x] Made the List row's four actions (Usage / Trace / Recall / Web) icon-only like the rail beside them, keeping their hover hints and accessible names; grid cards, detail panels and Start still show their words. Browser-verified at 1044px and 420px in both libraries.
- [x] Keep List view a list at every width: the choice no longer falls back to cards below 1281px, the Grid/List toggle stays available on phones, and narrow rows move their actions below the record instead of squeezing the reading and meaning. Browser-verified in Glyphs and Vocabulary at 1288/900/700/560/420/375px.
- [x] Fix List reading/meaning wrapping as the available row width decreases, preserving the action columns; verified both libraries at 1809/1352/1282px and in a 620px container.
- [x] Limit List translations to four lines with ellipses; retain the exact selected reading and full detail text. Browser-verified ellipses on 的; 21 shared-card tests pass.
- [x] Unified every detail/form/menu/quick-card dismissal X through the original detail-form CloseButton; removed competing hint/readings/menu sizes and styles while preserving placement and actions. All 73 focused tests pass; browser-verified matching detail/search/readings/narrow-sheet buttons and successful dismissal with no page errors.
- [x] Remembered the last 10 submitted search terms in separate first-party cookies per searchable library grid and global search; shared Recent searches menus draft selected terms for Apply. Verified reload persistence, global/grid isolation and narrow screens in the browser, with focused tests.
- [x] Marked the primary reading in the All readings form with a green "Primary" pill in that row's pinyin column; 14 focused tests pass and the 了 form is browser-verified with all translations sharing one left edge.
- [x] Built `meaning-label-pill-review.md` listing all 81 recorded parenthesised meaning-label candidates exactly once, with recorded examples and blank pill/prose decisions; marked the four-word rule as temporary and verified counts/display statuses.
- [x] Replaced the 40-character usage-label pill limit with a four-word limit; "(when used before a noun of location)" and other longer labels render as italic parenthesised prose on cards and in All readings.
- [x] Audited all recorded meaning labels: four exceed four words, two were already prose, and the two remaining cases now follow the rule; 65 focused tests pass and the 尽 card and All meanings are browser-verified with no page errors.
- [x] Reran duplicate Component-parent suppression and exact declared-Radical tests alongside decomposition priority; no duplicate/incorrect membership introduced.
- [x] Confirmed all 1,811 known Hanzi leaves are Components (the only other leaf is ？); BabelStone counts match the supplied 1,770/15/3/8/353 categories.
- [x] Verified the existing declared-only Radical rule remains unchanged.
- [x] Applied exact Component → Character → Radical priority to decomposition references, with family-qualified radical-only forms and original stroke/graphical records retained.
- [x] Verified 桌’s recorded decompositions and 木’s declared-only usage in the browser; 171 focused tests pass.
- [x] Restricted Radical component examples and exact-form references to matching metadata; 103 focused tests pass and both 木 lists exclude 休/床 in the browser.
- [x] Restricted Radical character examples to the Radical shown in each character’s metadata; 木 includes 本 and excludes 休/床.
- [x] Added shared tooltips explaining Characters, Components and Radicals “In a character”, plus Radicals “In a component”; browser-verified all explanations.
- [x] Added the shared “In a character” usage tab to Characters through exact BabelStone membership: 杲 lists 桌; component 卓 keeps 桌 through BabelStone plus the recorded Hanzi decomposition, without duplicating Hanzi lists onto Characters.
- [x] Characters show the tab only when exact decomposition parents exist; ordinary 桌 has no loading or disabled empty tab.
- [x] The nonempty Characters tab alone uses the existing character-green token and italic text; Components keeps ordinary tab styling.
- [x] Added exact-source and empty/nonempty regression coverage; 46 focused tests and typecheck pass, browser-verified both parent lists, styling and the empty case with no page errors.
- [x] Simplified–Traditional information notes state the one-to-one relationship and unchanged Taiwan/Hong Kong traditional form directly, without checking reports, table rows or software versions.
- [x] Merged only the owner-approved non-lexical component forms 乛→乙, 灬→火, 覀→襾 and 纟/糹→糸 through a closed exact-form exception; canonical → simplified combining → Traditional combining order, exact records/strokes/decomposition/ranks/bookmarks/notes and family reading/audio preserved. Browser-verified every merged card, direct 乛 details, 糸→糹 selector navigation, excluded 西/乚/王/阝/⺀ cards and phone layouts with no page errors; 87 focused tests pass and the preview build is clean. The older unrelated 王 dictionary-text assertion still expects superseded wording.
- [x] Kept full primary-reading meanings in details only and first meanings on cards (Sound chart: selected reading); component-owned translations remain independent. Hint reading and meaning counts sit side by side; browser-verified 一’s three hint kinds and full component detail, 19 focused tests pass.
- [x] Capped usage-label pills at 40 characters, leaving longer explanations as italic prose in cards and All readings; component/radical cards use the primary reading's authored first meaning only when their displayed own/fallback text exactly matches that validated reading. Component 一 shows “one” +2 meanings, radical 几 remains “small table”; desktop/phone browser checks and 49 focused tests pass.

# Wider grid cards
- [x] Widened the shared container from 1510px to 1580px and the wide-grid card width floor from 380px to 400px; Glyphs, Vocabulary and Start now reach about 487px per card at 1946px, with no wrapped controls, overflow or page errors at wide, medium and phone widths; five column-fit tests pass.

# Primary card meanings
- [x] Applied “primary meaning of the primary reading” to ALL character cards: grid, small cards, quick hints, Start, Search, Finder, Flashcards, Sound chart and Practice tiles use authored compact leads/counts; 要 shows “to want” +8 meanings, its popup lists nine reviewed senses, detail headings and paired related-character exceptions stay intact. Real-card/browser checks, generator checks and focused suites pass; four unrelated current-record hint-navigation tests still fail on their existing Trace/Recall expectations.

# Global search paging and learner priority
- [x] Order each match group by HSK level, then spoken and written frequency.
- [x] Replace the 50-row cap with shared 10/20/50 pagination and preserve history return state.
- [x] Add focused ordering/paging tests and verify wide and phone layouts.
- [x] Remove Expand window; resizing belongs only to the existing handle.

# Secondary readings in the Sound chart and readings form
- [x] Mark secondary readings on Sound chart character cards (pill + readings form), keeping the exact reading, meaning and audio.
- [x] Add the remembered "Primary readings only" switch; the arrival character stays listed.
- [x] Show the original Unihan translation as a character overview at the top of All readings.
- [x] Regression tests for 觉 jiao4/nap, 泡 pao1/puffed, 乐 yue4/music, 地 di4/ground (sound cards and search); verified pāo at wide and phone widths.

# Shared grid-card clearance and small copy icons
## Section arrivals and phrase hints
- [x] Align right-side card section arrivals like Trace/Recall, preserving manual scrolling and library position.
- [x] Put phrase hints below both Hanzi and translation as a grey italic footer, even when the main row fits; verified the supplied example at wide/narrow widths.

## Small-card audio consistency
- [x] Add matching audio borders to small cards and quick hints, including the same small gap before each border; verified wide/narrow cards and independent hint audio, 15 focused tests pass.

- [x] Reserve visible copy-stamp overhang in shared vertical gaps across grid cards and both display sizes; glyph and vocabulary grids pass at 390/950/1280px.
- [x] Increase small reference-card copy icons to 22px without losing lower clearance; verified copying and narrow layouts in both display sizes.

# Title hints, finder spacing, etymology/decomposition hints
- [x] Remove the (i) from library titles (characters/components/radicals/strokes/words/phrases/idioms) and Hanzi finder; record their sources in License information.
- [x] Hanzi finder: fold the two remaining hint sentences into the line below the title; same sentence format on the graphical components note; larger consistent gaps.
- [x] Etymology: drop the far-right source hint (Howell + Shuowen sources into License information); keep the Howell legend (i).
- [x] Decomposition: merge the two (i) hints into one.

# Stable character selector and decomposition hints
- [x] Keep the Decomposition/Etymology character selector fixed at its largest card's size; verified across characters and both tabs on desktop and narrow layouts with no overflow.
- [x] Move decomposition source/version details into License information while retaining structural cautions in hints; verified both popovers and the licence entries.

# Reviewed sentence examples
- [x] Validate the 445 new application-checked Pass rows, the 1,079 total Tatoeba attachments and exact word-frequency bindings.
- [x] Refresh generated vocabulary/search outputs and verify new examples in live word details, phrase search and glyph usage.
- [x] Keep compact sentence results until live phrases are ready, and load live phrases when Search opens after Words or the compact index is unavailable; three loading-state tests and live word → character → search → phrase navigation pass.

# Small sound/reference card metadata
- [x] Move the complete rank and pill metadata beside pinyin only when every card in the visual row fits; otherwise keep all metadata in every header.
- [x] Keep common library grid-card metadata layout unchanged; verified ordinary, Traditional and paired-form Sound cards, narrow fallback, common grid ranks and shared pinyin/audio spacing.

# Vocabulary word frequency (SUBTLEX & Chipola)
- [x] Use one polished, structured rank hint across glyphs and vocabulary, with exact source-rank context; browser-verified on character, component and word cards, five rank tests and five vocabulary tests pass.
- [x] Format the word rank hint above its label and explain shared frequency across meanings/readings; verified above 会’s rank.
- [x] Include both already-loaded word source rankings in the hint without additional requests; verified SUBTLEX #14 and Chipola #19, no page errors, four rank tests pass.
- [x] Explain frequency rank labels with the same native hint as HSK grid pills; verified Chipola #1 in live Vocabulary and four rank-label tests pass.
- [x] Display numbered translation readings as parenthesised tone-marked pinyin with independent speakers, preserving source text.
- [x] Keep the selected word source visible after Apply and narrow HSK/topic/type choices through the same exact-source rank pool; 24 focused tests and live SUBTLEX → Chipola → SUBTLEX checks pass.
- [x] Load `/data/word-frequency.json` lazily via `src/lib/word-frequency.ts` and expose readiness in workspace.
- [x] Add the Frequency rank block (SUBTLEX + Chipola bars) to word detail cards (`word-card.tsx`), matching Characters.
- [x] Add Rank filter with integrated SUBTLEX/Chipola source switcher, Frequency-first default sort (with HSK index beside it), and card rank label on Vocabulary → Words.
- [x] Add separate "Default word rank source" setting in Preferences (SUBTLEX default, Chipola option).
- [x] Add Word Rank filter (with SUBTLEX/Chipola switcher) to Flashcards and Drawing game for Words.
- [x] Add focused unit tests and browser-verify Vocabulary Words, 其实 Frequency rank block, Preferences, Flashcards, and Drawing.

# Sort loading feedback
- [x] Show the shared placeholder before library sorting and reshuffling, then restore the updated cards.
- [x] Verified Frequency/HSK index, Pinyin, Shuffle and Reshuffle in live Glyphs and Vocabulary; 8 feedback tests pass, no page errors, preview build OK.

# Immediate reference-tab feedback
- [x] Select Strokes, Decomposition and Etymology immediately and paint a shared placeholder before rendering the selected content; preserve Recall locks and canvas scroll.
- [x] Verified all three selected/loading states at 2551px and 420px, then real content; no page errors and 95 writing-practice tests pass.

# Recall locked reference drawer
- [x] Keep Strokes, Decomposition and Etymology visible with lock icons; locked expansion contains no answer content.
- [x] Add Reveal, unlock on completion, show Ready when collapsed, and preserve one open/closed setting across modes.
- [x] Verified 到 locked collapsed/expanded, Reveal and Ready in the browser; no answer tiles mounted while locked, no page errors, and 93 focused tests pass.

# Stroke-group translations
- [x] Offer full clipped translations on hover, focus or tap; verified hints at 320/360px and shared stroke-range/pinyin/audio centres at 899/1518px. All 36 pronunciation/writing tests pass.
- [x] Show the exact meaning on the pinyin/audio line, trimmed after two lines.
- [x] Let short stroke groups grow only into spare row space; verified 到 at wide/narrow widths and after resizing, with six focused tests passing.

# Graphical reference tile consistency
- [x] Give “part of” and “structural variant of” the same shared hanzi border, corner radius and glyph size; enlarge both slightly and verify the rendered card.
- [x] In Compact, wrap the complete reference value below “structural variant of” without forcing the whole card body to stack; verify the live grid.

# Quick-card header alignment
- [x] Add shared Trace/Recall/Web hint footer targeting Word → Character → Component; 21 tests pass and a revealed course flashcard opens the exact word in Trace. Web respects Preferences.
- [x] Centre “As a …” labels, plain ranks and pills with a shared text size and vertical centre.
- [x] Verified word/pill and character/rank rows in both display sizes at 1468/390px; text centres match, 24 focused tests pass and the preview build is clean.

# Small-card edges and complete preview rows
- [x] Give every small grid card equal 12px header-top, content-bottom and Hanzi-left insets.
- [x] Fill a collapsed multi-column preview's last row from the next records, including deep-linked selections.
- [x] Verified Sound chart previews in both display sizes and at narrow/wide widths; sixth-card focus and Show all/fewer work, 14 focused tests pass and the preview build is clean.

# Hanzi-only closed Start rows
- [x] Remove secondary header content and the obsolete Preferences choice across library, Sounds and Tone pairs rows.
- [x] Verified collapsed/expanded library and Sounds rows at 470px, retained full desktop cards, and removed the Preferences option; 26 focused tests pass and preview build is clean.

# Current notes and clearer Start row actions
- [x] Update Vocabulary review note and Lessons coverage note.
- [x] Drop the compact Start row's right-chevron navigation button entirely: the drop-down arrow returns in place of the Show/Hide label, and the row's Details button is the only way to a record.
- [x] Keep the drop-down arrow pinned to the row's right edge in every row kind (library, Sounds, Tone pairs).
- [x] Make the opened row's Trace/Recall/Details fit their own labels like the library cards instead of stretching across the row.
- [x] Verify the opened row's actions from 320 to 470px: nothing sticks past the row's right edge and Details still navigates.

# Hanzi finder as a Glyphs section
- [x] Move "Hanzi finder" out of the Learn block into Glyphs: side-menu sub-item, header section dropdown option and phone Glyphs tab.
- [x] Keep its own route and URL search (?scope, ?similar, ?subStrokes); never a `tab` value.
- [x] Verify the menu, icon-strip flyout, phone drawer, tab bar and header dropdown on both Glyphs and the finder, and run the nav tests.

# BabelStone pill naming and variant-record translations
- [x] Name the BabelStone grid card's identity pill like the HSK pill does: "BabelStone/#<id>".
- [x] Resolve every vocabulary record whose only recorded meaning is a "variant of …" note to the gloss recorded for the referenced form in the supplied CC-CEDICT export; keep the raw note as ⓘ source detail and fail closed when the reference is missing or ambiguous.
- [x] Show the resolved gloss as the translation line in cards, details and search, with the variant note kept in the ⓘ source details.
- [x] Regenerate the all-levels search index so cold "Search everything" results carry the same gloss, and check the live vocabulary path agrees.
- [x] Add a focused test for the resolution rule, regenerate the derived vocabulary output, and verify in the browser.

# Detail grid shortcut in every detail card
- [x] Turn the Characters-only grid shortcut into one shared piece (record description + shared header button) that any detail card can use.
- [x] Wire it into every record detail card: Characters, Components, Radicals, Strokes, Graphical components, Words, Phrases, Idioms and Practice.
- [x] Keep Close's own return destination untouched everywhere; leave windows with no record grid (Sound chart, Tone pairs) without the button.
- [x] Verify the shortcut in each wired detail card in the browser at phone width and run the related tests.
# Hanzi finder sub-stroke matching
- [x] Add an off-by-default, URL-backed toggle using the existing finder switch style.
- [x] Compare drawings with normalized contiguous and spatial-neighbour recorded stroke groups in cancellable batches, without inferring component identities.
- [x] All 39 finder tests pass; verified drawing 氵 → 江 → Back, mode history, Clear, and 407/1280px layouts in both display sizes without overflow or preview errors.

# Hanzi finder screen fit and canvas resizing
- [x] Keep every match within the available width in Compact and Comfortable, beside the canvas and below it.
- [x] Start with a smaller canvas and reuse Trace's corner grip for resizing without changing strokes or matches.
- [x] Verified drawing, resize, reset and match navigation at 320/407/768/1280px in both sizes; 13 finder tests pass.

# Efficient detail-window resizing
- [x] Show the existing lightweight example-grid skeleton while the resize handle is dragged; calculate and paint the real grid only after mouse-up.
- [x] Coalesce pointer movement to animation frames and defer card text measurement, expanded-grid state and React updates until release.
- [x] Verified the same drag dropped from 3,761 to 52 card geometry reads (98.6% fewer); exact content, wider/narrower rows, phrase and expanded grids, remembered width and no-overflow behavior all pass. 63 focused tests pass, preview build OK.

# Small card chevron hit strip
- [x] Make the small (non-hint) grid card chevron's tappable area a vertical strip: full card height, 52px wide, pinned to the right edge, with the chevron glyph itself left at 16px compact / 18px comfortable.
- [x] Keep the card body free for scrolling and swiping; reserve the strip's width in the card's right padding so no reading, meaning or speaker sits under it.
- [x] Verified "In a character", "In a word", Kangxi identity, Sound chart and Tone pairs cards at 989/390px in both densities: strip full height and pinned, body tap does not navigate, strip-edge tap does, hover tint tidy, no page errors; 43 tests pass.

# Practice heading arrow removed
- [x] Remove the top-right open-details arrow from the Practice heading; the sheet's Back/Close are the only way out.
- [x] Drop the arrow's markup, its `details` plumbing in character/word/stroke practice, and its dedicated CSS; keep the pill line, reading layout and footer print action.
- [x] Update the project note and the Practice heading memory, then verify the heading in the browser and run the Practice tests.

# Detail-card header pill size- [x] Make the detail card's top-right identity pills larger using an existing style: the shared `--card-pill-*` role (12px/500, 16px line, shared padding, zero tracking) instead of the legacy 8px card-top size.
- [x] Cover every header pill kind (Radical #N, Character/Component, Traditional, HSK level, Idiom, Kangxi badge) in both densities; keep each pill's own colour and the Practice row's separate size.
- [x] Verified Radical, Character and Word details in Compact/Comfortable at 989/390px: pills readable, no overlap or overflow; 34 related tests pass, preview build OK.

# Phrase small-card consistency
- [x] Check shared small-card body, typography and spacing against other example cards.
- [x] Use the same recorded-style pill component for phrase records and sentence examples; restore sentence case, zero tracking and right-of-reading placement.
- [x] Audited Written/Conversational, HSK, Radical/Kangxi, Traditional and plain frequency/topic/same-form labels across phrase, idiom, glyph, sound and tone example grids; retained independent semantic colours and unframed labels.
- [x] Central small-grid pill rules now cover header and nested/reading-line pills with the same typography, padding and zero tracking; quick-card popups retain their intentionally separate scale.
- [x] Verified Compact/Comfortable, light/dark and 989/390px phrase pills; checked Written, sourced HSK, radical, Traditional and idiom labels in real grids, plus Show all; 39 tests pass and preview build OK.

# Back and X from every Start card
- [x] Use a shared Start return trail for random glyph, word, phrase, idiom, sound, tone-pair and daily-character Details actions.
- [x] Both Back and X return to the exact Start entry, including the same random pick and expanded row; Sound Back skips intervening tone changes.
- [x] Verified all nine card kinds with both controls at 989/390px, including changed sound tones and tone-pair examples; same picks/expanded rows restored, no page errors, 34 tests pass and preview build OK.

# Random Tone pairs actions and Back
- [x] Remove Trace/Recall only from the random Tone pairs card through the shared footer option.
- [x] Record Start as the exact return entry when opening the representative pair details.
- [x] Verified exact pair Details → Back to Start at 989/390px, no Trace/Recall on the random pair card and unchanged daily writing actions; 14 related tests pass, no page errors and preview build OK.

# Shared Trace and Recall components
- [x] Every writing-navigation Trace/Recall action uses CardPracticeAction/CardPracticeActions, including daily character, expanded Start rows, library cards and detail panels.
- [x] Preserve exact stroke/family/variant destinations, callbacks, mode tabs and existing layouts; record the shared-component requirement in project memory.
- [x] All 44 focused tests pass; browser-verified daily Trace/Recall and random-card Recall in Compact/Comfortable at 989/390px, plus character-detail Trace and vocabulary-detail Recall; no page errors and preview build OK.

# Random Tone pairs card
- [x] Add a Start card showing a random recorded dictionary-tone pair and exact representative vocabulary word with its own whole-word recording.
- [x] Reuse WordCard, shared Details/bookmarks/shuffle and single-open narrow rows; preserve exact pair/example navigation and fail closed on stale word/recording attachments.
- [x] All 28 focused tests pass; browser-verified shuffle to a different pair, natural recording completion without navigation and exact representative Details in Compact/Comfortable at 989/390px; preview build OK.

# Shared Details component everywhere
- [x] Replace the random Sound card's duplicate Details action with the shared component.
- [x] Audit every labelled Details action: libraries, daily character, all expanded Start rows and Flashcards now use CardDetailsAction; small reference-card arrows stay unchanged.
- [x] Browser-verify exact Sound navigation in both display sizes at 1093/390px, daily and Flashcards exact details at both widths, no page errors; all 49 related tests pass and preview build is clean.

# Start card divider and daily Details
- [x] Remove the random idiom footer divider through the shared Start card rule.
- [x] Use the filled Details → action after Trace/Recall on Character of the day, preserving large Hanzi, reading and meaning.

# Sound chart heading label
- [x] Put the tone pages' label/count style beneath the Sound chart title with a message about what the chart holds, read from the loaded inventory (7 groups · 407 syllables · 1,301 recorded sounds).
- [x] Browser-verified: uppercase 10px/600 label with 12px terracotta counts, one line at 390px with no overflow, absent on quiz pages; 16 pinyin guide tests pass, build OK.

# Sound-detail Back history
- [x] Preserve Sound chart history through Hanzi hints and direct example links; restore exact tone and earlier sounds.
- [x] Checked Tone pairs and Tone changes: keep existing Back and preserve earlier steps through portaled hints; browser-verified both returns and a three-level tone chain, with 32 related tests passing.

# Tone pairs and Tone changes shared typography
- [x] Apply shared Compact/Comfortable reading, meaning and pill roles to tone grids and details, preserving Hanzi, headings and control geometry.
- [x] Verified both tone grids/details: meanings 15/16px, pinyin 14/15px, pills 12px with shared line height/padding; exact-example selection, wide/390px layouts and 14 regression tests pass without page errors or overflow.

# Lesson shared typography
- [x] Apply the shared density-aware content, reading and pill roles to lesson pages and cards without changing Hanzi, heading or quick-card hierarchy; re-fit word-card columns after density switches.
- [x] Verified lesson-list opening and live density controls: content/meaning 15/16px, pinyin 14/15px, pills 12px with 16px line height and shared 2px 6/9px padding. Wide/390px cards and controls have no horizontal overflow or page errors; 12 focused tests pass and preview build is clean.

# Etymology body text size
- [x] Read etymology main texts (Howell's note, Shuowen English) at the small grid cards' translation size from the central token; keep the Classical Chinese quote larger.
- [x] Browser-verified 长: Howell body and Shuowen English 15px (same as card meanings), Classical Chinese 18px, labels/pills/notes unchanged; no clipping, build OK.

# Small-card click affordance
- [x] Give non-hint small grid cards with a full-area link the quick cards' white hover/focus border, with no second ring.
- [x] Browser-verified 加: plain and exact-glyph cards turn oklch(1 0 0 / 0.8) on hover and keyboard focus, the identity ring returns on pointer-out, card size unchanged; 18 focused tests pass, build OK.

# Quick-card single text size
- [x] Give every text line in the quick card one size (the translation's), keeping only Hanzi at its own scale.
- [x] Browser-verified 加: pills, reading, stroke count, labels, rank/HSK tags, pinyin and translations all 13px; head glyph 46px and row hanzi 22px unchanged; no page errors, build OK.

# Small reference-card navigation
- [x] Centre right-pointing arrows in quick cards and section grids; make section cards full-area links while preserving Hanzi hints and speakers.
- [x] Add exact same-glyph context labels beside metadata; browser-verified Characters 的 and Components 目, independent quick cards, exact Vocabulary navigation and narrow-screen fit without page errors.

# Detail-card bookmark placement
- [x] Move entry bookmarks to the outermost right edge of shared detail headings; keep footer actions and exact saved identities unchanged.
- [x] Verified bookmark toggling and outermost-right placement on character, word and radical details at wide/narrow widths; 12 focused tests pass, no page errors, build OK.

# Prominent card Details action
- [x] Move full-card bookmarks to the top right and use a filled Details → footer action; preserve small reference arrows.
- [x] Replace Recall crowns with yellow brushes; 23 focused tests pass. Browser-verified exact Details navigation, bookmarks and aligned action rows on Characters, Words and Start at wide/narrow sizes without overflow or page errors.

# Detail-card loading placeholder
- [x] Replace the whole-detail sentence-card sketch with a record-shaped Hanzi, reading, meaning, facts and actions placeholder.
- [x] Keep sentence/card placeholders unchanged in their own sections, example tabs and Show all lists; 27 focused tests pass and live 家 → 像 navigation showed the new sketch, then settled without page errors.

# Decomposition glyph quick cards
- [x] Reuse universal quick cards on decomposition tiles, preserving exact tokens, contextual identities and direct links when disabled; verified 豕 → 勿 popup offers separate Character and Component records and opens Components:勿; 21 focused tests pass.

# Detail loading badges
- [x] Keep radical and Traditional stamps beneath the shared loading cover without changing mounted state or dimensions; linked-card navigation restores correctly on wide/narrow screens, with 24 focused tests passing.

# Practice back history
- [x] Practice is a detail card too: its header keeps the shared Back with the small history dropdown, and following a link inside Practice (a Decomposition part, the title's details arrow) no longer wipes the chain, so the dropdown lists every level back to the original source.
- [x] Opened straight from its grid, Practice offers Back to that page (named by section) in one step. Browser-verified 的: grid → "Back to Characters", decomposition link → "Back to Practice (的)", browser back keeps it, two links deep → dropdown lists 白 then Practice (的); 57 focused tests pass and the preview build is clean.

# Learner-facing source credits
- [x] Remove owner-created file credits from shared word and phrase hints everywhere, preserving genuine recording attribution and licences without changing original metadata.
- [x] Audit hint/page text: no learner-facing Vite or router.tsx references found. Browser-verified 可以 shows only recording attribution/licence, with no page errors; 20 existing vocabulary, sentence and sound-card tests pass and preview build is clean.

# Traditional phrase source alignment
- [x] Removed the source marker's legacy Hanzi-heading offset inside the pinyin accessory group; browser-verified Hanzi beside the reading column, left-aligned translation and a vertically centred (i), with no page errors and a clean build.

# Character phrase example identity row
- [x] Match the Traditional example note placement to word details: (i) stays on the pinyin line without a tall empty header.
- [x] Put each phrase example's recorded HSK pill at the far right of that same pinyin line, preserving wrapping and audio; 22 focused tests and desktop/phone browser checks pass.

# Quick-card equal heights and wrapping
- [x] Make every small card in one quick-card popup the same height.
- [x] Keep translation beside pinyin + audio when it fits; move the whole text block below Hanzi otherwise through the shared detail-example policy.
- [x] Left-align every label, Hanzi and facts line like the other small grid cards; verify 百 explicitly.
- [x] All 22 focused tests pass; browser-verified 半 and 百 at desktop/390px, plus long 剂 stacking, with no overflow or page errors and a clean preview build.

# Quick-card translations and form etymology markers
- [x] Show one common quick-card heading translation only when every small card records exactly the same text; always retain each card's own pinyin and translation.
- [x] Show the Characters grid etymology marker when any displayed script form owns exact-headword notes, including a Traditional-only entry.
- [x] Forty focused tests pass; live preview verified 半 (shared half + three complete cards) and 来／來 (Traditional-owned marker), with no page errors and a clean build.

# Start card header arrow
- [x] Put the shared open-details arrow in every Start card's top-right corner and move the shuffle beside its section link on the left.
- [x] Compact/Comfortable desktop and phone rows verified: arrow 26px/32px at the card's right edge (13px/21px in), shuffle 44px at the row's far left on phones, row toggle still opens, no overflow and no page errors; 8 focused tests pass.

# Show all wait cursor
- [x] Share one wait-cursor policy so the "Show all …" skeleton spells show the hourglass, and reuse it in the filter forms.
- [x] Hook and grid tests pass; live preview showed `cursor: wait` while the placeholder was on screen and `auto` after the list mounted, with no page errors.

# Multi-character quick-card HSK pills
- [x] Reuse the shared word-to-hint adapter so every containing word retains its recorded HSK identity.
- [x] Regression-test the real grid-card quick card and verify 大家 in the preview.

# Hanzi copy and search whitespace
- [x] Copy selected boxed Hanzi without layout line breaks; preserve mixed prose and editable text.
- [x] Normalize pasted/search Hanzi whitespace with one shared policy, preserving pinyin/English spacing.
- [x] All 79 focused tests pass; browser verified copying 有的放矢 from the actual card and pasting blank-line-separated Hanzi into Search everything finds the entry. No page errors; preview build OK.

# Detail loading placeholders
- [x] Reuse animated section skeletons for example-tab changes and internal record links, including the radical link.
- [x] Preserve the current card's dimensions and scroll beneath feedback; keep existing lazy-source placeholders.
- [x] All 29 focused tests pass; live phrase/idiom switches and exact radical navigation showed animated feedback and settled correctly with no page errors; preview build OK.

# Universal detail-card wrapping
- [x] Centralize two-line side-layout policy for all detail example cards and Kangxi identities.
- [x] Keep stacking and equal heights per visual row; preserve full translations and independent audio.
- [x] Verified the supplied idiom stacked with full-width translation in Compact/Comfortable and at 390px; checked character/component/phrase/idiom sections and Show all/fewer with no page errors. All 45 focused tests pass; preview build OK.

# Roadmap

## Library rail icon alignment
- [x] Centre the indicator-icon group on the arrow/bookmark axis and start it at the card's Hanzi top.
- [x] Browser-checked Compact and Comfortable with 2 and 3 indicators at desktop and phone widths, plus the list view: icon-group top equals the Hanzi top and all three icons share one vertical centre (282/269/319px), with no overlap and no page errors.

## Consistent detail example cards
- [x] Unify Hanzi sizing in word, character and component detail grids; remove word examples' larger library-tile sizing and narrow-only size override.
- [x] Match gaps, padding, alignment, metadata text sizes and header clearance across those cards; component grids share the same column sizing.
- [x] Browser-verified identical 32px/46px Compact and 44px/64px Comfortable glyph/box sizes, padding and gaps across all four sections at 1454px and 390px, with no page errors. Shared grid/tab tests pass and preview build OK.

## Radical detail examples
- [x] Include the exact Character record first with the shared self-record border.
- [x] Add In a component using recorded radical assignments and exact-form source checks; preserve original Components IDs and metadata.
- [x] Passed 28 focused tests; browser-verified 一 first and highlighted in both tabs, exact Components navigation, direct-tab restoration and 390px layout with no page errors. Preview build OK.

## Exact-form detail examples
- [x] Put every eligible same-single-glyph Word record first, with the shared highlighted border; preserve other HSK order.
- [x] Add existing exact Character records first to Components' In a character grid, with that same border; keep parent source relationships and other rank order unchanged. Owner confirmed changing self-exclusion for these exact-form references.
- [x] Passed 34 focused tests; verified both 地 word records first and highlighted, 口 Character first despite rank #212, exact record navigation and narrow layouts.

## Proxy-address lesson loading
- [x] Resolve preview server asset requests using the internal host/protocol rather than the forwarded public address; keep published URLs unchanged.
- [x] Reproduced the reported HSK 5 lesson's 500 with forwarded proxy headers; the same request now returns 200. Browser-verified that lesson and a character lesson with proxy headers and reloads, no page errors; 34 regression tests pass and preview build OK.
- [x] Rule: every lesson opens from any link or refresh in the preview and published site. Read course/topic/search cards, Continue, Previous/Next/finish, character/word detail links, flashcards and glyph-example source links: all use the same repaired route. Search background reads share the helper and run after browser mount; no lesson database functions or scheduled jobs exist. Source records, preferences and permissions remain unchanged.

## Lesson direct-visit loading
- [x] Resolve lazy lesson asset URLs against the current request during server rendering; preserve browser lazy loading and source files.
- [x] Verified direct lesson visit, reload and list navigation without page errors; 55 loading/search/course tests and three representative lesson-page tests pass, preview build OK. The full lesson-page suite exceeded its existing memory limit; the bounded representative run passed.
- [x] Read all lesson entry points: course/topic/search cards, Continue, Previous/Next/finish, character and word detail links, flashcard links and glyph example source links all use the repaired route. Search's background lesson reads share the repaired fetch; no lesson database function or scheduled job exists. Rule: a lesson must open from any link or direct visit without losing lazy loading.

## Quick-card speakers
- [x] Speak the reading beside the pinyin in every small card of the quick-card popup (the containing word and each character/component/radical row), so a hint can be heard before opening the record.
- [x] Keep each card one navigation target through an invisible card link, so listening never navigates; verified the word speaker leaves the page unchanged while a body click opens the exact word record.

## Global Search detail return
- [x] Preserve applied Search results and expanded state while details are open; use the exact originating history entry for Close/Back.
- [x] Audit every active Search destination: Words/Idioms/Phrases use Vocabulary details; Characters/Components/Radicals use glyph details. Exact kind-qualified glyph IDs prevent duplicate forms from missing their detail window; vocabulary links select their recorded kind.
- [x] Verified real word Close, same-page character Escape and phrase Back restore the query, expanded results and scroll position; 25 focused tests pass and preview build is clean. Read both active library close handlers; the unused OverviewSearch is not mounted on Start, and Search has no background/database flow.

## Search expansion and partial vocabulary loading
- [x] Make Show all results expand despite remembered manual window dimensions, preserving compact dimensions; live check: 610×700 → 1040×1471 → 610×700.
- [x] Show loaded vocabulary parts instead of Start seeds and refresh vocabulary-led meanings as parts arrive; card sound links resolve only their own word instead of downloading every level.
- [x] Verify level-filtered Vocabulary shows all 300 Level 1 records while requesting only level-1.json; 34 focused tests plus 19 detail-sheet tests pass, live Search and Vocabulary have no page errors and preview build is clean.

## Topic lesson level pills
- [x] Show recorded HSK L1–L4 pills at the bottom of By topic cards; Conversational never receives an HSK assignment. Verified exact lesson opening, pills and no overflow at 1416/390px; 21 curriculum tests pass and preview build is clean.

## Tone changes navigator fit
- [x] Fit previous/next tone-change labels in the shared detail header, wrapping when narrow and reserving Close space; verified both arrows at 2418/390/320px, 29 related tests and clean preview build.

## Tone example focus and title Hanzi
- [x] Keep selected Tone pairs / Tone changes examples at the shared grid size with the existing selection border.
- [x] Show the selected exact word beside both tone-detail titles; preserve hints, recordings and Listen first.
- [x] Verified unchanged grid-card dimensions after selection, exact title updates and 390px/2418px layouts in both tone details; 18 related tests pass and preview build OK.

## Unified sound-card mockup layout
- [x] Reuse Sound chart's playback row and shared Slower switch above In a word in both tone details; verified natural exact-word playback at shared 0.65 speed, persistence into Sound chart, 390px/2294px fit, 14 regression tests and clean preview.
- [x] Share title/description/pill layout across Sound chart, Tone pairs and Tone changes, retaining current site styles.
- [x] Stack written and spoken tone rows above the shared In a word drawer; preserve exact recordings, links, selection and resizing.
- [x] Verify all three cards at 390px/2294px in Compact/Comfortable, drawer collapse/reopen, exact example selection and natural whole-word playback; 30 regression tests pass and preview build OK. The owner's playback-row clarification is implemented above.

## Start grid hints and latest-audio review
- [x] Enable existing glyph quick cards on Start grid cards, independent of library hint preferences; verified all six library categories in the live wide Start view, no navigation/errors, and 23 focused tests passed.
- [x] Reassess the latest package's 40 held word candidates and 3 character-reading slots against exact readings, pinned source tags and transcription evidence; all source tags agree with supplied metadata, but no additional acoustic approval is claimed.
- [x] Deliver readable latest-audio Markdown, CSV and JSON reports listing 25 installed recordings, all 43 held targets/50 candidate references, alternatives and specific blockers. Remaining attachments still require qualified listening as recorded below.

## Second supplemental recording batch
- [x] Preserve original metadata/notices and verify SHA-256/Git-blob/bytes of all 79 supplied clips and current exact word identities.
- [x] Source/automatic-transcription screen all clips; attach only 25 explicit initial 一/不 sandhi-correspondence words (HSK 3/4/5/6: 2/5/5/13), not acoustic/native-speaker certified.
- [x] Upload those 25 to the CDN and verify all retrieved SHA-256 hashes; play four new words from their real detail-card speakers to natural completion; retain exact IDs, readings, examples, order and prior audio.
- [x] Deliver `reports/missing-audio-v2-import.json` for every clip; preserve 831 uncovered words and 27 uncovered character slots.
- [x] Passed 1,473 application regression tests, 32 recording-import tests, both official-ID validators, idempotent repeat import and preview build checks.
- [ ] Attach any of the remaining 40 candidate words / 3 character-reading slots only after native-speaker listening resolves neutral/citation, partial-reading, interjection or transcript disagreements. Blocker: qualified listening decisions, not provided by automatic transcription.

## Detail neighbour labels at every width
- [x] Apply the clarified every-width choice, keeping narrow headers bounded.
- [x] Add exact previous/next Hanzi, sound syllables and tone-group labels using shared card navigation; leave phrases unchanged.
- [x] Verified glyph/sound/tone-group Next navigation, word labels and phrase exclusion, Compact/Comfortable header fit at 320/390/1086px; 40 regression tests pass and preview build OK.

## Sound-detail example styling
- [x] Match Sound chart's In a character tab, panel spacing, notes and card grid to shared detail examples, including the docked view.
- [x] Verified identical computed tab/card/box styling and 14px panel gap in Compact/Comfortable, 390px/1800px fit, drawer collapse/reopen and exact 仁 navigation; 23 regression tests pass and build OK.

## Official-ID sync and supplemental recordings
- [x] Reconcile all 318 supplied clips (307 word-referenced, 19 character-referenced, 8 shared): 8 exact + 196 reviewed word records, 25 reviewed yán replacements, 21 unresolved words and non-neutral 呀 held; no reading inference.
- [x] Deliver the final 318-row per-file report at `reports/missing-audio-import.json`, with accepted/rejected/alternative statuses, unresolved references and exact CDN attachments; no pending uploads or media binaries.
- [x] Confirm the Levels 1–6 official-ID migrations preserve UUIDs, entry order, examples and prior audio; current totals are 291 / 179 / 460 / 846 / 1,351 / 1,378.
- [x] Verify and preserve the supplied manifest, notices and checksum-bound clip identities; all 318 external clips passed checksum validation.
- [x] Regenerate thirteen neutral-tone records and both vocabulary font subsets; pass the official-ID, legacy-import and pronunciation-audit checks.
- [x] Verify reviewed 不客气 MP3, 家人 WAV, replacement 言 yán and neutral 哇 wa playback in the browser with no console errors.
- [x] Complete the final full application test suite after the audio and generated-font updates: 1,464 tests across 169 files pass; automatic build is clean.

## Capped variant selector and wrapping phrase/idiom lists
- [x] Keep one maximum width for the Simplified/Traditional (and other variant) selector tiles, always equal for every form, so a widened detail window never stretches them into banners. Verified 300px tiles at the default and widest Compact window, 340px in Comfortable, five-form radical picker 3+2 at equal 215px, phones 156px with no overflow.
- [x] Let “In a phrase” and “In an idiom” lists wrap into more columns as the window widens, on a wider sentence floor than word cards. Verified 1 column at the default 670px content, 4 at 1510px Compact, 3 at 1510px Comfortable, single column at 390px, with hanzi/pinyin/translation readable in every column; 65 affected tests pass.

## Adjustable detail windows
- [x] Add a shared drag-to-resize grip with keyboard adjustment, remembered width and reset; constrain windows to the screen. Verified actual pointer drag from 720px to 1320px, reload restoration, keyboard adjustment without navigation, double-click reset and 390px screen fit.
- [x] Allow extra cards per row only in In a word and In a character as the window widens; keep phrases and idioms in single-column lists and other grids unchanged. Verified five word columns, six character columns, phrase/idiom single columns, larger-text layout and no browser errors; 37 affected tests pass.

## Grid-wide detail wrapping
- [x] Make every card in each detail example grid stack when any visible card stacks; reconsider on Show fewer, preserving library row behavior.
- [x] Verified real 电 detail expansion stacks all 18 cards and Show fewer restores the six fitting cards; checked 2742/700/600/390px with no browser errors. All 34 affected tests pass.

## Consistent example-grid rows
- [x] Reuse common-grid row synchronization after individual word-example shrink attempts, keeping other rows independent.
- [x] Verified expanded 电 examples in both display sizes, paired wrapping at 700px, single-column layouts at 390px and restoration at 2470px; no runtime errors or horizontal overflow. Run affected regression tests.

## Expanded-list frame only while scrolling
- [x] Frame the expanded example list only while it really scrolls; a short list that fits and the empty "No matching examples" note stay unframed. Verified 的 "In a word" (7 cards, unframed when it fits, framed when the window shortens it) and the empty search note in the browser; 6 shared tests pass.
- [x] Hide "Show fewer" while a search filter is typed; it returns when the box is emptied. Verified on 的 idiom and phrase details: filter with matches keeps the frame but drops the button, emptying the box restores it; 526 tutor tests pass.

## Expanded phrase and idiom search
- [x] Start pinyin/English filtering at two characters; allow one Hanzi, leaving other shorter searches unfiltered; verified in browser and tests.
- [x] Show the live match count on the left of the expanded search row; verified count updates and restoration, with 10 related tests passing.
- [x] Add live Hanzi/pinyin/English search at the top right only when Show all reveals additional phrase/idiom results.
- [x] Verify filtering, clearing, collapse, unchanged links and bounded scrolling; 33 related tests pass, with wide/narrow browser checks on both sections.

## Word example early wrapping
- [x] Keep word-example pinyin and translation beside Hanzi whenever their actual content fits, rather than reserving an arbitrary text-column width; verified destination in both sizes and no narrow overflow, with 16 related tests passing.

## Detail tab consistency and long idioms
- [x] Keep In a… tabs identical to Decomposition/Etymology in both sizes, removing conflicting control typography; browser-verified matching font, weight, padding and icons.
- [x] Move idiom pinyin and translation below Hanzi when a translation exceeds two lines; verified expanded lists at wide/narrow widths in both sizes, with 41 related tests passing.

## Shared detail example tabs
- [x] Group all In a… detail sections with the existing drawer-tab styling and history-backed selection.
- [x] Replace phrase/idiom search links and limited lists with shared Show all bounded scrolling.
- [x] Verify character, vocabulary and sound details, exact links, hover hints, drawer collapse and narrow layouts; 69 affected tests pass.

## Collapsed drawer defaults
- [x] Start the detail card's Decomposition | Etymology drawer collapsed on a first visit (remembered afterwards), resolving etymology in the background so the Etymology tab never promises notes the card lacks; 44 drawer tests pass and the live app was checked on a fresh profile.

## Character word bank
- [x] Add all exact multi-character Word matches to character details using shared expandable cards; 31 tests pass. Verified 爱 shows all 10 matching words, exact word navigation/history return and Compact/Comfortable narrow layouts.

## Consistent grid-card gaps
- [x] Share balanced header/footer insets and view-specific inner gaps across library and example grids; remove extra Compact body height. Verified Words/Phrases/Idioms, Characters/Components/Radicals/Strokes and sound examples at 1426px/390px in both sizes; 25 existing tests pass.

## Tone-pair focus animation
- [x] Animate small-to-focused word cards and neighbouring layout changes, preserving selection and reduced-motion preferences; verified at 1426px and 390px with 14 existing tests passing.

## Small-card balanced spacing
- [x] Centre the detail arrow with the HSK pill in both sizes; match vertical gaps to the existing left inset (12px small cards, 18px expanded cards), verified in the browser.

## Stable library range editing
- [x] Keep rank preset pills and Done on one line: drop the fourth "Top N" pill (Top 2,000) and stop the pill row wrapping; verified both panels at 1458 and 390 widths.
- [x] Keep Rank/Strokes triggers and Apply space stable while dragging; verified draft-only editing and submission at 1458/1280/390 widths and both display sizes; 18 shared filter/range tests pass.
- [x] Verified the panel stays anchored when the maximum handle restores Any and Apply disappears at wide/narrow widths.

## Small detail-grid alignment and translations
- [x] Show Unranked in every character-example header and reuse whole-sense trimming after three lines, preserving the sole translation in each card; verified glyph and sound grids and translation-limit tests.

## Nested sound filters
- [x] Use shared coloured parent/indented child dropdown styling for Initials and Finals, with one heading such as “Lips · b p m f” (no plain duplicate “Lips”); verified applied selections on wide/narrow Sound chart and hierarchy in all three pinyin games.

## Expandable character examples
- [x] Share Show all/Show fewer with bounded scrolling in component and sound detail grids; verified expansion, internal scrolling and collapse at wide and narrow widths.

## Sound-card example consistency
- [x] Reuse component-detail character grid cards in sound cards without redundant reading/audio rows.
- [x] Match section-label icons and verify exact character links, grouped forms and narrow layout.

## Global control corners and Bookmarks alignment
- [x] Extend global rounding to every grid/detail card, panel and tile; verify actual library detail windows on wide and narrow screens.
- [x] Match the rounded mockup consistently across controls and floating forms.
- [x] Align game Bookmarks with neighbouring filters in both display sizes; verify wide and narrow layouts.

## Done button in floating range panels
- [x] Add a small Done control to the Rank and Strokes panels that closes them gracefully; outside clicks still only dismiss. Verify both panels, Apply, and phone width.
- [x] Put Done on the same line as the quick choices in both panels; on phones the rank presets and Done wrap with Done flush right.

## Compact game setup
- [x] Bring filters and submission actions together, place switches side by side when they fit, and tighten shared spacing; verify games on wide and narrow screens.

## Always-visible game filters
- [x] Remove character Course/Lesson choices and the shared Filters disclosure; retain vocabulary topics and floating range editors, then verify both games.

## Floating game ranges
- [x] Anchor Rank and Strokes panels below their buttons, with separate Clear and outside-click dismissal; verify drafts and both games.

## Expandable game range filters
- [x] Put the stroke range behind a shared summary dropdown button in Flashcards and Drawing.
- [x] Add an expandable Frequency panel with custom From/To ranks, slider and presets using recorded rank data.
- [x] Preserve Apply/Reset, URL history and active rounds; test ranges and verify both games.

## Game bookmark collection
- [x] Replace the ambiguous Saved control with a shared Saved collections field and Bookmarks count, matching the mockup without custom collections.
- [x] Verify empty and selected states and existing saved-deck filtering.

## Game filter submission
- [x] Replace automatic game filter updates with Apply and Reset; refresh dependent choices only after submission.
- [x] Add the shared Stroke count label above the range control.
- [x] Verify draft changes, submission, reset and next-round behaviour.

## Game settings redesign
- [x] Share grouped kind buttons, visible round choices, and collapsible labelled filters across games.
- [x] Add live match counts, recorded previews, clear Saved labels, and consistent narrow-screen spacing.
- [x] Verify filters, next-round behaviour, and all five games on wide and narrow screens.

- [x] Glyphs: frequency/Pinyin/Shuffle sorting with stable URL-backed order and Reshuffle
- [x] Words and Phrases: Pinyin/HSK index/Shuffle, Pinyin default for HSK entries, existing default order for non-HSK entries
- [x] Verify sorting, reshuffle, pagination and browser history

- [x] Hide unknown-only decomposition trees and availability controls across glyph cards, Practice and vocabulary; retain known alternatives
- [x] Known parts include exact BabelStone parts and numbered source identities, not only dictionary glyphs

- [x] Stroke practice: correct ㇝/㇋/㇎ source indices; remove unverified ㇘ outline and clear stale geometry
- [x] Check stroke tile font coverage: Handwritten covers all; Sans/Print still lack ㇤/㇥ (no fabricated font glyphs)

- [x] Phone library pages: equal top gaps (header→title→search→Filters→Study)
- [x] Phone library pages: heading hanzi faint, larger, behind title at right, reserving no space
- [x] Card Details/Trace/Recall row aligns left with the tiles
- [x] Detail cards: pinyin below the top main hanzi, pills stay top right; per-reading lines carry their own speakers
- [x] Detail cards: translation on the pinyin line, wrapping below
- [x] Detail cards: translation that fits a full line moves whole below
- [x] Detail "In a sentence": always shown on Characters/Words with "Find more examples" (Purple Culture, new window)
- [x] Clearer up-right arrow icon for external examples
- [x] Characters/Words cards: Examples icon beside the pinyin speaker (moved from the button row)
- [x] Flashcards: kind dropdown in glyphs-first order (Characters, Components, Radicals, Words, Phrases) with a vocabulary collection dropdown; two setup rows (kind + collection/level/type, then filters)
- [x] Drawing game: same two-row setup
- [x] Card layout policies independent: button wrap follows card width (always applies); cards-per-row separate. Compact min-width back to 230px; verified 820px (3/row, Recall+bookmark wrap) and 700px (2/row, one line).
- [x] Lessons: "Lessons" under Learn; /lessons index + /lessons/<lesson ID> pages rendered from the lesson JSON (Markdown not needed)
- [x] Lessons: hanzi link to Glyphs/Vocabulary only on an exact written-form match; interactive practice questions
- [x] Lessons: not only character lessons — word, phrase or category-only lessons render without a character headword
- [x] Lessons: a character's details card lists the lessons about that exact character (Lessons section, book icon)
- [x] Lessons: library cards with a lesson show a book icon in the top indicator row beside the "In a sentence"/decomposition icons
- [x] Library cards: top row same height with or without a pill; top-row text, pills and footer buttons share one font size per view
- [x] Comfortable cards: up to three per row on wide screens (each ≥380px), two from 700px
- [x] Card top row: shorten the Radical pill ("Rad. #53"), then step the card chrome font down (header + footer buttons together) before the row wraps
- [x] Grid cards: when the translation's last line holds only 1-2 words (it adds a line), shrink the translation font instead
- [x] Footer buttons: reduce their font independently of the header as the first attempt before the button row wraps
- [x] Lessons: every hanzi rings on hover and opens a quick character card on click (word link, full-card link); quiz only after answering; remembered side switch
- [x] Start random cards (wide screens): exact library grid cards, header = section link + shuffle
- [x] Radical "In a character": owner-reviewed BabelStone links 𤣩→王 (jade), 𠆢→人 (top), 𧘇→衣, 𫜹→彐, 𫇦 (艹 over 冖) → contains 艹

- [x] Optional style tag for standalone (non-sentence) phrases
- [x] Flashcards Phrases deck: Sentence style choice (Conversational / Written / Unclassified), same rule as the Phrases library
- [x] Phrase cards: shrink pinyin + translation a little before moving them under the characters
- [x] Vocabulary cards: if one card in a row stacks its text under the characters, stack the whole row
- [x] Glyph and Start random cards share per-row stacking with Vocabulary cards
- [x] Characters/Components: "Hide radicals" filter switch (default radicals shown), URL-backed, cross-narrowed dropdowns
- [x] Simplified radical forms (麦, 门, 马… all 25): Radical #N pill on Characters cards; "simplified form of Kangxi radical N" dropped from shown meanings; detail keeps the dictionary-radical box
- [x] Hanzi finder: draw a character, see Characters/Components/Radicals matches ≥50% with similarity %, one result per exact glyph; Live results (default on) or Find; Learn menu + Draw button in Search
- [x] Find similar: glyph details open the Hanzi finder with that glyph's recorded strokes on the board (self excluded; editing turns it into a normal drawing); hidden when no strokes are recorded
- [x] Hanzi finder matches: a button at each tile's top makes that match the reference (its recorded strokes go on the board, results re-run); Back restores the previous reference or the learner's own drawing

- [x] Hanzi finder layout: board left, the first matches beside it as the same small tiles at every width (phones too), the rest below; one-line larger intro
- [x] Neutral-tone pronunciation (吧 ba, 呗/唄 bei, 啊 a): the imported clips were French speech — removed and erased; neutral readings always use TTS, as in the Sound chart
- [x] Breakdowns: when BabelStone and the Hanzi structure have the same parts and differ only by layout name (止), show the BabelStone one alone with the usual "matches" line
- [x] Memory pictures: 心 (U+5FC3) imported with its caption; the detail preview shows only the picture's bottom half while the popup keeps the full picture with the character drawn at the top
- [x] Memory pictures: each picture records its own paper colour (sampled at import), so the covered character band and the preview's letterbox never show a seam; a picture with an empty top can still carry the character (draw true)

- [x] Hanzi finder match tile: percentage centred in the header, pen at the header top-right in the speaker white and slightly larger
- [x] Memory picture pinyin: darkened terracotta on the cream paper, at least 4.5:1 contrast (WCAG AA)

- [x] Substitute identity colour: reddish deep brick, clear of radical gold AND the Traditional purple (dark splits deep glyph / lighter small label)
- [x] 瞭 detail card: two reviewed per-reading lines (liào look from afar; liǎo to understand), like 了
- [x] Find similar on radical variant forms such as ⻏ (traceable forms should open the Hanzi finder)
- [x] Hanzi finder "Similar to": the reference glyph's pinyin + speaker beside its tile and repeated in the results heading
- [x] Hanzi finder: gold radical-form matches (阝, ⺊) read "Component · Radical" so the label matches the colour
- [x] Hanzi finder: the Radicals filter also shows component-radicals (阝) and character-radicals (门)
- [x] Detail card Close returns to the page it was opened from (lesson, finder, Start…), skipping form switches; ‹ › arrows only when opened from the grid

- [x] Detail card Back also skips same-card form switches (hidden when only forms are behind)
- [x] Detail card: no scroll trap so a zoomed reader can pan to the header X
- [x] Zoom fix applies on every device (laptop, desktop, tablet), not only touch screens
- [x] Library cards: over-long translations drop trailing semicolon senses in every view (Compact grid 2-line clamp, Comfortable 3 lines), first sense always kept

- [x] Detail cards: Etymology section (Howell + Shuowen Jiezi), hidden when there is no text or related form to link

- [x] Etymology: Shuowen Jiezi (Classical Chinese) gets an "Advanced" hint for learners; improve Etymology section formatting
- [x] Glyph detail cards: Decomposition + Etymology as Practice-style drawer tabs (always opens on Decomposition, remembered collapse, nothing loads while collapsed, Etymology tab hidden when empty)
- [x] Etymology: one Advanced toggle for the whole Shuowen subsection; structured Howell layout with exact-form clickable hanzi tiles + (pinyin 🔊)
- [x] Characters grid cards: scroll icon top-right when the card has its own etymology notes (book stays the Lessons icon)

- [x] Cards opened from an Etymology link open on their Etymology tab; Back/Close returns to the previous card on Etymology

- [x] HSK 2 word recordings: upload 164 verified clips to the CDN, attach 166 entries, verify playback, remove temporary MP3s
- [x] Returning to a grid (from Sound card, Details or Practice) focuses the card clicked from; hovering another card clears it.
- [x] Card corner icon and bottom-right bookmark share one right edge in every card grid (Compact and Comfortable)

## Lessons v3 (core/lessons packages v3.0.1)
- [x] Import 21 HSK 3.0 Level 1 topic lessons + migrated 次/以, course manifest, v3 core
- [x] Topic lesson page: objectives, words + examples (exact HSK record links/audio), grammar, practice, course position
- [x] Lessons index: By Course (default; Course → Level → Unit → Lesson) / By Topic (shared topics + tags), Independent lessons section, URL-backed
- [x] 电脑 example pinyin (shàng xuéxí) fixed in the word list, plus the same slip in HSK 3 学生在网站上学习汉语
- [x] Word cards/details: Lessons section + book icon for lessons that teach that exact HSK word (owner: HSK lessons only)

- [x] Lesson key expressions: split into words first, characters last (对不起请问)
- [x] Lessons: word popup hints with details arrow, like character hints
- [x] Lessons: hover/pinyin pairing groups per identified word (whole word + its syllables), all lessons
- [x] Lessons: "Hide translations" side switch beside Hide pinyin
- [x] Lessons: "Hide hanzi" side switch
- [x] Lessons: sentence lines (conversation etc.) group hover/popups per identified word (学生)
- [x] Shuowen section: English + ⚠ for uncertain passages visible; every review note in one (i) popup
- [x] Omit self-links in sentence popups (word link + Open full card)
- [x] Single-character popups: show both "As a word" and "As a character" rows
- [x] Kind row label follows record kind: As a character / component / radical
- [x] Self-pointing popup rows hidden entirely (no plain-text remnant)
- [x] Popup offers every existing record for the exact glyph (character/component/radical rows)
- [x] Self rows visible again but without a link
- [x] Radical gold everywhere from one central rule (card-ink.ts): hint popups (header, pill, every row incl. self), word cards grid + detail (gold hanzi + Radical #N pill), glyph detail titles
- [x] Hint popup kind rows: own pinyin + speaker and translation, omitted only when exactly equal to the word row
- [x] Hint popup: a one-character word is the main (top) entry; glyph rank/strokes move to its character row

- [x] Flashcards: "Lesson" deck choice (Characters from recorded catalog refs, Words from course syllabus IDs), URL-backed
- [x] Flashcards: card back links to lessons that teach that exact record
- [x] Rename the "Collection" dropdown to "Topic" on Flashcards, Drawing and Vocabulary
- [x] Detail cards: lines only around the facts row and above the action buttons
- [x] Detail cards: one section gap; half gap after facts line, before and after the action line
- [x] Lessons: import v3.2.0 taxonomy-v2 sync (core registry + 21 HSK L1 + 2 conversational lessons)
- [x] Vocabulary: Subtopic dropdown beside Topic, filtering by recorded subtopic IDs
- [x] Lessons: Key expressions cards wrap so long pinyin never overflows
- [x] Lessons: one search box with scope (All lessons / one course), matching everything in each lesson (titles, topics, hanzi, pinyin, English)
- [x] Lesson search: numbered pinyin queries (ma1, xue2sheng1, lv4) match tone-marked text
- [x] Lessons: speaker (TTS) buttons don't play on lesson pages (e.g. convm-choices-alternatives)

## Lessons index redesign (mockups 816/817)
- [x] Tags inside card footer (max 3), equal heights
- [x] Topic icon hanzi + colour per topic
- [x] Cookie progress: bar per card, Continue card, unit x/y, course x of y
- [x] Course path: connectors, Up next, dim not-started, collapsible units
- [x] Learner copy; caveats in (i); no Pimsleur/ID notes
- [x] Estimated time on lesson cards and pages (from each lesson's estimated_minutes)
- [x] Lesson Word bank / Words to review: simplified Vocabulary grid card look (hanzi box in card ink, reading + translation at its right, HSK pill)
- [x] Lesson progress: Show answer then going back must not leave the course view at zero
- [x] Lesson page: progress shown on the left while studying
- [x] Fix: lesson progress never saved in the preview (cookies refused in embedded frame) — moved to browser storage
- [x] Quiz answers (incl. optional recall quiz) count toward progress
- [x] Progress bar + Reset progress always visible at the start of each lesson
- [x] Complete lesson returns to the course/topic screen
- [x] Remove the Draft pill from lessons

- [x] Lessons v3.3: regression report on word-card examples (handoff vs current) — which version is newer
- [x] Lessons v3.3: wire checkpoint progress, estimated minutes and icon glyph into lesson pages and cards
- [x] Lessons v3.3: re-import the corrected HSK lesson package (vocab v1.7.1)
- [x] Lessons v3.3: import Other Lessons rev2
- [x] Lessons v3.3: Core rev2 imported
- [x] Lessons: conversation intros fixed (Other Lessons rev3)
- [x] Lessons: designer sidebar (pinned progress card with ⋯ reset menu + inline confirm, scrolling list, pinned toggles) and phone strip with Sections/Settings sheets; Undo toast on every reset
- [x] Lessons: "Start over" text link at the top (only with progress) + "Practice this lesson again" outline button at the end, same confirm + Undo
- [x] Lessons: phone Settings "Reset this section" row under Progress (Undo toast)
- [x] Lessons: first HSK 3.0 Level 2 lesson (Making Plans Together) in its own Level 2 course card after Level 1

- [x] Lessons: import corrected HSK Level 2 package (rev2)
- [x] Lessons: each course level (Level 1, Level 2) folds open/closed like units

- [x] Lesson top (small screens): less cramped header per mockup; Next + title + arrow on one line
- [x] Lesson top: hide boilerplate subtitle ("Topic-based beginner conversation lesson") and the transcript/source sentence in descriptions
- [x] Lesson tags: hide long audience pill and course/format tags (topic lesson, beginner, conversational mandarin…); review tag guideline for lesson creator
- [x] Lesson top: drop the repeated progress bar above "In this lesson you will" at every width; time moves beside the lesson type
- [x] Lesson-creator guideline update for subtitles/descriptions/tags
- [x] Etymology: simplified character without its own entry shows "师 → 師" + the traditional form's notes (labelled suggested, not reviewed)
- [x] Etymology (character card): left simplified tile same size as the traditional tile
- [x] Lessons index on small screens: progress on its own full-width line, arrows beside titles (never alone), clearly visible; course title slightly smaller only when that fits one line
- [x] Lesson Key expressions: neutral PHRASE pill on non-entry expressions
- [x] Lessons v3.4.0: Key expressions usage label/note; pattern cards hide repeated formula/note
- [x] Audit lesson pinyin vs word-card readings (spacing/other differences) that could block recordings
- [x] Pattern template lines: speaker beside pinyin (owner: read as written)
- [x] Pattern template lines: character hints / clickable words like other lesson text
- [x] Lesson side panel stays on narrower pages (switch when reading column < ~440px)
- [x] Shared Hanzi·Pinyin·EN toggles in lessons and Glyphs/Vocabulary grids (separate saved choices)
- [x] Grid hidden faces blur instead of blank; click a card to reveal
- [x] Lessons: blurred text click-to-reveal (now)
- [x] Character hints switch in Glyphs/Vocabulary grids (hover ring + quick card on card hanzi)
- [x] Grid hidden hanzi: much stronger blur so large simple characters are truly hidden
- [x] Lesson sidebar + phone sheets use the grid toolbar look for Hanzi·Pinyin·EN and Character hints
- [x] Lessons Core v3.6: three-line pattern headings (Hanzi, pinyin, pseudo-translation) in HSK, Conversational and character lessons; legacy formula fallback
- [x] Pattern lines: no speaker (owner, following the migration report)
- [x] Pattern pseudo-translation is the prominent line and comes first; Hanzi/pinyin smaller below
- [x] Pinyin sounds: Tone pairs and Tone changes pages from the handoff (48 whole-word recordings, draft tone labels), under one "Pinyin sounds" menu item

## Flashcards lesson deck placement
- [x] Flashcards: category list unchanged; a Course dropdown beside Topic, and the lesson list follows from the course (both narrow the deck)
- [x] Flashcards: no Course/Lesson dropdown for Words or Phrases (Pavlos 2026-11-24) — picker stays for Characters only
- [x] Tatoeba sentence hint: show only public Tatoeba resource (links, contributors, licence, edited originals); no internal review info
- [x] Tatoeba sentences: replace recorded Tatoeba transcription pinyin with our own per-character pinyin; careful with common-name characters (multi-reading)
- [x] Tatoeba popover: keep learner-meaningful notes (e.g. lost negative sense); hide only internal review-process chatter

## Example-section consistency
- [x] Reuse the In a word small-card header/body and central typography for every In a phrase/In an idiom example, including word details.
- [x] Keep phrase/idiom cards non-navigable with no arrow and one border around the complete Hanzi example; retain character quick-card hints on Hanzi. Browser-verified phrase and idiom popups without URL changes, wide/narrow/Comfortable fit and word-detail note alignment; 32 focused tests pass and the preview build is clean.
- [x] Idioms: quieter inner divider, green internal search arrow, rank and subtopic above hanzi on the left
- [x] External examples: label “Search on the internet”; remove internal file/review hints while retaining public Tatoeba attribution

## Glyph quick cards label
- [x] Rename the hints switch to "Glyph quick cards" (the ring also covers components and radicals, which are not characters); saved choices untouched

## Unified dropdown styling
- [x] Apply nested choices to the Practise menu in Hanzi games.
- [x] Distinguish parent topic colour, add empty-topic Unclassified filtering, and keep all Unclassified options last and italic; verify library/game handoff.
- [x] Combine Topics/Subtopics in Vocabulary and Flashcards with selectable parents and indented children; preserve existing filters and history.
- [x] Replace remaining native `<select>` filter/settings dropdowns with one shared `FilterSelect` component (consistent themed popover, arrow inset, and text-to-arrow gap)
- [x] Keep unchanged All topics and All types defaults from creating phantom Apply state; retain real edits and explicit empty-option clearing.

## Game settings reviewer refinements
- [x] Balance shared Words/Glyphs game filters, labels, spacing, preview and floating ranges.
- [x] Distinguish unapplied filters without changing Apply/Reset rules or HSK selection geometry; verified both games at wide/narrow widths and 21 filter tests. Unclassified is offered only where recorded unlevelled entries exist (none in the current Words pool).

## Game filter clear-all placement
- [x] Put the labelled "Clear filters" control on the Filters heading line instead of a lone X in an empty band; Apply/Reset mount only while a draft edit is pending. Verified Flashcards at 1395 and 390 widths: heading clear removes the applied filter, range triggers never move, 51 filter/flashcard/drawing tests pass.

## Recorded vocabulary tone pairs
- [x] Enrich the tone bank with exact recorded two-character words and shared character associations.
- [x] Reuse sound-wave links in word grids/details and the shared glyph/word preference.
- [x] Verify exact card navigation, playback, per-character hints and preference behaviour on wide and narrow screens.

## Tone pair card examples
- [x] Show all collapses an open Decomposition/Etymology drawer below it without changing the saved drawer preference.
- [x] Keep Show all scrolling inside the expanded tile grid while allowing the detail card to grow to the available screen height; verified Components, Tone pairs and Sound chart, internal scrolling and collapse on wide/narrow screens; two shared expansion tests pass.
- [x] Apply screen-height expansion consistently to every Show all detail section, not only Tone pairs; shared example grids now use their containing window's scroll area. Verified Sound chart and radical details reach the screen bottom; expanded global/Start search uses full available screen height too. Nine targeted tests pass.
- [x] Reuse shared Close/Back destinations for Tone pairs opened from a grid or detail card; verified exact grid URL after example changes, originating word detail restoration and local matrix closing. Three focused return-rule tests and 27 existing tests pass.
- [x] Let Show all expand the tone-pair detail card to the available screen height before scrolling; verified fixed top edge, screen-bottom expansion and one window scroll area at 1161×1362 and 390×844.
- [x] Float Tone pairs in the shared top-centred sound window, preserve two example columns, and verify navigable character hints on both sound pages; checked exact character navigation, close/reopen, two-column phone layout, expansion and hidden hints in Listen first. All 18 targeted tests pass.
- [x] Move the word bank inside the tone card, reuse sound-card examples, and preserve separate sound pills.
- [x] Remove listening tips and verify example selection, expansion, Listen first and Tone changes at wide/narrow widths; 15 existing tests pass.
- [x] Enlarge the tone card with two example columns and independent pinyin/audio beside tiles; verified wide/narrow layouts, recording requests without navigation, and exact tile selection.
- [x] Show recorded HSK index badges and sort ascending by exact vocabulary ID, with entries missing indices last (confirmed by the owner); 16 targeted tests pass.

- [x] Correct Hanzi-only colours in detail headings and In a word examples; preserve sound-pair colours and non-Hanzi styling. Verified green 们 and white 你们; 26 focused tests pass.

- [x] Investigate missing brush-stroke drawings: source requests succeeded and all ten visible mapped tiles rendered at the reported window size; no drawing-code change needed.
- [x] Present each stroke’s Hanzi name in one white word-style box; verified exact links, wide/narrow rendering and eight related tests.

- [x] Explain missing representative brush examples for 横折折, 撇钩, 圈 and 竖弯左: missing verified mappings do not establish that a stroke is unused.
- [x] Make the stroke card’s Hanzi name use character quick cards (hover ring + click mini card) instead of immediate links, with the exact record link kept when quick cards are off; 4 new tests plus 37 related tests pass, browser-verified wide and on a phone.

- [x] Detail cards: Character/Component kind pill always top right; Radical #N and Traditional pills added alongside when they apply

- [x] Remove the "In a character" badge from radical grid cards (every Kangxi family has characters); Components/Characters badges and the detail sheet list unchanged; 3 new tests, 1421 pass, browser-verified.

## Shared radical-character detail rule
- [x] Verify every recorded radical Character/Component uses its owning Radical pill and Kangxi identity section; all 214 families covered in both libraries, Simplified/Traditional browser comparison passed.

- [x] Place stroke/radical facts below the variant selector, then Kangxi identity, then Related characters; verified wide/narrow and actual form switching.
- [x] Hide In a word/In a phrase tabs when both have no recorded examples; retain other available example sections. Verified empty 卤/鹵, recorded 你 examples and 39 tests.
- [x] Cap Related characters and size Kangxi Identity cards to content; verified left-aligned widths in a widened detail window and fit at 390px with recorded text and corner stamps preserved.
- [x] Match Related characters' maximum width to the selector above and move pinyin/script/rank beside Hanzi; verified equal 620px/700px caps, shorter cards, 390px wrapping and exact related-form navigation in both display sizes.
- [x] Tighten the Kangxi Identity card header to the grid cards' contract (row = pill height, arrow overhangs); verified 13/12px compact and 22/19px comfortable ink gaps, arrow unclipped, build OK.
- [x] Spelling notes drawer: enlarged its own content (explanation, spelling table, note column) in both display sizes and moved the evidence scope, usage caveat and Source link behind the shared (i) beside the "Spelling notes" arrow; 3 new tests plus 58 detail tests pass, browser-verified.

## Sentence notes behind the (i)
- [x] Move each recorded example-sentence note out of the card body and behind the shared (i) in the card header row (verbatim, never generated); the (i) opens inwards so it never overflows the detail window; 3 new tests, browser-verified on an HSK 6 phrase card.

## All detail windows share width resizing
- [x] Reuse the same resizing control for Sound chart details and standalone Word/Phrase/Idiom details, preserving their navigation.
- [x] Verify actual drag on Words, Phrases, Idioms, Characters, Components, Radicals, Strokes, Sound chart and Tone pairs; shared saved width/reset and 390px fit pass, with 40 regression tests and no browser errors.

## Tone changes matches Tone pairs
- [x] Use the same floating, resizable detail window, tone header and expanded selected-word card for Tone changes.
- [x] Verify rule navigation, exact-word selection and 一定 recording playback, Close to rules, 390px/1600px layout and resizing; 42 tests pass and preview build is clean.

## Web action placement and labels
- [x] Move purple grid web links into shared action rows; rename detail web/finder actions and make detail bookmarks icon-only.
- [x] Update the corresponding Preferences label and explanation.
- [x] Verify cards and preference behavior at wide and narrow widths; card action tests pass.

## Trace and Recall detail window
- [x] Move writing into the shared resizable detail window with origin-aware Close/Back.
- [x] Reuse the record heading and existing exact-form selector without changing writing rules.
- [x] Verify Trace, Recall, form changes and return navigation at wide and narrow widths; 107 focused tests pass, exact 买/買 switching, playback/Pause, decomposition and Close to the originating card verified.
- [x] Recall keeps the hero Hanzi on the page but blurred past reading (same blur ratio as hidden grid-card faces, so no outline can be implied); form tiles stay blank. 85 practice tests pass; single-character and word headings checked at wide and narrow widths.
- [x] Recall's form-switch tiles blur their hanzi with the same ratio as the hero (owner choice: blur them too), keeping labels, stroke counts and tile geometry; word-strip tiles stay blank. Focused tests and live preview checked.
- [x] Print sheet moved out of the heading into a footer action row (the shared detail action row), and the title's details shortcut is the shared plain top-right arrow. Focused tests and live preview checked.
- [x] Practice heading arrangement: arrow on its own line above the hanzi with the pills on that line's left; pinyin and audio to the right of the hanzi; translation below the pinyin under the shared wrap rules. 31 focused tests pass; character, stroke, Recall, phone and Comfortable checked in the live preview.

## Practice grid navigator
- [x] Reuse the detail navigator for grid-opened Trace/Recall, preserving filtered order, mode and exact variants; verified Characters Trace/Recall, refresh, vocabulary on a narrow screen, Close and direct arrival. 49 focused tests pass.

## Etymology tile quick cards
- [x] Reuse universal Glyph quick cards for Howell and related-form tiles; retain exact-record navigation when disabled.
- [x] Verify popup opening in place, disabled navigation, and existing etymology tests; 冓 opens without changing the URL or leaving 再's detail card.
- [x] Enable shared quick cards for Shuowen Hanzi in English and original/editorial Chinese; 18 focused tests pass, and 冓 opens in place from English and unchanged Classical text in 再’s card with no browser errors.

## Sound chart back history
- [x] Give the Sound chart's syllable card the same Back as the other detail cards: the newest step as the button and a small dropdown beside it listing every sound back to the one first opened, using the shared back-chain filter so overwritten or same-card entries never offer a jump. Verified ceng → cen → chen in the preview: the menu listed cén then céng, jumping straight to céng restored that sound and left no Back, and the card's Close and audio stopping were untouched; 34 focused tests pass.

# Sound window tone description size
- [x] Make the sound window's tone description ("Rising") the same text role as the main detail cards' translation, from one central token pair.
- [x] Browser-verified mín: 18px/500 Compact and 21px/500 Comfortable in the Sound chart, Tone pairs and Tone changes windows, identical to the main detail translation; 390px has no overflow, 23 sound/tone tests pass, build OK.

# Sound card section dividers
- [x] Keep only the facts/controls boundary before the first sound-card section; never put a divider between Sounds alike and the example bank. Without Sounds alike, the bank retains the first boundary.
- [x] Browser-verified mín: Sounds alike retains its 1px boundary, the following example section has no top border or extra padding; build OK.

# Sound card section spacing
- [x] Use the shared detail section gap for sound detail cards and remove stacked stroke-guide margin/padding above their example tabs.

# Tone detail example boundaries
- [x] Remove the divider and its extra padding before In a word in Tone pairs and Tone changes, preserving the shared section gap.

# Random-card typography
- [x] Match Start random cards and narrow-screen expanded rows to the shared Compact/Comfortable reading, translation and pill roles, preserving larger Hanzi and existing library text-fit behavior.
- [x] Browser-check both densities at 1280px and 390px, including every expanded row and its controls; readings use 14/15px and translations 15/16px before existing fit adjustments. All 21 related tests pass.

# Character-of-the-day typography
## Explicit detail dismissal
- [x] Keep record and sound detail cards modal when tapping outside.
- [x] Preserve Escape as the same action as X, with existing Grid, Back and neighbour navigation.
- [x] Verified outside taps and Escape on Strokes, Vocabulary, Sound chart and Practice; shared header navigation tests pass.
- [x] Verified hint-first Escape in the browser and a regression test; graphical hints use the same popup.

- [x] Put the hero's supporting text on the shared grid-card roles: the eyebrow label uses the meta role and the Details/Trace/Recall trio uses the footer-action role, so both follow Compact/Comfortable like the library and random cards. The greeting's reading and the section's intro line use the shared pinyin and meaning roles.
- [x] Keep the hero's large hanzi, reading and translation untouched, and drop the two old overrides that fought the shared scale (the Comfortable button min-height/height and the phone intro-line font size).
- [x] Browser-checked both densities at 1280px and 390px: label 12/13px, actions 13px/26px/16px and 14px/32px/18px, intro 15/16px, greeting reading 14/15px, while the hanzi, 24px reading and 20px meaning stay; no clipping or horizontal overflow. Build OK.

# Small card sentence-style pill placement
- [x] Move the Conversational/Written pill into the small grid card's shared header row above the Hanzi box (`ExampleCardMeta`), in the same pill form the HSK/rank labels use there; the static small card never repeats it on the reading line.
- [x] Keep the full-width sentence presentation (no header row) unchanged, with the pill at the reading's right edge, and the note's (i) on the reading line.
- [x] Browser-checked both recorded styles on the word detail's example cards at 989/390px in Compact and Comfortable: header row above the Hanzi box, 12px/500 shared pill form, no clipping; character detail phrase cards and the phrase grid card unchanged. 41 related tests pass.

# Graphical components explanation and paging
- [x] Add the precise private-use/BabelStone explanation above search and in the Components title information.
- [x] Reuse library page-size controls and exact-selection paging.
- [x] Align title/search/navigation gaps with shared library spacing and verify small/wide screens.

## Detail navigator alignment and graphical reference labels
- [x] Align count and neighbour labels in the shared navigator across detail cards; verified identical vertical centres for graphical IDs and character labels at 470/1280px.
- [x] Label exact graphical component reference characters and recorded location; verified exact reference hint and Next navigation, with 40 related tests passing and clean preview build.

## Practice heading matches detail forms
- [x] Use the common character-detail heading above Trace/Recall, preserving writing modes and Recall hiding.
- [x] Verified 巨 and 你好 headings at 470/1280px, Trace/Recall URL switching and blurred Recall heading; eight Practice tests pass and preview build is clean.

# Single-stroke ink in breakdowns
- [x] A breakdown part whose exact record is a stroke wears the stroke cyan, never character green.
- [x] Audited every other place a single stroke is drawn: hint popup head, detail hero, practice title, source boxes, vocabulary breakdowns, games and search none of them paint a stroke green (only the breakdown tile did).
- [x] Verified in the browser: the ㇒ tile in 耂's breakdown draws the stroke cyan while 土 and 丿 keep their gold.

# Stroke pronunciations and radical audio
- [x] Found the match: only ㇒ piě, which is exactly the radical 丿 piě clip (Chen Wang, CC BY-SA 3.0); the other 37 strokes have no radical recording.
- [x] Owner approved reuse: the stroke's speaker now plays that clip, credited to the radical it was recorded for, and the other strokes keep the computer voice.

# Sound card Qing forms
- [x] Group 青 and 靑 into one sound-card entry using their exact sourced radical identity, retaining both form hints.
- [x] All 13 focused tests pass; verified one Qing card with both form hints at 390px and 1280px, without page errors.
- [x] Audited all recorded radical readings: 青/靑 is the only additional same-meaning grouping; existing script groups already cover the other identical-meaning pairs, while different recorded meanings remain separate.

# Traditional tiles wear the traditional colour
- [x] Make a traditional breakdown tile's glyph ink purple everywhere it is drawn: the Sound chart's "In a character" boxes (輕, 傾, 氫) and breakdown parts inside detail cards (兒 in 倪, 異 in 冀).
- [x] Guard the rule with a focused test so an identity colour can never silently lose to the generic green linked-part rule again.
- [x] Verified the sound card, a character detail's form switch and two breakdowns in the browser, plus the Characters/Vocabulary libraries for no change to green characters and gold radicals.

# Library View sheet
- [x] Move small-screen Sort into a View sheet as Frequency/HSK index, Pinyin and Shuffle segments; keep Show and Glyph quick cards there.
- [x] Keep Play as an icon-only mobile action, mark non-default sorting on View, and add mobile Reshuffle to the sheet and pagination row.
- [x] Preserve the desktop Sort dropdown; 59 focused tests pass and Glyphs/Vocabulary are verified at 320/390/470/1440px with correct URL sorting, reshuffling, Play navigation and no overflow or page errors.

# Desktop segmented Sort correction
- [x] Match the supplied desktop mockup too: Frequency/HSK index, Pinyin and Shuffle segments, followed by a compact reshuffle icon, then Show, Play and Glyph quick cards in that order.
- [x] Verified desktop and phone sorting/reshuffling, exact control order, no dropdown in the desktop tools row, no overflow and no page errors.

# Graphical component consistency
- [x] Mix BabelStone and Unicode records by descending recorded character count.
- [x] Match Unicode grid/detail pills and cyan ink; omit its detail location row and centre BabelStone location text.
- [x] Verify mixed ordering across six pages and both detail types at 1718px/390px; 15 focused tests pass and preview build is clean.

# Distinct graphical ink and grouped example availability
- [x] Give all graphical tiles, details and hints blue ink while strokes remain cyan.
- [x] Match BabelStone and Unicode pills to their graphical tile blue.
- [x] Simplify Unicode pseudo-translations to “part of <reference>”, retaining recorded positions when available and keeping attribution in source information.
- [x] Include displayed variants in component-card example availability, leaving detail examples exact-form scoped.
- [x] Verify grass card and graphical/stroke colours at 1718px/390px in both themes, plus Unicode decomposition hint and simplified card copy; focused tests pass and preview build is clean.

# Course collections label and placement
- [x] Rename the Flashcards field label "Custom collection" to "Course collections".
- [x] Put "Course collections" before "Saved collections" in the Flashcards filter row.

# Practice Details alignment and exact Current identity
- [x] Right-align the shared Details action in every footer.
- [x] Keep Current exact-record scoped in library detail cards, absent in Practice.
- [x] Verified right-aligned footer at desktop/narrow widths, all Practice hints navigable, and 16 focused tests.
- [x] Owner clarification: Practice hint rows are all navigable, with no Current markers; only library detail cards mark Current.

# Unified Details / Practice record card
- [x] One card for Characters, Components, Radicals, Words, Phrases and Idioms: shared heading and form selector, then Details | Practice tabs.
- [x] Shared Strokes | Decomposition | Etymology drawer below either face (disabled in Recall); "In a lesson" joins the In a… tabs.
- [x] Footer: Print sheet, Similar glyphs, Web search; grid shortcut stays beside Close.
- [x] Tab, mode, word-character and form switches replace the history entry; old Trace/Recall links open the unified card.
- [x] Preserve the separate single-stroke practice window (outside this change).

# Per-character word drawers
- [x] On a vocabulary word's Details tab, give every character its own heading and Strokes | Decomposition | Etymology drawer.
- [x] On Practice, show only the selected character's drawer; preserve Trace/Recall behaviour and history replacement.
- [x] Add focused regression coverage and verify desktop/phone behaviour in the preview.
- [x] Restyle Trace | Recall as section tabs matching the "In a…" rows, visually distinct from the Details | Practice switch, including their established brush icons.
- [x] Browser-verified 伤员 on desktop and phone: both Details characters, selected-only Practice, locked Recall drawer, unchanged history length, matching section-tab typography, no overflow or page errors; build OK.
- [x] Share the open Strokes/Decomposition/Etymology tab across Practice character switches while Details drawers stay independent; three focused tests pass, all three tabs browser-verified across switches and Etymology across Recall → Trace, with unchanged history and build OK.

# Single character drawer with selector
- [x] Word Usage tab: one Strokes | Decomposition | Etymology drawer with a character dropdown instead of stacked characters; Practice keeps its practised character fixed.
- [x] Replace the Character dropdown + separate heading with one picker whose trigger is the character card and whose popup lists small character cards.
- [x] Hint card for a breakdown part must follow the owner's declared radical (月 in 腰 is 肉 #130, not 月 #74).
- [x] Audit every context-resolved breakdown part (shared forms, dual identities) so hint cards never show the look-alike radical.
- [x] Look-alike breakdown parts beyond 王→玉: audit every recorded family form that is also an ordinary character (川, 母, 民, 虎, 旡, 歺, 孑…) and resolve by the owner's declared radical where evidence exists
- [x] Owner confirmed: BabelStone-only shapes (𤣩 in 理, 𠆢 in 今, 𧘇 in 表, 𫜹 in 归) stay plain graphical components in the breakdown, without a radical pill.

# Practice selector row: small card priority
- [x] Small character card keeps its translation on one line (max two); the selector tile only takes what is left.
- [x] Remove the open-details arrow from that small card (character hint stays) and reclaim its right-hand space.

# Practice check maintenance and card consistency
- [x] Correct stale heading, stroke counter and Trace group checks; 89 focused checks pass.
- [x] Align unified practice card header, stroke count, reading, translation and progress typography with small grid cards; verified both display sizes wide/narrow, 89 Practice checks pass.

# Practice header identity and dropdown ranks
- [x] Replace Practice corner stamps with shared Traditional/Radical header pills, preserving Recall masking.
- [x] Show Rank before stroke progress in dropdown mini cards.

# Practice reading-row pills and preview size
- [x] Move Radical/Traditional pills beside audio, matching decomposition.
- [x] Match preview hanzi size to the decomposition hanzi in both display sizes.

# Dropdown progress and identity placement
- [x] Restore the drawn-stroke status and remove the next-stroke header count from dropdown mini cards.
- [x] Place dropdown Radical/Traditional pills immediately after Rank, preserving the main card and Recall masking.

# Usage navigation labels
- [x] Rename shared Details actions and record-opening hints to Usage without changing destinations or history.
- [x] Verify library navigation and hints in the preview and run focused shared-action checks (16 passed); broader legacy Flashcards checks timed out.

# Peer record actions
- [x] Place Usage before Trace/Recall across shared card rows, using their outline style and a list icon.
- [x] Verify card rows and Usage navigation at wide and narrow widths; 13 shared navigation tests passed.

# BabelStone contextual meat form
- [x] Resolve ⺝ through the owning character's declared radical, with direct-G source evidence; preserve moon and standalone identities, source trees and stroke bindings.
- [x] Verify 胃 and related meat forms, moon counterexamples and strict source disagreement; 102 focused tests passed.

# Graphical component relationships (related historical form)
- [x] Shared lazy adapter over an approved runtime export only (exact parent/token/expression/qualifiers/path/treeChecksum/sourceTextSha256; fail closed). Candidate queue is never read by the app.
- [x] Show "Not verified modern etymology" first, then "Related historical form in <parent>: <target>" (exact record link, independent audio, English draft status separate) in: decomposition graphical tiles, graphical grid cards, hint cards, graphical detail cards.
- [x] First owner batch (121 occurrences) verified in all four places; excluded parents stay empty.
- [x] Parents sharing one related form show as one line (named up to three, counted beyond), not one line per parent.
- [x] Etymology-only identification (顼 via 頊: Shuowen names 玉, no conflict) for every graphical part, and the Hanzi breakdown tile shows the identified radical (jade, not king) at that place.
- [x] Radical-only identification (琏: no etymology, clear dictionary radical) as a weaker "identified via radical" group.
- [x] "In a character" grids everywhere: a simplified/traditional pair shares one small card when both are listed and translation/audio agree.

# Graphical component detail card selector
- [x] "Structural variants" stays its own section (ordinary small cards); one selector row inside "In a character" (All · form tile + reading + count · stand-ins · not identified) filters the grid, per the mockup.

# Graphical grid-card reference lines
- [x] Put "part of" first and "structural variant of" second, with both using the same translation typography and shared hint tile + exact pinyin + speaker value.
- [x] Reuse the existing stacked-card fit when a variant value would separate from its label; verified wide/narrow preview cards, 38 focused tests and typechecking.
- [x] Graphical grid cards: four columns at desktop widths; compact line reads "variant of" (no "structural").
- [x] Comfortable graphical grid uses two wider cards per row, falling back to one when needed; Compact remains unchanged.
- [x] Search box: Pinyin and Exact buttons share one flex group (no overlap)
- [x] Practice Strokes panel scrolls in its own box and follows the current stroke (Trace and Play)
- [x] Strokes: no Trace/Recall without a recorded outline; stroke detail uses the unified card (tabs, pill, Print sheet footer)
- [x] Clear legacy leftovers: remove the unused classic word card layout; strokes never get quick cards (drop stroke handling from hint cards)
- [x] Direct Trace/Recall entry aligns the writing card at the detail window's content top; Trace opens Strokes by default, Recall keeps it hidden; 90 focused checks pass and glyph/word entries are browser-verified.
- [x] Grid hint Trace/Recall opens the exact containing word card with the clicked character selected; verified both modes from 包子’s 子 hint.
- [x] Remove Recall's Ready pill; restore hero character hints only at full completion and hide them after Reset or Reset all; 98 focused checks and live single/multi-character flows pass.
- [x] Collapse Recall's drawer until completion/Reveal without erasing the selected tab; removed artificial trailing space and verified Etymology → Recall → Reveal → Reset at wide and narrow sizes.

# Frequency mockup labels
- [x] Add rare/common axis labels and confirmed per-source rank words; retain exact individual shares in tooltips. Verified 啥, 的 and missing-source 歼 at 2016/390px; 29 tests pass. New filter image differs from the confirmed word thresholds, so filter and grid labels remain unchanged.

# Written rank labels across shared cards
- [x] Name written-only ranks in hints, small grids, decomposition, Practice and metadata; preserve the selected Characters grid source.
- [x] Verified live 是 component metadata, hint and small grid cards; 20 shared rank/hint tests pass. An older radical-breakdown test still expects a Decomposition tab directly in Usage and is outside this text change.

# Default rank source preference
- [x] Preferences "Default rank source"; Characters grid, small cards, hints, Practice, form tiles, finder and parent-list order follow it and name the source; other kinds stay Written.
- [ ] Games rank filter: waiting on the owner's answer (kept on Written).
- [x] Merge the rank source choice into the Rank filter component, at its top (grids and games); remove the separate toolbar/sheet switch
- [x] Rank source buttons in the Rank filter: all three the same width, spanning the row
- [x] Components/Radicals detail metadata: top label 'Rank' (not 'Written'); single Written bar row matching the character Frequency block
- [x] Components/Radicals Frequency rank: single bar with a frequency word (Very common…) like characters
- [ ] Idioms: no bar yet (only cumulative coverage is recorded, no individual share); awaiting owner direction

## Preferences organisation
- [x] Replace the outdated heading and group existing controls into display, linguistic sources, study/reference, handwriting, pronunciation and reset sections without changing settings or defaults.
- [x] Verified all 17 setting rows at 1746/390/320px without page errors or horizontal overflow; word source changes survive reload, all seven existing preference tests pass and preview build is clean.

## Third pronunciation pace
- [x] Add shared Normal / Slower / Slowest selection, preserving older saves and using the third pace for recordings and Mandarin speech everywhere.
- [x] Verified saved Slowest after reload, real 可以 recording naturally completing at 0.5 speed, and 1605/390/320px controls without overflow or page errors; 60 regression tests pass and preview build is clean.

## Sound chart initial subgroups
- [x] Keep articulation sections and add thin outlined exact-initial groups; verified filtering, sound selection and 2128px/390px layouts; 20 sound-chart tests pass.
- [x] Add URL-backed By initials / By finals organisation with the same section/subgroup layout and exact recorded membership; verified 407 sounds, filters, reload, Back and sound cards at 2128px/390px; 23 tests pass.
- [x] Match orange lowercase final-family labels, tighten space above search, increase space below the grouping switch, and make main sections collapsible; checked both grouping modes at 2128px/390px and 15 tests pass.

## Small-card pills and shared pronunciation spacing
- [x] Extend the existing row-wide rank/pill placement to phrase and idiom categories; verified inline fit, header fallback and resize recovery in Compact/Comfortable at 950px/390px; 37 focused tests pass.
- [x] Place small-grid pills beside pinyin only when every card in the visual row fits; otherwise retain all pills in that row's headers.
- [x] Use the same pinyin-to-audio spacing across all card cases, including full cards, details and hints.
- [x] Verified wide/narrow rows, header fallback and resize recovery, matching visible audio spacing in Vocabulary/Glyphs grids, details, Practice and hints, and independent grid audio; 58 focused tests pass and preview build is clean.

## Small-card stamps, single pair rank and hint hero
- [x] Small cards: no Radical #N / Traditional pill; the tile's 部 / 繁 corner stamp shows that as a hover hint.
- [x] Hint card hero: Traditional / Radical pills beside the speaker; copy stamp on the hero hanzi.
- [x] Simplified/traditional pair cards show only the simplified form's rank.

## License information in Preferences
- [x] Remove licence/credit text from learner hints (recording titles, source notes, etymology, Tatoeba, tone pairs, pinyin guide, strokes, radical forms)
- [x] Add a "License information" section at the bottom of Preferences, grouped by content type
- [x] Record card: four tabs (Usage, Practice, Decomposition, Etymology); Decomposition/Etymology get their own character card selector on multi-character records
- [x] Preferences: License information behind a button that opens a scrollable popup form
- [x] License information: Jun Da row says the restriction once (no repeated commercial-permission sentence)
- [x] License information: links go to a source's main or license page, never a data file/download
- [x] Retire Compact: one display size, no size switch in header or Preferences, Compact-only styles and code removed
- [x] Approve 龵 as a structural variant of 手 in 看

## Right-side card navigation icons
- [x] Make the right-side source icons open their corresponding record sections, preserving exact identities and library filters.
- [x] Change those icons from green indicators to neutral buttons with shared hover/focus feedback.
- [x] Verify Vocabulary lessons/phrases and Glyphs decomposition/etymology at wide and narrow widths; 26 focused tests pass and preview is clean.

- [x] Practice sheet: popup form over the calling card (working X/Escape), title + print note below it.
- [x] Practice sheet: smaller squares, ten single-character lines instead of eight, and no left character gutter; verified wide/narrow previews, one-page A4 printing and seven focused tests.
- [x] Remove practice-sheet licensing footer, retain credits in License information and fit an eleventh row; verified wide/narrow previews, single-page A4 printing and seven tests.
- [x] Move Name and Date into the paper heading and add a twelfth row; verified wide/narrow previews, one-page A4 printing and two pagination tests.
- [x] Kind switch (WORD/CHARACTER/…): Practice, Decomposition and Etymology must not reload on a switch — only Usage (and the card facts) change.
- [x] Kind dropdown: aligned, vertically centred rows; kind names only (no pinyin/translation); waiting placeholder until the new card is shown.
- [x] Component cards: no "Occurrence share" fact.
- [x] Small cards: "Same as …" label is a footer, unless every card in its row already has a header line (then it stays in the header).
- [x] Kind dropdown: check mark styled like the other dropdowns (clearly visible).
- [x] Merge word/glyph cards for single glyphs: a kind switch changes only heading, facts row and Usage; Practice/Decomposition/Etymology stay mounted.
- [x] Kind switch: content outside the tabs (heading, form selector, facts row, notes) must be the chosen view's own, verified.
- [x] VIEW (kind) dropdown: check mark styled exactly like the other dropdowns (Select)
- [x] Lone example card must fit its content also on a widened detail window (user screenshot still full width)
- [x] Example lists (In a phrase etc.): smooth scrolling after load — no recalculation while scrolling; do the sizing before showing.
- [x] Remove the synced TTS word-by-word highlight (keep grey hover and word grouping).

## Natural phrase and idiom layout
- [x] Stack In a phrase Hanzi above reading/translation; keep idioms naturally side-by-side without measured fitting.
- [x] Verify variable translation heights and stable scrolling at 1280/390/893px; 406-phrase 对 list tested in 50-record batches.
- [x] Add optional Show next 50 beside Show all for phrase/idiom lists, preserving source order and full-list search; 40 focused tests pass.
- [x] Preloading/next-50 superseded by owner-requested pagination; apply to In an idiom too.

## Paged phrase and idiom examples
- [x] Replace Show all/next-50 with shared page navigation (5/10/20, default 5).
- [x] Search the full list while rendering only the current page; verified URL/history and reset inner scrolling on page changes.
- [x] Test 406-phrase paging, last page, search and 390/893/1280px layouts; both sections pass, no page errors, 67 tests pass.
- [x] Offer 5/10/20 examples per page, default 5, in both sections; changing size resets to page one.

- [x] Fix broken "In a phrase" section layout on word detail cards (reported 12 Dec)
- [x] Frequency source dropdown on the Frequency sort (drives order + card headers, Preferences default); Rank filter keeps its own independent source

## Detail metadata and category position
- [x] Move HSK into plain detail metadata before Part of speech, keeping only the value red.
- [x] Keep the category label at the top immediately left of the bookmark, independently of wrapping pills; verified wide/narrow cards and view switching.

## Narrow detail heading and missing classifications
- [x] Match narrow detail-heading pinyin and translation to the Level/Topic value size; verified 情 at narrow/wide widths.
- [x] Render Unclassified, Unspecified and Uncategorized labels consistently in grey italics across details, card metadata and shared filter choices.

## Page counter jump control
- [x] Remove the standalone Go to/target icon from shared library and small-grid pagination; open the existing jump form from the visible page counter with a plain-language hint. Shared tests pass and the library jump was verified in the browser.

## Draw tab and phrase pagination verification
- [x] Rename the shared detail-card Practice tab to Draw without changing its behavior; tests and browser verified.
- [x] Verify both In a phrase pagination rows have no standalone Go to control: 请 shows 363 phrases, both counters open the form and both update to Page 2 of 73.

## Switched-view actions
- [x] Keep Similar glyphs available for single-glyph detail cards and selected views without remounting Draw; shared host footer stays mounted.
- [x] Make both grid shortcuts reveal the exact selected-view record in its own library; Word → Character and Character → Word browser checks confirm correct cards, focus and unchanged switch history.

## Word-view idiom removal
- [x] Remove In an idiom from Word detail views; retain exact-entry phrase examples and lessons. Thirteen focused tests pass; browser-verified 爱's two Word phrases and retained Character idiom tab after switching.

## Idiom forms and draw card polish
- [x] Idiom detail: Simplified heading + Simplified/Traditional switch driving Draw, Decomposition, Etymology.
- [x] Draw card: position on the pinyin line, no rank, chunked stroke progress.
- [x] Disabled card tabs dim + strikethrough.

## Phrase and idiom detail hero
- [x] Smaller hanzi hero for phrase and idiom detail cards (idioms between phrase and word size); pinyin/audio and translation may wrap.
- [x] Category tag + bookmark always keep their reserved top-right place on the hero's first line.
- [x] Idiom source hint removed from the hero; sources stay in License information.
- [x] Strokes section hint simplified; dataset names/versions kept only in License information.

## Side menu
- [x] Fold non-selected menu groups when the side menu would need a scrollbar.
- [x] Recheck overflow when menu content grows without resizing its outer scroll box; restore expanded sections when enough space returns.

## Page title marks
- [x] Decorative Hanzi title mark (faint background on small screens) on Vocabulary (词语/成语/句子), Lessons (课), Sound chart (拼音), Tone pairs (声调), Tone changes (变调); games already had 记/写/听.
- [x] Sound page title hints simplified; recording sources only in License information.

## Keyboard hints
- [x] Keyboard icon buttons removed from paging rows and detail cards; the shortcut hint (with a keyboard icon in its heading) shows on hovering the navigation arrows.
- [x] Print sheet and Find similar (renamed from Similar glyphs, new scan-search icon also used for the Hanzi finder) moved to the end of the Trace | Recall row before the collapse arrow.
- [x] Small screens: no Print sheet button in the Trace | Recall row.
- [x] Detail heading: reading + translation drop below the hanzi when the audio icons would wrap; tag and bookmark stay top right.
- [x] Usage 'In a…' tab row: same row height/gaps as the Trace | Recall row (owner, 2026-12-12)
- [x] In a word small cards: 'Same as character' always in the bottom footer (header now carries the rank)
- [x] In a word: URL-backed pagination, page sizes 10/20 (default 10)
- [x] In a character / In a component detail lists: same 10/20 pagination

## Draw progress-card sizing
- [x] Let stroke chunks fill the enlarged card, retaining compact one/two-stroke bars; right-align status when room permits and match its font to pinyin. Verified Trace/Recall at normal, stretched and narrow widths; five practice tests pass.
- [x] Keep the preview square and translations limited to two lines; verified 104px squares in Trace/Recall at 390px and 1362px.
- [x] Allow the canvas to shrink to one third of its container, capped at a 160px wide-screen minimum; verified dragging and saved sizes on reload. All 23 focused tests pass.

## Lesson review cards
- [x] Correct the shared lesson count label from “entrys” to “entries”; confirm this is presentation only, not a lesson-content error.
- [x] Sort associated entries in lesson card grids only by the displayed preferred word frequency source; keep unranked associated entries last in that group and unmatched entries after the divider. Verified Vocabulary and Key expressions at 1456px/390px.
- [x] In each lesson section containing grid cards only, place unmatched entries last with a simple divider between matched and unmatched groups; stable-order test passes.
- [x] Keep pills/ranks in occupied small-card headers and use minimal side-by-side cards for unmatched Key expressions; verified at 1456px/390px with no page errors.
- [x] Share the exact small word-card component with reference lists, including the chevron, audio, tile and exact record links.
- [x] Match Key expressions to word or phrase small cards based on exact records.
- [x] Match lesson Vocabulary entries to shared small word cards.
- [x] Draw side-by-side layout: wide cards put card + square left and stroke tiles right, medium cards keep the card as a banner, small screens stack; switches toolbar under Trace | Recall; verified at 1270/820/390px, Recall and a two-character word.
- [x] Draw stroke tiles as a side panel on record cards: shown with Next stroke, hidden with it; pin beside the square or float over it (remembered; default pinned pending the owner's answer); stacked below on small screens. Verified on 很 at 1270px and 390px; 98 practice tests pass.
- [x] Draw: Strokes edge tab opens the hidden stroke panel as a glimpse of the coming strokes without changing the Next stroke (eye) switch; the eye still shows/hides both.
- [x] Strokes panel: back from the padlock to a pushpin, drawn slanted like a classic thumbtack (filled when fixed, outline when floating).
- [x] Draw: folding the Trace | Recall row (arrow, or clicking the open tab) no longer hides the row itself, so the area can always be reopened.

## Clear individual stroke scores
- [x] Enlarge score pills, apply green 90%+/amber 50–89%/red below 50%, and mark failed tiles.
- [x] Match progress-segment colours to stroke scores and reveal/scroll exact tiles on tap without changing drawing progress.
- [x] All 55 focused tests pass; real Recall of 很 with 75% and two 0% strokes verified at 1270px/390px, exact-tile taps, 12px pills, no overflow or runtime errors.

## Unobstructed stroke-score captions
- [x] Shift individual accuracy amber toward yellow without changing component ink or overall character grades.
- [x] Centre number and score above each square; verified real scored 很 at 1270px/390px, yellow captions in both themes, no preview overlap, 55 tests pass.

## Recall result polish
- [x] Match overall result colour to the stroke scale, including yellow at 78%.
- [x] Show the overall completion tick only at 90%+; leave existing hints and per-stroke badges unchanged (owner narrowed scope).
- [x] All 57 focused tests pass; real nine-stroke Recall gives yellow 78% with seven mistakes and no tick; a perfect retry gives green 100% with a tick.

## Collapsed Draw card width
- [x] Tie the collapsed/floating progress card to the actual canvas width, with a content-tested readable floor and container cap; leave docked cards independent.
- [x] Below 300px, give status its own row beneath the meaning and preserve readable progress segments.
- [x] Keep a source comment that the floor is an estimate, verify it against real content rather than fixing the mockup's guess, and check resize stability. Verified 很 at 495/380/240px canvas widths, actual grip resizing to 210px with a 340px card, max-width 520px, floating/docked and Recall; 320px screen has no overflow. All 40 focused tests pass.

## Narrow Trace progress card
- [x] Move the character count below meaning and give status/progress full-width rows when the reading is cramped.
- [x] Reduce narrow-card Hanzi thumbnails to 80px squares; preserve 104px desktop sizing.
- [x] Verified 请问 at 390px and 1280px, full-width status/chunks, and switching to character 2; all 38 focused writing tests pass and preview build is clean.

## Adaptive Trace preview and readable tabs
- [x] Shrink the progress-card Hanzi dynamically to keep next-stroke status together; allow names longer than three words to wrap.
- [x] Use the shared decomposition tile size (64px) as the lower preview limit.
- [x] Wrap cramped card tabs without overlapping labels; verified 1270/700/390/360/320px, Trace → Recall, and 马’s four-word stroke name. All 41 focused tests pass.

## Small writing-square controls
- [x] Move Arrows, Next stroke and Names outside the top-right of small resizable canvases; verified at 270px and 180px, with large canvases retaining their inset controls.
- [x] Preserve the canvas's horizontal centering when controls move outside; canvas and column centres remain identical through small/large size changes.

## Confirmed Recall reveal targets
- [x] Confirm before revealing from the blurred heading or hidden question-mark picture.
- [x] Reveal only the selected character of a multi-character record; preserve other characters and Reset behavior.
- [x] All 14 focused tests pass; verified 很 and 请问 at 1270px/390px, Cancel, selected-character-only hero reveal, question-mark reveal, character switching and Reset/Reset all, without runtime errors.

## Inline metadata drawer (Mockup C)
- [x] Replace the always-visible facts with an inline summary and Details chevron; omit topics only from the summary.
- [x] Fold on Draw, retain complete sourced facts, and move the summary below the Hanzi before the reading/meaning when cramped or the translation takes two lines.
- [x] Verify words, glyphs, expanded facts and Draw on wide and narrow cards; 24 focused tests pass, no browser errors or narrow overflow, and two-line translations move only the summary below the Hanzi.

## Metadata summary polish
- [x] Align inline Details typography and chevron with summary text.
- [x] Include the recorded radical glyph and number in Character summaries, e.g. Radical 彳(#60).
- [x] Verify summary disclosure on wide and narrow cards.
- [x] Omit repeated radical summary labels on radicals and radical-identified components; include dictionary radicals for other components.

## Shared graphical detail metadata
- [x] Reuse shared hero/control styling and inline Details for numbered and Unicode graphical cards; verified both at 1270px and 390px.
- [x] Start Details collapsed on glyph and vocabulary cards; live expansion and graphical Next/Previous pass, 27 focused tests pass and preview build is clean.

## Shared Start audio borders
- [x] Reuse one audio capsule across Start, library cards and detail headings.
- [x] Unify standalone pronunciation borders; browser comparison at 390/1280px confirms identical daily, expanded Start and detail capsule geometry, independent playback and no page errors.
- [x] Replace Start’s duplicate playback controls with the existing shared pronunciation controls, not copied markup. Twenty-six focused tests pass; the existing unrelated HSK hint assertion still fails.

## Hanzi copy clearance and compound stroke-name check
- [x] Reserve copy-stamp right overhang in shared detail headings; verified 15px visible clearance at 1270px and clean stacking at 390px, without overflow or browser errors.
- [x] Confirmed 鱻 has no exact cnchar-order names and uses 33 EST-marked geometry guesses; 很 retains recorded héng zhé. No names or source data changed; all 23 focused tests pass and preview build is clean.
- [x] Checked Hanzi decomposition: 魚 has recorded compound names; 鱻 maps three separate 11-stroke 魚 occurrences, but all carry standaloneFit=fit-not-established and standaloneReuseAllowed=false. Component-group membership does not yet validate per-stroke name inheritance; no source bindings or names changed.

## Detail summary below view controls
- [x] Reserve the view selector/bookmark column for reading and translation only; summary fit measurement now uses the full info width beneath them.
- [x] Verified 很 at 1270/700/390px: full-width summary below controls, translation remains clear, narrow stacking and collapsed/expanded Details work without overflow or browser errors. Fifteen shared-heading tests pass; the additional radical suite stalled on existing relative asset fetch errors. Preview build is clean.

## Optional cumulative stroke steps on practice sheets
- [x] Add half-size boxes below translation, each adding one recorded stroke, with an Include stroke steps toggle using the existing sheet controls and WritingCell renderer.
- [x] Verified 很 prefixes 1–9, 0.498 box-size ratio, toggle removal/restoration, 请问's separate 10/6-stroke sequences and A4 print fit; twelve normal single-character rows remain unchanged. Optional steps reserve space in multi-character pagination. Five focused tests pass and preview build is clean.

## Original definitions and paired reading rows
- [x] Keep exact original Unihan definitions visible in parentheses alongside reviewed splits.
- [x] Reuse per-reading pinyin/audio/translation rows in glyph library cards and verify 差 on wide/narrow screens.
- [x] Format the original as (Unihan: …) and put it before all reading-specific entries.
- [x] Show the Unihan label only with multiple entries; lone definitions remain unlabelled.

## View menu and multi-reading alignment
- [x] Shorten View menu translations to their first sense; eight focused tests and wide/narrow browser checks pass.
- [x] Correct multi-entry cards so each pinyin/audio shares its translation row.
- [x] Remove slash separators between line-broken reading entries.
- [x] Reduce text size only for multiple-entry reading rows.
- [x] Apply the smaller multi-entry pinyin/translation size to detail headings too.
- [x] Verify small hint cards use one pinyin/audio/translation row per entry.
- [x] Always position multi-entry rows below the Hanzi in all card views.
- Verification: 差 library/detail and Character/Component hint rows pass at 1280/390px; shared text measures 14.4px, 37 focused tests pass and preview build is clean. The separate existing lesson-hints test still expects 车 chē instead of its current chē / jū reading; no data was changed.
- [x] Verify below-Hanzi detail content has full width without View/bookmark reservation: measured 910/910px wide and 332/332px narrow, with zero reserved margin; 23 final control/heading tests pass.

## Reading-source hint cleanup
- [x] Remove redundant reading-source hints while retaining visible Unihan definitions and necessary License Information.
- [x] Omit the dictionary release date from displayed information; 差 has no source hint, keeps all four readings and its original definition. Existing dictionary credits remain; 21 focused tests pass and preview build is clean.

## Original Unihan row placement
- [x] Put Unihan within the first pronunciation/translation entry rather than above the entries, preserving its unchanged combined definition and the reviewed per-reading gloss.

## Restore pinyin-to-audio spacing
- [x] Restore the existing shared gap before the audio border in multi-entry cards; verified the existing 8px gap at 1360/390px and 15 heading tests.

## Multi-entry card column span assessment
- [x] Assess two-column spans: record-count pagination stays unchanged; wider cards may leave gaps, so preserve source order and fall back to one column when needed. Discussed only; no span change implemented.

## Separate pronunciation-card assessment
- [x] Compare separate cards with one wider multi-reading card: recommend keeping one exact glyph record with paired reading rows to avoid duplicating shared facts, ranks and bookmark identity. No split implemented.

## Full-row multi-entry small cards
- [x] Make multi-entry small grid cards span the whole row while ordinary cards retain their existing columns and height.
- [x] Verified 差 in the scrolling nine-card list at 1360/390px: full usable row width, short neighbouring cards, unchanged exact-record navigation and no page overflow; 36 existing small-card tests pass.

## Restore normal multi-entry typography
- [x] Restore original pinyin and translation sizes for spanning small cards and multi-entry detail headings without changing other card sizes.
- [x] Verified wide detail translation/pinyin 21/15px, narrow detail 16/16px, and spanning small-card 16/15px at both widths; 25 shared heading/fit tests pass and preview build is clean.

## Detail reading size and bordered audio alignment
- [x] Match multi-entry detail pinyin to the translation size and restore the shared bordered audio capsules, right-aligned within the reading column.
- [x] Verified Characters/Components: pinyin and translation 21px wide / 16px narrow, four bordered capsules with matching right edges and preserved 8px gaps; 31 tests pass and preview build is clean.

## Multi-entry card layout refinement
- [x] Keep two-entry small cards in one normal grid column; three or more displayed entries span at most two existing columns, not the whole row.
- [x] Keep the first reading/audio/translation entry beside Hanzi across multi-entry cards and details; remaining entries follow below. Verified 差 details at 1718/390px and 嗟/差 small cards in a six-column grid; two-entry cards use one column, four-entry cards use two, and 嗟 opens its exact Characters record. All 48 shared grid/heading/reading tests pass.

## Original first-entry arrangement
- [x] Restore pinyin/audio above the first translation beside Hanzi on all multi-entry cards, preserving later rows and column spans. Verified Characters/Components details and small cards at 1551/390px; 35 shared heading/grid tests pass and preview build OK.

## Remaining reading alignment
- [x] Right-align audio groups and left-align translations for all entries after the first, preserving shared pinyin/audio gaps and the first-entry layout. Verified matching edges in Characters/Components details and small cards at 1551/390px; 38 existing heading/reading tests pass and preview build OK.

## Identical Unihan definition
- [x] Show only the grey Unihan label when the original exactly matches the first translation; retain distinct original definitions unchanged. Verified 嗟 and 差 at 1551/390px; 31 tests pass and preview build OK.

## Larger multi-entry cards 2×2
- [x] Span cards with more than two entries across two columns and two rows, retaining normal two-entry cards and narrow one-column flow. Verified 差 in a four-column grid with two rows of neighbours beside it and 390px single-column fallback; 20 shared grid/layout tests pass, preview build OK.

## Main grid reading wrap consistency
- [x] Restore the shared first-entry side layout and aligned later rows in library grid cards, preventing clipped translations and letter-by-letter pinyin wrapping; verified 差 at 1551/390px with aligned audio/translation edges and exact Usage navigation.
- [x] Apply the existing more-than-two-entry 2×2 span to main grid cards, with one-track fallback and unchanged two-entry cards; verified 差 spans 2×2 wide and 1×1 narrow, while 嗟 retains its normal cell. All 33 shared tests pass; preview build OK.

## Long first-entry translation wrap
- [x] Move the whole first entry (pinyin/audio and translation) below Hanzi when its translation needs more than three side-column lines; verified 这 at 1551/390px and 差 resizing wide → narrow → wide, including exact Usage navigation and narrow detail layout. Three/four-line boundary tests pass.
- [x] Give exactly three-entry cards a two-column, one-row span; verified 了 = 2×1, 差 = 2×2 and 嗟 = normal cell on wide screens; all fall back to one cell at 390px. Shared tests pass and preview build OK.
- [x] When the first entry wraps below Hanzi, place its translation after its audio and share the aligned columns of later entries; verified 这 grid at 1551/390px and narrow details with matching audio/translation edges, no overflow and exact Usage navigation. Wide details retain the original stacked side arrangement; 31 shared tests pass and preview build OK.

## Inline translation continuation (multiple entries)
- [x] For multiple-entry cards, entries below Hanzi run inline: translation starts after the audio group and continues at the start of the next line; verified 的/一/了 cards at 1551/390px (aligned audio and translation starts kept, no overflow). Single-entry cards unchanged.

## Primary reading only on cards
- [x] Cards, small cards, hints, Start cards, search results and detail headings show only the original reading(s) and translation; added readings are counted in a shared "+N readings" badge and listed in the detail card's Advanced drawer (closed by default). Multi-entry card spans and row layouts removed.

## Reading popups and audio eligibility
- [x] Replace Advanced with the shared larger +N readings popup, using a bottom sheet when space is narrow; retain the collapsed Facts drawer. Verified 和 at 1551px and 390px.
- [x] Group same-pinyin meanings behind their translation popup with one speaker; exact tone grouping test and wide/narrow translation interactions pass.
- [x] Restrict Fish Audio to missing multi-character recordings and remove all learner-facing Fish Audio hints; 64 focused tests pass, live exact-character playback made no Fish request.

## Detailed translation format
- [x] Show semicolon-separated meanings as a numbered list with existing-style usage-label pills; exact meanings, character links and embedded audio preserved; verified 和 at 1402/390px with no errors or overflow.
- [x] Apply pills only to labels at the start of a semicolon-separated entry, never to notes within an entry; live literary/math labels and inline Taiwan pronunciation verified.
- [x] Show single translation entries directly without a dropdown; verified hú directly and hé's numbered popup at both widths; 43 focused tests pass and preview build OK.

## Reading popup alignment
- [x] Reduce the readings count pill to the shared 12px pill text size; verified actual rendered size.
- [x] Right-align numbered meaning markers at their periods; verified one- and two-digit markers share an edge.
- [x] Align translation chevrons directly beneath Close in wide popups and narrow sheets; measured matching axes at 1402/390px.
- [x] Vertically centre translations and chevrons with each row's pinyin and audio group when side by side; measured centres agree within 0.02px, no preview errors.

## Single-open reading accordion
- [x] Replace nested translation popups with an inline single-open accordion, preserving single-entry plain text, numbered senses, pills, audio and chevron alignment; verified switching and closing at 1402/390px, 22 focused tests pass and preview build OK.
- [x] Restore the shared pinyin-to-audio gap without stretching it to fill the label column; all six readings measure 8px in both form sizes, no overflow or runtime errors.

## Plain right-aligned sense numbers
- [x] Remove dots from sense numbers, retaining a shared right edge and left-aligned translations; verified all 13 markers at 1402/390px, preview build OK.

## Indexed meaning previews
- [x] Always index the first meaning of multi-entry readings and add a +N more expansion pill; centred numbers and shared left translation edge verified at 1402/390px, indices 1–13 without repetition, single entries plain; preview build OK.

## Neutral admin-access validation
- [x] Accept the configured access code without the obsolete minimum/entropy restriction.
- [x] Keep access-code messages neutral and free of character counts; six focused tests and live unlock/lock verification pass.
- [x] Move Admin access into its own section immediately before License information; verified in Preferences.

## Translation-sense continuation verification
- [x] Extend Taiwan-repeat cleanup to exact sense-scoped matches: 61 repeats hidden across 59 reading rows, 87 single-sense rows retained to avoid losing meanings; all 3,260 readings and 38 flags preserved. Twelve wide/narrow popup checks, two natural audio playbacks and 80 focused/coverage tests pass.
- [x] Confirm checkout includes main through 3ab2deb4 without changing dependencies.
- [x] Check desktop/small-screen previews, counts, expansion, metadata and independent audio for 艮、和、得、当、行、了、的、着 and 唫 yín; 42 expansions and 18 natural recording playbacks pass, with 38 flags preserved.
- [x] Run focused review/presentation tests and record findings in reports/translation-sense-frontend-verification.md, including checkout-hash and older 车 test caveats.
- [x] Check merged review compatibility with primary Unihan-split previews and related-character paired readings, including 发 and 干; 16 compatibility tests and six real headings pass.
- [x] Hide duplicated pinyin/audio in single-character hint entries only when their displayed reading matches the hint hero; preserve different readings, additional-reading pills and multi-character word rows. Three rule tests, 28 hint interactions and 就/觉 at both widths pass.
- [x] Move reading-wide Taiwan labels out of pinyin into cyan translation usage pills, preserving exact regional scope; 会/和/唫 verified at both widths, 32 review/meaning tests pass.
- [x] Investigate the apparent duplicate 会 entry: huì's final sense records Taiwan huǐ, and huǐ is an independently recorded regional reading of that shared meaning; no records or flags deleted.

# Classifier and Cantonese reading entries
- [x] Apply the same main-translation cleanup to shared detail headings and small grid cards; Cantonese meanings remain available only through the readings form. Verified 呢/千/吨 detail headings and 尼's 呢 small card at 1430/390px; 44 focused tests pass.
- [x] Keep the readings form on a placeholder until lazy reviewed processing finishes; never show fallback text that changes after opening.
- [x] Keep explicit CL/classifier notes and Cantonese meanings out of mixed main translations; Cantonese has an additional red-labelled entry, while classifiers stay attached to their existing reading with the Classifier pill (owner correction).
- [x] Preserve exact readings, recordings, reviewed text and review flags; fail closed when a mixed multi-reading source does not identify the owning pronunciation.
- [x] Add focused tests and verify 觉, 呢, 千, 呀 and 吨 on wide and wrapping layouts, including counts, expansion and independent audio controls.

## Classifier attachment correction
- [x] Keep the Classifier pill/list attached to its existing reading, not a separate row or extra-reading count; 觉 has +1 reading and two rows, with the classifier inside jiào’s sleep row, verified at 1430/390px. All 29 focused tests pass, including unchanged Cantonese separation.
- [x] Narrow the View-as dropdown (two translation lines)
- [x] Move 'Primary readings only' into the sound card tab bar
- [x] Make 'Primary readings only' a pill
- [x] Rename the switch to a 'Secondary entries' pill, on by default
- [x] Right-align the View-as dropdown only when it lists several word entries

## Word meanings pill
- [x] "+N meanings" on word grid cards and word detail cards, each entry keeping its own senses
- [x] Same "+N meanings" pill on hint cards (hero and small rows) and small grid cards, for characters and words

## Global search results form (7 points, 2026-12-14)
- [x] 1 Grey kind pills at the shared pill size
- [x] 2 Larger hanzi/pinyin/translation
- [x] 3 Formatted translations: tone-marked pinyin + audio
- [x] 4 Primary entry with +N meanings / +N readings
- [x] 5 Pinyin matches before translation matches
- [x] 6 High-frequency entries first
- [x] 7 Pill to include phrases/idioms
- [x] Search window uses the standard (Comfortable) sizes/components throughout: box, buttons, hint, foot, pills

## Search result tabs (2026-12-14)
- [x] Six kind tabs (word, character, component, radical, phrase, idiom), each with its own order and pages; replaces the Phrases & idioms pill

## Global audio preparation feedback
- [x] Show one shared animated waiting circle on pronunciation controls while Fish Audio/TTS prepares playback, across every page.
- [x] Verify delayed playback, failure and cancellation without changing audio eligibility or navigation; delayed device/recording playback checked at wide/narrow widths.

## Global Search empty tabs
- [x] Hide all result-kind tabs with zero results, preserving selection and independent pagination; verified wei, midships and no results at wide/narrow widths.

## Source-only variant tile in the form selector (2026-12-14)
- [x] Audit request written: reports/etymology-variant-historical-audit.md (248 forms, 260 links).
- [x] Non-selectable tile for source-only variant forms on the detail card (owner commit 1a730dc6): "Traditional variant" (kTraditionalVariant) / "Unicode variant" (kZVariant), "Not in catalogue"; checked 为 and 值.
- [ ] "Historical variant" label only from verified rows of the audit file. Blocked: owner is running the audit.
- [x] Searching 爲 (and the other source-only variants) finds the linked records in Glyphs search and Search everything.
- [x] Reword the pair note: "No usage scope or regional note is recorded for this pair…" everywhere it appears.
- [x] Grid card shows source-only variants as inert greyed boxes (greyed purple = traditional variant, grey = Unicode variant), no stroke count; detail tile uses the same inks.
- [x] Stroke names handover checked; importer and review-batch checks now pass without local website snapshots. The delivery runner checks all current stroke generators and suites; `--verify-raw` explicitly requires the original archive. Supplementary geometry/source bytes remain checksum-exact across checkouts.
- [x] Source-only variant box: ghost dashed border on grid card + detail selector; grid box not clickable, no hint. Owner still to confirm it shows in their preview.
- [x] Card/detail main meaning uses its own validated reading meaning; Unihan remains character-wide inside All readings without pinyin/audio.
- [x] All readings: drop 'variant of X / Y (pinyin)' senses when X/Y are the card's own script forms (为: variant of 為 / 为).

## Primary entry on every card + label pills (2026-12-14)
- [x] Grid, small and hint cards show only the main reading's meaning (no other reading's word lead), same as details.
- [x] Usage labels opening a sense ((pronoun), (bound form)) render as the shared small pill on grid, small, hint cards and detail headings.
- [x] Check owner's Simplified–Traditional pair notes (verified 1-to-1 vs. noted pairs) in the app.
- [x] Card pills must match the readings form exactly (only labels the form shows as pills; notes like "(as part of compound words)" stay prose).
- [x] Character grid cards, small cards and hint cards show only the first meaning, with a "+N meanings" pill for the rest.
- [x] "+N meanings" pill follows the translation (not the pinyin row) on character grid, small and hint cards.
- [x] Word cards (grid, small, hint): "+N meanings" pill follows the translation too.
- [x] Card's first meaning follows the readings form order: surnames and variant notes last, never the lead.
- [x] Characters never inherit a word's translation: cards and details show only the character's own primary meaning (old word-lead rule removed).
- [x] Verified 1-to-1 Simplified/Traditional pairs (书 / 書) get an (i) beside the form selector saying how the pair was verified.

## One primary entry on radicals, components, breakdown rows and all small cards (2026-12-14)
- [x] Radicals and components show their own translation; the same-glyph character's meaning only when they have none (owner's answer: "Their own translation").
- [x] First meaning + "+N meanings" pill on radical and component grid cards, small cards, hint rows and breakdown rows; search, finder and flashcards use the same text. Word cards keep their own entry.
- [x] Component forms with their own translation (⺗ "heart; mind; soul") show it; forms without keep the family's (owner's answer).
- [x] All small cards show the primary entry and the primary reading (owner, 22:34): audited; character, component, radical and word small cards, hint rows and breakdown rows share the lead + primary reading. Sound chart cards keep the reading of their sound; the graphical "structural variant of" sentence keeps its approved wording.
- [x] Vite/zod check: removed the template's obsolete Rolldown 1.2.1 override, which conflicted with Vite 8.4.2's required ~1.4.0 and caused InvalidArg / optimizeModulePreloadRelativePaths; bun/npm locks now select 1.4.0, repeated preview builds and the Vitest path pass, zod 4.6.7 unchanged.

## Sound-specific main meaning (2026-12-14)
- [x] Sound chart cards keep the exact sound being browsed and show that reading’s first/main meaning, including secondary readings, with the usual further-meaning pill; 乐 yuè shows “music” +1 meaning, never lè’s “happy” (browser and 21 targeted tests).

## Character Usage availability (2026-12-15)
- [x] Keep 杲’s recorded 桌 parent available while Draw/Decomposition is selected; shared Usage availability observes enabled tabs and late loading. Verified wide/narrow screens and 50 tests.

## Wrapped reading badges (2026-12-15)
- [x] Move pinyin/audio and translation together below Hanzi when +N readings wraps; shared small-card fitting, width recovery, wide/narrow browser checks and focused tests.

## Nonduplicate Character parents (2026-12-15)
- [x] Exclude parent characters already covered by the exact-glyph Component list; verified 木 hides its duplicate tab while 杲 → 桌 and component 卓 → 桌 remain available in the browser; 41 focused tests pass.

## Substitute explanation (2026-12-15)
- [x] Add a shared substitute hint to the form selector itself and the Substitute grid pill, without changing classification; wide/narrow browser checks and 13 existing tests pass.

## Secondary-reading search results (2026-12-15)
- [x] Glyphs grid: one card per matching secondary reading (its own pinyin/audio/first meaning), "Secondary reading" pill, "Secondary entries" switch.
- [x] Search everything: same secondary-reading rows with the pill and switch.

## Verified Sound pairs (2026-12-15)
- [x] Group verified 1-to-1 pairs for the same sound, using the simplified definition and rank.
- [x] Position the visible 1-1 pill at the top between the two form boxes, replacing the information icon and retaining its exact hint text.
- [x] Verify targeted tests (29 passed), live paired Sound card and wide/narrow detail hint (no runtime errors).

## Two-colour verified-pair hint
- [x] Colour the first 1 green and the second purple; browser-verified both colours and hover/focus hint without page errors.

## Verified-pair primary meaning
- [x] Verified 1-1 grid cards show only the simplified primary-reading lead; 鲜/鮮 shows fresh +3 meanings, with full meanings still accessible. Eleven focused tests pass and the live card is verified.

## Wide-screen record List view
- [x] Add Grid/List controls without restoring Compact.
- [x] One record per full row, action columns on the right with labelled reference actions and icon-only bookmark.
- [x] Reuse compact frequency rows before the action columns.
- [x] Confirm full-reading scope, preserve narrow-screen grid behavior, and verify both layouts.
- [x] Preserve main grid-card pinyin, translation and tile styling rather than the minimal global-search row design.
- [x] Owner confirmed library List only; global search stays unchanged.
- [x] Remove List card frames and reduce row spacing, keeping main grid typography and tiles.

- [x] Verified Glyphs and Vocabulary List/Grid switching, Usage return, shared 18px reading/translation and 60px glyph styles, medium-width fit and narrow-screen fallback; 25 focused tests pass.

## Full primary meanings in List view
- [x] Show complete primary-reading meanings directly in Glyphs and Vocabulary List rows; preserve Grid previews and other-readings popups.
- [x] Verify 鲜/鮮, Vocabulary and Grid switching with focused tests and the live app.
- [x] Replace List frequency bars with Written / Subtitles / Podcasts ranks in the header; keep exact source scopes and stroke counts.
- [x] Arrange List actions in equal-width 3/3 columns, with Web and bookmark together above the reference actions.
- [x] Twenty focused tests pass; real Glyphs/Vocabulary List rows, Grid previews, header source ranks and grouped actions verified without page errors.

## Inline pinyin and secondary List meanings
- [x] Format every explicitly recorded inline pinyin with the shared reading/audio control, including tone-marked parentheses.
- [x] Regression-test and browser-verify full exact secondary-reading meanings in List results; keep primary meanings separate.
- [x] Twenty focused tests pass; browser-verified 的’s five inline pinyin controls and 了 liǎo’s full secondary meaning with no page errors.

## Readings form heading sizes
- [x] Double the form title and each reading's pinyin as reading titles; keep meanings at the ordinary size.
- [x] Render recorded notes (alternative-reading references, pronunciation notes) in grey.
- [x] Browser-verified 32px title/pinyin vs 16px meanings, grey notes, shared inset and no horizontal overflow in popup and bottom sheet; 17 readings tests pass.
- [x] Restored the readings form title and each reading's pinyin to the ordinary meaning text size after the owner's doubling request; browser-verified popup and sheet.
- [x] Make the "All readings"/"All meanings" title use the page titles' display font; verified popup and sheet.
- [x] Detail headings lead with the record's primary meaning and carry the shared "+N meanings" pill at the end of that translation line, on the same line, for characters and words alike; browser-verified 要 ("to want" +8 meanings) and 一点 ("a bit; a little bit" +3 meanings).

## List view expanded meanings
- [x] Expanded List meanings use the row's own reading-pinyin size instead of the legacy large-list size; browser-measured 15px header pinyin against 15px quoted pinyin.
- [x] A pronunciation chip's label and its reading keep the shared pronunciation gap instead of running together; browser-measured 8px in the "Taiwan pr. huǐ" chip.
- [x] Wrapped/long entries in List rows use the readings form's example format (stacked Hanzi + bare pinyin above an unquoted translation); browser-verified 3 stacked examples in 的's expanded row.
- [x] Pills are atomic: a label such as "possessive particle" moves to the next line whole instead of splitting its border across two lines.
- [x] The readings/meanings form's title and its close X share one vertical axis in the popup and the bottom sheet; browser-measured offset 0 at 1280px and 420px; 28 readings tests pass.

## List row action rail
- [x] Remove the row's right-edge Details chevron; every action sits icon-only left of the bookmark, which stays top right.
- [x] Keep the "⋯" menu on rows with no room for all buttons, with Trace and Recall always outside it; browser-verified both branches at 1280px and 420px.
- [x] Keep a section the record has nothing recorded for as an inert crossed-out icon in the grid rail and the List row (Lessons, Phrases / parent characters, Decomposition, Etymology); lazy lookups stay empty while still running. Browser-verified 32×28 rail and 32×32 row boxes with matching 12px corners, and the crossed-out line inside the folded "⋯" menu; 29 focused tests pass.

## Record section action rules
- [x] Shared type-specific usage plus Decomposition/Etymology actions between Grid and List; verified all four kinds in both live layouts and retained missing-section slots.
- [x] Owner confirmed Lessons stays as an additional word-only action.

- [x] List rows with no room (actions folded into the menu) show the grid's single rank label instead of every source rank

## Practice only in detail cards
- [x] Idiom Trace/Recall links open the idiom's own detail card.
- [x] Remove the separate practice window for every case; text without a card shows a note.

## Tone pages: all speakers and neutral tone
- [x] Include every recorded two-character word regardless of speaker; admin-only "Speaker: Yue Tan only" switch.
- [x] File leading 一/不 words under Tone changes from their recorded reading; word links open that case.
- [x] Add "The neutral tone" as the fifth Tone changes case.
- [ ] Admin switch not exercised in the browser (needs the admin code); its filter is unit-tested.

# Bookmark collections
- [x] Collections page: Default always first, custom collections (create, rename, delete, clear), preview grouped per record type, remembered in this browser.
- [x] JSON import/export, one file per collection, exact-ID matching with merge / replace / copy on a name clash; unmatched IDs kept and listed.
- [x] Bookmark menu for the target collection once several collections exist; Flashcards plays Default or a chosen collection.
- [x] Merge tab (into the open collection or a new one, sources untouched), Duplicate under a new name, and a typed name when importing an existing collection (Default included) as new.
- [x] Print tab: practice sheet + solution previews, Hanzi/EN/pīn choice, 1–3 columns, A4/Letter; primary reading and meaning cropped to one line.
- [ ] Not requested yet (owner's decision): Drawing game collection choice; account sync.

## Shift-click collection ranges
- [x] Add consecutive displayed cards with Shift-click on bookmarks, including collection targets; verify forward/reverse ranges and order resets.
- [x] Opening a new bookmark collection menu closes the existing open one.
- [x] Shift-click reuses the last chosen collection without reopening its menu.

## Grid card rail shape
- [x] Split the rail into two aligned columns: bookmark + earlier sections on the right, later sections on the left.
- [x] Four icons or fewer stay a single column (owner choice); verify every library tab at wide and phone widths.

# Current fixes
- [x] Corrected Fish Audio for 大学生 by sending its exact recorded reading as da4/xue2/sheng1 phoneme controls; unsupported alignments fail closed. Live playback and 12 focused audio tests pass.
- [x] Stopped the 电 detail view's every-frame two/three-column oscillation by reserving the outer scrollbar gutter; reproduced at 1040px with real desktop scrollbars and verified stable afterwards. Related detail-grid tests pass.
- [x] Generalized scrollbar stability to expanded grids, readings, search and other dynamic panels; verified the shared record/sound/readings/search shells through real-scrollbar column breakpoints with no recurring reflow. 58 focused tests pass and the preview build is clean.
- [x] Vocabulary List view: when the list is resized narrower, pinyin/labels/rank crowd against the Hanzi tile while the row has lots of empty space (owner screenshots image-1678/1679).
- [x] Phones: the handwritten web font drew 123 used characters (爲, 内, 值, 清…) with a look-alike's Taiwan-standard shape; they now come from the original LXGW WenKai design ('Tutor Kai Variants'). Verified without a system Kai font.
- [ ] Vocabulary font subsets miss 1,768 newer Words/Phrases characters (vocabulary-fonts.test.ts fails for Kai and Serif, from before this change); rebuild with scripts/build-vocabulary-fonts.py when the owner asks.
- [x] Frequency rank hint opens on click, not on hover (owner, image-1690).

## Grouped Filters and View on grid pages
- [x] Glyphs and Vocabulary: Filters popover (wide) / bottom sheet (small) with chips; View popover with Sort, Show, Glyph quick cards; Play and Grid/List on the right.
- [x] Collection filter (bookmark collections, counted per tab) replaces the Saved button; collections only, Course stays in games (owner answer).
- [ ] Not built from the mockup (owner to confirm): inline Rank/Strokes sliders inside the panel (the existing dropdowns are used), "+ New collection" in the filter, chips opening the panel; the Graphical components view keeps its plain search row.
- [ ] grid-loading-placeholder and character-detail-source tests fail from before this change (their router mocks lack useLocation).

## Hanzi Finder detail window
- [x] Reuse the shared detail shell, place drawing above one scrolling matches container, preserve eraser/matching and verify wide/narrow navigation.
- [x] Confirmed the new native Standard Mandarin Fish voice is global: one audio pipeline, one voice setting, verified on a word, character, component, radical and the finder.
- [x] Audited playback wiring: one audio pipeline plus shared speaker components (reading speakers 22 files, example speakers 21, playback icon 13); no surface reimplements speech.

## Small-card container List view
- [x] Added shared Grid/List to detail examples, sound cards, graphical related forms, collections and lesson small-card grids. Browser-verified wide/narrow word, idiom, sound, tone-pair, lesson and graphical lists, plus collection bookmarking and exact Vocabulary navigation; 55 focused tests pass.
- [x] Clarification: Finder uses drawing-canvas match tiles; preserve those separately and add List to actual small reference-card containers.
- [x] Clarification: use existing small-card metadata; similarity percentages belong only to Finder matches and are not added elsewhere.

## Phrase/idiom List consistency
- [x] Phrase and idiom List use the same shared side-by-side sentence body; supplied Vocabulary record browser-verified wide/narrow, content and Grid preserved; 26 focused tests pass.

# Collections mockup redesign
- [x] Reorganize sidebar and actions, preserve icons and shared cards.
- [x] Verified exact collection search, shared Grid/List, loading a list, action menu, Merge and desktop/narrow layout; focused tests pass.

# Compilation import/export
- [x] Export selection dialog, all collections selected initially; JSON or single-compilation ZIP.
- [x] Import compilation JSON/ZIP only, retaining per-collection conflict decisions; reject legacy formats.
- [x] Verified selected/all JSON and ZIP downloads, both imports, sequential Merge/Replace, legacy rejection and narrow dialog; 20 focused tests pass.

# Click hints and consistent small-card targets
- [x] Radical, Traditional, HSK, secondary-reading and style hints share click/tap/keyboard opening, with card-navigation isolation; one divider below Collections tabs.
- [x] Matched Words' smaller inner quick-card target for Characters/Radicals, keeping copy and corner badges outside it; verified identical 44px targets in Grid/List and narrow screens, glyph quick cards, badge click isolation, Escape and one tab divider. 39 focused tests pass.

# Shared selection controls
- [x] Shared Checkbox/RadioGroup controls now carry Export’s square checkbox and inset radio-dot styles everywhere, including Merge. Browser-verified equal dimensions, selections and wide/narrow layouts; 22 collection tests pass and build OK.

# Single active workspace
- [x] Renamed workspace file actions and dated exports; game Compilations unchanged.
- [x] Workspace/compilation JSON or single-file ZIP imports use one atomic Merge/Replace choice with confirmation and Export first; New workspace confirms an empty Default.
- [x] 43 focused tests pass; browser verified Merge, Replace/cancel, preview/cancel, dated JSON/ZIP exports and ZIP reimport, Export first, reload persistence, narrow layout and reset search state.

## Hint actions and component usage
- [x] Four icon-only hint actions open the hinted glyph’s exact detail card; same-record switches preserve history.
- [x] Standard Components list exact recorded parent Components in the shared usage tabs.
- [x] Graphical Components share In a character / In a component tabs; removed redundant pre-facts count and corrected direct-visit character loading.
- [x] Graphical reference character tiles and reference location sit inside shared Facts, collapsed by default.
- [x] 83 focused tests passed; wide/narrow browser checks exercised both usage tabs, Facts reference hints and all four exact character actions.

## Quick-card translation redesign
- [x] Group identical displayed glyph translations once above independently linked role/rank rows; keep words separate and preserve readings/audio and related-character pairs.
- [x] Restore Trace, Recall, Decomposition and Etymology with visible labels in a fixed two-by-two footer; preserve exact glyph-detail destinations.
- [x] Browser-verified shared/different translations at 1280/390px, containing-word audio controls, exact action links, footer geometry and Close/Escape; all 51 focused tests passed.

# Hint translation wrapping
- [x] Allow two- and three-line hint translations without forced wide cards or truncated text; browser-verified complete 亻 and 的 translations and count badges at 1280/390px.

# Hint translation limits and count wrapping
- [x] Cap primary hint translations at three readable lines with ellipses and preserve full underlying text; browser-verified a long recorded 㐆 translation.
- [x] Place meaning/reading pills below translations in a wrapping row; browser-verified at 1280/390/320/240px, with all 51 focused hint tests passing.
- [x] Align wrapped count pills exactly with the translation’s left edge, without leading spacing; verified both same-row and separate-row pills.

# Hint alternate-reading audio
- [x] Move alternate readings/audio above their translations, preserving exact word/glyph identities; 好 verified at 1280/390px.
- [x] Reuse bordered speaker plus Sound chart / eligible tone links across hint pronunciation controls; exact 好 hào Sound chart navigation verified and 52 hint tests pass. Audible playback for unrecorded hào unavailable in headless browser (no Mandarin voice); exact audio request covered by test.
- [x] Match containing-word groups to the same reading/audio, translation and linked role layout; 除了 verified at 1280/390px.

# Conditional hint word pronunciation
- [x] Hide matching single-word reading/audio and same-pinyin headwords; keep all distinct headword readings explicit. Browser-verified 半, 好 and 长 at 1280/390px.
