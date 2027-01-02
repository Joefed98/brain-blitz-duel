"""Lays the walked pictures (tools/shots.ts) out as the four sheets in ../sheets: python3 tools/sheets.py <dir with small/ and tall/>"""
import glob, os, sys
from PIL import Image
S = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), "..", "sheets")
G = ["breaker", "hover", "curling", "shikaku", "swapword", "commonground"]
for size, w in (("small", 375), ("tall", 390)):
    for t, n in (("board", "a"), ("ladder", "b")):
        rows = []
        for g in G:
            fs = []
            for k in range(1, 6):
                f = sorted(glob.glob(f"{S}/{size}/{t}-{g}-{k}-*.png"))
                if f:
                    fs.append(f[1] if k == 1 and len(f) > 1 else f[0])
            rows.append([Image.open(f).convert("RGB") for f in fs])
        h = rows[0][0].height
        im = Image.new("RGB", (5 * (w + 16) + 16, 6 * (h + 16) + 16), (70, 74, 84))
        for r, row in enumerate(rows):
            for c, i in enumerate(row):
                im.paste(i, (16 + c * (w + 16), 16 + r * (h + 16)))
        im.save(f"{out}/{n}-{w}x{h}.webp", quality=82)
