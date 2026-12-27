"""Carry the Cycles finish into the existing 2D masks without moving a single outline or contact.

Run after studio_take.py --final and before packing the phone art. The last frame is the held
salute. Coordinates are in its 800px camera. Keep the flat graphic cyan and amber cores for
contrast at game scale, sampling the shaded glass, steel and specular highlights around them.
"""
from pathlib import Path
import sys
from PIL import Image

root = Path(__file__).resolve().parents[3]
frame = Image.open(root / "docs/design/room-moments/captain/land-39.webp")
samples = {
    "#19B6EA": (386, 244),  # top of visor
    "#7BF2FF": (403, 250),  # reflected strip
    "#2B313B": (390, 323),  # blue cast of the breastplate
    "#161A20": (381, 335),  # its shadow
    "#8592A3": (373, 217),  # shell
    "#B4C1D0": (362, 221),  # shell rim at phone scale
    "#A9B5C4": (394, 212),  # brow
}
lines = ["/** Cycles colours for the signed outlines. Written by scripts/three-art/captain/palette.py. */",
         "export const CAPTAIN_FINISH: Readonly<Record<string, string>> = {"]
for source, at in samples.items():
    r, g, b, a = frame.getpixel(at)
    if a != 255:
        raise ValueError(f"off the figure at {at}")
    lines.append(f'  "{source}": "#{r:02X}{g:02X}{b:02X}", // design-lint-ignore: game art')
text = "\n".join([*lines, "};", ""])
dest = root / "src/lib/arcade/captainFinish.data.ts"
if "--check" in sys.argv:
    if text != dest.read_text():
        sys.exit("palette --check: FAIL (rebuild from the held salute)")
    print("palette --check: PASS")
else:
    dest.write_text(text)
