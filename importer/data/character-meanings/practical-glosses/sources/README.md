# Preserved practical-gloss dictionary evidence

These files are offline inputs to `scripts/practical_character_glosses.py`,
called by `scripts/import-missing-character-definitions.py`. See the
[review and licence guide](../README.md) and [manifest](../manifest.json).
The independently bound [follow-up manifest](../followup-manifest.json) adds four
responses using the same preservation and credit rules.

| File | Purpose |
| --- | --- |
| `kaikki-<codepoints>.jsonl.gz` | A raw Chinese compound Wiktextract JSONL response from Kaikki, preserved byte-for-byte after decompression. Source word, sense, Mandarin pinyin and exact occurrence are retained. |
| `kaikki-followup-<codepoints>.jsonl.gz` | Additional raw 鷫鷞 / 謦欬 responses for qualified compound-use definitions. |
| `zdic-<hex>[-additional].html.gz` | Original Han Dian dictionary response bytes for the exact glyph. The review selects short definition excerpts without changing the saved page. |
| `zdic-followup-<hex>.html.gz` | Original Han Dian responses for 𧊭 / 蚵, selecting their exact wasp/lizard compound evidence. |
| `zdic-935c-neck-armour.json` | Clearly labeled short browser/search excerpt for 錏鍜, citing Shuowen/Kangxi; not a full downloaded response. |
| `zdic-terms.html.gz` | Original Han Dian terms response, including the CC0 dedication and its third-party-rights exclusion. |
| `.gitattributes` | Disables Git newline conversion for exact-byte evidence. |

Gzip wrappers use deterministic timestamps. The manifest binds both wrapper
SHA-256 and original decompressed-response SHA-256. A changed response requires
an explicit new evidence review; never refresh hashes or normalize bytes to
conceal a mismatch. URLs, capture methods, source credit and reuse notices stay
with the manifest. Original source text and qualifiers remain intact.
