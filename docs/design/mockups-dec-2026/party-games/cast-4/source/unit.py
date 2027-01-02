"""What everybody in the squad is issued with: the suit, the boots, the gloves, the belt, the harness ring on the back and the charge cell.
Each of them then builds on it (squad.py)."""
from forge import *
import helmets as HM
def omega(r=.05, w=.014, foot=.020, gap=38):
    """The sign for resistance, as an outline."""
    a = np.radians(np.linspace(-90 + gap, 270 - gap, 40)); y0 = -r * math.cos(gap * RAD_); x0 = r * math.sin(gap * RAD_); arc = [(-x0 - foot - w * .2, y0), (-x0, y0)] + [(r * math.cos(t), r * math.sin(t)) for t in a[::-1]] + [(x0, y0), (x0 + foot + w * .2, y0)]; return LineString(arc).buffer(w / 2, cap_style="flat", join_style="mitre", mitre_limit=2)
class Body:
    """The surfaces a figure's plates lie on, in his or her own size."""
    def __init__(q, m, chest=(1, 1, 1), limb=1.0, trunk=None):
        q.m = m; J, B = m.J, m.B; Rc, Rp = J["Rc"], J["Rp"]; q.T = {}; q.S = {}; q.U = {}; q.F = {}; g = limb; q.dome = {}
        for s, sy in SG:
            l = B["leg"] * g; f = J["kf" + s]; o = Rp[:, 1] * sy; q.T[s] = Limb(J["hp" + s], J["kn" + s], f, o, [(-.1, .100 * l, .105 * l, .104 * l, .080 * l), (.25, .108 * l, .102 * l, .106 * l, .088 * l), (.55, .095 * l, .090 * l, .092 * l, .078 * l), (.85, .076 * l, .072 * l, .072 * l, .064 * l), (1.05, .070 * l, .064 * l, .066 * l, .060 * l)])
            q.S[s] = Limb(J["kn" + s], J["an" + s], f, o, [(-.25, .076 * l, .064 * l, .066 * l, .062 * l), (.02, .070 * l, .070 * l, .066 * l, .060 * l), (.28, .062 * l, .084 * l, .072 * l, .066 * l), (.55, .057 * l, .076 * l, .064 * l, .058 * l), (.85, .054 * l, .060 * l, .054 * l, .050 * l), (1.1, .056 * l, .062 * l, .055 * l, .052 * l)])
            h, e, w = J["sh" + s], J["el" + s], J["wr" + s]; a = B["arm"] * g; ax = norm(e - h); o = Rc[:, 1] * sy; o = o - ax * (o @ ax); o = norm(o) if np.linalg.norm(o) > .25 else -bend(J, s); fr = np.cross(ax, o); fr = fr if fr @ Rc[:, 0] > 0 else -fr
            q.U[s] = Limb(h, e, o, fr, [(-.1, .086 * a, .080 * a, .084 * a, .082 * a), (.35, .080 * a, .070 * a, .078 * a, .074 * a), (.7, .064 * a, .060 * a, .066 * a, .062 * a), (1.05, .060 * a, .058 * a, .060 * a, .058 * a)])
            Rw = J["Rhand" + s]; ax = norm(w - e); bk_ = Rw[:, 2] - ax * (Rw[:, 2] @ ax); bk_ = norm(bk_) if np.linalg.norm(bk_) > .2 else o; elb = -bend(J, s); fc = norm(bk_ + .45 * (elb - ax * (elb @ ax))); q.F[s] = Limb(e, w, fc, np.cross(ax, fc) if np.cross(ax, fc) @ (Rw[:, 0] + Rw[:, 1] * .3 + V(.01, 0, 0)) > 0 else -np.cross(ax, fc), [(-.12, .062 * a, .060 * a, .060 * a, .060 * a), (.10, .070 * a, .064 * a, .068 * a, .066 * a), (.35, .070 * a, .062 * a, .068 * a, .066 * a), (.75, .057 * a, .052 * a, .056 * a, .056 * a), (1.0, .050 * a, .048 * a, .050 * a, .050 * a)])
        w, d, _ = chest; q.C = Trunk(J, trunk or [(-.10, .112 * d, .128 * d, .150 * w, 2.3), (0, .118 * d, .130 * d, .156 * w, 2.4), (.09, .112 * d, .118 * d, .146 * w, 2.4), (.17, .110 * d, .114 * d, .142 * w, 2.4), (.28, .132 * d, .130 * d, .172 * w, 2.5), (.38, .156 * d, .146 * d, .200 * w, 2.7), (.46, .156 * d, .150 * d, .212 * w, 2.8), (.54, .124 * d, .138 * d, .190 * w, 2.5), (.61, .086 * d, .104 * d, .120 * w, 2.2), (.70, .084 * d, .092 * d, .094 * w, 2.1)])
    def pads(q, c, size=(.112, .150, .105, .100), off=.0):
        for s, sy in SG: h, R = q.m.shoulder(s); q.dome[s] = Dome(h + R[:, 2] * off, R, *size)
        return q.dome
def twin(m, name, car, p, base, h=.008, gap=.012, light="light", r=.006, back=.004, **k):
    """Two sheets side by side with stored light between them: a capacitor, worn as armour."""
    m.plate(name, car, p, h, base, .0025, r, **k); G = rounded(Polygon(car.pts(p)).buffer(0), r).buffer(-back); m.plate(light, car, G, gap, base + h - .001, .001, 0); m.plate(name, car, p, h, base + h + gap - .002, .0028, r, **k)
def yoke(m, B, name="mine", z0=.520, z1=.585, base=.010, h=.013, **k):
    """Plates over the tops of the shoulders, so nothing is bare between chest and neck."""
    for sy in (1, -1): m.plate(name, B.C, [(sy * 44, z0 + .012), (sy * 74, z0), (sy * 128, z0), (sy * 150, z0 + .010), (sy * 146, z1), (sy * 48, z1)], h, base, .003, .008, **k)
def gorget(m, B, name="mine", z0=.560, z1=.625, drop=.020, base=.012, out=.0, r=.008, arc=179.9, **k):
    c = B.C; m.plate(name, c, [(-arc, z0), (-60, z0 - drop * .3), (-24, z0 - drop), (24, z0 - drop), (60, z0 - drop * .3), (arc, z0), (arc, z1), (60, z1), (26, z1 - drop * 1.2), (-26, z1 - drop * 1.2), (-60, z1), (-arc, z1)], .014, base, .004, r if arc < 179 else 0, **k)
def suitup(m, thick=.005):
    """The undersuit: the Captain's body and folds, in heavier cloth, with ribbed joints."""
    J = m.J; o = body.cloth; body.cloth = lambda P, J: o(P, J) - thick
    try: m.base(sole=1.0, cuffs=False)
    finally: body.cloth = o
    for k in [k for k in m.out if k.startswith(("boot", "sole"))]: m.out.pop(k)
    m.seal(ring=.022, half=.012); m.out.pop("armourneck", None)
    if m.out.get("seal") is not None: m.out["rubber_neck"] = m.out.pop("seal")
def boots(m, B, name="mine", cap="steel", shaft=True, tall=.0):
    """Fighting boots: a lugged sole, a steel toe, plates down the instep and straps over them."""
    J, q = m.J, m.B["foot"]
    for s, sy in SG:
        an, Rf, k = J["an" + s], J["Rfoot" + s], J["kn" + s]; g = lambda x, y, z: an + Rf @ V(x * q, y * q, z); out = [(-.086, -.034), (-.066, -.050), (.02, -.048), (.09, -.056), (.142, -.050), (.182, -.026), (.190, .004), (.180, .030), (.140, .052), (.08, .056), (.02, .046), (-.066, .046), (-.086, .030)]
        out = [(x * q, y * q * (1 if sy > 0 else -1)) for x, y in out]; R = np.stack([Rf[:, 0], Rf[:, 1], Rf[:, 2]], 1); P0 = Polygon(out).buffer(0)
        m.plate("rubber", Flat(g(0, 0, -.108), R), rounded(P0, .012), .017, bev=.003, r=0, lines=[([(x * q, -.1), (x * q, .1)], .009, .010) for x in ()], step=.02); m.plate("rubber", Flat(g(0, 0, -.092), R), rounded(P0.buffer(-.005), .012), .020, bev=.006, r=0, step=.02)
        for x in np.arange(-.070, .175, .024): m.block("rubber", g(x, 0, -.104), np.stack([Rf[:, 0], Rf[:, 1], -Rf[:, 2]], 1) if True else R, (.0075, .040 if x < .15 else .026), .0075, .002, .0012)
        def boot(P):
            d = ell(P, g(-.022, 0, -.046), Rf, (.068 * q, .052 * q, .056)); d = smin(d, ell(P, g(.080, .002 * sy, -.058), Rf, (.100 * q, .054 * q, .042)), .045); d = smin(d, cone(P, g(0, 0, .03), g(.056, 0, -.034), .054 * q, .044 * q), .025); d = smin(d, cone(P, an + (k - an) * .42, an, .062 * m.B["leg"], .055 * m.B["leg"]), .020); return smax(d + folds(P, g(.020, 0, -.004), norm(Rf @ V(.6, 0, -.8)), Rf[:, 0], .0032, .026, .034), -((P - g(0, 0, -.084)) @ Rf[:, 2]), .004)
        m.put("boot" + s, boot, an + (k - an) * .15, .28, .0046)
        fld = lambda P: ell(P, g(.078, .002 * sy, -.066), Rf, (.114 * q, .062 * q, .060)); toe = lambda P: smax(fld(P), planes(local(P, an, Rf), [((0, 0, -1), .084), ((-1, 0, -.35), -.074 * q), ((0, .6, .8), .036)], .006), .003); m.put(cap + "_toe" + s, toe, g(.12, 0, -.05), .13, .0036)
        heel = lambda P: smax(boot(P) - .010, planes(local(P, an, Rf), [((0, 0, -1), .086), ((1, 0, .25), -.040 * q), ((0, 0, 1), -.022)], .005), .003); m.put(cap + "_heel" + s, heel, g(-.06, 0, -.05), .10, .0036)
        A_ = Limb(g(.012, 0, .035), g(.088, 0, -.040), Rf @ V(.6, 0, .8), Rf[:, 1] * sy, [(-.1, .052 * q, .05, .054 * q, .054 * q), (.5, .048 * q, .05, .054 * q, .054 * q), (1.1, .044 * q, .05, .054 * q, .054 * q)])
        for i in range(3): t = .06 + .31 * i; m.plate(name if i == 0 else "steel", A_, [(-58, t), (-40, t - .06), (40, t - .06), (58, t), (58, t + .24), (34, t + .30), (-34, t + .30), (-58, t + .24)], .007, .004 + .002 * (2 - i), .0018, .003)
def gloves(m, B, name="mine", knuckle="steel"):
    """A cuff, a plate on the back of the hand and guards on the knuckles."""
    J = m.J
    for s, sy in SG:
        w, Rw, sh = J["wr" + s], J["Rhand" + s], J["shape" + s]; h = m.B.get("hand", .98); c = B.F[s]; m.plate("rubber", c, [(-178, .93), (178, .93), (178, 1.10), (-178, 1.10)], .008, .001, .003, 0, lines=[([(-180, t), (180, t)], .004, .003) for t in (.985, 1.04)])
        o = w + Rw @ V(.052 * h, 0, .026 * h); R = np.stack([Rw[:, 1], Rw[:, 0], Rw[:, 2]], 1); m.plate(name, Flat(o, R), [(-.026, -.030), (.026, -.030), (.034, .010), (.028, .030), (-.028, .030), (-.034, .010)], .010, 0, .004, .004, lines=[([(0, -.03), (0, .03)], .002, .0015)], step=.02)
        for i in range(4): m.block(knuckle, w + Rw @ V(.094 * h, (.030 - .020 * i) * h, .019 * h), R, (.0085, .009), .010, .003, .003)
def belt(m, B, name="web", z=.052, half=.020, buckle="brass", pouches=((62, 1), (92, .8), (-62, 1), (-92, .8), (128, 1), (-128, 1))):
    c = B.C; m.plate(name, c, [(-179.9, z - half), (179.9, z - half), (179.9, z + half), (-179.9, z + half)], .007, .010, .0015, 0, step=.014); p, R = c.frame(V(0, z)); m.block("steel", p + R[:, 2] * .014, R, (.036, .027), .008, .007, .002, fields=[([(-.026, -.017), (.026, -.017), (.026, .017), (-.026, .017)], -.002, .0015)])
    m.plate(buckle, Flat(p + R[:, 2] * .019, R), hexbolt(.036), .005, 0, .0012, 0, step=.02)
    for a, k in pouches: m.pouch("canvas", c, (a, z - .012), (.029 * k, .036 * k), .030, .014)
def harness(m, B, name="web", ring=True, z0=.10):
    """The straps that hold it all on, and the ring between the shoulders: where a line clips on, and where the Captain's cape does."""
    c = B.C
    for sy in (1, -1): m.plate(name, c, LineString(c.pts([(sy * 160, .07), (sy * 158, .30), (sy * 150, .50)])).buffer(.013, cap_style="flat"), .005, .004, .0012, 0)
    if ring: p, R = c.frame(V(180 * c.K, .455)); return p, R
def facing(o, n, d): return (o, n) if ((o[0] - n[0]) @ d).mean() > 0 else (n, o)
def tails(m, rows, sleeve=True, cuff=.078, waist=True, thick=.022, close=.030, top=.098, out=.16, name="drape"):
    """A coat over the suit: a wrap at the waist, sleeves, and panels hung from the belt. rows: (degrees round, half width, length)."""
    J = m.J; Rc, Rp = J["Rc"], J["Rp"]; mid = norm(Rc[:, 2] + Rp[:, 2]); w0 = J["wst"]; st = m.pose["name"].endswith(("stand", "win")); fl = [norm(V(*v)) for v in flow_of(m.pose["name"])]
    if waist: m.put(name + "_waist", lambda P: smax(smax(torso(P, J) - thick, np.abs((P - w0) @ mid - .02) - .125, .006), close - np.abs((P - w0) @ Rc[:, 1]) - 9 * ((P - w0) @ Rc[:, 0] < 0), .004), w0, .27, .0046)
    for i, (az, wd, ln) in enumerate(rows):
        a = az * RAD; rd = Rp @ V(math.cos(a), math.sin(a), 0); tn = Rp @ V(-math.sin(a), math.cos(a), 0); p0 = J["pel"] + Rp @ V(0, 0, top) + rd * (.150 * m.B["wd"] if abs(az) < 80 else .136 * m.B["ww"])
        if st: pts = [p0] + [p0 - Rp[:, 2] * ln * t + rd * (out * 2 * t ** 1.3 * ln + (.050 if abs(az) < 80 else .02) * min(1, t * 3)) + fl[1] * .08 * t * t for t in (.25, .5, .75, 1)]
        else: pts = [p + rd * (.05 + .15 * j / 4) for j, p in enumerate(flow(m.pose["name"], p0, ln, 5, .02 * (i % 3)))]; pts[0] = p0
        o, n = facing(*sheet(pts, tn, [wd * .72, wd * .86, wd, wd * 1.18, wd * 1.34], 1.6, .020, i * .9, .009, 51, 81, lambda u: 1 - .012 * math.cos(u * 5 + i), .06), rd); m.lay(f"{name}_skirt{i}", o); m.lay(f"lining_skirt{i}", n)
    if sleeve:
        for s, sy in SG: h, e, w = J["sh" + s], J["el" + s], J["wr" + s]; ax = norm(w - e); ua = norm(e - h); A = m.B["arm"]; m.put(name + "_sleeve" + s, lambda P: smax(smin(cone(P, h, e, .092 * A, .074 * A), cone(P, e, w, .073 * A, cuff * A), .03) + folds(P, e, norm(ax + ua), bend(J, s), .005, .046, .07), np.maximum(-.02 - (P - h) @ ua, (P - w) @ ax + .075), .006), e, .40, .0052)
def crown(m, X, p, name="mine", h=.013, k=1.42, base=.0015, **kw): m.plate(name, X, rounded(shapely.affinity.scale(Polygon(p), k, k, origin=(0, 0)), .012), h, base, .004, 0, raw=True, step=.008, **kw)
def behind(m, B, blade="mine", lat="mine", tail="mine", ham="mine", calf=None, z=0.):
    """What the runner in front of the camera shows you: shoulder blades, sides, seat, thighs and calves."""
    c = B.C
    for sy in (1, -1):
        m.plate(blade, c, [(sy * 100, .400), (sy * 126, .365), (sy * 160, .390), (sy * 164, .480), (sy * 146, .520), (sy * 108, .505)], .012, .006, .0035, .010, lines=[([(sy * 90, .445), (sy * 170, .440)], .003, .003)]); m.plate(lat, c, [(sy * 128, .205), (sy * 160, .190), (sy * 163, .340), (sy * 130, .345)], .011, .006, .0032, .010); m.screw(c, (sy * 118, .415), .0052, base=.018); m.screw(c, (sy * 146, .330), .0052, base=.017)
        if tail: m.plate(tail, c, [(sy * 122, -.050), (sy * 150, -.075), (sy * 168, -.060), (sy * 170, .012), (sy * 120, .014)], .010, .022, .003, .008)
    for s, sy in SG:
        t, g = B.T[s], B.S[s]
        if ham: m.plate(ham, t, [(140, .14), (180, .20), (220, .14), (214, .50), (180, .58), (146, .50)], .011, .006, .003, .008, lines=[([(130, .34), (230, .34)], .003, .003)])
        if calf: m.plate(calf, g, [(132, .20), (180, .13), (228, .20), (220, .58), (180, .72), (140, .58)], .012, .006, .0032, .008, lines=[([(120, .36), (240, .36)], .003, .003)])
def sleeves(m, B, name="mine", lo=.44, hi=.84, elbow=True):
    for s, sy in SG:
        u, f = B.U[s], B.F[s]; m.plate(name, u, [(-66, lo + .06), (0, lo), (66, lo + .06), (72, hi - .08), (0, hi + .04), (-72, hi - .08)], .011, .005, .0032, .008, lines=[([(-80, .64), (80, .64)], .003, .003)])
        if elbow: m.plate("rubber", u, [(-179, .84), (179, .84), (179, 1.02), (-179, 1.02)], .006, .002, .002, 0, lines=[([(-180, x), (180, x)], .005, .004) for x in (.88, .93, .98)])
