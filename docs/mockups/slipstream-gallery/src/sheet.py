# The gallery's contact sheet: one row per moment, TODAY (the first-half screen as it is) on the left in its own
# column, then the previous round's still (a row's "prev", e.g. round3/) and this round's still and frame strip, both phone sizes. Reads the shots from the gallery's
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
        prev = [load(m, size) for m in row.get("prev", [])]
        rows.append((f'{row["label"]} · {size.replace("x", "×")}', today, prev, mocks))

todayW = max(r[1].width for r in rows)
prevW = max((sum(m.width for m in r[2]) + GAP * (len(r[2]) - 1) for r in rows if r[2]), default=0)
midX = PAD + todayW + GAP * 3
newX = midX + (prevW + GAP * 3 if prevW else 0)
width = newX + max(sum(m.width for m in r[3]) + GAP * (len(r[3]) - 1) for r in rows) + PAD
height = PAD + 70 + len(rows) * (H + LAB + GAP * 2) + PAD
sheet = Image.new("RGB", (width, height), BG)
d = ImageDraw.Draw(sheet)
d.text((PAD, PAD), spec["title"], fill=GOLD, font=F_T)
y = PAD + 70
for label, today, prev, mocks in rows:
    d.text((PAD, y), "TODAY", fill=DIM, font=F_L)
    if prevW:
        d.text((midX, y), spec.get("prevLabel", "BEFORE"), fill=DIM, font=F_L)
        d.text((newX, y), spec.get("newLabel", "NOW") + " · " + label, fill=GOLD, font=F_R)
    else:
        d.text((newX, y), label, fill=GOLD, font=F_R)
    y += LAB + 4
    sheet.paste(today, (PAD, y))
    for lx in ([midX, newX] if prevW else [newX]):
        d.line([(lx - GAP * 1.5, y), (lx - GAP * 1.5, y + H)], fill=(40, 48, 80), width=2)
    x = midX
    for m in prev:
        sheet.paste(m, (x, y))
        x += m.width + GAP
    x = newX
    for m in mocks:
        sheet.paste(m, (x, y))
        x += m.width + GAP
    y += H + GAP * 2
out = os.path.join(ROOT, spec["out"])
sheet.save(out, optimize=True)
print(out, sheet.size, os.path.getsize(out) // 1024, "KB")
