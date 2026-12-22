"""Gemstone's other pieces: the treasure chest (shut and open), the stone, the ice, the four specials' settings."""
from kit import *
import numpy as np

WOOD, WOOD2, GOLD, IRON = "#6E2C12", "#4A1B0A", "#FFB52E", "#3A2A20"


def lights(k=1.0):
    world((0.35, 0.33, 0.45), 0.55)
    area((-3, -2.5, 4.5), (0, 0, 0.3), 420 * k, 2.0, (1, 0.94, 0.84))
    area((3.2, -1.5, 2.2), (0, 0, 0.3), 120 * k, 1.5, (0.7, 0.78, 1))
    area((0, 3, 3.2), (0, 0, 0.5), 200 * k, 1.5, (1, 0.8, 1))


def chest(open_=False):
    wood, dark = pbr("wood", WOOD, rough=0.42, coat=0.5), pbr("dark", WOOD2, rough=0.6)
    gold = pbr("gold", GOLD, metal=1, rough=0.2)
    box("body", (2.0, 1.3, 0.92), (0, 0, 0.46), wood, 0.07)
    for z in (0.1, 0.84): box("band", (2.08, 1.38, 0.13), (0, 0, z), gold, 0.035)
    for x in (-0.86, 0.86): box("strap", (0.2, 1.42, 0.96), (x, 0, 0.47), gold, 0.04)
    for x in (-0.42, 0, 0.42): box("seam", (0.02, 1.32, 0.6), (x, 0, 0.47), dark)
    parts = []
    lid = cyl("lid", 0.66, 2.0, (0, 0, 0.93), wood, 48, 0.05, (0, math.pi / 2, 0))
    parts.append(lid)
    for x in (-0.86, 0.86): parts.append(cyl("rib", 0.72, 0.2, (x, 0, 0.93), gold, 48, 0.03, (0, math.pi / 2, 0)))
    for o in parts:  # keep the upper half only
        active(o)
        bpy.ops.object.modifier_apply(modifier="b")
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.bisect(plane_co=(0, 0, 0.93), plane_no=(0, 0, 1), clear_inner=True, use_fill=True)
        bpy.ops.object.mode_set(mode="OBJECT")
    edge = [box("lipf", (2.06, 0.1, 0.12), (0, -0.66, 0.97), gold, 0.03), box("lipb", (2.06, 0.1, 0.12), (0, 0.66, 0.97), gold, 0.03)]
    lock = [cyl("lock", 0.24, 0.12, (0, -0.74, 0.86), gold, 32, 0.03, (math.pi / 2, 0, 0)), cyl("hole", 0.07, 0.14, (0, -0.76, 0.88), dark, 16, 0, (math.pi / 2, 0, 0)), box("slot", (0.06, 0.14, 0.14), (0, -0.76, 0.8), dark)]
    if open_:
        e = bpy.data.objects.new("hinge", None)
        bpy.context.collection.objects.link(e)
        e.location = (0, 0.66, 0.95)
        bpy.context.view_layer.update()
        for o in parts + edge + lock:
            o.parent = e
            o.matrix_parent_inverse = e.matrix_world.inverted()
        e.rotation_euler = (math.radians(-78), 0, 0)
        glow = pbr("glow", "#FFC23A", emit="#FFB020", k=5)
        box("inner", (1.8, 1.1, 0.1), (0, 0, 0.8), glow)
        rng = np.random.default_rng(3)
        coin = pbr("coin", "#FFC63A", metal=1, rough=0.18, emit="#FF9A10", k=0.5)
        for i in range(70):
            x, y = rng.uniform(-0.82, 0.82), rng.uniform(-0.48, 0.48)
            cyl("c", 0.15, 0.04, (x, y, 0.92 + 0.34 * (1 - (x / 0.95) ** 2) * (1 - (y / 0.6) ** 2) * rng.uniform(0.6, 1)), coin, 20, 0.008, tuple(rng.uniform(-0.6, 0.6, 3)))


def rock():
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
    o = bpy.context.object
    rng = np.random.default_rng(5)
    for v in o.data.vertices:
        v.co *= 1 + rng.uniform(-0.12, 0.05)
        v.co.x = max(-0.86, min(0.86, v.co.x)); v.co.y = max(-0.86, min(0.86, v.co.y))
    o.scale = (0.98, 0.98, 0.6)
    o.data.materials.append(pbr("rock", "#8A84A0", rough=0.55, coat=0.15))
    bevel(o, 0.035, 2, 5)
    seam = pbr("seam", "#1B1628", rough=1)
    for a, b in (((-0.2, 0.75), (0.08, 0.2)), ((0.08, 0.2), (-0.16, -0.12)), ((-0.16, -0.12), (0.18, -0.7)), ((0.08, 0.2), (0.6, 0.34))):
        dx, dy = b[0] - a[0], b[1] - a[1]
        box("crack", (math.hypot(dx, dy) + 0.05, 0.07, 0.5), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.36), seam, 0.02, (0, 0, math.atan2(dy, dx)))


def top_lights():
    world((0.3, 0.3, 0.42), 0.5)
    area((-2.4, 2.8, 3.6), (0, 0, 0), 260, 1.4, (1, 0.96, 0.9))
    area((2.6, -2.0, 2.0), (0, 0, 0), 90, 1.0, (0.7, 0.8, 1))


def setting(kind):
    """A special's gold setting, laid over the gem it was made from: its shape says what it clears."""
    gold = pbr("gold", GOLD, metal=1, rough=0.16)
    white = pbr("white", "#FFF6DC", metal=0.0, rough=0.2, coat=1, emit="#FFE9B0", k=0.55)
    if kind == "bomb":  # a round charge with a lit fuse
        ball("b", 0.5, (0, -0.1, 0.1), pbr("iron", "#15121F", metal=0.5, rough=0.18, coat=1), (1, 1, 0.7))
        torus("ring", 0.56, 0.085, (0, -0.1, 0.05), gold)
        cyl("cap", 0.15, 0.2, (0.33, 0.33, 0.28), gold, 24, 0.03, (math.radians(-50), math.radians(42), 0))
        ball("spark", 0.17, (0.52, 0.56, 0.4), pbr("sp", "#FFD070", emit="#FFB030", k=9))
    elif kind == "cross":  # four arrows: its row and its column
        for k in range(4):
            a = k * math.pi / 2
            o = link("arm", [(0.12, -0.12, 0.1), (0.5, -0.12, 0.1), (0.5, -0.3, 0.1), (0.92, 0, 0.1), (0.5, 0.3, 0.1), (0.5, 0.12, 0.1), (0.12, 0.12, 0.1)] + [(0.12, -0.12, 0.3), (0.5, -0.12, 0.3), (0.5, -0.3, 0.3), (0.92, 0, 0.3), (0.5, 0.3, 0.3), (0.5, 0.12, 0.3), (0.12, 0.12, 0.3)],
                     [tuple(range(7, 14)), tuple(reversed(range(7)))] + [(i, (i + 1) % 7, (i + 1) % 7 + 7, i + 7) for i in range(7)], white)
            o.rotation_euler = (0, 0, a)
            bevel(o, 0.03, 2)
        cyl("hub", 0.2, 0.3, (0, 0, 0.2), gold, 32, 0.04)
    elif kind == "star":  # four long points on the diagonals
        V, F = [(0, 0, 0.42)], []
        for k in range(8):
            a = math.pi / 4 + k * math.pi / 4
            r = 1.02 if k % 2 == 0 else 0.27
            V.append((math.cos(a) * r, math.sin(a) * r, 0.1))
        for k in range(8): F.append((0, 1 + k, 1 + (k + 1) % 8))
        link("st", V, F, white)
        torus("ring", 0.4, 0.05, (0, 0, 0.14), gold)
    else:  # the Jackpot: a crown of the four, ringed
        torus("ring", 0.84, 0.1, (0, 0, 0.1), gold)
        V, F = [(0, 0, 0.55)], []
        for k in range(16):
            a = math.pi / 2 + k * math.pi / 8
            r = (0.74 if k % 4 == 0 else 0.6) if k % 2 == 0 else 0.3
            V.append((math.cos(a) * r, math.sin(a) * r, 0.1))
        for k in range(16): F.append((0, 1 + k, 1 + (k + 1) % 16))
        link("st", V, F, white)
        for k in range(8):
            a = k * math.pi / 4 + math.pi / 8
            ball("bead", 0.1, (math.cos(a) * 0.84, math.sin(a) * 0.84, 0.16), pbr("bd", ["#FF3040", "#2F7BFF", "#19D676", "#FF4FC6"][k % 4], rough=0.05, coat=1, emit=["#FF3040", "#2F7BFF", "#19D676", "#FF4FC6"][k % 4], k=0.5), seg=20)


if __name__ == "__main__":
    for tag, op in (("chest", False), ("chest-open", True)):
        if want(tag):
            reset(320, 320, 72, "AgX - Punchy")
            chest(op)
            lights(1.35)
            cam((-1.5, -5.4, 4.0) if not op else (-1.0, -5.4, 3.4), (0, 0, 0.72 if not op else 0.98), ortho=2.75 if not op else 3.5)
            render(tag, size=224 if not op else 288)
    if want("stone"):
        reset(256, 256, 64, "None", "Standard")
        rock(); top_lights(); cam((0, 0, 6), (0, 0, 0), ortho=2.06)
        render("stone", size=160)
    for kind in ("bomb", "cross", "star", "jackpot"):
        if want("set-" + kind):
            reset(256, 256, 64, "None", "Standard")
            setting(kind); top_lights(); cam((0, 0, 6), (0, 0, 0), ortho=2.14)
            render("set-" + kind, size=160)
