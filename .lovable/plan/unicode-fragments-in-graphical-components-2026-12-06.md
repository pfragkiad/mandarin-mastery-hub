# Unicode fragments in Graphical components

## What you will see
- The Graphical components view lists two kinds of parts:
  - the 82 numbered BabelStone parts (unchanged, `BabelStone/#id` pill)
  - about 240 standard Unicode parts that appear only in BabelStone breakdowns and have no card of their own, such as 𠃋, 𤣩, ⺝ and 𠆢. Each gets a `Unicode U+200CB` pill and no BabelStone pill.
- A **Unicode parts** switch beside the search box. It is off by default, so the grid opens with the 82 BabelStone parts as it does now. Turning it on adds the Unicode parts. A part that already has a card in Standard components (or as a character, radical or stroke) is never listed again here, so nothing appears twice. The setting is saved in the address, like other filters.
- Each Unicode part gets a usage count: how many catalogue characters use it in their recorded BabelStone breakdown, the same way the BabelStone parts are counted. Its detail card shows the same Component number, Frequency and "In a character" sections as the BabelStone cards.
- Unicode parts have no recorded description, so **Reference character(s)** shows the most frequent character that uses the part, picked by corpus rank. **Location in the reference** shows the slot the part takes in that character's recorded breakdown (for example "top" or "left"). Both lines are labelled "from usage", so they don't read like a source description.
- Breakdown tiles and hints for these parts switch from green to the graphical cyan, and their hint links to the new detail card.
- The page note and the Components ⓘ say that the view also includes standard Unicode parts with no own card.

## Points to confirm
- The reference character comes from usage, not from a source description, because BabelStone has none for these parts. If you'd rather leave the reference blank, it's a one-line change.
- Stroke counts, readings and Trace/Recall stay unavailable, because no recorded stroke data exists for these parts.

## Technical details
- `src/lib/babelstone-components.ts`: add a browser-safe `unicodeGraphicalParts` adapter, loaded lazily. It walks the BabelStone direct-G trees already loaded for the parent counts, collects leaves that are not PUA, not operators and not in any catalogue section, and records the hosts, their count and slot positions. Exact tokens are kept as they are.
- Record ID `Unicode:<codepoint>` gets its own grid-action identity and URL selection. It shares the existing `BabelStoneCard`/`BabelStoneDetail` layout through a `kind: 'babelstone' | 'unicode'` prop.
- `characters-page.tsx`: add the `unicode=1` search param, merge the items (BabelStone first by ID, then Unicode by usage count), and use the same search over code point, glyph and host. Paging and neighbour navigation work as they do now.
- `decomposition-tree.tsx` / `lesson-hints.tsx`: give Unicode leaves the `is-graphical` cyan class and a link to their detail card.
- Exclusion uses the exact glyph against every catalogue section (Characters, Components, Radicals, Strokes), including radical-variant forms, with no shape or normalization matching.
- Tests: no Unicode item duplicates a Standard component glyph, count and hosts for 𠃋 (includes 车), the toggle filtering, the reference picked by lowest rank, and the cyan class.
