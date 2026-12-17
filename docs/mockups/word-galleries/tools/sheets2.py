"""Word galleries, round 2 (mockups only): review sheets in screenshots/word-galleries/round-2/.
  python3 tools/sheets2.py <game> <todayId>   today | round 2 (Easy, Normal, Expert) and the finish strips, both sizes
  python3 tools/sheets2.py webp               every round-2 PNG to WEBP
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.abspath(os.path.join(here, "../../../.."))
shots = os.path.join(root, "screenshots/word-galleries")
r2 = os.path.join(shots, "round-2")
try:
    FNT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 40)
except Exception:
    FNT = None
def load(base):
    for ext in (".png", ".webp"):
        if os.path.exists(base + ext): return Image.open(base + ext).convert("RGB")
    raise FileNotFoundError(base)
def grid(cells, cols, out, scale=0.5):
    """cells: [(label, image, gold?)] laid out cols across."""
    w, hgt = cells[0][1].size
    pad, lab = 24, 70
    rows = (len(cells) + cols - 1) // cols
    S = Image.new("RGB", (cols * w + (cols + 1) * pad, rows * (hgt + lab + pad) + pad), (4, 6, 12))
    d = ImageDraw.Draw(S)
    for i, (label, im, gold) in enumerate(cells):
        x = pad + (i % cols) * (w + pad); y = pad + (i // cols) * (hgt + lab + pad)
        d.text((x, y), label, fill=(226, 192, 122) if gold else (181, 198, 221), font=FNT)
        S.paste(im, (x, y + lab))
    S = S.resize((int(S.width * scale), int(S.height * scale)), Image.LANCZOS)
    S.save(out, "WEBP", quality=82)
def sheets(game, today):
    for size in ["375x667", "390x844"]:
        cells = []
        for lvl in ["easy", "normal", "expert"]:
            cells.append((f"Today, {lvl.capitalize()}", load(os.path.join(shots, "today", f"{today}-{lvl}-{size}")), False))
        for lvl in ["easy", "normal", "expert"]:
            cells.append((f"Round 2, {lvl.capitalize()}", load(os.path.join(r2, game, f"{game}-{lvl}-{size}")), True))
        grid(cells, 3, os.path.join(r2, f"{game}-today-vs-round-2-{size}.webp"))
        cells = []
        for mode in ["win", "loss"]:
            for k in range(1, 5):
                cells.append((f"{mode.capitalize()} {k} of 4", load(os.path.join(r2, game, f"{game}-{mode}-{k}-{size}")), mode == "win"))
        grid(cells, 4, os.path.join(r2, f"{game}-finish-{size}.webp"), 0.4)
def webpify():
    for d, _, fs in os.walk(r2):
        for f in fs:
            if f.endswith(".png"):
                p = os.path.join(d, f)
                Image.open(p).convert("RGB").save(p[:-4] + ".webp", "WEBP", quality=85)
                os.remove(p)
if __name__ == "__main__":
    if sys.argv[1] == "webp": webpify()
    else: sheets(sys.argv[1], sys.argv[2])
