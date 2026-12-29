"""
The cast of Slipstream: the track riders and the bell judge, as the signed mockup dresses and poses them (copied from
docs/design/mockups-dec-2026/claude/sports/source/blender/people.py on claude/sports-mockups-b-dec22; the bike is
gear.py's). Needs MH_DATA (makehuman/data, CC0 1.0) and TEXDIR (a scratch folder).
"""
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import body as B
import dress as D
import gear as G
import players as P
from dress import M, hexc, mix, step
from players import feet, person, skin_part

TMP = P.TMP
FONT = str(Path(__file__).resolve().parents[3] / "public/fonts/archivo-var-latin.woff2")
v3 = lambda *a: np.array(a, float)
n_ = B.norm
_cache = {}


def text_img(s, size=256):
    im = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, int(size * 0.86))
    f.set_variation_by_axes([800, 100])
    x0, y0, x1, y1 = d.textbbox((0, 0), s, font=f)
    d.text(((size - (x1 - x0)) / 2 - x0, (size - (y1 - y0)) / 2 - y0), s, font=f, fill=255)
    return np.asarray(im) / 255.0


def decal(P, N, ok, im, cx, cy, w, h, front=True):
    """How much of a flat picture lands on each texel, projected from the front or the back (rest pose)."""
    x = P[..., 0] if front else -P[..., 0]
    u = (cx - x) / w + 0.5 if not front else (x * -1 + cx) / w + 0.5
    u = 1 - u if front else 1 - u
    t = (cy - P[..., 1]) / h + 0.5
    s = im.shape[0]
    inside = ok & (u > 0) & (u < 1) & (t > 0) & (t < 1) & ((N[..., 2] > 0.1) if front else (N[..., 2] < -0.1))
    r = np.zeros(P.shape[:2])
    r[inside] = im[(t[inside] * (s - 1)).astype(int), (u[inside] * (s - 1)).astype(int)]
    return r


def limb_coords(p, P, reg):
    """t along each limb segment and the angle-free side measures used by the suit seams."""
    s = np.where(P[..., 0] > 0, 1.0, -1.0)
    Q = P * np.stack([s, np.ones_like(s), np.ones_like(s)], -1)
    R = p.rest["L"]
    f = lambda a, c: ((Q - a) @ (c - a)) / ((c - a) @ (c - a))
    return Q, dict(ua=f(R["sh"], R["el"]), fa=f(R["el"], R["wr"]), th=f(R["hip"], R["knee"]), sh=f(R["knee"], R["ankle"])), R


RIVALS = {"red": ("#D8142E", "#FFFFFF", "1"), "blue": ("#1557D6", "#FFD23A", "2"), "green": ("#0F9D4E", "#FFFFFF", "3"), "purple": ("#6A2BC4", "#F7A8E0", "4"), "white": ("#EEF1F6", "#E5203A", "5")}


# The back's patch in the suit's empty corner: x, y, side (texels of 1024), then half its width and its middle's height (m).
BACK = (690, 700, 320, 0.175, 1.24)


def back_patch(m):
    """Lays the middle of the back flat in the texture's empty corner: the body's own layout is cut down the spine."""
    x0, y0, size, half, mid = BACK
    out = []
    for f, u in zip(m.f, m.uv):
        v = m.rest[f]
        back = np.cross(v[2] - v[0], v[-1] - v[1])[2] < 0
        if back and np.abs(v[:, 0]).max() < half - 0.01 and np.abs(v[:, 1] - mid).max() < half - 0.01:
            u = [((x0 + (0.5 - q[0] / (2 * half)) * size) / 1024, 1 - (y0 + (0.5 - (q[1] - mid) / (2 * half)) * size) / 1024) for q in v]
        out.append(u)
    m.uv = out


def suit_rival(p, key, size=1024):
    path = f"{TMP}/suit-{key}.jpg"
    if os.path.exists(path):
        return path
    main, acc, num = RIVALS[key]
    main, acc, dark = hexc(main), hexc(acc), hexc("#10131C")
    P, N, reg, ok = D.posmap(p, size)
    Q, t, R = limb_coords(p, P, reg)
    x, y = Q[..., 0], Q[..., 1]
    img = np.zeros((size, size, 3)) + main
    leg = np.isin(reg, ["upperleg", "lowerleg", "pelvis"])
    tor = np.isin(reg, ["spine", "clavicle", "shoulder", "pelvis", "neck"])
    img = mix(img, dark, step(1.02, 1.0, y) * (leg | tor))
    img = mix(img, acc, tor * step(0.020, 0.014, np.abs(y - 1.045)))
    img = mix(img, dark, tor * step(0.115, 0.122, x) * step(1.29, 1.27, y))
    img = mix(img, acc, (reg == "upperleg") * step(0.05, 0.04, np.abs(t["th"] - 0.60)))
    img = mix(img, acc, (reg == "upperarm") * step(0.06, 0.045, np.abs(t["ua"] - 0.62)))
    img = mix(img, main, (reg == "lowerarm") * 1.0)
    white = np.array([1.0, 1, 1]) if key != "white" else hexc("#10131C")
    # The number: the back's own flat patch (back_patch), clear of the seam down the spine.
    px, py = np.arange(BACK[0], BACK[0] + BACK[2]), np.arange(BACK[1], BACK[1] + BACK[2])
    X, Y = np.meshgrid(((px + 0.5 - BACK[0]) / BACK[2] - 0.5) * 2 * BACK[3], BACK[4] - ((py + 0.5 - BACK[1]) / BACK[2] - 0.5) * 2 * BACK[3])
    flat = np.zeros((BACK[2], BACK[2], 3)) + main
    flat = mix(flat, dark, step(0.115, 0.122, np.abs(X)) * step(1.29, 1.27, Y))
    im = text_img(num, 512)
    at = lambda q: np.clip(((q / 0.19) + 0.5) * 512, 0, 511).astype(int)
    on = (np.abs(X) < 0.095) & (np.abs(Y - 1.235) < 0.095)
    flat = mix(flat, white, im[at(1.235 - Y), at(X)] * on)
    img[np.ix_(size - 1 - py, px)] = flat  # rows run up the texture
    D.save_tex(img, path, 90)
    return path


def lycra(p, pred, mat, off=0.003):
    """Tight fabric: the body smoothed of its small detail, a hair off the skin."""
    m = D.layer(p, pred, 0, mat, 0)
    n, edge, bn = topo = D.neighbours(m)
    tor = np.clip((m.v[:, 1] - 0.98) / 0.05, 0, 1) * (np.abs(m.v[:, 0]) < 0.2)
    v = D.smooth(m.v, m, 14, 0.5, hold=np.clip(0.12 + tor, 0, 1), topo=topo)
    m.v = v + D.normals(v, m.f) * (off + 0.004 * tor)[:, None] if np.ndim(off) else v + D.normals(v, m.f) * (off + 0.003 * tor[:, None])
    m.rest = m.v.copy()
    return m


def hem(m, where, n=36, r=0.0052):
    """Squares off an opening of a tight garment and binds it with a band: the collar, or a leg's gripper."""
    cnt = {}
    for f in m.f:
        for i, a in enumerate(f):
            e = tuple(sorted((a, f[(i + 1) % len(f)])))
            cnt[e] = cnt.get(e, 0) + 1
    ed = np.array(sorted({i for e, c in cnt.items() if c == 1 for i in e}))
    v = m.v[ed]
    sel = v[:, 1] > 1.44 if where == "neck" else (v[:, 1] < 0.78) & ((v[:, 0] > 0) == (where == "L"))
    sel &= np.abs(v[:, 0]) < 0.4
    ed = ed[sel]
    v = m.v[ed]
    c = v.mean(0)
    a = np.arctan2(v[:, 2] - c[2], v[:, 0] - c[0])
    o = np.argsort(a)
    A, V = a[o], v[o]
    f2 = lambda q, k: np.interp(q, np.r_[A - 2 * np.pi, A, A + 2 * np.pi], np.tile(V[:, k], 3))  # noqa: E731
    pl = np.linalg.lstsq(np.c_[V[:, 0] - c[0], V[:, 2] - c[2], np.ones(len(V))], V[:, 1], rcond=None)[0]
    Q = np.linspace(-np.pi, np.pi, n, endpoint=False)
    P = np.array([[np.mean([f2(q + d, 0) for d in (-0.2, -0.1, 0, 0.1, 0.2)]), 0, np.mean([f2(q + d, 2) for d in (-0.2, -0.1, 0, 0.1, 0.2)])] for q in Q])
    P[:, 1] = c[1] + pl[0] * (P[:, 0] - c[0]) + pl[1] * (P[:, 2] - c[2])
    m.v[ed, 1] = c[1] + pl[0] * (v[:, 0] - c[0]) + pl[1] * (v[:, 2] - c[2])
    m.rest = m.v.copy()
    out = P - np.array([c[0], 0, c[2]]) * [1, 0, 1]
    out[:, 1] = 0
    P = P + out / np.linalg.norm(out, axis=1)[:, None] * 0.002
    t = G.tube(P, r, "trim", 10, closed=True, ell=((0, 1, 0), 2.0))
    near = [int(ed[np.argmin(np.linalg.norm(m.v[ed] - q, axis=1))]) for q in np.repeat(P, 10, 0)]
    return M(t.v, t.f, None, m.w[near], "trim")


def waistband(s, y, h):
    """A belt drawn round the trousers' own waist."""
    sel = np.abs(s.v[:, 1] - y) < 0.022
    q, th = s.v[sel], np.arctan2(s.v[sel][:, 2], s.v[sel][:, 0])
    n, v, w = 48, [], []
    for lv in (-1, 1):
        for i in range(n):
            a = 2 * np.pi * i / n
            d = np.abs((th - a + np.pi) % (2 * np.pi) - np.pi)
            k = np.argsort(d)[:6]
            rad = np.hypot(q[k][:, 0], q[k][:, 2]).max() + 0.007
            v.append([rad * np.cos(a), y + lv * h, rad * np.sin(a)])
            w.append(s.w[sel][k[0]])
    f = [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)]
    return M(np.array(v), f, None, np.array(w), "belt")


def ride(phase, kind="drops"):
    _, ped = None, None
    g = G.BIKE
    a = np.radians(phase)
    P = {}
    lift = 0.0
    if kind == "sprint":
        P.update(pelvis=v3(0.0, 1.16, 0.10), hips=(0, 52, 0), chest=(0, 66, 0), head=(0, 10, 0))
    elif kind == "aloft":
        P.update(pelvis=v3(0, 1.052, -0.15), hips=(0, 4, 0), chest=(0, -8, 0), head=(0, -14, 0))
    elif kind == "sit":
        P.update(pelvis=v3(0, 1.052, -0.15), hips=(0, 18, 0), chest=(0, 26, 0), head=(0, 44, 0))
    else:
        P.update(pelvis=v3(0, 1.055, -0.13), hips=(0, 56, 0), chest=(0, 76, 0), head=(0, 14, 0))
    for s, sx, off in (("L", 1, 0), ("R", -1, 180)):
        q = np.radians(phase + off)
        pd = np.array(g["bb"]) + v3(0.12 * sx, np.sin(-q) * g["crank"], np.cos(q) * g["crank"])
        toe = 16 + 10 * np.sin(q)
        R = B.rot(0, toe, 0)
        P["foot" + s] = pd + R @ v3(0, 0.098, -0.125)
        P["footrot" + s] = (0, toe, 0)
        P["knee" + s] = v3(0.02 * sx, 0.3, 1)
        if kind in ("drops", "sprint"):
            bar = v3(0.19 * sx, 0.705, 0.545)
            w, pl = grip(bar, v3(0, 0.02, 1), v3(-0.18 * sx, -0.55, 0.45) if False else v3(-0.05 * sx, -1, 0.0), 1 if s == "L" else -1)
            w = bar + v3(0.03 * sx, 0.075, -0.045)
            P["hand" + s] = w
            P["palm" + s] = (v3(-0.10 * sx, -0.62, 0.75), v3(-1 * sx, -0.15, -0.1))
            P["curl" + s] = 0.95
            P["elbow" + s] = v3(0.75 * sx, 0.1, -0.7)
        elif kind == "sit":
            P["hand" + s] = v3(0.10 * sx, 0.86, 0.50)
            P["palm" + s] = (v3(0, -0.35, 1), v3(0, -1, -0.3))
            P["curl" + s] = 0.7
            P["elbow" + s] = v3(0.7 * sx, -0.3, -0.7)
    if kind == "aloft":
        P.update(handL=v3(0.52, 2.02, 0.02), handR=v3(-0.52, 2.02, 0.02), elbowL=v3(0.6, -0.4, -0.6), elbowR=v3(-0.6, -0.4, -0.6), palmL=((0.35, 1, 0.1), (0, 0, 1)), palmR=((-0.35, 1, 0.1), (0, 0, 1)), curlL=0.12, curlR=0.12)
    return P


def grip(point, along, f, palm_sign):
    """A hand closed round a bar at `point` running `along`; f: wrist to knuckles. Returns (wrist, palm frame)."""
    d = n_(along)
    f = np.asarray(f, float)
    f = n_(f - d * (f @ d))
    p = n_(np.cross(d, f)) * palm_sign
    return np.asarray(point, float) - f * 0.088 - p * 0.026, (f, p)


def rider(look=5, height=1.80):
    """A track rider's parts on the body, unposed: skinsuit, skin, gloves, socks, bound hems, shoes, helmet. → (person, parts)"""
    p = person(look, height, 0.75)
    t = lambda c, s_, a, b: D.limb_t(p, c, p.rest[s_][a], p.rest[s_][b])
    body = lycra(p, lambda r, c, s_: r in ("spine", "clavicle", "shoulder", "pelvis", "upperarm", "upperleg") and not (r == "upperleg" and c[1] < 0.68) or (r == "lowerarm" and t(c, s_, "el", "wr") < 0.86) or (r == "neck" and c[1] < 1.535), "suit")
    trims = [hem(body, q) for q in ("neck", "L", "R")]
    cover = lambda r, c, s_: (r in ("spine", "clavicle", "shoulder", "pelvis", "upperarm", "neck") and c[1] < 1.505) or (r == "upperleg" and c[1] > 0.672) or r == "hand" or (r == "lowerarm" and t(c, s_, "el", "wr") < 0.8) or (r in ("foot", "lowerleg") and c[1] < 0.13)
    sk, _ = skin_part(p, look, cover, "sl")
    gl = D.layer(p, lambda r, c, s_: r == "hand" or (r == "lowerarm" and t(c, s_, "el", "wr") > 0.84), 0.003, "glove", 1)
    sock = D.layer(p, lambda r, c, s_: r in ("foot", "lowerleg") and c[1] < 0.20, 0.003, "sock", 1)
    return p, [body, sk, gl, sock] + trims + feet(p) + G.aero_helmet(p)


def judge(look=2, height=1.80):
    """The bell judge at the riders' standard: a tucked polo, pressed trousers with a belt, shoes, a full head of hair. → (person, parts)"""
    p = person(look, height)
    hh = p.height / 1.82
    j = D.jersey(p, 0.012, 1.062, 0.62)
    s = D.bottoms(p, 0.088, 1.095, 0.014, 0.06, mat="pants", taper=0.03)
    topy = 1.505 * hh

    def cover(r, c, s_):
        R = p.rest[s_]
        if r in ("spine", "clavicle", "shoulder", "pelvis"):
            return c[1] < topy - 0.05
        if r == "upperarm":
            return D.limb_t(p, c, R["sh"], R["el"]) < 0.40
        return r in ("upperleg", "lowerleg", "foot")

    sk, _ = skin_part(p, look, cover, "judge")
    collar = D.layer(p, lambda r, c, s_: r in ("spine", "neck", "head", "clavicle") and topy - 0.012 < c[1] < topy + 0.030, 0.011, "trim", 2)
    return p, [j, s, sk, collar, waistband(s, 1.068, 0.021)] + feet(p) + D.hair(p, P.LOOKS[look]["style"])


JUDGE = dict(pelvis=v3(0, 0.95, 0), hips=(0, 0, -2), chest=(-4, -5, 4), head=(-4, 2, 0), footL=v3(0.17, 0.078, 0.05), footR=v3(-0.15, 0.078, -0.05), footrotL=(16, 0, 0), footrotR=(-14, 0, 0), handR=v3(-0.30, 2.08, 0.10), elbowR=v3(-1, 0, 0), palmR=((-0.05, 1, 0.05), (0.1, 0, 1)), handL=v3(0.24, 1.04, 0.05), elbowL=v3(1, 0.1, -0.35), palmL=((-0.7, -0.35, 0.5), (-0.6, 0.2, -0.6)), curlR=0.12, curlL=0.7)
