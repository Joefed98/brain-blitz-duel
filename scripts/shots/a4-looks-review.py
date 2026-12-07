"""Lays out scripts/shots/a4-looks-review.ts's pieces as one before/after sheet (review only).

    python3 -I scripts/shots/a4-looks-review.py <pieces dir> <out.png>
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

SRC, OUT = sys.argv[1], sys.argv[2]
BG = (12, 13, 18)
INK = (235, 236, 240)
DIM = (150, 152, 165)
PAD = 16


def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


F_TITLE, F_HEAD, F_NOTE = font(26), font(19), font(14)


def piece(name):
    return Image.open(os.path.join(SRC, name)).convert("RGB")


def car_crop(im):
    """The car's part of the in-game frame at its 2× pixels: the full width, the screen's lower part round the car."""
    w, h = im.size
    return im.crop((0, int(h * 0.5), w, int(h * 0.86)))


rows = []
for item, label in (
    ("game-skin.apex.racing-stripes", "Racing Stripes (Apex)"),
    ("game-skin.apex.molten-gold", "Molten Gold (Apex)"),
    ("game-skin.apex.neon-paint", "Neon Paint (Apex)"),
):
    rows.append((label, [piece(f"{item}--close-before.png"), piece(f"{item}--close-after.png"), car_crop(piece(f"{item}--game-before.png")), car_crop(piece(f"{item}--game-after.png"))], ["Today", "New", "Today, in game (actual size, 2× pixels)", "New, in game (actual size, 2× pixels)"]))

tb, ta = piece("world-theme.cue-ball.neon-table--game-before.png"), piece("world-theme.cue-ball.neon-table--game-after.png")
corner = lambda im: im.crop((0, 0, int(im.width * 0.62), int(im.height * 0.34)))  # noqa: E731
small = lambda im: im.resize((im.width // 2, im.height // 2), Image.LANCZOS)  # noqa: E731
rows.append(("Neon Table (Cue Ball)", [small(tb), small(ta), corner(tb), corner(ta)], ["Today, whole table", "New, whole table", "Today, in game (actual size, 2× pixels)", "New, in game (actual size, 2× pixels)"]))

col_w = [max(r[1][k].width for r in rows) for k in range(4)]
width = PAD + sum(w + PAD for w in col_w)
height = 70 + sum(30 + 24 + max(im.height for im in r[1]) + PAD * 2 for r in rows)
sheet = Image.new("RGB", (width, height), BG)
d = ImageDraw.Draw(sheet)
d.text((PAD, 18), "Stage 12 A4: Apex paints and the Neon Table, today vs new (Joe's review, 6 Dec 2026)", font=F_TITLE, fill=INK)
y = 70
for label, ims, heads in rows:
    d.text((PAD, y), label, font=F_HEAD, fill=INK)
    y += 30
    x = PAD
    for k, im in enumerate(ims):
        d.text((x, y), heads[k], font=F_NOTE, fill=DIM)
        x += col_w[k] + PAD
    y += 24
    x = PAD
    for k, im in enumerate(ims):
        sheet.paste(im, (x, y))
        x += col_w[k] + PAD
    y += max(im.height for im in ims) + PAD * 2
sheet.save(OUT, optimize=True)
print(f"wrote {OUT} ({sheet.width}x{sheet.height})")
