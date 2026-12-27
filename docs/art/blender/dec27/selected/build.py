"""Run with Blender 4.3. Keep the approved camera and use the wider enamel fields for badges."""

from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "second"))
import render as r
from render import b, s, mat
from PIL import Image

s.render.resolution_x = s.render.resolution_y = 384
s.cycles.samples = 32
jobs = {
    "coins": (r.mint, False),
    "joules": (r.charge, False),
    "star": (r.earned, False),
    **{key[1:]: (r.pass_piece, key) for key in ["Aticket", "Bfreeze", "Btitle"]},
    **{spec[0]: (r.badge_model, spec) for spec in r.badges},
}

for key, (fn, arg) in jobs.items():
    for obj in list(s.objects):
        if obj.type in ["MESH", "EMPTY"]:
            b.data.objects.remove(obj, do_unlink=True)
    r.small = fn == r.badge_model
    fn(arg)
    finishes = {}
    if key == "coins":
        finishes = {
            r.gold: mat("Bullion", (1, 0.68, 0.045), 0.86, 0.2, 0.24),
            r.brass: mat("Cut edge", (0.76, 0.33, 0.009), 0.82, 0.26, 0.15),
            r.honey: mat("Sun", (1, 0.51, 0.009), 0.84, 0.24, 0.16),
        }
    if key == "joules":
        finishes = {
            r.green: mat("Spring", (0.15, 0.89, 0.018), 0.28, 0.17, 0.72),
            r.crystal: mat("Citrine", (0.29, 0.95, 0.008), 0.25, 0.13, 0.59, 0.34),
        }
    if r.small and arg[1] == 4:
        # A permanent corona and hard glints survive reduction and require no animation.
        obsidian = mat("Mirror black", (0.006, 0.022, 0.034), 0.94, 0.11)
        edge = mat("Polar edge", (0.01, 0.61, 0.94), 0.66, 0.17, 0.68)
        finishes = {
            r.gold: edge,
            r.pale: r.snow,
            r.honey: obsidian,
            r.ray: r.cyan,
            r.black: obsidian,
            r.navy: obsidian,
        }
        for side in [-1, 1]:
            r.arc(0.89, 0.012, side * 2.28 - 0.52, side * 2.28 + 0.52, 0.023, r.cyan, 0, -0.084)
            r.gem(side * 0.83, -0.415, 0.19, 0.068, 0.126, r.snow, r.cyan)
    b.ops.object.empty_add()
    root = b.context.object
    for obj in list(s.objects):
        if obj.type != "MESH":
            continue
        root.rotation_euler = (
            0.105,
            -0.273 if fn == r.mint else 0.105 if key in ["joules", "freeze", "title"] else -0.09,
            0,
        )
        obj.parent = root
        material = obj.data.materials[0]
        if material in finishes:
            obj.data.materials[0] = finishes[material]
        elif material.name.startswith("Tier enamel") and finishes:
            obj.data.materials[0] = edge
    target = here / ("badges" if r.small and key != "top-500" else "") / (key + ".png")
    target.parent.mkdir(exist_ok=True)
    s.render.filepath = str(target)
    b.ops.render.render(write_still=True)
    px = 128 if r.small else 192
    Image.open(target).resize((px, px), Image.Resampling.LANCZOS).save(target)
