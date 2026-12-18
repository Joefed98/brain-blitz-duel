"""Mockup sheets for the Attention redesign (Joe's rule of 14 Dec 2026: every game must look like its signed-off mockup):
one sheet per game, each row a moment (Easy and Expert a few moves in, the win, the loss), the gallery's mockup (#719,
docs/mockups/attention-galleries, the latest round each game has) beside the build at 390x844, then at 375x667.

    python3 -I scripts/shots/attention-mockup-sheet.py <mockup dir> <build dir> <out dir> [games...]

Mockup frames are <mockup dir>/<game>-<moment>-<w>x<h>-mock.png (the gallery's pages drawn by Playwright at
?level=&state=), build frames <build dir>/<game>-<moment>-<w>x<h>-after.png (scripts/shots/attention-redesign-shots.ts
--midplay). A missing frame is drawn as an empty, labelled box.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

MOCK, BUILD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
ALL = [
    ("pairmatch", "Matchmaker", "round 2 (card back A)"),
    ("maze", "Labyrinth", "round 3 (gates B)"),
    ("spotdiff", "Double Take", "round 3"),
    ("bomb", "Bomb Defusal", "round 3"),
]
WANT = sys.argv[4:]
GAMES = [g for g in ALL if not WANT or g[0] in WANT]
MOMENTS = [("easy", "Easy, a few moves in"), ("expert", "Expert, a few moves in"), ("win", "The win"), ("loss", "The loss")]
SIZES = [(390, 844), (375, 667)]
SCALE = 0.5  # frames are drawn at 2x
PAD = 16
LABEL = 26
BG = (7, 7, 10)
INK = (238, 242, 255)
DIM = (143, 155, 191)
GOLD = (242, 199, 92)


def font(size):
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


F_TITLE, F_ROW, F_LABEL = font(26), font(18), font(14)


def frame(path, w, h):
    box = (int(w * 2 * SCALE), int(h * 2 * SCALE))
    if os.path.exists(path):
        return Image.open(path).convert("RGB").resize(box, Image.LANCZOS)
    im = Image.new("RGB", box, (20, 20, 28))
    ImageDraw.Draw(im).text((10, 10), "no frame", font=F_LABEL, fill=DIM)
    return im


for game, name, rnd in GAMES:
    col_w = [int(w * 2 * SCALE) for w, _ in SIZES for _ in (0, 1)]
    row_h = max(int(h * 2 * SCALE) for _, h in SIZES)
    W = PAD + sum(c + PAD for c in col_w) + PAD
    H = PAD + 44 + len(MOMENTS) * (LABEL + 22 + row_h + PAD) + PAD
    sheet = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, PAD), f"{name}: the mockup (#719, {rnd}) beside the build", font=F_TITLE, fill=INK)
    y = PAD + 44
    for moment, title in MOMENTS:
        d.text((PAD, y), title, font=F_ROW, fill=GOLD)
        y += LABEL
        x = PAD
        for w, h in SIZES:
            for kind, label, folder, tag in (("mock", "Mockup", MOCK, "mock"), ("build", "Build", BUILD, "after")):
                d.text((x, y), f"{label} {w}x{h}", font=F_LABEL, fill=INK if kind == "build" else DIM)
                im = frame(os.path.join(folder, f"{game}-{moment}-{w}x{h}-{tag}.png"), w, h)
                sheet.paste(im, (x, y + 22))
                x += im.width + PAD
            x += PAD
        y += 22 + row_h + PAD
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, f"{game}-mockup-sheet.png")
    sheet.save(out, optimize=True)
    print(out)
