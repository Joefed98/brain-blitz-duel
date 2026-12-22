"""The "render" half of render vs live: Blender (Cycles) renders of the exact moment the live three.js page shows.

The live page exports its scene at that moment as glTF with its camera (exportScenes.mjs); this script imports it,
swaps three.js's real-time lights for area lights (the lamp's three shades over the pool table, the arena's light rows
over the sheet), upgrades the materials the real-time version fakes (sheen on the cloth, a glossy wet coat on the ice
and the granite, lacquer on the balls and rails), and renders with path tracing and denoising at 2× the canvas.
The page then shows the render under the same HUD (cue.html?…&render=1).

    venv/bin/python render_blender.py <export dir> <assets dir> [--samples=96] [--scale=2] [--only=cue]
"""
import json
import math
import os
import sys
import time

import bpy
from mathutils import Matrix
from PIL import Image

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
OPT = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--") and "=" in a)
SRC, OUT = ARGS[0], ARGS[1]
SAMPLES = int(OPT.get("samples", 96))
SCALE = float(OPT.get("scale", 2))
ONLY = OPT.get("only", "")

# three.js (x, y up, z towards the viewer) → Blender (x, -z, y)
T2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def b(x, y, z):
    return (x, -z, y)


def principled(mat):
    if not mat or not mat.use_nodes:
        return None
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return n
    return None


def setin(node, name, value):
    if node and name in node.inputs:
        node.inputs[name].default_value = value


def area(name, loc, size, power, colour=(1, 0.95, 0.86), shape="DISK", size_y=None, rot=(0, 0, 0)):
    d = bpy.data.lights.new(name, "AREA")
    d.shape = shape
    d.size = size
    if size_y is not None:
        d.size_y = size_y
    d.energy = power
    d.color = colour
    o = bpy.data.objects.new(name, d)
    o.location = loc
    o.rotation_euler = rot
    bpy.context.scene.collection.objects.link(o)
    return o


def world(colour, strength):
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*colour, 1)
    bg.inputs[1].default_value = strength
    bpy.context.scene.world = w


def light_cue():
    world((0.01, 0.011, 0.015), 0.15)
    for z in (-0.75, 0.0, 0.75):
        d = bpy.data.lights.new(f"shade{z}", "SPOT")
        d.energy = 55
        d.color = (1, 0.92, 0.78)
        d.shadow_soft_size = 0.16
        d.spot_size = math.radians(96)
        d.spot_blend = 0.75
        o = bpy.data.objects.new(f"shade{z}", d)
        o.location = b(0, 1.02, z)
        bpy.context.scene.collection.objects.link(o)
    area("neon", b(-0.8, 1.2, -3.0), 1.4, 30, (1, 0.36, 0.6), "RECTANGLE", 0.35, (math.radians(90), 0, 0))
    for m in bpy.data.materials:
        p = principled(m)
        if m.name.startswith("cloth"):
            setin(p, "Sheen Weight", 0.25)
            setin(p, "Sheen Roughness", 0.5)
            setin(p, "Sheen Tint", (0.3, 0.7, 0.55, 1))
            setin(p, "Roughness", 0.9)
        elif m.name.startswith("ball"):
            setin(p, "Roughness", 0.08)
            setin(p, "Coat Weight", 1.0)
            setin(p, "Coat Roughness", 0.02)
        elif m.name.startswith("wood"):
            setin(p, "Coat Weight", 0.9)
            setin(p, "Coat Roughness", 0.06)


def light_curl():
    world((0.05, 0.07, 0.12), 0.6)
    # the arena's light rows over the sheets
    for z in range(-4, 44, 6):
        for x in (-6, 0, 6):
            area(f"row{x},{z}", b(x, 9.0, z), 2.6, 130, (0.95, 0.97, 1.0), "RECTANGLE", 0.6)
    for m in bpy.data.materials:
        p = principled(m)
        if m.name.startswith("ice"):
            setin(p, "Roughness", 0.06)
            setin(p, "Coat Weight", 1.0)
            setin(p, "Coat Roughness", 0.03)
        elif m.name.startswith("granite"):
            setin(p, "Roughness", 0.18)
            setin(p, "Coat Weight", 1.0)
            setin(p, "Coat Roughness", 0.05)
        elif m.name.startswith("handle"):
            setin(p, "Coat Weight", 1.0)


def render(name, size):
    stem = f"{name}-{size}"
    cam = json.load(open(os.path.join(SRC, stem + ".json")))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, stem + ".glb"))
    for o in list(bpy.data.objects):
        if o.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(o, do_unlink=True)
    (light_cue if name == "cue" else light_curl)()

    e = cam["matrix"]
    C = Matrix([[e[c * 4 + r] for c in range(4)] for r in range(4)])
    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "VERTICAL"
    cd.angle_y = math.radians(cam["fov"])
    co = bpy.data.objects.new("cam", cd)
    co.matrix_world = T2B @ C
    bpy.context.scene.collection.objects.link(co)

    s = bpy.context.scene
    s.camera = co
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    # "Standard" keeps the felt, the balls and the house rings their own bold colours (as the repo's sports renders)
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "Medium High Contrast"
    s.view_settings.exposure = -0.35 if name == "cue" else -0.75
    s.render.resolution_x = int(cam["canvas"]["w"] * SCALE)
    s.render.resolution_y = int(cam["canvas"]["h"] * SCALE)
    tmp = os.path.join(os.environ.get("RENDER_TMP", "/tmp"), stem + ".png")
    s.render.filepath = tmp
    t = time.time()
    bpy.ops.render.render(write_still=True)
    secs = time.time() - t
    out = os.path.join(OUT, f"render-{stem}.webp")
    Image.open(tmp).convert("RGB").save(out, "WEBP", quality=84, method=6)
    print(f"RENDERED {stem} {s.render.resolution_x}x{s.render.resolution_y} {secs:.1f}s {os.path.getsize(out) // 1024} KB")


for name in ("cue", "curl"):
    if ONLY and name != ONLY:
        continue
    for size in ("375x667", "390x844"):
        render(name, size)
