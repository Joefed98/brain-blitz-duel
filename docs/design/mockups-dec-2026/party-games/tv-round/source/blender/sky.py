"""Spitfire: silver planes over a dark sea. Get behind somebody and let go."""
from kit import *
import bmesh as BM
from maze import flame
def loft(L, u=28):
    V_, F_ = [], []
    for x, w, h, z in L:
        for i in range(u): a = 2 * pi * i / u; V_.append((x, w * cos(a), z + h * sin(a)))
    for j in range(len(L) - 1):
        for i in range(u): F_.append((j * u + i, j * u + (i + 1) % u, (j + 1) * u + (i + 1) % u, (j + 1) * u + i))
    return V_, F_ + [tuple(range(u))[::-1], tuple(range((len(L) - 1) * u, len(L) * u))]
def slab(P, t):
    """A tapered wing: (y, front, back, z)."""
    pr = [(0, 0), (.05, .6), (.2, 1), (.5, .8), (1, .06), (1, -.06), (.5, -.5), (.2, -.6), (.05, -.45)]; u = len(pr); V_ = [(a + (b - a) * f, y, z + h * t * abs(a - b)) for y, a, b, z in P for f, h in pr]; F_ = [(j * u + i, (j + 1) * u + i, (j + 1) * u + (i + 1) % u, j * u + (i + 1) % u) for j in range(len(P) - 1) for i in range(u)]; return V_, F_ + [tuple(range(u)), tuple(range((len(P) - 1) * u, len(P) * u))[::-1]]
def plane(s, name, at, yaw=0, roll=0, pitch=0, k=1., gunner=None, trail=5., turn=0., gold=False, firing=None):
    """Bare metal, with your colour on the nose and the wing tips and your shape on both wings."""
    c = COL[name]; sil = s.mat("silver", "b4bdc8", .75, .30, .3, noise=.06); col = s.mat("paint" + c, c, .35, .32, .5, lit=.16, noise=0); dk = s.mat("dkmetal", "14171c", .5, .4, noise=0); e = bpy.data.objects.new("plane", None); s.sc.collection.objects.link(e); e.location = at; e.rotation_euler = (rad(roll), rad(-pitch), rad(yaw)); e.rotation_mode = "XYZ"; e.scale = (k,) * 3; parts = []
    def put(VF, m, smooth=True, body=True):
        me = bpy.data.meshes.new("pl"); me.from_pydata(VF[0], [], VF[1]); me.update(); o = s.obj(me, m, smooth=smooth); o.parent = e; body and parts.append(o); return o
    put(loft([(1.35, .32, .38, 0), (.7, .36, .44, .02), (-.2, .33, .42, .04), (-1.2, .22, .30, .08), (-2.2, .10, .16, .13), (-2.7, .04, .07, .15)]), sil); put(loft([(2.35, .10, .10, 0), (2.20, .21, .22, 0), (1.85, .30, .33, 0), (1.35, .325, .385, 0)]), col)
    put(loft([(2.80, .02, .02, 0), (2.62, .11, .11, 0), (2.35, .17, .17, 0)]), dk); put(loft([(.62, .03, .03, .38), (.45, .17, .18, .43), (.05, .21, .28, .46), (-.45, .17, .20, .43), (-.90, .03, .03, .36)]), s.mat("canopy", "1b2a3c", .2, .05, 1, lit=.10, litcol="9fc4f0", noise=0))
    for y in (-1, 1):
        put(slab([(0, 1.05, -.65, -.10), (y * 1.3, .98, -.60, -.05), (y * 2.35, .74, -.42, .06)], .10), sil); put(slab([(y * 2.35, .74, -.42, .06), (y * 3.0, .42, -.26, .12), (y * 3.25, .12, -.14, .15)], .10), col); put(slab([(0, -1.80, -2.55, .15), (y * .95, -2.05, -2.55, .18), (y * 1.12, -2.25, -2.50, .19)], .09), sil if not gunner else s.mat("paint" + COL[gunner], COL[gunner], .35, .32, .5, lit=.16, noise=0))
        for q, nm, r, yy, xx in ((0, name, .46, 1.55, .20),): i = NAMES.index(nm); n, a, f = ((40, 0, 1) if i < 7 else (4, 0, 1.22) if i < 14 else (3, 0, 1.36)); d = s.poly([(r * f * cos(a + 2 * pi * j / n), r * f * sin(a + 2 * pi * j / n)) for j in range(n)], .015, s.glow(COL[nm], 1.6), (xx, y * yy, .17), bevel=0); d.parent = e; b = s.poly([(r * 1.25 * f * cos(a + 2 * pi * j / n), r * 1.25 * f * sin(a + 2 * pi * j / n)) for j in range(n)], .013, dk, (xx, y * yy, .155), bevel=0); b.parent = e
    if gunner:  # the gunner has the tail: their colour, and their shape on it
        i = NAMES.index(gunner); n, a, f = ((40, 0, 1) if i < 7 else (4, 0, 1.22) if i < 14 else (3, 0, 1.36))
        for y in (-.66, .66):
            for r, z, m in ((.36, .245, dk), (.27, .262, s.glow(COL[gunner], 1.8))): d = s.poly([(r * f * cos(a + 2 * pi * j / n), r * f * sin(a + 2 * pi * j / n)) for j in range(n)], .013, m, (-2.24, y, z), bevel=0); d.parent = e
    t = put(slab([(0, -1.80, -2.68, 0), (.72, -2.20, -2.74, 0), (.90, -2.36, -2.70, 0)], .09), sil if not gunner else s.mats["paint" + COL[gunner]]); t.location = (0, 0, .18); t.rotation_euler = (pi / 2, 0, 0); pr = put(loft([(2.54, 1.02, 1.02, 0), (2.53, 1.02, 1.02, 0)], 48), s.veil("dfe8f4", .05, .8), body=False); bpy.context.view_layer.update()
    for o in parts: m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m
    ctx = {"object": parts[0], "active_object": parts[0], "selected_objects": parts, "selected_editable_objects": parts}
    with bpy.context.temp_override(**ctx): bpy.ops.object.join()
    o = parts[0]; o.name = "plane-" + name; o.pass_index = 100 + NAMES.index(name); s.who[o.name] = name; s.tags.append((name, at)); M = e.matrix_world.copy()
    # smoke: where you have been, in your colour; gold if you are winning
    N = 26; y0 = rad(yaw); P = []; p = M @ V((-2.7, 0, .1)); a = y0
    for i in range(N): P.append(tuple(p)); a -= turn / N; p = p - V((cos(a), sin(a), 0)) * (trail / N)
    s.tube(P, .24 * k, s.veil("ffcf6a" if gold else c, 1.3 if gold else .42, .7), radii=[(.35 + 1.1 * i / N) * (1 - (i / N) ** 3) + .02 for i in range(N)])
    if firing:
        f = V(firing); g = M @ V((2.6, 0, 0)); [s.tube([tuple((M @ V((1.1, y, -.05))).lerp(f + (M @ V((0, y * .3, 0)) - M @ V((0, 0, 0))), t)) for t in (q, q + .06)], .045 * k, s.glow("ffe9b0", 14)) for y in (-1.3, 1.3) for q in np.arange(.02, .95, .16)]; [s.ball(tuple(M @ V((1.25, y, -.02))), .16 * k, s.glow("fff0c0", 14), 2) for y in (-1.3, 1.3)]
    return M
def cone(s, M, L=9., w=2.3, k=1., hot=True):
    """Your beam: whoever is in it is yours when you let go."""
    a, b, c = M @ V((2.6, 0, 0)), M @ V((L, -w, 0)), M @ V((L, w, 0)); me = bpy.data.meshes.new("beam"); me.from_pydata([tuple(a), tuple(b), tuple(c)], [], [(0, 1, 2)]); s.obj(me, s.veil("ff3a1c" if hot else "dfe8f4", .55 if hot else .16, .95)); [s.tube([tuple(a), tuple(p)], .035, s.glow("ff3a1c" if hot else "dfe8f4", 3 if hot else 1)) for p in (b, c)]
def hit(s, p, k=1.):
    s.ball(p, .30 * k, s.glow("fff2d0", 9)); s.point(p, 1600, "ffb060", .6); s.sparks(p, 60, 3.0 * k, "ffd08a", 20, r=.030)
    flame(s, tuple(p), (2.1 * k, 2.1 * k, 1.7 * k), True)
def sea(s, W, z=-17):
    """A dark sea a long way down, last light on it, and broken cloud in between."""
    s.sky([(-1, "2a3644"), (0, "7d8796"), (.10, "d9a880"), (.4, "6c7c93"), (1, "3c4c62")], .75); w = s.stuff("water", "0f2230", "1a3444", .12, .16, .9, fine=.12, dist=.7, coat=1, squash=(1, 1.7, 1)); s.box((0, 0, z), (W * 4, W * 4, .1), w, bevel=0)
    for k, (h, sc, c, lo, most) in enumerate(((z + 5, .050, "8a94a4", .50, .80), (z + 9.5, .075, "b9b4b6", .57, .62))):
        m = bpy.data.materials.new("veil cloud"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new; g, mp, n, r, d, t, mx, o = N("NewGeometry"), N("Mapping"), N("TexNoise"), N("ValToRGB"), N("BsdfDiffuse"), N("BsdfTransparent"), N("MixShader"), N("OutputMaterial"); mp.inputs["Location"].default_value = (k * 31 + 7, k * 17 + 3, 0); mp.inputs["Scale"].default_value = (1, 1.5, 1); n.inputs["Scale"].default_value = sc; n.inputs["Detail"].default_value = 10; n.inputs["Roughness"].default_value = .58; n.inputs["Distortion"].default_value = .4
        L(g.outputs["Position"], mp.inputs[0]); L(mp.outputs[0], n.inputs["Vector"]); L(n.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[1].position = lo, lo + .17; e[0].color, e[1].color = (0, 0, 0, 1), (most, most, most, 1); d.inputs[0].default_value = (*lin(c), 1); L(r.outputs[0], mx.inputs[0]); L(t.outputs[0], mx.inputs[1]); L(d.outputs[0], mx.inputs[2]); L(mx.outputs[0], o.inputs[0]); s.box((0, 0, h), (W * 4, W * 4, .01), m, bevel=0)
    for d, c, k in (((.72, -.62, -.42), "ffb27c", 3.6), ((.1, .55, -.85), "d4e0f4", 3.0)): l = bpy.data.lights.new("sun", "SUN"); l.color = lin(c); l.energy = k; l.angle = .03; o = bpy.data.objects.new("sun", l); s.sc.collection.objects.link(o); o.rotation_euler = V(d).to_track_quat("-Z", "Y").to_euler()
def tv4():
    s = Stage(); sea(s, 60); K = 1.05
    M = plane(s, "Rowan", (-3.6, -2.6, 0), 24, -16, 0, K, trail=6, turn=-.7); cone(s, M, 9.0, 2.2); plane(s, "Dev", (4.0, .7, 0), 18, 24, 0, K, trail=6, turn=.5); plane(s, "Priya", (-6.4, 4.4, .4), -28, 20, 0, K, trail=6, turn=.9, gold=True); plane(s, "Kit", (6.6, -4.4, 0), 160, -26, 0, K, trail=5, turn=-.8)
    s.cam((0, -17, 21), (0, .2, 0), 38); s.shoot("sky-4")
def tv16():
    s = Stage(); sea(s, 74); K = 1.12; hitp = (11.0, 4.2, 0)
    M = plane(s, "Sam", (-9.6, -4.6, 0), 14, -14, 0, K, "Priya", 6, -.6); cone(s, M, 9.6, 2.3); plane(s, "Jo", (-1.6, -2.6, 0), 8, 20, 0, K, "Kit", 5, .4); plane(s, "Nkechi", (-10.6, 5.8, 0), -38, 18, 0, K, "Rowan", 6, .8, gold=True); plane(s, "Dev", (4.4, 1.6, 0), 21, -12, 0, K, "Hana", 6, -.5, firing=hitp); plane(s, "Bilal", (*hitp[:2], .2), 30, 50, -8, K, "Freya", 4, .4); hit(s, (12.0, 5.0, 0), .85)
    plane(s, "Lu", (-2.6, 7.2, 0), 200, -22, 0, K, "Oskar", 6, -.8); plane(s, "Ali", (7.4, -6.2, 0), 150, 24, 0, K, "Tamsin", 6, .9); plane(s, "Marcus", (-4.0, -7.8, 0), -12, 12, 0, K, "Bart", 4.5, .5)
    s.cam((0, -23, 28), (0, .1, 0), 40); s.shoot("sky-16")
def win():
    s = Stage(); sea(s, 60); plane(s, "Rowan", (-2.6, -1.6, 1.2), -152, 16, 5, 1.45, trail=7, turn=.6, gold=True); plane(s, "Dev", (5.6, 3.2, -1.6), -40, 34, -16, 1.15, trail=4, turn=.4); hit(s, (6.6, 2.6, -1.0), 1.5)
    s.cam((-3.4, -11.6, 11.6), (.7, .1, 0), 36, (-2.6, -1.6, 1.2), 3.2); s.shoot("sky-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
