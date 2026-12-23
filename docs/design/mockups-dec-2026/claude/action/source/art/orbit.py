"""Orbit: the rocket (a model for the 3D look, sprites for the 2D look) and asteroids."""
from lib import *
def rocket(parent=None):
    r = parent or empty()
    white = Mat("white", "#eceff6", 0.0, 0.28, Coat_Weight=0.6); white2 = Mat("white2", "#c3cad8", 0.1, 0.35, Coat_Weight=0.4); red = Mat("red", "#f0501e", 0.0, 0.26, Coat_Weight=0.8); dark = Mat("dark", "#1b2130", 0.4, 0.42); steel = Mat("steel", "#8d97aa", 1.0, 0.28); gold = Mat("gold", "#f4b13c", 1.0, 0.24)
    glass = Mat("glass", "#0a2a48", 0.0, 0.04, Coat_Weight=1.0).emit("#1a8fe0", 0.8); hot = Mat("hot", "#d8fbff").emit("#7fe9ff", 9)
    X = (-math.pi / 2, 0, 0)  # lathe z -> +y
    R = lambda y: 0.34 * math.sqrt(max(0, 1 - max(0, (y - 0.0) / 1.42) ** 2.05)) if y > 0 else 0.34 - 0.07 * (y / 0.72) ** 2
    def skin(a, b, mat, k=1.0, n=16): lathe([(R(a + (b - a) * i / n) * k, a + (b - a) * i / n) for i in range(n + 1)], 96, (0, 0, 0), X, mat, r)
    # Hull in four courses with real seams between them.
    lathe([(0, -0.70), (0.262, -0.70)] + [(R(y / 50) * 0.965, y / 50) for y in range(-35, 71)] + [(0, 1.41)], 64, (0, 0, 0), X, dark, r)
    for a, b, m in ((-0.70, -0.52, white2), (-0.505, -0.10, white), (-0.085, 0.36, white), (0.375, 0.80, white), (0.875, 1.15, red), (1.15, 1.395, red)): skin(a, b, m)
    skin(0.815, 0.86, gold, 1.012, 6); skin(-0.44, -0.40, red, 1.006, 4); skin(-0.375, -0.355, red, 1.006, 4)
    lathe([(0.0, 1.62), (0.012, 1.60), (0.018, 1.44), (0.05, 1.38)], 24, (0, 0, 0), X, steel, r)
    # Longitudinal seams and rivets.
    for k in range(12):
        a = math.tau * k / 12
        for y in (-0.05 + 0.055 * i for i in range(7)): sphere(0.0075, (math.cos(a) * R(y) * 1.002, y, math.sin(a) * R(y) * 1.002), steel, 2, r)
    # Porthole, on the side we see.
    for s, y0, rr in ((1, 0.56, 0.125),):
        cyl(rr + 0.045, 0.10, (0, y0, R(y0) - 0.02), (0.10, 0, 0), gold, 48, 0.018, parent=r); cyl(rr, 0.115, (0, y0, R(y0) - 0.008), (0.10, 0, 0), dark, 48, 0.006, parent=r); sphere(rr * 0.97, (0, y0, R(y0) + 0.028), glass, 5, r, scale=(1, 1, 0.42))
        for k in range(10): a = math.tau * k / 10; sphere(0.011, (math.cos(a) * (rr + 0.024), y0 + math.sin(a) * (rr + 0.024), R(y0) + 0.030 - 0.10 * math.sin(a) * (rr)), steel, 2, r)
    # Hatches, vents and a service panel.
    box((0.17, 0.20, 0.03), (0.0, 0.14, R(0.14) - 0.004), (0, 0, 0), white2, 0.02, parent=r); box((0.11, 0.025, 0.02), (0.0, 0.17, R(0.14) + 0.015), mat=dark, bev=0.004, parent=r); box((0.11, 0.025, 0.02), (0.0, 0.12, R(0.14) + 0.015), mat=dark, bev=0.004, parent=r)
    for s in (-1, 1):
        for i in range(4): box((0.016, 0.10, 0.02), (s * (0.19 + 0.0), -0.24 + 0.0, 0.30 - i * 0.045), (0, s * 0.62, 0), dark, 0.003, parent=r)
    # Four swept fins with thickness, leading edge and trim.
    for k in range(4):
        a = math.tau * k / 4 + (0 if True else 0); f = empty(); f.parent = r; f.rotation_euler = (0, a, 0)
        prof = [(0.27, 0.06), (0.40, -0.16), (0.74, -0.62), (0.80, -0.96), (0.72, -1.00), (0.46, -0.78), (0.25, -0.70)]
        for (kk, t, m) in ((1.0, 0.060, red), (0.995, 0.074, None)):
            if not m: continue
            v = [(x, y, t / 2 * (1.25 - 0.6 * (x - .25) / .55)) for x, y in prof] + [(x, y, -t / 2 * (1.25 - 0.6 * (x - .25) / .55)) for x, y in prof]; n = len(prof)
            o = mesh(v, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], "fin", m, parent=f); bevel(o, 0.012, 2)
        tube([(0.27, 0.07, 0), (0.405, -0.155, 0), (0.75, -0.615, 0), (0.808, -0.96, 0)], 0.022, white, parent=f)
        for s in (-1, 1): box((0.20, 0.03, 0.012), (0.50, -0.52, s * 0.036), (0, s * 0.06, -0.9), white, 0.004, parent=f); box((0.16, 0.022, 0.012), (0.53, -0.66, s * 0.034), (0, s * 0.06, -0.9), dark, 0.004, parent=f)
        sphere(0.02, (0.79, -0.99, 0), hot, 3, f)
    # Engine: collar, ribbed bell, throat.
    lathe([(0.20, -0.68), (0.225, -0.70), (0.225, -0.76), (0.16, -0.78)], 64, (0, 0, 0), X, gold, r)
    bell = [(0.10, -0.76)] + [(0.10 + 0.125 * math.sin(i / 14 * 1.45), -0.78 - 0.27 * i / 14) for i in range(15)]; lathe(bell + [(p[0] - 0.018, p[1]) for p in bell[::-1]], 64, (0, 0, 0), X, steel, r)
    for i in (3, 6, 9, 12): x, y = bell[i + 1]; lathe([(x, y + 0.012), (x + 0.012, y), (x, y - 0.012)], 64, (0, 0, 0), X, dark, r)
    lathe([(0, -0.90), (0.15, -0.90), (0.17, -0.95)], 48, (0, 0, 0), X, hot, r)
    return r
def rock_scene(seed, mat):
    o = sphere(1, mat=mat, sub=6); rnd = random.Random(seed); off = Vector((rnd.uniform(0, 50),) * 3); sc = Vector((1, rnd.uniform(.72, .95), rnd.uniform(.7, .95)))
    pits = [(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(), rnd.uniform(.16, .5)) for _ in range(16)]
    for v in o.data.vertices:
        n = v.co.normalized(); d = 1 + .30 * noise.fractal(n * .9 + off, 1, 2, 3) + .10 * noise.fractal(n * 3 + off, .9, 2, 5)
        for c, r in pits: q = (n - c).length / r; d -= .10 * r * 2.2 * max(0, 1 - q * q) - .035 * math.exp(-((q - 1.05) / .18) ** 2)
        v.co = n * d; v.co.x *= sc.x; v.co.y *= sc.y; v.co.z *= sc.z
    o.data.shade_smooth(); return o
if __name__ == "__main__":
    if want("rocket"):
        # Headings, degrees clockwise from straight up; the light always from the sun at the top right.
        for nm, deg, roll, tilt, sd in (("rocket", 0, 0.35, 0.0, (0.9, 1.4, 1.2)), ("rocket-25", 25, 0.45, 0.10, (0.9, 1.4, 1.1)), ("rocket-win", 118, 0.5, 0.0, (-0.6, 1.0, 1.2)), ("rocket-loss", -64, 0.7, -0.15, (0.6, 1.0, 0.45))):
            reset(56, "AgX", "AgX - Punchy", 0.85); world_gradient("#6d8fd8", "#1b2547", "#0a0d1c", 0.8); sun(sd, 4.2, "#ffe2b8", 3); area((-3, -1, 3), (0, 0, 0), 90, 3, "#7aa8ff"); r = rocket(); e = empty(); r.parent = e; r.rotation_euler = (tilt, roll, 0); e.rotation_euler = (0, 0, -math.radians(deg)); camera((0, 0, 10), (0, 0, 0), ortho=3.1, up="Y").rotation_quaternion = (1, 0, 0, 0); r.location = (0, -0.28, 0); render(f"orbit/{nm}.webp", 560, 560)
    if want("glb"):
        reset(8); rocket()
        for o in list(bpy.context.scene.objects):
            if o.type == "MESH":
                for m in o.data.materials: m.node_tree
        bpy.ops.export_scene.gltf(filepath=str(ASSETS / "orbit/rocket.glb"), export_apply=True, export_yup=False, export_format="GLB"); print("wrote rocket.glb", os.path.getsize(ASSETS / "orbit/rocket.glb"))
    for i in range(3):
        if want(f"rock{i}"):
            reset(48, "AgX", "AgX - Punchy", 0.9); world("#3a4a80", 0.55); sun((0.9, 1.4, 0.9), 4.6, "#ffdcae", 2); m = Mat("rock", "#6f625c", 0.0, 0.9); n = m.noise(2.4, 10, 0.62); f = m.noise(14, 8, 0.7); m.set("Base Color", m.ramp(n, [(0.30, "#2e2a30"), (0.5, "#6d5f58"), (0.7, "#a8968a")])); m.bump(f, 0.55, 0.05); o = rock_scene(20 + i, m); camera((0, 0, 8), (0, 0, 0), ortho=3.0, up="Y").rotation_quaternion = (1, 0, 0, 0); render(f"orbit/rock{i}.webp", 380, 380, crop=True)
