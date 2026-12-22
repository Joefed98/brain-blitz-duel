"""Coral Pop's art: glossy bubbles, their glass light, smooth branching coral, the root ceiling, the brass launcher and the seabed."""
from kit import *
import numpy as np

BALLS = {"red": "#FF2F3E", "yellow": "#FFC400", "green": "#12CF6C", "blue": "#2477FF", "purple": "#9A3DFF"}


def ball_scene():
    area((-1.4, -2.4, 3.2), (0, 0, 0), 190, 2.2, (1, 0.98, 0.94))
    area((1.8, -1.5, -2.6), (0, 0, 0), 150, 2.2, (0.7, 0.9, 1))
    world((0.55, 0.75, 1), 0.55)
    cam((0, -6, 0), (0, 0, 0), ortho=2.02)


def balls():
    for n, h in BALLS.items():
        if not want("ball-" + n): continue
        reset(224, 224, 64, "None", "Standard")
        ball_scene()
        m = pbr(n, h, rough=0.42, sss=0.25, emit=h, k=0.16)
        ball("b", 1, (0, 0, 0), m, seg=96)
        render("ball-" + n, size=160)
    if want("ball-gloss"):
        # Only the light the glass throws back: a black glass ball, its brightness kept as the picture's alpha.
        reset(320, 320, 64, "None", "Standard")
        m = pbr("k", (0, 0, 0), rough=0.05, coat=1, ior=1.5)
        ball("b", 1, (0, 0, 0), m, seg=128)
        area((-2.0, -2.6, 3.2), (0, 0, 0), 420, 2.3)
        area((2.6, -0.2, -2.8), (0, 0, 0), 60, 2.2)
        area((0, -0.4, 4), (0, 0, 0), 120, 3)
        cam((0, -6, 0), (0, 0, 0), ortho=2.02)
        im = render("ball-gloss", size=160)
        a = np.asarray(im).astype(float) / 255
        l = np.asarray(Image.fromarray((np.clip(a[..., :3].mean(2) * a[..., 3], 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.6))).astype(float) / 255 * 0.95
        out = np.dstack([np.ones_like(l)] * 3 + [l])
        Image.fromarray((out * 255).astype("uint8")).save(os.path.join(ART, "ball-gloss.webp"), "WEBP", quality=92)


def tree(seed, depth, h, spread, r0, flat=0.45, lean=0.0, tips=2.4):
    """A coral: a skinned branching skeleton with rounded, swollen tips."""
    rng = np.random.default_rng(seed)
    V, E, Rr = [(0.0, 0.0, 0.0)], [], [r0 * 1.25]

    def grow(i, d, ang, length, r):
        n, x, z, y = 3, *V[i][::2], V[i][1]
        a = ang
        for k in range(n):
            a += rng.normal(0, 0.10) - a * 0.05
            x += math.sin(a) * length / n; z += math.cos(a) * length / n; y += rng.normal(0, 0.05) * flat
            V.append((x, y, z)); E.append((i, len(V) - 1)); i = len(V) - 1
            Rr.append(r * (1 - 0.12 * (k + 1) / n) * (1.3 if d == 0 and k == n - 1 else 1))
        if d:
            kids = 2 if rng.random() < 0.72 or d == depth else 3
            for q in range(kids):
                off = (q - (kids - 1) / 2) * spread * rng.uniform(0.85, 1.25)
                grow(i, d - 1, a + off, length * rng.uniform(0.68, 0.9), r * 0.84)

    grow(0, depth, lean, h, r0)
    me = bpy.data.meshes.new("t"); me.from_pydata(V, E, []); me.update()
    o = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(o); active(o)
    sk = o.modifiers.new("s", "SKIN")
    for v, r in zip(me.skin_vertices[0].data, Rr): v.radius = (r, r)
    me.skin_vertices[0].data[0].use_root = True
    o.modifiers.new("d", "SUBSURF").levels = 2; o.modifiers["d"].render_levels = 3
    for p in ("s", "d"): bpy.ops.object.modifier_apply(modifier=p)
    bpy.ops.object.shade_smooth()
    return o


def tint(name, base, tip, z0, z1, k=0.1):
    """Coral skin: deeper at the foot, light at the tips."""
    m = pbr(name, base, rough=0.38, sss=0.06, coat=0.3)
    t = m.node_tree; b = t.nodes["Principled BSDF"]
    g = t.nodes.new("ShaderNodeNewGeometry"); s = t.nodes.new("ShaderNodeSeparateXYZ"); mr = t.nodes.new("ShaderNodeMapRange"); mix = t.nodes.new("ShaderNodeValToRGB")
    t.links.new(g.outputs["Position"], s.inputs[0]); t.links.new(s.outputs["Z"], mr.inputs["Value"])
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = z0, z1
    t.links.new(mr.outputs[0], mix.inputs[0])
    mix.color_ramp.elements[0].color = (*lin(base), 1); mix.color_ramp.elements[1].color = (*lin(tip), 1)
    t.links.new(mix.outputs[0], b.inputs["Base Color"]); t.links.new(mix.outputs[0], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = k
    return m


def sea_light(k=1.0):
    area((-3, -4, 7), (0, 0, 1), 620 * k, 3, (0.92, 0.98, 1))
    area((4, -2, 2), (0, 0, 1), 170 * k, 3, (0.45, 0.8, 1))
    world((0.18, 0.42, 0.75), 0.55)


CORALS = {
    "coral-pink": (3, 3, 1.0, 0.86, 0.19, "#C9114F", "#FF6C93"),
    "coral-orange": (8, 3, 0.95, 0.95, 0.2, "#D63A08", "#FFA64A"),
    "coral-violet": (15, 3, 1.05, 0.8, 0.18, "#5B1FC4", "#B77BFF"),
    "coral-gold": (21, 2, 1.1, 1.05, 0.25, "#C96F04", "#FFD24F"),
}


def corals():
    for n, (seed, d, h, sp, r, a, b) in CORALS.items():
        if not want(n): continue
        reset(520, 520, 48, "None", "Khronos PBR Neutral")
        o = tree(seed, d, h, sp, r)
        zs = [v.co.z for v in o.data.vertices]; xs = [v.co.x for v in o.data.vertices]
        o.data.materials.append(tint(n, a, b, 0, max(zs)))
        sea_light()
        s = max(max(zs) - min(zs), max(xs) - min(xs)) * 1.04; cx = (max(xs) + min(xs)) / 2
        cam((cx, -12, (max(zs) + min(zs)) / 2 + 2), (cx, 0, (max(zs) + min(zs)) / 2), ortho=s)
        im = render(n, q=90); im = im.crop(im.getbbox()); im.thumbnail((300, 300), Image.LANCZOS)
        im.save(os.path.join(ART, n + ".webp"), "WEBP", quality=90)


def rock_strip(w, d, seed, amp, mat, z=0.0, down=False, f=1.0):
    """A long smooth reef rock with a rolling edge."""
    rng = np.random.default_rng(seed); ph = rng.uniform(0, 7, 9)
    nx, ny = 220, 26
    V, F = [], []
    for j in range(ny):
        t = j / (ny - 1)
        for i in range(nx):
            x = (i / (nx - 1) - 0.5) * w
            e = sum(math.sin(x * q * f + ph[k]) * amp / (k + 1.4) for k, q in enumerate((0.9, 1.7, 3.1, 5.2, 8.3)))
            y = (t - 0.5) * d
            prof = math.sqrt(max(0, 1 - (2 * t - 1) ** 2))
            V.append((x, y, z + (-1 if down else 1) * (prof * (0.62 + e) + 0.03 * math.sin(x * 11 + y * 9 + ph[6]))))
    for j in range(ny - 1):
        for i in range(nx - 1):
            a = j * nx + i; F.append((a, a + 1, a + 1 + nx, a + nx))
    return link("rock", V, F, mat, True)


def place(kind, x, y, z, s, turn=0.0, flip=False):
    seed, d, h, sp, r, a, b = CORALS[kind]
    o = tree(seed + int(x * 7) % 5, d - 1, h, sp, r * 1.12)
    zs = max(v.co.z for v in o.data.vertices)
    o.scale = (s / zs, s / zs, (-1 if flip else 1) * s / zs); o.location = (x, y, z); o.rotation_euler = (0, turn, 0)
    lo, hi = (z - s, z) if flip else (z, z + s)
    o.data.materials.append(tint(kind, b if flip else a, a if flip else b, lo, hi))
    return o


def seabed():
    """390 x 210 css px: sand with ripples, smooth rocks, coral at both sides and a clear middle for the launcher."""
    U = 50.0
    if not want("seabed"): return
    W, H = 390, 270
    reset(W * 2, H * 2, 48, "None", "Khronos PBR Neutral")
    w, h = W / U, H / U
    sand = pbr("sand", "#F2C48E", rough=0.8, emit="#C98B4A", k=0.05)
    V, F, nx, ny = [], [], 200, 110
    for j in range(ny):
        for i in range(nx):
            x, y = (i / (nx - 1) - 0.5) * (w + 2), -8 + j / (ny - 1) * 13
            z = 0.42 + 0.16 * math.sin(x * 0.8 + 1) * (0.3 + max(0, y + 4) / 9) + 0.028 * math.sin(y * 7.5 + 0.9 * math.sin(x * 1.3) + x * 0.6) + 0.05 * math.cos(x * 1.9)
            z -= max(0, y - 1.2) * 0.12
            V.append((x, y, z))
    for j in range(ny - 1):
        for i in range(nx - 1): a = j * nx + i; F.append((a, a + 1, a + 1 + nx, a + nx))
    link("sand", V, F, sand, True)
    rock = pbr("rock", "#3E5A8C", rough=0.7)
    for x, y, r, sc in ((-3.35, 0.6, 0.62, (1.3, 1, 0.8)), (-2.5, 1.1, 0.4, (1.2, 1, 0.7)), (3.3, 0.7, 0.7, (1.2, 1, 0.85)), (2.45, 1.2, 0.42, (1.3, 1, 0.7))):
        ball("r", r, (x, y, 0.42), rock, sc)
    place("coral-pink", -3.2, 0.3, 0.62, 2.1, -0.1); place("coral-violet", -2.35, 0.9, 0.5, 1.45, 0.12); place("coral-gold", -3.75, -0.7, 0.35, 0.95)
    place("coral-orange", 3.15, 0.4, 0.7, 1.95, 0.1); place("coral-pink", 2.3, 1.0, 0.5, 1.2, -0.05); place("coral-violet", 3.75, -0.6, 0.35, 1.05)
    shell = pbr("shell", "#FFD9C9", rough=0.3, coat=0.6)
    for x, y, s in ((-1.75, -0.9, 0.15), (1.95, -1.1, 0.17)): ball("s", s, (x, y, 0.43), shell, (1.2, 0.9, 0.5))
    star = pbr("star", "#FF7A3C", rough=0.5)
    pts = [(math.cos(k * math.pi / 5 + 0.3) * (0.24 if k % 2 == 0 else 0.1), math.sin(k * math.pi / 5 + 0.3) * (0.24 if k % 2 == 0 else 0.1)) for k in range(10)]
    o = link("st", [(x, y, 0) for x, y in pts] + [(0, 0, 0.09)], [(k, (k + 1) % 10, 10) for k in range(10)], star); o.location = (-1.1, -1.5, 0.44); o.rotation_euler = (0.2, 0, 0)
    area((-2.5, -3, 8), (0, 0, 0.5), 900, 3, (0.95, 0.98, 1)); area((3, -5, 3), (0, 0, 1), 200, 3, (0.5, 0.85, 1)); world((0.16, 0.42, 0.8), 0.6)
    e = 0.36
    cam((0, -14, 1.35 + 14 * math.tan(e)), (0, 0, 1.35), ortho=w)
    render("seabed", q=88)


def ceiling():
    """390 x 74: the reef rock the roots grow from."""
    if not want("ceiling"): return
    U = 50.0; W, H = 390, 74
    reset(W * 2, H * 2, 48, "None", "Khronos PBR Neutral")
    w, h = W / U, H / U
    rock_strip(w + 2, 2.6, 4, 0.13, pbr("rock", "#2A4F86", rough=0.6, coat=0.2), 0.95, True)
    area((-2, -5, 4), (0, 0, h / 2), 420, 3, (0.95, 0.98, 1)); area((2, -4, -3), (0, 0, h), 300, 4, (0.4, 0.8, 1)); world((0.2, 0.45, 0.8), 0.7)
    cam((0, -12, h / 2), (0, 0, h / 2), ortho=w)
    render("ceiling", q=88)


def launcher():
    """The brass launcher from the front: a ring with a channel for the speed light, on a coral-crusted foot."""
    if not want("launcher"): return
    reset(480, 480, 64, "None", "Khronos PBR Neutral")
    brass = pbr("brass", "#E8A83C", metal=1, rough=0.2); dark = pbr("dark", "#13233F", metal=0.6, rough=0.35); rock = pbr("rock", "#3B5F96", rough=0.65, coat=0.15)
    f = (math.pi / 2, 0, 0)
    torus("outer", 1.5, 0.1, (0, 0, 0), brass, f, 96, 20)
    torus("channel", 1.31, 0.13, (0, 0.06, 0), dark, f, 96, 20)
    torus("inner", 1.1, 0.13, (0, 0, 0), brass, f, 96, 20)
    cyl("back", 1.4, 0.2, (0, 0.5, 0), dark, 64, 0.02, f)
    for k in range(12):
        a = k / 12 * math.tau + math.pi / 12
        ball("rivet", 0.055, (math.cos(a) * 1.5, -0.1, math.sin(a) * 1.5), brass, seg=16)
    for x in (-1, 1): box("leg", (0.34, 0.7, 1.0), (x * 0.98, 0.2, -1.62), brass, 0.09, (0, x * -0.42, 0))
    box("base", (2.9, 1.0, 0.3), (0, 0.2, -2.02), brass, 0.1); box("cut", (2.2, 0.9, 0.12), (0, 0.18, -1.84), dark, 0.03)
    area((-2.5, -4, 4.5), (0, 0, 0), 430, 2.2); area((3, -3, -1), (0, 0, 0), 160, 2.5, (0.5, 0.85, 1)); area((0, -6, 0.5), (0, 0, 0), 120, 4); world((0.35, 0.6, 0.95), 0.6)
    cam((0, -12, 0.7), (0, 0, -0.32), ortho=4.2)
    render("launcher", q=92)


if __name__ == "__main__":
    balls(); corals(); seabed(); ceiling(); launcher()
