"""Joins the Retro redesign's Rally and Tempo frames into one sheet: a row per scene, the signed mockup (Joe's gallery
#711) on the left, the build's frames beside it (3D, then the 2D fallback), each drawn the same height.

    python3 -I scripts/shots/rally-tempo-redesign-sheet.py <out.png> <title> ROW=<label> <caption>=<png> ... ROW=<label> ...

A tool, not a check.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

out, title = sys.argv[1:3]
H = 560


def font(px):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(f):
            return ImageFont.truetype(f, px)
    return ImageFont.load_default()


rows = []
for arg in sys.argv[3:]:
    if arg.startswith("ROW="):
        rows.append((arg[4:], []))
    else:
        cap, path = arg.split("=", 1)
        rows[-1][1].append((cap, Image.open(path).convert("RGB") if os.path.exists(path) else None))

w_of = lambda im: int(im.width * H / im.height) if im else int(390 * H / 844)
cols = max(len(r[1]) for r in rows)
col_w = [max((w_of(r[1][i][1]) for r in rows if i < len(r[1])), default=0) for i in range(cols)]
pad, label_h, title_h, row_h = 24, 34, 70, 40
width = pad + sum(c + pad for c in col_w)
height = title_h + len(rows) * (row_h + H + label_h + pad) + pad
sheet = Image.new("RGB", (width, height), (14, 14, 18))
d = ImageDraw.Draw(sheet)
d.text((pad, 18), title, fill=(245, 245, 247), font=font(28))
y = title_h
for label, cells in rows:
    d.text((pad, y + 6), label, fill=(255, 212, 90), font=font(22))
    y += row_h
    x = pad
    for i, (cap, im) in enumerate(cells):
        if im:
            sheet.paste(im.resize((w_of(im), H), Image.LANCZOS), (x, y))
        else:
            d.rectangle([x, y, x + col_w[i] - 1, y + H - 1], outline=(80, 80, 90))
            d.text((x + 12, y + H // 2), "(none)", fill=(160, 160, 170), font=font(18))
        d.text((x, y + H + 6), cap, fill=(200, 200, 210), font=font(18))
        x += col_w[i] + pad
    y += H + label_h + pad
sheet.save(out)
print(out)
