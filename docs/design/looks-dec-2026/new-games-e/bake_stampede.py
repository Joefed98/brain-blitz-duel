"""Stampede's pictures (Dec 2026): the mockup's own models (stage-2c/source/scenes on claude/new-game-mockups-c-dec26), each
rendered alone from the run's camera so the game can place them itself. 10 px of the sim is one unit.

MOCK=<that source folder, its people.py run first> OUT=<folder> python bake_stampede.py [name...]   then pack.py"""
import os, sys
sys.path[:0] = [os.environ["MOCK"], os.path.join(os.environ["MOCK"], "scenes")]
from stampede import *
OUT = os.environ["OUT"]
def lights():
    world((.12, .09, .26), 1.0, (.75, .42, .6, "Z")); sun((.45, .55, -.7), 3.4, (1, .72, .5), .06); sun((-.3, .8, -.5), 1.4, (.5, .6, 1), .3); area((0, -34, 26), (0, 0, 2), 26, 5200, (.8, .88, 1))
def shot(w, h, at, tall):
    """The run's camera's own angle on one thing standing at `at`, close up: `tall` units fill the height."""
    reset(40, 1, True, w, h); lights(); c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = tall * max(1, w / h); d = Vector((0, 44.5, -27)).normalized(); o.location = Vector(at) - d * 40; o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.camera = o
def man(pose, **k): shot(112, 144, (0, 0, 1.12), 2.9); up(whole(pose, **k), (0, 0, 1.0), 1.0)
GREEN = dict(armour="#0c5a3a", trim="#ffffff", cape="#1fae6a", glow="#3dff8f")
def bot(): shot(112, 112, (0, 0, .8), 2.5); o = bpy.data.objects.new("e", bots()); bpy.context.collection.objects.link(o)
def saw():
    shot(384, 384, (0, 0, 0), 2.16); R = 1.0; bl = mat("saw", "#d3daee", 1, .2, wear=.06); hot = mat("sawe", "#ff3a2a", .4, .4, "#ff3a1a", 1.0); n_ = 26; bpy.context.scene.camera.location = (0, -40, 0); bpy.context.scene.camera.rotation_euler = (math.pi / 2, 0, 0)
    p = plate([(math.cos(i * math.pi / n_) * R * (1 if i % 2 else .82), math.sin(i * math.pi / n_) * R * (1 if i % 2 else .82)) for i in range(2 * n_)], -.06, .06, bl, .012); p.rotation_euler = (math.pi / 2, .3, 0); lathe([(R * .38, 0), (R * .38, .04)], hot, 40, None, (0, -.07, 0), (math.pi / 2, 0, 0)); torus(R * .6, .03, hot, (0, -.07, 0), (math.pi / 2, 0, 0))
def road():
    """The whole road with nothing that moves: the slabs' seams, the dashes and the posts are the game's."""
    reset(20, 1, True, 900, 1350); lights(); cam((0, -36.34, 30.24), (0, 13.5, 0), 27.28); a = mat("rd", "#25305a", .6, .40, bump=.05, scale=.6, wear=.14); ed = mat("re", "#6b78a8", 1, .3, wear=.1); lt = mat("rl", "#000000", 0, .4, "#35c8ff", 4)
    box((0, 65, -.4), (31.4, 210, .8), a, 0)
    for q in (-1, 1): box((q * 16.4, 65, .5), (1.3, 210, 2.2), ed, .2); box((q * 15.7, 65, 1.2), (.14, 210, .3), lt, .02)
def post():
    shot(64, 192, (0, 0, 1.6), 7.0); ed = mat("re", "#6b78a8", 1, .3, wear=.1); lt = mat("rl", "#000000", 0, .4, "#35c8ff", 4); box((0, 0, 1.4), (.8, .8, 5.6), ed, .1); ball(.4, lt, (0, 0, 4.5), None, 3)
def wall():
    """Its front, square on, 34 units wide; then its top, as the run's camera sees it from the start."""
    reset(48, 1, True, 1020, 480); lights(); c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = 34; d = Vector((0, 60, -16)).normalized(); o.location = Vector((0, 0, 7)) - d * 60; o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.camera = o; y = 0; lt = mat("rl", "#000000", 0, .4, "#35c8ff", 4)
    st = mat("wl", "#8794bd", .95, .3, wear=.14, bump=.05, scale=.5); dk = mat("mdk", "#2a3050", .9, .4, wear=.12); gd = mat("gd", "#d9a441", 1, .26); H = 12; box((0, y + 2, H / 2), (33, 4, H), dk, .3)
    for i in range(6):
        for j in range(3): box(((i - 2.5) * 5.3, y - .1, 2.1 + j * 3.7), (5.1, .7, 3.5), st, .18)
    box((0, y + 1.6, H + .5), (34, 5, 1), gd, .2); [box(((i - 4) * 3.8, y + .2, H + 1.7), (2.1, 1.4, 1.6), st, .16) for i in range(9)]; box((0, y - .5, H - .35), (31, .12, .3), lt, 0)
def box_():
    """The winning gate that holds the score."""
    import boxes; reset(24, 2, True, 390, 620); world((.12, .13, .22), 1.0); cam_ortho(620); bpy.context.scene.camera.location.y = 1.2 + P(195, 385).y; boxes.studio((1, .88, .74), (.5, .66, 1), 1.0); boxes.stampede()
SHOTS = {"box": box_, **{f"run{k}": (lambda k=k: man(f"run{k}")) for k in range(4)}, "win": lambda: man("win"), "wait": lambda: man("stand", behind=False, **GREEN), "bot": bot, "saw": saw, "road": road, "post": post, "wall": wall}
if __name__ == "__main__":
    for n in sys.argv[1:] or SHOTS: lib._m.clear() if "lib" in globals() else None; SHOTS[n](); render(f"{OUT}/st-{n}.png"); print("BAKED", n, flush=True)
