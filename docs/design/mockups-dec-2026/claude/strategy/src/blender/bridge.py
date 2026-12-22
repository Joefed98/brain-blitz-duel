"""Rainbow Bridge: the coin, its brass spout, the pot (waiting, and brimming over), the floating island, the anchor, birds and
clouds, rendered in Cycles and given the same dark ink line as Captain Joulz."""
from kit import *
import random
from PIL import ImageFilter

INK = (22, 18, 48)
GOLD = dict(metal=0.55, rough=0.24, coat=0.7)


def scene(ortho, at=(0, 0, 0), eye=(0, -10, 3.2), size=720, samples=24, sun=1.0):
    reset(); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = samples; s.cycles.use_denoising = True; s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = size; s.view_settings.view_transform = "Khronos PBR Neutral"; s.render.image_settings.color_mode = "RGBA"
    world((0.72, 0.86, 1), 0.85); area((-6, -8, 9), (0, 0, 0), 1500 * sun, 5, (1, 0.96, 0.86)); area((7, -4, 3), (0, 0, 0), 420 * sun, 5, (0.72, 0.85, 1)); cam(eye, at, ortho=ortho)


def save(name, px, ink=0.0, src=None):
    im = src or render("br-" + name); im = im.crop(im.getbbox())
    if ink:
        w = max(3, int(round(max(im.size) * ink)) | 1); pad = w + 2
        big = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2)); big.paste(im, (pad, pad))
        a = big.getchannel("A").filter(ImageFilter.MaxFilter(3))
        for _ in range(w // 2): a = a.filter(ImageFilter.MaxFilter(3))
        a = a.filter(ImageFilter.GaussianBlur(0.9)); line = Image.new("RGBA", big.size, (*INK, 255)); line.putalpha(a); im = Image.alpha_composite(line, big)
    im.thumbnail((px, px), Image.LANCZOS); im.save(os.path.join(ART, f"br-{name}.webp"), "WEBP", quality=93); print("ok", name, im.size, flush=True)


def bolt(mat, s, z, y):
    pts = [(0.12, 1.0), (-0.52, -0.12), (-0.08, -0.12), (-0.22, -1.0), (0.52, 0.2), (0.06, 0.2), (0.4, 1.0)]
    c = bpy.data.curves.new("b", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude, c.bevel_depth, c.bevel_resolution = 0.06, 0.035, 3
    sp = c.splines.new("POLY"); sp.points.add(6); sp.use_cyclic_u = True
    for q, (x, v) in zip(sp.points, pts): q.co = (x * s, v * s, 0, 1)
    o = bpy.data.objects.new("bolt", c); bpy.context.collection.objects.link(o); c.materials.append(mat); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, z); return o


def coin(at, rot=(0, 0, 0), r=0.34, mats=None):
    a, b = mats; o = cyl("c", r, r * 0.26, at, a, 40, r * 0.07, rot); i = cyl("i", r * 0.74, r * 0.3, at, b, 40, r * 0.05, rot); return [o, i]


def heap(n, R, z, h, mats, seed=3):
    random.seed(seed)
    ball("core", 1, (0, 0, z - 0.15), mats[0], (R * 0.95, R * 0.95, h * 0.94), 40)
    for k in range(n):
        q = (k + 0.5) / n; rad = R * math.sqrt(q); a = k * 2.39996; zz = z + h * math.sqrt(max(0, 1 - q * 0.96)) - 0.08
        tilt = (random.uniform(-0.5, 0.5) - math.sin(a) * q * 0.7, random.uniform(-0.4, 0.4) + math.cos(a) * q * 0.8, 0)
        coin((math.cos(a) * rad, math.sin(a) * rad, zz), tilt, 0.33, mats)


def pot(full):
    iron = pbr("iron", "#2B3150", metal=0.35, rough=0.24, coat=1); brass = pbr("brass", "#F2A91E", **GOLD); g1, g2 = pbr("g1", "#F9A90F", **GOLD), pbr("g2", "#FFD04A", **GOLD)
    prof = [(0, -1.5), (0.7, -1.46), (1.3, -1.18), (1.68, -0.6), (1.74, 0.0), (1.55, 0.62), (1.36, 0.98), (1.34, 1.12), (1.62, 1.2), (1.72, 1.34), (1.62, 1.48), (1.4, 1.46), (1.24, 1.32), (1.18, 1.0)]
    n = 72; V = [(r * math.cos(k / n * math.tau), r * math.sin(k / n * math.tau), z) for r, z in prof for k in range(n)]
    F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(prof) - 1) for k in range(n)]
    o = link("pot", V, F, iron); shade_auto(o, 60)
    torus("band", 1.73, 0.1, (0, 0, 0.12), brass, a=72)
    for s in (-1, 1): torus("ear", 0.34, 0.1, (s * 1.78, 0, 0.72), brass, (math.pi / 2, 0, 0), 32, 14); cyl("foot", 0.24, 0.5, (s * 0.85, -0.35, -1.62), iron, 24, 0.08)
    bolt(brass, 0.62, -0.62, -1.72)
    heap(90 if full else 60, 1.35 if full else 1.2, 1.3, 1.25 if full else 0.5, (g1, g2))
    if full:
        random.seed(9)
        for k in range(120):
            a = random.uniform(math.pi * 1.02, math.pi * 1.98) + random.uniform(-0.2, 0.2); d = random.uniform(1.6, 3.3) * (1 if random.random() < 0.85 else 1.15); sx = math.cos(a) * d; sy = math.sin(a) * d * 0.62
            coin((sx, sy - 0.5, -1.72 + max(0, 1.05 - d * 0.3) * random.random()), (random.uniform(-0.7, 0.7), random.uniform(-0.7, 0.7), 0), 0.34, (g1, g2))
        for k in range(26):
            a = math.pi * (1.02 + 0.96 * (k + 0.5) / 26); z = 1.2 - 2.6 * random.random(); r = 1.86 + (1.2 - z) * 0.1
            coin((math.cos(a) * r, math.sin(a) * r, z), (random.uniform(0.4, 1.4), random.uniform(-0.6, 0.6), a), 0.32, (g1, g2))


def cloud(name, balls, w):
    """Crisp round puffs melted together only at their seams."""
    scene(w, (0, 0, 0), (0, -10, 1.0), 620, 20, 0.8); obs = []
    for x, z, r in balls:
        obs.append(ball("p", r, (x, random.uniform(-0.3, 0.3), z), None, (1, 0.9, 1), 40))
        for _ in range(3): a = random.uniform(-0.2, math.pi + 0.2); q = r * random.uniform(0.4, 0.56); obs.append(ball("q", q, (x + math.cos(a) * r * 0.78, -r * 0.35, z + math.sin(a) * r * 0.74), None, (1, 1, 1), 28))
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    m = o.modifiers.new("r", "REMESH"); m.mode = "VOXEL"; m.voxel_size = 0.045 * w / 9; m.use_smooth_shade = True; m = o.modifiers.new("s", "SMOOTH"); m.iterations = 7; m.factor = 0.5
    o.data.materials.append(pbr("cloud", "#FFFFFF", rough=1)); save(name, 460)


if want("coin"):
    scene(2.5, (0, 0, 0), (0.0, -10, 0.0), 420); g = pbr("g", "#F6A50C", **GOLD); g2 = pbr("g2", "#FFC93A", **GOLD); g3 = pbr("g3", "#FFF0A8", metal=0.35, rough=0.2, coat=1)
    cyl("rim", 1.06, 0.34, (0, 0, 0), g, 72, 0.09, (math.pi / 2, 0, 0)); cyl("in", 0.84, 0.4, (0, 0, 0), g2, 72, 0.04, (math.pi / 2, 0, 0)); torus("t", 0.86, 0.05, (0, -0.2, 0), g3, (math.pi / 2, 0, 0), 72, 12); bolt(g3, 0.62, 0, -0.24); save("coin", 200, 0.035)
if want("pot"): scene(7.6, (0, 0, 0.1), (0, -10, 4.4), 760); pot(False); save("pot", 330, 0.016)
if want("full"): scene(8.6, (0, 0, 0.2), (0, -10, 4.4), 900); pot(True); save("full", 480, 0.012)
if want("anchor"):
    scene(2.9, (0, 0, 0), (0, -10, 0), 420); b = pbr("b", "#FFB31F", **GOLD); w = pbr("w", "#FFFFFF", rough=0.3, coat=1); d = pbr("d", "#3B2F7A", rough=0.3, coat=1)
    torus("o", 0.98, 0.24, (0, 0, 0), b, (math.pi / 2, 0, 0), 72, 20); cyl("d", 0.92, 0.2, (0, 0.05, 0), d, 64, 0.04, (math.pi / 2, 0, 0)); ball("k", 0.42, (0, -0.1, 0), w, (1, 0.7, 1))
    for k in range(6): a = k / 6 * math.tau; ball("r", 0.1, (math.cos(a) * 0.98, -0.22, math.sin(a) * 0.98), w)
    save("anchor", 170, 0.035)
if want("spout"):
    scene(4.6, (0, 0, 0), (0, -10, -1.2), 480); b = pbr("b", "#F2A01A", **GOLD); d = pbr("d", "#7E4308", metal=0.5, rough=0.35, coat=0.5)
    cyl("a", 1.05, 2.2, (0, 0, 0.75), b, 56, 0.08); cyl("b", 1.36, 0.56, (0, 0, -0.62), b, 56, 0.14); cyl("n", 1.12, 0.14, (0, 0, 0.35), d, 56, 0.04); cyl("in", 1.1, 0.1, (0, 0, -0.9), d, 56, 0.02); save("spout", 210, 0.022)
if want("island"):
    scene(12.4, (0, 0, -1.4), (0, -10, 3.4), 1000); grass = pbr("g", "#3DA22A", rough=0.7, coat=0.2); grass2 = pbr("g2", "#74C93E", rough=0.7); earth = pbr("e", "#A3653A", rough=0.8); earth2 = pbr("e2", "#7C4526", rough=0.85); random.seed(4)
    n, V, F = 64, [], []
    rows = [(5.3, 0), (5.2, -0.6), (4.6, -1.3), (3.7, -2.4), (2.5, -3.5), (1.2, -4.5), (0.2, -5.1)]
    for i, (r, z) in enumerate(rows):
        for k in range(n): a = k / n * math.tau; j = 1 + 0.1 * math.sin(a * 7 + i * 0.5) + 0.06 * math.sin(a * 13 + i * 1.1) * (i > 0); V.append((math.cos(a) * r * j, math.sin(a) * r * j * 0.55, z + 0.18 * math.sin(a * 4 + i) * (i > 1)))
    F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rows) - 1) for k in range(n)]; o = link("rock", V, F, earth); shade_auto(o, 40)
    for k in range(9): a = -math.pi * (k + 0.5) / 9; z = random.uniform(-3.0, -1.2); r = 4.6 + z * 0.75; ball("st", random.uniform(0.5, 0.85), (math.cos(a) * r, math.sin(a) * r * 0.6, z), earth2 if k % 2 else earth, (1.25, 0.6, 0.85), 24)
    ball("top", 1, (0, 0, 0), grass, (5.55, 3.1, 0.42), 72)
    for k in range(44): a = k / 44 * math.tau; ball("lip", random.uniform(0.42, 0.62), (math.cos(a) * 5.25, math.sin(a) * 2.9, -0.16 - random.random() * 0.16), grass if k % 3 else grass2, (1, 1, 0.9), 18)
    for k in range(20): a = random.uniform(0, math.tau); r = random.uniform(0.55, 0.92); x, y = math.cos(a) * 5 * r, math.sin(a) * 2.7 * r; [cyl("bl", 0.09, 0.62, (x + d * 0.16, y, 0.6), grass2, 8, 0, (0, d * 0.35, 0), 0.0) for d in (-1, 0, 1)]
    save("island", 620, 0.009)
def bird(name, up):
    scene(6.2, (0, 0, 0.3), (0, -10, 1.4), 520); w, b, d = pbr("w", "#FFFFFF", rough=0.45, coat=0.3), pbr("b", "#FFA51F", rough=0.35, coat=0.4), pbr("d", "#1B1838", rough=0.15, coat=1); s = pbr("s", "#BFD8F7", rough=0.5)
    ball("body", 1, (0, 0, 0), w, (1.5, 0.82, 0.86), 40); ball("head", 0.78, (1.42, 0, 0.5), w, (1, 0.92, 0.95), 36); cyl("bk", 0.26, 0.8, (2.42, -0.02, 0.42), b, 20, 0, (0, math.pi / 2, 0), 0.0); ball("eye", 0.15, (1.74, -0.62, 0.66), d); ball("gl", 0.05, (1.8, -0.76, 0.73), w)
    for k, a in enumerate((-0.25, 0, 0.25)): o = ball("tail", 1, (-1.75, 0, 0.12 + a * 0.6), w if k != 1 else s, (0.8, 0.2, 0.2), 20); o.rotation_euler = (0, 0.25 - a, 0)
    for side in (1, -1):
        for k in range(4): L = 1.25 - k * 0.13; o = ball("w", 1, (-0.15 - k * 0.36, side * -0.55, (1 if up else -1) * (0.85 - k * 0.12) + 0.1), w if side > 0 and k < 3 else s, (0.36, 0.16, L), 24); o.rotation_euler = (side * (0.5 if up else -0.4), (-0.55 - k * 0.22) * (1 if up else -1), 0)
    save(name, 200, 0.022)
if want("bird"): bird("bird-up", True); bird("bird-down", False)
if want("cloud"):
    random.seed(2)
    cloud("cloud-a", [(-2.2, 0, 1.0), (-1.1, 0.7, 1.25), (0.2, 1.1, 1.5), (1.5, 0.6, 1.2), (2.5, -0.05, 0.95), (0.3, -0.1, 1.3), (-0.9, -0.15, 1.1), (1.4, -0.2, 1.0)], 9)
    cloud("cloud-b", [(-1.5, 0, 0.95), (-0.5, 0.75, 1.2), (0.8, 0.45, 1.2), (1.8, -0.1, 0.85), (0.2, -0.15, 1.1)], 7)
    cloud("cloud-c", [(-3.6, -0.2, 0.9), (-2.4, 0.35, 1.15), (-1.0, 0.1, 1.1), (0.2, 0.75, 1.35), (1.5, 0.25, 1.15), (2.8, 0.45, 1.05), (3.8, -0.2, 0.8), (0.0, -0.35, 1.0)], 12)
