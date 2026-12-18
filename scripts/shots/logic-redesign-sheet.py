"""Contact sheets for the Logic redesign (scripts/shots/logic-redesign-shots.ts): one sheet per game, TODAY beside
AFTER at 375x667 and 390x844, Easy and Expert, then the win and the loss on the board, TODAY beside AFTER at both sizes.

    python3 -I scripts/shots/logic-redesign-sheet.py <today dir> <after dir> <out dir> [games...]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

TODAY, AFTER, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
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
    for size in ("375x667", "390x844"):
        for kinds in (("easy", "expert"), ("win", "loss")):
            cells = []
            for kind in kinds:
                for tag, where in (("today", TODAY), ("after", AFTER)):
                    cells.append((f"{kind.title()} {size} {tag.upper()}", frame(f"{where}/{game}-{kind}-{size}-{tag}.png")))
            rows.append(cells)
    cw = max((im.width for r in rows for _, im in r if im), default=195)
    widths = [len(r) * (cw + PAD) + PAD for r in rows]
    heights = [max((im.height for _, im in r if im), default=0) + LABEL + PAD for r in rows]
    sheet = Image.new("RGB", (max(widths), 60 + sum(heights)), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 16), f"Logic: {NAMES.get(game, game)} (TODAY beside AFTER)", font=F_TITLE, fill=INK)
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
