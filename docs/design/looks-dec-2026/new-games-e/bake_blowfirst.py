"""Who Blows First's pictures (Dec 2026): an olive ammunition crate with hazard yellow on it (Joe, 27 Dec 2026: nothing like
Bomb Defusal's navy case and wires). The glass and what is alive in it are the mockup's own models
(new-games-dec26-b/source/bombs.py on claude/new-game-mockups-b-dec26); the crate, its tape, lamps and plates are built here.
Each part is rendered alone and front on, so the game can put a live number on it.

MOCK=<that source folder> RIG=<docs/design/mockups-dec-2026/party-games from claude/party-games-mockups-dec24>
STATES=<any json file> OUT=<folder> python bake_blowfirst.py [name...]   then pack.py"""
import os, sys
sys.path.insert(0, os.environ["MOCK"])
import bombs
from bombs import *
R = 1.0
HAZ, COAL, LIME, EMBER, ALARM = "#FFC400", "#15160d", "#A8FF4E", "#FF7A0E", "#FF2A1A"
bombs.KIND.update(drop=HAZ, climb=EMBER, half=LIME); bombs.ORANGE_HOT = ALARM
OLIVE = lambda: mat("#66712f", .62, .15, coat=.12, bump=.35, bs=70, rv=.14, var=.55, vs=2.2, var2="#434c1e")
DARK = lambda: mat("#2c331a", .5, .55, coat=.2, bump=.12, bs=90)
YEL = lambda: mat("#ffc400", .42, .05, coat=.5, var=.35, vs=9, var2="#d79a00"); TAR = lambda: mat(COAL, .55, .1, coat=.2)
bombs.GUN = lambda: mat("#4b5426", .46, .5, coat=.35, bump=.12, bs=80, var=.4, vs=5, var2="#333a1a")
import inspect
exec(inspect.getsource(bombs.bomb).replace("#2c3a6a", "#8a7014").replace("#05070e", "#0d0e07"), bombs.__dict__); bomb = bombs.bomb
face = (math.pi / 2, 0, 0)
def studio(w, h, span):
    """Straight on, flat: `span` units across the picture."""
    reset(); world([(-1, "#0d0d06"), (0, "#26280f"), (1, "#5a5430")], .8)
    c = D.cameras.new("c"); o = D.objects.new("c", c); C.scene.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = span * max(1, h / w); o.location = (0, -12, 0); o.rotation_euler = (math.pi / 2, 0, 0); C.scene.camera = o
    C.scene.render.resolution_x, C.scene.render.resolution_y = w, h
def lit(k=1.0):
    light("AREA", (-3.5, -7, 5), (0, 0, 0), 900 * k, "#fff1cf", 3.0); light("AREA", (4, -5, -3), (0, 0, -1), 380 * k, "#ffb45a", 2.5); light("AREA", (0, -3, 5.4), (0, 0, 2.4), 300 * k, "#fff6dc", 2)
def tape(x0, x1, z, h, y=-.03, n=None):
    """Hazard tape: black, with yellow bars leaning across it."""
    w = x1 - x0; obj(box(w, .03, h, .01), TAR(), ((x0 + x1) / 2, y, z)); p = h * 1.05; k = int(w / p) + 2
    for i in range(k):
        a = x0 + (i - .6) * p; q = [(a, -h / 2), (a + p * .5, -h / 2), (a + p * .5 + h * .8, h / 2), (a + h * .8, h / 2)]; q = [(min(max(px, x0), x1), pz) for px, pz in q]
        if max(px for px, _ in q) - min(px for px, _ in q) > .02: obj(bk.plate(q, 0, .012, 0), YEL(), (0, y - .015, z), face)
def orb(kind=None, hot=False, seed=3, **q):
    studio(384, 384, 2.72); q = {"kind": kind, "left": 1 if hot else 5, "k": 1, **q} if kind else q
    if hot: bombs.KIND["climb"] = ALARM; hot_o, bombs.ORANGE = bombs.ORANGE, ALARM
    bomb(0, 0, q, R, seed, True, hot)
    if hot: bombs.KIND["climb"] = EMBER; bombs.ORANGE = hot_o
    # eight short bars of tape let into the flange, between its bolts
    for i in range(8):
        a = tau * i / 8; o = obj(box(.16, .02, .052, .008), YEL() if i % 2 == 0 else TAR(), (math.cos(a) * 1.115, -.148, math.sin(a) * 1.115), (0, -a + math.pi / 2, 0))
    lit()
def plate():
    studio(240, 116, 1.16); obj(box(.98, .05, .44, .06), mat("#12130a", .4, .4, coat=.4), (0, -.05, 0)); obj(box(1.04, .03, .50, .06), YEL(), (0, 0, 0)); lit()
def lamp(on):
    """A caged bulb: hazard yellow while it burns."""
    studio(168, 84, .62); i = 2
    obj(box(.50, .12, .22, .05), DARK(), (0, -.05, 0)); obj(blob(1, 1, 40, 24), glow("#ffd84a", 6) if on else mat("#241d0c", .3, coat=.6), (0, -.12, 0), s=(.18, .06, .07))
    for s in (-1, 0, 1): obj(bk.tube([(s * .10, -.11, .085), (s * .10, -.21, 0), (s * .10, -.11, -.085)], .009, 8, 8), STEEL())
    if on: disc((0, -.24, 0), .30, HAZ, 1.6, .5)
    else: bolt_line((-.1, -.19, .05), (.1, -.19, -.05), "#7a6a3a", .9, .008, 4, .1, i)
    lit(.6)
def body():
    """The crate, lid off: olive boards, steel straps, tape along its lips and a stencil down the middle."""
    studio(520, 934, 3.98); w, z0, z1 = 3.62, -3.5, 3.5; n = 9; h = (z1 - z0 + .3) / n
    obj(box(w + .5, .1, z1 - z0 + .5, .01), mat("#14170a", .8), (0, .42, 0))
    for i in range(n):
        z = z0 - .15 + h * (i + .5); t = ["#4b5a26", "#435120", "#54632c"][i % 3]
        obj(box(w + .34, .3, h - .035, .03, 3), mat(t, .7, 0, bump=.9, bs=26, var=.5, vs=3 + i * .1, var2="#2b3614", stretch=(.18, 1, 2.2)), (0, .25, z))
        for x in (-1.62, 1.62): obj(cyl(.035, .03, .008, 6), mat("#2a2c16", .4, .8), (x, .10, z + .12), face); obj(cyl(.035, .03, .008, 6), mat("#2a2c16", .4, .8), (x, .10, z - .12), face)
    for s in (-1, 1):  # steel straps down each side, and a lit edge
        obj(box(.17, .12, z1 - z0 + .2, .03), DARK(), (s * (w / 2 + .02), .06, 0)); obj(box(.026, .02, z1 - z0 - .5, .004), glow(HAZ, 3), (s * (w / 2 + .03), -.015, 0))
        for i in range(8): obj(cyl(.032, .03, .006, 6), BRASS(), (s * (w / 2 - .035), -.0, z0 + .2 + i * (z1 - z0 - .4) / 7), face)
    tape(-w / 2 + .1, w / 2 - .1, z1 - .09, .15, .06); tape(-w / 2 + .1, w / 2 - .1, z0 + .09, .15, .06)
    # stencilled between the sockets: chevrons pointing at the lamps
    ink = mat("#e0b21c", .8, 0, var=.7, vs=14, var2="#4b5a26")
    for i in range(6):
        z = -2.75 + i * 1.02
        for s in (-1, 1): obj(bk.plate([(0, .10), (s * .13, -.03), (s * .13, -.09), (0, .04)], 0, .004, 0), ink, (0, .095, z), face)
    # the crate's own depth: shade gathered at its sides and foot
    for s in (-1, 1): fade([(s * 1.75, -.02, z0 - .3), (s * 1.75, -.02, z1 + .3), (s * .75, -.02, z1 + .3), (s * .75, -.02, z0 - .3)], [(0, 1, 2, 3)], [.62, .62, 0, 0], "#0b0d04", 0)
    fade([(-2, -.03, z0 - .2), (2, -.03, z0 - .2), (2, -.03, z0 + 2.4), (-2, -.03, z0 + 2.4)], [(0, 1, 2, 3)], [.7, .7, 0, 0], "#0b0d04", 0)
    lit(.62); light("SPOT", (0, -9, 1.2), (0, 0, 0), 700, "#fff0c0", .8, spot=1.0, blend=1.0)
def safe():
    studio(384, 384, 2.72); bomb(0, 0, {"empty": 1}, R, 3); obj(torus(R * .72, .05, 64, 10), glow(GOLD, 7), (0, -.10, 0), face); obj(bk.tube([(-R * .34, -.20, -R * .02), (-R * .08, -.20, -R * .28), (R * .38, -.20, R * .30)], .055, 10, 1), glow("#fff0c4", 7)); disc((0, -.35, 0), R * 1.3, GOLD, 1.1, .45); lit()
def boom(): studio(640, 640, 7.6); blast(0, 0, R * .92, 4)
def freed(): studio(512, 512, 5.0); cut(0, 0, R * .92, "#FFD23A")
def box_():
    """The mockup's opened bomb, painted olive, with tape down its sides and no cut wires."""
    import boxes, inspect
    src = "\n".join(l for l in inspect.getsource(boxes.hatch).splitlines() if "cut wires" not in l and "x = s * (1.62" not in l)
    src = src.replace('mat("#2a3350", .30, .8, coat=.5, bump=.2, bs=30, rv=.1)', 'mat("#66712f", .5, .25, coat=.3, bump=.3, bs=40, rv=.1, var=.5, vs=1.6, var2="#434c1e")').replace("CYAN", '"#FFC400"').replace('"#a8f2ff"', '"#ffe28a"').replace('"#060a18"', '"#14140a"').replace('    shot("box-bombs"', '    TAPE()\n    shot("box-bombs"')
    def TAPE():
        for s in (-1, 1):
            obj(box(.13, 2.0, .02, .005), TAR(), (s * 1.655, -1.0, .09)); p = .18
            for i in range(11): y = -1.96 + i * p; q = [(-.065, 0), (-.065, .09), (.065, .17), (.065, .08)]; obj(bk.plate(q, 0, .01, 0), YEL(), (s * 1.655, y, .10))
    well_src = inspect.getsource(boxes.well).replace("CYAN", '"#FFC400"').replace('"#060a18"', '"#14140a"'); real_shot = inspect.getsource(boxes.shot).replace('"#0a1230"', '"#1a190c"').replace('"#8fa6e0"', '"#d8cfa0"').replace('"#e6eeff"', '"#fff1cf"')
    bk.render = lambda *a, **k: None; boxes.__dict__["TAPE"] = TAPE; exec(well_src + "\n" + real_shot + "\n" + src, boxes.__dict__); boxes.hatch()
SHOTS = {"box": box_, "empty": lambda: orb(empty=1), "out": lambda: orb(out=60), "drop0": lambda: orb("drop"), "drop1": lambda: orb("drop", seed=9), "climb0": lambda: orb("climb"), "climb1": lambda: orb("climb", seed=9), "half0": lambda: orb("half"), "half1": lambda: orb("half", seed=9),
         "hot0": lambda: orb("climb", True), "hot1": lambda: orb("climb", True, 9), "jam": lambda: orb("drop", jam=1), "plate": plate, "lamp-on": lambda: lamp(1), "lamp-off": lambda: lamp(0), "rack": body, "safe": safe, "blast": boom, "cut": freed}
if __name__ == "__main__":
    for n in sys.argv[1:] or SHOTS:
        real = bk.render; SHOTS[n](); bk.render = real; bk.render("blow-" + n, int(os.environ.get("SPP", "40")), view="Khronos PBR Neutral", exposure=-.05, bounces=6, clear=True)
