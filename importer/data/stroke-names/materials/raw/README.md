# Original offline reference downloads

Files in this directory are the original bytes acquired by
`python scripts/acquire-stroke-name-materials.py --download` from the repository
root. Large archives/PDFs are Git-ignored and stay outside deployment assets.

The [source plan](../sources.json) lists purposes and URLs; the
[acquisition manifest](../manifest.json) records every saved filename, SHA-256,
size, actual source, mirrors and failures. Run the same script with `--check`
to verify this local collection. The stroke-name audit reads these original
archives directly and does not replace catalogue geometry, trees or names.

Teacher/handbook snapshot ZIPs retain original HTML/images and individual source
manifests. Downloading a handbook does not independently certify its claims or
resolve differences between regional styles. No runtime code consumes this folder.
