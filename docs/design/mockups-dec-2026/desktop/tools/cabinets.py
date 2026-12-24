"""Direction C's six set pieces, seen flat on. The board's opening and the two plaques are left clear; the page sets them.
  <python with bpy> cabinets.py <game> <out.png> <W> <H> [samples]      (10.8 units = the window's height; see-through ground)"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import bpy

BW = {"nucleus": 390 / 620, "tubes": 760 / 1040, "snake": 582 / 1060, "ricochet": 582 / 1060, "minigolf": 532 / 1060, "pool": 532 / 1060}
BH, BZ, PW, PH = 9.3, -0.16, 3.72, 7.1

def frame(cx, cz, w, h, t, y, d, m, bevel=0.05, over=0.0):
    """A four-piece frame round an opening w × h."""
    box(cx, y, cz + h / 2 + t / 2, w + 2 * t + 2 * over, d, t, m, bevel); box(cx, y, cz - h / 2 - t / 2, w + 2 * t + 2 * over, d, t, m, bevel)
    for s in (-1, 1): box(cx + s * (w / 2 + t / 2), y, cz, t, d, h, m, bevel)

def rim(cx, cz, w, h, r, y, m):
    p = [(cx - w / 2, cz - h / 2), (cx + w / 2, cz - h / 2), (cx + w / 2, cz + h / 2), (cx - w / 2, cz + h / 2)]
    for (a, b), (c, d) in zip(p, p[1:] + p[:1]):
        L = math.hypot(c - a, d - b); cyl((a + c) / 2, y, (b + d) / 2, r, L, m, rot=(0, math.pi / 2, 0) if abs(d - b) < 1e-6 else (0, 0, 0), v=20)
    for a, b in p: sph(a, y, b, r, m, seg=20)

def rivets(cx, cz, w, h, r, y, m, n):
    for s in (-1, 1):
        for i in range(n):
            sph(cx + s * w / 2, y, cz - h / 2 + h * i / (n - 1), r, m, (1, .6, 1), 16)

def bulbs(cx, cz, w, h, y, step, cols):
    k = 0; per = []
    nx = round(w / step); nz = round(h / step)
    per += [(cx - w / 2 + w * i / nx, cz + h / 2) for i in range(nx)] + [(cx + w / 2, cz + h / 2 - h * i / nz) for i in range(nz)]
    per += [(cx + w / 2 - w * i / nx, cz - h / 2) for i in range(nx)] + [(cx - w / 2, cz - h / 2 + h * i / nz) for i in range(nz)]
    so = mat("socket", "#7a5a2c", .3, 1)
    for x, z in per:
        cyl(x, y + .03, z, .075, .06, so, rot=(math.pi / 2, 0, 0), v=20); sph(x, y - .04, z, .06, cols[k % len(cols)], seg=16); k += 1

def key(col="#ffffff", p=1.0, fill="#8899ff"):
    area(-6, -10, 9, 1500 * p, col, 5, (0, 0, 0)); area(8, -9, 5, 600 * p, fill, 6, (0, 0, 0)); area(0, -8, -8, 170 * p, col, 5, (0, 0, 0))

def plaques(px, back, edge, t=.14, y=-.1, bev=.05, z=0.0):
    for s in (-1, 1):
        box(s * px, y + .12, z, PW + .1, .1, PH + .1, back, .02); frame(s * px, z, PW, PH, t, y, .26, edge, bev)

def nucleus(bw, px, W):
    world("#33246a", .5); br = mat("br", "#c08a3c", .24, 1, noise=1); brd = mat("brd", "#7d5522", .34, 1); en = mat("en", "#1d1450", .62, 0, coat=0, col2="#26195f", scale=1.2)
    box(0, .5, BZ, bw + 1.5, .5, BH + 1.1, en, .12)
    frame(0, BZ, bw, BH, .16, .1, .5, br, .07); rim(0, BZ, bw + .62, BH + .62, .035, .2, br)
    for s in (-1, 1):
        for q in (-1, 1):
            x, z = s * (bw / 2 + .4), BZ + q * (BH / 2 - .1); cyl(x, .12, z, .2, .2, br, .03, (math.pi / 2, 0, 0)); torus(x, .0, z, .12, .02, brd, (math.pi / 2, 0, 0), v=40)
        # a graduated arc each side joins the desk to its plate
        for R, r in ((3.3, .05), (3.62, .022), (3.94, .05)):
            torus(s * px, .9, 0, R + .5, r, br, (math.pi / 2, 0, 0), v=160)
        for i in range(120):
            a = math.tau * i / 120; L = .22 if i % 10 == 0 else .12
            box(s * px + math.cos(a) * 4.27, .9, math.sin(a) * 4.27, L, .03, .022, br, 0, (0, -a, 0))
        for zz in (-2.6, 2.6): cyl(s * (px - PW / 2 - .25 if px > 0 else 0) , .35, zz, .07, 1.0, br, rot=(0, math.pi / 2, 0))
    plaques(px, en, br); 
    for s in (-1, 1): rivets(s * px, 0, PW + .14, PH - .4, .045, -.24, brd, 7)
    key("#ffe3c0", 1.7, "#a47dff"); area(0, -9, 0, 500, "#ffcf90", 9, (0, 0, 0))

def tubes(bw, px, W):
    world("#29405f", .6); st = mat("st", "#2c4868", .5, 0, col2="#35557a", scale=2.4, stretch=(1, 1, .3), bump=.05); std = mat("std", "#18293f", .9, 0); cop = mat("cop", "#c06a3a", .26, 1); sl = mat("sl", "#1a2430", .8, 0, col2="#202c3a", scale=3)
    cr = mat("cr", "#d9cdb4", .35, coat=.4); gl = mat("gl", "#2f7d74", .3, coat=.5); bl = mat("bl2", "#4f7fae", .3, coat=.5); wh = mat("wh", "#f3ead6", .6)
    H = 10.8; box(0, 1.6, 0, W + .4, .2, H + .4, std, 0)
    for s in (-1, 1):                                                        # the dresser: posts, shelves, crocks above and drawers below the plate
        for x in (bw / 2 + .32, W / 2 - .1): box(s * x, .5, 0, .3, 1.6, H + .4, st, .04)
        x0, x1 = bw / 2 + .47, W / 2 - .25; cx, wd = s * (x0 + x1) / 2, x1 - x0
        for z in (3.72, -3.72): box(cx, .5, z, wd, 1.6, .14, st, .03)
        n = max(3, int(wd / .95))
        for i in range(n):
            x = cx - wd / 2 + wd * (i + .5) / n; k = [cr, gl, cr, bl, cr][(i + (s > 0)) % 5]; h = [.95, .8, 1.05, .74, .9][(i * 2 + (s > 0)) % 5]
            lathe(x, .3, 3.79, [(0, 0), (.27, 0), (.35, .12), (.36, .55 * h), (.27, .8 * h), (.29, .86 * h), (.3, .9 * h), (.05, 1.02 * h), (.07, 1.1 * h), (0, 1.16 * h)], k)
            torus(x, .3, 3.79 + .42 * h, .355, .02, cop, v=48)
        nd = 3
        for i in range(nd):
            x = cx - wd / 2 + wd * (i + .5) / nd; box(x, -.2, -4.62, wd / nd - .1, .2, 1.3, st, .05); box(x, -.32, -4.42, .62, .04, .3, wh, .01); sph(x, -.36, -4.86, .09, cop)
    frame(0, BZ, bw, BH, .17, -.3, .5, st, .06); rim(0, BZ, bw + .02, BH + .02, .035, -.56, cop)
    box(0, -.2, 5.2, bw + 1.1, .7, .3, st, .06); box(0, -.2, -5.25, bw + 1.1, .7, .3, st, .06)
    plaques(px, sl, st, .16, -.1, .05)
    for s in (-1, 1): rim(s * px, 0, PW, PH, .025, -.24, cop)
    key("#fff0da", 1.25, "#6fa8ff")

def snake(bw, px, W):
    world("#1a1030", .4); bk = mat("bk", "#0c0a16", .32, 0, coat=.5); pn = mat("pn", "#1c1236", .7, coat=0, col2="#1f1440", scale=1.5); ch = mat("ch", "#8d93b8", .16, 1); sp = mat("sp", "#05050a", .7)
    mg = mat("mg", "#200418", .4, emit="#ff0aa8", power=1.15); cy = mat("cy", "#021820", .4, emit="#00a8f0", power=1.0)
    vi = mat("vi", "#0c0420", .4, emit="#5a14ff", power=1.5)
    H = 10.8
    for s in (-1, 1):                                                        # cabinet cheeks with a stepped outline
        poly([(s * (bw / 2 + .2), -H), (s * (bw / 2 + .95), -H), (s * (bw / 2 + .95), -3.4), (s * (bw / 2 + .72), -2.7), (s * (bw / 2 + .72), 3.2), (s * (bw / 2 + 1.02), 4.0), (s * (bw / 2 + 1.02), H), (s * (bw / 2 + .2), H)], .1, .7, pn, .05)
        q = [(.99, -H), (.99, -3.42), (.76, -2.72), (.76, 3.22), (1.06, 4.02), (1.06, H)]
        for (a, b), (c, d) in zip(q, q[1:]):
            A, C = Vector((s * (bw / 2 + a), .05, b)), Vector((s * (bw / 2 + c), .05, d)); v = C - A; o = cyl(*((A + C) / 2), .035, v.length, mg, v=16); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = v.to_track_quat("Z", "Y")
        for i in range(9):
            box(s * (bw / 2 + .47), .05, -1.0 - i * .16, .34, .06, .06, sp, .02)
    box(0, .3, BZ + BH / 2 + .5, bw + .5, .8, .7, bk, .08); box(0, .3, BZ - BH / 2 - .45, bw + .5, .8, .6, bk, .08)
    frame(0, BZ, bw, BH, .16, 0, .5, bk, .06); rim(0, BZ, bw + .14, BH + .14, .022, -.27, vi)
    plaques(px, pn, bk, .13, 0, .05)
    for s in (-1, 1):
        rim(s * px, 0, PW + .14, PH + .14, .03, -.14, cy if s < 0 else mg)
        for z in (-2.5, 2.5): box(s * (px - PW / 2 - .5), .3, z, 1.2, .16, .16, ch, .04)
    key("#c9b8ff", 1.3, "#ff5fd0")

def ricochet(bw, px, W):
    world("#24365e", .7); red = mat("red", "#a3201c", .34, coat=.5, col2="#8a1714", scale=2, stretch=(1, 1, .25)); gd = mat("gd", "#caa04c", .3, 1); tl = mat("tl", "#2a3a5c", .45, col2="#22304e", scale=5); sto = mat("sto", "#6a7694", .85, col2="#56617e", scale=5, bump=.5)
    wd = mat("wd", "#2c1913", .8, col2="#3b231a", scale=2.2, stretch=(1, 1, .2), bump=.1); rp = mat("rp", "#b39464", .9)
    zt = BZ + BH / 2
    for s in (-1, 1):
        x = s * (bw / 2 + .44); cyl(x, .2, 0, .33, 10.8, red, .02, v=48)
        for z in (zt - .5, zt - .62, BZ - BH / 2 + .75, BZ - BH / 2 + .62): torus(x, .2, z, .34, .035, gd, v=64)
        box(x, .2, -5.05, 1.05, 1.0, .8, sto, .06); box(x, .2, -4.6, .86, .86, .16, sto, .05)
    frame(0, BZ, bw, BH, .1, 0, .3, wd, .03); rim(0, BZ, bw + .03, BH + .03, .025, -.17, gd)
    hw = bw / 2 + 1.75; 
    box(0, .1, zt + .19, bw + 2.0, .5, .18, red, .04)
    N = 26; crv = lambda u: .16 + .5 * abs(u) ** 2.6                           # an upswept tiled eave
    for i in range(N):
        u0 = -1 + 2 * i / N; u1 = -1 + 2 * (i + 1) / N; u = (u0 + u1) / 2; x = u * hw; z = zt + .24 + crv(u)
        cyl(x, -.3, z + .16, hw / N * .8, 1.7, tl, rot=(math.radians(62), 0, 0), v=20); cyl(x, -1.02, z - .2, hw / N * .82, .06, gd, rot=(math.radians(62), 0, 0), v=20)
    tube([(u * hw, -1.0, zt + .24 + crv(u) - .27) for u in [i / 8 - 1 for i in range(17)]], .055, gd)
    for s in (-1, 1):                                                        # the boards hang from the eave's beam
        for q in (-1, 1): tube([(s * px + q * 1.3, .1, 5.6), (s * px + q * 1.3, .1, PH / 2 + .12)], .04, rp); torus(s * px + q * 1.3, .05, PH / 2 + .28, .1, .03, gd, (math.pi / 2, 0, 0), v=32)
        box(s * px, .1, 5.25, PW + 1.6, .4, .28, red, .05); 
        for q in (-1, 1): box(s * px + q * (PW / 2 + .78), .1, 5.25, .1, .46, .34, gd, .02)
    plaques(px, wd, red, .15, 0, .05)
    for s in (-1, 1): rim(s * px, 0, PW + .02, PH + .02, .025, -.14, gd)
    key("#dfe8ff", 1.0, "#5d8dff"); area(0, -9, -3, 380, "#ffb070", 4, (0, 0, -3))

def minigolf(bw, px, W):
    world("#5a3040", .7); cr = mat("cr", "#e9dcc2", .5, coat=.2); rd = mat("rd", "#b8322f", .5, coat=.2); nv = mat("nv", "#1d2a54", .75, col2="#182347", scale=2); w1 = mat("w1", "#ffdf9a", .4, emit="#ffb84a", power=9); gd = mat("gd", "#d8a74a", .3, 1)
    zt = BZ + BH / 2
    frame(0, BZ, bw, BH, .42, .1, .4, nv, .06); rim(0, BZ, bw + .04, BH + .04, .035, -.12, gd); rim(0, BZ, bw + .84, BH + .84, .035, -.1, gd)
    bulbs(0, BZ, bw + .42, BH + .42, -.14, .42, [w1])
    for s in (-1, 1): box(s * (bw / 2 + .62), .4, 0, .34, .5, 11, cr, .06); 
    hw = bw / 2 + 1.1; n = 13                                                # a striped awning with a scalloped hem
    for i in range(n):
        x = -hw + 2 * hw * (i + .5) / n; m = rd if i % 2 == 0 else cr; w = 2 * hw / n
        box(x, -.35, zt + .74, w * .995, .05, .95, m, .01, (math.radians(-38), 0, 0)); cyl(x, -.72, zt + .26, w / 2 * .995, .05, m, rot=(math.pi / 2, 0, 0), v=40); box(x, -.76, zt + .38, w * .995, .05, .26, m, 0)
    plaques(px, nv, cr, .16, 0, .05)
    for s in (-1, 1):
        rim(s * px, 0, PW + .02, PH + .02, .025, -.15, gd); bulbs(s * px, 0, PW + .52, PH + .52, -.02, .47, [w1]); frame(s * px, 0, PW + .32, PH + .32, .22, .12, .2, rd if s < 0 else rd, .05)
        for q in (-1, 1): box(s * px + q * 1.2, .5, -5, .18, .2, 3.2, cr, .03)
        for q in (-1, 1): box(s * px + q * 1.2, .5, 5, .1, .1, 3.0, gd, .02)
    key("#ffe0bd", 1.0, "#ff9a6a")

def pool(bw, px, W):
    world("#2a1c10", .6); mh = mat("mh", "#4a1f10", .3, coat=.6, col2="#6a3018", scale=1.6, stretch=(3, 1, .25)); mhd = mat("mhd", "#33150b", .35, coat=.5, col2="#451d10", scale=1.6, stretch=(3, 1, .25)); br = mat("br", "#c79345", .25, 1); sl = mat("sl", "#1a2a22", .92, col2="#1c2b23", scale=2.6)
    grn = mat("grn", "#0f7a4c", .25, coat=.8); glow = mat("glow", "#fff0c8", .5, emit="#ffd690", power=7)
    zt = BZ + BH / 2
    box(0, .5, BZ, bw + 1.7, .3, BH + 1.5, mhd, .1); frame(0, BZ, bw, BH, .34, .1, .6, mh, .14); frame(0, BZ, bw + 1.0, BH + .9, .16, .3, .4, mh, .06)
    rim(0, BZ, bw + .02, BH + .02, .025, -.21, br)
    for s in (-1, 1):
        for q in (-1, 1): cyl(s * (bw / 2 + .17), -.2, BZ + q * (BH / 2 + .17), .1, .04, br, .01, (math.pi / 2, 0, 0))
        # a brass picture lamp over each slate
        cyl(s * px, -.3, PH / 2 + .95, .16, 2.5, grn, .03, (0, math.pi / 2, 0)); cyl(s * px, -.34, PH / 2 + .84, .1, 2.3, glow, 0, (0, math.pi / 2, 0)); cyl(s * px, .1, PH / 2 + .95, .045, .9, br, rot=(math.pi / 2, 0, 0)); 
        for q in (-1, 1): cyl(s * px + q * 1.28, -.3, PH / 2 + .95, .17, .07, br, .02, (0, math.pi / 2, 0))
        area(s * px, -.7, PH / 2 + .75, 70, "#ffd89a", 2.2, (s * px, .1, -.5), .2)
        box(s * px, -.2, -PH / 2 - .26, PW + .3, .5, .08, mh, .03)
        cyl(s * px + 1.2, -.3, -PH / 2 - .18, .05, .55, mat("chalkst", "#efeee6", .9), .01, (0, math.pi / 2, .1)); box(s * px + .55, -.3, -PH / 2 - .13, .2, .2, .18, mat("cube", "#2f7fc4", .9), .02)
    plaques(px, sl, mh, .2, 0, .07)
    key("#ffdcae", 2.2, "#9fd7b4")

if __name__ == "__main__":
    a = sys.argv[1:]; name, out, w, h = a[0], a[1], int(a[2]), int(a[3]); W = 10.8 * w / h; bw = BW[name] * BH; px = (W / 2 + bw / 2 + .5) / 2
    s = reset(w, h, int(a[4]) if len(a) > 4 else 48); s.render.film_transparent = True
    globals()[name](bw, px, W); c = ortho(w, h); c.data.ortho_scale = W; save(out)
    u = h / 10.8
    r = lambda cx, cz, ww, hh: [round((W / 2 + cx - ww / 2) * u, 1), round((5.4 - cz - hh / 2) * u, 1), round(ww * u, 1), round(hh * u, 1)]
    json.dump({"board": r(0, BZ, bw, BH), "left": r(-px, 0, PW, PH), "right": r(px, 0, PW, PH)}, open(out[:-4] + ".json", "w"))
