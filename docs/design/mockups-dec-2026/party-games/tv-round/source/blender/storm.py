"""Join the Storm: a bare rooftop in the rain. Get off the red. If it gets you, you are the storm."""
from kit import *
RED = "ff1f12"
def roof(s, w, d, lanes=(), marks=(), hits=(), gems=(), rain=260):
    s.sat = 1.05; s.heavens([(-1, "0a2038"), (-.12, "2c4a78"), (-.02, "d08a4a"), (.02, "e8a050"), (.07, "8a5c80"), (.15, "3a4a90"), (.35, "1c2c6c"), (1, "0c1440")], .8, 0, None, (.95, "7a86c8", "141a48"), (.16, "9a88b8", "1e2454")); conc = s.stuff("wetroof", "16384c", "2c6078", .28, .30, .25, fine=.35, coat=.7, sharp=.24); dk = s.stuff("coping", "0e1c2c", "1a3044", .8, .5, .2); red = s.mat("hot", "ff1a0c", 0, .4, .6, lit=.42, noise=0)
    s.box((0, 0, -.2), (w, d, .4), conc, bevel=0); [s.box((x, 0, .003), (.05, d, .006), dk, bevel=0) for x in np.arange(-w / 2 + 3, w / 2, 3)]; [s.box((0, y, .003), (w, .05, .006), dk, bevel=0) for y in np.arange(-d / 2 + 3, d / 2, 3)]
    for x, y, a, b in ((0, -d / 2 - .35, w + 1.4, .7), (0, d / 2 + .35, w + 1.4, .7), (-w / 2 - .35, 0, .7, d), (w / 2 + .35, 0, .7, d)): s.box((x, y, .10), (a, b, .75), dk, bevel=.05)
    s.box((0, 0, -8), (w + .8, d + .8, 15), s.stuff("side", "14283c", "20405a", .5, .8, .2), bevel=.05)
    for x, y, r in marks: s.cyl((x, y, .016), r, .012, red, bevel=0); s.ringseg(r + .10, r + .24, 0, 2 * pi - .001, .03, s.glow(RED, 6), (x, y, .03), bevel=0, n=96)
    for x, k in lanes: s.box((x, 0, .016), (k, d - .05, .012), red, bevel=0); [s.box((x + u * (k / 2 + .14), 0, .03), (.12, d - .05, .03), s.glow(RED, 6), bevel=0) for u in (-1, 1)]
    for x, y in hits: s.bolt((x + 1.2, y + 1.5, 15), (x, y, .05), "e6eeff", .10, 26, .05, 4); s.cyl((x, y, .016), 1.3, .012, s.mat("struck", "e8eef6", 0, .5, lit=2.5, noise=0), bevel=0); s.sparks((x, y, .15), 60, 2.4, "e8f0ff", 24, .9, r=.014); s.point((x, y, 2.0), 1100, "d8e4ff", .5)
    for x, y in gems: s.gem((x, y, .80), .38, s.mat("amber", "ffb020", 0, .08, 1, lit=1.4, noise=0), rot=(.2, .1, 0)); s.cyl((x, y, .02), .45, .01, s.mat("amberfloor", "ffb020", 0, .5, lit=.35, noise=0), bevel=0)
    R = random.Random(3); tw = s.stuff("tower", "123a5e", "1c5480", .3, .8, .1)
    for i in range(40):
        x, y = R.uniform(-52, 52), R.uniform(d / 2 + 10, d / 2 + 44); h = R.uniform(4, 22) - 6; ww = R.uniform(4, 8); s.box((x, y, h / 2 - 9), (ww, ww, h + 18), tw, bevel=.05)
        wc, nw = R.choice(("ffb04a", "ffc878", "ffb04a", "6cc8f0")), int(ww / .9); dim = max(.5, 1.7 - (y - d / 2) * .022)
        for a in range(nw):  # offices: straight rows of windows, a third of them still working late
            for b in range(11):
                if R.random() < .34: s.box((x - ww / 2 + (a + .5) * ww / nw, y - ww / 2 - .02, h - .9 - b * 1.05), (ww / nw * .58, .02, .46), s.glow(wc, round(dim * R.choice((.5, .8, 1.2)), 1)), bevel=0)
    rm = s.glow("a8bccb", .9); rm.name = "rain"
    for i in range(rain): x, y, z = R.uniform(-w * .75, w * .75), R.uniform(-d * .9, d * .9), R.uniform(0, 11); s.tube([(x, y, z), (x + .10, y, z - R.uniform(.4, .9))], .006, rm)
    s.fog = ("3a6ca0", d + 12, d + 64, .74); s.area((-12, -14, 15), (0, 0, 0), 2400, "cfe2ff", 6, 6); s.area((12, 12, 13), (0, 0, 1), 2800, "6a9cf0", 5, 10)
def thunder(s, at, r, seed):
    """A real scrap of cloud: thick in the middle, torn at the edge, with a spark in it."""
    m = bpy.data.materials.new("veil thunder"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new; tc, ln, n, ad, ml, v, o = N("TexCoord"), N("VectorMath"), N("TexNoise"), N("Math"), N("Math"), N("VolumePrincipled"), N("OutputMaterial"); ln.operation = "LENGTH"; n.noise_dimensions = "4D"; n.inputs["W"].default_value = seed * 3.7; n.inputs["Scale"].default_value = 2.3; n.inputs["Detail"].default_value = 7; n.inputs["Roughness"].default_value = .62
    L(tc.outputs["Object"], ln.inputs[0]); L(tc.outputs["Object"], n.inputs["Vector"]); ad.operation = "SUBTRACT"; L(n.outputs[0], ad.inputs[0]); q = N("Math"); q.operation = "MULTIPLY"; L(ln.outputs["Value"], q.inputs[0]); q.inputs[1].default_value = .66; L(q.outputs[0], ad.inputs[1]); ml.operation = "MULTIPLY"; ml.use_clamp = False; ml.inputs[1].default_value = 90; L(ad.outputs[0], ml.inputs[0]); mx = N("Math"); mx.operation = "MAXIMUM"; mx.inputs[1].default_value = 0; L(ml.outputs[0], mx.inputs[0]); L(mx.outputs[0], v.inputs["Density"]); v.inputs["Color"].default_value = (*lin("c8c4f0"), 1); L(v.outputs[0], o.inputs["Volume"])
    b = s.ball((0, 0, 0), 1, m, 3); b.location = at; b.scale = (r * 1.25, r * .95, r * .72); s.sc.cycles.volume_bounces = 2; s.sc.cycles.volume_biased = True; s.sc.cycles.volume_max_steps = 128; s.point((at[0], at[1] - .1, at[2] - .2), 60, "cfe0ff", .1)
def rider(s, n, x, y, z, tx, ty, sc, pose="aim", seed=1):
    """Struck: up on a cloud of your own, with one strike to spend. Your aim is your shape on the roof."""
    c = COL[n]; w = math.degrees(math.atan2(ty - y, tx - x)); thunder(s, (x, y, z - .50 * sc), 1.55 * sc, seed)
    s.player(n, pose, (x, y, z), w, sc, ring=False); a, b = V((x, y, z - .7)), V((tx, ty, .06)); g = s.glow(c, 5); [s.tube([tuple(a.lerp(b, t)), tuple(a.lerp(b, t + .035))], .05, g) for t in np.arange(.08, .92, .075)]; s.pad(n, (tx, ty, .02), .95, k=4)
def tv4():
    s = Stage(); s.eye = (0, -16, 10); roof(s, 15.4, 9.0, [(2.9, 2.4)], [(-3.9, -2.1, 1.5)], [(6.0, 3.2)], [(.1, -3.2), (-1.2, 2.9), (6.2, -3.0)]); rider(s, "Rowan", -4.6, 4.7, 4.0, -.7, -.5, 1.55)
    s.player("Sam", "run", (-6.0, .7), 165, 1.6); s.player("Priya", "leap", (1.0, 1.9), 190, 1.6); s.player("Kit", "run2", (5.4, -1.0), -20, 1.6); s.cam((0, -16.6, 10.0), (0, .25, 1.55), 41); s.shoot("storm-4")
def tv16():
    s = Stage(); s.eye = (0, -21, 14); roof(s, 21.5, 12, [(-1.0, 2.4)], [(-7.4, -3.2, 1.7), (6.8, -3.8, 1.7)], [(9.4, 2.8)], [(-9.8, .2), (2.6, -5.2), (3.4, 4.6), (-4.0, -5.0)], 300)
    for i, (n, x, y, z, tx, ty) in enumerate([("Rowan", -9.6, 7.2, 5.0, -5.0, -.4), ("Bilal", -3.2, 7.8, 5.6, 1.9, 1.0), ("Tamsin", 3.4, 7.8, 5.6, 5.4, .3), ("Lu", 9.8, 7.2, 5.0, 9.3, -1.2)]): rider(s, n, x, y, z, tx, ty, 1.36, seed=i)
    for n, p, x, y, w in [("Sam", "run", -9.6, -3.4, 180), ("Priya", "leap", 1.1, -2.2, 0), ("Jo", "run2", -5.0, -5.0, -30), ("Kit", "run", 9.2, -4.6, -10), ("Nkechi", "run2", -3.4, 2.2, 170), ("Dev", "run", 1.4, 3.6, 10), ("Hana", "leap", 4.3, -2.6, 160), ("Freya", "brace", -9.2, 2.8, -60), ("Oskar", "run", 7.4, 1.6, 0), ("Ali", "run2", -4.6, -2.4, 200), ("Marcus", "flail", 6.4, 4.4, -90), ("Bart", "run", 4.4, -5.2, 200)]: s.player(n, p, (x, y), w, 1.42, r=.72)
    s.cam((0, -22.0, 14.6), (0, .75, 1.35), 42.5); s.shoot("storm-16")
def win():
    s = Stage(); s.eye = (0, -11, 2); roof(s, 15.4, 9.0, [], [(3.9, .4, 1.5)], [(3.9, .4)], [(-4.6, .6)]); s.player("Sam", "champ", (-1.2, -1.9), -64, 1.6, r=.9); rider(s, "Kit", 8.9, 4.8, 3.7, 6.6, 1.9, 1.45, seed=2); rider(s, "Priya", .9, 5.4, 4.5, 3.9, .4, 1.45, "point", 3)
    s.cam((-3.0, -11.6, 2.5), (1.0, 0, 2.7), 27, (-1.2, -1.9, 1.8), 2.6); s.shoot("storm-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
