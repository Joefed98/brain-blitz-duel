"""python -I pack.py <suits dir (suit2d.py)> <colours dir (suit3d.py)> <repo root> <who>...: the cast's play art, as the app loads it.

public/captain/cast/<who>/<view>.webp (one picture pixel to one of the drawing's own; no alpha: the Captain's own drawing is the
outline) and <who>.bin (his 3D model's colours), with src/lib/arcade/cast/castSuits.data.ts saying where each picture lies.
"""
import hashlib, json, os, sys
from PIL import Image

suits, colours, root, *cast = sys.argv[1:]
name = lambda v: "".join(p if not i else p[:1].upper() + p[1:] for i, p in enumerate(v.split("-")))


def surfaces():
    """The 3D Captain's surfaces in name order, with how many corners each has (suit3d.py writes them so)."""
    blob = open(f"{root}/public/3d/captain/captain.glb", "rb").read()
    doc = json.loads(blob[20 : 20 + int.from_bytes(blob[12:16], "little")])
    named = {n["name"]: sum(doc["accessors"][q["attributes"]["POSITION"]]["count"] for q in doc["meshes"][n["mesh"]]["primitives"]) for n in doc["nodes"] if "mesh" in n}
    return sorted(named.items())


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
    # What he wears in one word each: the armour's and the cloth's middle colour, for a picture of him with no suit of its own.
    mids, at = {}, 0
    for name_, n in surfaces():
        c = [sorted(b[(at + i) * 3 + k] for i in range(n))[n // 2] for k in range(3)] if n else [0, 0, 0]
        mids[name_], at = c, at + n
    globals().setdefault("paints", []).append(f"  {who}: {{ armour: {json.dumps(mids['armour'])}, cloth: {json.dumps(mids['collar'])} }},")
    print(who, len(views), "pictures", total, "bytes; model", len(b))
open(f"{root}/src/lib/arcade/cast/castSuits.data.ts", "w").write(
    "/** Built by scripts/three-art/cast/pack.py: each of the cast's suits in every pose of the Captain's drawings: [stamp, x0, y0, x1, y1] in the drawing's own pixels. */\n"
    "export const CAST_SUITS = {\n" + "\n".join(rows) + "\n} as const;\n"
    "/** The colours a suit lays on the Captain's 3D model: three bytes a corner, its surfaces in name order (suit3d.py). */\n"
    "export const CAST_MODEL_URL = {\n" + "\n".join(models) + "\n} as const;\n"
    "/** Each suit in two plain colours, its armour's and its cloth's, for a picture of him that has no suit of its own. */\n"
    "export const CAST_PAINT = {\n" + "\n".join(paints) + "\n} as const;\n"
)
