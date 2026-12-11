# Spoken-frequency source snapshots

Offline inputs for the owner-requested SUBTLEX-CH and Chipola rankings. Both
sources have independent **character** and **word** tables. Nothing in this
directory is loaded by the application or deployed under `/data/`.

| File | Purpose |
| --- | --- |
| `subtlex-characters.tsv` | Exact GB18030, CRLF bytes of the upstream ZIP's extensionless `SUBTLEX-CH-CHR` member; contains token/context denominators and character counts. |
| `subtlex-words.tsv` | Exact GB18030, CRLF bytes of `SUBTLEX-CH-WF`; recorded word segmentation and word counts. |
| `chipola-characters.csv` | Exact UTF-8 bytes of `Chipola_char.csv`; **not** numerically frequency-sorted. |
| `chipola-words.csv` | Exact UTF-8 bytes of `Chipola_word.csv`, including original POS information. |
| `chipola-texts.csv` | Exact `Chipola_text.csv` metadata for 5,175 transcript rows; supplies the independently counted context denominator. Contains metadata/statistics, not transcript bodies. |
| `sources.json` | Snapshot date, source attribution and reuse status, archive URLs/SHA-256, exact archive-member names, extracted file sizes/SHA-256. |
| `.gitattributes` | Disables line-ending conversion and whitespace linting for exact, checksum-bound source tables; upstream CRLF and header tabs must stay intact. |

Offline generator: [build-spoken-frequency.py](../../../scripts/build-spoken-frequency.py).
The character-only [runtime importer](../../../scripts/import-character-frequency-sources.py)
shares its checksum verification and source parsers, updating the existing
[usage-order.json](../../../public/data/usage-order.json) with all three sources.
The [word-frequency importer](../../../scripts/import-word-frequency.py) uses the
same verified parsers for a separate, exact-vocabulary [runtime handoff](../../../public/data/WORD_FREQUENCY.md)
containing only SUBTLEX and Chipola word measurements, including verbs.
Results and their column contract: [reports/spoken-frequency](../../../reports/spoken-frequency/README.md).
The upstream archives are verified in memory; the five extracted members are
preserved byte-for-byte, including their original encodings and line endings.
Media, transcript bodies, large text matrices, upstream code and XLSX duplicates
are not copied. The archive hashes still bind the extracted inputs to the full
upstream packages.

From the repository root:

```sh
python scripts/build-spoken-frequency.py --download --write
python scripts/import-character-frequency-sources.py --write
python scripts/import-word-frequency.py --write
python scripts/build-spoken-frequency.py --write
python scripts/import-character-frequency-sources.py --check
python scripts/build-spoken-frequency.py --check
python scripts/build-spoken-frequency.test.py
```

Only `--download` uses the network. A different upstream archive hash is an error,
requiring explicit snapshot review. `--check` verifies all local input checksums
and regenerates every output in memory for byte comparison. Changes to the app's
catalogue or vocabulary require regenerating the exact-record comparison exports.

Attribution and reuse:

- [Cai & Brysbaert (2010), SUBTLEX-CH](https://doi.org/10.1371/journal.pone.0010729).
  [Official downloads](https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch/overview.htm).
  The publication is CC Attribution; its dataset availability language expressly
  describes research use. This snapshot does not assert commercial redistribution
  permission.
- [Zhao & Lei (2025), Chipola](https://doi.org/10.3758/s13428-025-02697-0).
  [OSF dataset](https://osf.io/mu7r2/), [file metadata](https://api.osf.io/v2/files/681ab4430c214a0b030a7aa4/).
  No explicit reuse license was present in the checked OSF node metadata or GitHub
  repository. The archive is publicly downloadable; application redistribution is
  not assumed. The GitHub README's advertised Releases page was empty, so OSF is
  the preserved source.

Raw source inputs and complete word rankings remain offline; exact app word
matches are exported separately to `public/data/word-frequency.json`. Both the
character and word imports retain attribution/reuse status in the public JSON; this does
not assert a new license or resolve the source notices above. Preserve the
existing Jun Da data and component/radical exposure method; these sources do not
supply standalone component/radical frequencies. Frontend changes require an
explicit owner request.

The [word-expansion plan](word-expansion/README.md) separately imports 1,176
previously missing forms (1,412 dictionary tuples) within the top 10,000 in both
corpora. CC-CEDICT supplies exact readings and meanings; corpus measurements
remain form-wide. This is the owner's word-import priority before new Tatoeba
sentences. No HSK tier, word POS, recording or example is inferred.
