"""python3 scripts/ranked-review/sheet.py <out.jpg> <width each> <picture>... : pictures side by side, named, for reading many at once."""
import sys
from PIL import Image, ImageDraw
out, w, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert("RGB") for f in files]
ims = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in ims]
h = max(i.height for i in ims)
sheet = Image.new("RGB", (len(ims) * (w + 6), h + 16), "white")
d = ImageDraw.Draw(sheet)
for n, (i, f) in enumerate(zip(ims, files)):
    sheet.paste(i, (n * (w + 6), 16))
    d.text((n * (w + 6) + 2, 2), "/".join(f.rsplit("/", 2)[-2:]).replace(".jpg", ""), fill="black")
sheet.save(out, quality=86)
