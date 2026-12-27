"""Who Blows First's pictures (Dec 2026): the mockup's own rack and bombs (new-games-dec26-b/source/bombs.py on
claude/new-game-mockups-b-dec26), each part rendered alone and front on so the game can put a live number on it.
The rack here has no cables: Bomb Defusal owns those.

MOCK=<that source folder> RIG=<docs/design/mockups-dec-2026/party-games from claude/party-games-mockups-dec24>
STATES=<any json file> OUT=<folder> python bake_blowfirst.py [name...]   then pack.py"""
import os, sys
sys.path.insert(0, os.environ["MOCK"])
from bombs import *
R = 1.0
def studio(w, h, span):
    """Straight on, flat: `span` units across the picture."""
    reset(); world([(-1, "#04060f"), (0, "#0a1230"), (1, "#0b1536")], .8)
    c = D.cameras.new("c"); o = D.objects.new("c", c); C.scene.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = span * max(1, h / w); o.location = (0, -12, 0); o.rotation_euler = (math.pi / 2, 0, 0); C.scene.camera = o
    C.scene.render.resolution_x, C.scene.render.resolution_y = w, h
def lit(k=1.0):
    light("AREA", (-3.5, -7, 5), (0, 0, 0), 760 * k, "#e6eeff", 3.4); light("AREA", (4, -5, -3), (0, 0, -1), 420 * k, "#ffcf9a", 2.5); light("AREA", (0, -3, 5.4), (0, 0, 2.4), 240 * k, "#9fc4ff", 2)
def orb(kind=None, hot=False, seed=3, **q):
    studio(384, 384, 2.72)
    q = {"kind": kind, "left": 1 if hot else 5, "k": 1, **q} if kind else q
    bomb(0, 0, q, R, seed, True, hot); lit()
def plate():
    studio(240, 116, 1.16); obj(box(.98, .05, .44, .06), BLACK(), (0, -.05, 0)); obj(box(1.04, .03, .50, .06), BRASS(), (0, 0, 0)); lit()
def lamp(on):
    studio(168, 84, .62); i = 2
    obj(box(.48, .12, .20, .04), GUN(), (0, -.06, 0)); obj(box(.40, .04, .11, .03), glow(CYAN, 7) if on else mat("#1a0d14", .3, coat=.6), (0, -.125, 0))
    if not on: bolt_line((-.1, -.15, .05), (.1, -.15, -.05), "#6a3a52", .9, .008, 4, .1, i)
    lit(.6)
def body():
    studio(520, 934, 3.98); body_ = mat("#2c3658", .42, .8, coat=.3, bump=.10, bs=120, rv=.12, vs=3); w, z0, z1 = 3.62, -3.5, 3.5
    obj(box(w + .30, .5, z1 - z0 + .3, .12, 4), body_, (0, .30, 0))
    for s in (-1, 1):
        obj(box(.10, .16, z1 - z0, .03), STEEL(), (s * (w / 2 + .06), 0, 0)); obj(box(.022, .02, z1 - z0 - .4, .004), glow(CYAN, 4), (s * (w / 2 + .06), -.09, 0))
        for i in range(8): obj(cyl(.03, .03, .006, 6), BRASS(), (s * (w / 2 + .06), -.075, z0 + .2 + i * (z1 - z0 - .4) / 7), (math.pi / 2, 0, 0))
    # down the middle, where the mockup had cables: a cooling spine of slots
    obj(box(.30, .10, z1 - z0 - .3, .05, 3), GUN(), (0, .03, 0)); [obj(box(.18, .06, .05, .02), mat("#04060c", .5, .4), (0, -.02, z0 + .4 + i * .2)) for i in range(int((z1 - z0 - .6) / .2))]; [obj(box(.012, .02, z1 - z0 - .5, .003), glow(CYAN, 2.2), (q * .125, -.03, 0)) for q in (-1, 1)]
    lit(1.0)
def safe():
    studio(384, 384, 2.72); bomb(0, 0, {"empty": 1}, R, 3); obj(torus(R * .72, .05, 64, 10), glow(GOLD, 7), (0, -.10, 0), (math.pi / 2, 0, 0)); obj(bk.tube([(-R * .34, -.20, -R * .02), (-R * .08, -.20, -R * .28), (R * .38, -.20, R * .30)], .055, 10, 1), glow("#fff0c4", 7)); disc((0, -.35, 0), R * 1.3, GOLD, 1.1, .45); lit()
def boom(): studio(640, 640, 7.6); blast(0, 0, R * .92, 4)
def freed(): studio(512, 512, 5.0); cut(0, 0, R * .92, CYAN)
def box_():
    """The mockup's opened bomb, without its cut wires."""
    import boxes, inspect; src = [l for l in inspect.getsource(boxes.hatch).splitlines() if "cut wires" not in l and "x = s * (1.62" not in l]; bk.render = lambda *a, **k: None; exec("\n".join(src), boxes.__dict__); boxes.hatch()
SHOTS = {"box": box_, "empty": lambda: orb(empty=1), "out": lambda: orb(out=60), "drop0": lambda: orb("drop"), "drop1": lambda: orb("drop", seed=9), "climb0": lambda: orb("climb"), "climb1": lambda: orb("climb", seed=9), "half0": lambda: orb("half"), "half1": lambda: orb("half", seed=9),
         "hot0": lambda: orb("climb", True), "hot1": lambda: orb("climb", True, 9), "jam": lambda: orb("drop", jam=1), "plate": plate, "lamp-on": lambda: lamp(1), "lamp-off": lambda: lamp(0), "rack": body, "safe": safe, "blast": boom, "cut": freed}
if __name__ == "__main__":
    for n in sys.argv[1:] or SHOTS:
        real = bk.render; SHOTS[n](); bk.render = real; bk.render("blow-" + n, 40, view="Khronos PBR Neutral", exposure=-.05, bounces=6, clear=True)
