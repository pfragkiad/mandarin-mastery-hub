"""Builds 'Tutor Kai Variants': the characters LXGW WenKai TC draws with another character's shape.

Why: LXGW WenKai TC (the handwritten web font phones receive, since they have no system Kai)
follows the Taiwan standard by pointing many code points at one shared glyph: 爲 (U+7232) is
drawn with 為's outline, and Simplified 内, 值, 清, 真, 青, 黄… take their Traditional
look-alike's shape. A card showing 为 / 為 / 爲 therefore showed 為 twice on phones, while
desktops (system KaiTi/STKaiti) drew three distinct forms.

This file takes every Han code point whose TC glyph belongs to a different code point
(glyph name uXXXX != its own code point) from the ORIGINAL LXGW WenKai (same design, mainland
shapes, one glyph per code point; SIL OFL 1.1). Listed before the TC faces in --font-hanzi,
its unicode-range wins exactly those characters and nothing else.

Usage: python3 scripts/build-kai-variant-font.py <LXGWWenKaiTC-Regular.ttf> <LXGWWenKai-Regular.ttf> <out dir>
  TC:  https://github.com/google/fonts/raw/main/ofl/lxgwwenkaitc/LXGWWenKaiTC-Regular.ttf
  GB:  https://github.com/lxgw/LxgwWenKai/releases/latest/download/LXGWWenKai-Regular.ttf
Then upload kai-variants.woff2 with lovable-assets and paste the printed @font-face rule into
src/styles.css (src/lib/kai-variant-font.test.ts guards the range and the stack order)."""
import pathlib, re, sys
from fontTools.ttLib import TTFont
from fontTools import subset

tc_path, gb_path, out = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)

def han(o: int) -> bool:
    return 0x3400 <= o <= 0x9FFF or 0x20000 <= o <= 0x3FFFF

tc, gb_font = TTFont(tc_path).getBestCmap(), TTFont(gb_path)
gb = gb_font.getBestCmap()

def owner(glyph: str):
    """Code point a TC glyph is named after (u70BA, uni70BA, u2000B.alt …), or None."""
    m = re.match(r"u(?:ni)?([0-9A-Fa-f]{4,6})", glyph)
    return int(m.group(1), 16) if m else None

points = []
for cp, glyph in tc.items():
    canonical = owner(glyph)
    if not han(cp) or canonical is None or canonical == cp: continue
    # Keep it only when the original font really draws the two differently.
    if cp in gb and gb[cp] != gb.get(canonical): points.append(cp)
points.sort()

opts = subset.Options(); opts.flavor = "woff2"; opts.layout_features = []; opts.name_IDs = ["*"]
sub = subset.Subsetter(opts); sub.populate(unicodes=points); sub.subset(gb_font)
gb_font.flavor = "woff2"; gb_font.save(out / "kai-variants.woff2")

spans = []
for p in points:
    if spans and p == spans[-1][1] + 1: spans[-1][1] = p
    else: spans.append([p, p])
rng = ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in spans)
rule = (f"/* kai-variants.woff2: {len(points)} glyphs */ @font-face {{ font-family: 'Tutor Kai Variants'; "
        f"src: url('<kai-variants.woff2>') format('woff2'); font-weight: 400; font-style: normal; "
        f"font-display: block; unicode-range: {rng}; }}")
(out / "kai-variants.css").write_text(rule + "\n", encoding="utf8")
print(len(points), (out / "kai-variants.woff2").stat().st_size, "bytes")
