"""Packs the baked frames into the images the phone loads, and writes where each one is.
     python docs/design/new-games-dec27/pack.py flail|swallow FRAMES_DIR          (needs pillow)"""
import sys, os, glob, json, hashlib
from PIL import Image
game, src = sys.argv[1:3]; out = f"public/retro/{game}"; os.makedirs(out, exist_ok=True); vers = {}
def save(im, name, q):
    p = f"{out}/{name}.webp"; im.save(p, "WEBP", quality=q, method=6, alpha_quality=80); vers[name] = hashlib.sha256(open(p, "rb").read()).hexdigest()[:8]; print(p, im.size, os.path.getsize(p))
def shelf(rows, width):
    """rows: [name, [images]] with one size a row; frames run on along the shelf and wrap."""
    at, y, places = {}, 0, []
    for name, ims in rows:
        w, h = ims[0].size; per = max(1, width // w)
        at[name] = dict(x=0, y=y, size=w, per=per, frames=len(ims))
        for i, im in enumerate(ims): places.append((im, i % per * w, y + i // per * h))
        y += (len(ims) + per - 1) // per * h
    sheet = Image.new("RGBA", (width, y)); [sheet.paste(im, (a, b)) for im, a, b in places]; return sheet, at
F = lambda n: [Image.open(f).convert("RGBA") for f in sorted(glob.glob(f"{src}/{n}-[0-9]*.png"))]
if game == "flail":
    names = ["ship", "ball", "hot", "drone", "charger", "guard", "twin", "armour", "mine"]; sheet, at = shelf([(n, F(n)) for n in names], 1536); save(sheet, "kit", 72)
    sheet, bat = shelf([(n, F(n)) for n in ("boss", "bossplate")], 600); save(sheet, "boss", 88); at |= {k: v for k, v in bat.items()}
    ring = F("boxring")[0]; ring.paste((0, 0, 0, 0), (int(ring.width * .4606), 0, int(ring.width * .5695), int(ring.height * .2296))); save(ring, "box", 84)  # its chain is drawn by spaceBox.tsx
    sheet, fat = shelf([("fire", F("fire"))], 900); save(sheet, "fire", 80); at |= fat; save(Image.open(f"{src}/sky.png").convert("RGB"), "sky", 84)
    what = "FLAIL"; scale = "\n/** Sprite pixels to a world pixel. */\nexport const FLAIL_SPRITE_SCALE = 3;\n"
else:
    sheet, at = shelf([(f"world{k}", F(f"world{k}")) for k in range(5)], 1152); save(sheet, "worlds", 86)
    for n, q in (("sun", 82), ("disc", 86)): save(Image.open(f"{src}/{n}.png").convert("RGBA"), n, q)
    for n, q in (("corona", 80), ("rim", 82), ("sky", 80)): save(Image.open(f"{src}/{n}.png").convert("RGB"), n, q)
    what = "SWALLOW"; scale = ""
low = game
open(f"src/lib/arcade/{low}Art.data.ts", "w").write(f"""/** Written by docs/design/new-games-dec27/pack.py: {low}'s images in public/retro/{low}/ and where each frame lies. Do not edit. */
export const {what}_ART = {json.dumps(vers)} as const;
{scale}
export interface {low.capitalize()}Cell {{ x: number; y: number; size: number; per: number; frames: number }}
export const {what}_CELLS: Readonly<Record<string, {low.capitalize()}Cell>> = {{
""" + "".join(f"  {k}: {{ x: {v['x']}, y: {v['y']}, size: {v['size']}, per: {v['per']}, frames: {v['frames']} }},\n" for k, v in at.items()) + "};\n")
