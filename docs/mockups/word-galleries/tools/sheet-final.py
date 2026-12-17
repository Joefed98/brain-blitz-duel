"""Word galleries, final (mockups only): Roundabout's sheet, today beside the final at Easy, Normal and Expert, one row
per size, into screenshots/word-galleries/final/roundabout-today-vs-final.webp. python3 tools/sheet-final.py"""
import os
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__))
shots = os.path.abspath(os.path.join(here, "../../../../screenshots/word-galleries"))
fin = os.path.join(shots, "final")
FNT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 40)
def load(base):
    for ext in (".png", ".webp"):
        if os.path.exists(base + ext): return Image.open(base + ext).convert("RGB")
    raise FileNotFoundError(base)
pad, lab, gap, pw = 28, 64, 12, 780
sizes = [("390x844", 1688), ("375x667", 1334)]
W = 3 * (2 * pw + gap) + 4 * pad
H = sum(ph + lab + pad for _, ph in sizes) + pad
S = Image.new("RGB", (W, H), (4, 6, 12)); d = ImageDraw.Draw(S)
y = pad
for size, ph in sizes:
    for i, lvl in enumerate(["easy", "normal", "expert"]):
        x = pad + i * (2 * pw + gap + pad)
        b = load(os.path.join(fin, "roundabout", f"roundabout-{lvl}-{size}"))
        a = load(os.path.join(shots, "today", f"letterwheel-{lvl}-{size}"))
        if a.size != b.size: a = a.resize(b.size)
        d.text((x, y), f"TODAY  {lvl.capitalize()}, {size.replace('x', ' × ')}", fill=(181, 198, 221), font=FNT)
        d.text((x + b.width + gap, y), "FINAL", fill=(226, 192, 122), font=FNT)
        S.paste(a, (x, y + lab)); S.paste(b, (x + b.width + gap, y + lab))
    y += ph + lab + pad
S = S.resize((S.width * 2 // 5, S.height * 2 // 5), Image.LANCZOS)
S.save(os.path.join(fin, "roundabout-today-vs-final.webp"), "WEBP", quality=84)
for f in os.listdir(os.path.join(fin, "roundabout")):
    if f.endswith(".png"):
        p = os.path.join(fin, "roundabout", f); Image.open(p).convert("RGB").save(p[:-4] + ".webp", "WEBP", quality=85); os.remove(p)
