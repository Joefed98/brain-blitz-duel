"""The desktop game screen's frame kit, seen flat on (signed 24 Dec 2026). It makes the pictures in public/desk-frame/kit.

Three family frames (study, cabinet, club) and two hero frames (gate, booth). Each game is one entry in SKINS: a frame and the
materials and colours it wears. One render per game, cut into four pieces that fit every window and every board shape:
  jamb.png   the left upright, as tall as the window (mirrored for the right)
  rail-t.png / rail-b.png   the slim top and bottom, cut to the board's width
  side.png   the framed side board with its two brackets (mirrored for the right)
The light is the same from left to right, so a mirrored piece is lit correctly.

  <python with bpy> kit.py <skin> <out dir> [samples] [scale]        100 px = 1 unit = 100u; the window is 10.8 units high
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import bpy

BH = 10.37                      # the board: 96% of the window
RT = (10.8 - BH) / 2            # what is left for the rail, top and bottom
PW, PH = 3.3, 7.1               # the side board's clear face
SX, JX, RX = 5.4, 1.2, 8.2      # the widths of the three zones on the render: side board, upright, rail
W = SX + JX + RX
E = -W / 2 + SX + JX            # the board's left edge
P = -W / 2 + 2.5                # the side board's middle
PZ = -.12
JW = .62                        # the upright's face
flat = (math.pi / 2, 0, 0)
lying = (0, math.pi / 2, 0)

def sky(top, mid, low, k=1.0):
    """An environment that changes only from top to bottom, for the metals to reflect."""
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; n = nt.nodes
    tc = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); mr = n.new("ShaderNodeMapRange"); r = n.new("ShaderNodeValToRGB")
    mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
    e = r.color_ramp.elements; e[0].position = 0; e[0].color = hexc(low); e[1].position = 1; e[1].color = hexc(top)
    for p, c in ((.44, mid), (.56, low), (.66, top), (.74, mid)): x = e.new(p); x.color = hexc(c)
    bg = n.get("Background") or n.new("ShaderNodeBackground"); out = n.get("World Output") or n.new("ShaderNodeOutputWorld")
    nt.links.new(tc.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], out.inputs[0]); bg.inputs[1].default_value = k

def lights(key, fill, k=1.0):
    """Long strips, wider than the picture, so nothing changes from left to right."""
    area(0, -9, 10, 5200 * k, key, 60, (0, 0, 1), 3); area(0, -10, -4, 900 * k, fill, 60, (0, 0, -1), 5); area(0, -12, 2, 700 * k, key, 60, (0, 0, 0), 6)

def ring(cx, cz, w, h, t, y, d, m, bevel=.04):
    """A mitred-looking frame round an opening."""
    for s in (-1, 1):
        box(cx, y, cz + s * (h / 2 + t / 2), w + 2 * t, d, t, m, bevel); box(cx + s * (w / 2 + t / 2), y, cz, t, d, h, m, bevel)

def bead(cx, cz, w, h, r, y, m):
    q = [(cx - w / 2, cz - h / 2), (cx + w / 2, cz - h / 2), (cx + w / 2, cz + h / 2), (cx - w / 2, cz + h / 2)]
    for (a, b), (c, d) in zip(q, q[1:] + q[:1]): cyl((a + c) / 2, y, (b + d) / 2, r, math.hypot(c - a, d - b), m, rot=lying if abs(d - b) < 1e-6 else (0, 0, 0), v=16)
    for a, b in q: sph(a, y, b, r, m, seg=12)

def upright(face, lip, dark):
    """What every upright shares: a dark gap at the board, the groove the timer and the race run in, a lip, then the face."""
    box(E - .03, .25, 0, .06, .3, 11.2, dark, 0); box(E - .125, .3, 0, .15, .2, 11.2, dark, 0); box(E - .215, -.02, 0, .035, .3, 11.2, lip, .012)
    if face: box(E - .235 - (JW - .235) / 2, .12, 0, JW - .235, .4, 11.2, face, .03)
    return E - .235, E - JW     # the face's two edges

def rails(face, lip, dark):
    for s in (-1, 1):
        z = s * (BH / 2 + RT / 2); x = E + RX / 2 - .1
        box(x, .3, z, RX + .6, .3, RT + .02, dark, 0); box(x, .02, z + s * .035, RX + .6, .3, RT - .05, face, .02); cyl(x, -.13, s * (BH / 2 + .055), .018, RX + .6, lip, rot=lying, v=16)

def arms(m, knuckle, zs=(-2.3, 2.3), r=.055):
    """Two brackets that reach from the side board behind the upright."""
    for z in zs:
        x0 = P + PW / 2 + .1; cyl(x0 + .45, .35, PZ + z, r, 1.1, m, rot=lying, v=24)
        cyl(x0 + .16, .2, PZ + z, .1, .16, knuckle, .02, lying); box(x0 + .02, .2, PZ + z, .1, .2, .42, knuckle, .03)

def rosette(x, y, z, r, a, b):
    cyl(x, y, z, r, .06, a, .015, flat); torus(x, y - .03, z, r * .72, r * .11, b, flat, v=40); sph(x, y - .03, z, r * .34, b, (1, .7, 1), 20)

# ---- the three families -------------------------------------------------------------------------------------------------------
def study(s):
    """Word, Number, Pattern and Logic: an instrument-maker's frame. A reeded pilaster, collars, corner roundels."""
    f, pn, mt, dk, bk = s["face"], s["panel"], s["metal"], s["dark"], s["back"]
    a, b = upright(f, mt, dk); rails(f, mt, dk); c = (a + b) / 2 - .02; w = a - b
    box(c, -.09, 0, w - .1, .06, 11.2, pn, .01)
    for i in (-1, 0, 1): cyl(c + i * .082, -.11, 0, .03, 11.2, f, v=20)
    for z in (4.86, 0, -4.86):
        box(c, -.12, z, w + .06, .24, .62, f, .035); rosette(c, -.27, z, .13, mt, mt)
        for q in (-1, 1): box(c, -.13, z + q * .36, w + .1, .28, .05, mt, .015)
    box(P, .25, PZ, PW + .1, .1, PH + .1, bk, 0)
    ring(P, PZ, PW, PH, .2, .06, .34, f, .045); ring(P, PZ, PW + .4, PH + .4, .055, .12, .3, pn, .02); bead(P, PZ, PW + .03, PH + .03, .024, -.12, mt); bead(P, PZ, PW + .4, PH + .4, .02, -.05, mt)
    for x in (-1, 1):
        for z in (-1, 1): box(P + x * (PW / 2 + .1), .02, PZ + z * (PH / 2 + .1), .29, .36, .29, f, .03); rosette(P + x * (PW / 2 + .1), -.19, PZ + z * (PH / 2 + .1), .09, mt, mt)
    box(P, -.02, PZ + PH / 2 + .27, PW + .62, .5, .09, f, .025); box(P, -.04, PZ + PH / 2 + .325, PW + .7, .55, .03, mt, .01); box(P, -.02, PZ - PH / 2 - .27, PW + .62, .5, .09, f, .025)
    arms(mt, mt); s["crest"](PZ + PH / 2 + .34, s)

def cabinet(s):
    """Retro, Action, Speed and Attention: an arcade cabinet's cheeks, edged with one lit tube."""
    f, pn, mt, dk, bk, gl = s["face"], s["panel"], s["metal"], s["dark"], s["back"], s["glow"]
    a, b = upright(None, mt, dk); rails(f, mt, dk)
    out = [(b, -6), (b, -3.5), (b + .14, -3.1), (b + .14, 2.9), (b - .06, 3.5), (b - .06, 6)]
    poly([(a, -6), (a, 6)] + out[::-1], -.08, .3, f, .03)
    q = [(x + .075, z) for x, z in out]
    for (x0, z0), (x1, z1) in zip(q, q[1:]):
        v = Vector((x1 - x0, 0, z1 - z0)); o = cyl((x0 + x1) / 2, -.1, (z0 + z1) / 2, .024, v.length, gl, v=16); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = v.to_track_quat("Z", "Y")
    for x, z in q: sph(x, -.1, z, .024, gl, seg=12)
    for i in range(12): box(a - .1, -.09, -1.1 + i * .2, .13, .04, .07, dk, .01)
    for z in (4.6, -4.6): cyl(a - .12, -.1, z, .055, .05, mt, .01, flat, 24)
    k = .16; w, h = PW / 2 + .2, PH / 2 + .2
    pts = lambda g: [(P + x, PZ + z) for x, z in ((-w - g + k, -h - g), (w + g - k, -h - g), (w + g, -h - g + k), (w + g, h + g - k), (w + g - k, h + g), (-w - g + k, h + g), (-w - g, h + g - k), (-w - g, -h - g + k))]
    poly(pts(0.0), 0, .3, f, .03); box(P, -.02, PZ, PW + .04, .06, PH + .04, bk, .02)
    c = pts(-.085)
    for (x0, z0), (x1, z1) in zip(c, c[1:] + c[:1]):
        v = Vector((x1 - x0, 0, z1 - z0)); o = cyl((x0 + x1) / 2, -.03, (z0 + z1) / 2, .022, v.length, gl, v=16); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = v.to_track_quat("Z", "Y"); sph(x0, -.03, z0, .022, gl, seg=12)
    z = PZ + h                                                                    # a marquee hood and a plinth
    poly([(P - w - .02, z - .06), (P - w - .34, z + .34), (P - w - .34, z + .56), (P + w + .34, z + .56), (P + w + .34, z + .34), (P + w + .02, z - .06)], -.2, .3, f, .04)
    cyl(P, -.22, z + .44, .024, 2 * w + .5, gl, rot=lying, v=16)
    for i in range(15): box(P - 1.4 + i * .2, -.215, z + .19, .1, .03, .12, dk, .01)
    poly([(P - w - .02, PZ - h + .08), (P - w - .2, PZ - h - .16), (P + w + .2, PZ - h - .16), (P + w + .02, PZ - h + .08)], -.14, .3, f, .03)
    arms(mt, f, r=.07); s["crest"](PZ + PH / 2 + .34, s)

def club(s):
    """Sports, Cards & Board and Strategy: club-room joinery. Raised panels, metal straps, a lamp over each board."""
    f, pn, mt, dk, bk = s["face"], s["panel"], s["metal"], s["dark"], s["back"]
    a, b = upright(f, mt, dk); rails(f, mt, dk); c = (a + b) / 2; w = a - b
    for z, h in ((3.48, 3.1), (0, 3.1), (-3.48, 3.1)): box(c, -.1, z, w - .12, .05, h, dk, .01); box(c, -.13, z, w - .19, .08, h - .08, pn, .035)
    for z in (1.74, -1.74, 5.2, -5.2): box(c, -.12, z, w + .03, .16, .22, mt, .075); [sph(c + q * .1, -.205, z, .024, dk, (1, .5, 1), 12) for q in (-1, 1)]
    box(P, .25, PZ, PW + .1, .1, PH + .1, bk, 0)
    ring(P, PZ, PW, PH, .13, 0, .3, pn, .05); ring(P, PZ, PW + .26, PH + .26, .13, .08, .4, f, .05); bead(P, PZ, PW + .02, PH + .02, .02, -.14, mt)
    for x in (-1, 1):
        for z in (-1, 1): box(P + x * (PW / 2 + .14), -.16, PZ + z * (PH / 2 + .14), .36, .16, .36, mt, .075); sph(P + x * (PW / 2 + .14), -.25, PZ + z * (PH / 2 + .14), .05, dk, (1, .5, 1), 16)
    box(P, -.1, PZ - PH / 2 - .32, PW + .4, .5, .08, f, .03); arms(mt, mt); s["crest"](PZ + PH / 2 + .28, s)

# ---- two heroes, each its own model -------------------------------------------------------------------------------------------
def gate(s):
    """Moon Climb: a red-lacquer gate taller than the window, with a small tiled roof over each board."""
    f, pn, mt, dk, bk, st, tl = (s[k] for k in ("face", "panel", "metal", "dark", "back", "stone", "tile"))
    a, b = upright(None, mt, dk); rails(f, mt, dk); r = .29; c = a - r + .02
    cyl(c, .2, 0, r, 11.4, f, 0, v=64)
    for z in (4.95, 4.8, 1.02, -1.02, -4.0, -4.12): torus(c, .2, z, r + .012, .032, mt, v=64)
    cyl(c, .2, 0, r + .015, 1.9, pn, .02, v=64); cyl(c, .2, -5.0, r + .1, .9, st, .05, v=64); cyl(c, .2, -4.5, r + .04, .14, st, .03, v=64)
    box(P, .25, PZ, PW + .1, .1, PH + .1, bk, 0); ring(P, PZ, PW, PH, .17, .02, .32, f, .045); bead(P, PZ, PW + .02, PH + .02, .022, -.15, mt)
    for x in (-1, 1):
        for z in (-1, 1): box(P + x * (PW / 2 + .085), -.14, PZ + z * (PH / 2 + .085), .25, .12, .25, mt, .055)
    zt = PZ + PH / 2 + .3; hw = PW / 2 + .55; N = 19; lift = lambda u: .34 * abs(u) ** 2.6
    box(P, .05, zt + .03, PW + .5, .4, .13, f, .03)
    for i in range(N):
        u = -1 + 2 * (i + .5) / N; x = P + u * hw; z = zt + .2 + lift(u)
        cyl(x, -.2, z + .13, hw / N * .84, 1.1, tl, rot=(math.radians(58), 0, 0), v=20); cyl(x, -.68, z - .16, hw / N * .86, .05, mt, rot=(math.radians(58), 0, 0), v=20)
    tube([(P + u * hw, -.55, zt + .12 + lift(u) - .14) for u in [i / 8 - 1 for i in range(17)]], .04, f)
    cyl(P, .1, zt + .56, .1, PW * .8, tl, .03, lying); [sph(P + q * PW * .4, .1, zt + .58, .13, mt, seg=24) for q in (-1, 1)]
    for z in (-2.3, 2.3): box(P + PW / 2 + .55, .3, PZ + z, 1.1, .22, .2, f, .03); box(P + PW / 2 + .26, .28, PZ + z, .07, .27, .25, mt, .02)

def booth(s):
    """Crazy Golf: a fairground booth. Striped posts, steady bulbs on the boards, a scalloped awning over each."""
    f, pn, mt, dk, bk, cr, lt = (s[k] for k in ("face", "panel", "metal", "dark", "back", "cream", "bulb"))
    a, b = upright(None, mt, dk); rails(f, mt, dk); r = .17; c = a - r - .02
    cyl(c, .1, 0, r, 11.4, cr, 0, v=48)
    for k in range(2):                                                           # the candy stripe
        n = 420; tube([(c + (r - .03) * math.cos(i * .22 + k * math.pi), .1 + (r - .03) * math.sin(i * .22 + k * math.pi), -5.7 + 11.4 * i / n) for i in range(0, n + 1, 3)], .055, f)
    for z in (4.95, 0, -4.95): cyl(c, .1, z, r + .06, .34, mt, .03, v=48); cyl(c, .1, z, r + .1, .1, f, .03, v=48)
    box(P, .25, PZ, PW + .1, .1, PH + .1, bk, 0); ring(P, PZ, PW, PH, .24, .06, .3, f, .05); ring(P, PZ, PW + .48, PH + .48, .07, .1, .3, cr, .03); bead(P, PZ, PW + .03, PH + .03, .025, -.12, mt)
    w, h = PW + .24, PH + .24; nx, nz = 8, 17; k = 0
    at = [(-w / 2 + w * i / nx, q * h / 2) for i in range(nx + 1) for q in (-1, 1)] + [(q * w / 2, -h / 2 + h * i / nz) for i in range(1, nz) for q in (-1, 1)]
    for x, z in at: cyl(P + x, -.1, PZ + z, .062, .05, mt, rot=flat, v=20); sph(P + x, -.14, PZ + z, .046, lt, seg=16)
    zt = PZ + PH / 2 + .38; hw = PW / 2 + .5; n = 11
    for i in range(n):
        x = P - hw + 2 * hw * (i + .5) / n; m = f if i % 2 == 0 else cr; q = 2 * hw / n
        box(x, -.3, zt + .5, q * .99, .05, .92, m, .01, (math.radians(-42), 0, 0)); cyl(x, -.66, zt + .06, q / 2 * .99, .05, m, rot=flat, v=40); box(x, -.7, zt + .19, q * .99, .05, .28, m, 0)
    arms(mt, f, r=.06)

# ---- what a family frame wears: one small ornament from a shared box ----------------------------------------------------------
def none(z, s): pass
def arc(z, s):
    m = s["metal"]
    for R, r in ((1.25, .035), (1.02, .018)): tube([(P + R * math.cos(math.pi * i / 24), .1, z + R * .8 * math.sin(math.pi * i / 24)) for i in range(25)], r, m)
    for i in range(37): t = math.pi * i / 36; L = .16 if i % 6 == 0 else .09; box(P + (1.02 + L / 2) * math.cos(t), .1, z + (1.02 + L / 2) * .8 * math.sin(t), L, .025, .018, m, 0, (0, -t, 0))
    box(P, .06, z + .06, 2.7, .3, .1, s["face"], .03); sph(P, 0, z + .24, .14, m); tube([(P, 0, z + .2), (P + .5, 0, z + .83)], .022, m)
def crocks(z, s):
    cr = mat("cr", "#d9cdb4", .3, coat=.5); g = mat("gl", "#2f7d74", .3, coat=.5); bl = mat("bl2", "#4f7fae", .3, coat=.5)
    for x, k, c in ((-1.05, .92, cr), (-.35, .74, g), (.38, .84, bl), (1.08, .7, cr)):
        lathe(P + x, 0, z, [(0, 0), (.22, 0), (.3, .1), (.31, .5 * k), (.23, .72 * k), (.25, .78 * k), (.26, .82 * k), (.05, .93 * k), (.07, 1.0 * k), (0, 1.05 * k)], c); torus(P + x, 0, z + .36 * k, .308, .017, s["metal"], v=40)
def lamp(z, s):
    m = s["metal"]; cyl(P, -.3, z + .5, .17, 2.3, s["shade"], .03, lying); cyl(P, -.34, z + .385, .1, 2.1, s["bulb"], 0, lying)
    for q in (-1, 1): cyl(P + q * 1.18, -.3, z + .5, .18, .07, m, .02, lying); 
    cyl(P, -.05, z + .5, .04, .5, m, rot=flat); cyl(P, .1, z + .25, .045, .55, m); area(P, -.7, z + .3, 55, "#ffd89a", 2.0, (P, .2, PZ + .5), .2)

def skins(n):
    dk = mat("dark", "#05060b", .7)
    brass = lambda: mat("metal", "#b9853c", .27, 1, bump=.25, scale=14, stretch=(1, 1, 4))
    if n == "nucleus":
        sky("#cfc4ff", "#4a3c86", "#120c28", .9); lights("#fff0dc", "#8f7bff")
        return study, dict(face=mat("f", "#251a58", .36, coat=.55, col2="#2c2068", scale=1.4), panel=mat("p", "#171040", .5, coat=.3), metal=brass(), dark=dk, back=mat("b", "#140f33", .8, col2="#171139", scale=1.2), crest=arc)
    if n == "tubes":
        sky("#dcecff", "#45628a", "#0c1522", .9); lights("#fff3e2", "#7fb0ff")
        return study, dict(face=mat("f", "#27415d", .5, col2="#2f4d6d", scale=2.4, stretch=(1, 1, .3), bump=.06), panel=mat("p", "#172a40", .7, col2="#1b314a", scale=2.4, stretch=(1, 1, .3)), metal=mat("metal", "#bd6637", .27, 1), dark=dk, back=mat("b", "#111b29", .85, col2="#142030", scale=2.5), crest=crocks)
    if n == "snake":
        sky("#d8c8ff", "#3c2a6e", "#0b0718", .8); lights("#e4dcff", "#ff7fd8", .9)
        return cabinet, dict(face=mat("f", "#1d1438", .34, coat=.5), panel=mat("p", "#120c26", .6), metal=mat("metal", "#9aa0c4", .2, 1), dark=dk, back=mat("b", "#0f0a20", .7), glow=mat("g", "#0c0420", .4, emit="#7a35ff", power=2.0), crest=none)
    if n == "pool":
        sky("#ffe9c8", "#5a4326", "#140d07", .8); lights("#ffe6c2", "#a8d8b8", .95)
        return club, dict(face=mat("f", "#1b120d", .32, coat=.6, col2="#251811", scale=1.8), panel=mat("p", "#2a1b13", .3, coat=.6, col2="#38241a", scale=1.6, stretch=(3, 1, .25)), metal=brass(), dark=dk, back=mat("b", "#15201b", .92, col2="#18251f", scale=2.6), shade=mat("sh", "#0f7a4c", .25, coat=.8), bulb=mat("bu", "#fff0c8", .5, emit="#ffd690", power=6), crest=lamp)
    if n == "ricochet":
        sky("#cfe0ff", "#3a5288", "#0b1122", .8); lights("#f2f0ff", "#6f98ff", .9)
        return gate, dict(face=mat("f", "#9a1f1b", .34, coat=.5, col2="#84160f", scale=1.6, stretch=(1, 1, .2)), panel=mat("p", "#6f110f", .4, coat=.4), metal=mat("metal", "#c29a48", .28, 1), dark=dk, back=mat("b", "#1c120f", .85, col2="#221612", scale=2.2, stretch=(1, 1, .2)), stone=mat("s", "#5f6c8a", .85, col2="#4d5975", scale=5, bump=.5), tile=mat("t", "#2b3f68", .4, col2="#24365a", scale=5))
    if n == "minigolf":
        sky("#ffe6d0", "#8a5a50", "#2a1420", .8); lights("#ffe9d2", "#ffa87f", .85)
        return booth, dict(face=mat("f", "#8f2320", .42, coat=.3), panel=mat("p", "#1d2a54", .6), metal=mat("metal", "#cf9c42", .3, 1), dark=dk, back=mat("b", "#141c38", .8, col2="#172041", scale=2), cream=mat("c", "#cdbf9f", .5, coat=.2), bulb=mat("bu", "#ffdf9a", .4, emit="#ffc060", power=6))
    # The three families' own dress, for every game without a skin of its own: quiet colours and no ornament from any game.
    if n == "study":
        sky("#dfe6ff", "#4b5a86", "#10162a", .9); lights("#fff1de", "#8fa6ff")
        return study, dict(face=mat("f", "#22304f", .4, coat=.45, col2="#29395d", scale=1.6), panel=mat("p", "#151f38", .55, coat=.2), metal=brass(), dark=dk, back=mat("b", "#101830", .8, col2="#131c38", scale=2), crest=none)
    if n == "cabinet":
        sky("#d2dcff", "#2c3766", "#080b18", .8); lights("#e4ecff", "#6fb4ff", .9)
        return cabinet, dict(face=mat("f", "#161b33", .34, coat=.5), panel=mat("p", "#0f1326", .6), metal=mat("metal", "#9aa6c4", .2, 1), dark=dk, back=mat("b", "#0c1020", .7), glow=mat("g", "#062028", emit="#4fc8e8", power=2.6), crest=none)
    if n == "club":
        sky("#ffe9c8", "#54402c", "#120d0a", .8); lights("#ffe6c2", "#b8c4e8", .95)
        return club, dict(face=mat("f", "#241613", .32, coat=.6, col2="#301d18", scale=1.8), panel=mat("p", "#3a1a1c", .34, coat=.55, col2="#4a2224", scale=1.6, stretch=(3, 1, .25)), metal=brass(), dark=dk, back=mat("b", "#17110f", .8, col2="#1d1512", scale=2), crest=none)
    if n == "bare":                                                              # the family model before a game dresses it
        sky("#e8edf8", "#7b849a", "#1c2130", .9); lights("#ffffff", "#c8d4ff")
        g = lambda k, c, r=.6, m=0: mat(k, c, r, m)
        return study, dict(face=g("f", "#7f889b"), panel=g("p", "#5e667a"), metal=g("metal", "#aab2c4", .4, .6), dark=dk, back=g("b", "#2c3242", .8), crest=none)
    raise SystemExit(n)

if __name__ == "__main__":
    from PIL import Image
    a = sys.argv[1:]; n, out = a[0], a[1]; smp = int(a[2]) if len(a) > 2 else 48; k = float(a[3]) if len(a) > 3 else 1.0
    os.makedirs(out, exist_ok=True); w, h = round(W * 100 * k), round(1080 * k)
    sc = reset(w, h, smp); sc.render.film_transparent = True; fn, s = skins(n); fn(s)
    c = ortho(w, h); c.data.ortho_scale = W; full = f"{out}/{n}-full.png"; save(full); im = Image.open(full); u = 100 * k
    cut = lambda x, y, ww, hh: im.crop(tuple(round(v * u) for v in (x, y, x + ww, y + hh)))
    cut(0, 0, SX, 10.8).save(f"{out}/{n}-side.png"); cut(SX, 0, JX, 10.8).save(f"{out}/{n}-jamb.png")
    cut(SX + JX, 0, RX - .2, RT).save(f"{out}/{n}-rail-t.png"); cut(SX + JX, 10.8 - RT, RX - .2, RT).save(f"{out}/{n}-rail-b.png")
    # in u: where the side board's clear face and its outer edge sit inside side.png
    json.dump({"face": [(P + W / 2 - PW / 2) * 100, (5.4 - PZ - PH / 2) * 100, PW * 100, PH * 100], "side": SX * 100, "jamb": JX * 100, "jw": JW * 100, "rail": RT * 100}, open(f"{out}/kit.json", "w"))
