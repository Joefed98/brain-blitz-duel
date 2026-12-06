"""Stage 12 N3 review sheets: Roofbound, Coral Pop, Gemstone and Iron Wall before and after, one sheet a size.

    python3 -I scripts/audit/n3-sheets.py <capture dir> <out dir>

The capture dir holds capture.ts frames `<game>-<w>x<h>-play-{before,after}.png` (before from a worktree of main).
Each game is a pair (before left, after right) with the part that changed shown again larger under it.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

# Game, name, the changed part as a share of the frame (left, top, right, bottom), what changed.
GAMES = [
    ("flip", "Roofbound", (0.0, 0.55, 0.45, 0.75), "the rig's run, no star lines"),
    ("bubble", "Coral Pop", (0.04, 0.14, 0.5, 0.32), "brighter, the window light back"),
    ("matchup", "Gemstone", (0.02, 0.18, 0.5, 0.44), "sharper gems, a cleaner grid"),
    ("bastion", "Iron Wall", (0.0, 0.27, 1.0, 0.52), "dunes, a fort line, distant walls"),
]


def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def tile(cap, game, name, box, what, size):
    b = Image.open(cap / f"{game}-{size}-play-before.png").convert("RGB")
    a = Image.open(cap / f"{game}-{size}-play-after.png").convert("RGB")
    w, h = b.size
    gap = 8
    top = 34
    tw = w * 2 + gap
    crop = tuple(int(v * (w if i % 2 == 0 else h)) for i, v in enumerate(box))
    zoom = [i.crop(crop) for i in (b, a)]
    zw = w
    zoom = [z.resize((zw, int(z.height * zw / z.width)), Image.LANCZOS) for z in zoom]
    th = top + h + gap + zoom[0].height
    t = Image.new("RGB", (tw, th), (24, 24, 30))
    d = ImageDraw.Draw(t)
    d.text((4, 6), f"{name}: before | after ({what})", fill=(240, 240, 240), font=font(16))
    t.paste(b, (0, top))
    t.paste(a, (w + gap, top))
    t.paste(zoom[0], (0, top + h + gap))
    t.paste(zoom[1], (w + gap, top + h + gap))
    return t


def main():
    cap, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for size in ("375x667", "390x844"):
        tiles = [tile(cap, *g, size) for g in GAMES]
        pad = 14
        tw = max(t.width for t in tiles)
        th = max(t.height for t in tiles)
        sheet = Image.new("RGB", (2 * tw + 3 * pad, 2 * th + 3 * pad + 40), (12, 12, 16))
        ImageDraw.Draw(sheet).text((pad, 10), f"Stage 12 N3: Roofbound, Coral Pop, Gemstone, Iron Wall at {size}", fill=(255, 216, 74), font=font(24))
        for k, t in enumerate(tiles):
            sheet.paste(t, (pad + (k % 2) * (tw + pad), 40 + pad + (k // 2) * (th + pad)))
        sheet = sheet.resize((sheet.width * 3 // 4, sheet.height * 3 // 4), Image.LANCZOS)
        path = out / f"n3-{size}.webp"
        sheet.save(path, "WEBP", quality=82)
        print(path, sheet.size)


if __name__ == "__main__":
    main()
