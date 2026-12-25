"""What every hero in the cast shares with Captain Joulz: his skeleton, his suit and its folds, his boots and gloves, his way of cutting plates.
Same source, same method (captain/ is his signed source, unchanged). Here his figure can be made slighter, taller, broader or heavier.
x forward, y the figure's left, z up, the ground at z = 0; he stands 2.0 tall."""
import sys, os, math; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, "captain"), os.path.join(os.path.dirname(os.path.dirname(HERE)), "characters", "source")]
import numpy as np
import captain as C, human as H, hero as HR, sculpt as K
from captain import V, bounds, cone, ell, box, frame, norm, poly2, rot, smax, smin
from hero import BOLT, local, mesh, planes
from human import folds, shell
from helmets import az_of
from sculpt import H as Hd, F as Ft, P_, curve
# ------------------------------------------------------------------------------------------- builds
B0 = dict(thigh=.462, shin=.446, ank=.108, hipw=.098, hipz=.040, low=.155, mid=.230, neck=(0, 0, .225), nl=.038, hoff=(.030, 0, .128), shw=.238, shx=-.012, shz=.135, upper=.325, fore=.300,
          cw=1, cd=1, ch=1, ww=1, wd=1, hw=1, arm=1, leg=1, nk=1, hand=.98, foot=1, k=1, head=1)
def build_of(**k): return {**B0, **k}
def joints(B, pose):
    J = K.joints(B, pose); J["B"] = B
    for s in "LR": J["Rhand" + s], J["Rfoot" + s] = J.pop("Rh" + s), J.pop("Rf" + s); J["shape" + s] = {"loose": "rest"}.get(J["shape" + s], J["shape" + s])
    J["Rh"] = rot(*pose["head"]); return J
def fwd(J, s): return J["kf" + s]
def bend(J, s): return J["be" + s]
# ------------------------------------------------------------------------------------------- the body in its suit
def torso(P, J):
    Rc, Rp, c, B = J["Rc"], J["Rp"], J["chs"], J["B"]; w, dp, hh = B["cw"], B["cd"], B["ch"]; g = lambda x, y, z: c + Rc @ V(x * dp, y * w, z * hh)
    d = ell(P, g(-.008, 0, .030), Rc, (.120 * dp, .182 * w, .182 * hh))
    for sy in (1, -1):
        d = smin(d, ell(P, g(.058, sy * .076, .066 - B.get("bust", 0)), Rc, (.060 * dp, .092 * w, .066 * hh)), .030)
        d = smin(d, cone(P, g(-.030, sy * .158, .060), J["wst"] + Rp @ V(-.012, sy * .076 * B["ww"], .010), .064 * w, .052 * B["ww"]), .045)
        d = smin(d, cone(P, J["nck"] - Rc[:, 2] * .030 - Rc[:, 0] * .018, J["sh" + ("L" if sy > 0 else "R")] + Rc[:, 2] * .014, .062 * B["nk"], .064 * B["arm"]), .034)
        d = smin(d, ell(P, J["pel"] + Rp @ V(-.050, sy * .062 * B["hw"], -.046), Rp, (.060 * B["leg"], .070 * B["hw"], .076)), .030)
    d = smin(d, ell(P, J["wst"] + Rp @ V(0, 0, .015), Rp, (.096 * B["wd"], .133 * B["ww"], .150)), .050)
    return smin(d, ell(P, J["pel"] + Rp @ V(-.004, 0, .010), Rp, (.102 * B["wd"], .134 * B["hw"], .095)), .045)
def upper(P, J, s):
    h, e, a = J["sh" + s], J["el" + s], J["B"]["arm"]; b, L = bend(J, s), e - h; o = norm(np.cross(b, L)); o = o if o @ (h - J["chs"]) > 0 else -o; d = cone(P, h, e, .072 * a, .048 * a)
    d = smin(d, cone(P, h + o * .014, h + L * .40 + o * .012, .082 * a, .050 * a), .020); d = smin(d, cone(P, h + L * .40 + b * .020 * a, h + L * .74 + b * .014, .058 * a, .048 * a), .014); return smin(d, cone(P, h + L * .24 - b * .020 * a, h + L * .62 - b * .016, .058 * a, .046 * a), .014)
def lower(P, J, s):
    e, w, a = J["el" + s], J["wr" + s], J["B"]["arm"]; b, L = bend(J, s), w - e; b = b - norm(L) * (b @ norm(L)); b = norm(b) if np.linalg.norm(b) > .05 else frame(L, V(0, 0, 1))[:, 2]; o = norm(np.cross(b, L)); d = cone(P, e, w, .047 * a, .033 * a)
    d = smin(d, cone(P, e + L * .04 + o * .016 * a, e + L * .42 + o * .006, .048 * a, .041 * a), .016); return smin(d, cone(P, e + L * .08 - o * .014 * a, e + L * .44 - o * .004, .047 * a, .040 * a), .016)
def thigh(P, J, s):
    h, k, f, sy, l = J["hp" + s], J["kn" + s], fwd(J, s), 1 if s == "L" else -1, J["B"]["leg"]; L = k - h; o = norm(np.cross(L, f)) * sy; o = o if o @ (J["Rp"][:, 1] * sy) > 0 else -o; d = cone(P, h, k, .092 * l, .056 * l)
    d = smin(d, cone(P, h + L * .14 + f * .028 * l + o * .004, h + L * .66 + f * .020 + o * .008, .088 * l, .064 * l), .022); d = smin(d, cone(P, h + L * .70 + f * .016 - o * .020, h + L * .86 + f * .014 - o * .018, .044 * l, .038 * l), .018); return smin(d, cone(P, h + L * .24 - f * .018, h + L * .72 - f * .018, .076 * l, .050 * l), .026)
def shin(P, J, s, soft=.018):
    k, a, f, sy, l = J["kn" + s], J["an" + s], fwd(J, s), 1 if s == "L" else -1, J["B"]["leg"]; L = a - k; f = norm(f - norm(L) * (f @ norm(L))); o = norm(np.cross(L, f)) * sy; d = cone(P, k + f * .004, a, .050 * l, .036 * l); d = smin(d, ell(P, k + f * .016, frame(f, -L), (.040 * l, .042 * l, .052)), .016)
    for g, r in ((1, .047), (-1, .044)): d = smin(d, cone(P, k + L * .14 - f * .026 + o * g * .016, k + L * .40 - f * .024 + o * g * .012, r * l, (r - .008) * l), soft)
    return d
def neck(P, J):
    Rc, n = J["Rc"], J["B"]["nk"]; d = cone(P, J["nck"] - Rc[:, 2] * .05, J["hed"] - J["Rh"][:, 0] * .024, .060 * n, .054 * n)
    for sy in (1, -1): d = smin(d, cone(P, J["nck"] + Rc @ V(.040, sy * .016, -.030), J["hed"] + J["Rh"] @ V(-.024, sy * .046, -.050), .016 * n, .017 * n), .012)
    return d
def cloth(P, J):
    d = smin(torso(P, J), neck(P, J), .026); mid = norm(J["Rp"][:, 2] + J["Rc"][:, 2]); c = J["wst"] - mid * .035
    for sg in (1, -1): d = d + folds(P, c, mid, sg * J["Rc"][:, 1], .0024, .034, .05)
    for s in "LR":
        h, e, w, hp, k, a = (J[n + s] for n in ("sh", "el", "wr", "hp", "kn", "an")); b, f = bend(J, s), fwd(J, s)
        u = upper(P, J, s) + folds(P, e - norm(e - h) * .050, norm(e - h), b, .0034, .030, .045); l = lower(P, J, s) + folds(P, e + norm(w - e) * .040, norm(w - e), b, .0026, .027, .030)
        t = thigh(P, J, s) + folds(P, k - norm(k - hp) * .060, norm(k - hp), -f, .0040, .036, .060) + folds(P, hp + norm(k - hp) * .070, norm(k - hp), f, .0034, .042, .050); g = shin(P, J, s) + folds(P, k + norm(a - k) * .030, norm(a - k), -f, .0034, .030, .040)
        d = smin(d, smin(u, l, .012), .030); d = smin(d, smin(t, g, .014), .026)
    return d
# ------------------------------------------------------------------------------------------- a figure being built
ONLY = os.environ.get("ONLY")  # "head": only what is near the head, for a quick close look
class Make:
    """Collects the parts. A part's name begins with the surface it wears (looks.py): cloth, armour, mine, trim, heavy, pale, dark, seal, glove, boot, sole, visor, light, drape, lining, seam."""
    def __init__(m, B, pose, fine): m.B, m.J, m.fine, m.out, m.pose = B, joints(B, pose), fine, {}, pose
    def put(m, name, f, c, r, step=.0042):
        c = np.asarray(c, float)
        if ONLY == "head" and np.linalg.norm(c - m.J["hed"]) > .36 + (r if r > .3 else 0) * .3: return
        p = mesh(f, c - r, c + r, step * m.fine)
        if p is not None: m.out[name] = p
    def lay(m, name, vf): m.out[name] = vf
    def seam(m, name, field, line, c, r, w=.0021): m.put("seam" + name, lambda P: smax(field(P) - .0014, line(P) - w, .0008), c, r, .0030)
    def base(m, sole=1.0, cuffs=True):
        J, B = m.J, m.B; lo, hi = bounds(J, [k for k in J if k[:2] in ("sh", "el", "wr", "hp", "kn", "an", "pe", "ws", "ch", "nc", "he") and k not in ("shapeL", "shapeR")], .22); m.out["cloth"] = mesh(lambda P: cloth(P, J), lo if ONLY != "head" else J["chs"] - .3, hi, .0064 * m.fine)
        for s, sy in (("L", 1), ("R", -1)):
            e, w, k, an, Rw, Rf = J["el" + s], J["wr" + s], J["kn" + s], J["an" + s], J["Rhand" + s], J["Rfoot" + s]; ax = norm(w - e); G = B.get("hand" + s, B["hand"]); shp = J["shape" + s]; m.put("glove" + s, lambda P: G * H.hand(w + (P - w) / G, w, Rw, s, shp), w, .26, .0036)
            if cuffs: m.put("glovecuff" + s, lambda P: smax(cone(P, e, w + ax * .03, .040 * B["arm"], .038 * B["arm"]), np.abs((P - w) @ ax + .004) - .013, .004), w, .09, .0036)
            q = B["foot"]; g = lambda x, y, z: an + Rf @ V(x * q, y * q, z)
            def boot(P):
                d = ell(P, g(-.020, 0, -.048), Rf, (.062 * q, .046 * q, .054)); d = smin(d, ell(P, g(.078, .004 * sy, -.066), Rf, (.092 * q, .048 * q, .034)), .045); d = smin(d, cone(P, g(0, 0, .02), g(.052, 0, -.040), .047 * q, .038 * q), .025); d = smin(d, cone(P, an + (k - an) * .34, an, .052 * B["leg"], .044 * B["leg"]), .020)
                return smax(d + folds(P, g(.022, 0, -.010), norm(Rf @ V(.6, 0, -.8)), Rf[:, 0], .0022, .024, .030), -((P - g(0, 0, -.086)) @ Rf[:, 2]), .004)
            m.put("boot" + s, boot, an, .25, .0046)
            def sol(P):
                p = (P - an) @ Rf; x, y = p[..., 0] / q, p[..., 1] / q; e2 = np.minimum(np.sqrt(((x + .020) / .066) ** 2 + (y / .049) ** 2) - 1, np.sqrt(((x - .088) / .096) ** 2 + ((y - .004 * sy) / .053) ** 2) - 1) * .055 * q; br = smax(np.abs(x - .04) - .06, np.abs(y) - .040); return smax(smin(e2, br, .02), np.abs(p[..., 2] + .095) - .013 * sole, .004)
            m.put("sole" + s, sol, an, .25, .0046)
    def belt(m, up=.066, half=.021, buckle=True, lift=.010, name="armourbelt"):
        J = m.J; Rp = J["Rp"]; bc = J["pel"] + Rp @ V(0, 0, up); m.put(name, lambda P: smax(torso(P, J) - lift, np.abs((P - bc) @ Rp[:, 2]) - half, .005), bc, .25, .0044)
        if buckle: m.put("trimbuckle", lambda P: planes(local(P, bc + Rp @ V(.100 * m.B["wd"], 0, 0), Rp), [((1, 0, .30), .020), ((1, 0, -.30), .020), ((0, .94, .34), .036), ((0, .94, -.34), .036), ((0, 0, 1), .027), ((0, 0, -1), .027), ((-1, 0, 0), .03)], .004), bc, .20, .0038)
        return bc
    def ribs(m, rows=((-.075, .034), (-.004, .030)), wide=.092, lift=.009, name="armour"):
        """Plates over the stomach, one row under another, split down the middle."""
        J = m.J; mid = norm(J["Rp"][:, 2] + J["Rc"][:, 2]); R = frame(np.cross(J["Rp"][:, 1], mid), mid)
        for i, (z0, h) in enumerate(rows): m.put(f"{name}_rib{i}", lambda P: (lambda q: smax(smax(torso(P, J) - lift, np.abs(q[..., 2] - z0 - .12 * np.abs(q[..., 1])) - h, .005), smax(smax(np.abs(q[..., 1]) - wide * m.B["ww"] + .10 * (.05 - q[..., 2]), .0035 - np.abs(q[..., 1]), .003), -q[..., 0], .003), .004))((P - J["wst"]) @ R), J["wst"], .22, .0040)
    # ---- chest
    def chest(m, pl, low, slope, top=.222, neckr=.122, arm=.098, armz=.105, armw=.262, back=.03, name="armourchest", trim=True, valley=.045):
        """A breastplate: his ellipsoid cut by planes, its lower edge at `low` in the middle and climbing by `slope`."""
        J, B = m.J, m.B; Rc, c = J["Rc"], J["chs"]; S = V(B["cd"], B["cw"], B["ch"]); sm = min(S)
        def f(P, lift=0., lo=0.):
            q = local(P, c, Rc) / S; x, y, z = q[..., 0], q[..., 1], q[..., 2]; d = ell(q, V(-.004, 0, .026), np.eye(3), (.166, .232, .250)); a, b = np.abs(y - .146 + .15 * np.clip(-z, 0, .15)), 0
            d = smin(d, cone(q, V(-.030, .146, .050), V(-.010, .112, -.10), .072, .060), .030); d = smax(d, planes(q, pl, .007) + valley * np.clip(.030 - y, 0, 1), .010) - lift; fr = np.clip(x * 5 + .5, 0, 1)
            d = smax(d, (-(z - low + lo) + slope * y * fr - back * (1 - fr)) * .93, .005); d = smax(d, z - top, .006); d = smax(d, neckr - lift * .5 - np.sqrt((x - .020) ** 2 + (y * .94) ** 2 + ((z - .262) * .92) ** 2), .006); return smax(d, arm - np.sqrt((x + .004) ** 2 + (y - armw) ** 2 + (z - armz) ** 2 * .62), .006) * sm
        r = .34 * max(1, B["cw"]); m.put(name, f, c, r, .0044)
        if trim: m.put("trimchest", lambda P: smax(smax(f(P, .004), -f(P, .02, -.012), .002), -f(P, -.007, .05), .002), c, r, .0038)
        m.cf, m.cr = f, r; return f
    def on_chest(m, name, shape, lift=.006, step=.0034, back=False):
        """Something lying on the breastplate; shape(y to the figure's right, z) below nought is inside."""
        J = m.J; Rc, c = J["Rc"], J["chs"]
        def f(P): q = (P - c) @ Rc; return smax(smax(m.cf(P, lift), shape(-q[..., 1], q[..., 2]), .003), (1 if back else -1) * q[..., 0], .003)
        m.put(name, f, c, m.cr, step)
    # ---- limbs
    def bracer(m, s, name="mine", t0=.10, t1=.90, arc=118, thick=.013, flare=.010, v0=.16, v1=-.10, trim=True, light=False, field=None, ridge=0):
        J = m.J; e, w = J["el" + s], J["wr" + s]; Rw = J["Rhand" + s]; ax = norm(w - e); back = Rw[:, 2] - ax * (Rw[:, 2] @ ax); back = norm(back) if np.linalg.norm(back) > .2 else J["Rc"][:, 1]; elb = -bend(J, s); fc = norm(back + .55 * (elb - ax * (elb @ ax))); L = np.linalg.norm(w - e); c, r = (e + w) / 2, L / 2 + .13 * max(1, m.B["arm"]); fl = lambda P: flare * np.clip(.30 - (P - e) @ ax / L, 0, .4) / .3; kl = lambda P: ridge * np.exp(-(((P - e) @ np.cross(ax, fc) / .012) ** 2)) * (((P - e) @ fc) > 0); base = field or (lambda P: lower(P, J, s))
        f = lambda P, l=0., a=t0, b=t1, g=arc: shell(base(P) - thick - fl(P) - kl(P) - l, P, e, w, fc, a, b, g, v0=v0, v1=v1); m.put(name + "fore" + s, f, c, r, .0040)
        if trim: m.put("trimfore" + s, lambda P: f(P, .004, t1 - .12, t1 - .04), c, r, .0034)
        if light: m.put("lightfore" + s, lambda P: f(P, .0035, t0 + .22, t1 - .20, 9), c, r, .0026)
        return f, fc, ax
    def greave(m, s, name="mine", t0=-.135, t1=.86, arc=104, thick=.014, v0=.24, v1=-.07, keel=.010, trim=True, light=False, seam=True):
        J = m.J; k, an, f = J["kn" + s], J["an" + s], fwd(J, s); sx = norm(an - k); fs = norm(f - sx * (f @ sx)); c, r = (k + an) / 2, np.linalg.norm(an - k) / 2 + .16 * max(1, m.B["leg"]); kl = lambda P: keel * np.exp(-((((P - k) @ np.cross(sx, fs)) / .020) ** 2)) * (((P - k) @ fs) > 0)
        g = lambda P, l=0., a=t0, b=t1, q=arc: shell(shin(P, J, s, .03) - thick - kl(P) - l, P, k, an, fs, a, b, q, v0=v0, v1=v1); m.put(name + "shin" + s, g, c, r, .0044)
        if trim: m.put("trimshin" + s, lambda P: smax(g(P, .004), -g(P, .03, t0 + .035, 1.3), .002), c, r, .0036)
        if light: m.put("lightshin" + s, lambda P: g(P, .0035, .20, .62, 7), c, r, .0026)
        if seam: m.seam("shin" + s, g, lambda P: np.abs(shell(np.full(P.shape[:-1], -9.), P, k, an, fs, .11, 9, 999, v0=.20)), c, r)
        return g, fs, sx
    def cuisse(m, s, name="armour", t0=.22, t1=.78, arc=70, thick=.012, v0=.10, v1=-.14, out=.5, light=False):
        J = m.J; h, k, sy = J["hp" + s], J["kn" + s], 1 if s == "L" else -1; f = norm(fwd(J, s) + J["Rp"][:, 1] * sy * out); g = lambda P, l=0., a=t0, b=t1, q=arc: shell(thigh(P, J, s) - thick - l, P, h, k, f, a, b, q, v0=v0, v1=v1); c, r = (h + k) / 2, np.linalg.norm(k - h) / 2 + .13 * m.B["leg"]; m.put(name + "thigh" + s, g, c, r, .0046); m.seam("thigh" + s, g, lambda P: np.abs(shell(np.full(P.shape[:-1], -9.), P, h, k, f, t0 + .09, 9, 999, v0=v0)), c, r)
        if light: m.put("lightthigh" + s, lambda P: g(P, .0035, t0 + .16, t1 - .16, 7), c, r, .0026)
        return g
    def shoulder(m, s):
        """The frame a shoulder plate sits in: across, down the arm, outward; a raised arm takes it round."""
        J = m.J; Rc, h, e, sy = J["Rc"], J["sh" + s], J["el" + s], 1 if s == "L" else -1; a = norm(e - h); o = Rc @ V(0, sy, 0); r = float(np.clip(a @ Rc[:, 2] + .15, 0, 1)); u = norm(o * .98 + (Rc[:, 2] * .55 - a * .30) * (1 - r) - a * (o @ a) * r); down = norm(a - u * (a @ u)) if abs(a @ u) < .98 else Rc[:, 0]; ac = np.cross(u, down); ac = ac if ac @ Rc[:, 0] > 0 else -ac; return h, np.stack([ac, down, u], 1)
    def pauldron(m, s, size=(.114, .165, .120, .116), pl=None, cut=.010, tail=.42, side=.5, off=.006, name="mine", trim=True, layers=0, tw=.004):
        """His shoulder plate, in any size. size: half across, down the arm, up, out."""
        h, R = m.shoulder(s); u = R[:, 2]; ax, dn, up, ou = size; k = min(size) / .114; pl = pl or [((.42, 0, .91), .092), ((.80, 0, .60), .098), ((.99, 0, .12), .100), ((.30, .62, .73), .106), ((.26, -.72, .64), .108)]
        def f(P, l=0., c=0.):
            q = (P - h - u * off) @ R; x, y, z = q[..., 0], q[..., 1], q[..., 2]; d = (np.sqrt((x / ax) ** 2 + (np.where(y > 0, y / dn, y / up)) ** 2 + (z / ou) ** 2) - 1) * min(size) * .95 - l; d = smax(d, planes(np.stack([np.abs(x) * .114 / ax, y * .145 / ((dn + up) / 2), z * .116 / ou], -1), pl, .006) * k - l, .008)
            for i in range(layers): zz = y - (.25 + .30 * i) * dn; d = d + .007 * np.clip(zz / .012, 0, 1) * (1 - .0 * i)
            return smax(d, -(z - cut - c) - tail * np.clip(y, 0, .3) + side * np.clip(np.abs(x) - .03, 0, 1), .005)
        r = max(size) + .05; m.put(name + "shoulder" + s, f, h + u * off, r, .0042)
        if trim: m.put("trimshoulder" + s, lambda P: smax(smax(f(P, .004, -.003), -f(P, .02, .011), .002), -f(P, -.008, -.05), .002), h + u * off, r, .0036)
        return f, h, R
    # ---- the head
    def helm(m, name, f, step=.0032, r=.24, mirror=True):
        hc, Rh, z = m.J["hed"], m.J["Rh"], m.B["head"]; m.put(name, lambda P: f(local(P, hc, Rh, mirror) / z) * z, hc, r * z, step)
    def seal(m, r=.012, ring=.025, half=.015, low=-.006):
        J = m.J; Rc, Rh, hc = J["Rc"], J["Rh"], J["hed"]; a0, a1 = J["nck"] + Rc @ V(.004, 0, low), hc + Rh @ V(-.018, 0, -.094); al = lambda P: ((P - a0) @ Rc[:, 2], (a1 - P) @ Rh[:, 2]); c = (a0 + a1) / 2; m.put("seal", lambda P: smax(neck(P, J) - r - .003 * np.sin(np.clip(al(P)[0], 0, .2) * 220), smax(-al(P)[0], -al(P)[1] - .03, .003), .002), c, .19, .0032); m.put("armourneck", lambda P: smax(neck(P, J) - ring, np.abs(al(P)[0] + .001) - half, .005), a0, .19, .0034)
# ------------------------------------------------------------------------------------------- cloth that moves with the figure
# which way loose cloth goes in each pose: from where it hangs, to its end (in the figure's own space)
FLOW = {"stand": ((-.30, 0, -1), (-.16, .04, -1)), "ready": ((-.45, 0, -1), (-.30, .1, -1)), "run": ((-1, .05, -.10), (-1, 0, .10)), "run2": ((-1, .05, -.10), (-1, 0, .10)), "hit": ((-.55, .10, .35), (-.25, .3, 1)), "fly": ((-.55, .1, .5), (.05, .2, 1)), "win": ((-.75, 0, -.75), (-1, .1, -.25)), "cheer": ((-.40, 0, -1), (-.3, .1, -1)),
        "flail": ((-.7, .3, -.3), (-.8, .6, .2)), "slide": ((-.8, .1, .1), (-1, .2, .3)), "brace": ((-.6, .1, -.8), (-.5, .2, -.8)), "stomp": ((-.5, 0, -1), (-.4, .1, -.9)), "squash": ((-.7, 0, -.4), (-1, .1, -.5)), "windup": ((-.6, .2, -.7), (-.8, .3, -.4)), "shove": ((-.9, 0, .1), (-1, .1, -.3)), "ride": ((-.5, .2, -.8), (-.7, .4, -.6)), "fan": ((-.7, 0, -.7), (-.9, 0, -.4))}
FLOW.update({"spark-stand": ((-1, .75, .10), (-1, .9, .25)), "static-stand": ((-.45, .5, -1), (-.6, .8, -.7)), "static-win": ((-.7, .5, -.7), (-1, .8, -.2)), "ember-stand": ((-.2, 0, -1), (-.1, 0, -1)), "ohm-stand": ((-.2, 0, -1), (-.1, 0, -1)), "flux-stand": ((-.35, 0, -1), (-.5, .1, -1)), "flux-win": ((-.5, 0, -1), (-.8, .1, -.6)), "flux-run": ((-1, .05, .25), (-1, 0, .30)), "captain-stand": ((-.34, 0, -1), (-.20, .10, -1))})
def flow_of(pose): return FLOW.get(pose) or FLOW.get(pose.split("-")[-1]) or FLOW["stand"]
def flow(pose, top, length, n=5, lag=0.0):
    a, b = (norm(V(*v)) for v in flow_of(pose)); p, o = np.asarray(top, float), []
    for i in range(n): t = (i + .5) / n; p = p + norm(a * (1 - t) + b * t + V(0, lag * math.sin(t * 5), lag * .5 * math.cos(t * 6))) * length / n; o.append(p)
    return o
def sheet(pts, across, wide, folds_=2, amp=.02, phase=0., thick=.004, nu=41, nv=61, end=None, cup=0., grow=.8):
    """A length of cloth along pts. across: which way it is wide (one or one a point); wide: half widths along it; end(u): how much of the length each thread keeps (torn or pointed hems)."""
    Q = np.array(curve([np.asarray(p, float) for p in pts], 12)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; vs = np.linspace(0, 1, nv); L = s[-1]; at = lambda t: np.stack([np.interp(t * L, s, Q[:, k]) for k in range(3)], -1); us = np.linspace(-1, 1, nu); e = np.array([1. if end is None else end(u) for u in us]); T = vs[:, None] * e[None]; Cn = at(T); D = at(np.minimum(T + .01, 1.01)) - at(T - .01); D /= np.linalg.norm(D, axis=-1, keepdims=True) + 1e-9; A = np.asarray(across, float); A = A[None] if A.ndim == 1 else A; W = np.stack([np.interp(T, np.linspace(0, 1, len(A)), A[:, k]) if len(A) > 1 else np.full(T.shape, A[0, k]) for k in range(3)], -1); W = W - D * (W * D).sum(-1, keepdims=True); W /= np.linalg.norm(W, axis=-1, keepdims=True) + 1e-9; N = np.cross(W, D); w = np.interp(T, np.linspace(0, 1, len(wide)), wide)
    P = Cn + W * (us[None] * w)[..., None] + N * ((amp * T ** grow * np.cos(math.pi * folds_ * us[None] + phase + 3 * T)) - cup * us[None] ** 2 * w)[..., None]; du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0); n = np.cross(du, dv); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
    ix = lambda i, j: i * nu + j; F = np.array([(ix(i, j), ix(i, j + 1), ix(i + 1, j + 1), ix(i + 1, j)) for i in range(nv - 1) for j in range(nu - 1)]); F3 = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); return ((P + n * thick / 2).reshape(-1, 3), F3), ((P - n * thick / 2).reshape(-1, 3), F3[:, ::-1])
def tubev(pts, r, n=14, closed=False):
    """A round cord through points, as (verts, faces)."""
    Q = np.array(pts, float); m = len(Q); R = np.full(m, r) if np.isscalar(r) else np.array(r); D = np.roll(Q, -1, 0) - np.roll(Q, 1, 0) if closed else np.gradient(Q, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-12; x = np.cross(D[0], V(.3, .5, .8)); x = norm(x); vs = []
    for i in range(m): x = norm(x - D[i] * (x @ D[i])); y = np.cross(D[i], x); a = np.linspace(0, 2 * math.pi, n, endpoint=False); vs.append(Q[i] + R[i] * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y))
    v = np.concatenate(vs); F = []
    for i in range(m if closed else m - 1):
        i2 = (i + 1) % m
        for j in range(n): k = (j + 1) % n; F += [(i * n + j, i * n + k, i2 * n + k), (i * n + j, i2 * n + k, i2 * n + j)]
    if not closed: c0, c1 = len(v), len(v) + 1; v = np.concatenate([v, Q[:1], Q[-1:]]); F += [(c0, (j + 1) % n, j) for j in range(n)] + [(c1, (m - 1) * n + j, (m - 1) * n + (j + 1) % n) for j in range(n)]
    return v, np.array(F)
