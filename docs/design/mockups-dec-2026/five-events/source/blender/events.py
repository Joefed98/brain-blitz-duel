"""Every picture. python events.py name name ...   DRAFT=1 for quick looks. FINE sets how finely the figure is cut."""
import sys; from props5 import *
FN = float(os.environ.get("FINE", "2.0" if DRAFT else "1.1")); PH = (780, 1584); SPP = int(os.environ.get("SPP", "56"))
def cap(at, yaw, pose, own=None, who="captain", **k): n = set(C.scene.collection.objects); f = person(who, at, yaw, pose, own, fine=FN, **k); HERO.extend(o for o in C.scene.collection.objects if o not in n and o.type == "MESH"); return f
def begin(L, **k):
    warm([(w, p, FN) for w, p in L]); reset(); HERO.clear(); sky(k.pop("skyk", .5)); w = k.pop("wash", .42); at = k.pop("at", (0, 0)); wc = k.pop("washc", "#dbe8ff"); bowl(**k); ground(); wash(w, wc, at)
UP = math.pi  # facing up the straight, away from the camera
def feet(x, y0, n, step=2.05, w=.17, now=0):
    for i in range(n):
        s = 1 if i % 2 else -1; c = GOLD if i == now else "#ffffff" if i < 3 else CYAN; k = 9 if i == now else max(1.0, 3.2 - i * .25); e = empty((x + s * w, y0 + i * step, .016)); obj(box(.24, .56, .012, .005), glow(c, k), parent=e); obj(box(.38, .72, .008, .003), ghost(c, k * .5, .35), (0, 0, -.002), parent=e)
def sprint():
    begin([("captain", "sprint")], at=(4, -14)); X, Y = lane(4), -18; finish(40); arch(-.5, 8 * LANE + .5, 40)
    cap((X, Y, .03), UP, "sprint"); feet(X, Y + .52, 14); hero_light((X, Y, 0), k=.8); camera((X + .95, Y - 4.3, 1.75), (X - .50, Y + 4, 1.46), 38, *PH)
def sprint_win():
    begin([("captain", "dip")], at=(4, 36)); X, Y = lane(4), 39.6; finish(40); arch(-.5, 8 * LANE + .5, 40.6, words="10.42", sc=.8); cap((X, Y, .02), .62, "dip")
    t = [(X - 3.2, Y + .55, 1.20), (X - 1.2, Y + .30, 1.24), (X - .1, Y - .62, 1.26), (X + 1.1, Y + .35, 1.22), (X + 3.2, Y + .6, 1.18)]
    camera((X + 1.5, Y - 4.7, 1.0), (X + .05, Y, 1.45), 33, *PH); hero_light((X, Y, 0), .3, 1.3)
LX = -4.2
def jump():
    begin([("captain", "takeoff")], at=(-4, 4)); runway(LX, -44, .0); board(LX); pit(LX, best=8.02, last=7.31); screen((-16, 62, 9), 0, [("LONG JUMP", 1.3, 2.2, "#ffffff", 3), ("7.31 m", 2.6, -.8, GOLD, 5)])
    cap((LX, .30, .06), UP, "takeoff"); [arc(LX, a, R, "#bfe6ff", 3, 18, .026, ghosty=True) for a, R in ((8, 5.4), (32, 6.6))]; arc(LX, 20, 7.9)
    hero_light((LX, .3, 0), k=.8); camera((LX + 2.3, -4.9, 2.95), (LX - .10, 3.6, 1.45), 39, *PH)
def jump_win():
    begin([("captain", "land")], at=(-4, 4)); runway(LX, -44, .0); board(LX); pit(LX, best=None, last=7.31, l=10); y = 7.45; cap((LX, y, -.18), UP, "land"); arc(LX, 21, 7.9, GOLD, 5, 26, .03); dust((LX, y + .8, .1), 420, s=.019, spread=.42, up=.42); light("SPOT", (LX, y + 1, 12), (LX, y, 0), 5000, "#ffe2b0", .5, spot=.5)
    hero_light((LX, y, 0), -2.3, 1.5); camera((LX + 2.0, y + 4.3, 1.0), (LX - .15, y - .2, 1.42), 38, *PH)
HX, HY = -14.0, 14.0; HC = lambda t: (HX + 5.4 * math.cos(t) ** 1 - .1, HY - 1.0 - 5.6 + 5.6 * math.sin(t))
def jcurve(n=60):  # the run-up: a straight, then a bend in to the bar
    a = [(HX + 5.2, y) for y in np.linspace(HY - 11.5, HY - 6.2, 20)]; b = [(HX + .2 + 5.0 * math.cos(t), HY - 6.2 + 5.2 * math.sin(t)) for t in np.linspace(0, 1.32, 40)]; return np.array(a + b[1:])
def highset(z=2.10, tilt=0, c=CYAN, bar=True):
    apron(HX, HY - 3, 13, "JOULZ", (1.0, -5.2), 2.3); [upright(HX + s * 2.05, HY, 2.75, z - .10) for s in (-1, 1)]; mattress(HX, HY + .45, HY + 4.0, 5.4, .62)
    if bar: crossbar(HX - 2.0, HX + 2.0, HY, z, c)
def high():
    begin([("captain", "curve")], at=(HX, HY - 4)); highset(); P = jcurve(); n = len(P); i = 27; strip(P, .46, ghost(CYAN, 1.2, .30), .024); strip(P[i:], .10, glow("#ffffff", 3.2), .028); strip(P[:i + 1], .16, glow(CYAN, 6), .028)
    p, q = P[i], P[i + 1]; a = math.atan2(q[1] - p[1], q[0] - p[0]); cap((p[0], p[1], .03), a + math.pi / 2, "curve", tilt=(0, math.radians(-9), 0)); e = P[-1]; obj(torus(.34, .045, 50, 10), glow(GOLD, 9), (e[0], e[1], .04)); obj(cyl(.30, .01, .001, 40), ghost(GOLD, 3, .35), (e[0], e[1], .03))
    g = P[i + 6]; obj(cyl(.17, .014, .002, 30), glow(GOLD, 9), (g[0], g[1], .03)); hero_light((p[0], p[1], 0), .4, .8); camera((HX + 5.3, HY - 12.9, 3.7), (HX + 2.3, HY - 3.0, 1.45), 35, *PH)
    screen((-32, 70, 10), 0, [("HIGH JUMP", 1.3, 2.2, "#ffffff", 3), ("2.10 m", 2.6, -.8, GOLD, 5)]); return {"start": (*P[0], 0), "now": (*P[i], 0), "thumb": (*P[i - 5], 0), "off": (*e, 0)}
def high_win():
    begin([("captain", "arch")], at=(HX, HY - 4)); highset(2.22); cap((HX - .15, HY + .10, 1.52), 0, "arch", tilt=(math.radians(-6), 0, 0)); hero_light((HX, HY, 1.4), 0, 2.0); camera((HX + 2.7, HY - 3.7, 1.15), (HX - .05, HY, 2.15), 37, *PH)
KC = (-30.0, -46.0)
def ringpt(a, R, z, tilt): return V((KC[0] + R * math.cos(a), KC[1] + R * math.sin(a), z + tilt * math.sin(a - .6)))
def hammer(a=math.radians(-42)):
    begin([("captain", "spin")], at=(KC[0], KC[1] + 8)); apron(*KC, 5.2); circle(KC); cage(KC); sector(KC, best=74.6); R, z, tl = 1.80, 1.42, -.22; f = cap((KC[0], KC[1], .06), a + math.pi / 2, "spin"); h = (hand(f, "L") + hand(f, "R")) / 2; b = ringpt(a, R, z, tl); orb(tuple(b)); [rod(hand(f, s), h.lerp(b, .10), .012, STEEL()) for s in "LR"]; obj(bk.tube([tuple(h), tuple(b)], .012, 8, 1), glow("#d8f7ff", 8))
    swoosh(KC, R, a - 5.4, a, z, tl); w0, w1 = math.radians(-8 + 0), math.radians(20 + 0); A = np.linspace(math.radians(-17), math.radians(17), 16); [obj(blob(1, 1, 12, 8), glow(GOLD, 9), tuple(ringpt(t, R, z, tl)), s=.040) for t in A]
    for r, sd in ((50, -1), (60, 1), (70, -1), (80, 1)): q = math.radians(17.5); x = KC[0] + sd * (r * math.sin(q) + 2.6); y = KC[1] + r * math.cos(q); obj(box(3.6, .3, 2.0, .1), GUN(), (x, y, 1.3)); text(str(r), 1.7, .01, glow("#ffffff", 2.2), (x, y - .18, 1.3), (math.pi / 2, 0, 0))
    screen((-33, 78, 11), 0, [("HAMMER", 1.6, 2.2, "#ffffff", 3), ("71.80 m", 2.4, -.8, GOLD, 5)]); hero_light((*KC, 0), 0, .75); camera((KC[0] + .3, KC[1] - 5.3, 4.1), (KC[0] - .02, KC[1] + 3.4, 1.05), 40, *PH); return {"c": (KC[0], KC[1], 1.42), "ball": tuple(b)}
def hammer_win():
    begin([("captain", "release")], at=(KC[0], KC[1] + 8)); apron(*KC, 5.2); circle(KC); cage(KC); sector(KC, best=74.6); cap((KC[0], KC[1], .06), UP + .15, "release"); pts = [(KC[0] + .3 + 4.0 * t, KC[1] + 1.0 + 17 * t, 2.3 + 13 * t - 4 * t * t) for t in np.linspace(0, 1, 40)]; orb(pts[-1], .55)
    q = np.array(pts); sd = np.array([1, 0, 0]); fadelight([tuple(p + s * sd * (.05 + .28 * i / 39)) for i, p in enumerate(q) for s in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(39)], [.8 * (i / 39) ** 1.4 for i in range(40) for _ in (0, 1)], mix(CYAN, "#ffffff", .3), 6)
    hero_light((*KC, 0), 0, 1.2); camera((KC[0] - 1.9, KC[1] - 4.3, .75), (KC[0] + .55, KC[1] + 2.0, 2.65), 41, *PH)
VX, VY = -7.0, 8.0
def vaultset(z=5.4, bar=True, c=CYAN, bx=0):
    runway(VX, VY - 45, VY); obj(box(.62, 1.0, .02, .005), STEEL(), (VX, VY - .35, .07)); [upright(VX + s * 2.15, VY + .45, 6.6, z - .10) for s in (-1, 1)]; mattress(VX, VY + .30, VY + 5.6, 5.6, .85)
    if bar: crossbar(VX - 2.1, VX + 2.1, VY + .45, z, c, 9, r=.045)
def vault():
    begin([("captain", "rock")], at=(VX, VY)); vaultset(); f = cap((VX, VY - 1.75, 1.55), UP, "rock"); l, r = hand(f, "L"), hand(f, "R"); mid = (l + r) / 2; base = V((VX, VY - .32, .10)); lo = mid; pole(base, V((VX, VY + .16, 1.45)), mid, mid + V((0, -.16, .55)))
    hero_light((VX, VY - 1.6, 1.8), 0, 1.0); camera((VX + 4.2, VY - 7.6, 1.15), (VX - .02, VY - .75, 3.0), 34, *PH); return {"hands": tuple(lo), "base": tuple(base), "bar": (VX, VY + .45, 5.4)}
def vault_win():
    begin([("captain", "fling")], at=(VX, VY)); vaultset(5.8); cap((VX - .1, VY + .25, 5.25), UP + .1, "fling"); e = empty((VX, VY - .2, .1), (math.radians(-14), 0, 0)); pole((VX + .1, VY - .3, .1), (VX + .15, VY - 1.0, 1.9), (VX + .2, VY - 1.7, 3.6), (VX + .25, VY - 2.1, 4.8), c=CYAN, k=3)
    hero_light((VX, VY, 5.3), 0, 2.2); camera((VX + 2.8, VY - 5.3, 2.7), (VX, VY + .1, 5.0), 31, *PH)
def win():
    begin([("captain", "cheer")], at=(VX, VY), lampc="#ffd27d", lampk=.95, lamps=34, washc="#ffe6bd", wash=.42, flashes=700); vaultset(5.8, c=GOLD); cap((VX, VY + 1.5, .92), .12, "cheer"); sparks((VX, VY + .5, 4.2), 420, (6, 5, 7), size=.055); hero_light((VX, VY + 1.5, .9), 0, 1.3, "#fff0d0", "#ffd9a0"); camera((VX + .7, VY - 4.2, 1.15), (VX - .02, VY + 1, 2.85), 51, *PH)
def loss():
    begin([("captain", "sat")], at=(VX, VY), lit_lamps=(8,), lampc="#9fd0ff", lampk=1.6, wash=.075, washc="#8fb4ff", lit=.02, flashes=0, skyk=.3); vaultset(5.8, bar=False); cap((VX - .1, VY + 1.5, .90), .30, "sat"); g = crossbar(VX - 2.1, VX + 2.1, VY - .35, .62, "#5f7aa8", 1.0, .22, .045); g.rotation_euler = (0, .24, .30); shaft((VX - 9, VY + 16, 26), (VX, VY + 1.5, .6), .5, 2.6, c="#bcdcff", k=1.0, a=.42); light("SPOT", (VX - 9, VY + 16, 26), (VX, VY + 1.5, .9), 26000, "#cfe4ff", .4, spot=.24)
    hero_light((VX, VY + 1.5, .9), 0, .28, "#cfe2ff", "#9fc4ff", pool=0); light("AREA", (VX + 3, VY - 6, 4), (VX, VY + 1.4, 1.2), 160, "#9cc0ff", 2.5); camera((VX + .7, VY - 4.2, 1.15), (VX - .02, VY + 1, 2.85), 51, *PH)
def hand1():  # the handover, first beat: through the tape of light
    begin([("captain", "dip")], at=(4, 36)); X, Y = lane(4), 39.4; finish(40); arch(-.5, 8 * LANE + .5, 40.4, words="10.42", sc=.9); cap((X, Y, .02), UP, "dip"); sparks((X, Y + .9, 1.3), 70, (1.8, .6, 1.0), size=.05, cols=("#ffffff", CYAN)); hero_light((X, Y, 0), 0, .8)
    [obj(box(1.5, .02, .05, .003), glow("#ffffff", 7), (X + s * 1.35, 40 + .1, 1.2), (0, s * .18, s * .45)) for s in (-1, 1)]; camera((X + .9, Y - 5.0, 1.5), (X + .10, Y + 3, 2.35), 42, *PH)
def hand2():  # second beat: he never stops; the camera swings and the runway lights up under him
    begin([("captain", "sprint2")], at=(-4, -30)); runway(LX, -40, .0); board(LX); pit(LX); y = -24.0; cap((LX, y, .06), UP - .10, "sprint2"); [obj(box(1.1, .10, .012, 0), glow(GOLD if i < 3 else CYAN, 7 - i * .5), (LX, y + 1.6 + i * 1.5, .062)) for i in range(9)]
    hero_light((LX, y, 0), 0, .8); screen((-10, 40, 7), 0, [("LONG JUMP", 1.5, 1.6, "#ffffff", 4), ("2 jumps", 1.6, -1.0, GOLD, 5)], 14, 7); camera((LX + 2.6, y - 4.6, 2.3), (LX - .30, y + 3.4, 1.5), 40, *PH)
def hand3():  # third beat: at full pace, the board coming up
    begin([("captain", "sprint")], at=(-4, 4)); runway(LX, -44, .0); board(LX); pit(LX, best=8.02); y = -7.0; cap((LX, y, .06), UP, "sprint"); hero_light((LX, y, 0), 0, .8); [strip([(LX - .3, y + 1.2 + i * 1.3 - .22), (LX, y + 1.2 + i * 1.3), (LX + .3, y + 1.2 + i * 1.3 - .22)], .09, glow(GOLD, 6), .064) for i in range(4)]
    camera((LX + 1.9, y - 4.4, 2.4), (LX - .32, y + 3.6, 1.40), 40, *PH); screen((-16, 62, 9), 0, [("LONG JUMP", 1.3, 2.2, "#ffffff", 3), ("8.02 to beat", 1.5, -.8, GOLD, 5)])
TVP = [("captain", 5, 0.0, "sprint", None, "Sam"), ("volta", 6, -1.3, "sprint2", None, "Nkechi"), ("farad", 4, -.55, "sprint2", None, "Priya"), ("ohm", 7, -2.7, "sprint", None, "Jo"), ("amp", 3, .75, "sprint", None, "Ali"), ("gauss", 2, -3.2, "sprint2", None, "Kit"), ("captain", 8, -2.0, "sprint2", dict(c="#00BF9F", c2="#F4F7FF", frame="diamond"), "Rowan"), ("captain", 1, -1.8, "sprint", dict(c="#E700E7", c2="#F6F6FA", frame="silver"), "Hana")]
def tv():
    begin([(w, p) for w, _, _, p, _, _ in TVP], at=(5, 22)); y0 = 26.0; finish(36); L = []
    for w, n, dy, p, own, nm in TVP: f = cap((lane(n), y0 + dy, .02), UP, p, own, w); L.append((nm, f)); feet(lane(n), y0 + dy + .52, 5)
    arch(-.5, 8 * LANE + .5, 6.0, 5.6, "100 METRES"); [hero_light((lane(n), y0, 0), math.pi, .75) for n in (2, 5, 8)]; camera((3.7, 33.3, 1.2), (4.75, 24.6, 1.40), 61, 1920, 1080, fstop=1.6, focus=7.6); return {n: tuple(at_joint(f, "hed") + V((0, 0, .30))) for n, f in L}
# ---- direction B: one run, no cuts
ROUTE = [(4.27, -36), (4.27, 6), (3.4, 14), (0, 20), (-6, 22), (-10, 30), (-14, 42), (-24, 50), (-38, 48), (-50, 38), (-56, 20), (-56, -6), (-52, -24), (-42, -36), (-30, -40), (-20, -34), (-16, -22), (-16, -6)]
def smooth(P, n=16):
    P = np.array(P, float); Q = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for t in np.linspace(0, 1, n, endpoint=False): Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(Q + [P[-1]])
def lap():
    begin([("captain", "stand")], at=(-30, 0), ncrowd=.9, flashes=300, wash=.9, beams=False, roof=False); R = smooth(ROUTE); strip(R, 2.4, mat("#0f46b4", .60, spec=.3), .02); strip(R, 1.5, ghost(CYAN, 2.2, .55), .06); strip(R, .5, glow("#f2fdff", 9), .09)
    S5 = dict(sprint=(4.27, -14), jump=(-7.5, 25), high=(-31, 50), hammer=(-55.5, 6), vault=(-16, -14)); return {k: (*v, 1.5) for k, v in S5.items()}
def station(fn, at, yaw, k=2.1):  # built about the origin, then set down on the route, larger than life so it reads from the roof
    n = set(C.scene.collection.objects); fn(); e = empty((*at, .05), (0, 0, yaw)); e.scale = (k, k, k)
    for o in C.scene.collection.objects:
        if o not in n and o is not e and o.parent is None: o.parent = e
def lap2():  # from the roof: the five stations on one line
    m = lap(); bars = lambda h, z, w=2.05: [upright(s * w, 0, h, z) for s in (-1, 1)]
    arch(.9, 7.7, -8, 7.5, "1", sc=1.2, c=GOLD); station(lambda: pit(0, marks=()), (-6.6, 23.4), math.radians(25), 1.5)
    station(lambda: (bars(2.75, 2.0), mattress(0, .45, 4.0, 5.4, .62), crossbar(-2, 2, 0, 2.1)), (-29, 50.2), math.radians(96)); station(lambda: (circle((0, 0)), cage((0, 0))), (-56, 8), math.pi, 1.7)
    station(lambda: (bars(6.6, 5.3, 2.15), mattress(0, .30, 5.6, 5.6, .85), crossbar(-2.15, 2.15, 0, 5.4, r=.06)), (-16, -8), 0, 1.7); camera((36, -100, 88), (-25, 1, 0), 42, 1920, 1200)
    return {"sprint": (4.27, -8, 8.6), "jump": (-12, 34, 1), "high": (-37, 50, 7), "hammer": (-56, 8, 9), "vault": (-16, -8, 12)}
def through():
    """Mid-run in direction B: over the sand with the rest of the course already in front of him."""
    begin([("captain", "hang")], at=(-4, 6)); X = LX; runway(X, -44, 0); board(X); pit(X, marks=()); cap((X, 3.0, .75), UP, "hang"); arc(X, 22, 7.6, GOLD, 5, 24, .03)
    P = smooth([(X, 10.6), (X, 16), (X + .3, 22), (X - .6, 28), (X - 3.0, 33)]); strip(P, 1.5, mat("#0f46b4", .60, spec=.3), .02); strip(P, 1.0, ghost(CYAN, 1.8, .45), .03); strip(P, .16, glow("#ffffff", 5), .04)
    for x, y, n, s in ((X, 13.5, "3", 1.0), (X - .4, 27, "4", 1.0), (X - 5.5, 39, "5", 1.0)): arch(x - 2.1, x + 2.1, y, 4.3, n, GOLD if n == "3" else CYAN, .8)
    crossbar(X - 2.1, X + 2.1, 19.5, 2.1); [upright(X + s * 2.15, 19.5, 2.7) for s in (-1, 1)]; mattress(X, 19.9, 22.2, 4.4, .55); hero_light((X, 3, .7), 0, .9); camera((X + 1.5, -2.6, 2.95), (X - .05, 8, 1.75), 40, *PH)
if __name__ == "__main__":
    for n in sys.argv[1:]: mk = globals()[n](); go(n, SPP, marks=mk or {})
