# Published D3/F1 verification and D2 assertion cleanup

Published build: `33b9f01e7`. Test cleanup: `1fd31dd0a`.
Site: <https://mandarin-character-joy.lovable.app>.
[Verification data](published-d3-f1-verification.json) records the completed
requests, font checks, file fingerprints and test results.

## Published loading

Ten navigations used fresh Chrome contexts with HTTP cache disabled and service
workers blocked/bypassed. Responses came directly from the published site,
without substitution. Every Script/Fetch request completed before sampling.
All pages returned HTTP 200 with no page errors, failed scripts/data requests or
failed font requests. Responses use **gzip**, so these figures are not compared
with the earlier local Brotli figures as a loading-speed measurement.

| Published case | Data requests | Recorded data-response bytes |
| --- | ---: | ---: |
| Preferences | 3 | 38,057 |
| Lessons index | 2 | 37,312 |
| Plain Sound chart | 2 | 37,243 |
| Start | 27 | 9,164,289 |
| Glyphs | 17 | 2,814,882 |
| Default Words | 18 | **4,824,788** |
| Words page 2 | 25 | 6,807,827 |
| Words with independent rank sources | 20 | 5,532,274 |
| Words query `water` | 27 | 9,354,108 |
| Words query `國` | 21 | 5,409,853 |

Default Words fetches the complete browse index and **only `level-1.json`**, with
no `usage-order.json`. Preferences, Lessons index and the plain Sound chart omit
catalogue/usage requests. Start still needs its full visible-card dependencies;
Glyphs retains catalogue and usage. Broad word queries can touch many source
parts, as the D3 report already notes.

The earlier published Device Kai Vocabulary baseline recorded **10,464,105** data
bytes; current default Words records **4,824,788**, a reduction of **5,639,317 bytes
(53.89%)**. Both captures used published gzip responses. This reflects the
combined published D2/D3 change, not D3 alone. Bytes include recorded response
headers, and these are single-run transfer observations without mobile throttling
or an LCP claim. The earlier Glyphs capture had two incomplete etymology responses;
no Glyphs transfer comparison is claimed.

All five Words cases retain the exact D3 record IDs and order. Real-font fitting
causes two expected presentation differences from the local adapter, which had
deliberately unavailable CDN fonts:

- 水 abbreviates `Radical #85` to `Rad. #85` through the existing header fitter.
- 全国 trims the final visible sense `national` through the existing sense fitter.
  Its full title remains `whole nation; nationwide; countrywide; national`.

The actual published browse and Search indexes match repository text using
**UTF-8 CRLF-to-LF only**; glyphs, meaningful whitespace and ordering remain
unchanged. Published CSS `styles-j69M8v9t.css` is byte-identical to the local build:
**1,736,191 bytes**, SHA-256
`a7a4d94b10e070c043ed5a7bcfd15206186ce5bfb148b095bab16f7fbfd63c50`.

## Font responses

All **306/306** F1 font URLs returned HTTP 200, valid WOFF2 data, exact expected
sizes and SHA-256 hashes, and matching actual cmaps. This includes the new
**7,488-byte** 17-point original-WenKai derivative and the existing files serving
the owner's 50-point Kai fallback. These were direct published responses, not
verified-cache substitution. Pinned fonts remain exact-byte checks, independent
of repository-text newline canonicalization. F1's separately recorded local
browser font-selection checks remain the evidence for candidate selection.

## Four stale assertions resolved

The two original files reproduced **24 passing and four failing cases**:

- Three quick-card assertions compared the entire role label's text, which now
  also contains rank/HSK metadata. Exact role-text queries now locate the same
  rows independently of that metadata. Explicit source-rank assertions ensure
  the ranks remain visible; existing checks retain exact links and independent
  speakers.
- The old Word assertion prohibited an intentional whole-form idiom lookup,
  introduced with the shared record-section actions (`5d3d58fb4`). Its replacement
  verifies that both 爱 and 中国 pass the exact Vocabulary UUID and complete
  headword, rather than a Character proxy or split characters.

**61/61 related tests pass** across five files, including the added compound-word
case. TypeScript passes. Changes are confined to tests and audit documentation;
application code, source data and layout behavior were not changed. A new app
build was unnecessary, and this is not a claim that the entire historical test
suite was rerun.

Publication and the D3/F1 live transfer/CDN checks are closed. **Owner hand-drawn
native Recall acceptance remains open**; no automated handwriting or stroke
simulation was performed.
