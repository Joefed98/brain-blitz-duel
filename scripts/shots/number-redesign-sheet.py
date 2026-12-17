"""Contact sheets for the Number redesign's review frames (scripts/shots/number-redesign-shots.ts): one sheet per game,
TODAY beside AFTER at 375x667 and 390x844 for Easy, Expert, the win and the loss.

    python3 -I scripts/shots/number-redesign-sheet.py <today dir> <after dir> <out dir> [games...]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

TODAY, AFTER, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NAMES = {"target": "Exact", "numline": "Ballpark", "numpyramid": "Integer Pyramid", "balance": "Counterweight", "kakuro": "Kakuro", "checkout": "Checkout"}
GAMES = sys.argv[4:] or list(NAMES)
SCALE = 0.5
PAD = 16
LABEL = 30
BG = (7, 7, 10)
INK = (238, 242, 255)


def font(size):
    for path in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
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
        for pair in (("easy", "expert"), ("win", "loss")):
            cells = []
            for state in pair:
                for tag, where in (("today", TODAY), ("after", AFTER)):
                    cells.append((f"{state.title()} {size} {tag.upper()}", frame(f"{where}/{game}-{state}-{size}-{tag}.png")))
            rows.append(cells)
    cw = max((im.width for r in rows for _, im in r if im), default=195)
    heights = [max((im.height for _, im in r if im), default=420) for r in rows]
    W = 4 * (cw + PAD) + PAD
    H = 60 + sum(h + LABEL + PAD for h in heights)
    sheet = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 16), f"{NAMES.get(game, game)}: today beside after", fill=INK, font=F_TITLE)
    y = 60
    for r, h in zip(rows, heights):
        for i, (label, im) in enumerate(r):
            x = PAD + i * (cw + PAD)
            d.text((x, y), label, fill=INK, font=F_LABEL)
            if im:
                sheet.paste(im, (x, y + LABEL))
        y += h + LABEL + PAD
    sheet.save(f"{OUT}/{game}-sheet.png", optimize=True)
    print(f"{OUT}/{game}-sheet.png")
