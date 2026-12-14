# Unihan Variants (etymology importer input)

- `Unihan_Variants.txt`: extracted from Unicode 17.0.0 `Unihan.zip` (`https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip`).
- Consumer: `scripts/import-etymology.py` (pinned by SHA-256 in `public/data/etymology/index.json` `inputs`).
- Purpose: supplies strict form-variant relationships (`kTraditionalVariant`, `kSimplifiedVariant`, `kZVariant`) for `Characters` records with `no-exact-headword` that have no `exact-headword` suggestion in `public/data/character-variants-v1.4.0.json` (for example `为` → `爲`, `值` → `値`, `乡` → `鄕`). Not loaded by the browser.
