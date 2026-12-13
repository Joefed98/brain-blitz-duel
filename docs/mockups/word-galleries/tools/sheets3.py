"""Word galleries, round 3 (mockups only): one review sheet a game in screenshots/word-galleries/round-3/: today on the
left, round 3 beside it, at 390 × 844 (Easy, Normal, Expert) and Normal at 375 × 667.
  python3 tools/sheets3.py <game> <todayId>      python3 tools/sheets3.py webp"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__))
shots = os.path.abspath(os.path.join(here, "../../../../screenshots/word-galleries"))
r3 = os.path.join(shots, "round-3")
FNT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 40)
def load(base):
    for ext in (".png", ".webp"):
        if os.path.exists(base + ext): return Image.open(base + ext).convert("RGB")
    raise FileNotFoundError(base)
def sheet(game, today):
    sets = [("easy", "390x844"), ("normal", "390x844"), ("expert", "390x844"), ("normal", "375x667")]
    pad, lab, gap = 28, 64, 12
    pw, ph = 780, 1688
    S = Image.new("RGB", (4 * (2 * pw + gap) + 5 * pad, ph + lab + 2 * pad), (4, 6, 12))
    d = ImageDraw.Draw(S)
    for i, (lvl, size) in enumerate(sets):
        x = pad + i * (2 * pw + gap + pad)
        a = load(os.path.join(shots, "today", f"{today}-{lvl}-{size}"))
        b = load(os.path.join(r3, game, f"{game}-{lvl}-{size}"))
        if a.width != b.width: a = a.resize(b.size)
        t = f"{lvl.capitalize()}, {size.replace('x', ' × ')}"
        d.text((x, pad), "TODAY  " + t, fill=(181, 198, 221), font=FNT)
        d.text((x + pw + gap, pad), "ROUND 3", fill=(226, 192, 122), font=FNT)
        S.paste(a, (x, pad + lab)); S.paste(b, (x + pw + gap, pad + lab))
    S = S.resize((S.width * 2 // 5, S.height * 2 // 5), Image.LANCZOS)
    S.save(os.path.join(r3, f"{game}-today-vs-round-3.webp"), "WEBP", quality=84)
def webpify():
    for d, _, fs in os.walk(r3):
        for f in fs:
            if f.endswith(".png"):
                p = os.path.join(d, f)
                Image.open(p).convert("RGB").save(p[:-4] + ".webp", "WEBP", quality=85); os.remove(p)
if __name__ == "__main__":
    webpify() if sys.argv[1] == "webp" else sheet(sys.argv[1], sys.argv[2])
