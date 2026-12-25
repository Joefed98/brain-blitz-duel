"""Shared Blender (bpy) helpers for the round-3 3D galleries.

In the app, the 3D engine draws Blender-made models live with three.js (docs/three-engine.md). These mockups instead
render stills and clip frames with Blender's Cycles so Joe sees the intended look; the models, lights and cameras here
are the ones a three.js build would load.

Run with the bpy venv (bpy from PyPI, outside the repo), never system Python:
    python3.11 -m venv ~/bpyvenv && ~/bpyvenv/bin/pip install bpy
    ~/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/<id>.py [--states start,play-a] [--clip] [--draft]

Everything is deterministic: no random module, fixed Cycles seed (not animated), fixed sample counts, the same
scene built from the same numbers every time. Outputs:
    stills -> docs/mockups/new-games-dec-2026/assets/3d/<id>/<state>-<w>x<h>.webp   (committed, 2x pixels)
    clip   -> docs/mockups/new-games-dec-2026/.cache/3d/<id>/clip/f0000.jpg ...    (git-ignored; 1.5x pixels, 20 fps)
A page shows a still as an <img class="art"> filling the field, and draws the HUD over it in HTML/SVG.
"""
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
GALLERY = os.path.normpath(os.path.join(HERE, "..", ".."))
FPS = 20
CLIP_SECS = 8


def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    out = {"states": None, "clip": False, "draft": False, "sizes": None}
    i = 0
    while i < len(a):
        if a[i] == "--states":
            out["states"] = a[i + 1].split(","); i += 2
        elif a[i] == "--sizes":
            out["sizes"] = a[i + 1].split(","); i += 2
        elif a[i] == "--clip":
            out["clip"] = True; i += 1
        elif a[i] == "--draft":
            out["draft"] = True; i += 1
        else:
            i += 1
    return out


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.seed = 7
    sc.cycles.use_animated_seed = False
    sc.cycles.use_denoising = True
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 2  # several renders share the machine
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Punchy"
    sc.render.film_transparent = False
    world = bpy.data.worlds.new("world")
    sc.world = world
    world.use_nodes = True
    return sc


def set_world_color(rgb, strength=1.0):
    bg = bpy.context.scene.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*rgb, 1)
    bg.inputs["Strength"].default_value = strength


def mat(name, color=(0.8, 0.8, 0.8), rough=0.4, metal=0.0, emit=None, emit_strength=0.0, transmission=0.0, ior=1.45, alpha=1.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["IOR"].default_value = ior
    b.inputs["Transmission Weight"].default_value = transmission
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Alpha"].default_value = alpha
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    return m


def assign(obj, m):
    obj.data.materials.clear()
    obj.data.materials.append(m)
    return obj


def light(kind, loc, energy, color=(1, 1, 1), size=1.0, rot=(0, 0, 0)):
    bpy.ops.object.light_add(type=kind, location=loc, rotation=rot)
    o = bpy.context.object
    o.data.energy = energy
    o.data.color = color
    if kind == "AREA":
        o.data.size = size
    elif kind in ("POINT", "SPOT"):
        o.data.shadow_soft_size = size
    return o


def camera(loc, look_at, lens=35):
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.object
    cam.data.lens = lens
    aim(cam, look_at)
    bpy.context.scene.camera = cam
    return cam


def aim(obj, target):
    from mathutils import Vector
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def render_still(game, state, w, h, samples=48, scale=2):
    """Render the current scene as a still for one phone size. w, h are the field's CSS pixels at that size."""
    sc = bpy.context.scene
    sc.render.resolution_x = int(round(w * scale))
    sc.render.resolution_y = int(round(h * scale))
    sc.render.resolution_percentage = 100
    sc.cycles.samples = samples
    sc.render.image_settings.file_format = "WEBP"
    sc.render.image_settings.quality = 86
    out = os.path.join(GALLERY, "assets", "3d", game, f"{state}-{int(w)}x{int(h)}.webp")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    return out


def render_clip_frame(game, i, w, h, samples=12, scale=1.5):
    sc = bpy.context.scene
    sc.render.resolution_x = int(round(w * scale))
    sc.render.resolution_y = int(round(h * scale))
    sc.cycles.samples = samples
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 88
    out = os.path.join(GALLERY, ".cache", "3d", game, "clip", f"f{i:04d}.jpg")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    return out
