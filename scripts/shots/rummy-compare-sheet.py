"""Rummy Rush: the signed gallery beside the build, one sheet per size (a tool, not a check).

Reads screenshots/rummyrush-gallery/ and .shots/rummy-compare/ (scripts/shots/rummy-compare.ts) and writes
screenshots/rummyrush-build/sheet-<w>x<h>.png: a row per frame, the signed mockup first, then the build at Easy,
Normal, Hard and Expert.

    python3 scripts/shots/rummy-compare-sheet.py
    python3 scripts/shots/rummy-compare-sheet.py --frames=play,win-rummy,loss-buzzer --name=fix   # some rows only
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GALLERY = os.path.join(ROOT, "screenshots/rummyrush-gallery")
BUILD = os.path.join(ROOT, ".shots/rummy-compare")
OUT = os.path.join(ROOT, "screenshots/rummyrush-build")
FRAMES = [
    ("play", "rummy-02-new-start"),
    ("drawn", "rummy-03-new-drawn"),
    ("one-away", "rummy-04-one-away"),
    ("win-rummy", "rummy-05-win-1-rummy"),
    ("win-banked", "rummy-06-win-2-run-banked"),
    ("loss-buzzer", "rummy-07-loss-1-buzzer"),
    ("loss-banked", "rummy-08-loss-2-run-banked"),
    ("reveal-win", "rummy-10-reveal-win"),
    ("reveal-loss", "rummy-11-reveal-loss"),
]
LEVELS = ["easy", "normal", "hard", "expert"]
SCALE = 0.5
GAP = 12
LABEL = 26


def font(size):
    for path in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


ARGS = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--") and "=" in a)
if "frames" in ARGS:
    FRAMES = [f for f in FRAMES if f[0] in ARGS["frames"].split(",")]
NAME = ARGS.get("name", "sheet")


def sheet(w, h):
    cw, ch = int(w * SCALE), int(h * SCALE)
    cols = ["Signed mockup"] + [lv.capitalize() for lv in LEVELS]
    rows = len(FRAMES)
    img = Image.new("RGB", (GAP + len(cols) * (cw + GAP) + 110, LABEL + GAP + rows * (ch + GAP)), "white")
    d = ImageDraw.Draw(img)
    f = font(15)
    for c, name in enumerate(cols):
        d.text((110 + GAP + c * (cw + GAP), 6), name, fill="black", font=f)
    for r, (frame, gal) in enumerate(FRAMES):
        y = LABEL + GAP + r * (ch + GAP)
        d.text((6, y + ch // 2 - 8), frame, fill="black", font=f)
        files = [os.path.join(GALLERY, f"{gal}-{w}x{h}.png")] + [os.path.join(BUILD, f"{frame}-{lv}-{w}x{h}.png") for lv in LEVELS]
        for c, path in enumerate(files):
            x = 110 + GAP + c * (cw + GAP)
            if os.path.exists(path):
                img.paste(Image.open(path).convert("RGB").resize((cw, ch)), (x, y))
            else:
                d.rectangle([x, y, x + cw, y + ch], outline="grey")
                d.text((x + 8, y + 8), "no frame", fill="grey", font=f)
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, f"{NAME}-{w}x{h}.png")
    img.save(out, optimize=True)
    print("wrote", out)


for size in [(375, 667), (390, 844)]:
    sheet(*size)
