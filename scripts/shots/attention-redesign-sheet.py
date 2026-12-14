"""Contact sheets for the Attention redesign's review frames (scripts/shots/attention-redesign-shots.ts): one sheet per
game, TODAY beside AFTER at 375x667 and 390x844, Easy and Expert, then the win and the loss on the board, both sizes.

    python3 -I scripts/shots/attention-redesign-sheet.py <today dir> <after dir> <out dir> [games...]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

TODAY, AFTER, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
ALL = [
    ("attention", "pairmatch", "Matchmaker"),
    ("attention", "maze", "Labyrinth"),
    ("attention", "spotdiff", "Double Take"),
    ("attention", "bomb", "Bomb Defusal"),
]
WANT = sys.argv[4:]
GAMES = [g for g in ALL if not WANT or g[1] in WANT]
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
for category, game, name in GAMES:
    rows = []
    for size in ("375x667", "390x844"):
        cells = []
        for level in ("easy", "expert"):
            for tag, where in (("today", TODAY), ("after", AFTER)):
                cells.append((f"{level.title()} {size} {tag.upper()}", frame(f"{where}/{game}-{level}-{size}-{tag}.png")))
        rows.append(cells)
    rows.append([(f"{k.upper()} {size} {tag.upper()}", frame(f"{where}/{game}-{k}-{size}-{tag}.png")) for k in ("win", "loss") for size in ("375x667", "390x844") for tag, where in (("today", TODAY), ("after", AFTER))])
    cw = max((im.width for r in rows for _, im in r if im), default=195)
    widths = [len(r) * (cw + PAD) + PAD for r in rows]
    heights = [max((im.height for _, im in r if im), default=0) + LABEL + PAD for r in rows]
    sheet = Image.new("RGB", (max(widths), 60 + sum(heights)), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 16), f"{name}: TODAY beside AFTER (the Attention redesign)", font=F_TITLE, fill=INK)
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
    sheet.save(f"{OUT}/{game}-sheet.png", optimize=True)
    print(f"{OUT}/{game}-sheet.png")
