"""look.ts's moments side by side, with a ruler in px of the play region."""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

if sys.argv[1] == "--join":
    # Every clip's sheet on one, two across.
    ims = [Image.open(f).convert("RGB") for f in sys.argv[3:]]
    W, H = max(i.width for i in ims), max(i.height for i in ims)
    both = Image.new("RGB", (W * min(2, len(ims)), -(-len(ims) // 2) * H), (24, 28, 40))
    for i, im in enumerate(ims):
        both.paste(im, ((i % 2) * W, (i // 2) * H))
    both.save(sys.argv[2], quality=86)
    sys.exit(0)

meta = json.load(open(sys.argv[1]))
os.remove(sys.argv[1])
w, h = meta["w"], meta["h"]
shots = meta["shots"]
K = 0.62
fw, fh = round(w * K), round(h * K)
cols = min(8, len(shots)) if len(shots) != 12 else 6
rows = -(-len(shots) // cols)
font = ImageFont.load_default(size=14)
small = ImageFont.load_default(size=10)
img = Image.new("RGB", (cols * (fw + 8) + 8, 30 + rows * (fh + 26)), (24, 28, 40))
d = ImageDraw.Draw(img, "RGBA")
d.text((8, 7), f"{meta['name']}   region {round(w)}x{round(h)}", fill=(238, 242, 255), font=font)
for i, s in enumerate(shots):
    x, y = 8 + (i % cols) * (fw + 8), 30 + (i // cols) * (fh + 26)
    d.text((x, y), s["label"], fill=(181, 198, 221), font=font)
    pic = Image.open(s["file"]).convert("RGB")
    k = min(pic.width / w, pic.height / h)
    left, top = (pic.width - w * k) / 2, (pic.height - h * k) / 2
    img.paste(pic.crop((round(left), round(top), round(left + w * k), round(top + h * k))).resize((fw, fh), Image.LANCZOS), (x, y + 18))
    for g in range(100, int(max(w, h)), 100):
        if g < h:
            d.line((x, y + 18 + g * K, x + fw, y + 18 + g * K), fill=(255, 255, 255, 70))
            d.text((x + 2, y + 18 + g * K - 11), str(g), fill=(255, 255, 255, 210), font=small, stroke_width=1, stroke_fill=(0, 0, 0, 160))
        if g < w:
            d.line((x + g * K, y + 18, x + g * K, y + 18 + fh), fill=(255, 255, 255, 70))
            d.text((x + g * K + 2, y + 20), str(g), fill=(255, 255, 255, 210), font=small, stroke_width=1, stroke_fill=(0, 0, 0, 160))
    os.remove(s["file"])
img.save(meta["path"], quality=86)
