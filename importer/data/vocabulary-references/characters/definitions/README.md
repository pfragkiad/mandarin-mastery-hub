# Exact dictionary responses

`manifest.json` identifies each Han Dian request, acquisition date, compressed
file SHA-256 and original response SHA-256. The `<codepoint>.html.gz` files retain
the complete original response bytes and are consumed only offline by
`scripts/import-word-reference-characters.py` with the parent
[`definition-review.json`](../definition-review.json).

Han Dian (zdic.net) credits the historical dictionaries named on each page. Its
CC0 notice applies only to rights it owns; third-party rights are not waived.
The review preserves exact Chinese quotations and their character/readings;
English translations are AI drafts, not an upstream English dictionary or
independent linguistic certification. Source contexts and variant notices never
authorize inherited compound meanings or readings.
