"""Flail's sprites, rendered in Blender (Cycles) from the models in the mockup Joe chose (PR 986, source/scenes/flail.py),
re-dressed for its own setting (27 Dec 2026): a scorched red arena, black iron, and one white and ice blue ship.

    python docs/design/new-games-dec27/blender/flail_art.py OUT_DIR [name...]     (needs `pip install bpy pillow`)

One PNG a frame; flail_pack.py packs them into public/retro/flail/ and writes src/lib/arcade/flailArt.data.ts.
Every body is scaled so its drawn edge is the sim's collision radius (flail.ts FLAIL_R, + 2 px at most). Frames turn
clockwise on the screen from nose up, 24 a turn, under one fixed light, so a turning ship is lit as a solid thing."""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import lib
from lib import *
from parts import dress, chain, studio
FP = 3  # sprite pixels to a world pixel
def hero(g):
    m = dress("#22d6ff"); w = mat("hw", "#eef2ff", .5, .2, coat=.7); y = mat("hy", "#19c4ff", .6, .25, coat=.6)
    plate(mir([(0, 2.0), (.55, .9), (.95, -.4), (.7, -1.3), (0, -1.0)]), -.3, .45, w, .12, g)
    for q in (-1, 1):
        plate([(q * .75, .5), (q * 2.0, -.9), (q * 1.95, -1.5), (q * .75, -1.0)][::q], -.2, .12, y, .06, g); cyl((q * .55, -.9, 0), (q * .55, -1.7, 0), .3, m["dk"], g); cyl((q * .55, -1.62, 0), (q * .55, -1.75, 0), .22, m["em"], g); cyl((q * 1.7, -.6, .05), (q * 1.7, .5, .05), .1, m["st"], g)
    ball(.4, m["em"], (0, .35, .42), g, 3, (.8, 1.6, .6))
def mace(g, hot):
    g.rotation_euler.x = .5; inner = grp((0, 0, 0), (2, 1.4, 0)); inner.parent = g; g = inner
    ir = mat("iron", "#57504f", 1, .38, bump=.35, scale=2.2, wear=.12); sp = mat("spk", "#e6dcd4", 1, .24); hm = mat("hotm", "#ffb030", .3, .5, "#ff9a18", 4.2)
    ball(1.42, ir, par=g, sub=5); ph = (1 + 5 ** .5) / 2
    for v in [(a, b * ph, 0) for a in (-1, 1) for b in (-1, 1)] + [(0, a, b * ph) for a in (-1, 1) for b in (-1, 1)] + [(b * ph, 0, a) for a in (-1, 1) for b in (-1, 1)]:
        d = Vector(v).normalized(); cyl(d * 1.3, d * 2.0, .40, hm if hot else sp, g, 18, .03); cyl(d * 1.3, d * 1.5, .48, ir, g, 18)
    torus(1.44, .11, hm if hot else sp, par=g)
def drone(g, col="#ff4a2e"):
    m = dress(col, "#ffd9a0"); plate(mir([(0, 1.7), (.5, .5), (1.55, -1.1), (1.0, -1.3), (.35, -.6), (0, -.7)]), -.2, .35, m["pt"], .08, g); ball(.32, m["wh"], (0, .35, .35), g, 3, (.8, 1.3, .6))
    for q in (-1, 1): box((q * .86, -.1, .36), (.15, 1.75, .1), m["em"], .03, g, (0, 0, q * .6)); cyl((q * .3, -.5, 0), (q * .3, -1.2, 0), .2, m["dk"], g); cyl((q * .3, -1.15, 0), (q * .3, -1.24, 0), .15, m["em"], g)
def twin(g):
    m = dress("#ff9fc4")
    for q in (-1, 1): plate([(q * .25, 1.6), (q * 1.05, .9), (q * 1.55, -.6), (q * .95, -1.5), (q * .35, -.5)][::q], -.25, .4, m["pt"], .1, g); box((q * .95, -.1, .42), (.16, 1.3, .12), m["em"], .03, g, (0, 0, q * .22))
    cyl((0, -.9, 0), (0, .9, 0), .34, m["dk"], g); torus(.62, .13, m["wh"], (0, 0, .35), par=g); ball(.34, m["em"], (0, 0, .4), g, 3)
def charger(g):
    m = dress("#ffa21f"); plate(mir([(0, 2.1), (.8, .3), (1.2, -1.2), (.5, -.9), (0, -1.1)]), -.25, .45, m["pt"], .1, g); cyl((0, .9, .2), (0, 2.4, .2), .3, m["st"], g, r2=.04)
    for q in (-1, 1): box((q * .9, -.6, .3), (.25, 1.0, .3), m["em"], .05, g)
def arcplate(g, r0, r1, half, z0, z1, m, bevel):
    n = 40; a = [math.pi / 2 + half - 2 * half * i / n for i in range(n + 1)]
    v = [(math.cos(t) * r, math.sin(t) * r, z) for z in (z0, z1) for r in (r0, r1) for t in a]; k = n + 1
    f = []
    for i in range(n):
        f += [[i, i + 1, k + i + 1, k + i], [2 * k + i, 3 * k + i, 3 * k + i + 1, 2 * k + i + 1], [k + i, k + i + 1, 3 * k + i + 1, 3 * k + i], [i, 2 * k + i, 2 * k + i + 1, i + 1]]
    f += [[0, k, 3 * k, 2 * k], [n, 2 * k + n, 3 * k + n, k + n]]
    return recalc(obj("arc", v, f, m, bevel, par=g))
HALF = math.radians(98)
def guard(g):
    m = dress("#d8dde6", "#ffd27a"); arcplate(g, 1.45, 1.9, HALF, -.4, .75, m["st"], .1); arcplate(g, 1.60, 1.74, HALF - .08, .7, .84, m["em"], .02)
    plate(mir([(0, 1.0), (.75, .55), (1.05, -.7), (.6, -1.35), (0, -1.1)]), -.3, .4, m["pt"], .12, g); ball(.36, m["wh"], (0, .1, .42), g, 3, (1, 1, .6))
    for q in (-1, 1): cyl((q * .45, -1.0, 0), (q * .45, -1.5, 0), .24, m["dk"], g); cyl((q * .45, -1.45, 0), (q * .45, -1.55, 0), .18, m["em"], g); box((q * 1.05, .45, .1), (.8, .22, .25), m["dk"], .05, g, (0, 0, q * .5))
def armour(g):
    m = dress("#8a5a48", "#ff7a24"); R = 2.15; pts = [(math.cos(q * math.pi / 3) * R, math.sin(q * math.pi / 3) * R) for q in range(6)]
    plate(pts, -.4, .3, m["st"], .16, g, .92); plate([(x * .68, y * .68) for x, y in pts], .28, .8, m["dk"], .14, g, .75); ball(.5, m["em"], (0, 0, .8), g, 3, (1, 1, .5))
    for q in range(6): t = q * math.pi / 3 + .52; box((math.cos(t) * 1.62, math.sin(t) * 1.62, .42), (.18, 1.1, .16), m["em"], .03, g, (0, 0, t))
def boss(g):
    m = dress("#c8102a", "#ffb48a"); R = 4.6; pts = [(math.cos(q * math.pi / 4 + .39) * R, math.sin(q * math.pi / 4 + .39) * R) for q in range(8)]
    plate(pts, -.6, .4, m["dk"], .25, g, .94); plate([(x * .74, y * .74) for x, y in pts], .35, 1.1, m["pt"], .22, g, .82); torus(1.75, .3, m["gd"], (0, 0, 1.15), par=g); ball(1.2, m["em"], (0, 0, 1.0), g, 4, (1, 1, .5))
    for q in range(8): t = q * math.pi / 4; box((math.cos(t) * 3.9, math.sin(t) * 3.9, .55), (1.0, 1.2, .5), m["st"], .12, g, (0, 0, t)); cyl((math.cos(t) * 4.2, math.sin(t) * 4.2, .3), (math.cos(t) * 4.8, math.sin(t) * 4.8, .3), .25, m["dk"], g)
def bossplate(g):
    m = dress("#c98aff"); arcplate(g, 4.05, 4.75, HALF, .2, 1.5, m["st"], .16); arcplate(g, 4.28, 4.52, HALF - .05, 1.45, 1.62, m["em"], .03)
def mine(g):
    g.rotation_euler.x = .5; inner = grp((0, 0, 0), (0, .4, 0)); inner.parent = g; g = inner
    m = dress("#ff2f5a"); ball(1.0, m["dk"], par=g); torus(1.02, .12, m["em"], par=g)
    for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (.7, .7, .1), (-.7, .7, .1), (.7, -.7, .1), (-.7, -.7, .1)): cyl(Vector(d) * .9, Vector(d) * 1.5, .13, m["em"], g, 10)
def boxring(g):
    ir = mat("iron", "#57504f", 1, .38, bump=.35, scale=.6, wear=.12); sp = mat("spk", "#c9d0e6", 1, .2); hm = mat("hotm", "#ff3a08", .3, .5, "#ff2602", 1.0); fc = mat("face", "#10131f", .8, .3, coat=.7, bump=.06, scale=1)
    ball(17.0, ir, (0, 0, -16), g, 6)
    for q in range(12): t = 2 * math.pi * q / 12 + math.pi / 12; d = Vector((math.cos(t), math.sin(t), 0)); p = Vector((0, 0, -6)); cyl(p + d * 15.6, p + d * 21.2, 2.5, hm if q % 2 else sp, g, 28, .12); cyl(p + d * 15.4, p + d * 17.3, 3.1, ir, g, 28)
    torus(16.2, .9, sp, (0, 0, -3), par=g); lathe([(15.7, 0), (15.7, .3)], fc, 96, g, (0, 0, -2.6))
    for q in range(24): t = 2 * math.pi * q / 24; ball(.42, sp, (math.cos(t) * 16.2, math.sin(t) * 16.2, -1.9), g, 2)
    chain((0, 16.4, -4), (1.0, 27, -4), mat("ch", "#aab3cc", 1, .26), 4, 2.4)
# name: model, frames, the turn they cover (degrees), collision radius, the drawn edge past it (px)
KIT = dict(ship=(hero, 24, 360, 13, 2), ball=(lambda g: mace(g, False), 24, 360, 17, 1.5), hot=(lambda g: mace(g, True), 24, 360, 17, 1.5), drone=(drone, 24, 360, 13, 2), charger=(charger, 24, 360, 13, 2), guard=(guard, 24, 360, 19, 1), twin=(twin, 24, 360, 14, 2), armour=(armour, 6, 60, 21, 1), mine=(mine, 1, 360, 14, 1.5), boss=(boss, 1, 360, 46, 1.5), bossplate=(bossplate, 1, 360, 46, 2), boxring=(boxring, 1, 360, 0, 0))
def extent(g):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); far = 0
    def walk(o):
        yield o
        for c in o.children: yield from walk(c)
    for o in walk(g):
        if o.type == "MESH":
            e = o.evaluated_get(dg); far = max(far, max(((e.matrix_world @ v.co).xy.length for v in e.data.vertices), default=0))
    return far
def main():
    out = sys.argv[1]; names = sys.argv[2:] or list(KIT); os.makedirs(out, exist_ok=True)
    for name in names:
        model, frames, turn, r, over = KIT[name]
        half = 216 if name == "boxring" else math.ceil(r + over + 2); size = half * 2; fp = 2 if name == "boxring" else FP
        h = 540 if name == "boxring" else size
        for f in range(frames):
            lib._m.clear(); reset(40 if name != "boxring" else 64, fp, True, size, h); world((.20, .07, .05), .9, (.8, .42, .34)); cam_ortho(h); studio()
            g = grp(); model(g)
            if name == "boxring": g.location.y = -5.2
            else:
                k = (r + over) / 10 / extent(g); g.scale = (k, k, k); a = g.rotation_euler.copy()
                spin = grp(); g.parent = spin; spin.rotation_euler = (.1 if frames > 1 and name not in ("ball", "hot") else 0, 0, -math.radians(turn * f / frames)) if False else (0, 0, -math.radians(turn * f / frames))
            render(f"{out}/{name}-{f:02d}.png")
        print("SPRITE", name, frames, size, flush=True)
if __name__ == "__main__": main()
