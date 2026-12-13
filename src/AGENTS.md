# src notes

- The handwritten hanzi web-font fallback in styles.css must cover both Simplified and Traditional code points, so phones without a system Kai font never mix styles between script forms.
- Words/Phrases hanzi come first from two small self-hosted subsets ('Tutor Vocabulary Kai'/'Tutor Vocabulary Serif', built by scripts/build-vocabulary-fonts.py from the same web-font designs) so phones draw a whole word in the chosen style instead of slice-by-slice fallbacks; rebuild them when the vocabulary gains characters (vocabulary-fonts.test.ts fails). The root shell applies the saved style before first paint for the same reason.
- Characters outside every Google Fonts slice (radical forms like ⺝, Kangxi/stroke symbols, rarer Ext-A/B parts) come from per-style 'Tutor … Extras' faces built by scripts/build-supplement-fonts.py, listed right after each Google family; their ranges exclude what Google serves, so breakdown parts never fall back to the system font. Rebuild when the data gains such characters.
- One display size: no density preference, root size attribute or size branches in components (why: Compact was retired by the owner). In styles.css, rules prefixed `html:root` are the standard sizes; keep the prefix, it preserves their priority over the plainer rules they refine.

- Multi-entry card layout uses the shared ReadingMeanings renderer and CSS grid with flattened layout wrappers; ExpandableCharacterGrid publishes the resolved two-track limit so wider cards never create implicit columns.
