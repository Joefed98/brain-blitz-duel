"""Cycles studies of the round-three armour on the signed Captain."""

import sys, json
from pathlib import Path
from math import sin, cos, pi
import numpy as np
from mathutils import Matrix, Vector as V
from bpy_extras.object_utils import world_to_camera_view

jobs = sys.argv[sys.argv.index("--") + 2 :]
sys.argv = sys.argv[: sys.argv.index("--") + 2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import picks as p
from picks import r, root, Mount, surface, rgb

# Helmet, finish basis, energy, body. The same pieces follow the action pose.
looks = {
    "captain": (0, 3, 1, 0),
    "switch": (1, 1, 4, 1),
    "bank": (8, 6, 1, 4),
    "luna": (3, 2, 2, 2),
    "relay": (7, 7, 2, 2),
    "surge": (12, 8, 1, 3),
    "veil": (6, 4, 4, 2),
}
# enamel, rim or interference colour, trim, luminous glass, metalness, satin roughness
finishes = {
    "switch": ("bd0014", "ff3322", "e5b383", "ff3223", 0.45, 0.215),
    "bank": ("ed9207", "ffcc26", "8e4514", "ffb10a", 0.83, 0.27),
    "luna": ("f5f7fb", "ccecff", "cf5421", "dbfaff", 0.17, 0.23),
    "relay": ("008450", "3ef9bc", "d6a353", "33ffab", 0.49, 0.235),
    "surge": ("0c36d0", "159eff", "afc9da", "218dff", 0.56, 0.18),
    "veil": ("270646", "8717db", "834ecd", "ae38ff", 0.54, 0.21),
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


old_head = p.head


def compact(h):
    # Helmets are built in head-local space, independent of world pose.
    H = p.H
    existing = set(r.scene.objects)
    if h == 6:
        # The hood and the backpack ring are gone. The field coil is now
        # recessed in a pair of concentric channels over the glass.
        p.shell(
            H,
            "P",
            [
                (-0.133, 0.084, 0.098, 0),
                (-0.068, 0.133, 0.144, 0),
                (0.041, 0.137, 0.145, -0.008),
                (0.101, 0.117, 0.126, -0.01),
                (0.137, 0.069, 0.082, -0.012),
            ],
            24,
            0.87,
        )
        p.prev.i = 6
        rims = set(r.scene.objects)
        p.prev.visor(H)
        # Joe's condition (27 December 2026): nothing on this helmet covers his window. The brow light ends on the
        # rim (`clear` below) and the rim over the glass is drawn thinner than the other suits'.
        for o in set(r.scene.objects) - rims:
            if o.type == "CURVE" and o.name.split(".")[0] in "DS":
                o.data.bevel_depth *= 0.45

        def clear(x, z):
            """Above the window's top edge (squad.py `visor`, suit 6) by the brow light's own thickness."""
            a = min(1.0, abs(x) / (0.177 * 0.894 * sin(1.22)))
            return z > 0.063 - 0.027 * a + 0.014

        for rad, k, w, depth in [
            (0.126, "D", 0.013, 0.061),
            (0.12, "G", 0.003, 0.078),
            (0.107, "P", 0.011, 0.091),
            (0.101, "G", 0.003, 0.104),
        ]:
            H.wire(
                k,
                [
                    (rad * cos(u), rad * sin(u) - 0.008, depth + 0.028 * sin(u))
                    for u in np.linspace(-0.45, pi + 0.45, 49)
                    if clear(rad * cos(u), rad * sin(u) - 0.008)
                ],
                w,
            )
        H.panel(
            "D",
            [
                (-0.092, -0.046),
                (0, -0.085),
                (0.092, -0.046),
                (0.062, -0.114),
                (0, -0.137),
                (-0.062, -0.114),
            ],
            0.128,
            0.027,
        )
        for j in range(-2, 3):
            H.slab("S", j * 0.015, -0.099, 0.146, 0.006, 0.024, 0.008, 0.002)
        for s in [-1, 1]:
            H.wire(
                "G",
                [
                    (s * 0.089, -0.057, 0.148),
                    (s * 0.045, -0.085, 0.153),
                    (s * 0.03, -0.085, 0.153),
                ],
                0.003,
            )
    else:
        old_head(h)
    p.b.context.view_layer.update()
    anchor = p.mesh("K", [(0, 0, 1)], [], smooth=False)
    for o in set(r.scene.objects) - existing - {anchor}:
        o.parent = anchor
    scale = {
        1: (0.86, 0.72, 0.77),
        3: (0.84, 0.76, 0.77),
        6: (0.86, 0.95, 1),
        7: (0.83, 0.72, 0.86),
        8: (0.83, 0.68, 0.79),
        12: (0.83, 0.69, 0.83),
    }[h]
    T = Matrix.Translation(H.p) @ H.R.to_4x4()
    # A parent cannot store a sheared scale in Blender. Use the parent inverse
    # to retain the exact transform for tilted and side-facing helmets.
    anchor.matrix_world = Matrix.Identity(4)
    for o in set(r.scene.objects) - existing - {anchor}:
        o.matrix_parent_inverse = T @ Matrix.Diagonal((*scale, 1)) @ T.inverted()


p.head = compact


def mantle(data):
    # Use the Captain's actual cloth, including his pose-specific drape.
    base, rim, accent, emit, *_ = finishes[who]
    surface("mantle", base, 0.32, 0.38, 0.16)
    surface("lining", rim, 0.43, 0.34, 0.26)
    for key in data.files:
        if key.startswith(("v_drape", "v_lining", "v_print", "v_trim_clasp")):
            k = "lining" if key.startswith("v_lining") else "mantle"
            if key.startswith("v_print"):
                k = "K"
            if key.startswith("v_trim"):
                k = "G"
            p.mesh(k, data[key].tolist(), data["f_" + key[2:]].tolist(), smooth=True)
    for k, strength in [("G", 6), ("V", 3.4)]:
        bs = r.mats[k].node_tree.nodes.get("Principled BSDF")
        bs.inputs["Emission Strength"].default_value = strength
    for s in [-1, 1]:
        plate = Mount(
            p.C(0.112 * s, 0.053, 0.152), p.C.R @ Matrix.Rotation(s * 0.365, 3, "Z")
        )
        plate.wire(
            "G",
            [
                (s * x, z, 0.038)
                for x, z in [
                    (-0.055, 0.063),
                    (0.016, 0.116),
                    (0.077, 0.096),
                    (0.093, 0.024),
                    (0.063, -0.035),
                ]
            ],
            0.0034,
        )


def rig(action):
    data = np.load(root / (action + ".npz"))
    p.J = p.prev.J = data
    p.H = p.prev.H = Mount(data["hed"], data["Rh"])
    p.C = p.prev.C = Mount(data["chs"], data["Rc"])
    p.prev.action = action
    h, f, l, weight = looks[who]
    p.setup(h, f, l, 0, weight)
    if h:
        mantle(data)
    r.scene.render.use_persistent_data = True
    return data


def render(job):
    global who
    mode, who = job.split("-")
    if mode in ("studio", "test", "loop"):
        rig("captain")
        if mode == "loop":
            # Sweep a narrow physical softbox across the armour. The angular
            # motion repeats in reverse. Veil's plasma makes a full revolution.
            p.b.ops.object.light_add(type="AREA")
            light = p.b.context.object
            light.data.shape = "RECTANGLE"
            light.data.size = 0.27
            light.data.size_y = 2.7
            light.data.energy = 360
            light.data.color = rgb("ecf8ff")[:3]
            for j in range(24 if who == "veil" else 13):
                if who == "veil":
                    phase(j / 24)
                angle = 0.38 - 1.55 * cos(2 * pi * j / 24)
                light.location = (2.3 * cos(angle), 2.3 * sin(angle), 2.05)
                light.rotation_euler = (
                    (V((0, 0, 1.65)) - light.location)
                    .to_track_quat("-Z", "Y")
                    .to_euler()
                )
                p.shoot(
                    "flow-%s-%02d" % (who, j), -0.48, 1.675, 0.935, 264, 250, 4, 0.78
                )
        elif mode == "test":
            p.shoot("test-" + who, -0.38, 1.065, 2.47, 258, 392, 5)
        else:
            p.shoot("full-" + who, -0.38, 1.065, 2.47, 594, 910, 13)
            p.shoot("head-" + who, -0.48, 1.675, 0.935, 628, 594, 11)
    else:
        games(mode)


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


def games(mode):
    for action, angle, z, span, tilt in [
        ("ski", -2.94, 0.836, 3.33, 3.34),
        ("climb", 1.64, 1.136, 2.95, 0.48),
        ("swing", -0.59, 1.18, 3.57, 0.47),
    ]:
        if mode != "play" and mode != action:
            continue
        data = rig(action)
        if action == "ski":
            skis(data)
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
