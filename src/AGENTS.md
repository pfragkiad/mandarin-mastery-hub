# src notes

- The handwritten hanzi web-font fallback in styles.css must cover both Simplified and Traditional code points, so phones without a system Kai font never mix styles between script forms.
- Words/Phrases hanzi come first from two small self-hosted subsets ('Tutor Vocabulary Kai'/'Tutor Vocabulary Serif', built by scripts/build-vocabulary-fonts.py from the same web-font designs) so phones draw a whole word in the chosen style instead of slice-by-slice fallbacks; rebuild them when the vocabulary gains characters (vocabulary-fonts.test.ts fails). The root shell applies the saved style before first paint for the same reason.
- Characters outside every Google Fonts slice (radical forms like ⺝, Kangxi/stroke symbols, rarer Ext-A/B parts) come from per-style 'Tutor … Extras' faces built by scripts/build-supplement-fonts.py, listed right after each Google family; their ranges exclude what Google serves, so breakdown parts never fall back to the system font. Rebuild when the data gains such characters.
- One display size: no density preference, root size attribute or size branches in components (why: Compact was retired by the owner). In styles.css, rules prefixed `html:root` are the standard sizes; keep the prefix, it preserves their priority over the plainer rules they refine.

- Added readings never change a card's layout: MultiReadingSpeakers trims every surface to the record's original readings (catalog-store primaryReadings, fail closed) and appends the shared MoreReadingsBadge; ReadingsPopup renders exact-pinyin grouped translations behind the shared count pill (bottom sheet when its readable width cannot fit), so no card spans extra grid tracks.

- Audio eligibility and status messages stay in audio.ts; multi-character callers pass spoken text into usePronunciationAvailability, so single-syllable controls never promise Fish playback.
- Detailed translations use the shared single-open Accordion inside ReadingsPopup, keeping the first indexed sense visible with a remaining-sense count and expanding only later senses in matching columns; translationSenses preserves source boundaries and opt-in qualifier pills avoid changing other surfaces.
