"""The runner's drawings as one picture: python -I scripts/looks-art/sprint-captain/pack.py <drawn dir> <repo>
Writes public/speed-art/sprint-captain.webp and src/puzzles/sprintCaptain.data.ts (each pose's place in it and its ground point)."""
import json, os, sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

drawn, repo = sys.argv[1:3]
POSES = ["run"] + [f"cycle{i}" for i in range(8)] + ["dip", "hurdle", "ready"]
TALL = 340  # px of the atlas for the run's helmet to sole: twice the largest phone's
SS = 3


def outlines(name):
    # The phone's drawing (heavier ink) keeps his edge at this size.
    return [l for l in json.load(open(f"{drawn}/small-{name}.json")) if "c" in l]


def picture(layers, k):
    pts = np.concatenate([np.asarray(o, float) for l in layers for o in l["p"]])
    pad = 26
    x0, y0 = pts.min(0) - pad
    x1, y1 = pts.max(0) + pad
    W, H = int((x1 - x0) * k * SS), int((y1 - y0) * k * SS)
    out = Image.new("RGBA", (W, H))
    for l in layers:
        mask = Image.new("1", (W, H))
        for o in l["p"]:
            one = Image.new("1", (W, H))
            ImageDraw.Draw(one).polygon([((x - x0) * k * SS, (y - y0) * k * SS) for x, y in o], fill=1)
            mask = ImageChops.logical_xor(mask, one)
        mask = mask.convert("L")
        if "glow" in l:
            soft = mask.filter(ImageFilter.GaussianBlur(float(l["blur"] * k * SS * 0.5)))
            halo = Image.new("RGBA", (W, H), l["glow"]); halo.putalpha(soft)
            out = Image.alpha_composite(out, halo)
        flat = Image.new("RGBA", (W, H), l["c"]); flat.putalpha(mask)
        out = Image.alpha_composite(out, flat)
    small = out.resize((W // SS, H // SS), Image.LANCZOS)
    return small, (-x0 * k, -y0 * k)


run = np.concatenate([np.asarray(o, float) for l in outlines("run") for o in l["p"]])
k = float(TALL / (run[:, 1].max() - run[:, 1].min()))
cells = {n: picture(outlines(n), k) for n in POSES if os.path.exists(f"{drawn}/small-{n}.json")}
cols = 4
cw, ch = max(c.size[0] for c, _ in cells.values()), max(c.size[1] for c, _ in cells.values())
rows = -(-len(cells) // cols)
atlas = Image.new("RGBA", (cw * cols, ch * rows))
data = {}
# Caught in the air by the pose itself; the game lifts him where the race has him off the ground, so these stand on their lowest sole.
STANDS = {"run", "dip", "hurdle"}
for i, (n, (img, at)) in enumerate(cells.items()):
    x, y = i % cols * cw, i // cols * ch
    atlas.paste(img, (x, y))
    data[n] = [x, y, img.size[0], img.size[1], round(float(at[0]), 1), round(float(img.size[1] - 26 * k if n in STANDS else at[1]), 1)]
os.makedirs(f"{repo}/public/speed-art", exist_ok=True)
atlas.save(f"{repo}/public/speed-art/sprint-captain.webp", quality=82, alpha_quality=88, method=6)
lines = ",\n".join(f"  {n}: {json.dumps(v)}" for n, v in data.items())
open(f"{repo}/src/puzzles/sprintCaptain.data.ts", "w").write(
    "/** Written by scripts/looks-art/sprint-captain/pack.py: x, y, w, h in the atlas, then the ground under his hips. Don't edit. */\n"
    f"export const SPRINT_CAPTAIN_TALL = {TALL};\nexport const SPRINT_CAPTAIN = {{\n{lines},\n}} satisfies Record<string, readonly [number, number, number, number, number, number]>;\n")
print(atlas.size, os.path.getsize(f"{repo}/public/speed-art/sprint-captain.webp"), data)
