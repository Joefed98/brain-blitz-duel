"""python -I compose.py <painted dir> <game folder> <out dir>: puts each painted screen under the app's own header, taken from the approved screen of the same moment."""
import os, sys
from PIL import Image
src, game, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(src)):
    n, w = f[:-4].rsplit("-", 1)
    old = Image.open(os.path.join(game, f"{n}-{w}x{ {'390': 844, '375': 667}[w] }.jpg")).convert("RGB")
    im = Image.open(os.path.join(src, f)).convert("RGB")
    assert im.width == old.width and im.height + 104 == old.height, (f, im.size, old.size)
    old.paste(im, (0, 104))
    old.save(os.path.join(out, f"{n}-{w}x{ {'390': 844, '375': 667}[w] }.jpg"), quality=93, subsampling=0)
