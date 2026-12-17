"""The Speed redesign's review sheets: each game's signed-off mockup (Joe's gallery #718) beside the build.

  python3 scripts/shots/speed-mockup-sheet.py <mockup frames dir> <build frames dir> <out dir> [games...]

Mockup frames are <game>-<w>x<h>.png (the gallery's phone page drawn at that size); build frames are
<type>-<scene>-<w>x<h>-after.png from scripts/shots/speed-redesign-shots.ts. Row one is the mockup beside the build at
the same moment in play, at 390x844 and 375x667; then Easy, Expert, the win and the loss (and Pull!'s reload and its
150+ finale), each at both sizes. A tool, not a check.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

mock_dir, build_dir, out_dir = sys.argv[1:4]
want = sys.argv[4:]
GAMES = [
    ("reaction", "flash", "trap-amber", ["easy", "expert", "win", "loss"]),
    ("numhunt", "ascend", "easy", ["easy", "expert", "win", "loss"]),
    ("chain", "chain", "easy", ["easy", "expert", "reverse", "win", "loss"]),
    ("tendrop", "tenfall", "easy", ["easy", "expert", "overshoot", "win", "loss"]),
    ("whack", "bonk", "flip", ["easy", "expert", "hedgehog", "win", "loss"]),
    ("clayshoot", "pull", "reload", ["easy", "expert", "reload", "win", "finale", "loss"]),
]
SIZES = [(390, 844), (375, 667)]
K = 0.5
GAP = 12


def font(px):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",):
        if os.path.exists(f):
            return ImageFont.truetype(f, px)
    return ImageFont.load_default()


F = font(15)
T = font(22)


def cell(path, w, h):
    tw, th = int(w * K), int(h * K)
    if not os.path.exists(path):
        im = Image.new("RGB", (tw, th), (40, 40, 44))
        ImageDraw.Draw(im).text((8, 8), "missing", font=F, fill=(200, 80, 80))
        return im
    return Image.open(path).convert("RGB").resize((tw, th), Image.LANCZOS)


os.makedirs(out_dir, exist_ok=True)
for ptype, mock, moment, scenes in GAMES:
    if want and ptype not in want:
        continue
    rows = [("mockup · build, the same moment (" + moment + ")", [(os.path.join(mock_dir, f"{mock}-{w}x{h}.png"), w, h, f"MOCKUP {w}x{h}") if i % 2 == 0 else (os.path.join(build_dir, f"{ptype}-{moment}-{w}x{h}-after.png"), w, h, f"BUILD {w}x{h}") for (w, h) in SIZES for i in (0, 1)])]
    for sc in scenes:
        rows.append((sc, [(os.path.join(build_dir, f"{ptype}-{sc}-{w}x{h}-after.png"), w, h, f"{sc} · {w}x{h}") for (w, h) in SIZES]))
    width = GAP + 4 * (int(390 * K) + GAP)
    height = 40
    for _, cells in rows:
        height += 26 + int(844 * K) + GAP
    sheet = Image.new("RGB", (width, height), (14, 14, 18))
    d = ImageDraw.Draw(sheet)
    d.text((GAP, 8), f"{mock}: the signed-off mockup (#718) beside the build", font=T, fill=(240, 240, 240))
    y = 40
    for _, cells in rows:
        x = GAP
        for path, w, h, label in cells:
            d.text((x, y + 4), label, font=F, fill=(242, 199, 92) if label.startswith("MOCKUP") else (220, 220, 225))
            sheet.paste(cell(path, w, h), (x, y + 26))
            x += int(390 * K) + GAP
        y += 26 + int(844 * K) + GAP
    out = os.path.join(out_dir, f"mockup-{ptype}.jpg")
    sheet.save(out, quality=80)
    print(out)
