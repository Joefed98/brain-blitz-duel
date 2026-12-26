"""Render the shipped Captain with Blender Cycles, including the phone's actual IK and cloth.

python studio_take.py OUT [--final] [--before=DIR] [--frames=0,10,...]
DIR contains the previous captain.glb and captain3d.data.ts. No reference images are read.
"""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "scripts/identity-art"))
import shop_kit as K
import studio

before = next((Path(x.split("=", 1)[1]).resolve() for x in sys.argv if x.startswith("--before=")), None)
first = next((Path(x.split("=", 1)[1]).resolve() for x in sys.argv if x.startswith("--first=")), None)
final = "--final" in sys.argv
portraits = "--portraits" in sys.argv
review = portraits or "--joe" in sys.argv
gold = review and not before and not first
out = Path(sys.argv[1])
out.mkdir(exist_ok=True, parents=True)
source = (before or first or ROOT / "src/lib/three") / "captain3d.data.ts"
take = json.loads(subprocess.check_output(["bun", HERE / "take.ts", source, "portraits" if portraits else "final" if final else "study"]))
blob = ((before or first or ROOT / "public/3d/captain") / "captain.glb").read_bytes()
end = 20 + int.from_bytes(blob[12:16], "little")
doc = json.loads(blob[20:end])


def read(index):
    a = doc["accessors"][index]
    v = doc["bufferViews"][a["bufferView"]]
    dt = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2"}[a["componentType"]]
    return np.frombuffer(blob, dt, offset=end + 8 + v["byteOffset"],
                         count=v["byteLength"] // np.dtype(dt).itemsize).reshape(a["count"], -1)


def transforms(bones):
    m = np.tile(np.eye(4), (len(bones), 1, 1))
    for i, b in enumerate(bones):
        m[i, :3, :3], m[i, :3, 3] = np.transpose(b["frame"]), b["at"]
    return m


size = 800 if final else 600 if review else 240
scene = studio.reset(size, size, samples=10 if review else 8 if final else 3)
scene.cycles.max_bounces = 3
scene.render.use_persistent_data = True
scene.view_settings.view_transform = "AgX"
studio.world()
aim = (0, 0, 1.20 if final else 1.1)
cam = K.cam((6, -2.35 if final else -5, 1.56), aim)
cam.data.type = "ORTHO"
cam.data.ortho_scale = 3.10 if final else 3.25
K.area((3, -3, 5), aim, 440, 2.3, "#FFEFDC")
K.area((-2, -1, 3), aim, 680, 0.42, "#A6DEFF", size_y=3)
K.area((0, 3, 2), aim, 400, 1.2, "#FFCE70")
K.area((4, 1, 1.5), aim, 95, 0.35, "#BBDFFF", size_y=3)
if review and not final:
    cam.data.ortho_scale = 3.6
    K.area((3, 2, 2.6), aim, 145, 1.6, "#E7F6FF")
mats = {}
for name, colour, metal, rough in [
    ("cloth", "#1B1E24", 0, 0.86), ("armour", "#14171C" if before else "#1E2838", 0.46, 0.34 if before else 0.29),
    ("heavy", "#20252C" if before else "#2A3547", 0.5, 0.42 if before else 0.35), ("dark", "#0A0C0F", 0.2, 0.6),
    ("seal", "#23282F", 0, 0.58), ("glove", "#15181D", 0, 0.60), ("boot", "#15181D", 0.05, 0.44),
    ("gold", "#E39A18" if before else "#F1A82B", 0.85, 0.27 if before else 0.22),
    ("cape", "#ED9F04", 0, 0.78), ("collar", "#ED9F04", 0, 0.78),
]:
    mats[name] = K.bsdf(name, colour, metal, rough, coat=0.55 if metal else 0, sheen=0.22 if not metal else 0)[0]
mats["bolt"] = K.bsdf("bolt", "#FFB820", 0.5, 0.18, emit="#FFBC18", emit_k=1.4)[0]
mats["light"] = K.lamp("light", "#37EEFF", 2)
glass, nt, p = K.bsdf("visor", "#00223A", 0.1, 0.06, coat=1, emit="#00CFFF", emit_k=1.6)
lw = nt.nodes.new("ShaderNodeLayerWeight")
nt.links.new(K.ramp(nt, [(0, "#0088C0" if before else "#005D85"), (0.44, "#00CAFF"), (1, "#BFFFFF")], lw.outputs["Facing"]), p.inputs["Emission Color"])
if gold:
    # Match the bolt's pigment. Cool fill on the cloth keeps the bounce out of orange.
    for part in ("cape", "collar"):
        mats[part] = K.bsdf(part, "#FFBC18", 0, 0.78, sheen=0.24, emit="#FFE05C", emit_k=0.22)[0]
    nt.links.new(K.ramp(nt, [(0, "#00BFE5"), (0.46, "#00EDF9"), (1, "#A6FFFF")], lw.outputs["Facing"]), p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 3.4
mats["visor"] = glass
parts = []
for node in doc["nodes"]:
    name = node["name"]
    pr = doc["meshes"][node["mesh"]]["primitives"][0]
    a = pr["attributes"]
    xyz = read(a["POSITION"])[:, :3] * (np.array(node["scale"]) / 32767) + node["translation"]
    verts = np.column_stack((xyz[:, 0], -xyz[:, 2], xyz[:, 1], np.ones(len(xyz))))
    joints = read(a["JOINTS_0"])
    weights = read(a["WEIGHTS_0"]) / 255
    tris = read(pr["indices"]).reshape(-1, 3)
    for side in ([0, 1] if name.startswith("glove_") else [None]):
        faces = tris if side is None else tris[joints[tris[:, 0], 0] == 8 + 8 * side]
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts[:, :3].tolist(), [], faces.tolist())
        me.materials.append(mats[name.split("_")[0]])
        K.link(bpy.data.objects.new(name, me))
        me.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
        parts.append((me, verts, weights, joints, side, name))
cloth = bpy.data.meshes.new("cape")
cloth.from_pydata([(0, 0, 0)] * 775, [], [(i, i+1, i+32, i+31) for i in range(744) if i % 31 < 30])
cloth.materials.append(mats["cape"])
cloth.polygons.foreach_set("use_smooth", np.ones(len(cloth.polygons), bool))
K.link(bpy.data.objects.new("cape", cloth))
inv = np.linalg.inv(transforms(take["bind"]))
ids = next((list(map(int, x.split("=")[1].split(","))) for x in sys.argv if x.startswith("--frames=")), range(len(take["frames"])))
with tempfile.TemporaryDirectory() as tmp:
    for i in ids:
        f = take["frames"][i]
        m = (transforms(f["bones"]) @ inv)[:, :3]
        for me, verts, weights, joints, side, name in parts:
            ob = bpy.data.objects[me.name]
            ob.hide_render = side is not None and name != "glove_" + f["hands"][side]
            if ob.hide_render:
                continue
            pos = np.einsum("njab,nj,nb->na", m[joints], weights, verts)
            pos[:, 2] += f["dz"]
            me.vertices.foreach_set("co", pos.astype(np.float32).ravel())
            me.update()
        cape = np.array(f["cape"], np.float32)
        cape[2::3] += f["dz"]
        cloth.vertices.foreach_set("co", cape)
        cloth.update()
        if portraits:
            aim = (0, 0, 1.15)
            cam.location = (6, [-2.4, -4.8, -2.55, -2.25][i], 1.45)
            cam.rotation_euler = (K.Vector(aim) - cam.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = tmp + "/frame.png"
        bpy.ops.render.render(write_still=True)
        stem = ("count" if i == 40 else f"land-{i:02}") if final else f"{i:02}"
        image = Image.open(scene.render.filepath).convert("RGBA")
        if review:
            from joe_print import develop
            image = develop(image, portraits, gold)
            if portraits:
                stem = ["ready-a", "ready-b", "win-a", "win-b"][i]
        if portraits and "--png" in sys.argv:
            image.save(out / (stem + ".png"))
        else:
            image.save(out / (stem + ".webp"), quality=93, method=6)
