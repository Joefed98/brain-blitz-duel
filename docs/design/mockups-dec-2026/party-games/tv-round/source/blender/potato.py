"""Hot Potato: a raked garden by moonlight. The core is the only warm thing in it."""
from kit import *
HOT = "ff6a1a"
def sand(s, name, centres):
    """Raked in rings round each centre, the way a stone garden is."""
    m = s.stuff(name, "4c647c", "8098b0", .35, .95, .5, fine=.25, dist=.03); nt = m.node_tree; N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new; g = N("NewGeometry"); last = None
    for c in centres: d = N("VectorMath"); d.operation = "DISTANCE"; L(g.outputs["Position"], d.inputs[0]); d.inputs[1].default_value = (*c, 0); q = N("Math"); q.operation = "MINIMUM"; q.inputs[1].default_value = 99; L(d.outputs["Value"], q.inputs[0]); last and L(last.outputs[0], q.inputs[1]); last = q
    w = N("Math"); w.operation = "MULTIPLY"; w.inputs[1].default_value = 17; L(last.outputs[0], w.inputs[0]); sn = N("Math"); sn.operation = "SINE"; L(w.outputs[0], sn.inputs[0]); b = N("Bump"); b.inputs["Strength"].default_value = .9; b.inputs["Distance"].default_value = .06; L(sn.outputs[0], b.inputs["Height"]); q = nt.nodes["Principled BSDF"].inputs["Normal"]; L(q.links[0].from_socket, b.inputs["Normal"]); L(b.outputs[0], q); return m
def rock(s, at, sc, seed):
    me = s.bm(lambda b: bmesh.ops.create_icosphere(b, subdivisions=4, radius=1)); R = np.random.default_rng(seed); W = R.normal(size=(5, 3)) * 1.5; P = R.uniform(0, 6, 5); A = R.normal(size=(9, 3)); A /= np.linalg.norm(A, axis=1)[:, None]; C = R.uniform(.72, .95, 9)
    for v in me.vertices:
        p = np.array(v.co); p *= 1 + .10 * np.sin(W @ p + P).sum() / 2
        for a, c in zip(A, C): h = p @ a; p = p - a * max(0, h - c)
        v.co = p
    return s.obj(me, s.stuff("rock", "142434", "2c4a5c", 1.6, .75, .7, fine=.7), at, (0, 0, seed), sc)
def moss(s, W, D):
    """Low cushions of moss along the kerb, where nobody stands."""
    m = s.stuff("mossy", "0c4a2c", "2c8a4c", 3, .95, .9, fine=1.2, dist=.08); R = random.Random(5)
    for i in range(46): sg = R.choice((-1, 1)); x, y = (sg * (W + R.uniform(.2, 1.3)), R.uniform(-D, D + 1)) if i % 2 else (R.uniform(-W - 1, W + 1), D + R.uniform(.3, 1.6)); s.ball((x, y, .28), R.uniform(.35, .85), m, 3).scale = (1.3, 1, .55)
def bamboo(s, W, D):
    """A stand of bamboo behind the wall, moon on it."""
    st, lf = s.stuff("cane", "14603c", "44a868", 2, .35, .1, coat=.5), s.mat("leaf", "2c9458", 0, .5, .3, noise=0, lit=.08); R = random.Random(9)
    for i in range(150):
        x, y, h = R.uniform(-W * 1.6, W * 2.3), D + R.uniform(5.4, 10), R.uniform(8, 13); a, b = R.uniform(-.07, .07), R.uniform(-.05, .05); s.cyl((x, y, h / 2 - 1), R.uniform(.09, .17), h, st, n=14, rot=(b, a, 0))
        for _ in range(9): z = R.uniform(1.2, h - 1); q = R.uniform(0, 6.3); p = V((x + a * (z - h / 2 + 1), y, z)); d = V((cos(q), sin(q) * .5, R.uniform(-.5, .1))) * R.uniform(.7, 1.3); u = V((-d.y, d.x, .3)).normalized() * .10; me = bpy.data.meshes.new("lf"); me.from_pydata([tuple(p), tuple(p + d * .45 + u), tuple(p + d), tuple(p + d * .45 - u)], [], [(0, 1, 2, 3)]); s.obj(me, lf)
def garden(s, W, D, centres):
    s.sat = 1.06; s.heavens([(-1, "0c2438"), (0, "1c5478"), (.12, "143c6c"), (.4, "0c2450"), (1, "081838")], .75, 0, (37, 15, "88b8ff", 7), (.30, "8cb4e8", "1c3864"), None, 1.); s.box((0, 0, -.2), (W * 2, D * 2, .4), sand(s, "raked", centres), bevel=0); ed = s.stuff("slate", "0c1a2c", "1a3044", .8, .5, .3)
    for x, y, w, d in ((0, D + .5, W * 2 + 2, 1.0), (0, -D - .5, W * 2 + 2, 1.0), (-W - .5, 0, 1.0, D * 2), (W + .5, 0, 1.0, D * 2)): s.box((x, y, .0), (w, d, .7), ed, bevel=.06)
    s.box((0, 0, -.7), (W * 2 + 60, D * 2 + 60, .3), s.stuff("pond", "004454", "0898a0", .3, .05, .5, fine=.12, dist=.12, coat=1, lit=.12), bevel=0); moss(s, W, D)
    bamboo(s, W, D)
    s.area((-W * 1.1, D * 1.2, 15), (0, 0, 0), 6500, "a4c8f8", 3, 3).visible_glossy = False; s.area((-W, D + 1.5, 9), (0, D + 8, 1), 2600, "9cd8ff", W * 1.5, 3); s.area((0, -D * 2, 14), (0, 0, 0), 2400, "c8d8f2", 8, 5); s.fog = ("143464", D * 4, D * 9, .7)
def core(s, p, r=.55, heat=2.9, floor=(0, 0)):
    m = s.stuff("magma", "ffb020", "d82000", 2.6, .5, .3, kind="VORONOI", sharp=.16, lit=4.); s.ball(p, r, m, 4); s.point(p, 420, HOT, .5); [s.ring(p, r * 1.18, .035, s.mat("cage", "14161b", .8, .4), 48, tilt=t) for t in ((0, 0, 0), (pi / 2, 0, .3), (pi / 2, 0, .3 + pi / 2))]
    x, y = floor; s.cyl((x, y, .012), heat, .012, s.veil(HOT, .035, .9), bevel=0, n=96); s.ringseg(heat - .13, heat, 0, 2 * pi - .001, .03, s.glow("ff5a10", 6), (x, y, .03), bevel=0, n=96)
def tv4():
    s = Stage(); s.eye = (0, -16, 11); garden(s, 9.0, 5.4, [(0, .3), (-7.0, 3.6), (7.2, -3.4)]); rock(s, (-7.0, 3.6, .5), (1.3, 1.0, 1.7), 3); rock(s, (-5.7, 4.2, .2), (.8, .7, .9), 5); rock(s, (7.4, -3.5, .3), (1.2, .9, 1.0), 8)
    core(s, (.95, .05, 2.45), .55, 3.1, (0, .3)); s.player("Dev", "hold", (0, .3), -20, 1.62, lives=(1, 3)); s.player("Jo", "run2", (-4.2, 1.7), 165, 1.62, lives=(3, 3)); s.player("Sam", "run", (4.5, 2.2), 25, 1.62, lives=(2, 3)); s.player("Priya", "leap", (3.0, -3.1, .3), -40, 1.62, lives=(3, 3))
    s.cam((0, -15.8, 11.0), (0, .0, .75), 46); s.shoot("potato-4")
def tv16():
    s = Stage(); C = [(-5.6, -1.6), (1.4, 3.3), (5.9, -2.2)]; s.eye = (0, -21, 15); garden(s, 12.2, 7.4, C + [(-10.6, 5.6)]); rock(s, (-10.8, 5.6, .5), (1.3, 1.0, 1.6), 3); rock(s, (-9.4, 6.4, .2), (.8, .7, .9), 5)
    for (x, y), n, w, dx, l in zip(C, ("Kit", "Marcus", "Tamsin"), (-15, -160, -20), (.85, -.85, .85), (2, 1, 3)): core(s, (x + dx, y - .25, 2.05), .50, 2.7, (x, y)); s.player(n, "hold", (x, y), w, 1.36, r=.72, lives=(l, 3))
    for i, (n, p, x, y, w) in enumerate([("Priya", "run", -9.9, -2.4, 190), ("Nkechi", "flail", -8.0, 1.8, 130), ("Jo", "run2", -4.6, 2.3, 80), ("Sam", "leap", -2.0, -3.9, -30), ("Bart", "ready", -5.0, 5.8, -80), ("Lu", "run", -1.9, 5.9, 150), ("Hana", "brace", 4.7, 6.0, -100), ("Oskar", "run2", -1.0, .2, 200), ("Ali", "leap", 5.0, 2.3, 10), ("Bilal", "ready", 8.6, 4.4, -110), ("Dev", "run", 9.6, .5, 40), ("Rowan", "slide", 2.4, -3.4, 200), ("Freya", "run2", 9.4, -4.4, -20)]): s.player(n, p, (x, y), w, 1.36, r=.72, lives=((3, 2, 3, 1, 2)[i % 5], 3))
    s.cam((0, -21.0, 15.6), (0, -.1, .6), 46); s.shoot("potato-16")
def win():
    s = Stage(); s.eye = (-2, -10, 2); garden(s, 9.0, 5.4, [(1.8, 1.2)]); rock(s, (-7.0, 4.0, .5), (1.4, 1.1, 1.8), 3); s.player("Priya", "champ", (-1.7, -1.2), -66, 1.6, r=.9); p = (2.3, 1.4, 1.7); s.ball(p, .62, s.glow("fff0cc", 22)); s.sparks(p, 120, 4.2, "ffb45a", 34, r=.020); s.ball(p, 2.4, s.veil(HOT, .22, .5), 4); s.point(p, 3200, "ff8a3a", .5); [s.bolt(p, V(p) + V((cos(t), -.2, sin(t))) * 2.6, "ffc080", .02, 12, .12, 1, seed=t) for t in np.arange(7) * .9]
    s.ringseg(2.9, 3.05, 0, 2 * pi - .001, .03, s.glow("ff5a10", 7), (2.3, 1.4, .03), bevel=0, n=96); s.cam((-2.6, -10.4, 2.2), (.7, 0, 1.9), 28, (-1.7, -1.2, 1.8), 2.4); s.shoot("potato-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
