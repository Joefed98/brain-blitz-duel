"""The three rooms round Nucleus, Polypotions and Cue Ball (Direction A): python worlds.py <name> <out.png> [samples] [scale]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
name, out = sys.argv[1:3]; SM = int(sys.argv[3]) if len(sys.argv) > 3 else 64; K = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
W, H = int(1920 * K), int(1200 * K); R = random.Random(7); pi = math.pi

def nucleus():
    """An observatory at night: brass instruments, a dome slit open to the stars."""
    reset(W, H, SM, exposure=0.35); world("#2a1450", 0.4)
    wall = mat("wall", "#3a1d5c", 0.75, col2="#4a2873", scale=1.4, bump=0.25); rib = mat("rib", "#5a3590", 0.45, 0.2)
    floor = mat("floor", "#26123f", 0.25, col2="#371d58", scale=3, coat=0.6); brass = mat("brass", "#c9973f", 0.24, 1.0, col2="#e3b862", scale=5)
    dark = mat("dark", "#120d28", 0.4, 0.3); star = mat("star", "#ffffff", emit="#dfe6ff", power=16); sky = mat("sky", "#0a0a2c", 1, emit="#30187c", power=0.5)
    cream = mat("cream", "#e9dcc0", 0.7); warm = mat("warm", "#ffd48a", emit="#ffbe5e", power=22); wood = mat("wood", "#3a2030", 0.5, col2="#54303c", scale=4, stretch=(1, 1, 8))
    box(0, 0, -0.05, 24, 24, 0.1, floor, 0)
    for r in (2.2, 2.34, 3.6, 3.7, 5.2): torus(0, 3.2, 0.004, r, 0.018, brass, flat=0.3)
    for i in range(24): a = 2 * pi * i / 24; box(math.cos(a) * 2.95, 3.2 + math.sin(a) * 2.95, 0.004, 1.2, 0.02, 0.01, brass, 0, (0, 0, a))
    # The round wall and its ribs, then the dome's.
    lathe(0, 3.2, 0, [(8.9, 0), (8.9, 4.4), (8.7, 5.2), (7.9, 6.4), (6.2, 7.6), (3.5, 8.3)], wall, v=96)
    for i in range(26):
        a = pi * (i + 0.5) / 26 + 0.0; x, y = 8.75 * math.cos(a), 3.2 + 8.75 * math.sin(a)
        box(x, y, 2.2, 0.16, 0.16, 4.4, rib, 0.02, (0, 0, a))
    torus(0, 3.2, 4.4, 8.75, 0.12, brass, flat=0.9); torus(0, 3.2, 1.05, 8.78, 0.05, brass)
    # Tall windows on the wall open to a starry sky.
    for a in (0.16, 0.30, 0.44, 0.56, 0.70, 0.84):
        t = pi * a; x, y = 8.6 * math.cos(t), 3.2 + 8.6 * math.sin(t); rz = t - pi / 2
        c, s = math.cos(rz), math.sin(rz)
        o = box(x, y, 2.65, 1.12, 0.05, 2.7, sky, 0.02, (0, 0, rz))
        for dx in (-0.6, 0, 0.6): box(x + dx * c + 0.06 * s, y + dx * s - 0.06 * c, 2.65, 0.05 if dx else 0.025, 0.09, 2.8, brass, 0.01, (0, 0, rz))
        for dz in (-1.38, -0.45, 0.45, 1.38): box(x + 0.06 * s, y - 0.06 * c, 2.65 + dz, 1.25, 0.09, 0.04, brass, 0.01, (0, 0, rz))
        for _ in range(34):
            dx, dz = R.uniform(-0.55, 0.55), R.uniform(-1.3, 1.3); sph(x + dx * c + 0.04 * s, y + dx * s - 0.04 * c, 2.65 + dz, R.choice([0.003, 0.004, 0.005, 0.0075]), star, seg=8)
    # Left: a big armillary sphere on its stand.
    ax, ay, az = -3.05, 2.5, 1.95
    for R0, r0, rot in ((1.25, 0.035, (0.35, 0.2, 0)), (1.2, 0.03, (1.35, 0.5, 0.3)), (1.12, 0.028, (1.2, -0.75, 0.9)), (1.02, 0.022, (0.6, 1.1, 0)), (0.9, 0.02, (1.7, 0.2, 1.2))):
        torus(ax, ay, az, R0, r0, brass, rot, flat=1.9)
    sph(ax, ay, az, 0.24, mat("core", "#3d2b86", 0.25, coat=1, col2="#6a4bd0", scale=2.5)); torus(ax, ay, az, 0.36, 0.01, brass, (1.1, 0.3, 0))
    tube([(ax - 1.0, ay, az - 1.0), (ax, ay, az + 1.15), (ax + 1.0, ay, az - 1.0)], 0.004, brass)
    lathe(ax, ay, 0, [(0.55, 0), (0.55, 0.06), (0.4, 0.1), (0.14, 0.2), (0.09, 0.42), (0.15, 0.52), (0.07, 0.6), (0.05, 0.75)], brass)
    # Right: a brass telescope looking up and out.
    tx, ty, tz = 3.15, 2.7, 1.55; e = 0.62
    d = Vector((0.52, 0.45, 0.72)).normalized(); q = d.to_track_quat("Z", "Y").to_euler()
    for t, r, l in ((-0.95, 0.09, 0.3), (-0.62, 0.13, 0.5), (-0.05, 0.17, 0.9), (0.75, 0.205, 1.1)): p = Vector((tx, ty, tz)) + d * t; cyl(p.x, p.y, p.z, r, l, mat("tubec", "#5c2f94", 0.28, 0.45, coat=0.6) if l > 0.6 else brass, 0.01, q)
    for t, r in ((-0.38, 0.185), (0.2, 0.215), (0.4, 0.23), (1.28, 0.24), (1.2, 0.225), (-1.1, 0.11)): p = Vector((tx, ty, tz)) + d * t; cyl(p.x, p.y, p.z, r, 0.06, brass, 0.012, q)
    for a in (0.4, 2.5, 4.6): tube([(tx, ty, tz - 0.12), (tx + 0.35 * math.cos(a), ty + 0.35 * math.sin(a), 0.7), (tx + 0.62 * math.cos(a), ty + 0.62 * math.sin(a), 0.0)], 0.035, wood)
    cyl(tx, ty, tz - 0.12, 0.1, 0.2, brass, 0.02); torus(tx, ty, 0.62, 0.3, 0.012, brass)
    # Desks with charts, books and a lamp either side, low in the frame.
    for sgn in (-1, 1):
        bx = 2.35 * sgn; box(bx * 1.62, 1.0, 0.78, 1.7, 0.75, 0.06, wood, 0.012); box(bx * 1.62, 1.0, 0.66, 1.6, 0.66, 0.16, dark, 0.01)
        for lx in (-0.75, 0.75): box(bx * 1.62 + lx, 1.0, 0.33, 0.08, 0.6, 0.66, wood, 0.01)
        x = bx * 1.62 - 0.72
        for i in range(9): w = R.uniform(0.04, 0.075); h = R.uniform(0.2, 0.31); box(x, 1.12, 0.81 + h / 2, w, 0.2, h, mat(f"book{i%5}", ["#5b3fae", "#8a5a2e", "#2f3b86", "#6d2f5c", "#b08a4a"][i % 5], 0.6), 0.006, (0, R.uniform(-0.03, 0.03), 0)); x += w + 0.008
        for i in range(3): cyl(bx * 1.62 + 0.1 + i * 0.11, 0.86, 0.845, 0.035, 0.6, cream, 0.004, (pi / 2, 0, 0.5 + i * 0.2))
        lx = bx * 1.62 + 0.55 * sgn; lathe(lx, 1.05, 0.81, [(0.11, 0), (0.11, 0.02), (0.03, 0.05), (0.02, 0.32), (0.03, 0.33)], brass); sph(lx, 1.05, 1.2, 0.075, warm); point(lx, 0.95, 1.22, 26, "#ffb45c", 0.08)
    area(0, 9.0, 5.6, 800, "#a05cff", 5, (0, 2, 0)); area(-6, -1, 5, 300, "#b884ff", 3, (-3, 2.5, 1.6)); area(6, -1, 5, 300, "#b884ff", 3, (3, 2.5, 1.6))
    point(0, 6.5, 2.4, 260, "#a44dff", 0.8); [point(x, 5.2, 1.3, 90, "#ffae5c", 0.2) for x in (-5.2, 5.2)]
    cam((0, -4.3, 1.75), (0, 3, 1.86), 27)

def jar(x, y, z, k, h, m, lid, band):
    p = {0: [(0.0, 0), (0.42, 0), (0.46, 0.05), (0.46, 0.68), (0.36, 0.8), (0.3, 0.84), (0.33, 0.88)], 1: [(0, 0), (0.3, 0), (0.44, 0.2), (0.48, 0.45), (0.38, 0.7), (0.24, 0.82), (0.28, 0.87)], 2: [(0, 0), (0.36, 0), (0.33, 0.12), (0.42, 0.4), (0.45, 0.66), (0.3, 0.84), (0.33, 0.88)]}[k]
    lathe(x, y, z, p, m, s=h); lathe(x, y, z + 0.87 * h, [(0, 0.16), (0.03, 0.16), (0.055, 0.12), (0.04, 0.08), (0.2, 0.05), (0.34, 0.02), (0.34, 0), (0, 0)][::-1], lid, s=h)
    if band: lathe(x, y, z + 0.3 * h, [(0.485, 0), (0.492, 0.0), (0.492, 0.2), (0.485, 0.2)], band, s=h)

def tubes():
    """A night apothecary: steel shelves of stoneware, a copper still, hanging herbs. No glass flask anywhere."""
    reset(W, H, SM, exposure=0.25); world("#16223c", 0.4)
    wall = mat("wall", "#17233f", 0.85, col2="#1f2f52", scale=1.6, bump=0.3); steel = mat("steel", "#8ba0b8", 0.3, 0.9, col2="#6b7f98", scale=6); wood = mat("wood", "#2b2433", 0.5, col2="#3d3142", scale=3, stretch=(1, 8, 8), coat=0.2)
    copper = mat("copper", "#c46a3a", 0.22, 1.0, col2="#e08b52", scale=3); dark = mat("dark", "#0d1424", 0.5); brass = mat("brass", "#c9973f", 0.28, 1.0)
    cer = [mat(f"cer{i}", c, 0.28, coat=0.5) for i, c in enumerate(["#d9e0e6", "#27406e", "#8fa9bd", "#e6ddc8", "#1d5561", "#46566f"])]
    lab = mat("lab", "#efe4c8", 0.8); warm = mat("warm", "#ffd48a", emit="#ffb552", power=26); moon = mat("moonp", "#7fa6e8", emit="#5f8cdc", power=1.3)
    herb = [mat(f"herb{i}", c, 0.9, sheen=0.3) for i, c in enumerate(["#4e6b48", "#6d7f4a", "#74588c"])]; stone = mat("stone", "#33415c", 0.45, col2="#425474", scale=3, coat=0.3)
    box(0, 0, -0.05, 24, 24, 0.1, stone, 0)
    for i in range(-8, 9): box(i * 0.9, 0, 0.0, 0.012, 24, 0.006, dark, 0); box(0, i * 0.9, 0.0, 24, 0.012, 0.006, dark, 0)
    box(0, 6.2, 2.5, 24, 0.2, 6, wall, 0)
    # The moonlit window behind the board.
    box(0, 6.08, 2.7, 3.6, 0.05, 3.6, moon, 0)
    for x in (-1.8, -0.9, 0, 0.9, 1.8): box(x, 6.0, 2.7, 0.07, 0.1, 3.7, steel, 0.01)
    for z in (0.9, 2.1, 3.3, 4.5): box(0, 6.0, z, 3.7, 0.1, 0.07, steel, 0.01)
    for sgn in (-1, 1):
        # A tall shelf unit turned a little towards the room.
        ang = -0.42 * sgn; c, s = math.cos(ang), math.sin(ang); cx, cy = 3.75 * sgn, 3.3
        P = lambda u, v: (cx + u * c - v * s, cy + u * s + v * c)
        X = lambda u, v, z, sx, sy, sz, m, b=0.012: box(*P(u, v), z, sx, sy, sz, m, b, (0, 0, ang))
        X(0, 0.36, 2.05, 3.9, 0.06, 4.1, wood)
        for u in (-1.95, -0.65, 0.65, 1.95): X(u, 0, 2.05, 0.07, 0.7, 4.1, wood)
        for k, z in enumerate((0.95, 1.62, 2.3, 2.98, 3.62)):
            X(0, 0, z, 3.96, 0.74, 0.045, wood); X(0, -0.375, z + 0.0, 3.98, 0.03, 0.06, steel, 0.008)
        X(0, -0.1, 0.46, 3.96, 0.86, 0.92, wood); X(0, -0.12, 0.94, 4.1, 0.96, 0.05, stone)
        for u in (-1.62, -0.98, -0.33, 0.33, 0.98, 1.62):
            for z in (0.24, 0.66): X(u, -0.545, z, 0.58, 0.03, 0.36, mat("drawer", "#372c40", 0.45, coat=0.3), 0.02); X(u, -0.565, z + 0.06, 0.2, 0.015, 0.1, brass, 0.004); X(u, -0.575, z + 0.06, 0.16, 0.012, 0.07, lab, 0.002); p = P(u, -0.6); sph(p[0], p[1], z - 0.07, 0.022, brass, seg=16)
        for z in (0.985, 1.645, 2.325, 3.0, 3.645):
            for b in (-1.3, 0, 1.3):
                if R.random() < 0.24:
                    x = b - 0.5
                    while x < b + 0.42: w = R.uniform(0.045, 0.09); h = R.uniform(0.32, 0.5); X(x, 0.02, z + h / 2, w, 0.3, h, mat(f"bk{R.randrange(5)}", ["#6b3a34", "#2f4a78", "#3f5a4a", "#7a5a34", "#4a3560"][R.randrange(5)], 0.6), 0.006); x += w + 0.006
                else:
                    n = R.choice([3, 3, 4]); 
                    for i in range(n): u = b + (i - (n - 1) / 2) * (1.12 / n); h = R.uniform(0.34, 0.5) * (1.0 if n == 3 else 0.86); q = P(u, R.uniform(-0.05, 0.04)); k = R.randrange(3); jar(q[0], q[1], z, k, h, cer[R.randrange(6)], cer[R.randrange(6)] if R.random() < .5 else brass, lab if R.random() < .7 else None)
        point(cx - 0.6 * sgn, cy - 1.0, 3.4, 60, "#ffb866", 0.12)
        # A lantern on the counter.
        p = P(-1.25 * sgn, -0.3); lathe(p[0], p[1], 0.965, [(0, 0), (0.13, 0), (0.13, 0.03), (0.02, 0.05)], brass); sph(p[0], p[1], 1.09, 0.055, warm, (1, 1, 1.4)); point(p[0], p[1] - 0.12, 1.15, 22, "#ffab4a", 0.06); lathe(p[0], p[1], 1.2, [(0.11, 0), (0.05, 0.07), (0.015, 0.1)], brass)
        for a in range(4): t = a * pi / 2 + .4; tube([(p[0] + .1 * math.cos(t), p[1] + .1 * math.sin(t), 0.98), (p[0] + .1 * math.cos(t), p[1] + .1 * math.sin(t), 1.2)], 0.006, brass)
    # The still on a bench, right; the mortar and scales, left.
    bx = 2.55; lathe(bx, 1.55, 0.0, [(0.33, 0), (0.42, 0.2), (0.44, 0.38), (0.42, 0.56), (0.36, 0.72), (0.0, 0.72)], wood); [torus(bx, 1.55, z, r, 0.018, steel, flat=1.6) for z, r in ((0.12, 0.385), (0.6, 0.405))]
    lathe(bx, 1.55, 0.72, [(0, 0), (0.26, 0), (0.36, 0.14), (0.38, 0.3), (0.28, 0.46), (0.13, 0.54), (0.11, 0.66), (0.18, 0.76), (0.15, 0.88), (0.05, 0.96)], copper)
    tube([(bx, 1.55, 1.66), (bx + 0.12, 1.5, 1.86), (bx + 0.5, 1.45, 1.62), (bx + 0.72, 1.42, 1.0)], 0.035, copper); lathe(bx + 0.72, 1.42, 0.0, [(0.2, 0), (0.2, 0.7), (0.22, 0.72), (0.22, 1.0), (0.2, 1.0)], copper)
    for z in (0.95, 1.22): torus(bx, 1.55, z, 0.37 if z < 1.1 else 0.22, 0.012, brass)
    bx = -2.65; lathe(bx, 1.55, 0.0, [(0.33, 0), (0.42, 0.2), (0.44, 0.38), (0.42, 0.56), (0.36, 0.72), (0.0, 0.72)], wood); [torus(bx, 1.55, z, r, 0.018, steel, flat=1.6) for z, r in ((0.12, 0.385), (0.6, 0.405))]; lathe(bx - 0.08, 1.5, 0.72, [(0, 0), (0.12, 0), (0.12, 0.03), (0.08, 0.05), (0.19, 0.16), (0.23, 0.32), (0.205, 0.32), (0.15, 0.14), (0, 0.1)], cer[2]); cyl(bx + 0.06, 1.5, 1.06, 0.025, 0.42, cer[0], 0.01, (0, 0.55, 0))
    # A beam of drying herbs.
    box(0, 2.2, 4.12, 14, 0.2, 0.2, wood, 0.02)
    for x in (-4.4, -3.7, -2.9, -2.3, 2.2, 2.8, 3.6, 4.3):
        m = herb[R.randrange(3)]; z = R.uniform(3.3, 3.45); tube([(x, 2.2, 4.05), (x, 2.2, z + 0.3)], 0.006, lab)
        for i in range(26): a = R.uniform(0, 2 * pi); r = R.uniform(0.02, 0.15); tube([(x, 2.2, z + 0.32), (x + r * 0.5 * math.cos(a), 2.2 + r * .5 * math.sin(a), z + 0.05), (x + r * math.cos(a), 2.2 + r * math.sin(a), z - R.uniform(0.1, 0.3))], 0.011, m)
    area(0, 5.6, 3.2, 420, "#7fa8ff", 3.4, (0, 0, 1)); area(-5, -2, 5, 230, "#a9c4ff", 3, (-3.5, 3, 2)); area(5, -2, 5, 230, "#a9c4ff", 3, (3.5, 3, 2)); area(0, -3, 5, 90, "#c5d6ff", 4, (0, 3, 1))
    cam((0, -3.7, 1.95), (0, 3, 1.95), 27)

def pool():
    """The hall round the table after hours: green glass lamps, cue racks, leather and mahogany. No second table."""
    reset(W, H, SM, exposure=0.75); world("#1e130c", 0.55)
    wood = mat("wood", "#4a2110", 0.32, col2="#6e351a", scale=2.4, stretch=(6, 6, 0.8), coat=0.5); woodh = mat("woodh", "#421c0d", 0.32, col2="#642e16", scale=2.4, stretch=(0.8, 6, 6), coat=0.5)
    green = mat("green", "#12352a", 0.8, col2="#184536", scale=2, bump=0.15); brass = mat("brass", "#c9973f", 0.24, 1.0); leather = mat("leather", "#4a1712", 0.38, col2="#5e211a", scale=9, bump=0.25, coat=0.2)
    glass = mat("glassg", "#0f7a4a", 0.12, emit="#0f8a52", power=0.7, coat=1); inner = mat("inner", "#fff0cf", emit="#ffdf9e", power=16); carpet = mat("carpet", "#2b0f12", 0.95, col2="#3d171a", scale=26, bump=0.4); cuew = mat("cuew", "#d9b27a", 0.35, coat=.5); black = mat("black", "#0d0a09", 0.3, coat=.4); ivory = mat("ivory", "#efe6d0", .4)
    box(0, 0, -0.05, 26, 26, 0.1, carpet, 0); box(0, 6.6, 3, 26, 0.2, 7, green, 0)
    # Panelled wainscot.
    box(0, 6.45, 0.75, 26, 0.08, 1.5, woodh, 0); box(0, 6.4, 1.52, 26, 0.16, 0.08, woodh, 0.02); box(0, 6.4, 0.1, 26, 0.14, 0.2, woodh, 0.02)
    for i in range(-9, 10): box(i * 1.02, 6.38, 0.82, 0.8, 0.05, 1.0, wood, 0.03)
    for sgn in (-1, 1):
        for x in (2.1, 6.6): box(x * sgn, 6.36, 3.0, 0.36, 0.2, 6, wood, 0.03); box(x * sgn, 6.3, 1.6, 0.46, 0.3, 0.12, wood, 0.03); box(x * sgn, 6.3, 4.3, 0.46, 0.3, 0.14, wood, 0.03)
        # A cue rack.
        cx = 3.45 * sgn; box(cx, 6.4, 2.75, 1.7, 0.08, 2.3, wood, 0.03)
        for z in (1.85, 3.55): box(cx, 6.3, z, 1.6, 0.16, 0.09, woodh, 0.02)
        for i in range(7):
            x = cx - 0.66 + i * 0.22
            cyl(x, 6.25, 2.15, 0.024, 0.75, black, 0.004); cyl(x, 6.25, 3.02, 0.021, 1.0, cuew, 0.002, r2=0.012); torus(x, 6.25, 2.5, 0.024, 0.005, brass)
        # Framed prints (plain landscapes in shade).
        for k, x in enumerate((5.2, 5.95)):
            z = 3.1 if k == 0 else 2.7; box(x * sgn, 6.42, z, 0.62, 0.05, 0.8, brass, 0.02); box(x * sgn, 6.39, z, 0.5, 0.03, 0.68, mat("pr" + str(k), "#2c4a3c" if k else "#5a3a22", 0.6, col2="#8a6a3c", scale=1.6, stretch=(0.6, 1, 3)), 0.004)
        # A leather armchair and side table in front.
        ax, ay = 3.75 * sgn, 3.3
        g = -0.45 * sgn; c, s = math.cos(g), math.sin(g); P = lambda u, v: (ax + u * c - v * s, ay + u * s + v * c)
        def X(u, v, z, sx, sy, sz, m, b): return box(*P(u, v), z, sx, sy, sz, m, b, (0, 0, g))
        X(0, 0, 0.32, 1.15, 0.95, 0.36, leather, 0.09); X(0, -0.06, 0.55, 0.74, 0.8, 0.2, leather, 0.09); X(0, 0.42, 0.86, 1.05, 0.26, 0.92, leather, 0.12)
        for u in (-0.5, 0.5): X(u, -0.05, 0.6, 0.24, 0.95, 0.52, leather, 0.11)
        for u in (-0.45, 0.45):
            for v in (-0.38, 0.38): p = P(u, v); cyl(p[0], p[1], 0.08, 0.035, 0.16, wood, r2=0.045)
        for i in range(5):
            for j in range(3): p = P(-0.36 + i * 0.18, 0.285); sph(p[0], p[1], 0.8 + j * 0.17, 0.014, brass, seg=12)
        tx, ty = 2.6 * sgn, 3.9; lathe(tx, ty, 0, [(0.2, 0), (0.2, 0.03), (0.04, 0.08), (0.035, 0.6), (0.3, 0.63), (0.3, 0.67), (0, 0.67)], wood)
        lathe(tx, ty, 0.67, [(0.09, 0), (0.09, 0.02), (0.02, 0.05), (0.018, 0.34)], brass); lathe(tx, ty, 0.98, [(0.17, 0), (0.15, 0.08), (0.05, 0.13)], glass); sph(tx, ty, 1.0, 0.04, inner, seg=16); point(tx, ty - 0.05, 0.93, 16, "#ffc878", 0.05)
        # Lamps hung on a brass bar.
        for k, (lx, ly) in enumerate(((3.0, 2.3), (4.35, 2.3), (5.7, 2.3)) if not os.environ.get("ROUND2") else ()):   # round 2: the lamps are on the side boards
            lx *= sgn; tube([(lx, ly, 6), (lx, ly, 3.62)], 0.012, brass); lathe(lx, ly, 3.26, [(0.36, 0), (0.33, 0.1), (0.2, 0.25), (0.07, 0.33), (0.05, 0.4)], glass); lathe(lx, ly, 3.255, [(0.365, 0), (0.365, 0.02)], brass); sph(lx, ly, 3.3, 0.085, inner); point(lx, ly, 3.12, 70, "#ffcf86", 0.12)
        if not os.environ.get("ROUND2"): tube([(2.5 * sgn, 2.3, 4.05), (6.3 * sgn, 2.3, 4.05)], 0.022, brass)
        area(3.5 * sgn, 4.8, 5.0, 150 if os.environ.get("ROUND2") else 60, "#ffcf8a", 1.6, (3.6 * sgn, 6.4, 2.4))
        area(6.5 * sgn, -2, 4, 130, "#ffb878", 2.5, (3.6 * sgn, 3.4, 0.8))
    area(0, 3, 5.4, 110, "#ffe0a8", 1.6, (0, 5, 0))
    cam((0, -3.9, 1.85), (0, 3, 1.8), 27)

globals()[name](); save(out)
