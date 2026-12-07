"""The Sports overhaul's rendered sprites (phase 2, step 4): Captain Joulz (docs/design/cosmetics-redraws/blender/captain)
posed for Cue Ball, Curl Champ and Apex, and Apex's race car with him in the cockpit, rendered in Blender (Cycles) on
transparent backgrounds and written to public/sports/<game>/ as WebP, with their anchors in
src/lib/arcade/sportsSprites.data.ts (written by this script). Display only: the games draw these over their own
painted fallbacks once loaded (src/lib/arcade/sportsSprites.ts).

    pip install bpy pillow numpy scipy        (in a venv outside the project folder)
    python render_sports.py [pool|curling|racing|paints …] [--skin=<name>] [--samples=N] [--preview] [--paints=stripes,gold,neon]

Skins: every Captain material comes from captain.MATERIALS; a skin is another table (SKINS below), rendered to
public/sports/<game>/<skin>/ with the same file names, so a game asks for its sprites by skin id. Only "classic" is
rendered today.
"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
BLENDER = os.path.abspath(os.path.join(HERE, "../../cosmetics-redraws/blender"))
sys.path.insert(0, os.path.join(BLENDER, "captain"))
sys.path.insert(0, BLENDER)
import captain  # noqa: E402
import lib  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
PUBLIC = os.path.join(REPO, "public/sports")
DATA = os.path.join(REPO, "src/lib/arcade/sportsSprites.data.ts")
TMP = os.environ.get("RENDER_TMP", "/tmp")

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
OPT = dict(a[2:].split("=", 1) if "=" in a else (a[2:], "1") for a in sys.argv[1:] if a.startswith("--"))
SAMPLES = int(OPT.get("samples", 48))
PREVIEW = "preview" in OPT
SKIN = OPT.get("skin", "classic")
SKINS = {"classic": captain.MATERIALS}

# Extra poses in the 2D art's units (x right, y down, feet at 184) with per-joint depth (negative = his front).
POSES = {
    # Curling: the delivery, low over the sliding foot, the stone hand forward, the trailing leg stretched back.
    "curl_slide": {
        "neck": [80, 64], "hip": [80, 114], "sh": [[62, 72], [98, 72]],
        "el": [[46, 92], [100, 94]], "ha": [[30, 104], [96, 116]],
        "hp": [[72, 116], [88, 116]], "kn": [[70, 140], [92, 148]], "ft": [[68, 168], [94, 170]], "lean": 0,
    },
    "curl_release": {
        "neck": [80, 64], "hip": [80, 114], "sh": [[62, 72], [98, 72]],
        "el": [[46, 90], [102, 88]], "ha": [[30, 100], [104, 104]],
        "hp": [[72, 116], [88, 116]], "kn": [[70, 140], [92, 148]], "ft": [[68, 168], [94, 170]], "lean": 0,
    },
    # Cue Ball: one arm, straight out, the hand closed round the cue's butt (only the arm is rendered).
    "cue_arm": {
        "neck": [80, 64], "hip": [80, 114], "sh": [[62, 72], [98, 72]],
        "el": [[50, 98], [100, 104]], "ha": [[46, 124], [101, 136]],
        "hp": [[72, 116], [88, 116]], "kn": [[68, 150], [92, 150]], "ft": [[64, 184], [96, 184]], "lean": 0,
    },
    # Apex: seated at the wheel (only the helmet and shoulders show over the cockpit).
    "drive": {
        "neck": [80, 64], "hip": [80, 114], "sh": [[62, 72], [98, 72]],
        "el": [[54, 92], [106, 92]], "ha": [[66, 80], [94, 80]],
        "hp": [[72, 116], [88, 116]], "kn": [[68, 150], [92, 150]], "ft": [[64, 184], [96, 184]], "lean": 0,
    },
}
DEPTHS = {
    "curl_slide": {"el": (-6, -26), "ha": (-4, -48), "kn": (-34, 26), "ft": (-8, 62)},
    "curl_release": {"el": (-6, -30), "ha": (-4, -62), "kn": (-34, 26), "ft": (-8, 62)},
    "cue_arm": {"el": (0, -4), "ha": (0, -6), "kn": (0, 0), "ft": (0, 0)},
    "drive": {"el": (-14, -14), "ha": (-30, -30), "kn": (0, 0), "ft": (0, 0)},
}
captain.POSES.update(POSES)
captain.POSE_DEPTH.update(DEPTHS)

META = {}


def save(png, name, game, crop=True, size=None):
    """Writes the render as public/sports/<game>/[<skin>/]<name>.webp, cropped to its alpha; returns (w, h, ox, oy)."""
    img = Image.open(png).convert("RGBA")
    W, H = img.size
    box = img.getchannel("A").point(lambda a: 255 if a > 6 else 0).getbbox() if crop else (0, 0, W, H)
    if box is None:
        box = (0, 0, W, H)
    img = img.crop(box)
    if size:
        img = img.resize(size, Image.LANCZOS)
    d = os.path.join(PUBLIC, game) if SKIN == "classic" else os.path.join(PUBLIC, game, SKIN)
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, f"{name}.webp")
    img.save(path, "WEBP", quality=90, method=6)
    print(f"  {game}/{name}: {img.size[0]}x{img.size[1]}, {os.path.getsize(path) / 1024:.1f} KB")
    return {"w": img.size[0], "h": img.size[1], "box": list(box), "full": [W, H]}


def project(cam_obj, pt, W, H):
    from bpy_extras.object_utils import world_to_camera_view

    co = world_to_camera_view(bpy.context.scene, cam_obj, Vector(pt))
    return (co.x * W, (1 - co.y) * H)


def hide(parent, keep):
    """Removes every captain part whose name doesn't start with one of `keep`."""
    for o in list(parent.children):
        if not any(o.name.startswith("captain." + k) for k in keep):
            bpy.data.objects.remove(o, do_unlink=True)


def studio(key=420, rim=300, fill=90):
    lib.world((0.03, 0.035, 0.05), 0.6)
    lib.area_light((-2.2, -2.6, 4.0), (0, 0, 0.6), key, 2.5, (1.0, 0.95, 0.88))
    lib.area_light((2.6, 2.0, 2.6), (0, 0, 0.6), rim, 1.5, (0.75, 0.88, 1.0))
    lib.area_light((0.5, -3.0, 0.8), (0, 0, 0.5), fill, 3, (1.0, 0.88, 0.7))


# ---------------------------------------------------------------- Cue Ball
def render_pool():
    """The Captain's cue arm seen from straight above, lying along +x from the hand (left) to the shoulder (right)."""
    W, H = 1040, 400
    lib.reset(W, H, samples=SAMPLES, transparent=True)
    studio(key=520, rim=260, fill=60)
    p = captain.build("cue_arm", location=(0, 0, 0), height=1.7, materials=SKINS[SKIN])
    hide(p, ["shoulder1", "upperarm1", "forearm1", "gauntlet1", "badge1", "badgebolt1", "palm1", "finger1", "thumb1"])
    # Lay the arm flat: rotate so the arm (pointing down in art) points along -x, then look down from above.
    bpy.context.view_layer.update()
    pts = [o.matrix_world.translation.copy() for o in p.children]
    sh = next(o for o in p.children if o.name == "captain.shoulder1").matrix_world.translation.copy()
    p.rotation_euler = (0, math.radians(90), 0)  # z (up) → +x; the hand, below the shoulder, ends at -x
    bpy.context.view_layer.update()
    sh = next(o for o in p.children if o.name == "captain.shoulder1").matrix_world.translation.copy()
    hand = next(o for o in p.children if o.name == "captain.palm1").matrix_world.translation.copy()
    mid = (sh + hand) / 2
    cam = lib.camera((mid.x, mid.y, mid.z + 6), (mid.x, mid.y, mid.z), lens=50, ortho_scale=1.05)
    png = os.path.join(TMP, "pool-arm.png")
    lib.render(png)
    hx, hy = project(cam, hand, W, H)
    sx, sy = project(cam, sh, W, H)
    m = save(png, "arm", "pool")
    bx, by = m["box"][0], m["box"][1]
    META["pool"] = {"arm": {**m, "hand": [round(hx - bx, 1), round(hy - by, 1)], "shoulder": [round(sx - bx, 1), round(sy - by, 1)]}}


# ---------------------------------------------------------------- Curl Champ
def render_curling():
    """The Captain's delivery from behind and above (the game's own camera angle), sliding and at release."""
    W, H = 640, 640
    out = {}
    for pose in ("curl_slide", "curl_release"):
        lib.reset(W, H, samples=SAMPLES, transparent=True)
        studio(key=380, rim=420, fill=80)
        p = captain.build(pose, location=(0, 0, 0), height=1.7, materials=SKINS[SKIN])
        # Lean the body forward over the sliding knee, then turn him to face down the sheet (+y, away from camera).
        p.rotation_euler = (math.radians(48), 0, math.pi)
        p.location = (0, 0, 0.62)
        bpy.context.view_layer.update()
        cam = lib.camera((2.6, -4.0, 2.6), (0, 0.4, 0.45), lens=58)
        png = os.path.join(TMP, f"{pose}.png")
        lib.render(png)
        hand = next(o for o in p.children if o.name == "captain.palm1").matrix_world.translation
        hx, hy = project(cam, hand, W, H)
        m = save(png, pose.replace("curl_", ""), "curling")
        out[pose.replace("curl_", "")] = {**m, "hand": [round(hx - m["box"][0], 1), round(hy - m["box"][1], 1)]}
    META["curling"] = out


# ---------------------------------------------------------------- Apex
# Premium materials (Joe, 15 Nov 2026: light on real materials, not flat): a deep lacquered crimson under a mirror clear
# coat, glossy carbon, matt rubber and polished gold; coat_rough is the clear coat's roughness.
# The polish plan's C4.8 (Joe, 20 Nov 2026: "less 3D on the cars"): a flatter, satin finish that reads at 60 px: the
# clear coat at 0.2 and rough, the paint less metallic and rougher (was metallic 0.45, roughness 0.22, coat 1.0 at 0.02;
# carbon coat 0.9 at 0.05).
CAR = {
    "paint": {"base": (0.20, 0.012, 0.022), "metallic": 0.15, "roughness": 0.48, "coat": 0.2, "coat_rough": 0.35},
    "carbon": {"base": (0.014, 0.014, 0.017), "metallic": 0.15, "roughness": 0.45, "coat": 0.2, "coat_rough": 0.35},
    "tyre": {"base": (0.03, 0.03, 0.032), "metallic": 0.0, "roughness": 0.62},
    "rim": {"base": (1.0, 0.74, 0.34), "metallic": 1.0, "roughness": 0.14},
    "gold": {"base": (1.0, 0.76, 0.36), "metallic": 1.0, "roughness": 0.1},
}


def mat(name, spec, emission=None, strength=0.0):
    m = lib.material(name, base=spec["base"], metallic=spec.get("metallic", 0), roughness=spec.get("roughness", 0.4),
                     coat=spec.get("coat", 0), emission=emission, strength=strength)
    if "coat_rough" in spec:
        m.node_tree.nodes["Principled BSDF"].inputs["Coat Roughness"].default_value = spec["coat_rough"]
    return m


def sunset_world():
    """An environment for the reflections: dark ground, a hot orange-pink horizon, a dusky violet sky overhead."""
    w = lib.world((0, 0, 0), 1.0)
    nt = w.node_tree
    bg = nt.nodes["Background"]
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(coord.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.02, 0.018, 0.02, 1)
    el[1].position, el[1].color = 1.0, (0.12, 0.08, 0.25, 1)
    el.new(0.47).color = (0.06, 0.05, 0.05, 1)
    el.new(0.5).color = (1.6, 0.55, 0.22, 1)
    el.new(0.56).color = (0.9, 0.3, 0.35, 1)
    el.new(0.7).color = (0.25, 0.14, 0.35, 1)
    bg.inputs[1].default_value = 0.9


def box(name, loc, size, m, bevel=0.06, segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width = bevel
        b.segments = segs
    bpy.ops.object.shade_smooth()
    o.data.materials.append(m)
    return o


def wheel(name, loc, r, w, tyre, rim):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=w, location=loc, rotation=(0, math.radians(90), 0), vertices=48)
    t = bpy.context.object
    t.name = name
    b = t.modifiers.new("b", "BEVEL")
    b.width = r * 0.18
    b.segments = 4
    bpy.ops.object.shade_smooth()
    t.data.materials.append(tyre)
    side = 1 if loc[0] > 0 else -1
    bpy.ops.mesh.primitive_cylinder_add(radius=r * 0.62, depth=0.02, location=(loc[0] + side * w / 2, loc[1], loc[2]), rotation=(0, math.radians(90), 0), vertices=32)
    bpy.context.object.data.materials.append(rim)
    return t


def build_car(braking, paint_spec=None):
    """A Le Mans-style open prototype seen from behind: graphite body, gold accents, the Captain in the cockpit."""
    mats = {k: mat(f"car.{k}", v) for k, v in CAR.items()}
    if paint_spec:
        mats["paint"] = mat("car.paint", paint_spec)
    light = lib.emission_material("car.light", (1.0, 0.08, 0.06), 7.0 if braking else 1.3)
    parts = []
    # Floor and tub.
    parts.append(box("floor", (0, 0, 0.16), (1.9, 4.5, 0.1), mats["carbon"], 0.03))
    parts.append(box("tub", (0, 0.2, 0.42), (1.12, 3.9, 0.46), mats["paint"], 0.16, 6))
    # Sidepods sweeping up into the rear fenders.
    for sx in (-1, 1):
        parts.append(box(f"pod{sx}", (sx * 0.72, -0.25, 0.42), (0.5, 2.9, 0.42), mats["paint"], 0.17, 6))
        parts.append(box(f"fender{sx}", (sx * 0.82, -1.55, 0.58), (0.4, 1.05, 0.5), mats["paint"], 0.18, 6))
        parts.append(box(f"ffender{sx}", (sx * 0.8, 1.6, 0.52), (0.4, 0.95, 0.42), mats["paint"], 0.18, 4))
    # Engine cover (a fin up the middle) behind the cockpit.
    parts.append(box("cover", (0, -1.0, 0.72), (0.62, 1.9, 0.36), mats["paint"], 0.17, 6))
    parts.append(box("fin", (0, -1.0, 0.95), (0.04, 1.5, 0.24), mats["paint"], 0.02))
    parts.append(box("stripe", (0, -1.0, 0.905), (0.16, 1.9, 0.02), mats["gold"], 0.005))
    # Rear wing on two gold-edged endplates.
    parts.append(box("wing", (0, -2.1, 0.98), (1.86, 0.36, 0.05), mats["carbon"], 0.02))
    parts.append(box("wingedge", (0, -2.27, 1.0), (1.86, 0.02, 0.03), mats["gold"], 0.005))
    for sx in (-1, 1):
        parts.append(box(f"plate{sx}", (sx * 0.95, -2.1, 0.86), (0.04, 0.5, 0.4), mats["paint"], 0.01))
        parts.append(box(f"pylon{sx}", (sx * 0.25, -2.0, 0.84), (0.05, 0.12, 0.25), mats["carbon"], 0.01))
    # Diffuser, tail-light bar and the rain light.
    parts.append(box("diffuser", (0, -2.2, 0.26), (1.3, 0.2, 0.26), mats["carbon"], 0.02))
    parts.append(box("lightbar", (0, -2.13, 0.66), (1.4, 0.04, 0.035), light, 0.008))
    for sx in (-1, 1):
        parts.append(box(f"tail{sx}", (sx * 0.74, -2.12, 0.66), (0.22, 0.05, 0.08), light, 0.02))
    parts.append(box("rain", (0, -2.24, 0.42), (0.12, 0.03, 0.08), light, 0.01))
    # Wheels: wide rears, fronts mostly hidden.
    for sx in (-1, 1):
        wheel(f"rear{sx}", (sx * 0.86, -1.55, 0.36), 0.36, 0.42, mats["tyre"], mats["rim"])
        wheel(f"front{sx}", (sx * 0.86, 1.6, 0.34), 0.34, 0.34, mats["tyre"], mats["rim"])
    # The Captain in the cockpit: helmet and shoulders over the rim, facing forward (+y).
    cap = captain.build("drive", location=(0, 0.3, -0.12), height=1.45, rotation_z=math.pi, materials=SKINS[SKIN])
    hide(cap, ["helmet", "visor", "crownline", "neck", "neckring", "shoulder", "torso", "piping"])
    # The roll hoop behind his head.
    bpy.ops.mesh.primitive_torus_add(major_radius=0.2, minor_radius=0.035, location=(0, -0.12, 0.82), rotation=(math.radians(90), 0, 0))
    bpy.context.object.data.materials.append(mats["gold"])
    return cap


def render_racing():
    """The car from the chase camera at seven yaws (−5° … 5°), lights off and braking, plus each yaw's paint mask."""
    W, H = 920, 600
    yaws = [float(y) for y in OPT["yaws"].split(",")] if "yaws" in OPT else [-5.0, -3.3, -1.7, 0.0, 1.7, 3.3, 5.0]
    variants = OPT.get("variants", "car,brake,mask").split(",")
    frames = []
    for variant in variants:
        for i, yaw in enumerate(yaws):
            lib.reset(W, H, samples=SAMPLES if variant != "mask" else max(16, SAMPLES // 2), transparent=True)
            # The sunset: the environment for reflections, the low sun ahead-left raking the edges (rim light), a long soft
            # strip above and behind for a crisp highlight along the curves, a faint cool fill from the camera's side.
            sunset_world()
            # C4.8: a softer key and no specular pool: the long strip above is broad and dim (was 520 at 1.2), the rim
            # gentler (was 5200), the camera-side fill stronger so the car reads flat and even.
            lib.area_light((-7, 14, 2.2), (0, 0, 0.6), 3400, 6, (1.0, 0.55, 0.28))
            lib.area_light((0, -2.5, 5.5), (0, -0.5, 0.6), 300, 5.0, (1.0, 0.9, 0.82))
            lib.area_light((4, -7, 2.5), (0, 0, 0.5), 320, 8, (0.55, 0.65, 1.0))
            spec = {"base": (0.85, 0.85, 0.85), "metallic": 0.2, "roughness": 0.3, "coat": 1.0, "coat_rough": 0.02} if variant == "mask" else None
            build_car(variant == "brake", spec)
            if variant == "mask":
                # Everything but the paint is held out: what remains is the paint's own shading, to tint for skins.
                for o in bpy.data.objects:
                    if o.type == "MESH" and not any(m and m.name.startswith("car.paint") for m in o.data.materials):
                        o.is_holdout = True
            # Turn the car, not the camera, so the road stays still under it.
            for o in bpy.data.objects:
                if o.type in ("MESH", "EMPTY") and o.parent is None:
                    o.rotation_euler.z += math.radians(yaw)
                    o.location = Vector(o.location).copy()
                    x, y = o.location.x, o.location.y
                    c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
                    o.location.x, o.location.y = x * c - y * s, x * s + y * c
            lib.camera((0, -9.5, 3.1), (0, 0.6, 0.55), lens=58)
            lib.render(os.path.join(TMP, f"car-{variant}-{i}.png"))
    pack_racing(yaws)


def pack_racing(yaws):
    """Crops every variant to one shared box (so they overlay exactly) and records each yaw's car (alpha) bounds in it.

    python render_sports.py racing-pack   repacks the last renders in RENDER_TMP without rendering again.
    """
    names = [f"{v}-{i}" for v in ("car", "brake", "mask") for i in range(len(yaws))]
    imgs = {n: Image.open(os.path.join(TMP, f"car-{n}.png")).convert("RGBA") for n in names}
    alpha = lambda im: im.getchannel("A").point(lambda a: 255 if a > 24 else 0)
    box = None
    for n in names:
        b = alpha(imgs[n]).getbbox()
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    box = (box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2)
    frames = []
    d = os.path.join(PUBLIC, "racing")
    os.makedirs(d, exist_ok=True)
    total = 0
    for n in names:
        im = imgs[n].crop(box)
        path = os.path.join(d, f"{n}.webp")
        im.save(path, "WEBP", quality=82, method=6, alpha_quality=80)
        total += os.path.getsize(path)
    for i, yaw in enumerate(yaws):
        # The car's own extent (body, wheels and wing, alpha over 24) in the shared box: the bounds rule's width.
        b = alpha(imgs[f"car-{i}"].crop(box)).getbbox()
        frames.append({"yaw": yaw, "left": b[0], "top": b[1], "right": b[2], "bottom": b[3]})
    META["racing"] = {"w": box[2] - box[0], "h": box[3] - box[1], "frames": frames}
    print(f"  racing: {len(names)} sprites {box[2] - box[0]}x{box[3] - box[1]}, {total / 1024:.0f} KB")


# The skins' paints (stage 12 A4, 5 Dec 2026): each paint a real material, rendered as the mask is (everything but the
# paint held out) at the seven yaws, then cropped to the shared sprite box by matching the paint's coverage to the
# published mask (so a paint layer lies exactly where the mask does), into public/cosmetics/redrawn/racing.paint-<paint>-<i>.webp
# (a cosmetic: kept with the other looks' renders, outside the car's sprite set and its budget).
REDRAWN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../public/cosmetics/redrawn")
PAINTS = ("stripes", "gold", "neon")


def _car_x(nt, yaw):
    """The car's own across (x) at the shaded point: world position turned back by the yaw (every part turns about the
    world origin by the same angle)."""
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    c, s_ = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    a = nt.nodes.new("ShaderNodeMath")
    a.operation = "MULTIPLY"
    a.inputs[1].default_value = c
    nt.links.new(sep.outputs["X"], a.inputs[0])
    x = nt.nodes.new("ShaderNodeMath")
    x.operation = "MULTIPLY_ADD"
    x.inputs[1].default_value = s_
    nt.links.new(sep.outputs["Y"], x.inputs[0])
    nt.links.new(a.outputs[0], x.inputs[2])
    ab = nt.nodes.new("ShaderNodeMath")
    ab.operation = "ABSOLUTE"
    nt.links.new(x.outputs[0], ab.inputs[0])
    return ab


def _band(nt, value, lo, hi, soft=0.006):
    """1 inside [lo, hi] (soft edges), 0 outside."""
    a = nt.nodes.new("ShaderNodeMapRange")
    a.interpolation_type = "SMOOTHSTEP"
    a.inputs["From Min"].default_value = lo - soft
    a.inputs["From Max"].default_value = lo + soft
    nt.links.new(value.outputs[0], a.inputs["Value"])
    b = nt.nodes.new("ShaderNodeMapRange")
    b.interpolation_type = "SMOOTHSTEP"
    b.inputs["From Min"].default_value = hi + soft
    b.inputs["From Max"].default_value = hi - soft
    nt.links.new(value.outputs[0], b.inputs["Value"])
    m = nt.nodes.new("ShaderNodeMath")
    m.operation = "MULTIPLY"
    nt.links.new(a.outputs["Result"], m.inputs[0])
    nt.links.new(b.outputs["Result"], m.inputs[1])
    return m


def _emit(nt, b, colour, strength_socket_or_value):
    """Wires an emission colour and a strength (a node output or a number) into the BSDF."""
    b.inputs["Emission Color"].default_value = colour
    if isinstance(strength_socket_or_value, (int, float)):
        b.inputs["Emission Strength"].default_value = strength_socket_or_value
    else:
        nt.links.new(strength_socket_or_value, b.inputs["Emission Strength"])


def _scale(nt, socket, k):
    m = nt.nodes.new("ShaderNodeMath")
    m.operation = "MULTIPLY"
    m.inputs[1].default_value = k
    nt.links.new(socket, m.inputs[0])
    return m.outputs[0]


def paint_material(paint, yaw):
    """Joe's art rule for the paints (6 Dec 2026): bold colour, glow and shine, brighter than the flat tint they
    replace. Racing Stripes: a vivid candy blue under a mirror clear coat, two bold white stripes down the middle that
    carry a little light of their own so they stay white in the sunset. Molten Gold: bright yellow polished gold that
    glows from within, hot white-gold where the key light catches it, with slow molten ripples. Neon paint: a deep
    violet lacquer, a lit cyan stripe down the middle and a pink neon light along every edge that turns from the
    camera."""
    m = bpy.data.materials.new(f"car.paint.{paint}")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.03
    if paint == "stripes":
        x = _car_x(nt, yaw)
        stripe = _band(nt, x, STRIPES["lo"], STRIPES["hi"], 0.004)
        col = nt.nodes.new("ShaderNodeMix")
        col.data_type = "RGBA"
        nt.links.new(stripe.outputs[0], col.inputs["Factor"])
        col.inputs["A"].default_value = STRIPES["blue"]
        col.inputs["B"].default_value = (1.0, 1.0, 1.0, 1)
        nt.links.new(col.outputs["Result"], b.inputs["Base Color"])
        met = nt.nodes.new("ShaderNodeMapRange")
        met.inputs["To Min"].default_value = STRIPES["metal"]
        met.inputs["To Max"].default_value = 0.0
        nt.links.new(stripe.outputs[0], met.inputs["Value"])
        nt.links.new(met.outputs["Result"], b.inputs["Metallic"])
        b.inputs["Roughness"].default_value = 0.2
        # The blue's own glow (a little, so the candy reads saturated in the dusk) and the stripes' white light.
        glow = nt.nodes.new("ShaderNodeMix")
        glow.data_type = "RGBA"
        nt.links.new(stripe.outputs[0], glow.inputs["Factor"])
        glow.inputs["A"].default_value = STRIPES["blue"]
        glow.inputs["B"].default_value = (1.0, 1.0, 1.0, 1)
        nt.links.new(glow.outputs["Result"], b.inputs["Emission Color"])
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = STRIPES["blue_glow"]
        mr.inputs["To Max"].default_value = STRIPES["white_glow"]
        nt.links.new(stripe.outputs[0], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], b.inputs["Emission Strength"])
    elif paint == "gold":
        b.inputs["Base Color"].default_value = GOLD["base"]
        b.inputs["Metallic"].default_value = 1.0
        b.inputs["Roughness"].default_value = GOLD["rough"]
        b.inputs["Coat Weight"].default_value = GOLD["coat"]
        # Slow molten ripples: long noise, warped, as a gentle bump, and the same noise as a warm inner glow, hotter in
        # the ripples' crests.
        tc = nt.nodes.new("ShaderNodeTexCoord")
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 2.2
        n.inputs["Detail"].default_value = 3
        n.inputs["Distortion"].default_value = 1.6
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.12
        nt.links.new(n.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        hot = nt.nodes.new("ShaderNodeMapRange")
        hot.inputs["From Min"].default_value = 0.45
        hot.inputs["From Max"].default_value = 0.7
        hot.inputs["To Min"].default_value = GOLD["glow"]
        hot.inputs["To Max"].default_value = GOLD["glow_hot"]
        nt.links.new(n.outputs["Fac"], hot.inputs["Value"])
        _emit(nt, b, GOLD["glow_colour"], hot.outputs["Result"])
    else:
        b.inputs["Base Color"].default_value = NEON["base"]
        b.inputs["Metallic"].default_value = 0.4
        b.inputs["Roughness"].default_value = 0.25
        x = _car_x(nt, yaw)
        cyan = _band(nt, x, 0.0, NEON["stripe"], 0.006)
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.3
        edge = nt.nodes.new("ShaderNodeMapRange")
        edge.inputs["From Min"].default_value = NEON["edge_from"]
        edge.inputs["From Max"].default_value = 0.9
        nt.links.new(lw.outputs["Facing"], edge.inputs["Value"])
        col = nt.nodes.new("ShaderNodeMix")
        col.data_type = "RGBA"
        nt.links.new(cyan.outputs[0], col.inputs["Factor"])
        col.inputs["A"].default_value = (1.0, 0.12, 0.72, 1)
        col.inputs["B"].default_value = (0.0, 0.78, 1.0, 1)
        nt.links.new(col.outputs["Result"], b.inputs["Emission Color"])
        add = nt.nodes.new("ShaderNodeMath")
        add.operation = "ADD"
        nt.links.new(_scale(nt, cyan.outputs[0], NEON["cyan_glow"]), add.inputs[0])
        nt.links.new(_scale(nt, edge.outputs["Result"], NEON["edge_glow"]), add.inputs[1])
        nt.links.new(add.outputs[0], b.inputs["Emission Strength"])
    return m


STRIPES = {"lo": 0.06, "hi": 0.19, "blue": (0.004, 0.05, 0.85, 1), "metal": 0.35, "blue_glow": 0.08, "white_glow": 0.9}
GOLD = {"base": (1.0, 0.6, 0.07, 1), "rough": 0.16, "coat": 0.25, "glow_colour": (1.0, 0.42, 0.03, 1), "glow": 0.12, "glow_hot": 0.6}
STANDARD_VIEW = set(OPT.get("standard", "stripes,gold,neon").split(","))
NEON = {"base": (0.02, 0.012, 0.13, 1), "stripe": 0.065, "cyan_glow": 3.2, "edge_from": 0.72, "edge_glow": 4.0}


def render_paints():
    W, H = 920, 600
    yaws = [-5.0, -3.3, -1.7, 0.0, 1.7, 3.3, 5.0]
    only = OPT.get("paints", ",".join(PAINTS)).split(",")
    d = os.path.join(PUBLIC, "racing")
    total = 0
    frames = [int(k) for k in OPT["frames"].split(",")] if "frames" in OPT else range(len(yaws))
    for paint in only:
        for i, yaw in enumerate(yaws):
            if i not in frames:
                continue
            lib.reset(W, H, samples=max(64, SAMPLES), transparent=True)
            sunset_world()
            lib.area_light((-7, 14, 2.2), (0, 0, 0.6), 3400, 6, (1.0, 0.55, 0.28))
            lib.area_light((0, -2.5, 5.5), (0, -0.5, 0.6), 900, 5.0, (1.0, 0.92, 0.85))
            lib.area_light((4, -7, 2.5), (0, 0, 0.5), 520, 8, (0.55, 0.65, 1.0))
            # The paints' own front light, from just above the camera, so their colour reads as boldly as the tint.
            lib.area_light((0, -8, 4.2), (0, 0.6, 0.6), 700, 4, (1.0, 0.97, 0.92))
            if paint == "gold":
                # The hot highlight: a small, bright key over the left shoulder.
                lib.area_light((-2.4, -3.5, 4.5), (0, 0.4, 0.8), 900, 0.7, (1.0, 0.95, 0.85))
            if paint in STANDARD_VIEW:
                # Bold colour (Joe's rule): AgX would wash the lit cyan and pink, the candy blue and the gold towards
                # white; Standard keeps their hue.
                bpy.context.scene.view_settings.view_transform = "Standard"
            build_car(False, CAR["paint"])
            pm = paint_material(paint, yaw)
            for o in bpy.data.objects:
                if o.type != "MESH":
                    continue
                if any(m and m.name.startswith("car.paint") for m in o.data.materials):
                    for k, m in enumerate(o.data.materials):
                        if m and m.name.startswith("car.paint"):
                            o.data.materials[k] = pm
                else:
                    o.is_holdout = True
            for o in bpy.data.objects:
                if o.type in ("MESH", "EMPTY") and o.parent is None:
                    o.rotation_euler.z += math.radians(yaw)
                    x, y = o.location.x, o.location.y
                    c, s_ = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
                    o.location.x, o.location.y = x * c - y * s_, x * s_ + y * c
            lib.camera((0, -9.5, 3.1), (0, 0.6, 0.55), lens=58)
            raw = os.path.join(TMP, f"car-paint-{paint}-{i}.png")
            lib.render(raw)
            total += _place_on_mask(raw, os.path.join(REDRAWN, f"racing.paint-{paint}-{i}.webp"), os.path.join(d, f"mask-{i}.webp"))
    print(f"  paints: {total / 1024:.0f} KB")


def _place_on_mask(raw, dest, mask_path):
    """Crops a full paint render to the shared sprite box: the offset where its coverage matches the published mask's."""
    import numpy as np

    im = Image.open(raw).convert("RGBA")
    mask = Image.open(mask_path).convert("RGBA")
    a = np.asarray(im.getchannel("A")) > 128
    m = np.asarray(mask.getchannel("A")) > 128
    ay, ax = np.nonzero(a)
    my, mx = np.nonzero(m)
    oy, ox = int(ay.min() - my.min()), int(ax.min() - mx.min())
    best = None
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            y0, x0 = oy + dy, ox + dx
            crop = a[y0:y0 + m.shape[0], x0:x0 + m.shape[1]]
            if crop.shape != m.shape:
                continue
            iou = (crop & m).sum() / max(1, (crop | m).sum())
            if best is None or iou > best[0]:
                best = (iou, x0, y0)
    iou, x0, y0 = best
    if iou < 0.97:
        raise SystemExit(f"{raw}: the paint does not match the mask (IoU {iou:.3f})")
    out_im = im.crop((x0, y0, x0 + m.shape[1], y0 + m.shape[0]))
    out_im.save(dest, "WEBP", quality=84, method=6, alpha_quality=80)
    print(f"  {os.path.basename(dest)}: IoU {iou:.3f}")
    return os.path.getsize(dest)


def write_data():
    old = {}
    if os.path.exists(DATA):
        txt = open(DATA).read()
        start = txt.find("= ") + 2
        try:
            old = json.loads(txt[start:txt.rfind(";")])
        except ValueError:
            old = {}
    old.update(META)
    with open(DATA, "w") as f:
        f.write("// Written by docs/design/game-art/sports/render_sports.py: the rendered sprites' sizes and anchors.\n")
        f.write("// eslint-disable\n")
        f.write("export const SPORTS_SPRITES = " + json.dumps(old, indent=1) + ";\n")


for g in ARGS or ["pool", "curling", "racing"]:
    {"pool": render_pool, "curling": render_curling, "racing": render_racing, "racing-pack": lambda: pack_racing([-5.0, -3.3, -1.7, 0.0, 1.7, 3.3, 5.0]), "paints": render_paints}[g]()
if not PREVIEW:
    write_data()
