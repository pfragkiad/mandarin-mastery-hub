# Missing Mandarin audio package (v3, whole vocabulary)

Owner-supplied `missing-audio-package-v3.zip` covering 266 additional vocabulary entries across HSK Levels 2–7 (403 unique clips from Shtooka `cmn-caen-tan`, `cmn-balm-hsk1`, `cmn-balm-congcong`, and Wikimedia Commons / Lingua Libre).

Media binaries stay outside Git. `manifest.json`, `ATTRIBUTION.md`, and `PACKAGE_README.md` preserve the original package metadata; `uploads.json` stores the Git-blob → Lovable CDN pointer map.

Run from the repository root with the ZIP extracted to `/tmp/missing-audio-v3`:

```sh
python scripts/import-missing-audio-v3.py --package /tmp/missing-audio-v3 --upload
python scripts/import-missing-audio-v3.py --write
python scripts/sync-public-data.py
```