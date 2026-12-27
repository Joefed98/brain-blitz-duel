"""Packs the baked PNGs into the app's pictures: python pack.py <folder of PNGs> (Pillow). Then `bun scripts/action-art.ts`."""
import sys, os
from PIL import Image
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../public/action")
Q = {"hall": 80, "city": 78, "box": 84}
# The walls are drawn a hand's width across: half the baked size is still over two pixels to one.
HALF = {"wall0": .6, "wall1": .6, "wall2": .6, "wall3": .6}
total = 0
for f in sorted(os.listdir(src)):
    if not f.endswith(".png") or f.startswith("q-"): continue
    game, _, name = f[:-4].partition("-")
    if game not in ("fragile", "bringdown"): continue
    im = Image.open(os.path.join(src, f)); im = im.convert("RGB") if name in ("hall", "city") else im.convert("RGBA")
    if name in HALF: im = im.resize((round(im.width * HALF[name]), round(im.height * HALF[name])), Image.LANCZOS)
    os.makedirs(os.path.join(root, game), exist_ok=True); out = os.path.join(root, game, name + ".webp"); im.save(out, "WEBP", quality=Q.get(name, 86), method=6); total += os.path.getsize(out); print(game, name, im.size, os.path.getsize(out))
print("total", total)
