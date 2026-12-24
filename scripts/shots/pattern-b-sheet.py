"""Lays the Pattern part B looks beside their signed pictures (Dec 2026 looks build).

  bun scripts/shots/pattern-b-looks.ts <game> --states=... --tag=final     (the captures, .shots/pattern-b)
  python3 scripts/shots/pattern-b-sheet.py <game>                          (docs/design/build-sheets-dec-2026/<game>/)

Two sheets a game: play.jpg (every level at both sizes) and ends.jpg (the finishes and the box), built on the left of the
signed sheets. Missing captures are left out.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GAME = sys.argv[1]
SHOTS, SIGNED, OUT = Path(".shots/pattern-b"), Path("docs/design/signed-dec-2026") / GAME, Path("docs/design/build-sheets-dec-2026") / GAME
FONT = ImageFont.load_default(17)
GAP, HEAD = 16, 26


def tile(level, state, size, width):
    path = SHOTS / f"{GAME}-{level}-{state}-{size}-final.png"
    if not path.exists():
        return None
    im = Image.open(path).convert("RGB")
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    out = Image.new("RGB", (im.width, im.height + HEAD), "#e9eef4")
    ImageDraw.Draw(out).text((2, 3), f"{level} {state} {size}", fill="#16324a", font=FONT)
    out.paste(im, (0, HEAD))
    return out


def row(tiles):
    tiles = [t for t in tiles if t]
    if not tiles:
        return None
    out = Image.new("RGB", (sum(t.width + GAP for t in tiles) - GAP, max(t.height for t in tiles)), "#e9eef4")
    x = 0
    for t in tiles:
        out.paste(t, (x, 0))
        x += t.width + GAP
    return out


def column(rows):
    rows = [r for r in rows if r]
    out = Image.new("RGB", (max(r.width for r in rows), sum(r.height + GAP for r in rows) - GAP), "#e9eef4")
    y = 0
    for r in rows:
        out.paste(r, (0, y))
        y += r.height + GAP
    return out


def signed(name, width):
    path = SIGNED / name
    if not path.exists():
        return None
    im = Image.open(path).convert("RGB")
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    out = Image.new("RGB", (im.width, im.height + HEAD), "#e9eef4")
    ImageDraw.Draw(out).text((2, 3), f"SIGNED {name}", fill="#8a1f2f", font=FONT)
    out.paste(im, (0, HEAD))
    return out


def save(name, built, pictures):
    sheet = row([column(built), column(pictures)])
    framed = Image.new("RGB", (sheet.width + 2 * GAP, sheet.height + 2 * GAP), "#e9eef4")
    framed.paste(sheet, (GAP, GAP))
    OUT.mkdir(parents=True, exist_ok=True)
    framed.save(OUT / name, quality=80, optimize=True)
    print(OUT / name, framed.size, (OUT / name).stat().st_size)


LEVELS = ["easy", "normal", "hard", "expert"]
save(
    "play.jpg",
    [row([tile("normal", "start", s, 390 if s.startswith("390") else 375)] + [tile(lv, "mid", s, 390 if s.startswith("390") else 375) for lv in LEVELS]) for s in ("390x844", "375x667")],
    [signed("look/sheet.png", 1100)],
)
WINS, LOSSES = ["win@0.15", "win@0.4", "win@0.65", "win@1", "box"], ["loss@0.15", "loss@0.4", "loss@0.65", "loss@1", "lossbox"]
save(
    "ends.jpg",
    [row([tile("normal", st, "390x844", 390) for st in WINS]), row([tile("normal", st, "390x844", 390) for st in LOSSES]), row([tile("expert", st, "375x667", 375) for st in ("win@1", "box", "loss@1", "lossbox")])],
    [signed("finish/sheet.png", 1300), signed("finish/loss-from-final/sheet.png", 900), signed("box/sheet.png", 1000)],
)
