"""Mockup beside build for the Logic redesign: one sheet per game, the signed-off mockup (logic-mockup-shots.ts) beside
the build (logic-redesign-shots.ts --tag=after) at 390x844 and 375x667: Normal in play, Easy and Expert, then the win
and the loss.

    python3 -I scripts/shots/logic-mockup-sheet.py <mockup dir> <build dir> <out dir> [games...]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

MOCK, BUILD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NAMES = {
    "shikaku": "Shikaku",
    "flood": "Colour Flood",
    "nonogram": "Mosaic",
    "lightup": "Lamplighter",
    "tents": "Tents and Trees",
    "bridges": "Island Link",
    "fences": "Loopline",
    "fillomino": "Regions",
    "trail": "Trail",
    "tubes": "Polypotions",
    "safe": "Safe Cracker",
    "minesweeper": "Minefield",
    "tower": "Hanoi",
    "sudoku": "Box Six",
}
GAMES = sys.argv[4:] or list(NAMES)
SCALE = 0.5  # frames are drawn at 2x
PAD = 16
LABEL = 30
BG = (7, 7, 10)
INK = (238, 242, 255)
DIM = (143, 155, 191)


def font(size):
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


F_TITLE, F_LABEL = font(26), font(15)


def frame(path):
    if not os.path.exists(path):
        return None
    im = Image.open(path).convert("RGB")
    return im.resize((int(im.width * SCALE), int(im.height * SCALE)), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
for game in GAMES:
    rows = []
    for size in ("390x844", "375x667"):
        for kinds in (("normal", "easy", "expert"), ("win", "loss")):
            cells = []
            for kind in kinds:
                cells.append((f"{kind.title()} {size} MOCKUP", frame(f"{MOCK}/{game}-{kind}-{size}-mockup.png")))
                cells.append((f"{kind.title()} {size} BUILD", frame(f"{BUILD}/{game}-{kind}-{size}-after.png")))
            rows.append(cells)
    cw = max((im.width for r in rows for _, im in r if im), default=195)
    widths = [len(r) * (cw + PAD) + PAD for r in rows]
    heights = [max((im.height for _, im in r if im), default=0) + LABEL + PAD for r in rows]
    sheet = Image.new("RGB", (max(widths), 60 + sum(heights)), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 16), f"Logic: {NAMES.get(game, game)} (signed-off MOCKUP beside BUILD)", font=F_TITLE, fill=INK)
    y = 60
    for r, h in zip(rows, heights):
        x = PAD
        for label, im in r:
            d.text((x, y + 6), label, font=F_LABEL, fill=DIM)
            if im:
                sheet.paste(im, (x, y + LABEL))
            else:
                d.text((x, y + LABEL + 10), "(not drawn)", font=F_LABEL, fill=DIM)
            x += cw + PAD
        y += h
    sheet.save(f"{OUT}/{game}.png", optimize=True)
    print(f"{OUT}/{game}.png")
