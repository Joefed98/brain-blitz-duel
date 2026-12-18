"""Mockup beside build, one sheet per Pattern game (Joe's rule of 14 Dec 2026: every game must look like its signed-off
mockup). Rows: Normal mid-play, Easy, Expert, the win and the loss; columns: the mockup and the build at 390x844, then
the mockup and the build at 375x667. Frames: <mockup dir>/<type>-<state>-<w>x<h>-mockup.png from
scripts/shots/pattern-mockup-shots.ts, and <build dir>/<type>-<state>-<w>x<h>-after.png from
scripts/shots/puzzle-frame-shots.ts (a frame missing on either side is drawn as an empty phone with a note).

    python3 -I scripts/shots/pattern-mockup-sheet.py <mockup dir> <build dir> <out dir> [type ...]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

MOCK, BUILD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NAMES = {
    "unblock": "Gridlock",
    "blockparty": "Tessellate",
    "pipes": "Pipeline",
    "flow": "Chroma Lines",
    "iceslide": "Skid",
    "push": "Heave",
    "laser": "Lightbender",
    "gravity": "Topsy-Turvy",
}
TYPES = sys.argv[4:] or list(NAMES)
STATES = [("normal", "Normal, mid-play"), ("easy", "Easy"), ("expert", "Expert"), ("win", "The win"), ("loss", "The loss")]
SIZES = [(390, 844), (375, 667)]
SCALE = 0.5  # frames are drawn at device scale 2
PAD, LABEL, TITLE = 14, 26, 56
BG, INK, DIM, GOLD = (7, 7, 10), (238, 242, 255), (143, 155, 191), (242, 199, 92)


def font(size):
    for path in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def frame(path, w, h):
    if os.path.exists(path):
        im = Image.open(path).convert("RGB")
        return im.resize((round(im.width * SCALE), round(im.height * SCALE)), Image.LANCZOS)
    im = Image.new("RGB", (w, h), (24, 24, 30))
    ImageDraw.Draw(im).text((16, h // 2), "not drawn", fill=DIM, font=font(16))
    return im


os.makedirs(OUT, exist_ok=True)
col_w = [w for (w, _) in SIZES for _ in range(2)]
row_h = max(h for _, h in SIZES)
width = PAD + sum(c + PAD for c in col_w)
height = TITLE + len(STATES) * (LABEL + row_h + PAD) + PAD
for t in TYPES:
    sheet = Image.new("RGB", (width, height), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 14), f"{NAMES[t]}: signed-off mockup (PR #720, round 3 look, round 4 size) beside the build", fill=INK, font=font(22))
    y = TITLE
    for state, label in STATES:
        x = PAD
        for (w, h) in SIZES:
            for side in ("mockup", "after"):
                tag = "mockup" if side == "mockup" else "build"
                d.text((x, y + 4), f"{label} · {tag} · {w}x{h}", fill=GOLD if side == "mockup" else INK, font=font(14))
                sheet.paste(frame(os.path.join(MOCK if side == "mockup" else BUILD, f"{t}-{state}-{w}x{h}-{side}.png"), w, h), (x, y + LABEL))
                x += w + PAD
        y += LABEL + row_h + PAD
    out = os.path.join(OUT, f"{t}.webp")
    sheet.save(out, "WEBP", quality=82, method=6)
    print(out, sheet.size, os.path.getsize(out))
