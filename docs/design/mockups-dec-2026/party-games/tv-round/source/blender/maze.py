"""Blast Maze: a sunk court of pale stone. Dark blocks, wooden crates, and round iron bombs with your colour on them."""
from kit import *
T = 1.7; FIRE = "ff8a2a"
def flame(s, at, half, ball=False):
    """Real fire: a glowing volume torn up by noise, white-yellow in the middle and deep orange at the edge."""
    s.sc.cycles.volume_biased = True; s.sc.cycles.volume_step_rate = 1.6; s.sc.cycles.volume_max_steps = 96
    key = "veil fire" + ("ball" if ball else "x" if half[0] > half[1] else "y")
    if key not in bpy.data.materials:
        m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new; tc, g, mp, ln, n, r, em, o = N("TexCoord"), N("NewGeometry"), N("Mapping"), N("VectorMath"), N("TexNoise"), N("ValToRGB"), N("Emission"), N("OutputMaterial"); ln.operation = "LENGTH"
        mp.inputs["Scale"].default_value = (1, 1, 1) if ball else ((.55, 1, 1) if half[0] > half[1] else (1, .55, 1)); L(tc.outputs["Object"], mp.inputs[0]); L(mp.outputs[0], ln.inputs[0]); n.inputs["Scale"].default_value = 1.9; n.inputs["Detail"].default_value = 6; n.inputs["Roughness"].default_value = .62; n.inputs["Distortion"].default_value = .8; L(g.outputs["Position"], n.inputs["Vector"])
        def M(op, a, b): q = N("Math"); q.operation = op; [L(v, q.inputs[k]) if hasattr(v, "node") else setattr(q.inputs[k], "default_value", v) for k, v in enumerate((a, b))]; return q.outputs[0]
        d = M("SUBTRACT", M("MULTIPLY", n.outputs[0], 1.9), M("MULTIPLY", ln.outputs["Value"], 1.05)); d = M("MAXIMUM", M("MULTIPLY", d, 1.5), 0); L(d, r.inputs[0]); E = r.color_ramp.elements; E[0].position, E[0].color = 0, (0, 0, 0, 1); E[1].position, E[1].color = 1, (*lin("ffd060"), 1)
        for p, c in ((.18, "b81c00"), (.45, "ff5a08"), (.72, "ff9a18")): q = E.new(p); q.color = (*lin(c), 1)
        L(r.outputs[0], em.inputs[0]); L(M("MULTIPLY", d, 2.8), em.inputs[1]); L(em.outputs[0], o.inputs["Volume"])
    b = s.box((0, 0, 0), (2, 2, 2), bpy.data.materials[key], bevel=0); b.location = at; b.scale = half
def maze(s, nx, ny, crates, blast=(), cases=(), shut=0):
    s.sat = 1.06; s.world("ffd8a0", .30); w, h = nx * T, ny * T; P = lambda i, j: ((i - (nx - 1) / 2) * T, (j - (ny - 1) / 2) * T); A = s.stuff("sandA", "a87e50", "c69e6c", .8, .85, .25, fine=.7); B = s.stuff("sandB", "966c42", "b48a58", .8, .85, .25, fine=.7); blk = s.stuff("basalt", "04404c", "0c6c78", .9, .24, .12, fine=.4, coat=.8); wall = s.stuff("wallst", "7a4c34", "a06c4c", .5, .85, .35, fine=.7); wd = s.stuff("wood", "6c3010", "9c5020", 1.1, .6, .3, squash=(1, 1, 9)); iron = s.mat("bands", "2a2c30", .9, .45, noise=.05)
    s.box((0, 0, -.7), (w + 9, h + 9, .8), wall, bevel=0)
    for i in range(nx):
        for j in range(ny):
            x, y = P(i, j); s.box((x, y, -.15), (T - .03, T - .03, .3), A if (i + j) % 2 else B, bevel=.02)
            edge = min(i, j, nx - 1 - i, ny - 1 - j) < shut
            if edge or (i % 2 and j % 2): z = 1.15 if edge else .85; s.box((x, y, z / 2), (T * .92, T * .92, z), blk, bevel=.07)
            if not edge and i % 2 and j % 2: s.box((x, y, .87), (T * .62, T * .62, .05), blk, bevel=.02)
    for i, j in crates:
        x, y = P(i, j); s.box((x, y, .46), (T * .74, T * .74, .88), wd, bevel=.03)
        for a in (-1, 1): s.box((x + a * T * .30, y, .46), (.13, T * .77, .92), iron, bevel=.015); s.box((x, y + a * T * .30, .46), (T * .77, .13, .92), iron, bevel=.015)
    for (i, j), kind in cases:  # a glass case shows you what is inside before you open it
        x, y = P(i, j); s.box((x, y, .47), (T * .74, T * .74, .88), s.mat("glass case", "e8f2ff", 0, .02, 1, alpha=.14, noise=0), bevel=.03); [s.box((x + a * T * .36, y + b * T * .36, .47), (.07, .07, .92), iron, bevel=.01) for a in (-1, 1) for b in (-1, 1)]; g = s.mat("prize", "ffd27a", .6, .2, lit=1.0, noise=0)
        if kind == "reach": [s.box((x, y, .5), k, g, (0, 0, .4)) for k in ((.9, .16, .16), (.16, .9, .16))]
        elif kind == "bomb": s.ball((x, y, .46), .28, g)
        else: s.box((x, y, .40), (.5, .22, .3), g); s.box((x - .12, y, .62), (.22, .22, .3), g)
    hot = s.mat("scorch", "ff3c00", 0, .6, lit=.6, noise=0); R = random.Random(7)
    for (i, j), arms in blast:
        x, y = P(i, j); s.point((x, y, 1.6), 560, FIRE, .5); s.box((x, y, .012), (T, T, .014), hot, bevel=0); flame(s, (x, y, .75), (T * .62, T * .62, 1.0), True)
        for dx, dy, n in arms:
            for k in range(1, n + 1): s.box((x + dx * T * k, y + dy * T * k, .012), (T, T, .014), hot, bevel=0)
            L_ = T * (n + .45); c = (x + dx * L_ / 2, y + dy * L_ / 2, .62); flame(s, c, (L_ / 2 + .3, T * .50, .80) if dx else (T * .50, L_ / 2 + .3, .80))
            e = (x + dx * T * n, y + dy * T * n, .6); s.point(e, 150, FIRE, .4); s.sparks(e, 16, 1.3, "ffc27a", r=.018)
    for a, b, l, r in ((0, h / 2 + .7, w + 2.8, 0), (0, -h / 2 - .7, w + 2.8, 0), (w / 2 + .7, 0, h, 1), (-w / 2 - .7, 0, h, 1)): s.box((a, b, .35), (1.3, l, 1.3) if r else (l, 1.3, 1.3), wall, bevel=.08)
    s.box((0, 0, -1.1), (w + 80, h + 80, .3), s.stuff("dust", "5c3a28", "7c5238", .3, .95, .3), bevel=0)
    s.area((-w * .55, h * 1.0, 15), (0, 0, 0), 7400, "ffe2b4", 3, 3); s.area((0, -h * 1.2, 16), (0, 0, 0), 4200, "e6ecf6", 9, 6); return P
def bomb(s, p, name, r=.46, left=1.): x, y = p; c = COL[name]; s.ball((x, y, r + .04), r, s.mat("shell", "0c0d10", .7, .22, 1, noise=.02), 4); s.ring((x, y, r + .04), r * 1.0, .075, s.glow(c, 4)); s.cyl((x, y, 2 * r + .06), .15, .14, s.gold, n=20); s.ball((x, y, 2 * r + .28), .12, s.glow("fff0c0", 16), 2); s.sparks((x, y, 2 * r + .3), 14, .55, "ffd890", r=.012); s.badge(name, (x, y - r * .98, r + .02), .17, 4); s.ngon((x, y, .02), T * .36, T * .42, 4, s.glow("ff3a10", 3.5), .02, pi / 4)
def tv4():
    s = Stage(); s.eye = (0, -13, 13); C = [(0, 6), (3, 6), (8, 6), (10, 6), (6, 5), (0, 4), (10, 4), (4, 4), (9, 0), (4, 0), (0, 1), (10, 1), (8, 3), (1, 2)]
    P = maze(s, 11, 7, C, [((6, 2), ((1, 0, 2), (-1, 0, 2), (0, 1, 2), (0, -1, 2)))], [((2, 0), "reach"), ((5, 6), "kick")])
    for n, p, i, j, w, l in [("Sam", "run", 2, 4.4, 95, 4), ("Kit", "plant", 7.5, 4, 200, 5), ("Rowan", "run2", 10, 2.5, 100, 3), ("Priya", "hit", 7.7, 2, 190, 2)]: x, y = P(i, j); s.player(n, p, (x, y, .3 if p == "hit" else 0), w, 1.5, r=.70, lives=(l, 5))
    bomb(s, P(6.4, 4), "Kit", .52); bomb(s, P(2, 2.6), "Sam", .52); s.cam((0, -14.4, 14.4), (0, -.5, .2), 40); s.shoot("maze-4")
def tv16():
    s = Stage(); s.eye = (0, -20, 20); R = random.Random(5); nx, ny = 15, 9; blast = [((4, 4), ((1, 0, 2), (-1, 0, 1), (0, 1, 2), (0, -1, 1))), ((10, 6), ((1, 0, 2), (-1, 0, 2), (0, -1, 2))), ((8, 0), ((1, 0, 2), (-1, 0, 1), (0, 1, 2)))]
    pl = [("Sam", "leap", 7.4, 4, 0), ("Priya", "run", 2, 1.6, 90), ("Jo", "plant", 1.6, 8, 180), ("Kit", "run2", 9.2, 4, 180), ("Nkechi", "brace", 14, 3.6, -90), ("Rowan", "hit", 10.2, 0, 180), ("Dev", "run", 6, 8, 0), ("Hana", "run2", 0, 5.4, 90), ("Bilal", "ready", 12, 2.2, -90), ("Freya", "run", 5, 0, 180), ("Lu", "plant", 5.8, 2, 0), ("Oskar", "run", 0, 2.6, 0), ("Ali", "run2", 9, 8, 180), ("Tamsin", "hit", 13, 6, 0), ("Marcus", "run", 1.6, 0, 180), ("Bart", "ready", 13.2, 8, -90)]
    bad = {(round(i) + a, round(j) + b) for _, _, i, j, _ in pl for a, b in ((0, 0), (1, 0), (-1, 0), (0, -1))} | {(i + dx * k, j + dy * k) for (i, j), arms in blast for dx, dy, n in arms for k in range(n + 1)} | {(6, 6), (14, 1)}
    C = [(i, j) for i in range(nx) for j in range(ny) if not (i % 2 and j % 2) and (i, j) not in bad and R.random() < .42]; P = maze(s, nx, ny, C, blast, [((6, 6), "reach"), ((14, 1), "bomb")])
    for k, (n, p, i, j, w) in enumerate(pl): x, y = P(i, j); s.player(n, p, (x, y, .3 if p in ("hit", "leap") else 0), w, 1.46, r=.64, lives=((3, 5, 4, 2)[k % 4], 5))
    for n, i, j in [("Jo", 2.7, 8), ("Lu", 6.9, 2), ("Dev", 4.9, 8), ("Marcus", 2.8, 0)]: bomb(s, P(i, j), n, .54)
    s.cam((0, -20.4, 20.4), (0, -.6, 0), 39); s.shoot("maze-16")
def win():
    s = Stage(); s.eye = (0, -10, 3); C = [(3, 6), (8, 6), (10, 6), (0, 3), (2, 4), (9, 4), (2, 6), (10, 3), (6, 6), (5, 4)]; P = maze(s, 13, 7, C, [((7, 2), ((1, 0, 2), (-1, 0, 1), (0, 1, 3)))]); x, y = P(4, 2); s.heavens([(-1, "5c3420"), (0, "ffc05c"), (.05, "ff9448"), (.12, "d87060"), (.2, "6c78b0"), (.34, "2c6cb8"), (1, "0c3888")], .75, 0, (-20, 3, "ffa850", 8), (.42, "ffc898", "4c64a4"), (.09, "ffc070", "7c4c60")); s.player("Kit", "champ", (x, y - .4), -60, 1.6, r=.8); s.cam((x - 1.9, -10.6, 2.8), (x + 2.2, 0, 1.75), 28, (x, y, 1.6), 2.4); a, b = P(8.7, 2); s.player("Rowan", "fly", (a + .4, b, 1.4), 200, 1.4, ring=False); s.shoot("maze-win", check=False)
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
