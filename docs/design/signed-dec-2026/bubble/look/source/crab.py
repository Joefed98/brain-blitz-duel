"""Coral Pop's crab, redrawn: a round shell with its eyes up on stalks, two open claws held high and three small legs a side.
   The relief, colour and light are round 5's icons.py (the first Claude trial's).
   <venv>/bin/python crab.py    writes assets/mask-crab.png and assets/icon-crab.webp"""
import sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw
HERE = Path(__file__).resolve().parent
BIG = Path(tempfile.gettempdir()) / "coral-pop-crab-mask.png"
sys.path.insert(0, str(HERE.parents[2] / "round-5/bubble/source/art"))
S = 1760; K = S / 2 / 1.04 * .93  # .93 keeps the claw tips clear of the rim
P = lambda x, y: (S / 2 + x * K, S / 2 - (y - .05) * K)  # a touch low, so the bubble's highlight misses the claws
im = Image.new("L", (S, S), 0); g = ImageDraw.Draw(im)
def dot(x, y, r, v=255): (a, b) = P(x, y); g.ellipse((a - r * K, b - r * K, a + r * K, b + r * K), fill=v)
def limb(p0, p1, p2, r0, r1):
    for i in range(121): t = i / 120; dot(*((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c for a, b, c in zip(p0, p1, p2)), r0 + (r1 - r0) * t)
def oval(x, y, rx, ry, turn=0):
    m = Image.new("L", (S, S), 0); q = ImageDraw.Draw(m); a, b = P(x, y); q.ellipse((a - rx * K, b - ry * K, a + rx * K, b + ry * K), fill=255)
    return m.rotate(turn, center=(a, b), resample=Image.BICUBIC)
def add(m): im.paste(255, (0, 0), m)
add(oval(0, -.18, .39, .32))
for s in (-1, 1):
    # Three small legs, each clear of the next, bent down at the tip.
    limb((s * .32, -.08), (s * .62, .00), (s * .73, -.20), .062, .042)
    limb((s * .32, -.25), (s * .60, -.22), (s * .66, -.44), .062, .042)
    limb((s * .22, -.40), (s * .46, -.44), (s * .46, -.66), .062, .042)
    # The arm, then the claw: a stout pincer with a wide open mouth, pointing up and in.
    limb((s * .28, .00), (s * .62, .02), (s * .60, .20), .078, .078)
    c = oval(s * .545, .36, .245, .27, s * -12); d = ImageDraw.Draw(c); d.polygon([P(s * .53, .30), P(s * .22, .62), P(s * .34, .82), P(s * .585, .82)], fill=0); add(c)
    limb((s * .11, .06), (s * .12, .16), (s * .13, .20), .05, .05)
out = Image.new("RGBA", (S, S), (10, 28, 50, 0)); out.putalpha(im); out.resize((440, 440), Image.LANCZOS).save(HERE / "assets/mask-crab.png")
out.save(str(BIG))
import icons, lib
lib.ASSETS = HERE / "assets"
icons.stage(); icons.icon("crab", str(BIG), [(-.121, .172, .09), (.121, .172, .09)]); lib.render("icon-crab.webp", 400, 400, quality=95)
