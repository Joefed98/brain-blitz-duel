"""Curl Champ's rendered art (curlRev 7): crops shoot.cjs's PNGs and writes them as WebP with their places.

    python3 scripts/three-art/curling/pack.py <folder of PNGs>

Writes public/sports/curling-hall/*.webp and src/lib/arcade/curlingHall.data.ts (each picture's place in the frame it was
rendered in: a 600 x 880 view of the 390 x 720 world, 105 px more at each side and 80 px above and below). README.md says
where the PNGs come from.
"""
import json, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "public/sports/curling-hall"
SRC = Path(sys.argv[1])
W, H, MX, MY = 600, 880, 105, 80
# name: (kept rows of the frame, px a world px, quality)
PLATES = {"aim": (880, 1.7, 68), "house": (880, 2, 68), "hall0": (480, 1.6, 66)}
PLATES.update({f"hall{i}": (480, 0.6, 72) for i in range(1, 7)})
LIFT = {f"hall{i}" for i in range(1, 7)}
HEROES = {"slide": 74, "release": 74, "sweepR": 74}
STONES = [f"stone-{t}{e}" for t in "gr" for e in (16, 27, 51)]
place, total = {}, 0


def save(im, name, q, **k):
    global total
    p = OUT / f"{name}.webp"
    im.save(p, "WEBP", quality=q, method=6, **k)
    total += p.stat().st_size
    print(f"{name:10} {im.width}x{im.height} {p.stat().st_size / 1024:.1f} KB")


OUT.mkdir(parents=True, exist_ok=True)
for n, (rows, k, q) in PLATES.items():
    im = Image.open(SRC / f"{n}.png").convert("RGB")
    r = im.width / W
    im = im.crop((0, 0, im.width, round(rows * r))).resize((round(W * k), round(rows * k)), Image.LANCZOS)
    if n in LIFT:
        # The signed frames' crowd, out of focus, sits a little lighter than the render's.
        im = im.point([round(v + up * max(0, 1 - v / 150)) for up in (26, 26, 42) for v in range(256)])
    save(im, n, q)
    place[n] = [-MX, -MY, W, rows]
for n, q in HEROES.items():
    im = Image.open(SRC / f"{n}.png").convert("RGBA")
    r = im.width / W
    b = im.getchannel("A").point(lambda a: 255 if a > 6 else 0).getbbox()
    b = (b[0] // 2 * 2, b[1] // 2 * 2, (b[2] + 1) // 2 * 2, (b[3] + 1) // 2 * 2)
    save(im.crop(b), n, q, alpha_quality=80)
    place[n] = [round(b[0] / r - MX, 2), round(b[1] / r - MY, 2), round((b[2] - b[0]) / r, 2), round((b[3] - b[1]) / r, 2)]
for n in STONES:
    save(Image.open(SRC / f"{n}.png").convert("RGBA").resize((256, 256), Image.LANCZOS), n, 74, alpha_quality=80)

(ROOT / "src/lib/arcade/curlingHall.data.ts").write_text(
    "/** Written by scripts/three-art/curling/pack.py: where each rendered picture lies (x, y, w, h in world px) in the frame it was rendered in. */\n"
    f"export const CURL_HALL_PLACE: Record<{' | '.join(json.dumps(k) for k in place)}, readonly [number, number, number, number]> = {{\n"
    + "".join(f"  {k}: [{', '.join(str(v) for v in p)}],\n" for k, p in place.items())
    + "};\n"
)
print(f"total {total / 1024:.0f} KB")
