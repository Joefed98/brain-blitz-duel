"""Direction A, the people: grown athletes in padded kit. Faces, hair and builds differ; the kit is the owner's colour head to toe."""
from fig import *
from sculpt import *
ME = os.path.abspath(__file__)
# mouth: half width, open up, open down, corners up; lids: top and bottom of the opening in degrees; brow: lift, slant (inner end down)
EXPR = {
 "calm": dict(m=(.030, 0, 0, .10), lid=(27, -24), brow=(0, .1)), "grin": dict(m=(.040, .010, .020, .22), lid=(20, -14), brow=(.004, .05)), "smug": dict(m=(.034, 0, 0, .22), lid=(12, -18), brow=(.006, .3)),
 "happy": dict(m=(.042, .012, .036, .26), lid=(16, -8), brow=(.012, -.1)), "fierce": dict(m=(.038, .012, .012, -.10), lid=(14, -16), brow=(-.010, .8), grit=1), "roar": dict(m=(.038, .022, .044, -.02), lid=(12, -14), brow=(-.008, .8)),
 "shout": dict(m=(.032, .018, .040, .02), lid=(26, -22), brow=(.004, .3)), "shock": dict(m=(.021, .016, .030, 0), lid=(44, -36), brow=(.020, -.3)), "scream": dict(m=(.030, .020, .052, -.04), lid=(46, -34), brow=(.020, -.6)), "worry": dict(m=(.032, .008, .014, -.20), lid=(36, -28), brow=(.012, -.8), grit=1)}
FACE = {  # jaw width, chin, nose width, nose length, lips, cheeks, brow ridge
 0: (1.06, 1.05, 1.05, 1.0, 1.0, 1.0, 1.0), 1: (.88, .92, .85, .92, 1.15, 1.08, .55), 2: (1.0, 1.0, 1.30, .92, 1.45, 1.0, .8), 3: (.96, 1.0, .95, 1.15, .9, .95, .9)}
EYE = (.083, .0425, .006); ER = .0315; MZ = -.094
def mouth(q, e): w, u, d, k = e["m"]; y = q[..., 1] / w; dz = q[..., 2] - (MZ + k * w * (y * y - .35)); return y, dz, w, u, d
def skull(q, f):
    jw, ch, nw, nl, lp, ck, br = FACE[f]; a = np.stack([q[..., 0], np.abs(q[..., 1]), q[..., 2]], -1); d = ell(q, (-.012, 0, .040), (.136, .110, .122)); d = smin(d, ell(q, (.022, 0, -.030), (.102, .090, .118)), .05)
    d = smin(d, cone(a, A(-.020, .078 * jw, -.052), A(.072, .032 * jw, -.142), .030, .026), .045); d = smin(d, ell(q, (.088, 0, -.146), (.030, .036 * jw, .026 * ch)), .030); d = smin(d, ell(a, (.070, .062, -.030), (.032, .030, .026)) - .002 * ck, .030)
    d = smin(d, cone(a, A(.108, .008, .040), A(.084, .078, .036), .017 + .003 * br, .014), .022); d = smax(d, -ell(a, (.128, .044, .004), (.036, .034, .025)), .022); return d
def headf(q, f, e):
    jw, ch, nw, nl, lp, ck, br = FACE[f]; a = np.stack([q[..., 0], np.abs(q[..., 1]), q[..., 2]], -1); d = skull(q, f)
    d = smin(d, cone(q, A(.108, 0, .024), A(.136 + .010 * nl, 0, -.036), .0125, .0185), .016); d = smin(d, ell(a, (.128, .0165 * nw, -.043), (.018, .0135, .0125)), .010); d = smax(d, -ell(a, (.139, .010 * nw, -.057), (.010, .0052, .008)), .004)
    # lids: two shells round each eye
    s = a - A(*EYE); r = np.sqrt((s ** 2).sum(-1)); tu, tl = (math.radians(t) for t in e["lid"]); sl = e["brow"][1] * .22; z = s[..., 2] + (s[..., 1]) * -sl
    d = smin(d, smax(r - ER - .0062, -(z * math.cos(tu) - s[..., 0] * math.sin(tu)), .003), .006); d = smin(d, smax(r - ER - .0052, z * math.cos(tl) - s[..., 0] * math.sin(tl), .003), .007)
    # mouth
    y, dz, w, u, dn = mouth(q, e); front = np.clip((q[..., 0] - .05) / .02, 0, 1); d = smin(d, ell(q, (.094, 0, MZ), (.030, .040, .034)), .024); y2 = np.clip(1 - y * y, 0, 1)
    if u + dn > .012:
        m = np.sqrt(y * y + (dz / np.where(dz > 0, u, dn)) ** 2); g = min(w, (u + dn) / 2); dist = (m - 1) * g; d = d - front * .0042 * lp * np.exp(-((dist - .0045) / .0048) ** 2); d = smax(d, -np.maximum(dist, .046 - q[..., 0]), .0035)
        ck_ = a - A(.078, w + .020, MZ + .012); d = d + front * .0035 * np.exp(-(((a[..., 1] - w - .014 - .25 * (q[..., 2] - MZ)) / .005) ** 2)) * np.exp(-((q[..., 2] - MZ - .012) / .026) ** 2)
    else:
        d = d - front * .0055 * lp * np.sqrt(y2) * (np.exp(-((dz - .0085) / .0065) ** 2) + 1.15 * np.exp(-((dz + .0105) / .0075) ** 2)); d = d + front * .0065 * np.exp(-(dz / .0030) ** 2) * np.clip((1.12 - np.abs(y)) / .15, 0, 1)
    # ears
    R = frame(A(.25, 1, 0), A(-.2, 0, 1)); E = ell(a, (-.012, .108, .000), (.011, .024, .036), rot(20, 0, 0) @ rot(0, 8, 0)); E = smax(E, -ell(a, (-.004, .120, .002), (.010, .014, .024)), .006); return smin(d, E, .008) if e.get("ears", 1) else d
def hline(q):
    """How far above the hairline a place is."""
    x, z = q[..., 0], q[..., 2]; return z - np.interp(x, [-.14, -.09, -.045, -.018, .012, .040, .070, .110], [-.105, -.095, -.055, .020, .020, .050, .078, .094])
def strands(q, n=46, a=.0022, tw=6):
    t = np.arctan2(q[..., 1], q[..., 2] + .02) + .10 * np.sin(q[..., 0] * 22); return a * .55 * (np.sin(t * n) + .6 * np.sin(t * n * 1.7 + 1.3) + .4 * np.sin(t * n * .43 + 2))
def hairf(q, h, f):
    a = np.stack([q[..., 0], np.abs(q[..., 1]), q[..., 2]], -1); sk = skull(q, f); L = -hline(q); cap = lambda t, k=.012: smax(sk - t, L, k)
    if h == "crop": return cap(.011, .010) + .0012 * np.sin(q[..., 0] * 420) * np.sin(q[..., 1] * 420)
    if h == "quiff":
        d = cap(.012); t = ell(q, (.045, 0, .150), (.100, .070, .036), rot(0, -20, 0)); t = smin(t, ell(q, (.108, .012, .160), (.045, .052, .030), rot(10, -50, 0)), .03); t = smin(t, ell(q, (-.040, 0, .150), (.080, .080, .026), rot(0, 14, 0)), .03); return smin(d, t, .02) + strands(q, 34, .0034)
    if h == "afro": n = .006 * np.sin(q[..., 0] * 110) * np.sin(q[..., 1] * 110 + 1) * np.sin(q[..., 2] * 110 + 2); d = ell(q, (-.030, 0, .085), (.176, .180, .158)); return smax(d, L + .018 - .02, .03) + n
    if h == "locs":
        d = cap(.018) + strands(q, 30, .004); 
        for i in range(17):
            t = -2.35 + i * 4.7 / 16; y, x = math.sin(t), -math.cos(t); s = 1 + .25 * math.sin(i * 5.3); p = [A(.055 * x - .010, .062 * y, .150), A(.120 * x - .020, .112 * y, .100), A(.146 * x - .020, .128 * y, -.010 * s), A(.132 * x - .030, .120 * y, -.110 * s)]
            if abs(t) > 1.75: p[-1] = A(.128 * x - .02, .125 * y, -.055 * s)
            d = smin(d, chain(q, curve(p, 4), lerp((.017, .017, .013), 13), .004), .006)
        return d + .0018 * np.sin(q[..., 2] * 300)
    if h == "tail":
        d = cap(.012); d = smin(d, chain(q, curve([A(-.115, 0, .110), A(-.180, 0, .125), A(-.225, .01, .060), A(-.225, .02, -.050), A(-.190, .03, -.130)], 6), lerp((.026, .044, .046, .034, .008), 25), .01), .012); return d + strands(q, 40, .0024)
    if h == "bun": d = cap(.011); d = smin(d, ell(q, (-.055, 0, .178), (.056, .058, .048)), .010); return d + strands(q, 40, .0022) + .002 * np.sin(np.arctan2(q[..., 1], q[..., 0] + .055) * 7 + q[..., 2] * 90) * (q[..., 2] > .15)
    if h == "bob":  # chin length, parted to one side, the ends turned under
        d = cap(.022); r = np.random.default_rng(2)
        for i in range(15):
            t = -2.05 + i * 4.1 / 14; y, x = math.sin(t), -math.cos(t); s = r.uniform(.94, 1.06); p = [A(.030 * x - .005, .030 * y + .022, .160), A(.112 * x - .010, .100 * y + .004, .112), A(.142 * x - .012, .128 * y, .010), A(.130 * x - .012, .132 * y, -.070 * s), A(.100 * x - .010, .106 * y, -.112 * s)]
            d = smin(d, chain(q, curve(p, 4), lerp((.016, .028, .031, .027, .012), 17), .012), .013)
        d = smin(d, chain(q, curve([A(.020, .024, .160), A(.092, .000, .125), A(.116, -.050, .078), A(.088, -.092, .020), A(.05, -.112, -.050)], 5), lerp((.014, .022, .022, .020, .010), 21), .012), .010); d = smin(d, chain(q, curve([A(.020, .024, .160), A(.090, .052, .120), A(.094, .082, .060), A(.06, .108, -.020)], 5), lerp((.014, .020, .020, .010), 16), .012), .010); return d + strands(q, 40, .0030)
    if h == "ridge": d = cap(.005, .006); n = np.clip(1 - (a[..., 1] / .036) ** 2, 0, 1); t = smax(ell(q, (-.020, 0, .070), (.176, .036, .172)), -(q[..., 0] * .3 + q[..., 2] - .010), .010); t = smax(t, q[..., 0] - .072 + .25 * np.abs(q[..., 2] - .16), .012); return smin(d, t, .010) + .004 * np.sin(np.arctan2(q[..., 2] - .02, q[..., 0]) * 34)
    if h == "waves":
        d = cap(.020); 
        for i in range(11):
            t = -2.0 + i * 4.0 / 10; y, x = math.sin(t), -math.cos(t); p = [A(.070 * x, .070 * y, .145), A(.125 * x - .010, .118 * y, .060), A(.150 * x - .010, .130 * y + .010 * math.sin(i), -.050), A(.135 * x - .020, .140 * y, -.125), A(.155 * x - .02, .128 * y, -.190)]
            d = smin(d, chain(q, curve(p, 4), lerp((.024, .032, .034, .030, .010), 17), .01), .014)
        return d + strands(q, 46, .0026)
    if h == "curls":
        d = cap(.016); r = np.random.default_rng(4)
        for i in range(34): t, u = r.uniform(-math.pi, math.pi), r.uniform(.1, 1); c = A(-.015 + .128 * math.cos(t) * math.sqrt(1 - u * u * .9), .112 * math.sin(t) * math.sqrt(1 - u * u * .9), .045 + .122 * u); d = smin(d, ell(q, c, (.031, .031, .029)), .007) if hline(c) > .012 else d
        return d + .0016 * np.sin(q[..., 0] * 260 + 40 * q[..., 1]) 
    if h == "scarf":  # a head covering, close round the face and full at the neck
        d = smin(ell(q, (-.018, 0, .030), (.148, .126, .138)), ell(q, (-.020, 0, -.090), (.125, .118, .110)), .05); d = smin(d, ell(q, (.02, 0, -.185), (.118, .130, .050)), .03); d = smax(d, -ell(q, (.120, 0, -.030), (.075, .078, .112)), .016); return d + .0035 * np.sin((q[..., 2] + .5 * a[..., 1] + .2 * q[..., 0]) * 105) * np.clip((-.01 - q[..., 2]) * 14, .15, 1)
def beardf(q, f, e):
    y, dz, w, u, dn = mouth(q, e); sk = skull(q, f); d = sk - .013; t = np.interp(np.abs(q[..., 1]), [0, .035, .055, .078, .100], [-.062, -.066, -.082, -.060, .010]); d = smax(d, (q[..., 2] - t) * .8, .010); d = smax(d, -.012 - q[..., 0], .010); m = np.maximum(np.abs(y) * 1.0 - 1.15, (np.abs(dz) - (max(u, dn) + .012)) / .03) ; m = np.sqrt((y / 1.25) ** 2 + (dz / (max(u, dn) + .013)) ** 2) - 1; return smax(d, -m * .03, .005) + .002 * np.sin(q[..., 1] * 330) * np.sin(q[..., 2] * 160)
def headparts(f, ex, h, beard, step):
    """All of a head in its own frame: skin with its paint, eyes come later, teeth, brows, hair."""
    e = dict(EXPR[ex], ears=h not in ("scarf", "bob")); o = {}; v, F, n = mesh(lambda P: headf(P, f, e), (-.17, -.14, -.19), (.18, .14, .19), step); y, dz, w, u, dn = mouth(v, e); fr = np.clip((v[:, 0] - .06) / .02, 0, 1); p = np.zeros((len(v), 4))
    lipk = .55 * np.clip(1.15 - np.abs(y), 0, 1) ** .5
    if u + dn > .012: m = np.sqrt(y * y + (dz / np.where(dz > 0, u, dn)) ** 2); g = min(w, (u + dn) / 2); dist = (m - 1) * g; lip = np.exp(-((dist - .003) / .0045) ** 2) * .5 * fr; deep = np.clip(-dist / .002, 0, 1) * fr
    else: lip = np.clip((.016 - np.abs(dz + .001)) / .006, 0, 1) * np.clip((1.05 - np.abs(y)) / .2, 0, 1) * .55 * fr; deep = np.zeros(len(v))
    ch = .30 * np.exp(-((np.abs(v[:, 1]) - .062) ** 2 + (v[:, 2] + .040) ** 2) / .0006) * fr; ns = .22 * np.exp(-(v[:, 1] ** 2 + (v[:, 2] + .038) ** 2) / .0004) * fr; k = np.maximum.reduce([lip, ch, ns]); p[:, :3] = [.42, .055, .045]; p[:, 3] = k; b = deep > .02; p[b, :3] = [.11, .008, .012]; p[b, 3] = np.maximum(p[b, 3], deep[b]); o["skin"] = (v, F, n); o["paint"] = p
    if u + dn > .012:
        def tth(P, up=True):
            y, dz, w, u, dn = mouth(P, e); r = np.abs(np.hypot((P[..., 0] - .030) * .95, P[..., 1]) - .062) - .0055; z = np.maximum(dz - u * 1.05 - .004, (u - min(.017, (u + dn) * .55)) - dz) if up else np.maximum(-(dz + dn * 1.05) - .004, dz + dn - min(.013, (u + dn) * .42)); g = .0012 * np.exp(-((np.mod(P[..., 1] + .0065, .013) - .0065) / .0012) ** 2); return smax(smax(r, z, .003), np.abs(P[..., 1]) - w * 1.02, .003) + g
        o["teeth"] = mesh(lambda P: np.minimum(tth(P), tth(P, False)) if e.get("grit") or dn > .03 else tth(P), (.0, -.07, -.18), (.12, .07, -.05), step * .8)
        if not e.get("grit"): o["tongue"] = mesh(lambda P: ell(P, (.060, 0, MZ - dn * .92), (.032, w * .62, .013)), (.0, -.06, -.19), (.12, .06, -.06), step)
    br, sl = e["brow"]
    def brow(P):
        a = np.stack([P[..., 0], np.abs(P[..., 1]), P[..., 2]], -1); z = .0465 + br; pts = curve([A(.121, .016, z - .012 * sl), A(.118, .036, z + .006 - .002 * sl), A(.104, .062, z + .004 + .008 * sl), A(.086, .079, z - .008 + .010 * sl)], 4); return chain(a, pts, lerp((.0068, .0078, .0064, .0030), len(pts)), .003) + .0008 * np.sin(a[..., 1] * 700 + a[..., 2] * 400)
    o["brow"] = mesh(brow, (.03, -.10, .0), (.15, .10, .10), step * .8)
    if h and h != "bald": o["hair"] = mesh(lambda P: hairf(P, h, f), (-.30, -.24, -.25), (.21, .24, .28), step * (1 if h != "locs" else .9))
    if beard: o["beard"] = mesh(lambda P: beardf(P, f, e), (-.05, -.13, -.20), (.16, .13, .0), step)
    return o
def head(F, J, p, ex, k):
    st = .0068 * FINE; f, h = p["face"], p["hair"]; key = ("ph", f, ex, h, bool(p.get("beard")), st); o = cached(key, ME, lambda: headparts(f, ex, h, p.get("beard"), st)); R, t = J["Rh"], J["hed"]; ad = lambda n, m, **q: F.add(solid(key + (n,), o[n], **q), m, R, t, k)
    # lips, cheeks and nose take their tone from the person's own skin: rose on light skin, a deeper brown on dark
    pt = o["paint"].copy(); own = pt[:, 0] > .2; lin = lambda h: np.array([(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)]); sk = lin(p["skin"]); d = np.clip((.45 - sk[0]) / .30, 0, 1); pt[own, :3] = (1 - d) * A(.42, .055, .045) + d * (sk * A(1.15, .80, .85) + A(.03, .004, .006)); pt[own, 3] *= 1 - .25 * d
    F.add(solid(key + ("skin", p["skin"]), o["skin"], paint=pt), painted(p["skin"], sss=.14 - .08 * d), R, t, k); hm = mat(p["hc"], .62, bump=.6, bs=90, spec=.25, var=.35, vs=8, var2=mix(p["hc"], "#ffffff", .10))
    if o.get("teeth"): ad("teeth", mat("#f6f1e6", .16, coat=1))
    if o.get("tongue"): ad("tongue", mat("#c4475a", .25, coat=.8, sss=.2))
    ad("brow", mat(mix(p["hc"], "#120c10", .35) if p["hair"] != "scarf" else "#20140f", .7))
    if o.get("hair"): ad("hair", cloth(p["c2"], .7, .4) if h == "scarf" else hm)
    if o.get("beard"): ad("beard", hm)
    look = {"shock": (0, 0), "scream": (.05, -.10)}.get(ex, (0, -.02)); w = mat("#f7f6f2", .08, coat=1, sss=.05); cap = lambda r, t: lathe([(r * math.sin(u), r * math.cos(u)) for u in np.linspace(0, t, 9)], 36)
    for s in (-1, 1):
        c = J["hed"] + J["Rh"] @ (A(EYE[0], s * EYE[1], EYE[2]) * k); F.add(blob(u=32, v=20), w, R, c, ER * k); d = nrm(A(1, look[0] - s * .05, look[1])); Q = R @ frame(d, A(0, 0, 1)) @ np.array([[0, 0, 1], [1, 0, 0], [0, 1, 0.]]); big = .60 if ex not in ("shock", "scream") else .50
        F.add(cap(1.012, big), mat(p["iris"], .15, coat=1), Q, c, ER * k); F.add(cap(1.022, big * .52), mat("#08070a", .08, coat=1), Q, c, ER * k); g = nrm(A(1, look[0] - s * .05 + .22, look[1] + .28)); F.add(cap(1.03, .14), glow("#ffffff", 1.6), R @ frame(g, A(0, 0, 1)) @ np.array([[0, 0, 1], [1, 0, 0], [0, 1, 0.]]), c, ER * k)
def warm_head(a): f, ex, h, b = a; st = .0068 * FINE; cached(("ph", f, ex, h, b, st), ME, lambda: headparts(f, ex, h, b, st))

# ------------------------------------------------------------------------------------------------ the body
BODY = dict(thigh=.44, shin=.425, ank=.112, hipw=.105, hipz=.04, low=.135, mid=.24, neck=(0, 0, .215), nl=.055, hoff=(.022, 0, .125), shw=.232, shx=-.012, shz=.125, upper=.295, fore=.265)
BUILD = {"broad": dict(w=1.08, d=1.06, l=1.08, shw=.252, waist=1.0, hip=.98), "lean": dict(w=.95, d=.96, l=.95, shw=.224, waist=.92, hip=1.0), "stocky": dict(w=1.10, d=1.20, l=1.16, shw=.246, waist=1.24, hip=1.12), "curvy": dict(w=.93, d=1.0, l=1.0, shw=.218, waist=.90, hip=1.12)}
HK = 1.20  # the head, a little large so a face reads from the sofa
def trunk(P, J, g=0):
    B = BUILD[J["build"]]; Rc, Rp, c = J["Rc"], J["Rp"], J["chs"]; at = lambda x, y, z: c + Rc @ A(x, y, z); w, dp = B["w"], B["d"]
    d = ell(P, at(-.008, 0, .030), (.122 * dp + g, .186 * w + g, .180 + g), Rc)
    for y in (1, -1):
        d = smin(d, ell(P, at(.058, y * .078 * w, .058), (.062 * dp + g, .094 * w + g, .070 + g), Rc), .035); d = smin(d, cone(P, at(-.030, y * .150 * w, .060), J["wst"] + Rp @ A(-.012, y * .074 * w, .010), .066 * w + g, .054 * B["waist"] + g), .045); d = smin(d, cone(P, J["nck"] - Rc[:, 2] * .035 - Rc[:, 0] * .018, J["sh" + ("L" if y > 0 else "R")] + Rc[:, 2] * .012, .060 + g, .066 + g), .034); d = smin(d, ell(P, J["pel"] + Rp @ A(-.052, y * .064 * B["hip"], -.044), (.066 * B["hip"] + g, .074 * B["hip"] + g, .080 + g), Rp), .030)
    d = smin(d, ell(P, J["wst"] + Rp @ A(.004 if B["waist"] < 1.1 else .030, 0, .020), (.098 * B["waist"] + g, .136 * B["waist"] + g, .150 + g), Rp), .050); return smin(d, ell(P, J["pel"] + Rp @ A(-.004, 0, .010), (.104 * B["hip"] + g, .138 * B["hip"] + g, .098 + g), Rp), .045)
def uparm(P, J, s, g=0):
    k = BUILD[J["build"]]["l"]; h, e, b = J["sh" + s], J["el" + s], J["be" + s]; L = e - h; o = nrm(np.cross(b, L)); o = o if o @ (h - J["chs"]) > 0 else -o; d = cone(P, h, e, .072 * k + g, .049 * k + g); d = smin(d, cone(P, h + o * .014, h + L * .40 + o * .012, .083 * k + g, .052 * k + g), .020); d = smin(d, cone(P, h + L * .40 + b * .021, h + L * .74 + b * .014, .060 * k + g, .049 * k + g), .014); return smin(d, cone(P, h + L * .24 - b * .020, h + L * .62 - b * .016, .060 * k + g, .047 * k + g), .014)
def loarm(P, J, s, g=0):
    k = BUILD[J["build"]]["l"]; e, w, b = J["el" + s], J["wr" + s], J["be" + s]; L = w - e; b = nrm(b - nrm(L) * (b @ nrm(L))); o = nrm(np.cross(b, L)); d = cone(P, e, w, .049 * k + g, .036 * k + g); d = smin(d, cone(P, e + L * .04 + o * .016, e + L * .45 + o * .006, .051 * k + g, .043 * k + g), .016); return smin(d, cone(P, e + L * .08 - o * .014, e + L * .44 - o * .004, .049 * k + g, .042 * k + g), .016)
def thigh(P, J, s, g=0):
    k = BUILD[J["build"]]["l"] * .5 + BUILD[J["build"]]["hip"] * .5; h, n, f, sy = J["hp" + s], J["kn" + s], J["kf" + s], 1 if s == "L" else -1; L = n - h; o = nrm(np.cross(L, f)) * sy; o = o if o @ (J["Rp"][:, 1] * sy) > 0 else -o; d = cone(P, h, n, .096 * k + g, .060 * k + g); d = smin(d, cone(P, h + L * .14 + f * .028 + o * .004, h + L * .66 + f * .020 + o * .008, .092 * k + g, .068 * k + g), .022); d = smin(d, cone(P, h + L * .70 + f * .016 - o * .020, h + L * .86 + f * .014 - o * .018, .047 + g, .040 + g), .018); return smin(d, cone(P, h + L * .24 - f * .018, h + L * .72 - f * .018, .080 * k + g, .054 * k + g), .026)
def shin(P, J, s, g=0):
    k = BUILD[J["build"]]["l"]; n, a, f, sy = J["kn" + s], J["an" + s], J["kf" + s], 1 if s == "L" else -1; L = a - n; f = nrm(f - nrm(L) * (f @ nrm(L))); o = nrm(np.cross(L, f)) * sy; d = cone(P, n + f * .004, a, .054 * k + g, .040 * k + g); d = smin(d, ell(P, n + f * .016, (.042 + g, .044 + g, .054 + g), frame(f, -L)), .016)
    for q, r in ((1, .051), (-1, .048)): d = smin(d, cone(P, n + L * .14 - f * .028 + o * q * .016, n + L * .42 - f * .024 + o * q * .012, r * k + g, (r - .008) * k + g), .018)
    return d
def handf(P, s, shape):
    """A gloved hand in its own frame: x along the fingers, z its back, the thumb inside."""
    sy = 1 if s == "R" else -1; q = A
    if shape == "fist":
        d = bx(P, q(.062, 0, 0), (.052, .047, .041), None, .030)
        for i in range(4): y = (-1.5 + i) * .0240; k = .110 - abs(i - 1.3) * .004; d = smin(d, cone(P, q(k - .02, y, .027), q(k, y, .006), .0175, .0180), .004); d = smin(d, cone(P, q(k, y, .004), q(k - .022, y, -.031), .0180, .0165), .004)
        return smin(d, cone(P, q(.040, sy * .052, -.012), q(.094, sy * .034, -.040), .022, .0175), .006)
    d = bx(P, q(.055, 0, 0), (.050, .046, .026), None, .024); spread, curl = {"open": (.34, .14), "loose": (.10, .42)}[shape]
    for i in range(4):
        a = (-1.5 + i) * spread * .62; L = (.042, .049, .048, .040)[i if sy > 0 else 3 - i]; p = q(.088, (-1.5 + i) * .0250, .002); c = 0
        for j in range(3): c += curl; n = p + nrm(q(math.cos(a) * math.cos(c), math.sin(a), -math.sin(c))) * L * (1, .72, .5)[j]; d = smin(d, cone(P, p, n, .0192 - j * .0014, .0180 - j * .0014), .005); p = n
    d = smin(d, cone(P, q(.022, sy * .038, -.004), q(.062, sy * .084, -.012), .024, .0195), .010); return smin(d, cone(P, q(.062, sy * .084, -.012), q(.096, sy * .094, -.018), .0195, .0170), .005)
def bootf(P, part, s):
    """A high boot in the foot's own frame: ankle at 0, sole at -.112."""
    q = np.stack([P[..., 0], P[..., 1] * (1 if s == "L" else -1), P[..., 2]], -1); up = smin(cone(q, A(-.012, 0, .10), A(-.012, 0, -.052), .066, .066), cone(q, A(-.02, 0, -.048), A(.125, .008, -.062), .064, .056), .035); up = smin(up, ell(q, (.150, .010, -.062), (.080, .066, .046)), .030); up = smin(up, cone(q, A(.02, 0, .04), A(.10, .006, -.035), .050, .040), .03)
    if part == "upper": d = smax(up, -(q[..., 2] + .080), .006); d = smax(d, q[..., 2] - .150, .012); d = d - .0045 * np.exp(-(((q[..., 2] - .135) / .012) ** 2)) + .004 * np.exp(-(((q[..., 0] - .045 + .35 * q[..., 2]) / .004) ** 2)) * (np.abs(q[..., 1]) > .02); return d + folds(q, A(.0, 0, .035), A(-.25, 0, 1), A(1, 0, 0), .003, .030, .04)
    if part == "cap": return smax(smax(up - .006, .118 - q[..., 0] + 1.2 * np.clip(q[..., 2] + .04, 0, 1), .006), -(q[..., 2] + .080), .004)
    if part == "strap": return np.minimum(smax(up - .009, np.abs(q[..., 2] - .085) - .017, .005), smax(up - .009, np.abs(q[..., 0] - .055 + .55 * q[..., 2]) - .015, .005) + 1.0 * np.clip(-.055 - q[..., 2], 0, 1))
    if part == "tongue": return smax(ell(q, (.045, 0, .130), (.016, .042, .060), rot(0, 14, 0)), -(q[..., 2] - .06), .008)
    o = np.stack([q[..., 0], q[..., 1], q[..., 2] * 0], -1); fl = smin(cone(o, A(-.022, 0, 0), A(.09, .004, 0), .072, .064), ell(np.stack([q[..., 0], q[..., 1]], -1), (.145, .010), (.096, .076)), .03); z = q[..., 2] - .10 * np.clip(q[..., 0] - .15, 0, 1); d = smax(fl, np.abs(z + .092) - .021, .008); return d + .006 * (np.sin(q[..., 0] * 230) > .3) * (z < -.100)
def bodyparts(build, pose, step):
    b = dict(BODY, shw=BUILD[build]["shw"]); J = joints(b, POSES[pose]); J["build"] = build; Rc, Rp, c, nk, w = J["Rc"], J["Rp"], J["chs"], J["nck"], J["wst"]; mid = J["mid"]; o = {}; allp = np.array([v for k, v in J.items() if isinstance(v, np.ndarray) and v.shape == (3,) and k[:2] not in ("be", "kf")]); BB = lambda ks, m=.2: (np.min([J[k] for k in ks], 0) - m, np.max([J[k] for k in ks], 0) + m)
    loc = lambda P: (P - c) @ Rc; hem = lambda P: (P - J["pel"]) @ Rp
    # skin: neck and arms
    def necks(P):
        d = cone(P, nk - Rc[:, 2] * .05, J["hed"] - J["Rh"][:, 0] * .024, .070, .064)
        for y in (1, -1): d = smin(d, cone(P, nk + Rc @ A(.040, y * .016, -.030), J["hed"] + J["Rh"] @ A(-.024, y * .055, -.050), .018, .018), .012)
        return d
    o["neck"] = mesh(necks, *BB(["nck", "hed"], .16), step=step)
    for s in "LR": o["arm" + s] = mesh(lambda P: smin(uparm(P, J, s), loarm(P, J, s), .014), *BB(["sh" + s, "el" + s, "wr" + s], .13), step=step)
    # jersey: loose at the waist, thick sleeves, a hem
    def jersey(P):
        g = .014; d = trunk(P, J, g); d = d + folds(P, w - mid * .02, mid, Rc[:, 1], .0045, .050, .075) + folds(P, w - mid * .02, mid, -Rc[:, 1], .0060, .050, .080) + folds(P, w - mid * .01, mid + Rc[:, 1] * .35, Rc[:, 0], .0035, .055, .07) + folds(P, c - Rc[:, 2] * .08, Rc[:, 2] + Rc[:, 1] * .6, -Rc[:, 0], .004, .07, .12)
        for s in "LR":
            h, e = J["sh" + s], J["el" + s]; L = e - h; t = (P - h) @ L / (L @ L); q = smin(uparm(P, J, s, .017 + .010 * 0), cone(P, h, h + L * .62, .092, .080), .02) + folds(P, h + L * .30, L, -J["be" + s], .004, .040, .06); q = q - .005 * np.exp(-(((t - .60) / .022) ** 2)); q = smax(q, (t - .63) * np.linalg.norm(L), .008); d = smin(d, q, .035)
        d = smax(d, -(hem(P)[..., 2] - .035), .008); q = loc(P); r = np.sqrt((q[..., 0] - .030) ** 2 + (q[..., 1] * .95) ** 2 + ((q[..., 2] - .275) * .9) ** 2); return smax(d, .098 - r, .008)
    o["jersey"] = mesh(jersey, *BB(["shL", "shR", "elL", "elR", "pel", "nck", "chs"], .22), step=step); v = o["jersey"][0]; q = loc(v); side = np.clip((.050 + .10 * np.clip(-q[:, 2], 0, .3) - np.abs(q[:, 0] + .005)) / .008, 0, 1) * np.clip((np.abs(q[:, 1]) - .06) / .01, 0, 1) * np.clip((.075 - q[:, 2]) / .01, 0, 1); near = np.min([np.linalg.norm(np.cross(v - J["sh" + a], nrm(J["el" + a] - J["sh" + a])), axis=1) + 9 * (((v - J["sh" + a]) @ nrm(J["el" + a] - J["sh" + a])) < .09) for a in "LR"], 0); o["side"] = np.where(near < .115, 0, side)
    def collar(P): q = loc(P); r = np.sqrt((q[..., 0] - .030) ** 2 + (q[..., 1] * .95) ** 2 + ((q[..., 2] - .275) * .9) ** 2); return np.sqrt((trunk(P, J, .016)) ** 2 + (r - .101) ** 2) - .011
    o["collar"] = mesh(collar, *BB(["nck", "shL", "shR"], .10), step=step * .8)
    for s in "LR":
        h, e, y = J["sh" + s], J["el" + s], 1 if s == "L" else -1; L = nrm(e - h); out = nrm(nrm(L) * .25 + Rc[:, 1] * y * .75 + Rc[:, 2] * .55 + Rc[:, 0] * .12); Rs = frame(out, Rc[:, 0]); sc = h + out * .030
        def shell(P, g=0): q = (P - sc) @ Rs; return smax(ell(q, (0, 0, 0), (.122 + g, .136 + g, .146 + g)), -ell(q, (-.02, 0, 0), (.116, .126, .136)), .004)
        def cut(P): q = (P - sc) @ Rs; return -.040 - q[..., 0] + .55 * np.abs(q[..., 2]) ** 2 / .1
        def lame(P): t = (P - h) @ L; r = smin(uparm(P, J, s, .036), cone(P, h, h + L * .2, .108, .100), .02); q = (P - sc) @ Rs; return smax(smax(r, np.abs(t - .112) - .026, .008), .0 - ((P - h) @ nrm(Rc[:, 1] * y - L * (L @ Rc[:, 1] * y) + 1e-6)) + .0, .008)
        o["sho" + s] = mesh(lambda P: smax(shell(P), cut(P), .008), sc - .2, sc + .2, step=step * .8); o["shr" + s] = mesh(lambda P: np.sqrt(ell((P - sc) @ Rs, (0, 0, 0), (.123, .137, .147)) ** 2 + cut(P) ** 2) - .0105, sc - .2, sc + .2, step=step * .8); o["lam" + s] = mesh(lame, h - .2, h + .2, step=step * .9)
    def abpad(P): q = loc(P); y = np.abs(q[..., 1]); z = q[..., 2] + .160 + .10 * y; return smax(smax(trunk(P, J, .024), np.maximum(y - .112, np.abs(z) - .046), .012), -q[..., 0] + .0, .006) + .008 * np.exp(-((z / .006) ** 2)) + .008 * np.exp(-((q[..., 1] / .006) ** 2))
    o["ab"] = mesh(abpad, c - .32, c + .3, step=step * .9)
    def cuffs(P):
        d = 9
        for s in "LR": h, e = J["sh" + s], J["el" + s]; L = e - h; t = (P - h) @ L / (L @ L); d = np.minimum(d, smax(smin(uparm(P, J, s, .024), cone(P, h, h + L * .62, .098, .086), .02), np.abs(t - .575) * np.linalg.norm(L) - .010, .004))
        return d
    o["cuffs"] = mesh(cuffs, *BB(["shL", "shR", "elL", "elR"], .13), step=step)
    # the padded vest: a breastplate that carries the card art, its rim the card's frame, straps over the shoulders and a back
    def vest(P): return smin(trunk(P, J, .030), ell(P, c + Rc @ A(.060, 0, .040), (.092, .150, .110), Rc), .03)
    def shape(q): y, z = np.abs(q[..., 1]), q[..., 2]; return smax(smax(y - .148 - .12 * np.clip(z, -.1, .1), np.abs(z - .008) - .124, .040), (-(z + .112) + .42 * y) * .9, .02)
    def panel(P): q = loc(P); return smax(smax(vest(P), shape(q), .012), -q[..., 0] + .02, .006)
    def rim(P): q = loc(P); return np.where(q[..., 0] > .02, np.sqrt((vest(P) - .002) ** 2 + shape(q) ** 2) - .0145, 1)
    bb = (c - .30, c + .30); o["panel"] = mesh(panel, *bb, step=step * .8); q = loc(o["panel"][0]); o["paneluv"] = np.stack([q[:, 1] / .80, .50 + (q[:, 2] - .008) / .29], 1); o["rim"] = mesh(rim, *bb, step=step * .8)
    def straps(P): q = loc(P); y = np.abs(q[..., 1]); f = smax(trunk(P, J, .025), np.abs(y - .105) - .026, .006); f = smax(f, -(q[..., 2] - .10), .01); bk_ = smax(smax(trunk(P, J, .030), np.maximum(y - .125, np.abs(q[..., 2] - .06) - .12), .03), q[..., 0] + .02, .01); return np.minimum(f, bk_)
    o["straps"] = mesh(straps, *bb, step=step)
    def belt(P): q = (P - w) @ frame(np.cross(Rp[:, 1], mid), mid); return smax(trunk(P, J, .026), np.abs(q[..., 2] + .062) - .026, .008)
    o["belt"] = mesh(belt, *BB(["wst", "pel"], .24), step=step); Rm = frame(np.cross(Rp[:, 1], mid), mid); f = w + Rm @ A(0, 0, -.062); t = np.linspace(.02, .30, 200); d = trunk(f + Rm[:, 0] * t[:, None], J, .026); o["buckle"] = (Rm, f + Rm[:, 0] * t[np.argmin(np.abs(d))])
    # shorts, tights, knee shells
    def shorts(P):
        d = smax(trunk(P, J, .018), hem(P)[..., 2] - .10, .01)
        for s in "LR": h, n = J["hp" + s], J["kn" + s]; L = n - h; t = (P - h) @ L / (L @ L); q = smin(thigh(P, J, s, .016), cone(P, h, h + L * .62, .100, .102), .03) + folds(P, h + L * .10, L, J["kf" + s], .005, .050, .06) + folds(P, h + L * .42, L + J["Rp"][:, 1] * .1, -J["kf" + s], .004, .05, .07); q = q - .005 * np.exp(-(((t - .57) / .02) ** 2)); d = smin(d, smax(q, (t - .60) * np.linalg.norm(L), .008), .030)
        return d
    o["shorts"] = mesh(shorts, *BB(["pel", "hpL", "hpR", "knL", "knR"], .22), step=step); v = o["shorts"][0]; m = np.zeros(len(v))
    for s, y in (("L", 1), ("R", -1)): h, n = J["hp" + s], J["kn" + s]; L = nrm(n - h); f = J["kf" + s]; t = (v - h) @ L; q = v - h - t[:, None] * L; a = np.degrees(np.arctan2(q @ (np.cross(L, f) * -y * np.sign((np.cross(L, f) * -y) @ (Rp[:, 1] * y) + 1e-9)), q @ f)); mine = np.linalg.norm(q, axis=1) < .16; m = np.maximum(m, mine * (t > .03) * np.clip((26 - np.abs(a - 90)) / 4, 0, 1))
    o["sshort"] = m
    def stripe(P):
        d = 9
        for s, y in (("L", 1), ("R", -1)): h, n = J["hp" + s], J["kn" + s]; L = n - h; t = (P - h) @ L / (L @ L); d = np.minimum(d, smax(smin(thigh(P, J, s, .022), cone(P, h, h + L * .62, .116, .110), .03), np.abs(t - .555) * np.linalg.norm(L) - .012, .004))
        return d
    o["stripe"] = mesh(stripe, *BB(["hpL", "hpR", "knL", "knR"], .16), step=step)
    for s in "LR":
        n, a, f = J["kn" + s], J["an" + s], J["kf" + s]; L = a - n; H_ = n - J["hp" + s]
        def tights(P): return smin(smax(thigh(P, J, s, .004), -((P - J["hp" + s]) @ nrm(H_) - .16), .01) + folds(P, n - nrm(H_) * .06, H_, -f, .003, .032, .05), shin(P, J, s, .004) + folds(P, n + nrm(L) * .05, L, -f, .003, .03, .04), .014)
        o["leg" + s] = mesh(tights, *BB(["hp" + s, "kn" + s, "an" + s], .13), step=step)
        ax = nrm(nrm(H_) + nrm(L)); fr = nrm(f - ax * (f @ ax)) if np.linalg.norm(f - ax * (f @ ax)) > .1 else f; Rk = frame(fr, -ax); kc = n + fr * .046
        def pad(P): q = (P - kc) @ Rk; y = np.abs(q[..., 1]); d = smax(ell(q, (-.012, 0, 0), (.060, .082, .104)), -ell(q, (-.050, 0, 0), (.060, .070, .16)), .008); d = smax(d, -(q[..., 0] + .020), .006); return d - .006 * np.exp(-((np.abs(q[..., 2]) - .045 + .3 * y) / .009) ** 2)
        def sleeve(P): t = (P - n) @ ax; return smax(smin(thigh(P, J, s, .013), shin(P, J, s, .013), .02), np.abs(t) - .088, .010)
        o["pad" + s] = mesh(pad, kc - .15, kc + .15, step=step * .8); o["sl" + s] = mesh(sleeve, n - .18, n + .18, step=step)
        k = J["wr" + s]; e = J["el" + s]; u = nrm(k - e)
        def guard(P): t = (P - k) @ u; return smax(loarm(P, J, s, .014) - .004 * np.sin(t * 150) * 0 - .005 * np.exp(-((t + .10) / .010) ** 2), np.maximum(t - .02, -(t + .115)), .008)
        o["guard" + s] = mesh(guard, *BB(["wr" + s, "el" + s], .13), step=step)
    return o, J
def rigid(kind, s, st): return cached(("r", kind, s, st), ME, lambda: mesh(lambda P: handf(P, s, kind), (-.03, -.13, -.09), (.23, .13, .08), st)) if kind in ("fist", "open", "loose") else cached(("r", kind, s, st), ME, lambda: mesh(lambda P: bootf(P, kind, s), (-.12, -.11, -.13), (.26, .11, .22), st))
def person(id, at, yaw=0, pose="stand", expr="grin", s=1, up=None, tilt=(0, 0, 0), parent=None, wear=None, ring=True):
    p = CAST_A[id]; w = {**p, **(wear or {})}; st = .0115 * FINE; o, J = cached(("pb", p["build"], pose, st), ME, lambda: bodyparts(p["build"], pose, st)); F = Fig(at, yaw, s, tilt, up, parent); k = ("pb", p["build"], pose, st); ad = lambda n, m, **q: F.add(solid(k + (n,), o[n], **q), m)
    c, c2 = w["c"], w["c2"]; main, dark, trim, sk = cloth(c), cloth(mix(c, "#0b0a18", .62), .6, .3), cloth(c2, .6), painted(p["skin"], sss=.12); fr = framemat(w["frame"]); shell = mat(c, .26, coat=.8, bump=.1, bs=30); shell2 = mat(c2, .26, coat=.8)
    ad("neck", sk); pm = lambda k: np.concatenate([np.tile(lin(c2)[:3], (len(o[k]), 1)), o[k][:, None]], 1); kit = painted(c, .72, 0, 0, .35, .5, 190, "kit", var=.10, var2=mix(c, "#000000", .45)); ad("jersey", kit, paint=pm("side")); ad("collar", trim); ad("cuffs", trim); ad("panel", artmat(w["art"], c2, off=FOCUS.get(w["art"], 0), lift=.9), uv=o["paneluv"]); ad("rim", fr); ad("straps", dark); ad("belt", dark); ad("shorts", kit, paint=pm("sshort")); ad("ab", dark); ad("stripe", trim); R, t = o["buckle"]; F.add(box(.030, .110, .070, .014), fr, R, t + R[:, 0] * .010); F.add(box(.034, .070, .036, .010), shell, R, t + R[:, 0] * .014)
    for q in "LR":
        ad("sho" + q, shell); ad("shr" + q, fr); None
        ad("arm" + q, sk); ad("leg" + q, dark); ad("pad" + q, shell); ad("sl" + q, trim); ad("guard" + q, trim); F.add(solid(("hand", J["shape" + q], q), rigid(J["shape" + q], q, .0075 * FINE)), leather(c), J["Rh" + q], J["wr" + q], 1.24)
        for n, m in (("upper", leather(c)), ("sole", mat("#f3f1ea", .5)), ("cap", fr), ("strap", trim), ("tongue", trim)): F.add(solid(("boot", n, q), rigid(n, q, .0078 * FINE)), m, J["Rf" + q], J["an" + q], (1.10, 1.10, 1.0))
    head(F, J, {**w, "c2": c2}, expr, HK); F.J = J; return F
SK = ["#f2c6a4", "#e3a981", "#c68b5f", "#a06a42", "#7d4c2e", "#5a3621", "#523425"]
def Q(id, build, face, skin, hair, hc, iris, **k): p = CAST[id]; return dict(name=p["name"], c=p["c"], c2=p["c2"], art=p["art"], frame=p["frame"], build=build, face=face, skin=SK[skin], hair=hair, hc=hc, iris=iris, **k)
from mascot import CAST, ALL, FOUR, FOCUS
CAST_A = {"sam": Q("sam", "broad", 0, 1, "quiff", "#3a2216", "#3f7f8f"), "priya": Q("priya", "curvy", 1, 3, "tail", "#17100f", "#4a2a18"), "jo": Q("jo", "stocky", 3, 0, "ridge", "#c4622a", "#5a7a3a", beard=1), "nkechi": Q("nkechi", "lean", 2, 5, "afro", "#17100f", "#3a2016"),
 "ali": Q("ali", "lean", 3, 2, "curls", "#1c1412", "#4a2a18", beard=1), "kit": Q("kit", "broad", 0, 0, "bob", "#e0b252", "#3f6f9c"), "bart": Q("bart", "stocky", 0, 1, "bald", "#7a4a26", "#5a7a3a", beard=1), "freya": Q("freya", "curvy", 1, 0, "waves", "#e8c06a", "#3f7f8f"), "rowan": Q("rowan", "lean", 3, 1, "crop", "#c4622a", "#5a7a3a"), "hana": Q("hana", "lean", 1, 1, "bun", "#15100f", "#2a1812"),
 "bilal": Q("bilal", "broad", 2, 4, "crop", "#120d0c", "#3a2016", beard=1), "oskar": Q("oskar", "stocky", 3, 0, "quiff", "#d8a64a", "#3f6f9c"), "dev": Q("dev", "lean", 0, 3, "curls", "#15100f", "#3a2016"), "tamsin": Q("tamsin", "curvy", 1, 2, "waves", "#5a2416", "#4a2a18"), "lu": Q("lu", "broad", 2, 6, "locs", "#15100f", "#2a1812"), "marcus": Q("marcus", "broad", 2, 5, "ridge", "#15100f", "#3a2016")}
def warm_body(a): b, p = a; st = .0115 * FINE; cached(("pb", b, p, st), ME, lambda: bodyparts(b, p, st))
def warm_all(L):
    """L: (id, pose, expression)"""
    for k in ("fist", "open", "loose"): [rigid(k, s, .0075 * FINE) for s in "LR"]
    for k in ("upper", "sole", "cap", "strap", "tongue"): [rigid(k, s, .0078 * FINE) for s in "LR"]
    J = [("b", (CAST_A[i]["build"], p)) for i, p, e in L] + [("h", (CAST_A[i]["face"], e, CAST_A[i]["hair"], bool(CAST_A[i].get("beard")))) for i, p, e in L]; warm(_one, J)
def _one(a): (warm_body if a[0] == "b" else warm_head)(a[1])
