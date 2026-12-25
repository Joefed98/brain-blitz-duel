"""Round 3: a frame family for every category (a mockup tool; it makes pictures, not app code).

Eleven families, three builds. Word, Retro and Sports wear round 2's Study, Cabinet and Club unchanged; the other eight are made
from the same builds with their own uprights, corners and heads. Everything a layout measures is the same in all of them: the
upright, the grooves, the rails, the side board's clear face and where the four cuts fall (round-2/tools/kit.py).

  <python with bpy> families.py <skin|family:<name>> <out dir> [samples] [scale]      family:<name> is the undressed family
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "round-2", "tools"))
import kit
from kit import *

pi = math.pi
TOP, BOT = PZ + PH / 2, PZ - PH / 2
rad = math.radians

def back(s): box(P, .25, PZ, PW + .1, .1, PH + .1, s["back"], 0)
def corners(d, fn):
    for x in (-1, 1):
        for z in (-1, 1): fn(P + x * (PW / 2 + d), PZ + z * (PH / 2 + d), x, z)
def line(x0, z0, x1, z1, y, r, m):
    v = Vector((x1 - x0, 0, z1 - z0)); o = cyl((x0 + x1) / 2, y, (z0 + z1) / 2, r, v.length, m, v=16)
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = v.to_track_quat("Z", "Y"); return o
def path(q, y, r, m, close=False):
    q = q + q[:1] if close else q
    for (a, b), (c, d) in zip(q, q[1:]): line(a, b, c, d, y, r, m)
    for a, b in q: sph(a, y, b, r, m, seg=12)
def strip(x0, z0, x1, z1, y, t, d, m, bevel=.01):
    v = Vector((x1 - x0, 0, z1 - z0)); return box((x0 + x1) / 2, y, (z0 + z1) / 2, t, d, v.length, m, bevel, (0, math.atan2(x1 - x0, z1 - z0), 0))
def zs(step, lim=5.4): n = int(lim / step); return [i * step for i in range(-n, n + 1)]

# ---- the Study build --------------------------------------------------------------------------------------------------------------
def logic(s):
    """Logic: a joiner's cabinet. Square coffers down the upright, a stud in each; block corners, a row of dentils under the head."""
    f, pn, mt, dk = s["face"], s["panel"], s["metal"], s["dark"]; a, b = upright(f, mt, dk); rails(f, mt, dk); c = (a + b) / 2; w = a - b
    for z in zs(.62):
        ring(c, z, w - .2, .38, .05, -.1, .08, f, .012); box(c, -.09, z, w - .2, .03, .38, pn, 0); box(c, -.115, z, .1, .05, .1, mt, .02, (0, pi / 4, 0)); box(c, -.09, z + .31, w + .03, .06, .035, mt, .01)
    back(s); ring(P, PZ, PW, PH, .2, .06, .34, f, .03); ring(P, PZ, PW + .4, PH + .4, .055, .12, .3, pn, .015); bead(P, PZ, PW + .03, PH + .03, .022, -.12, mt)
    corners(.12, lambda x, z, i, j: (box(x, .0, z, .34, .4, .34, f, .02), box(x, -.2, z, .2, .05, .2, pn, .015), box(x, -.235, z, .1, .05, .1, mt, .02, (0, pi / 4, 0))))
    for i in range(17): box(P - 1.68 + i * .21, -.16, TOP + .245, .11, .14, .07, f, .012)
    for z, k in ((TOP + .32, 1), (BOT - .3, 1)): box(P, -.04, z, PW + .66, .56, .08, f, .02); box(P, -.05, z + .05, PW + .72, .6, .025, mt, .008)
    arms(mt, mt); s["crest"](TOP + .36, s)

def number(s):
    """Number: a counting house. Beads on two rods sunk in the upright, and one long rod of them over each board."""
    f, pn, mt, dk = s["face"], s["panel"], s["metal"], s["dark"]; b1, b2 = s["bead"], s["bead2"]; a, b = upright(f, mt, dk); rails(f, mt, dk); c = (a + b) / 2; w = a - b
    box(c, -.085, 0, w - .1, .03, 11.2, pn, 0)
    for q in (-1, 1): box(c + q * (w / 2 - .03), -.12, 0, .055, .1, 11.2, f, .012); cyl(c + q * .075, -.15, 0, .014, 11.2, mt, v=12)
    for z in (-3.6, 0, 3.6):
        for q, n, off in ((-1, 7, .0), (1, 5, .42)):
            for i in range(n): sph(c + q * .075, -.15, z - .72 + off + i * .125, .068, b2 if i == 2 and q > 0 else b1, (1, 1, .82), 20)
        for e in (-1.5, 1.5): box(c, -.13, z + e, w + .04, .2, .12, f, .02); box(c, -.24, z + e, w - .06, .02, .03, mt, .006)
    back(s); ring(P, PZ, PW, PH, .2, .06, .34, f, .045); bead(P, PZ, PW + .03, PH + .03, .024, -.12, mt); bead(P, PZ, PW + .36, PH + .36, .018, -.115, mt)
    corners(.1, lambda x, z, i, j: (box(x, .02, z, .27, .36, .27, f, .03), cyl(x, -.18, z, .085, .05, mt, .015, flat, 32)))
    for z in (TOP + .27, TOP + .95): box(P, -.0, z, PW + .5, .42, .09, f, .02); box(P, -.03, z + .055, PW + .56, .46, .025, mt, .008)
    for q in (-1, 1): box(P + q * (PW / 2 + .12), 0, TOP + .61, .17, .36, .62, f, .02)
    box(P, .2, TOP + .61, PW + .1, .05, .6, pn, 0)
    for k, (z, n0, n1) in enumerate(((TOP + .47, 8, 6), (TOP + .75, 5, 10))):
        cyl(P, -.05, z, .018, PW + .1, mt, rot=lying, v=12)
        for i in range(n0): sph(P - PW / 2 + .16 + i * .15, -.05, z, .1, b2 if i == n0 - 1 else b1, (.72, 1, 1), 24)
        for i in range(n1): sph(P + PW / 2 - .16 - i * .15, -.05, z, .1, b1, (.72, 1, 1), 24)
    box(P, -.02, BOT - .27, PW + .5, .5, .09, f, .025); arms(mt, mt)

def pattern(s):
    """Pattern: inlay. A chain of lozenges down the upright, stepped corners, a stepped head with one large lozenge."""
    f, pn, mt, dk = s["face"], s["panel"], s["metal"], s["dark"]; a, b = upright(f, mt, dk); rails(f, mt, dk); c = (a + b) / 2; w = a - b; q45 = (0, pi / 4, 0)
    for q in (-1, 1): box(c + q * (w / 2 - .035), -.095, 0, .02, .03, 11.2, mt, 0)
    loz = lambda x, z, r, m, y=-.09, d=.03: poly([(x - r * .62, z), (x, z - r), (x + r * .62, z), (x, z + r)], y - d, y, m, .006)
    for i, z in enumerate(zs(.46)):
        loz(c, z, .215, pn); loz(c, z, .13, mt if i % 2 else f, -.12, .025); loz(c, z, .07, pn, -.145, .015)
        for q in (-1, 1): poly([(c + q * (w / 2 - .06), z + .23 - .1), (c + q * (w / 2 - .06), z + .23 + .1), (c + q * .055, z + .23)], -.115, -.09, mt, .004)
    back(s); n = .17
    def step(g): h, v = PW / 2 + g, PH / 2 + g; return [(P + x, PZ + z) for x, z in ((-h + n, -v), (h - n, -v), (h - n, -v + n), (h, -v + n), (h, v - n), (h - n, v - n), (h - n, v), (-h + n, v), (-h + n, v - n), (-h, v - n), (-h, -v + n), (-h + n, -v + n))]
    ring(P, PZ, PW, PH, .17, .04, .3, f, .03); ring(P, PZ, PW + .34 - 2 * n, PH + .34, .12, .04, .3, f, .03)
    for q in (-1, 1): box(P + q * (PW / 2 + .23), .04, PZ, .12, .3, PH - .3, f, .03)
    path(step(.225), -.13, .02, mt, True); bead(P, PZ, PW + .03, PH + .03, .02, -.12, mt)
    corners(.085, lambda x, z, i, j: loz(x, z, .12, mt, -.12, .03))
    for i, (hw, h) in enumerate(((1.45, .16), (1.05, .16), (.66, .16))): z = TOP + .37 + i * .16; box(P, -.02, z, hw * 2, .36 - i * .05, h, f, .015); box(P, -.03, z + h / 2, hw * 2 + .04, .39 - i * .05, .02, mt, .005)
    loz(P, TOP + .55, .36, pn, -.21, .05); loz(P, TOP + .55, .26, mt, -.26, .03); loz(P, TOP + .55, .15, pn, -.29, .02)
    for i, hw in enumerate((1.45, 1.05)): box(P, -.02, BOT - .37 - i * .1, hw * 2, .34, .1, f, .015)
    arms(mt, mt); s["crest"](TOP + .8, s)

# ---- the Cabinet build --------------------------------------------------------------------------------------------------------------
def speed(s):
    """Speed: a racing shell. The upright is a run of swept fins; the boards are cut away at two corners and carry a wing."""
    f, pn, mt, dk = s["face"], s["panel"], s["metal"], s["dark"]; a, b = upright(None, mt, dk); rails(f, mt, dk); w = a - b
    box((a + b) / 2 + .04, .12, 0, w - .08, .3, 11.2, pn, .02)
    for z in zs(.5): poly([(a, z - .3), (a, z + .1), (b - .03, z + .34), (b - .03, z + .0)], -.14, .1, f, .02); line(a - .015, z + .1, b - .03, z + .345, -.14, .013, mt)
    back(s); h, v, k = PW / 2 + .2, PH / 2 + .2, .62
    def out(g): e = g * .41; H, V = h + g, v + g; return [(P + x, PZ + z) for x, z in ((-H, -V), (H - k - e, -V), (H, -V + k + e), (H, V), (-H + k + e, V), (-H, V - k - e))]
    # the ring under the wing: straight sides with the two cut corners built out behind the face
    ring(P, PZ, PW, PH, .2, .06, .32, f, .04); path([(P - h + .02, PZ - v + .02), (P + h - .02, PZ - v + .02), (P + h - .02, PZ + v - .02), (P - h + .02, PZ + v - .02)], -.1, .018, mt, True); bead(P, PZ, PW + .03, PH + .03, .018, -.11, mt)
    for x, z in ((-1, 1), (1, -1)):
        cx, cz = P + x * PW / 2, PZ + z * PH / 2; poly([(cx + x * .2, cz + z * .2), (cx + x * .2, cz - z * .42), (cx - x * .0, cz - z * .2), (cx - x * .2, cz - z * .0), (cx - x * .42, cz + z * .2)], -.17, .0, pn, .02); line(cx + x * .2, cz - z * .42, cx - x * .42, cz + z * .2, -.17, .02, mt)
    for i in range(3):                                                                 # the wing: three blades swept back from the board
        z = TOP + .3 + i * .23; l = .28 * i
        poly([(P - 1.95 + l, z), (P + 1.9 - l * .4, z), (P + 2.02 - l * .4, z + .15), (P - 1.5 + l, z + .15)], -.26 + i * .05, .16, f, .025); line(P - 1.5 + l, z + .15, P + 2.02 - l * .4, z + .15, -.26 + i * .05, .016, mt)
    for q in (-1.1, 1.1): box(P + q, .0, TOP + .5, .12, .2, .66, pn, .02)
    poly([(P - 1.85, BOT - .22), (P + 1.85, BOT - .22), (P + 1.6, BOT - .42), (P - 1.6, BOT - .42)], -.16, .2, f, .03); arms(mt, f, r=.065); s["crest"](TOP + .9, s)

def attention(s):
    """Attention: a lookout. Dark portholes down the upright; rounded, riveted boards under a hooded ship's lantern."""
    f, pn, mt, dk, gs = s["face"], s["panel"], s["metal"], s["dark"], s["glass"]; a, b = upright(f, mt, dk); rails(f, mt, dk); c = (a + b) / 2; w = a - b
    for z in zs(1.36):
        torus(c, -.1, z, .135, .03, mt, flat, v=48); cyl(c, -.09, z, .125, .03, gs, .01, flat); [sph(c + .135 * math.cos(t), -.125, z + .135 * math.sin(t), .014, dk, seg=8) for t in [k * pi / 3 for k in range(6)]]
    for z in [q + .68 for q in zs(1.36)]: box(c, -.09, z, w + .02, .06, .07, pn, .02); [sph(c + q * .12, -.13, z, .02, mt, (1, .6, 1), 12) for q in (-1, 0, 1)]
    back(s); R = .42; h, v = PW / 2 + .19, PH / 2 + .19
    def rr(g, r, n=10):
        H, V = h + g, v + g; o = []
        for cx, cz, t0 in ((H - r, V - r, 0), (-H + r, V - r, 90), (-H + r, -V + r, 180), (H - r, -V + r, 270)): o += [(P + cx + r * math.cos(rad(t0 + 90 * i / n)), PZ + cz + r * math.sin(rad(t0 + 90 * i / n))) for i in range(n + 1)]
        return o
    ring(P, PZ, PW, PH, .1, .04, .3, pn, .03); path(rr(0, R), .0, .13, f, True); path(rr(-.105, R - .1), -.1, .024, mt, True)
    corners(-.02, lambda x, z, i, j: cyl(x, -.02, z, .13, .24, f, .03, flat))
    q = rr(.0, R)
    for i in range(16): sph(P - 1.35 + i * .18, -.13, PZ + v, .022, mt, seg=10); sph(P - 1.35 + i * .18, -.13, PZ - v, .022, mt, seg=10)
    for i in range(30):
        for e in (-1, 1): sph(P + e * h, -.13, PZ - 3.05 + i * .21, .022, mt, seg=10)
    z = TOP + .3; box(P, .0, z + .05, 1.5, .4, .1, f, .03); lathe(P, -.02, z + .1, [(0, 0), (.42, 0), (.42, .06), (.32, .1), (.3, .12), (.3, .55), (.34, .57), (.36, .62), (.22, .76), (.1, .84), (.06, .92), (0, .92)], f)
    cyl(P, -.02, z + .43, .305, .36, s["lamp"], 0, v=48); [torus(P, -.02, z + zz, .33, .022, mt, v=48) for zz in (.24, .43, .62)]; [cyl(P + .33 * math.cos(t), -.02 + .33 * math.sin(t), z + .43, .016, .42, mt, v=10) for t in [k * pi / 4 + .2 for k in range(8)]]; torus(P, -.02, z + 1.06, .07, .018, mt, flat, v=32)
    arms(mt, f, r=.07)

def action(s):
    """Action: rigging. The upright is a riveted lattice girder; the boards are angle iron hung from a beam."""
    f, pn, mt, dk = s["face"], s["panel"], s["metal"], s["dark"]; a, b = upright(None, mt, dk); rails(f, mt, dk); w = a - b; c = (a + b) / 2
    box(c, .3, 0, w, .08, 11.2, pn, 0)
    for x in (a - .045, b + .045): box(x, .0, 0, .09, .3, 11.2, f, .015); 
    st = .62
    for i, z in enumerate(zs(st)):
        strip(a - .08, z - st / 2, b + .08, z + st / 2, .02, .06, .05, f, .008); strip(b + .08, z - st / 2, a - .08, z + st / 2, .08, .06, .05, f, .008); cyl(c, -.02, z, .05, .05, mt, .012, flat, 20)
        for x in (a - .05, b + .05): poly([(x - .05, z + st / 2 - .12), (x + .05, z + st / 2 - .12), (x + .05, z + st / 2 + .12), (x - .05, z + st / 2 + .12)], -.17, -.14, pn, .008); [sph(x, -.175, z + st / 2 + e, .016, mt, seg=8) for e in (-.07, .07)]
    back(s); ring(P, PZ, PW, PH, .07, .02, .34, pn, .015); ring(P, PZ, PW + .14, PH + .14, .13, -.02, .12, f, .015)
    n = lambda L, k: [(-L / 2 + L * (i + .5) / k) for i in range(k)]
    for e in n(PW, 9): [sph(P + e, -.085, PZ + q * (PH / 2 + .135), .026, mt, seg=10) for q in (-1, 1)]
    for e in n(PH, 19): [sph(P + q * (PW / 2 + .135), -.085, PZ + e, .026, mt, seg=10) for q in (-1, 1)]
    def gusset(x, z, i, j): poly([(x + i * .12, z + j * .12), (x - i * .42, z + j * .12), (x - i * .3, z - j * .02), (x - i * .02, z - j * .3), (x + i * .12, z - j * .42)], -.14, -.08, f, .012); [sph(x + i * dx, -.15, z + j * dz, .032, mt, seg=10) for dx, dz in ((.03, .03), (-.26, .05), (.05, -.26))]
    corners(.08, gusset)
    z = TOP + .98; box(P, .02, z, PW + 1.2, .3, .05, f, .01); box(P, .02, z - .26, PW + 1.2, .3, .05, f, .01); box(P, .06, z - .13, PW + 1.2, .05, .24, pn, 0)   # the beam
    for i in range(11): sph(P - 2.0 + i * .4, -.0, z - .13, .026, mt, seg=10)
    for q in (-1, 1):
        strip(P + q * 1.2, TOP + .2, P + q * 1.55, z - .27, -.02, .05, .05, mt); strip(P + q * 1.2, TOP + .2, P + q * .85, z - .27, -.02, .05, .05, mt); cyl(P + q * 1.2, -.05, TOP + .23, .1, .1, f, .02, flat, 24); sph(P + q * 1.2, -.12, TOP + .23, .045, mt, seg=16)
    arms(mt, f, r=.075); s["crest"](TOP + 1.0, s)

# ---- the Club build -----------------------------------------------------------------------------------------------------------------
def cards(s):
    """Cards & Board: a card room. Buttoned leather between gilt fillets, close nailing, a gilt shell over each board."""
    f, pn, mt, dk, lt = s["face"], s["panel"], s["metal"], s["dark"], s["leather"]; a, b = upright(f, mt, dk); rails(f, mt, dk); c = (a + b) / 2; w = a - b
    for i, z in enumerate(zs(.36)):
        for q in ((-1, 1) if i % 2 else (0,)): sph(c + q * .125, -.05, z, .19, lt, (.8, .52, 1.06), 28)
    for i, z in enumerate(zs(.36)):
        for q in ((-1, 1) if i % 2 == 0 else (0,)): sph(c + q * .1, -.128, z, .021, mt, (1, .6, 1), 12)
    for q in (-1, 1): box(c + q * (w / 2 - .025), -.12, 0, .05, .14, 11.2, mt, .018)
    for z in (4.9, 0, -4.9): box(c, -.15, z, w + .05, .2, .3, f, .03); box(c, -.26, z, w - .08, .02, .12, mt, .01)
    back(s); box_t = .24; ring(P, PZ, PW, PH, .05, -.04, .24, mt, .018); ring(P, PZ, PW + .1, PH + .1, box_t, .04, .26, lt, .1); ring(P, PZ, PW + .1 + 2 * box_t, PH + .1 + 2 * box_t, .06, .04, .32, f, .02)
    d = .05 + box_t / 2
    for i in range(24): [sph(P - 1.72 + i * .15, -.1, PZ + q * (PH / 2 + d + .08), .024, mt, (1, .7, 1), 10) for q in (-1, 1)]
    for i in range(48): [sph(P + q * (PW / 2 + d + .08), -.1, PZ - 3.55 + i * .151, .024, mt, (1, .7, 1), 10) for q in (-1, 1)]
    corners(d, lambda x, z, i, j: (box(x, -.05, z, .32, .22, .32, mt, .05), rosette(x, -.18, z, .11, f, mt)))
    z = TOP + .36; box(P, -.02, z + .02, PW * .72, .4, .08, f, .02); m = mt                 # the shell
    for i in range(11):
        t = pi * (i + .5) / 11; L = .62 + .1 * math.sin(t); x, y = P + .52 * L * math.cos(t), z + .06 + .52 * L * math.sin(t); o = sph(x, -.04, y, .1, m, (1, .7, 1), 20); o.scale = (.62, .6, 3.1); o.rotation_euler = (0, pi / 2 - t, 0)
    sph(P, -.12, z + .1, .13, m, (1.2, .8, .8), 24)
    for q in (-1, 1): tube([(P + q * .5, -.04, z + .1), (P + q * .85, -.04, z + .26), (P + q * 1.15, -.04, z + .12), (P + q * 1.0, -.04, z + .1)], .035, m)
    box(P, -.02, BOT - .42, PW + .3, .46, .07, f, .02); arms(mt, mt); s["crest"](z + .7, s)

def strategy(s):
    """Strategy: campaign furniture. Flush straps and sunk handles, square-cut corner plates, a rolled map over each board."""
    f, pn, mt, dk = s["face"], s["panel"], s["metal"], s["dark"]; a, b = upright(f, mt, dk); rails(f, mt, dk); c = (a + b) / 2; w = a - b
    for z in (4.7, 2.35, 0, -2.35, -4.7): box(c, -.085, z, w + .02, .04, .16, mt, .012); [cyl(c + q * .11, -.105, z, .018, .02, dk, 0, flat, 12) for q in (-1, 1)]
    for z in (3.52, 1.17, -1.17, -3.52):
        box(c, -.08, z, .25, .03, .62, mt, .012); box(c, -.092, z, .17, .03, .5, dk, .02); tube([(c - .055, -.11, z + .16), (c - .06, -.13, z - .12), (c + .06, -.13, z - .12), (c + .055, -.11, z + .16)], .017, mt)
    back(s); ring(P, PZ, PW, PH, .24, .04, .34, f, .02); bead(P, PZ, PW + .02, PH + .02, .018, -.12, mt); box(P, .02, PZ - PH / 2 - .32, PW + .56, .42, .09, f, .02)
    def plate(x, z, i, j):
        for sx, sz, ox, oz in ((.62, .15, -.19, .0), (.15, .62, .0, -.19)): box(x + i * ox, -.135, z + j * oz, sx, .03, sz, mt, .01)
        for dx, dz in ((0, 0), (-.4, 0), (0, -.4)): cyl(x + i * dx, -.155, z + j * dz, .022, .02, dk, 0, flat, 12)
    corners(.12, plate)
    for z in (1.2, -1.2): [box(P + q * (PW / 2 + .12), -.135, PZ + z, .25, .03, .13, mt, .01) for q in (-1, 1)]
    z = TOP + .56; cyl(P, -.04, z, .2, PW - .1, s["cloth"], .02, lying); cyl(P, -.04, z, .07, PW + .5, f, .02, lying); [sph(P + q * (PW / 2 + .28), -.04, z, .11, mt, seg=24) for q in (-1, 1)]; [cyl(P + q * (PW / 2 - .06), -.04, z, .205, .05, pn, .01, lying) for q in (-1, 1)]
    for q in (-.95, .95): cyl(P + q, -.04, z, .215, .12, s["strap"], .01, lying); box(P + q, -.27, z, .15, .03, .13, mt, .02); box(P + q, .05, TOP + .3, .16, .3, .16, f, .02)
    arms(mt, mt); s["crest"](TOP + .8, s)

# ---- more of the shared box of ornaments ----------------------------------------------------------------------------------------------
def books(z, s):
    x = P - 1.5; R = random.Random(4); cs = s["books"]
    while x < P + 1.45:
        w = R.uniform(.1, .2); h = R.uniform(.5, .74); m = mat("bk" + cs[int(x * 97) % len(cs)], cs[int(x * 97) % len(cs)], .55); box(x + w / 2, .06, z + h / 2, w, .34, h, m, .015, (0, 0, 0)); [box(x + w / 2, -.115, z + h * q, w * 1.01, .01, .02, s["metal"], 0) for q in (.2, .8)]; x += w + .012
        if x > P - .35 and x < P + .1: x = P + .3
    sph(P, 0, z + .2, .19, s["metal"])
def bunting(z, s):
    n = 9; q = [(P - 1.75 + 3.5 * i / 40, z + .52 - .3 * (1 - (i / 20 - 1) ** 2)) for i in range(41)]; tube([(x, -.05, y) for x, y in q[::4]], .014, s["metal"])
    for i in range(n): x0, y0 = q[2 + i * 4]; x1, y1 = q[5 + i * 4]; poly([(x0, y0), (x1, y1), ((x0 + x1) / 2, (y0 + y1) / 2 - .34)], -.07, -.045, s["flag"] if i % 2 else s["shade"], .003)
    for e in (-1, 1): cyl(P + e * 1.75, -.05, z + .26, .03, .6, s["metal"], v=16); sph(P + e * 1.75, -.05, z + .58, .055, s["metal"], seg=16)
kit.none, NONE = none, none

FAMILIES = dict(word=study, number=number, logic=logic, pattern=pattern, speed=speed, attention=attention, retro=cabinet, action=action, sports=club, cards=cards, strategy=strategy)

# face, second face tone, panel, metal, metal roughness, back, sky (top, mid, low), key light, fill light, extras
# The plain dress: what a game wears before anyone has dressed it. The app's own slate, with the category's colour in the metal.
PLAIN = dict(word="#8fb1f2", number="#e0b36a", logic="#7fd6c6", pattern="#c39af0", speed="#f0b070", attention="#ec9ab4", retro="#8fdfea", action="#ef9c9f", sports="#9ad79a", cards="#ef9bbb", strategy="#b9a5ee")
D = {
    # Word
    "tilegrid": ("word", "#4a2b17", "#5a361d", "#301a0d", "#c08f45", .28, "#1f140d", ("#ffe6c4", "#6b4826", "#1a0f07"), "#ffe9cc", "#d49a5a", dict(crest=books, books=["#5b2f22", "#2f4a44", "#7a5a2e", "#2f3a5c", "#6b2433"])),
    # Number
    "balance": ("number", "#43203a", "#4f2744", "#2c1326", "#d0a052", .26, "#211019", ("#ffe3cf", "#7a4560", "#1c0d18"), "#ffecd8", "#e08aa0", dict(bead="#e6d2a8", bead2="#b8433a")),
    "kakuro": ("number", "#123d30", "#184a3a", "#0b281f", "#c49a4c", .28, "#0c1f19", ("#e2ffe9", "#3c7a62", "#081a14"), "#fff4dc", "#7fd0ae", dict(bead="#efe6cf", bead2="#c9a227")),
    # Logic
    "tubes": ("logic", "#27415d", "#2f4d6d", "#172a40", "#bd6637", .27, "#111b29", ("#dcecff", "#45628a", "#0c1522"), "#fff3e2", "#7fb0ff", dict(crest=crocks)),
    "bridges": ("logic", "#0f4650", "#15535c", "#0a2c34", "#b08d57", .34, "#0a1f25", ("#d6fbff", "#3d7f88", "#071a1f"), "#fff0d8", "#6fd0d8", dict()),
    # Pattern
    "iceslide": ("pattern", "#31506f", "#3b5d7f", "#1c3247", "#c6d6e6", .2, "#13212f", ("#ffffff", "#7da4c8", "#132433"), "#f4fbff", "#8fd0ff", dict()),
    "rings": ("pattern", "#33211a", "#3f2a20", "#20130e", "#c98a4a", .24, "#1b120d", ("#ffe4c4", "#7a5433", "#170d07"), "#ffe8cc", "#c98f6a", dict()),
    # Speed
    "sprint": ("speed", "#6e2d1c", "#7d3624", "#3a1710", "#e8ded0", .3, "#1f120e", ("#fff0de", "#8a5a46", "#1c0f0a"), "#fff2e0", "#ffa070", dict()),
    "whack": ("speed", "#1f4a2c", "#275836", "#142e1c", "#d8b45c", .3, "#101f15", ("#f0ffe2", "#5a8a5c", "#0b1a0f"), "#fff6dc", "#9fe0a0", dict()),
    # Attention
    "landing": ("attention", "#1c3440", "#23404d", "#122530", "#a9bcc4", .26, "#0d1a21", ("#e0f6ff", "#4d7080", "#0a161c"), "#eef8ff", "#5fb6c8", dict(glass="#0a2a33", lamp="#ffd68a")),
    "clayshoot": ("speed", "#6b2f20", "#7a3827", "#2e2a1c", "#e6dcc4", .3, "#17190f", ("#fff6de", "#8a8458", "#14160c"), "#fff4d8", "#ffb27a", dict()),
    "spotdiff": ("attention", "#2b2748", "#343058", "#1a1730", "#c79a62", .28, "#141226", ("#ffe9cf", "#665c94", "#0f0d1e"), "#fff0dc", "#a99cf0", dict(glass="#15122b", lamp="#ffb45e")),
    "cups": ("attention", "#5a141f", "#6a1a26", "#380b13", "#cda04e", .26, "#1f0d11", ("#ffe6cf", "#8a4048", "#1c080b"), "#ffe9cf", "#e07a80", dict(glass="#2a0c12", lamp="#ffcf86")),
    # Retro
    "breaker": ("retro", "#10224a", None, "#0a1630", "#8fb4d8", .2, "#0a1326", ("#cfeaff", "#2c5690", "#060d1c"), "#e4f4ff", "#ff7fd8", dict(glow="#22b8ff", glow_base="#04141f", power=1.8)),
    # Action
    "swing": ("action", "#1f4a40", "#27584c", "#122c27", "#b99b62", .36, "#0d1f1b", ("#eaffef", "#4f8a78", "#0a1a15"), "#fbffe6", "#6fd0b0", dict()),
    "reactor": ("action", "#28333d", "#303d49", "#161e26", "#9fb6c2", .3, "#0f161c", ("#e6f4ff", "#57707f", "#0b1217"), "#eef8ff", "#ff9a6a", dict()),
    # Sports
    "curling": ("sports", "#1d3a5c", "#244468", "#2a4c72", "#cfd8e2", .22, "#101d2c", ("#ffffff", "#7f9fc4", "#101f30"), "#f6fbff", "#8fc4ff", dict(crest=bunting, shade="#b3332f", flag="#dfe6ee")),
    # Cards & Board
    "mahjong": ("cards", "#2a1712", "#351e17", "#1c0f0b", "#c79a48", .24, "#0f1d17", ("#ffeccc", "#6a5034", "#120a06"), "#ffecd0", "#8fd0a8", dict(leather="#14463a")),
    "tripeaks": ("cards", "#20141c", "#2a1b25", "#150c12", "#cfa452", .22, "#190d14", ("#ffe8d8", "#6b4650", "#120810"), "#ffeadb", "#d07a90", dict(leather="#5e1a2e")),
    # Strategy
    "outpost": ("strategy", "#4b4a2c", "#575634", "#2f2e1a", "#b6924e", .32, "#1b1b10", ("#fffbe0", "#86844f", "#17170c"), "#fff6d8", "#b0c880", dict(cloth="#b7a67c", strap="#4a2c18")),
    "bubble": ("strategy", "#16405a", "#1c4c69", "#0c2739", "#d2ac62", .28, "#0c1d2a", ("#dff8ff", "#4a86a4", "#081824"), "#eefaff", "#5fd0e0", dict(cloth="#cdbf9a", strap="#7a3524")),
}
for k, c in PLAIN.items(): D["family:" + k] = (k, "#26324c", "#2d3a57", "#182136", c, .34, "#121a2b", ("#e8efff", "#5b6b8e", "#0f1626"), "#f4f6ff", "#8fa8e0", dict(bead="#c9d3ea", bead2=c, glass="#0c1424", lamp="#ffe2ae", glow=c, glow_base="#0a1020", power=1.1, shade="#33466f", leather="#2b3a5c", cloth="#a9b4cc", strap="#1c2740", flag="#c9d3ea"))
R2 = {"wordsmith": "nucleus", "snake": "snake", "pool": "pool", "ricochet": "ricochet", "minigolf": "minigolf"}       # passed in round 2, unchanged

def dress(n):
    if n in R2: fn, s = skins(R2[n]); return fn, s
    fam, f1, f2, pn, mt, mr, bk, sk, key, fill, x = D[n]; sky(*sk, .9); lights(key, fill, .95)
    wood = n in ("tilegrid", "rings", "outpost", "mahjong", "tripeaks")
    s = dict(face=mat("f", f1, .38, coat=.45, col2=f2, scale=2.2, stretch=(2.5, 1, .25) if wood else (1, 1, .4), bump=.05), panel=mat("p", pn, .5, coat=.25), metal=mat("metal", mt, mr, 1, bump=.12, scale=14, stretch=(1, 1, 4)), dark=mat("dark", "#05060b", .7), back=mat("b", bk, .85), crest=NONE)
    for k, v in x.items():
        if k in ("crest", "books", "power", "glow_base"): s[k] = v
        elif k == "glow": s[k] = mat("g", x["glow_base"], .4, emit=v, power=x["power"])
        elif k == "lamp": s[k] = mat("lp", v, .4, emit=v, power=2.4)
        elif k == "glass": s[k] = mat("gs", v, .12, coat=1)
        elif k in ("bead", "bead2"): s[k] = mat(k, v, .28, coat=.6)
        elif k == "leather": s[k] = mat(k, v, .42, coat=.25, bump=.18, scale=30)
        else: s[k] = mat(k, v, .7)
    return FAMILIES[fam], s

if __name__ == "__main__":
    a = sys.argv[1:]; n, out = a[0], a[1]; smp = int(a[2]) if len(a) > 2 else 40; k = float(a[3]) if len(a) > 3 else 1.0
    kit.render(n.replace(":", "-"), out, smp, k, lambda: dress(n))
