"""Echo Squad: the machine at the top, you and your earlier selves below it. Straight on."""
from lib import *; from parts import *
COL = ["#3dff8f", "#22d6ff", "#8a5cff", "#ff3fb0", "#ff8a2a"]
def machine(p, L, R, fl, dead=False):
    st = mat("mst", "#9aa5c8", 1, .28, wear=.14, bump=.05, scale=.7); dk = mat("mdk", "#2a3050", .9, .4, wear=.12); rd = mat("mrd", "#b01c34", .5, .3, coat=.6, wear=.08); em = mat("mem", "#000000", 0, .4, "#ffd060" if fl else "#ff2f4a", 9 if fl else 6); re = mat("mre", "#000000", 0, .4, "#ff2f4a", 7); gd = mat("gd", "#d9a441", 1, .26); g = grp(p, (.14, 0, 0))
    plate(mir([(0, 4.6), (3.0, 5.0), (5.2, 3.6), (9.6, 4.6), (12.4, 2.4), (12.0, .2), (8.0, -.6), (5.6, -2.6), (3.4, -3.8), (0, -4.2)]), -1.2, .4, dk, .3, g)
    for q in (-1, 1):
        plate([(q * 3.6, 3.2), (q * 9.2, 4.0), (q * 11.4, 2.2), (q * 10.9, .8), (q * 6.6, .3), (q * 4.4, -1.4)][::q], .35, 1.3, st, .22, g, .9); plate([(q * 5.0, 2.4), (q * 8.8, 3.1), (q * 9.8, 2.1), (q * 6.2, 1.2)][::q], 1.2, 1.7, rd, .14, g, .92); box((q * 7.6, .9, 1.45), (4.2, .2, .14), re, .03, g, (0, 0, q * .10))
        for k in range(3): cyl((q * (3.0 + k * .9), 4.6 - k * .5, .1), (q * (3.0 + k * .9), 6.2 - k * .5, .1), .38, dk, g, 18); cyl((q * (3.0 + k * .9), 6.1 - k * .5, .1), (q * (3.0 + k * .9), 6.25 - k * .5, .1), .28, re, g, 16)
        cyl((q * 11.6, 1.2, .3), (q * 11.6, -3.0, .3), .55, dk, g, 22); cyl((q * 11.6, -2.7, .3), (q * 11.6, -3.3, .3), .75, st, g, 22); cyl((q * 11.6, -3.25, .3), (q * 11.6, -3.4, .3), .45, re, g, 18); cyl((q * 3.4, -2.2, .7), (q * 3.4, -4.9, .7), .34, dk, g, 18); cyl((q * 3.4, -4.6, .7), (q * 3.4, -5.0, .7), .46, st, g, 18)
    lathe([(3.4, 0), (3.4, .9), (2.9, 1.3)], st, 60, g, (0, -1.2, .4)); torus(2.75, .3, gd, (0, -1.2, 1.75), par=g); [box((math.cos(k * math.pi / 5) * 3.15, -1.2 + math.sin(k * math.pi / 5) * 3.15, 1.7), (.5, .7, .4), dk, .08, g, (0, 0, k * math.pi / 5)) for k in range(10)]
    ball(2.35 if fl else 1.8, em, (0, -1.2, 1.7), g, 4, (1, 1, .5))
    if not fl: [plate([(math.cos(t + a) * r_, -1.2 + math.sin(t + a) * r_) for a, r_ in ((-.42, 2.6), (.42, 2.6), (.3, 1.2), (-.3, 1.2))], 2.1, 2.45, dk, .08, g) for t in [k * 2 * math.pi / 5 for k in range(5)]]
    for q, hp in ((-1, L), (1, R)):
        if hp <= 0: 
            ball(.9, mat("scar", "#ff7a2a", 0, .7, "#ff5a10", 2.5), (q * 8.4, -2.0, .6), g, 2, (1.3, .7, .3)); continue
        sh = mat("shd", "#0b5a80", .3, .12, "#18b8ff", .55, coat=1); plate([(q * 8.4 + a, -2.4 + b) for a, b in ((-2.6, 1.6), (2.6, 1.6), (2.9, 0), (1.8, -1.9), (-1.8, -1.9), (-2.9, 0))], 1.5, 2.2, sh, .2, g); [box((q * 8.4 + a, -2.4 + b, 2.25), (w, h, .16), mat("shl", "#000000", 0, .4, "#5fe0ff", 6), .03, g, (0, 0, rr)) for a, b, w, h, rr in ((0, 1.55, 5.0, .16, 0), (0, -1.85, 3.5, .16, 0))]
    return g
def you(x, y, k, live, stun=0, seed=0):
    g = soldier(["fly0", "fly1", "fly2"][seed % 3], **({} if live else dict(armour=COL[k % 5], trim="#dfe8ff", cape=COL[k % 5], glow=COL[k % 5], suit="#141a2e", lift=.16, ek=4))); g.scale = ((2.5 if live else 2.2),) * 3; g.location = P(x, y, 3 if live else 1.5 + k * .3)
    if stun: g.rotation_euler = (0, 0, 2.2)
    return g
def run(f, s):
    reset(22, 2, True); world((.12, .10, .24), 1.0, (.5, .5, .85)); cam_ortho(); studio((1, .88, .74), (.45, .7, 1), 1.0); b = s["boss"]
    g = machine(P(b["x"], b["y"], 0), s["L"], s["R"], s["fl"] >= 0 and f != "loss")
    if f == "win":
        bpy.context.view_layer.update()
        for k, o in enumerate(g.children):
            if not o.data or not hasattr(o.data, "vertices") or not len(o.data.vertices): continue
            c = sum((o.matrix_basis @ v.co for v in o.data.vertices), Vector()) / len(o.data.vertices); a = math.atan2(c.y, c.x) if c.length > .8 else k * 2.1; o.location += Vector((math.cos(a), math.sin(a), 0)) * (2.0 + (k % 4) * .9); o.rotation_euler.z += .5 * math.sin(k * 2.1)
    pts = [(q, k) for k, q in enumerate(s["selves"]) if q]
    if f == "win": pts = [([195 + (k - len(pts) / 2 + (0 if k < len(pts) / 2 else 1)) * 62, 470 + abs(k - len(pts) / 2 + .5) * 26, 1, 0], k) for q, k in pts]
    for q, k in pts: you(q[0], q[1], k, False, q[3], k)
    me = s["me"] if f != "win" else dict(x=195, y=430); you(me["x"], me["y"], 0, True, s["stun"] > 0 and f != "win", 0)
