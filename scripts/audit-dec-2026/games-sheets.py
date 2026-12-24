"""Games audit, Dec 2026 (report only): contact sheets and crops from games-browse.ts frames.

  python3 -I scripts/audit-dec-2026/games-sheets.py sheet <frames dir> <games.json> <out dir> <size> <level> [steps]
      one WebP per category / arcade group: a row per game, its intro, play and reveal frames (steps), labelled.
  python3 -I scripts/audit-dec-2026/games-sheets.py crop <png> <x,y,w,h> <out.webp> [scale]
      a cropped picture of one finding.
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont


def font(size):
    for path in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/dejavu/DejaVuSans.ttf"):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def sheet(frames, games_json, out, size, level, steps=("page", "intro", "play", "reveal")):
    games = json.load(open(games_json))
    os.makedirs(out, exist_ok=True)
    groups = {}
    for g in games:
        key = g["group"] and f"arcade-{g['group']}" or g["category"]
        groups.setdefault(key, []).append(g)
    w, h = (int(v) for v in size.split("x"))
    scale = 0.42
    tw, th = int(w * scale), int(h * scale)
    label = 150
    f = font(15)
    for key, rows in groups.items():
        rows = [g for g in rows if any(os.path.exists(f"{frames}/{g['type']}-{level}-{size}-{s}.png") for s in steps)]
        if not rows:
            continue
        img = Image.new("RGB", (label + tw * len(steps) + 8 * len(steps), (th + 10) * len(rows) + 30), (18, 18, 22))
        d = ImageDraw.Draw(img)
        d.text((8, 6), f"{key} · {level} · {size}", fill=(240, 240, 240), font=f)
        for i, g in enumerate(rows):
            y = 30 + i * (th + 10)
            d.text((8, y + 6), g["name"], fill=(240, 240, 240), font=f)
            for j, s in enumerate(steps):
                p = f"{frames}/{g['type']}-{level}-{size}-{s}.png"
                if os.path.exists(p):
                    im = Image.open(p).convert("RGB").resize((tw, th))
                    img.paste(im, (label + j * (tw + 8), y))
        img.save(f"{out}/{key}-{level}-{size}.webp", quality=72)
        print(f"{out}/{key}-{level}-{size}.webp", len(rows))


def crop(png, box, out, scale="1"):
    x, y, w, h = (int(v) for v in box.split(","))
    im = Image.open(png).convert("RGB").crop((x, y, x + w, y + h))
    s = float(scale)
    if s != 1:
        im = im.resize((int(w * s), int(h * s)))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out, quality=82)


if __name__ == "__main__":
    if sys.argv[1] == "sheet":
        sheet(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5], sys.argv[6], tuple(sys.argv[7].split(",")) if len(sys.argv) > 7 else ("page", "intro", "play", "reveal"))
    else:
        crop(*sys.argv[2:])
