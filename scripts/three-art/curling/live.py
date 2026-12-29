"""
Curl Champ's live 3D arena (curlRev 7; README.md "Live models"): the signed mockup's hall, stone and hero, cut down for
phones. SRC=<the mockup's built models> python3 live.py   (Blender as a Python module, outside the repo)
Writes public/3d/curling/curling.glb and src/lib/three/games/curling3d.data.ts.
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
matt = slim.dyed(principled("matt", (1, 1, 1, 1), 0, 0.66))
shiny = slim.dyed(principled("shiny", (1, 1, 1, 1), 0.1, 0.2, coat=0.8))
tex = {}

# The hall: the long one, down the whole sheet.
arena = slim.load(SRC / "arenalong.glb")
hall = slim.split(arena["hall"])
for k, p in hall.items():
    slim.thin(p, {"lampb": 0.14, "truss": 0.3, "goldl": 0.3, "bnavy": 0.7}.get(k, 1), 60 if k in ("lampb", "truss") else 35, planar=k in ("bnavy", "brd", "con", "edge", "rail"))
    slim.no_uvs(p)
parts = [slim.join(list(hall.values()), "hall")]
bulbs = arena["bulbs"]
slim.thin(bulbs, 0.3, 60)
slim.no_uvs(bulbs)
parts.append(bulbs)

stone = slim.split(slim.load(SRC / "stone.glb")["stone"])
for k, p in stone.items():
    slim.thin(p, {"gran": 0.75, "band": 0.6, "cap": 0.5}.get(k, 1), 35)
    while len(p.data.uv_layers) > 1:
        p.data.uv_layers.remove(p.data.uv_layers[1])
    if k == "gran":
        # The granite repeats, so its lie on the picture may be moved by whole turns to start at nought.
        uv = p.data.uv_layers[0].data
        for d in uv:
            d.uv = ((d.uv[0] + 1) / 2, (d.uv[1] + 1) / 2)
for im in bpy.data.images:
    if im.name.startswith("c_gran"):
        im.scale(256, 256)
parts.append(slim.join(list(stone.values()), "stone"))

shares = {"trousers": 0.16, "jacket": 0.2, "face": 0.22, "glove": 0.2, "helm": 0.14, "vis": 0.25, "shoe": 0.25, "band": 0.4, "trim": 0.35, "gold": 0.6, "brush": 1, "pole": 0.5, "slider": 0.4, "gripper": 0.4, "sole": 0.5}
for f, node, name in (("athlete", "slide", "slide"), ("athlete4", "release", "release"), ("athlete3", "sweep", "sweep")):
    parts.append(slim.figure(SRC / f"{f}.glb", node, name, shares, matt, shiny, tex))

out = Path(os.environ.get("TMP_OUT", "/tmp")) / "curling-live.glb"
write_outputs("curling", slim.pack(out, parts))
