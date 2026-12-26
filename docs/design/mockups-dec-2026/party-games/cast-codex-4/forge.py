"""Cycles studies of the round-three armour on the signed Captain."""

import sys, json
from pathlib import Path
from math import sin, cos, pi
import numpy as np
from mathutils import Matrix, Vector as V
from bpy_extras.object_utils import world_to_camera_view

jobs = sys.argv[sys.argv.index("--") + 2 :]
sys.argv = sys.argv[: sys.argv.index("--") + 2]
sys.path.insert(0, str(Path("../cast-codex-3").resolve()))
import picks as p
from picks import r, root, Mount, surface, rgb

# Helmet, finish basis, energy, kit, body. The same pieces follow the action pose.
looks = {
    "captain": (0, 3, 1, 0, 0),
    "switch": (1, 1, 4, 2, 1),
    "bank": (8, 6, 1, 4, 4),
    "luna": (3, 2, 2, 1, 2),
    "relay": (7, 7, 2, 5, 2),
    "surge": (12, 8, 1, 7, 3),
    "veil": (6, 4, 4, 8, 2),
}
# enamel, rim or interference colour, trim, luminous glass, metalness, satin roughness
finishes = {
    "switch": ("bd0014", "ff3322", "e5b383", "fff3ce", 0.45, 0.215),
    "bank": ("ed9207", "ffcc26", "8e4514", "1bffff", 0.83, 0.27),
    "luna": ("f5f7fb", "ccecff", "cf5421", "ff7014", 0.17, 0.23),
    "relay": ("008450", "3ef9bc", "d6a353", "c7ff31", 0.49, 0.235),
    "surge": ("0c36d0", "159eff", "afc9da", "32edff", 0.56, 0.18),
    "veil": ("270646", "8717db", "834ecd", "ebadff", 0.54, 0.21),
}
original = p.materials


def finish(f, l):
    base, rim, accent, emit, metal, rough = finishes[who]
    p.lights[l] = emit
    original(f, l)
    surface("T", accent, 0.68, 0.26)
    surface("edge", rim, 0.76, 0.26)
    surface("D", "11141d", 0.52, 0.29)
    tree = r.mats["P"].node_tree
    bs = tree.nodes.get("Principled BSDF")
    q = bs.inputs
    q["Metallic"].default_value = metal
    q["Coat Weight"].default_value = 0.62 if who != "bank" else 0.28
    q["Coat Roughness"].default_value = 0.142

    def node(t):
        return tree.nodes.new("ShaderNode" + t)

    def link(a, o, c, u):
        tree.links.new(a.outputs[o], c.inputs[u])

    def gradient(source, socket, stops):
        n = node("ValToRGB")
        ramp = n.color_ramp
        ramp.elements.remove(ramp.elements[1])
        for j, (where, colour) in enumerate(stops):
            e = ramp.elements.new(where) if j else ramp.elements[0]
            e.position = where
            e.color = rgb(colour)
        link(source, socket, n, 0)
        return n

    # Preserve brushed normals and the raised lozenges, tune the enamel separately.
    for n in tree.nodes:
        if n.type == "MAP_RANGE":
            n.inputs[3].default_value = rough - 0.104
            n.inputs[4].default_value = rough + 0.104
    layer = node("LayerWeight")
    face = gradient(
        layer, "Facing", [(0, base), (0.46, base), (0.86, rim), (1, accent)]
    )
    pos = node("NewGeometry")
    if who == "bank":
        relief = next(
            n
            for n in tree.nodes
            if n.type == "BUMP" and n.inputs["Distance"].default_value > 0.003
        )
        tread = relief.inputs["Height"].links[0].from_node
        face = gradient(
            tread, 0, [(0, "d08206"), (0.1, "98500a"), (0.33, "ffd452"), (1, "ffe195")]
        )
    if who in ["relay", "luna", "surge"]:
        q["Thin Film IOR"].default_value = 1.37
        q["Thin Film Thickness"].default_value = 470 if who == "relay" else 330
    if who == "switch":
        # Thin dark red weave under clear candy lacquer.
        waves = []
        for direction in ("DIAGONAL", "Z"):
            wave = node("TexWave")
            wave.bands_direction = direction
            wave.inputs["Scale"].default_value = 63
            link(pos, "Position", wave, "Vector")
            waves.append(wave)
        woven = node("Math")
        woven.operation = "MULTIPLY"
        for j, w in enumerate(waves):
            link(w, 0, woven, j)
        coat = node("MixRGB")
        coat.inputs[2].default_value = rgb("54000e")
        link(woven, 0, coat, 0)
        link(face, 0, coat, 1)
        face = coat
    if who == "veil":
        # Two continuous, displaced noise fields travel beneath a fixed reflective coat.
        # The offsets trace circles so phase 1 meets phase 0 without a dissolve.
        global offsets
        offsets = []
        for j, scale in enumerate((4.6, 12.5)):
            shift = node("VectorMath")
            shift.operation = "ADD"
            link(pos, "Position", shift, 0)
            offsets.append(shift.inputs[1])
            density = node("TexNoise")
            density.inputs["Scale"].default_value = scale
            density.inputs["Detail"].default_value = 4.5
            density.inputs["Distortion"].default_value = 0.72
            link(shift, 0, density, "Vector")
            if j == 0:
                face = gradient(
                    density,
                    "Fac",
                    [
                        (0.22, "070116"),
                        (0.42, "24033f"),
                        (0.54, "480383"),
                        (0.65, "9118e8"),
                        (0.84, "2c095f"),
                    ],
                )
                cloud = gradient(
                    density,
                    "Fac",
                    [
                        (0.27, "070017"),
                        (0.43, "250244"),
                        (0.545, "5802be"),
                        (0.625, "ab31ff"),
                        (0.68, "3e057d"),
                        (0.84, "0a0324"),
                    ],
                )
            else:
                filaments = gradient(
                    density,
                    "Fac",
                    [
                        (0.3, "000000"),
                        (0.565, "090011"),
                        (0.59, "7824da"),
                        (0.612, "140321"),
                        (0.7, "080011"),
                        (0.74, "f3c4ff"),
                    ],
                )
        glow = node("MixRGB")
        glow.blend_type = "ADD"
        glow.inputs[0].default_value = 0.76
        link(cloud, 0, glow, 1)
        link(filaments, 0, glow, 2)
        link(glow, 0, bs, "Emission Color")
        q["Emission Strength"].default_value = 0.84
        q["Coat Weight"].default_value = 0.25
        phase(0)
    link(face, 0, bs, "Base Color")
    if who != "veil":
        link(face, 0, bs, "Emission Color")
        q["Emission Strength"].default_value = 0.126 if who != "luna" else 0.058


def phase(t):
    for j, v in enumerate(offsets):
        a = (1 - 2 * j) * 2 * pi * t
        v.default_value = (
            0.026 * cos(a),
            (0.114 - 0.065 * j) * sin(a),
            (0.128 - 0.086 * j) * cos(a),
        )


p.materials = finish


def rig(action):
    data = np.load(root / (action + ".npz"))
    p.J = p.prev.J = data
    p.H = p.prev.H = Mount(data["hed"], data["Rh"])
    p.C = p.prev.C = Mount(data["chs"], data["Rc"])
    p.prev.action = action
    p.setup(*looks[who])
    r.scene.render.use_persistent_data = True
    return data


def render(job):
    global who
    mode, who = job.split("-")
    if mode in ("studio", "test", "loop"):
        rig("captain")
        if mode == "loop":
            for j in range(40):
                phase(j / 40)
                p.shoot("flow%02d" % j, -0.48, 1.637, 1.105, 480, 480, 5, 0.62)
        elif mode == "test":
            p.shoot("test-" + who, -0.38, 1.065, 2.47, 258, 392, 5)
        else:
            p.shoot("full-" + who, -0.38, 1.065, 2.47, 594, 910, 13)
            if who != "captain":
                p.shoot("head-" + who, -0.48, 1.637, 1.105, 628, 594, 13)
    else:
        games()


def skis(data):
    """Fit a pair of sprung tips and poles to the signed boots and gloves."""
    stage = Mount((0, 0, 0), Matrix.Identity(3))
    for s, n in [(-1, "R"), (1, "L")]:
        x, y, z = map(float, data["an" + n])
        stage.slab("D", y, -0.028, x, 0.121, 0.041, 1.75, 0.014)
        stage.slab("P", y, -0.008, x, 0.114, 0.017, 1.735, 0.008)
        stage.slab("G", y, 0.003, x - 0.67, 0.068, 0.012, 0.094)
        for j in range(3):
            stage.slab("T", y, 0.004, x - 0.43 - 0.055 * j, 0.098, 0.012, 0.022)
        stage.wire(
            "P",
            [(y, -0.014, x + 0.84), (y, -0.014, x + 0.924), (y, 0.035, x + 1.014)],
            0.046,
        )
        grip = V(data["wr" + n]) + V(data["Rhand" + n][:, 0]) * 0.073

        def tip(t):
            p = grip.lerp(V((x - 0.94, y + 0.63 * s, 0.042)), t)
            return (p.y, p.z, p.x)

        stage.rod("D", tip(-0.044), tip(1), 0.019)
        stage.rod("P", tip(0.11), tip(0.85), 0.023)
        stage.rod("K", tip(0.923), tip(0.961), 0.065)
        stage.rod("G", tip(0.86), tip(0.904), 0.021)


def games():
    for action, angle, z, span, tilt in [
        ("ski", -2.94, 0.836, 3.33, 3.34),
        ("climb", 1.64, 1.136, 2.95, 0.48),
        ("swing", -1.27, 1.18, 3.57, 0.47),
    ]:
        data = rig(action)
        if action == "ski":
            skis(data)
        # K2's cloth hangs on the climb, streams behind the other two poses.
        if who == "switch" and action != "climb":
            for o in r.scene.objects:
                if o.type == "MESH" and len(o.data.vertices) == 45 * 35:
                    for v in o.data.vertices:
                        t = v.index // 35 / 44
                        v.co.x -= t * t * 0.5
                        v.co.z += t * t * 0.45
                if o.type == "CURVE":
                    for sp in o.data.splines:
                        if len(sp.points) == 45:
                            for j, v in enumerate(sp.points):
                                t = j / 44
                                v.co.x -= t * t * 0.5
                                v.co.z += t * t * 0.45
        tag = who + "-" + action
        # Let sunlight strike the skier's back. All suits use the same lighting.
        if action == "ski":
            for o in r.scene.objects:
                if o.type == "LIGHT" and o.location.x < 0:
                    o.data.energy *= 0.63
        p.shoot(tag, angle, z, span, 300, 300, 7, 0.91, tilt)
        scene = r.scene
        palm = V(data["wrL"]) + V(data["RhandL"][:, 0]) * 0.071
        uv = world_to_camera_view(scene, scene.camera, palm)
        (root / (tag + ".json")).write_text(
            json.dumps({"L": [300 * uv.x, 300 * (1 - uv.y)]})
        )
        data.close()


for job in jobs:
    render(job)
