"""
Home Run's live 3D players (homerunRev 9; README.md "Live models"): the signed mockup's own people, cut down for phones.
SRC=<the mockup's built models> python3 live.py   (Blender as a Python module, outside the repo)
Writes public/3d/homerun/homerun.glb and src/lib/three/games/homerun3d.data.ts.

A figure keeps three materials: his shirt (its picture is painted in the browser, once a team and number), his skin (the
mockup's own picture) and one matt or shiny coat of vertex colours for the rest, dyed here in his team's colours.
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import bpy
from common import fresh_scene, principled, write_outputs
import slim

SRC = Path(os.environ["SRC"])
fresh_scene()
matt = slim.dyed(principled("matt", (1, 1, 1, 1), 0, 0.72))
shiny = slim.dyed(principled("shiny", (1, 1, 1, 1), 0.05, 0.24, coat=0.6))


def lin(h):
    return [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in (int(h[i : i + 2], 16) / 255 for i in (1, 3, 5))]


HOME = {"helmet": "#101f55", "cap": "#101f55", "sock": "#16296b", "shoe": "#10131d", "glove": "#f3f5fa", "belt": "#16296b", "pants": "#eceff5"}
AWAY = {"helmet": "#a3142a", "cap": "#a3142a", "sock": "#a3142a", "shoe": "#10131d", "belt": "#10131d", "pants": "#eef1f6"}
NEAR = {"skin": 0.19, "hair": 0.1, "shirt": 0.2, "pants": 0.17, "glove": 0.17, "helmet": 0.14, "bat": 0.4, "shoe": 0.15, "sole": 0.2, "sock": 0.2, "eye": 0.12, "iris": 0.2}
MID = {"skin": 0.065, "hair": 0.04, "shirt": 0.08, "pants": 0.07, "mitt": 0.12, "cap": 0.08, "shoe": 0.06, "sole": 0.1, "sock": 0.1, "eye": 0.05, "iris": 0.1}
FAR = {"skin": 0.032, "hair": 0.03, "shirt": 0.045, "pants": 0.04, "mitt": 0.07, "glove": 0.03, "helmet": 0.045, "cap": 0.05, "shoe": 0.04, "sole": 0.05, "sock": 0.06, "eye": 0.03, "iris": 0.05}
CAST = [
    *((f"batter_{p}", HOME, NEAR, 0.2) for p in ("stance", "load", "drop", "swing", "low", "wrap", "follow")),
    *((f"pitcher_{p}", AWAY, MID, 0.1) for p in ("set", "lift", "stride", "throw", "low", "after")),
    *((f"fielder_{p}", AWAY, FAR, 0.06) for p in ("ready", "run0", "run1", "leap", "hold")),
    *((f"runner{p}", HOME, FAR, 0.06) for p in ("0", "1", "_stand")),
]
# The shirt's picture is painted in the browser; a speck stands in for it here so the shirt keeps its place on it.
speck = principled("shirt", (1, 1, 1, 1), 0, 0.72)
im = bpy.data.images.new("shirt", 4, 4)
im.generated_color = (1, 1, 1, 1)
im.pack()
n = speck.node_tree.nodes.new("ShaderNodeTexImage")
n.image = im
speck.node_tree.links.new(n.outputs["Color"], next(x for x in speck.node_tree.nodes if x.type == "BSDF_PRINCIPLED").inputs["Base Color"])
tex = {"shirt": speck}
parts = []
for name, dye, shares, rest in CAST:
    parts.append(slim.figure(SRC / f"{name}.glb", None, name, shares, matt, shiny, tex, rest, {k: lin(v) for k, v in dye.items()}, ("shirt",), 65))
for im in bpy.data.images:
    if im.size[0] > 256:
        im.scale(256, max(1, im.size[1] * 256 // im.size[0]))
# The crowd's four supporters, photographed into cards by the browser when the park is built.
clothes = {k: principled(f"fan_{k}", (1, 1, 1, 1), 0, 0.9) for k in ("shirt", "pants", "skin", "hair")}
for i in range(4):
    fan = slim.by_material(slim.load(SRC / f"fan{i}.glb"))
    for k, p in fan.items():
        slim.no_uvs(p)
        while len(p.data.color_attributes):
            p.data.color_attributes.remove(p.data.color_attributes[0])
        p.material_slots[0].material = clothes[k]
    parts.append(slim.join(list(fan.values()), f"fan{i}"))
out = Path(os.environ.get("TMP_OUT", "/tmp")) / "homerun-live.glb"
write_outputs("homerun", slim.pack(out, parts))
