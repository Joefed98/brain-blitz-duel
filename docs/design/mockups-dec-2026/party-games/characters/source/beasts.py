"""Direction B, the beasts: heavyweights with a real animal's head on a wrestler's body. Fur or hide is the owner's colour; the trunks are their card art, the big belt their frame."""
from fig import *
from sculpt import *
from mascot import CAST, ALL, FOUR, FOCUS
ME = os.path.abspath(__file__)
BODY = dict(thigh=.335, shin=.30, ank=.115, hipw=.155, hipz=.05, low=.130, mid=.310, neck=(.085, 0, .215), nl=.035, hoff=(.085, 0, .070), shw=.340, shx=-.01, shz=.120, upper=.350, fore=.330)
# jaw: how far it drops, degrees; lids and brow as for the people
EXPR = {"calm": (1, (30, -26), 0), "grin": (10, (30, -20), 0), "smug": (2, (16, -20), .45), "happy": (18, (34, -12), -.25), "fierce": (8, (22, -20), .8), "roar": (31, (22, -20), .85), "shout": (24, (32, -26), .3), "shock": (19, (52, -42), -.5), "scream": (36, (52, -40), -.7), "worry": (5, (40, -32), -.9)}
# muzzle: from, to (x, z), radii, width; where the mouth line runs; the eye; the skull
SP = {
 "bear": dict(m=((.05, -.035), (.205, -.058), .092, .062, 1.12), cut=-.078, eye=(.128, .066, .042, .0345), skull=(.150, .158, .140), hide="fur", foot="paw", nose=(.262, -.030, .030, .040)),
 "bull": dict(m=((.05, -.030), (.225, -.085), .100, .078, 1.14), cut=-.110, eye=(.118, .096, .036, .034), skull=(.148, .150, .138), hide="fur", foot="hoof", nose=(.288, -.062, .018, .062)),
 "croc": dict(m=((.04, -.035), (.360, -.052), .086, .056, 1.30), cut=-.062, eye=(.070, .078, .082, .037), skull=(.140, .150, .105), hide="hide", foot="claw", nose=(.405, -.012, .012, .030)),
 "ram": dict(m=((.05, -.030), (.215, -.090), .088, .058, .98), cut=-.108, eye=(.116, .088, .038, .034), skull=(.140, .138, .142), hide="fur", foot="hoof", nose=(.265, -.072, .016, .032)),
 "wolf": dict(m=((.05, -.030), (.262, -.052), .086, .044, .98), cut=-.066, eye=(.124, .062, .048, .034), skull=(.142, .146, .132), hide="fur", foot="paw", nose=(.304, -.034, .024, .028)),
 "rhino": dict(m=((.05, -.040), (.255, -.088), .104, .076, 1.05), cut=-.122, eye=(.124, .098, .026, .032), skull=(.146, .148, .136), hide="hide", foot="hoof", nose=(.322, -.084, .012, .040)),
 "gorilla": dict(m=((.05, -.045), (.128, -.066), .100, .084, 1.10), cut=-.092, eye=(.128, .052, .036, .032), skull=(.142, .142, .140), hide="fur", foot="paw", nose=(.196, -.030, .022, .048)),
 "lion": dict(m=((.05, -.035), (.190, -.056), .096, .066, 1.16), cut=-.082, eye=(.130, .064, .044, .035), skull=(.146, .150, .136), hide="fur", foot="paw", nose=(.246, -.024, .026, .042))}
OPEN = lambda P, a, h: (P - A(*h)) @ rot(0, a, 0)
HINGE = (.015, 0, -.070)
def muzz(q, m, zc, up=True):
    (x0, z0), (x1, z1), r0, r1, w = m; p = np.stack([q[..., 0], q[..., 1] / w, q[..., 2]], -1); return cone(p, A(x0, 0, z0), A(x1, 0, z1), r0, r1) * min(1, w)
def headf(q, sp, ex):
    S = SP[sp]; jaw, lid, sl = EXPR[ex]; a = np.stack([q[..., 0], np.abs(q[..., 1]), q[..., 2]], -1); m, zc = S["m"], S["cut"]; tilt = (m[1][1] - m[0][1]) / (m[1][0] - m[0][0]) * .35; line = zc + tilt * (q[..., 0] - .1)
    d = ell(q, (0, 0, .040), S["skull"]); mu = muzz(q, m, zc)
    if sp in ("bear", "wolf", "lion"): mu = smin(mu, ell(a, (m[1][0] - .005, .030, m[1][1] - .004), (.046, .036, .038)), .018)
    if sp == "bull" or sp == "rhino": mu = smin(mu, ell(q, (m[1][0] + .010, 0, m[1][1]), (.064, .096 if sp == "bull" else .082, .062)), .03)
    if sp == "croc": mu = smin(mu, ell(q, (.355, 0, -.020), (.055, .064, .036)), .03) + .006 * np.sin(q[..., 0] * 46) * np.clip(a[..., 1] * 20 - .6, 0, 1)
    mu = smax(mu, line - q[..., 2], .010); d = smin(d, mu, .045)
    if sp in ("bear", "wolf", "lion"): d = smin(d, ell(a, (.030, .112, -.020), (.075, .052, .082)), .04)
    if sp == "gorilla": d = smin(d, ell(q, (-.045, 0, .130), (.120, .085, .110)), .06); d = smin(d, cone(a, A(.142, 0, .072), A(.095, .100, .066), .034, .026), .022)
    elif sp == "croc": d = smin(d, cone(a, A(.02, .076, .068), A(.074, .078, .092), .046, .040), .022)
    else: d = smin(d, cone(a, A(.120, .018, .080), A(.085, .108, .078 if sp not in ("bull", "ram", "rhino") else .070), .026, .022), .024)
    if sp == "rhino": d = d - .006 * np.sin(q[..., 0] * 70 + q[..., 2] * 40) * np.clip(-q[..., 0] * 12 + .8, 0, 1)
    E = S["eye"]; d = smax(d, -ell(a, (E[0] + .034, E[1], E[2]), (.036, E[3] * 1.15, E[3] * .95)), .016)
    # the jaw, hinged under the ears
    p = OPEN(q, jaw, HINGE); (x0, z0), (x1, z1), r0, r1, w = m; k = np.stack([p[..., 0], p[..., 1] / w, p[..., 2]], -1); jl = x1 - .030 - (.02 if sp == "bull" else 0); j = cone(k, A(.02, 0, -.030), A(jl, 0, z1 - HINGE[2] - .022), r0 * .82, r1 * .82); lj = line - HINGE[2]; j = smax(j, p[..., 2] - (zc - HINGE[2] + tilt * (p[..., 0] - .085)) + .004, .009); j = smax(j, -(p[..., 0] + .01), .02)
    d = np.where(q[..., 0] < .05, smin(d, j, .030), np.minimum(d, j)) if jaw < 3 else smin(d, j, .012 + .02 * np.clip((.06 - q[..., 0]) / .05, 0, 1))
    s = a - A(*E[:3]); r = np.sqrt((s ** 2).sum(-1)); tu, tl = (math.radians(t) for t in lid); z = s[..., 2] - s[..., 1] * sl * .28; R = E[3]
    d = smin(d, smax(r - R - .008, -(z * math.cos(tu) - s[..., 0] * math.sin(tu)), .003), .010); d = smin(d, smax(r - R - .007, z * math.cos(tl) - s[..., 0] * math.sin(tl), .003), .010)
    n = S["nose"]; 
    if sp in ("bull", "rhino", "ram", "croc"): d = smax(d, -ell(a, (n[0] + .006, n[3] * .62, n[1] + .002), (.018, .015, .013)), .008)
    if sp == "gorilla": d = smin(d, ell(a, (n[0] - .010, .026, n[1]), (.026, .030, .022)), .012); d = smax(d, -ell(a, (n[0] + .014, .024, n[1] - .004), (.014, .012, .010)), .005)
    if sp in ("bear", "wolf", "lion"):
        d = smin(d, cone(q, A(.120, 0, .062), A(m[1][0] - .01, 0, m[1][1] + m[3] * .86), .030, .026), .022); d = d + .0045 * np.clip((sl - .3) * 1.6, 0, 1) * np.sin((q[..., 0] + .3 * a[..., 1]) * 170) * np.exp(-((q[..., 0] - .150) / .032) ** 2) * (q[..., 2] > -.03); d = d + .006 * np.exp(-((a[..., 1] - .0) / .004) ** 2) * (q[..., 0] > m[1][0] + .02) * (q[..., 2] < n[1]) * (q[..., 2] > line)
    if sp in ("bull", "rhino", "ram"): d = d + .004 * np.sin(q[..., 0] * 95 + 2 * a[..., 1] * 30) * np.exp(-((q[..., 2] - .035) / .04) ** 2) * np.clip((q[..., 0] - .10) * 20, 0, 1) * np.exp(-((q[..., 0] - .17) / .05) ** 2)
    if sp == "gorilla": d = d + .005 * np.sin(np.hypot(a[..., 1], q[..., 2] + .030) * 190) * np.exp(-((np.hypot(a[..., 1], q[..., 2] + .03) - .07) / .02) ** 2) * (q[..., 0] > .1)
    d = d + .005 * np.exp(-((q[..., 1] / .006) ** 2)) * np.clip((q[..., 2] - .06) * 30, 0, 1) * (q[..., 0] > .05) * (sl > .3)
    # neck stump, so head and body meet
    d = smin(d, cone(q, A(-.03, 0, -.01), A(-.10, 0, -.14), .125, .135), .05)
    if sp in ("bear",): d = smin(d, smax(ell(a, (-.030, .118, .150), (.028, .052, .052)), -ell(a, (.000, .120, .152), (.020, .034, .034)), .008), .012)
    if sp == "wolf": b = a * A(2.1, 1, 1); e = cone(b, A(-.080, .078, .120), A(-.100, .118, .300), .056, .005) * .6; d = smin(d, smax(e, -cone(b, A(-.018, .082, .130), A(-.040, .114, .275), .038, .003) * .6, .006), .016)
    if sp == "lion": d = smin(d, smax(ell(a, (-.010, .120, .140), (.026, .044, .044)), -ell(a, (.016, .122, .142), (.018, .028, .028)), .008), .012)
    if sp in ("bull", "ram"): e = ell(a, (-.040, .195 if sp == "bull" else .178, .020), (.022, .075, .036), rot(0, 0, -12)); d = smin(d, smax(e, -ell(a, (-.018, .200 if sp == "bull" else .182, .020), (.014, .054, .022), rot(0, 0, -12)), .006), .014)
    if sp == "rhino": e = cone(a, A(-.060, .092, .130), A(-.070, .120, .215), .036, .026); d = smin(d, smax(e, -cone(a, A(-.030, .100, .160), A(-.045, .124, .225), .016, .016), .006), .012)
    if sp == "gorilla": d = smin(d, smax(ell(a, (-.010, .146, .020), (.020, .026, .036)), -ell(a, (.006, .152, .020), (.012, .014, .022)), .005), .008)
    return d
def paintf(v, n, sp, ex):
    """Mouth, muzzle, inside of the ears: colour names a corner; the alpha is how much."""
    S = SP[sp]; jaw = EXPR[ex][0]; m, zc = S["m"], S["cut"]; tilt = (m[1][1] - m[0][1]) / (m[1][0] - m[0][0]) * .35; line = zc + tilt * (v[:, 0] - .1); p = OPEN(v, jaw, HINGE); pn = n @ rot(0, jaw, 0); lj = zc - HINGE[2] + tilt * (p[:, 0] - .085) - .004; y = np.abs(v[:, 1])
    up = (np.abs(v[:, 2] - line) < .010) & (n[:, 2] < -.55) & (v[:, 0] > .02); lo = (np.abs(p[:, 2] - lj) < .010) & (pn[:, 2] > .55) & (p[:, 0] > .0); hinge = (jaw > 3) & (v[:, 0] < .10) & (v[:, 0] > .0) & (v[:, 2] < line + .004) & (p[:, 2] > lj - .004) & (y < .09); inside = (up | lo | hinge) & (jaw >= 3)
    lip = np.clip((.011 - np.abs(v[:, 2] - line)) / .004, 0, 1) * (v[:, 0] > .05); light = np.zeros(len(v)); (x0, z0), (x1, z1), r0, r1, w = m
    if sp in ("bear", "wolf", "lion", "ram"): light = np.clip((v[:, 0] - .110 - .5 * np.clip(v[:, 2] - .0, 0, 1) - .25 * np.clip(y - .03, 0, 1)) / .02, 0, 1)
    if sp == "bull": light = np.clip((v[:, 0] - .205) / .03, 0, 1)
    if sp == "gorilla": light = np.clip((.118 - np.hypot(y / .92, (v[:, 2] - .000) * .95)) / .010, 0, 1) * (v[:, 0] > .07)
    if sp == "croc": light = np.clip((line - .012 - v[:, 2]) / .01, 0, 1)
    return light, np.maximum(lip * .8, 0) * (~inside), inside
def horns(P, sp):
    a = np.stack([P[..., 0], np.abs(P[..., 1]), P[..., 2]], -1)
    if sp == "bull": L = curve([A(-.030, .095, .118), A(-.030, .210, .140), A(.010, .290, .200), A(.060, .300, .300)], 7); return chain(a, L, lerp((.050, .044, .032, .006), len(L)), .004)
    if sp == "ram":
        L = [A(-.045 - .015 * i / 26 + .105 * math.sin(t) * (1 - .45 * i / 26), .085 + .115 * i / 26, .070 + .105 * math.cos(t) * (1 - .45 * i / 26)) for i, t in enumerate(np.linspace(-.1, -5.6, 27))]; return chain(a, L, lerp((.052, .050, .040, .026, .008), 27), .003) + .0030 * np.sin(np.arctan2(a[..., 2] - .06, a[..., 0] + .05) * 26)
    if sp == "rhino": L = curve([A(.262, 0, -.030), A(.300, 0, .070), A(.300, 0, .160), A(.270, 0, .235)], 5); M = curve([A(.180, 0, .020), A(.196, 0, .080), A(.186, 0, .118)], 4); return np.minimum(chain(P, L, lerp((.054, .040, .026, .006), len(L)), .004), chain(P, M, lerp((.034, .022, .005), len(M)), .004))
    if sp == "croc":
        d = 9
        for i in range(4): d = np.minimum(d, ell(a, (-.02 - .05 * i, .030, .130 - .022 * i - .010 * i * i), (.026, .013, .026)))
        return d
def tuft(P, sp):
    """Mane, forelock, ruff: thick sculpted locks."""
    d = None; r = np.random.default_rng(3); add = lambda d, e, k=.014: e if d is None else smin(d, e, k)
    if sp == "lion":
        for ring, (n, r0, r1, x0, x1) in enumerate(((15, .135, .215, .035, -.015), (17, .150, .275, -.040, -.085), (15, .130, .285, -.110, -.175))):
            for i in range(n):
                t = (i + .5 * ring) * tau / n; j = r.uniform(.88, 1.12); u, w = math.sin(t), math.cos(t); g = 1.18 if w < -.2 else 1; L = curve([A(x0, u * r0 * .8, .030 + w * r0 * .85), A(x0 + .012, u * (r0 + r1) * .52, .030 + w * (r0 + r1) * .54 * g), A(x1, u * r1 * j, .020 + w * r1 * j * g - .03)], 4); d = add(d, chain(P, L, lerp((.036, .046, .010), len(L)), .01), .012)
        return d + .0035 * np.sin(np.arctan2(P[..., 1], P[..., 2] - .03) * 70 + 5 * np.sin(P[..., 0] * 40))
    if sp == "bull" or sp == "bear":
        n = 7 if sp == "bull" else 0
        for i in range(n): y = (-1 + 2 * i / 6) * .055; L = curve([A(-.030, y * .7, .172), A(.075, y, .180 - abs(y)), A(.136 + r.uniform(-.01, .01), y * 1.3, .105 + r.uniform(-.015, .015))], 4); d = add(d, chain(P, L, lerp((.024, .028, .007), len(L)), .008), .008)
        return d + .002 * np.sin(P[..., 1] * 260) if d is not None else None
    if sp == "ram":
        for i in range(46): t, u = r.uniform(-math.pi, math.pi), r.uniform(.35, 1); c = A(-.020 + .125 * math.cos(t) * math.sqrt(1 - u * u * .8), .105 * math.sin(t), .060 + .125 * u); d = add(d, ell(P, c, (.030, .030, .030)), .006) if c[0] < .085 or c[2] > .12 else d
        return d
    if sp == "wolf":
        for s in (1, -1):
            for i in range(6): z = .035 - i * .032; L = curve([A(.030, s * .118, z + .01), A(-.010, s * .165, z - .015), A(-.055, s * (.215 - .012 * i), z - .055)], 4); d = add(d, chain(P, L, lerp((.034, .034, .006), len(L)), .01), .012)
        return d + .0025 * np.sin(P[..., 2] * 190 + P[..., 0] * 90)
def headparts(sp, ex, st):
    lo, hi = (-.27, -.30, -.30), (.45, .30, .32); o = {}; o["skin"] = mesh(lambda P: headf(P, sp, ex), lo, hi, st); v, f, n = o["skin"]; o["light"], o["lip"], o["inside"] = paintf(v, n, sp, ex)
    E = SP[sp]["eye"]; X = np.linspace(.30, .02, 400); jaw, lid, sl = EXPR[ex]; pts = []
    for dy, dz in ((-.036, .050 - .022 * sl), (-.014, .058 - .008 * sl), (.014, .058 + .004 * sl), (.040, .044 + .014 * sl)):
        Q = np.stack([X, np.full(400, E[1] + dy), np.full(400, E[2] + dz)], -1); q = headf(Q, sp, ex); pts.append(Q[np.argmax(q < .002)])
    L = curve(pts, 5); o["brow"] = mesh(lambda P: chain(np.stack([P[..., 0], np.abs(P[..., 1]), P[..., 2]], -1), L, lerp((.0125, .0150, .0125, .0050), len(L)), .004) + .0022 * np.sin(np.abs(P[..., 1]) * 420 + P[..., 2] * 260), (.0, -.2, -.02), (.26, .2, .22), st * .7)
    if sp in ("bull", "ram", "rhino", "croc"): o["horn"] = mesh(lambda P: horns(P, sp), (-.3, -.36, -.2), (.40, .36, .36), st)
    if sp in ("lion", "bull", "ram", "wolf"): o["tuft"] = mesh(lambda P: tuft(P, sp), (-.32, -.40, -.40), (.22, .40, .42), st)
    return o
def head(F, J, p, ex, k, hidec, fuzz):
    sp = p["sp"]; S = SP[sp]; st = .0085 * FINE; key = ("bh", sp, ex, st); o = cached(key, ME, lambda: headparts(sp, ex, st)); R, t = J["Rh"], J["hed"]; jaw, lid, sl = EXPR[ex]; c = p["c"]; pale = lin(mix(c, "#fff3e2", .62))[:3] if sp != "gorilla" else lin(mix(c, "#1c1626", .80))[:3]; n = len(o["light"]); P = np.zeros((n, 4)); P[:, :3] = pale; P[:, 3] = o["light"]; b = o["lip"] > .05; P[b, :3] = lin(mix(c, "#120a14", .82))[:3]; P[b, 3] = o["lip"][b]; b = o["inside"]; P[b] = (.22, .018, .030, 1); so = F.add(solid(key + ("skin",), o["skin"], paint=P), hidec, R, t, k)
    W = lambda x: J["hed"] + R @ (A(*x) * k); JR = rot(0, jaw, 0); jw = lambda x: A(*HINGE) + JR @ A(*x)
    dark = mat("#0e0b12", .28, coat=.8, bump=.3, bs=60); nz = S["nose"]
    if sp in ("bear", "wolf", "lion"): F.add(blob(.9, .85), dark, R, W((nz[0], 0, nz[1])), (nz[2] * k, nz[3] * k, nz[2] * .86 * k)); [F.add(blob(), mat("#000000", .9), R, W((nz[0] + nz[2] * .82, s * nz[3] * .45, nz[1] - .004)), (.010 * k, .010 * k, .008 * k)) for s in (-1, 1)]
    horn = mat("#efe3c4", .34, coat=.4, bump=.5, bs=18, var=.6, vs=6, var2="#6d553a") if sp != "croc" else hidec
    if o.get("brow") and sp != "croc": F.add(solid(key + ("brow",), o["brow"]), mat(mix(c, "#0d0814", .80), .8, sheen=.3), R, t, k)
    if o.get("horn"): F.add(solid(key + ("horn",), o["horn"]), horn, R, t, k)
    if o.get("tuft"): F.add(solid(key + ("tuft",), o["tuft"]), mat(p["c2"] if sp in ("lion", "bull") else mix(c, "#fff6ea", .45), .75, sheen=.5, bump=.9, bs=60, var=.35, vs=9, var2=mix(p["c2"], "#000000", .5) if sp in ("lion", "bull") else mix(c, "#2a2030", .3)), R, t, k)
    tw = mat("#fbf6e8", .16, coat=1); (x0, z0), (x1, z1), r0, r1, w = S["m"]; tilt = (z1 - z0) / (x1 - x0) * .35; ln = lambda x: S["cut"] + tilt * (x - .1); fang = lathe([(0, -1), (.22, -.55), (.42, .2), (.48, 1)], 14); yw = lambda x: (r0 + (r1 - r0) * np.clip((x - x0) / (x1 - x0), 0, 1)) * w * .80
    up = {"bear": [(x1 + .012, .052), (x1 - .035, .024)], "wolf": [(x1 + .010, .056), (x1 - .030, .022), (x1 - .060, .026)], "lion": [(x1 + .012, .062), (x1 - .035, .026)], "gorilla": [(x1 + .02, .050), (x1 - .02, .022)], "croc": [(x1 - i * .042, .034 if i % 2 else .024) for i in range(7)]}.get(sp, [])
    for s in (-1, 1):
        for x, l in up: y = yw(x) * (.62 if x > x1 else .92) * s; F.add(fang, tw, R, W((x, y, ln(x) - l * .30)), (l * .5 * k, l * .5 * k, l * .5 * k))
        if jaw >= 3 or sp in ("croc", "gorilla"):
            for x, l in [(a - .022, b * .85) for a, b in up]: q = jw((x, yw(x) * (.62 if x > x1 - .03 else .80) * s, ln(x) - HINGE[2] + l * .24)); F.add(fang, tw, R @ JR @ rot(0, 180, 0), W(q), (l * .5 * k,) * 3)
    if jaw >= 3:
        for i in range(-2, 3): F.add(box(.018, .0175, .026 if sp in ("bull", "ram", "rhino") else .016, .005), tw, R, W((x1 + (.42 * r1 if sp not in ("bull", "rhino") else .036) - abs(i) * .004, i * .018, ln(x1) - .006)), k); q = jw((x1 - .012 - abs(i) * .004, i * .017, ln(x1) - HINGE[2] + .004)); F.add(box(.016, .0165, .020, .005), tw, R @ JR, W(q), k)
        q = jw((x1 * .55, 0, ln(x1 * .5) - HINGE[2] + .012)); F.add(blob(), mat("#d8566c", .22, coat=1, sss=.2, bump=.2, bs=80), R @ JR, W(q), ((x1 - .02) * .55 * k, r1 * .62 * k, .020 * k))
    if sp == "bull": F.add(torus(.034, .0085, 40, 10), framemat(p["frame"]), R @ rot(0, 90, 0), W((x1 + .070, 0, z1 - .034)), k)
    E = S["eye"]; look = -.03; eyeb = mat("#fbf4e2" if sp not in ("croc",) else "#f4d64a", .08, coat=1); cap = lambda r, t: lathe([(r * math.sin(u), r * math.cos(u)) for u in np.linspace(0, t, 9)], 36)
    for s in (-1, 1):
        c_ = W((E[0], s * E[1], E[2])); F.add(blob(u=32, v=20), eyeb, R, c_, E[3] * k); T = np.array([[0, 0, 1], [1, 0, 0], [0, 1, 0.]]); d = nrm(A(1, -s * .06, look)); Qr = R @ frame(d, A(0, 0, 1)) @ T; big = .66 if ex not in ("shock", "scream") else .48; F.add(cap(1.012, big), mat({"croc": "#5a7a1a"}.get(sp, "#7a3d12"), .15, coat=1), Qr, c_, E[3] * k); F.add(cap(1.022, big * .58), mat("#060508", .08, coat=1), Qr, c_, E[3] * k); g = nrm(A(1, -s * .06 + .25, look + .3)); F.add(cap(1.035, .16), glow("#ffffff", 1.6), R @ frame(g, A(0, 0, 1)) @ T, c_, E[3] * k)
    return so, o
# ------------------------------------------------------------------------------------------------ the body
def trunk(P, J, g=0):
    Rc, Rp, c = J["Rc"], J["Rp"], J["chs"]; at = lambda x, y, z: c + Rc @ A(x, y, z); d = ell(P, at(-.01, 0, .02), (.200 + g, .285 + g, .235 + g), Rc); d = smin(d, ell(P, at(-.090, 0, .120), (.150 + g, .220 + g, .150 + g), Rc), .06)
    for y in (1, -1): d = smin(d, ell(P, at(.115, y * .118, .055), (.088 + g, .135 + g, .098 + g), Rc), .035); d = smin(d, cone(P, at(-.040, y * .215, .050), J["wst"] + Rp @ A(-.02, y * .130, .02), .092 + g, .080 + g), .06); d = smin(d, cone(P, J["nck"] - Rc[:, 2] * .05 - Rc[:, 0] * .06, J["sh" + ("L" if y > 0 else "R")] + Rc[:, 2] * .02, .108 + g, .108 + g), .05); d = smin(d, ell(P, J["pel"] + Rp @ A(-.080, y * .085, -.03), (.095 + g, .105 + g, .100 + g), Rp), .04)
    d = smin(d, ell(P, J["wst"] + Rp @ A(.045, 0, .030), (.170 + g, .215 + g, .175 + g), Rp), .07); return smin(d, ell(P, J["pel"], (.150 + g, .200 + g, .125 + g), Rp), .06)
def arm(P, J, s, g=0):
    h, e, w, b = J["sh" + s], J["el" + s], J["wr" + s], J["be" + s]; L = e - h; o = nrm(np.cross(b, L)); o = o if o @ (h - J["chs"]) > 0 else -o; d = cone(P, h, e, .120 + g, .080 + g); d = smin(d, cone(P, h + o * .025, h + L * .38 + o * .020, .132 + g, .084 + g), .03); d = smin(d, cone(P, h + L * .40 + b * .034, h + L * .74 + b * .022, .092 + g, .076 + g), .02); d = smin(d, cone(P, h + L * .25 - b * .030, h + L * .62 - b * .026, .090 + g, .074 + g), .02)
    L = w - e; b = nrm(b - nrm(L) * (b @ nrm(L))); o = nrm(np.cross(b, L)); q = cone(P, e, w, .080 + g, .068 + g); q = smin(q, cone(P, e + L * .10 + o * .026, e + L * .52 + o * .014, .088 + g, .078 + g), .02); q = smin(q, cone(P, e + L * .12 - o * .024, e + L * .50 - o * .012, .084 + g, .076 + g), .02); return smin(d, q, .025)
def legf(P, J, s, g=0):
    h, n, a, f = J["hp" + s], J["kn" + s], J["an" + s], J["kf" + s]; L = n - h; d = cone(P, h, n, .142 + g, .090 + g); d = smin(d, cone(P, h + L * .2 + f * .035, h + L * .7 + f * .026, .125 + g, .092 + g), .03); L = a - n; f = nrm(f - nrm(L) * (f @ nrm(L))); q = cone(P, n + f * .01, a, .086 + g, .068 + g); return smin(d, smin(q, cone(P, n + L * .15 - f * .035, n + L * .5 - f * .028, .080 + g, .064 + g), .03), .03)
def handf(P, s, shape):
    sy = 1 if s == "R" else -1; q = A
    if shape == "fist":
        d = bx(P, q(.082, 0, 0), (.070, .070, .056), None, .042)
        for i in range(3): y = (-1 + i) * .046; d = smin(d, cone(P, q(.120, y, .034), q(.146, y, .004), .030, .031), .006); d = smin(d, cone(P, q(.146, y, .002), q(.112, y, -.044), .031, .028), .006)
        return smin(d, cone(P, q(.055, sy * .076, -.015), q(.122, sy * .048, -.056), .034, .028), .008)
    d = bx(P, q(.075, 0, 0), (.066, .068, .038), None, .034); sp, cu = {"open": (.36, .20), "loose": (.12, .42)}[shape]
    for i in range(3):
        a = (i - 1) * sp; p = q(.118, (i - 1) * .046, .002); c = 0
        for j in range(3): c += cu; n = p + nrm(q(math.cos(a) * math.cos(c), math.sin(a), -math.sin(c))) * (.056, .044, .026)[j]; d = smin(d, cone(P, p, n, .032 - j * .003, .030 - j * .003), .006); p = n
    d = smin(d, cone(P, q(.030, sy * .055, -.004), q(.085, sy * .112, -.012), .036, .031), .012); return smin(d, cone(P, q(.085, sy * .112, -.012), q(.128, sy * .124, -.020), .031, .026), .006)
def clawsf(P, s, shape):
    sy = 1 if s == "R" else -1; q = A; d = 9
    if shape == "fist": return cone(P, q(.118, sy * .052, -.066), q(.140, sy * .034, -.082), .013, .003)
    sp, cu = {"open": (.36, .20), "loose": (.12, .42)}[shape]
    for i in range(3):
        a = (i - 1) * sp; p = q(.118, (i - 1) * .046, .002); c = 0
        for j in range(3): c += cu; v = nrm(q(math.cos(a) * math.cos(c), math.sin(a), -math.sin(c))); p = p + v * (.056, .044, .026)[j]
        d = np.minimum(d, cone(P, p + v * .010 + A(0, 0, .010), p + v * .052 - A(0, 0, .010), .0165, .003))
    return np.minimum(d, cone(P, q(.138, sy * .126, -.010), q(.176, sy * .130, -.030), .0150, .003))
def footf(P, kind, part, s):
    if kind == "hoof":
        up = smin(cone(P, A(0, 0, .06), A(.01, 0, -.02), .078, .088), ell(P, (.030, 0, -.045), (.110, .098, .060)), .03); hf = smax(smax(cone(P, A(.040, 0, -.02), A(.055, 0, -.115), .092, .118), -(P[..., 2] + .115), .008), P[..., 2] + .035 - .15 * P[..., 0], .010); hf = smax(hf, .006 - np.hypot(np.abs(P[..., 1]), np.clip(.075 - P[..., 0], 0, 1) * 2) + .004, .006); return smax(up, -(P[..., 2] + .06), .01) if part == "skin" else hf
    d = smin(cone(P, A(-.01, 0, .05), A(-.02, 0, -.045), .078, .078), cone(P, A(-.03, 0, -.045), A(.105, 0, -.058), .072, .070), .04); T = [(.150, y, -.070) for y in (-.066, 0, .066)]
    if part == "claw": return np.minimum.reduce([cone(P, A(x + .050 - abs(y) * .3, y * 1.12, z + .004), A(x + .098 - abs(y) * .4, y * 1.18, z - .032), .018, .004) for x, y, z in T])
    for x, y, z in T: d = smin(d, ell(P, (x - abs(y) * .3, y * 1.05, z), (.060, .038, .040)), .012)
    return smax(d, -(P[..., 2] + .113), .008)
def tailf(P, J, sp):
    r0 = J["pel"] + J["Rp"] @ A(-.12, 0, .02); b = -J["Rp"][:, 0]; b = nrm(A(b[0], b[1], 0)); 
    if sp == "croc": L = curve([r0 + A(0, 0, .02), r0 + b * .20 + A(0, .03, -.14), r0 + b * .46 + A(0, .10, -.24), r0 + b * .74 + A(0, .20, -.16)], 7); return chain(P, L, lerp((.130, .100, .062, .012), len(L)), .02)
    if sp == "wolf": L = curve([r0, r0 + b * .16 + A(0, .02, .06), r0 + b * .34 + A(0, .06, .02), r0 + b * .48 + A(0, .08, .12)], 6); return chain(P, L, lerp((.040, .085, .090, .010), len(L)), .02) + .003 * np.sin(P[..., 0] * 150 + P[..., 2] * 90)
    L = curve([r0, r0 + b * .16 + A(0, .04, -.02), r0 + b * .30 + A(0, .10, .10), r0 + b * .34 + A(0, .14, .28)], 6); return np.minimum(chain(P, L, lerp((.032, .024, .020, .020), len(L)), .01), ell(P, L[-1], (.045, .045, .070)))
def bodyparts(sp, pose, st):
    J = joints(BODY, POSES[pose]); Rc, Rp, c, w, mid = J["Rc"], J["Rp"], J["chs"], J["wst"], J["mid"]; o = {}; BB = lambda ks, m=.2: (np.min([J[k] for k in ks], 0) - m, np.max([J[k] for k in ks], 0) + m); hide = SP[sp]["hide"] == "hide"; loc = lambda P: (P - c) @ Rc
    def body(P):
        d = trunk(P, J)
        for s in "LR": d = smin(d, arm(P, J, s), .045); d = smin(d, legf(P, J, s), .04)
        d = smin(d, cone(P, J["nck"] - Rc[:, 0] * .04, J["hed"] - J["Rh"] @ A(.09, 0, .03), .150, .145), .06)
        if hide: q = loc(P); d = d + .0045 * np.sin(q[..., 2] * 90 + 3 * np.abs(q[..., 1])) * np.clip(-q[..., 0] * 8 + .3, 0, 1); d = d + folds(P, w, mid, Rc[:, 0], .006, .07, .12)
        return d
    ks = ["shL", "shR", "elL", "elR", "wrL", "wrR", "pel", "knL", "knR", "anL", "anR", "nck", "hed"]; o["body"] = mesh(body, *BB(ks, .26), step=st); v, f, n = o["body"]; q = loc(v); u = v - J["wst"]; r = np.hypot(q[:, 1] / .205, (q[:, 2] + .06) / .30); o["light"] = np.clip((1 - r) / .08, 0, 1) * (n @ Rc[:, 0] > .15) * (q[:, 0] > 0)
    for s in "LR": a = v - J["sh" + s]; o["light"] = np.where(np.linalg.norm(np.cross(a, nrm(J["el" + s] - J["sh" + s])), axis=1) + 9 * ((a @ nrm(J["el" + s] - J["sh" + s])) < .04) < .13, 0, o["light"])
    ax = lambda P: (P - J["pel"]) @ frame(np.cross(Rp[:, 1], mid), mid)
    def trunks(P):
        d = smax(trunk(P, J, .020), (P - w) @ mid + .035, .01)
        for s in "LR": h, k = J["hp" + s], J["kn" + s]; L = k - h; t = (P - h) @ L / (L @ L); q = smin(legf(P, J, s, .018), cone(P, h, h + L * .75, .166, .150), .03) + folds(P, h + L * .1, L, J["kf" + s], .006, .06, .07); d = smin(d, smax(q, (t - .70) * np.linalg.norm(L), .010), .035)
        return d
    o["trunks"] = mesh(trunks, *BB(["pel", "wst", "hpL", "hpR", "knL", "knR"], .27), step=st); q = (o["trunks"][0] - J["pel"]) @ Rp; o["tuv"] = np.stack([q[:, 1] / 1.05, .62 + q[:, 2] / .55], 1)
    def hems(P):
        d = 9
        for s in "LR": h, k = J["hp" + s], J["kn" + s]; L = k - h; t = (P - h) @ L / (L @ L); d = np.minimum(d, smax(smin(legf(P, J, s, .026), cone(P, h, h + L * .75, .174, .158), .03), np.abs(t - .665) * np.linalg.norm(L) - .016, .005))
        return d
    o["hems"] = mesh(hems, *BB(["hpL", "hpR", "knL", "knR"], .22), step=st); bz = lambda P: (P - w) @ mid + .045
    o["belt"] = mesh(lambda P: smax(trunk(P, J, .034), np.abs(bz(P)) - .048, .010), *BB(["wst", "pel"], .30), step=st); o["bead"] = mesh(lambda P: np.sqrt((trunk(P, J, .032)) ** 2 + (np.abs(bz(P)) - .046) ** 2) - .010, *BB(["wst", "pel"], .30), step=st * .9)
    Rm = frame(np.cross(Rp[:, 1], mid), mid); f0 = w - mid * .045; t = np.linspace(.05, .40, 300); o["plate"] = (Rm, f0 + Rm[:, 0] * t[np.argmin(np.abs(trunk(f0 + Rm[:, 0] * t[:, None], J, .034)))])
    def strap(P): q = loc(P); y = q[..., 1]; z = q[..., 2]; band = np.abs(np.abs(y) - .140 - .22 * np.clip(z, -.3, .15)) - .030; return smax(smax(trunk(P, J, .018), band, .006), -((P - w) @ mid) - .03, .01)
    o["strap"] = mesh(strap, *BB(["chs", "wst", "nck"], .36), step=st)
    for s in "LR":
        k, e = J["wr" + s], J["el" + s]; u = nrm(k - e); o["wrap" + s] = mesh(lambda P: smax(arm(P, J, s, .016) - .0045 * np.sin(((P - k) @ u + .10 * ((P - k) @ nrm(np.cross(u, A(.3, .2, 1))))) * 190), np.maximum.reduce([(P - k) @ u - .015, -((P - k) @ u + .135), np.linalg.norm((P - k) - ((P - k) @ u)[..., None] * u, axis=-1) - .125]), .01), k - .30, k + .22, step=st * .9)
    if sp in ("croc", "wolf", "lion"): lo, hi = BB(["pel"], .95); o["tail"] = mesh(lambda P: tailf(P, J, sp), lo, hi, step=st)
    if sp == "ram":
        r = np.random.default_rng(6); C_ = []
        while len(C_) < 120: a, z = r.uniform(-math.pi, math.pi), r.uniform(-.05, .26); C_.append((a, z))
        pts = [c + Rc @ A((.175 - .10 * max(0, z - .08)) * math.cos(a) - .02, (.275 - .30 * max(0, z - .10)) * math.sin(a), z) for a, z in C_]
        def wool(P):
            d = None
            for p in pts: e = np.sqrt(((P - p) ** 2).sum(-1)) - .052; d = e if d is None else smin(d, e, .008)
            return d
        o["wool"] = mesh(wool, *BB(["chs", "shL", "shR", "nck"], .30), step=st)
    if sp == "croc":
        S_ = [(w + (c - w) * t + Rc[:, 0] * -.23, .034 + .012 * (i % 2)) for i, t in enumerate(np.linspace(-.6, 1.5, 7))]; L = curve([J["pel"] + Rp @ A(-.12, 0, .04)] * 1 + [J["pel"] + Rp @ A(-.14, 0, .10)], 2); o["scutes"] = [(p.tolist(), k) for p, k in S_]
    return o, J
def rigid(kind, sub, s, st):
    if kind == "hand": return cached(("br", sub, s, st), ME, lambda: mesh(lambda P: handf(P, s, sub), (-.06, -.19, -.13), (.32, .19, .11), st))
    if kind == "claws": return cached(("bc", sub, s, st), ME, lambda: mesh(lambda P: clawsf(P, s, sub), (-.06, -.19, -.19), (.34, .19, .11), st * .6))
    return cached(("bf", kind, sub, st), ME, lambda: mesh(lambda P: footf(P, kind, sub, s), (-.14, -.15, -.13), (.30, .15, .15), st * .9))
B_ = lambda id, sp, **k: dict(name=CAST[id]["name"], c=CAST[id]["c"], c2=CAST[id]["c2"], art=CAST[id]["art"], frame=CAST[id]["frame"], sp=sp, **k)
CAST_B = {i: B_(i, sp) for i, sp in dict(sam="bear", priya="lion", jo="croc", nkechi="bull", ali="wolf", kit="rhino", bart="gorilla", freya="ram", rowan="wolf", hana="bear", bilal="gorilla", oskar="lion", dev="ram", tamsin="bull", lu="croc", marcus="rhino").items()}
def scales(c, key):
    """Hide: plates with dark seams."""
    k = ("hide", c)
    if k in MATS: return MATS[k]
    m = painted(c, .46, .04, .3, 0, .1, 60, "hidebase", var=.35, var2=mix(c, "#1a1428", .5)); t, N, L = nodes(m); b = N["Principled BSDF"]; co = N.new("ShaderNodeTexCoord"); v = N.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = 24; L.new(co.outputs["Object"], v.inputs["Vector"]); r = N.new("ShaderNodeMapRange"); r.inputs[2].default_value = .10; L.new(v.outputs["Distance"], r.inputs[0]); B = N.new("ShaderNodeBump"); B.inputs["Strength"].default_value = .7; B.inputs["Distance"].default_value = .012; L.new(r.outputs[0], B.inputs["Height"]); L.new(B.outputs[0], b.inputs["Normal"]); MATS[k] = m; return m
def beast(id, at, yaw=0, pose="stand", expr="grin", s=1, up=None, tilt=(0, 0, 0), parent=None, wear=None, ring=True, hair=1):
    p = {**CAST_B[id], **(wear or {})}; sp = p["sp"]; S = SP[sp]; st = .0145 * FINE; k = ("bb", sp, pose, st); o, J = cached(k, ME, lambda: bodyparts(sp, pose, st)); F = Fig(at, yaw, s * 1.10, tilt, up, parent); ad = lambda n, m, **q: F.add(solid(k + (n,), o[n], **q), m); c, c2 = p["c"], p["c2"]; fuzz = S["hide"] == "fur"; pale = lin(mix(c, "#fff3e2", .55))[:3]
    skin = painted(c, .78, .05, 0, .5, .8, 46, "pelt", var=.35, var2=mix(c, "#1a1030", .45)) if fuzz else scales(c, 0); P = np.concatenate([np.tile(pale, (len(o["light"]), 1)), o["light"][:, None] * (.0 if sp in ("gorilla",) else .9)], 1); bo = ad("body", skin, paint=P); fr = framemat(p["frame"]); lt = leather(mix(c2, "#0b0a18", .35)); shell = mat(c, .26, coat=.8)
    ad("trunks", artmat(p["art"], c2, rough=.36, off=FOCUS.get(p["art"], 0), lift=.7), uv=o["tuv"]); ad("hems", cloth(c2, .6)); ad("belt", lt); ad("bead", fr); ad("strap", lt); R, t = o["plate"]
    F.add(blob(.55, .55), fr, R, t + R[:, 0] * .006, (.026, .108, .082)); F.add(blob(), shell, R, t + R[:, 0] * .022, (.022, .066, .050)); F.add(torus(.060, .007, 48, 8), fr, R @ rot(0, 90, 0), t + R[:, 0] * .024, (.80, 1.05, 1)); q = J["chs"] + J["Rc"] @ A(.245, 0, -.035)
    for h in "LR":
        ad("wrap" + h, cloth(c2, .8, .6)); F.add(solid(("bh", J["shape" + h], h), rigid("hand", J["shape" + h], h, .0095 * FINE)), skin if fuzz else scales(c, 0), J["Rh" + h], J["wr" + h], 1.10); claw = mat("#efe3c4", .3, coat=.6, var=.5, vs=8, var2="#5a4632")
        if S["foot"] != "hoof": F.add(solid(("bcl", J["shape" + h], h), rigid("claws", J["shape" + h], h, .0095 * FINE)), claw, J["Rh" + h], J["wr" + h], 1.10)
        ft = "hoof" if S["foot"] == "hoof" else "paw"; F.add(solid(("bfs", ft), rigid(ft, "skin", h, .0095 * FINE)), skin, J["Rf" + h], J["an" + h]); F.add(solid(("bfc", ft), rigid(ft, "claw", h, .0095 * FINE)), claw if ft == "paw" else mat("#2a2430", .3, coat=.6, bump=.4, bs=20), J["Rf" + h], J["an" + h])
    if o.get("tail"): ta = ad("tail", skin)
    if o.get("wool"): ad("wool", mat(mix(c, "#fff6ea", .55), .85, sheen=.6, bump=1.2, bs=34, var=.25, vs=9))
    for q, r in o.get("scutes", []): F.add(blob(.9, .6, 20, 12), skin, J["Rc"], q, (r * 1.5, r * .55, r * 1.3))
    ho, _ = head(F, J, p, expr, 1.22, skin, fuzz)
    if fuzz and hair:
        nm = lambda col, r=.6: mat(col, r, sheen=.3, var=.3, vs=3, var2=mix(col, "#1a1030", .35), key=("strand", col)); L = .017; r = o["light"]; bd = o["body"][0]; tm, _x = J, 0; hid = [solid(k + (n,), o[n]) for n in ("trunks",)]
        away = lambda q: np.ones(len(q), bool); fur(bo, int(60000 * hair), L, nm(mix(c, "#ffffff", .10)),   .0030 * hair ** -.5, comb=(0, 0, -1.5), jitter=.16, keep=lambda q: ~covered(q, o, J)); fur(ho, int(20000 * hair), .012, nm(mix(c, "#ffffff", .10)), .0024 * hair ** -.5, comb=(-1.1, 0, -.5), jitter=.16, keep=lambda q: headkeep(q, sp, expr))
    F.J = J; return F
def headkeep(q, sp, ex):
    S = SP[sp]; E = S["eye"]; a = np.stack([q[:, 0], np.abs(q[:, 1]), q[:, 2]], 1); near = np.linalg.norm(a - A(*E[:3]), axis=1) < E[3] * 1.75; lim = .10 if sp != "gorilla" else .075; return ~near & (q[:, 0] < lim) & ~((q[:, 0] > .02) & (q[:, 2] < S["cut"] + .02) & (np.abs(q[:, 1]) < .09) & (EXPR[ex][0] > 3))
def covered(q, o, J):
    """Where the kit lies on the body: no fur there."""
    w, mid = J["wst"], J["mid"]; z = (q - w) @ mid; b = np.zeros(len(q), bool); d = trunk(q, J, 0); b |= (np.abs(d) < .05) & (z < .01) & (z > -.40)
    for s in "LR": h, k = J["hp" + s], J["kn" + s]; L = k - h; t = (q - h) @ L / (L @ L); r = np.linalg.norm(q - h - t[:, None] * L, axis=1); b |= (t > -.4) & (t < .72) & (r < .21); k, e = J["wr" + s], J["el" + s]; u = nrm(k - e); t = (q - k) @ u; b |= (np.linalg.norm(q - k - t[:, None] * u, axis=1) < .12) & (t > -.15) & (t < .1)
    l = (q - J["chs"]) @ J["Rc"]; y, z = l[:, 1], l[:, 2]; b |= (np.abs(np.abs(y) - .140 - .22 * np.clip(z, -.3, .15)) < .034) & (np.abs(d) < .06) & (z > -.45); return b
def _one(a):
    st = .0145 * FINE
    if a[0] == "b": sp, p = a[1:]; cached(("bb", sp, p, st), ME, lambda: bodyparts(sp, p, st))
    elif a[0] == "h": sp, e = a[1:]; h = .0085 * FINE; cached(("bh", sp, e, h), ME, lambda: headparts(sp, e, h))
    else: rigid(*a[1:])
def warm_all(L):
    J = [("b", CAST_B[i]["sp"], p) for i, p, e in L] + [("h", CAST_B[i]["sp"], e) for i, p, e in L] + [("r", k, u, s, .0095 * FINE) for k, u in (("hand", "fist"), ("hand", "open"), ("hand", "loose"), ("claws", "fist"), ("claws", "open"), ("claws", "loose"), ("paw", "skin"), ("paw", "claw"), ("hoof", "skin"), ("hoof", "claw")) for s in "LR"]; warm(_one, J)
