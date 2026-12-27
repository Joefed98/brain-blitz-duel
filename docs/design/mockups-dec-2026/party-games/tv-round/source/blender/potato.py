"""Hot Potato: a raked garden by moonlight. The core is the only warm thing in it."""
from kit import *
HOT = "ff6a1a"
def sand(s, name, centres):
    """Raked in rings round each centre, the way a stone garden is."""
    m = s.stuff(name, "6f7680", "8d949d", .35, .95, .5, fine=.25, dist=.03); nt = m.node_tree; N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new; g = N("NewGeometry"); last = None
    for c in centres: d = N("VectorMath"); d.operation = "DISTANCE"; L(g.outputs["Position"], d.inputs[0]); d.inputs[1].default_value = (*c, 0); q = N("Math"); q.operation = "MINIMUM"; q.inputs[1].default_value = 99; L(d.outputs["Value"], q.inputs[0]); last and L(last.outputs[0], q.inputs[1]); last = q
    w = N("Math"); w.operation = "MULTIPLY"; w.inputs[1].default_value = 17; L(last.outputs[0], w.inputs[0]); sn = N("Math"); sn.operation = "SINE"; L(w.outputs[0], sn.inputs[0]); b = N("Bump"); b.inputs["Strength"].default_value = .9; b.inputs["Distance"].default_value = .06; L(sn.outputs[0], b.inputs["Height"]); q = nt.nodes["Principled BSDF"].inputs["Normal"]; L(q.links[0].from_socket, b.inputs["Normal"]); L(b.outputs[0], q); return m
def rock(s, at, sc, seed):
    me = s.bm(lambda b: bmesh.ops.create_icosphere(b, subdivisions=4, radius=1)); R = np.random.default_rng(seed); W = R.normal(size=(5, 3)) * 1.5; P = R.uniform(0, 6, 5); A = R.normal(size=(9, 3)); A /= np.linalg.norm(A, axis=1)[:, None]; C = R.uniform(.72, .95, 9)
    for v in me.vertices:
        p = np.array(v.co); p *= 1 + .10 * np.sin(W @ p + P).sum() / 2
        for a, c in zip(A, C): h = p @ a; p = p - a * max(0, h - c)
        v.co = p
    return s.obj(me, s.stuff("rock", "1c2026", "30363e", 1.6, .75, .7, fine=.7), at, (0, 0, seed), sc)
def garden(s, W, D, centres):
    s.world("22304a", .55); s.box((0, 0, -.2), (W * 2, D * 2, .4), sand(s, "raked", centres), bevel=0); ed = s.stuff("slate", "15181d", "252a31", .8, .5, .3)
    for x, y, w, d in ((0, D + .5, W * 2 + 2, 1.0), (0, -D - .5, W * 2 + 2, 1.0), (-W - .5, 0, 1.0, D * 2), (W + .5, 0, 1.0, D * 2)): s.box((x, y, .0), (w, d, .7), ed, bevel=.06)
    s.box((0, D + 3.2, 2.0), (W * 2 + 16, .5, 5.5), s.stuff("plaster", "4a5668", "5f6d82", .4, .9, .2), bevel=.05); s.box((0, D + 3.1, 4.9), (W * 2 + 17, 1.6, .35), ed, bevel=.08); s.box((0, 0, -.7), (W * 2 + 30, D * 2 + 30, .3), s.stuff("moss", "10171a", "1c2628", 1.5, .95, .6), bevel=0)
    for i in range(9): x = -W * 1.1 + i * W * 2.2 / 8; s.cyl((x, D + 6, 5), .14 + .05 * (i % 3), 12, ed, n=12, rot=(.04 * (i % 3 - 1), .10 * (i % 2 * 2 - 1), 0))
    s.area((-W * 1.1, D * 1.2, 15), (0, 0, 0), 6500, "a9c6f2", 3, 3); s.area((0, -D * 2, 14), (0, 0, 0), 2400, "c8d8f2", 8, 5); s.fog = ("26354c", D * 4, D * 9, .7)
def core(s, p, r=.55, heat=2.9, floor=(0, 0)):
    m = s.stuff("magma", "fff0b0", "ff4a08", 2.6, .5, .3, kind="VORONOI", sharp=.22, lit=9.); s.ball(p, r, m, 4); s.point(p, 420, HOT, .5); [s.ring(p, r * 1.18, .035, s.mat("cage", "14161b", .8, .4), 48, tilt=t) for t in ((0, 0, 0), (pi / 2, 0, .3), (pi / 2, 0, .3 + pi / 2))]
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
