"""Apex's build sheet (the Sports redesign, Dec 2026; a tool, not a check): the signed gallery picture left, the build
right, per moment at 390x844 (or 375x667), then the win and loss strips (mockup over build).

    python3 -I scripts/shots/racing-3d-sheet.py <gallery screenshots dir> <build shots dir> <out.png> [375x667]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

GAL, BUILD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SIZE = sys.argv[4] if len(sys.argv) > 4 else "390x844"
VW, VH = (int(v) for v in SIZE.split("x"))
W = 300
H = round(W * VH / VW)  # one picture at the sheet's scale
GAP = 24
LABEL = 56
BG = (9, 11, 18)
GOLD = (226, 192, 122)
TEXT = (230, 234, 242)
DIM = (150, 160, 180)

FONT_PATHS = [
    "public/fonts/Archivo-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]


def font(size):
    for p in FONT_PATHS:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


F_TITLE, F_LABEL, F_SMALL = font(30), font(18), font(14)

PAIRS = [
    ("1 Race: boards, sign, braking strip", "apex-1-race-390x844.png", "race-braking.png"),
    ("2 Sector gap chip (lap 2)", "apex-1-race-390x844.png", "gap-chip.png"),
    ("3 Slide: rear out, tyre smoke", "apex-2-slide-390x844.png", "slide.png"),
    ("4 Easy: the faint racing line", "apex-2b-easy-line-390x844.png", "easy-line.png"),
    ("5 Win: CHEQUERED!, drone orbit", "round-2/apex-win-390x844.png", "win-2.png"),
    ("6 Loss: run-off, rain light", "round-3/apex-loss-390x844.png", "loss-3.png"),
    ("7 Controls: joystick (default)", "apex-8-controls-joystick-390x844.png", "controls-stick.png"),
    ("8 Controls: tilt + first-race hint", "round-2/apex-tilt-hint-390x844.png", "controls-tilt.png"),
    ("9 Controls: two-thumb zones", "apex-10-controls-thumbs-390x844.png", "controls-thumbs.png"),
]
STRIPS = [
    ("10 Win sequence", "apex-5-win-drone-390x844-strip.png", ["win-0.png", "win-1.png", "win-2.png", "win-3.png"]),
    ("11 Loss sequence", "round-2/apex-loss-roll-390x844-strip.png", ["loss-0.png", "loss-1.png", "loss-2.png", "loss-3.png"]),
]


PAIRS = [(label, mock.replace("390x844", SIZE), build) for label, mock, build in PAIRS]
STRIPS = [(label, mock.replace("390x844", SIZE), builds) for label, mock, builds in STRIPS]


def load(path, w, h):
    if not os.path.exists(path):
        im = Image.new("RGB", (w, h), (40, 20, 24))
        ImageDraw.Draw(im).text((12, 12), "missing", fill=TEXT, font=F_SMALL)
        return im
    return Image.open(path).convert("RGB").resize((w, h), Image.LANCZOS)


COLS = 2  # pairs a row
pair_w = 2 * W + GAP
sheet_w = COLS * pair_w + (COLS + 1) * GAP * 2
rows = (len(PAIRS) + COLS - 1) // COLS
strip_h = 2 * H // 2 + LABEL + 3 * GAP
sheet_h = 90 + rows * (H + LABEL + GAP * 2) + len(STRIPS) * (H + LABEL + GAP * 3)
sheet = Image.new("RGB", (sheet_w, sheet_h), BG)
d = ImageDraw.Draw(sheet)
d.text((GAP * 2, 24), f"APEX · BUILD vs SIGNED GALLERY · {VW}×{VH}", fill=GOLD, font=F_TITLE)
d.text((GAP * 2, 62), "left: signed mockup (gallery #715) · right: the build in the app (3D full tier, dev server)", fill=DIM, font=F_SMALL)
y = 90
for i, (label, mock, build) in enumerate(PAIRS):
    col = i % COLS
    if col == 0 and i:
        y += H + LABEL + GAP * 2
    x = GAP * 2 + col * (pair_w + GAP * 2)
    d.text((x, y + 8), label, fill=TEXT, font=F_LABEL)
    d.text((x, y + 32), "MOCKUP", fill=DIM, font=F_SMALL)
    d.text((x + W + GAP, y + 32), "BUILD", fill=GOLD, font=F_SMALL)
    sheet.paste(load(os.path.join(GAL, mock), W, H), (x, y + LABEL))
    sheet.paste(load(os.path.join(BUILD, build), W, H), (x + W + GAP, y + LABEL))
y += H + LABEL + GAP * 2
for label, mock, builds in STRIPS:
    d.text((GAP * 2, y + 8), label + " (mockup strip above, build frames below)", fill=TEXT, font=F_LABEL)
    y += LABEL
    avail = sheet_w - GAP * 4
    m = Image.open(os.path.join(GAL, mock)).convert("RGB") if os.path.exists(os.path.join(GAL, mock)) else Image.new("RGB", (avail, 200), (40, 20, 24))
    mh = H // 2
    mw = int(m.width * mh / m.height)
    if mw > avail:
        mw = avail
        mh = int(m.height * mw / m.width)
    sheet.paste(m.resize((mw, mh), Image.LANCZOS), (GAP * 2, y))
    y += mh + GAP // 2
    fw = int(W * 0.5)
    fh = int(H * 0.5)
    for j, b in enumerate(builds):
        sheet.paste(load(os.path.join(BUILD, b), fw, fh), (GAP * 2 + j * (fw + GAP // 2), y))
    y += fh + GAP * 2
sheet = sheet.crop((0, 0, sheet_w, y))
sheet.save(OUT, optimize=True)
print(f"wrote {OUT} ({sheet.width}x{sheet.height})")
