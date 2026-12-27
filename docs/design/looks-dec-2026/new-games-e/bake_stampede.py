"""Stampede's pictures (Dec 2026): a sunlit canyon in sand and terracotta (Joe, 27 Dec 2026). The people, the walkers, the
saw and the gate are the mockup's own models (stage-2c/source/scenes on claude/new-game-mockups-c-dec26), relit by the sun;
the road, the rocks, the sky, the fort and the flags are built here. Each is rendered alone from the run's camera so the game
can place it itself. 10 px of the sim is one unit.

MOCK=<that source folder, its people.py run first> OUT=<folder> python bake_stampede.py [name...]   then pack.py"""
import os, sys
sys.path[:0] = [os.environ["MOCK"], os.path.join(os.environ["MOCK"], "scenes")]
from stampede import *
OUT = os.environ["OUT"]; SPP = int(os.environ.get("SPP", "0"))
def start(n, scale, clear, w, h): reset(SPP or n, scale, clear, w, h)
def lights(k=1.0):
    """High sun over the left shoulder, a blue sky's fill, warm light thrown back off the rock."""
    world((.42, .50, .72), .75 * k, None); sun((.62, .55, -.95), 5.2 * k, (1, .86, .62), .02); sun((-.7, .5, -.12), 1.1 * k, (1, .62, .36), .4)
def look(at, tall, w, h, d=(0, 44.5, -27)):
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = tall * max(1, w / h); d = Vector(d).normalized(); o.location = Vector(at) - d * 90; o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); c.clip_end = 600; bpy.context.scene.camera = o
def shot(w, h, at, tall):
    """The run's camera's own angle on one thing standing at `at`, close up: `tall` units fill the height."""
    start(40, 1, True, w, h); lights(); look(at, tall, w, h)
def strata(name="strata", low="#7d321c", high="#e9a765", wob=1.0, k=1.0, off=0.0):
    """Canyon rock: bands of rust, terracotta and sand laid level, a little uneven, darker in the cracks."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = .92; b.inputs["Specular IOR Level"].default_value = .12
    tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sp.inputs[0]); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .12; n.inputs["Detail"].default_value = 4; L.new(tc.outputs["Object"], n.inputs["Vector"])
    a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; L.new(n.outputs[0], a.inputs[0]); a.inputs[1].default_value = 5 * wob; L.new(sp.outputs["Z"], a.inputs[2]); d = N.new("ShaderNodeMath"); d.operation = "MULTIPLY_ADD"; L.new(a.outputs[0], d.inputs[0]); d.inputs[1].default_value = 1 / 13.0; d.inputs[2].default_value = off; f = N.new("ShaderNodeMath"); f.operation = "FRACT"; L.new(d.outputs[0], f.inputs[0])
    r = N.new("ShaderNodeValToRGB"); L.new(f.outputs[0], r.inputs[0]); e = r.color_ramp; stops = [(0, "#a5482a"), (.10, "#c4693a"), (.17, "#8a3820"), (.24, "#d98a4e"), (.38, "#b9582f"), (.46, "#e3a463"), (.52, "#94402a"), (.66, "#cc7440"), (.74, "#f0bd7e"), (.80, "#b04f2c"), (.92, "#d27f49"), (1, "#a5482a")]
    e.elements[0].position = 0; e.elements[0].color = (*hexc(stops[0][1]), 1); e.elements[1].position = 1; e.elements[1].color = (*hexc(stops[-1][1]), 1)
    for p, c in stops[1:-1]: q = e.elements.new(p); q.color = (*hexc(c), 1)
    g = N.new("ShaderNodeTexNoise"); g.inputs["Scale"].default_value = 1.6; g.inputs["Detail"].default_value = 8; L.new(tc.outputs["Object"], g.inputs["Vector"]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = .45; L.new(r.outputs[0], x.inputs[6]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .35; mr.inputs[4].default_value = 1.15 * k; L.new(g.outputs[0], mr.inputs[0]); cb = N.new("ShaderNodeCombineColor"); [L.new(mr.outputs[0], cb.inputs[i]) for i in range(3)]; L.new(cb.outputs[0], x.inputs[7]); L.new(x.outputs[2], b.inputs["Base Color"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .7; bp.inputs["Distance"].default_value = .5; L.new(g.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"]); return m
def mesa(rx, ry, h, seed, m, loc=(0, 0, 0), taper=.22, n=220, rows=90, lean=0):
    """A butte: steep fluted sides stepped by its own strata, a skirt of scree and a flat top."""
    off = Vector((seed * 13.7, seed * 5.3, 0)); r = random.Random(seed); led = [r.uniform(-1, 1) for _ in range(40)]; v, f = [], []
    for j in range(rows + 1):
        t = j / rows; z = h * t; q = z * .62; i = int(q); w = led[i % 40] + (led[(i + 1) % 40] - led[i % 40]) * min(1, max(0, (q - i - .75) * 4)); base = 1 - taper * t + .30 * max(0, 1 - t * 5) ** 1.6 + .045 * w
        for k in range(n):
            a = 2 * math.pi * k / n; d = Vector((math.cos(a), math.sin(a), 0)); fl = noise.fractal(d * 2.6 + off, 1.0, 2.0, 5) * .26 + abs(noise.noise(d * 7 + off + Vector((0, 0, z * .03)))) * -.16 + noise.noise(d * 18 + off + Vector((0, 0, z * .25))) * .025; s = base + fl; v.append((d.x * rx * s + lean * z, d.y * ry * s, z + (noise.noise(d * 3 + off) * .7 if j == rows else 0)))
    for j in range(rows):
        for k in range(n): f.append([j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k])
    T = len(v) - n  # a worn, uneven top: rings in towards the middle
    for q in range(1, 9):
        u = 1 - q / 9
        for k in range(n): x, y, z = v[T + k]; x, y = x * u, y * u; v.append((x, y, h + .9 * noise.fractal(Vector((x, y, seed)) * .35, 1.0, 2.0, 4) + .5))
        for k in range(n): f.append([T + (q - 1) * n + k, T + (q - 1) * n + (k + 1) % n, T + q * n + (k + 1) % n, T + q * n + k])
    f.append([T + 8 * n + k for k in range(n)]); o = recalc(obj("mesa", v, f, m, smooth=False)); o.location = loc; return o
def boulders(seed, m, spots):
    for i, (x, y, r) in enumerate(spots): rock(r, m, seed + i, (x, y, r * .4), 4, .34)
def cactus(x, y, s, m):
    cyl((x, y, 0), (x, y, 4.2 * s), .42 * s, m, n=14); ball(.42 * s, m, (x, y, 4.2 * s), None, 3)
    for q, z, u in ((-1, 1.7, 1.5), (1, 2.3, 1.3)): cyl((x, y, z * s), (x + q * 1.1 * s, y, z * s), .28 * s, m, n=12); ball(.28 * s, m, (x + q * 1.1 * s, y, z * s), None, 3); cyl((x + q * 1.1 * s, y, z * s), (x + q * 1.1 * s, y, (z + u) * s), .28 * s, m, n=12); ball(.28 * s, m, (x + q * 1.1 * s, y, (z + u) * s), None, 3)
ROCKS = {"rock0": (11, 9, 27, 3, .20), "rock1": (13, 9, 19, 8, .16), "rock2": (7.5, 7, 33, 14, .34), "rock3": (12, 9, 23, 21, .24)}
def cliff(k):
    """One stretch of the canyon's side: a butte, its fallen rock and, for some, a cactus in front."""
    rx, ry, h, seed, tp = ROCKS[k]; start(48, 1, True, 520, 620); lights(); look((0, 0, 14.2), 38, 520, 620); m = strata("s" + k, off=seed * .13); mesa(rx * .78, ry * .8, h, seed, m, taper=tp); mesa(rx * .42, ry * .5, h * .46, seed + 1, m, (rx * .62, -4.5, 0), .2, 120, 50); boulders(seed, m, [(-rx * .75, -6.5, 1.8), (-rx * .3, -8, 1.1), (rx * .2, -8.4, .9)])
    if k in ("rock1", "rock3"): cactus(-rx * .55 if k == "rock1" else rx * .1, -9.2, 1.15, mat("cac", "#4f7a33", 0, .8, bump=.5, scale=6))
def man(pose, **k): shot(112, 144, (0, 0, 1.12), 2.9); up(whole(pose, **k), (0, 0, 1.0), 1.0)
GREEN = dict(armour="#0c5a3a", trim="#ffffff", cape="#1fae6a", glow="#3dff8f")
def bot():
    """The red walkers, in black iron here: nothing else on the sand is dark."""
    import inspect; exec(inspect.getsource(bots).replace('"#c0283c", .5, .3', '"#3a0f16", .5, .34'), globals()); shot(112, 112, (0, 0, .8), 2.5); o = bpy.data.objects.new("e", bots()); bpy.context.collection.objects.link(o)
def saw():
    start(40, 1, True, 384, 384); lights(.9); R = 1.0; bl = mat("saw", "#c9c4b8", 1, .26, wear=.1); hot = mat("sawe", "#ff3a1a", .3, .4, "#ff3010", 1.4); n_ = 26; look((0, 0, 0), 2.16, 384, 384, (0, 1, 0))
    p = plate([(math.cos(i * math.pi / n_) * R * (1 if i % 2 else .82), math.sin(i * math.pi / n_) * R * (1 if i % 2 else .82)) for i in range(2 * n_)], -.06, .06, bl, .012); p.rotation_euler = (math.pi / 2, .3, 0); lathe([(R * .38, 0), (R * .38, .04)], hot, 40, None, (0, -.07, 0), (math.pi / 2, 0, 0)); torus(R * .6, .03, hot, (0, -.07, 0), (math.pi / 2, 0, 0))
def road():
    """The road and the sand beside it, with nothing on them that moves: its ruts run dead straight up it, so it can stand
    still while the slabs' seams, the dashes, the flags and the rocks go by."""
    start(24, 1, True, 900, 1350); lights(); cam((0, -36.34, 30.24), (0, 13.5, 0), 27.28); sand = mat("sand", "#d9a05e", 0, .95); a = mat("rd", "#6a3521", 0, .92, bump=.35, scale=2.6); ed = mat("re", "#d99a5c", 0, .85, bump=.35, scale=1.1); lp = mat("rl", "#f7d7a0", 0, .8)
    box((0, 65, -1.4), (320, 210, 1.6), sand, 0); box((0, 65, -.4), (31.4, 210, .8), a, 0)
    for x, w in ((-9.4, 1.0), (-6.2, .7), (6.3, .8), (9.6, 1.0)): box((x, 65, .004), (w, 210, .02), mat("rut", "#532719", 0, .95), 0)
    for q in (-1, 1): box((q * 16.4, 65, .4), (1.3, 210, 1.8), ed, .25); box((q * 15.72, 65, 1.25), (.16, 210, .12), lp, .02); [box((q * x, 65, -.6 + h / 2), (w, 210, h), mat("bank%d" % i, c, 0, .95), .3) for i, (x, w, h, c) in enumerate(((21, 4, .5, "#c98a4c"), (27, 5, .9, "#b8683a"), (36, 9, 1.5, "#a5542e")))]
def post():
    """A timber pole with a long flag down it."""
    shot(64, 192, (0, 0, 1.6), 7.0); w = mat("pole", "#6b3f22", 0, .8, bump=.3, scale=9); cyl((0, 0, -1.4), (0, 0, 4.7), .20, w, n=12); ball(.30, mat("cap", "#f2b52e", .8, .3), (0, 0, 4.75), None, 3); cyl((-.62, -.02, 4.25), (.62, -.02, 4.25), .09, w, n=10)
    n = 14; v = [(x * (.56 + .03 * math.sin(j)), -.42 + .10 * math.sin(j * .9 + x), 4.2 - j * .24 - (.35 * abs(x) if j == n else 0)) for j in range(n + 1) for x in (-1, 0, 1)]; f = [[j * 3 + i, j * 3 + i + 1, (j + 1) * 3 + i + 1, (j + 1) * 3 + i] for j in range(n) for i in range(2)]; c = mat("flag", "#e8541e", 0, .7); c.use_backface_culling = False; obj("flag", v, f, c, smooth=True); s = mat("flag2", "#ffe2a6", 0, .7); obj("stripe", [(x, y - .02, z) for x, y, z in v[12:21]], [[j * 3 + i, j * 3 + i + 1, (j + 1) * 3 + i + 1, (j + 1) * 3 + i] for j in range(2) for i in range(2)], s, smooth=True)
def wall():
    """The fort's front, square on, 34 units wide; then its top, as the run's camera sees it from the start."""
    start(48, 1, True, 1020, 480); lights(.92); c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = 34; d = Vector((0, 60, -16)).normalized(); o.location = Vector((0, 0, 7)) - d * 60; o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.camera = o; y = 0
    dk = mat("mdk", "#4a2010", 0, .9); top = mat("wt", "#edc284", 0, .85, bump=.4, scale=1.4); H = 12; box((0, y + 2, H / 2), (33, 4, H), dk, .3); r = random.Random(5); tones = ["#a34d2a", "#b25a32", "#964426", "#ab5530"]
    for i in range(6):
        for j in range(3): box(((i - 2.5) * 5.3, y - .1 - r.uniform(0, .12), 2.1 + j * 3.7), (5.1, .7, 3.5), mat("wl%d" % r.randrange(4), tones[r.randrange(4)], 0, .9, bump=.7, scale=1.2), .22)
    box((0, y + 1.6, H + .5), (34, 5, 1), top, .2); [box(((i - 4) * 3.8, y + .2, H + 1.7), (2.1, 1.4, 1.6), top, .2) for i in range(9)]; box((0, y - .5, H - .42), (31, .16, .42), mat("inlay", "#1fa9b8", .2, .35), .02)
def box_():
    """The winning gate that holds the score, cut in the canyon's stone."""
    import boxes, inspect; start(24, 2, True, 390, 620); world((.45, .42, .42), .9); cam_ortho(620); bpy.context.scene.camera.location.y = 1.2 + P(195, 385).y; boxes.studio((1, .84, .6), (1, .7, .45), 1.05)
    src = inspect.getsource(boxes.stampede); src = src.replace('"#8d99c4", 1, .28, wear=.12, bump=.04, scale=.6', '"#b8643a", 0, .85, bump=.5, scale=.7').replace('"#262d48", .9, .4, wear=.1', '"#5a2814", 0, .85').replace('"#25d8ff", 7', '"#ffb63a", 4').replace('"#d9a441", 1, .24', '"#f0c584", 0, .8, bump=.3, scale=.9').replace('"#041426", .3, .15, "#0a5fa0", .25, coat=1', '"#2a1008", .1, .35, "#5a1e0a", .18, coat=1'); exec(src, boxes.__dict__); boxes.stampede()
def sky(loss=0):
    """What stands at the canyon's end: buttes going off into the haze under a low sun (or the dust of a lost run)."""
    start(40, 1, False, 780, 720); sc = bpy.context.scene; sc.view_settings.look = "AgX - Base Contrast"; nt = sc.world.node_tree; tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Generated"], sp.inputs[0]); r = nt.nodes.new("ShaderNodeValToRGB"); mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -.02; mr.inputs[2].default_value = .5; nt.links.new(sp.outputs["Z"], mr.inputs[0]); nt.links.new(mr.outputs[0], r.inputs[0]); e = r.color_ramp
    st = [(0, "#ffb070"), (.3, "#e8653a"), (1, "#7a1e1a")] if loss else [(0, "#fff0c8"), (.14, "#ffdc92"), (.40, "#8fd0ec"), (1, "#2f8fd0")]; e.elements[0].color = (*hexc(st[0][1]), 1); e.elements[1].color = (*hexc(st[-1][1]), 1); [setattr(e.elements.new(p), "color", (*hexc(c), 1)) for p, c in st[1:-1]]; nt.links.new(r.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = 1.15
    sun((.62, .55, -.75), 4.6, (1, .6, .4) if loss else (1, .84, .58), .02); cam((0, -40, 11), (0, 60, 19), 30); rr = random.Random(4)
    for ring, (y, sc_, haze) in enumerate(((420, 3.6, .66), (290, 2.6, .42), (190, 1.75, .20), (125, 1.25, .05))):
        m = strata("far%d" % ring, off=ring * .3); b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Emission Color"].default_value = (*hexc("#e0784a" if loss else "#ffdcb0"), 1); src = b.inputs["Base Color"].links[0].from_socket; mx = m.node_tree.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[0].default_value = haze; mx.inputs[7].default_value = (*hexc("#c25a36" if loss else "#f3c79c"), 1); m.node_tree.links.new(src, mx.inputs[6]); m.node_tree.links.new(mx.outputs[2], b.inputs["Base Color"]); b.inputs["Emission Strength"].default_value = haze * .55
        for i in range(-5, 6):
            if abs(i) < 1 and ring > 0: continue
            x = (i + (.35 if i > 0 else -.35)) * 34 * sc_ * (y / 240) ** .15 + rr.uniform(-8, 8); h = rr.uniform(26, 58) * sc_ * (1.0 if abs(i) > 1 else .62); mesa(rr.uniform(11, 21) * sc_, 14 * sc_, h, 40 + ring * 20 + i, m, (x, y, -2), rr.uniform(.12, .3), 130, 60)
    box((0, 300, -3), (2400, 900, 2), mat("floor", "#d98f55" if not loss else "#8a3a22", 0, 1), 0)
SHOTS = {"box": box_, **{f"run{k}": (lambda k=k: man(f"run{k}")) for k in range(4)}, "win": lambda: man("win"), "wait": lambda: man("stand", behind=False, **GREEN), "bot": bot, "saw": saw, "road": road, "post": post, "wall": wall, **{k: (lambda k=k: cliff(k)) for k in ROCKS}, "sky0": sky, "sky1": lambda: sky(1)}
if __name__ == "__main__":
    for n in sys.argv[1:] or SHOTS: lib._m.clear() if "lib" in globals() else None; SHOTS[n](); render(f"{OUT}/st-{n}.png"); print("BAKED", n, flush=True)
