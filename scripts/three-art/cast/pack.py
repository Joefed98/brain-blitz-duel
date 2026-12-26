"""python -I pack.py <suits dir (suit2d.py)> <colours dir (suit3d.py)> <repo root> <who>...: the cast's play art, as the app loads it.

public/captain/cast/<who>/<view>.webp (one picture pixel to one of the drawing's own; no alpha: the Captain's own drawing is the
outline) and <who>.bin (his 3D model's colours), with src/lib/arcade/cast/castSuits.data.ts saying where each picture lies.
"""
import hashlib, json, os, sys
from PIL import Image

suits, colours, root, *cast = sys.argv[1:]
name = lambda v: "".join(p if not i else p[:1].upper() + p[1:] for i, p in enumerate(v.split("-")))
rows = []
total = 0
for who in cast:
    out = f"{root}/public/captain/cast/{who}"
    os.makedirs(out, exist_ok=True)
    views = sorted(f[:-5] for f in os.listdir(f"{suits}/{who}") if f.endswith(".json"))
    lines = []
    for v in views:
        box = json.load(open(f"{suits}/{who}/{v}.json"))["box"]
        im = Image.open(f"{suits}/{who}/{v}.png").convert("RGB").resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS)
        path = f"{out}/{name(v)}.webp"
        im.save(path, quality=74, method=6)
        b = open(path, "rb").read()
        total += len(b)
        lines.append(f'    {name(v)}: ["{hashlib.sha1(b).hexdigest()[:8]}", {", ".join(map(str, box))}],')
    b = open(f"{colours}/{who}.bin", "rb").read()
    open(f"{out}/model.bin", "wb").write(b)
    rows.append(f"  {who}: {{\n" + "\n".join(lines) + "\n  },")
    models = globals().setdefault("models", [])
    models.append(f'  {who}: "/captain/cast/{who}/model.bin?v={hashlib.sha1(b).hexdigest()[:8]}",')
    print(who, len(views), "pictures", total, "bytes; model", len(b))
open(f"{root}/src/lib/arcade/cast/castSuits.data.ts", "w").write(
    "/** Built by scripts/three-art/cast/pack.py: each of the cast's suits in every pose of the Captain's drawings: [stamp, x0, y0, x1, y1] in the drawing's own pixels. */\n"
    "export const CAST_SUITS = {\n" + "\n".join(rows) + "\n} as const;\n"
    "/** The colours a suit lays on the Captain's 3D model: three bytes a corner, its surfaces in name order (suit3d.py). */\n"
    "export const CAST_MODEL_URL = {\n" + "\n".join(models) + "\n} as const;\n"
)
