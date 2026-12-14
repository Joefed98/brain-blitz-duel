# The gallery's contact sheet: one row per moment, TODAY (the first-half screen as it is) on the left in its own
# column, the mockup's still and frame strip beside it, both phone sizes. Reads the shots from the gallery's
# screenshots folder and a row list from sheet.json beside this script.
#
#   python3 docs/mockups/slipstream-gallery/src/sheet.py
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

SRC = os.path.dirname(os.path.abspath(__file__))
spec = json.load(open(os.path.join(SRC, "sheet.json")))
ROOT = os.path.normpath(os.path.join(SRC, "../../../..", spec["shots"]))
H = spec.get("height", 400)
GAP, PAD, LAB = 14, 36, 30
BG, GOLD, DIM, WHITE = (7, 7, 9), (242, 199, 92), (143, 155, 191), (238, 242, 255)
font = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
F_T, F_R, F_L = font(40), font(26), font(18)

def load(name, size):
    p = os.path.join(ROOT, name.replace("{size}", size))
    if not os.path.exists(p):
        sys.exit(f"missing {p}")
    im = Image.open(p).convert("RGB")
    return im.resize((round(im.width * H / im.height), H), Image.LANCZOS)

rows = []
for size in spec["sizes"]:
    for row in spec["rows"]:
        today = load(row["today"], size)
        mocks = [load(m, size) for m in row["mock"]]
        rows.append((f'{row["label"]} · {size.replace("x", "×")}', today, mocks))

todayW = max(r[1].width for r in rows)
width = PAD * 2 + todayW + GAP * 3 + max(sum(m.width for m in r[2]) + GAP * (len(r[2]) - 1) for r in rows)
height = PAD + 70 + len(rows) * (H + LAB + GAP * 2) + PAD
sheet = Image.new("RGB", (width, height), BG)
d = ImageDraw.Draw(sheet)
d.text((PAD, PAD), spec["title"], fill=GOLD, font=F_T)
y = PAD + 70
for label, today, mocks in rows:
    d.text((PAD, y), "TODAY", fill=DIM, font=F_L)
    d.text((PAD + todayW + GAP * 3, y), label, fill=GOLD, font=F_R)
    y += LAB + 4
    sheet.paste(today, (PAD, y))
    x = PAD + todayW + GAP * 3
    d.line([(x - GAP * 1.5, y), (x - GAP * 1.5, y + H)], fill=(40, 48, 80), width=2)
    for m in mocks:
        sheet.paste(m, (x, y))
        x += m.width + GAP
    y += H + GAP * 2
out = os.path.join(ROOT, spec["out"])
sheet.save(out, optimize=True)
print(out, sheet.size, os.path.getsize(out) // 1024, "KB")
