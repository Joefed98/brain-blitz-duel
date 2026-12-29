"""Home Run's rendered art (homerunRev 9): crops shoot.cjs's PNGs and writes them as WebP with their places.

    python3 scripts/three-art/homerun/pack.py <folder of PNGs and meta.json>

Writes public/sports/homerun-park/*.webp and src/lib/arcade/homerunPark.data.ts. README.md says where the PNGs come from.
"""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "public/sports/homerun-park"
SRC = Path(sys.argv[1])
META = json.loads((SRC / "meta.json").read_text())
EYE = (-0.2, 2.1, 5.0)
# name: (its size on file as a share of the picture's CSS px, quality)
PLATES = {"park": (1.75, 62), "wide": (1, 58)}
# The batter was taken by the play camera itself: his place is in CSS px from where it looks.
BATTER = ["bat-stance", "bat-load", "bat-drop", "bat-swing", "bat-low", "bat-wrap", "bat-follow"]
# name: (px a metre on file, z it stood at, the picture's height in metres, the height it is centred on)
FIGURES = {n: (110, -14.1, 2.6, 1.05 + 0.23) for n in ("pit-set", "pit-lift", "pit-stride", "pit-throw", "pit-low", "pit-after")}
FIGURES |= {n: (62, -30, 2.3, 0.95) for n in ("fld-ready", "fld-run0", "fld-run1")}
FIGURES |= {"fld-hold": (62, -40, 2.8, 1.2), "fld-leap": (62, -52, 3.4, 1.45)}
FIGURES |= {n: (76, -22, 2.3, 0.95) for n in ("run-0", "run-1", "run-stand")}
plates, figures, total = {}, {}, 0


def save(im, name, q, **k):
    global total
    p = OUT / f"{name}.webp"
    im.save(p, "WEBP", quality=q, method=6, **k)
    total += p.stat().st_size
    print(f"{name:10} {im.width}x{im.height} {p.stat().st_size / 1024:.1f} KB")


def crop(im):
    # A soft shadow's faintest edge is left out of the measure, not of the picture.
    b = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    return im.crop(b), b


OUT.mkdir(parents=True, exist_ok=True)
for n, (k, q) in PLATES.items():
    m = META[n]
    im = Image.open(SRC / f"{n}.png").convert("RGB").resize((round(m["w"] * k), round(m["h"] * k)), Image.LANCZOS)
    save(im, n, q)
    plates[n] = [m["w"], m["h"]]
for n in BATTER:
    m = META[n]
    im = Image.open(SRC / f"{n}.png").convert("RGBA")
    # His soft shadow fades out before the play view's left edge, so no line shows there on a wide screen.
    a = im.getchannel("A")
    edge = (m["w"] / 2 - 195) * m["dpr"]
    ramp = Image.new("L", (im.width, 1))
    ramp.putdata([round(255 * min(1, max(0, (x - edge) / (70 * m["dpr"])))) for x in range(im.width)])
    soft = ImageChops.multiply(a, ramp.resize(im.size))
    im.putalpha(Image.composite(a, soft, a.point(lambda v: 255 if v > 110 else 0)))
    c, b = crop(im)
    d = m["dpr"]
    figures[n] = [round(b[0] / d - m["w"] / 2, 2), round(b[1] / d - m["h"] / 2, 2), c.width, c.height, d]
    save(c, n, 76, alpha_quality=82)
for n, (ppm, z, tall, cy) in FIGURES.items():
    m = META[n]
    im = Image.open(SRC / f"{n}.png").convert("RGBA")
    d = m["dpr"]
    y = 0.23 if n.startswith("pit") else 0
    c, b = crop(im)
    at = m["h"] * d / tall  # picture px a metre where the person stands
    s = ppm / at
    c2 = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
    figures[n] = [round((m["foot"][0] * d - b[0]) * s, 2), round((m["foot"][1] * d - b[1]) * s, 2), c2.width, c2.height, ppm]
    save(c2, n, 78, alpha_quality=82)

fmt = lambda v: "[" + ", ".join(str(x) for x in v) + "]"
key = lambda k: json.dumps(k) if "-" in k else k
(ROOT / "src/lib/arcade/homerunPark.data.ts").write_text(
    "/** Written by scripts/three-art/homerun/pack.py: the sizes and places of Home Run's rendered pictures (homerunPark.renderer.ts). */\n\n"
    "/** The park's pictures: width and height in the signed camera's CSS px, the middle where it looks. */\n"
    "export const HOMERUN_PARK_PLATES = {\n"
    + "".join(f"  {key(k)}: {fmt(v)},\n" for k, v in plates.items())
    + "} as const;\n\n"
    "/** A person: x, y (the feet in the picture; for the batter the picture's corner from where the camera looks), w, h, px a unit. */\n"
    "export const HOMERUN_PARK_FIGURES = {\n"
    + "".join(f"  {key(k)}: {fmt(v)},\n" for k, v in figures.items())
    + "} as const;\n"
)
print(f"total {total / 1024:.0f} KB")
