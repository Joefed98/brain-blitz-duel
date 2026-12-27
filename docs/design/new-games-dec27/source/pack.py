"""python3 pack.py <folder of baked PNGs>: the webp pictures under public/action/onebolt and public/action/hitme.
   Then `bun scripts/action-art.ts`. The places in each sheet are written out in onebolt.renderer.ts and hitme.renderer.ts."""
import sys, os
import numpy as np
from PIL import Image
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../public/action")
im = lambda n: Image.open(f"{src}/{n}.png").convert("RGBA")
def save(i, name, q): p = f"{root}/{name}.webp"; os.makedirs(os.path.dirname(p), exist_ok=True); i.save(p, "WEBP", quality=q, method=6, alpha_quality=90); print(name, i.size, os.path.getsize(p))
def sheet(w, h, cells):
    s = Image.new("RGBA", (w, h))
    for n, x, y, cw, ch in cells: s.paste(im(n).resize((cw, ch), Image.LANCZOS), (x, y))
    return s
def deck(i):
    """The deck round the hall, from its render's near black to the hall's own night blue; the hall, the coil and the posts stay as rendered."""
    a = np.asarray(i.convert("RGB")).astype(float); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w] / 2
    keep = ((x > 99) & (x < 491) & (y > 32) & (y < 756)) | (np.hypot(x - 295, y - 766) < 34) | (np.hypot(x - 235, y - 764) < 15) | (np.hypot(x - 355, y - 764) < 15)
    k = (~keep * np.clip(1 - (a[..., 2] - a[..., 0]) / 24, 0, 1))[..., None]; l = a.mean(-1, keepdims=True)
    return Image.fromarray(np.clip(a * (1 - k) + (l * np.array([.5, .8, 1.5]) + np.array([3, 8, 22])) * k, 0, 255).astype("uint8"))
save(deck(im("hall")), "onebolt/hall", 74); save(deck(im("hall-red")), "onebolt/hallred", 62)
save(sheet(1044, 192, [("bot", 0, 0, 168, 168), ("bot-on", 168, 0, 168, 168), ("dome", 336, 0, 192, 192), ("ring", 528, 0, 192, 192), ("steel", 720, 0, 192, 192), ("post", 912, 0, 132, 132)]), "onebolt/kit", 86)
save(sheet(1024, 256, [(f"fire{s}", k * 256, 0, 256, 256) for k, s in enumerate((2, 5, 7, 9))]), "onebolt/fire", 78)
save(im("box-bolt"), "onebolt/box", 82)
save(im("sky").convert("RGB"), "hitme/sky", 70); save(im("sky-red").convert("RGB"), "hitme/skyred", 60); save(im("table"), "hitme/table", 74)
save(sheet(1024, 456, [(f"gun{q}", q * 168, 0, 168, 264) for q in range(5)] + [(f"ship-{k}", q * 276, 264, 276, 192) for q, k in enumerate("gwh")] + [("tray", 840, 0, 184, 296)]), "hitme/kit", 86)
save(im("box-hit"), "hitme/box", 82)
