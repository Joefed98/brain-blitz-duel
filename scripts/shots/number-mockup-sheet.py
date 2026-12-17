"""Sheets for Joe's rule of 14 Dec 2026 (every game looks like its signed-off mockup): one sheet per Number game, the
gallery's MOCKUP beside the BUILD at 390x844 and 375x667, for Easy and Expert in play, the win and the loss.

    python3 -I scripts/shots/number-mockup-sheet.py <mockup dir> <after dir> <out dir> [games...]

Mockup frames come from scripts/shots/number-mockup-shots.ts, build frames from scripts/shots/number-redesign-shots.ts
(--tag=after).
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

MOCK, AFTER, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NAMES = {"target": "Exact (round 2)", "numline": "Ballpark (round 2)", "numpyramid": "Integer Pyramid (round 5)", "balance": "Counterweight (round 2)", "kakuro": "Kakuro (round 2)", "checkout": "Checkout (round 3)"}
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
    for size in ("390x844", "375x667"):
        for pair in (("easy", "expert"), ("win", "loss")):
            cells = []
            for state in pair:
                cells.append((f"{state.title()} {size} MOCKUP", frame(f"{MOCK}/{game}-{state}-{size}-mockup.png")))
                cells.append((f"{state.title()} {size} BUILD", frame(f"{AFTER}/{game}-{state}-{size}-after.png")))
            rows.append(cells)
    cw = max((im.width for r in rows for _, im in r if im), default=195)
    heights = [max((im.height for _, im in r if im), default=420) for r in rows]
    W = 4 * (cw + PAD) + PAD
    H = 60 + sum(h + LABEL + PAD for h in heights)
    sheet = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 16), f"{NAMES.get(game, game)}: the signed-off mockup beside the build", fill=INK, font=F_TITLE)
    y = 60
    for r, h in zip(rows, heights):
        for i, (label, im) in enumerate(r):
            x = PAD + i * (cw + PAD)
            d.text((x, y), label, fill=INK, font=F_LABEL)
            if im:
                sheet.paste(im, (x, y + LABEL))
        y += h + LABEL + PAD
    sheet.save(f"{OUT}/{game}-mockup-sheet.png", optimize=True)
    print(f"{OUT}/{game}-mockup-sheet.png")
