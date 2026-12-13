"""Word galleries (mockups only): today's captures to the pages' webp copies, and one review sheet a game and size
(Easy, Normal, Expert; today above, new below) in screenshots/word-galleries/. python3 tools/sheets.py <game> <todayId>"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.abspath(os.path.join(here, "../../../.."))
shots = os.path.join(root, "screenshots/word-galleries")
font = ImageFont.truetype(os.path.join(here, "../assets/fonts/archivo-var-latin.woff2"), 30) if False else None
def pick(base):
    return base + ".png" if os.path.exists(base + ".png") else base + ".webp"
def webpify():
    """Every PNG under screenshots/word-galleries/ to WEBP (quality 85), the PNG removed."""
    for d, _, fs in os.walk(shots):
        for f in fs:
            if f.endswith(".png"):
                p = os.path.join(d, f)
                Image.open(p).convert("RGB").save(p[:-4] + ".webp", "WEBP", quality=85)
                os.remove(p)
def todaywebp():
    out = os.path.join(here, "../assets/today"); os.makedirs(out, exist_ok=True)
    for f in sorted(os.listdir(os.path.join(shots, "today"))):
        if f.endswith(".png"):
            im = Image.open(os.path.join(shots, "today", f)).convert("RGB")
            im = im.resize((im.width // 2 * 1, im.height // 2 * 1)) if im.width > 700 else im
            im.save(os.path.join(out, f[:-4] + ".webp"), "WEBP", quality=80)
def sheet(game, today):
    for size in ["375x667", "390x844"]:
        cols = []
        for lvl in ["easy", "normal", "expert"]:
            a = Image.open(pick(os.path.join(shots, "today", f"{today}-{lvl}-{size}"))).convert("RGB")
            b = Image.open(pick(os.path.join(shots, game, f"{game}-{lvl}-{size}"))).convert("RGB")
            cols.append((lvl, a, b))
        w, hgt = cols[0][1].size
        pad, lab = 24, 70
        S = Image.new("RGB", (3 * w + 4 * pad, 2 * hgt + 3 * pad + 2 * lab), (4, 6, 12))
        d = ImageDraw.Draw(S)
        try:
            fnt = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 40)
        except Exception:
            fnt = None
        for i, (lvl, a, b) in enumerate(cols):
            x = pad + i * (w + pad)
            d.text((x, pad), f"Today, {lvl.capitalize()}", fill=(181, 198, 221), font=fnt)
            S.paste(a, (x, pad + lab))
            d.text((x, 2 * pad + lab + hgt), f"New, {lvl.capitalize()}", fill=(226, 192, 122), font=fnt)
            S.paste(b, (x, 2 * pad + 2 * lab + hgt))
        S = S.resize((S.width // 2, S.height // 2), Image.LANCZOS)
        S.save(os.path.join(shots, f"{game}-today-vs-new-{size}.webp"), "WEBP", quality=82)
if __name__ == "__main__":
    if sys.argv[1] == "today": todaywebp()
    elif sys.argv[1] == "webp": webpify()
    else: sheet(sys.argv[1], sys.argv[2])
