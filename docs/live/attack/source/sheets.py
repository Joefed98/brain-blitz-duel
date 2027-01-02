"""The still sheets from clips.cjs's pictures: python3 docs/live/attack/source/sheets.py <scratch folder>"""
import json, sys, os
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
for o in ("throw", "trade", "bell"):
    pics = [Image.open(f).convert("RGB") for f in json.load(open(f"{sys.argv[1]}/{o}/list.json"))]
    w, h = 500, round(500 * pics[0].height / pics[0].width)
    cols = 3
    rows = -(-len(pics) // cols)
    sheet = Image.new("RGB", (cols * w + (cols + 1) * 16, rows * h + (rows + 1) * 16), "#1C2A52")
    for i, p in enumerate(pics):
        sheet.paste(p.resize((w, h), Image.LANCZOS), (16 + (i % cols) * (w + 16), 16 + (i // cols) * (h + 16)))
    sheet.save(f"{here}/../sheet-{o}.webp", quality=84)
    print(o, sheet.size, os.path.getsize(f"{here}/../sheet-{o}.webp") // 1024, "KB")
