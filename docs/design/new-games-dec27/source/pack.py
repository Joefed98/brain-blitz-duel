"""python3 pack.py <folder of baked PNGs>: the webp pictures under public/action/onebolt and public/action/hitme.
   Then `bun scripts/action-art.ts`. The places in each sheet are written out in onebolt.renderer.ts and hitme.renderer.ts."""
import sys, os
from PIL import Image
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../public/action")
im = lambda n: Image.open(f"{src}/{n}.png").convert("RGBA")
def save(i, name, q): p = f"{root}/{name}.webp"; os.makedirs(os.path.dirname(p), exist_ok=True); i.save(p, "WEBP", quality=q, method=6, alpha_quality=90); print(name, i.size, os.path.getsize(p))
def sheet(w, h, cells):
    s = Image.new("RGBA", (w, h))
    for n, x, y, cw, ch in cells: s.paste(im(n).resize((cw, ch), Image.LANCZOS), (x, y))
    return s
save(im("hall").convert("RGB"), "onebolt/hall", 76); save(im("hall-red").convert("RGB"), "onebolt/hallred", 62)
save(sheet(1044, 192, [("bot", 0, 0, 168, 168), ("bot-on", 168, 0, 168, 168), ("dome", 336, 0, 192, 192), ("ring", 528, 0, 192, 192), ("steel", 720, 0, 192, 192), ("post", 912, 0, 132, 132)]), "onebolt/kit", 86)
save(sheet(1024, 256, [(f"fire{s}", k * 256, 0, 256, 256) for k, s in enumerate((2, 5, 7, 9))]), "onebolt/fire", 78)
save(im("box-bolt"), "onebolt/box", 82)
save(im("felt").convert("RGB"), "hitme/felt", 76); save(im("felt-red").convert("RGB"), "hitme/feltred", 62); save(im("table"), "hitme/table", 74)
save(sheet(1024, 456, [(f"gun{q}", q * 168, 0, 168, 264) for q in range(5)] + [(f"ship-{k}", q * 276, 264, 276, 192) for q, k in enumerate("gwh")] + [("tray", 840, 0, 184, 296)]), "hitme/kit", 86)
save(im("box-hit"), "hitme/box", 82)
