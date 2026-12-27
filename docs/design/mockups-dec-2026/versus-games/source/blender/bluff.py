"""Bluff: a black glass table under one lamp, a wet city outside. python bluff.py play win loss tv s1 .. s6"""
from vs import *
NAME = "bluff"; TZ = .92; PINK = "#FF5C93"
PIPS = {2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
WILD = "#38c8ff"
def die(v, at, yaw=0, lit=None, s=.17, dim=False, dull=False):
    """A chunky die, v on top. The bolt stands where a one would be. A wild one lights blue; in a last-die round (dull) the bolt goes out."""
    if lit and v == 1: lit = WILD
    e = empty((at[0], at[1], at[2] + s / 2), (0, 0, yaw)); body_ = mat("#8089a0" if dim else "#f3efe4", .28, coat=.7, emit=lit, ek=(1.5 if lit == WILD else .55) if lit else 0, key=("die", dim, lit)); ink = mat("#1a2038", .35, coat=.4); obj(box(s, s, s, s * .16, 5), body_, parent=e)
    side = {1: (2, 3), 2: (6, 3), 3: (6, 2), 4: (6, 5), 5: (6, 4), 6: (3, 5)}[v]; faces = [(v, (0, 0, 0)), (side[0], (math.pi / 2, 0, 0)), (side[1], (math.pi / 2, 0, math.pi / 2)), (7 - side[1], (math.pi / 2, 0, -math.pi / 2))]
    for n, rot in faces:
        g = empty((0, 0, 0), rot, parent=e); g.rotation_mode = "XYZ"
        if n == 1: b = [(x * s * .30 / .28 * .62, y * s * .62) for x, y in [(.10, .5), (-.28, -.06), (-.05, -.06), (-.16, -.5), (.28, .10), (.05, .10), (.26, .5)]]; obj(plate(b, 0, .004, key=("bolt", s)), mat("#8f8b80", .6) if dull else glow(YOU, 2.2) if not dim else mat("#8f7a4a", .5), (0, 0, s / 2 - .001), parent=g); continue
        for x, y in PIPS[n]: obj(cyl(s * .095, .005, .001, 24), ink, (x * s * .25, y * s * .25, s / 2 - .002), parent=g)
    return e
from bk import plate
def cup(at, c, glass=False, lift=0, tilt=(0, 0, 0), r=.30, h=.44):
    """A battery's cap for a dice cup: steel, a band of the player's own light. Yours goes clear while your thumb is on it."""
    e = empty((at[0], at[1], at[2] + lift), tilt); pr = [(r, 0), (r + .012, .02), (r * .95, h * .55), (r * .86, h - .03), (r * .82, h), (0, h)]
    if glass: obj(lathe(pr, 72), mat("#dfeaff", .03, coat=1, alpha=.13, emit="#cfe0ff", ek=.10), parent=e)
    else: obj(lathe(pr, 72), mat(mix(c, "#11131c", .62), .26, .8, coat=.7), parent=e); obj(torus(r * .60, .012, 60, 8), mat("#8f9bb3", .25, .95), (0, 0, h + .004), parent=e)
    for z, q, w in ((.012, r + .010, .016), (h * .56, r * .955, .010), (h - .012, r * .845, .012)): obj(torus(q, w, 72, 10), mat("#aeb8cc", .22, .95) if z < .02 or glass else glow(c, 4), (0, 0, z), parent=e)
    if glass: obj(torus(r + .012, .012, 72, 8), glow(c, 6), (0, 0, .004), parent=e)
    return e
def city(y=9.5, seed=3, warm_=.55):
    """Tall windows, rain on them, and the town gone to bed behind."""
    r = np.random.default_rng(seed); fr = mat("#151b2c", .4, .6)
    for x in np.arange(-9, 9.1, 3.0): obj(box(.22, .22, 9, .03), fr, (x, 5.2, 4.2))
    for z in (.7, 4.0, 7.6): obj(box(19, .18, .16, .03), fr, (0, 5.2, z))
    obj(box(20, .3, .8, .03), mat("#0d1222", .6), (0, 5.2, .3)); dk = mat("#0a1024", .9, emit="#142a66", ek=.22); obj(box(120, .1, 40, 0), glow("#0a1638", .55), (0, 44, 8))
    for i in range(46):
        x = r.uniform(-17, 17); d = r.uniform(12, 34); w = r.uniform(1.6, 3.4); h = r.uniform(3, 12) * (.6 + d / 40); obj(box(w, w, h, 0), dk, (x * d / 14, d, h / 2 - 3)); cx = x * d / 14
        for a in np.arange(-w / 2 + .3, w / 2 - .1, .42):
            for z in np.arange(-2, h - 3.4, .62):
                if r.random() < .20: obj(box(.17, .02, .26, 0), glow("#ffd08a" if r.random() < warm_ else "#8fc4ff", float(r.uniform(.7, 2.6))) if r.random() < .5 else glow("#ffd08a", 1.4), (cx + a, d - w / 2 - .02, z))
    g = mat("#9cc4ff", .02, coat=1, alpha=.22)
    for i in range(420): o = obj(blob(1, 1, 8, 6), g, (r.uniform(-6, 6), 5.05, r.uniform(1, 7.4)), s=(r.uniform(.008, .02), .006, r.uniform(.012, .09))); o.visible_shadow = False
def table(c=PINK, r=1.12):
    A = [(r * math.cos(math.radians(a + 22.5)), r * math.sin(math.radians(a + 22.5))) for a in range(0, 360, 45)]; obj(plate(A, TZ - .10, TZ, .02), mat("#0b1024", .10, .2, coat=1, spec=.7)); q = [(x * .955, y * .955) for x, y in A]
    obj(tube([(x, y, TZ + .002) for x, y in q], .010, 8, 1, True), glow(c, 5)); obj(plate([(x * .82, y * .82) for x, y in A], TZ, TZ + .004), mat("#141d44", .82, bump=.5, bs=220, sheen=.5)); obj(plate([(x * 1.01, y * 1.01) for x, y in A], TZ - .16, TZ - .10, .02), mat("#8f9bb3", .25, .95)); obj(cyl(.20, TZ - .1, .02, 40), mat("#1b2236", .3, .8))
    obj(box(1.62, .010, .003, 0), glow(c, 1.6), (0, 0, TZ + .005))
def lamp(z=3.15, k=1.0, c="#ffe0b0", sh=True, x=0, y=0):
    obj(lathe([(.10, .34), (.13, .30), (.46, .03), (.48, 0), (.45, .0), (.12, .27)], 60), mat("#1a2136", .3, .8, coat=.4), (x, y, z)); obj(cyl(.40, .02, .004, 48), glow(c, 16 * k), (x, y, z + .015)).visible_glossy = False; obj(tube([(x, y, z + .3), (x, y, z + 6)], .02, 8, 1), mat("#0c1020", .5))
    light("SPOT", (x, y, z - .02), (x, y, 0), 700 * k, c, .22, spot=1.35, blend=.6).visible_glossy = False  # or the floor shows it as a white patch
    if sh: shaft((x, y, z), (x, y, TZ - .3), .40, 1.55, c=c, k=.55 * k, a=.16)
def room(k=1.0, lampc="#ffe0b0", lampk=1.0, bg=1.0, c=PINK):
    obj(box(30, 30, .1, 0), mat("#0b1124", .35, coat=.4), (0, 0, -.05)); city(); table(c); lamp(k=lampk, c=lampc)
    light("AREA", (-4, 3.4, 3.6), (0, .6, 1.2), 210 * k, "#6fa8ff", 2.0); light("AREA", (4, 3.4, 3.2), (0, .6, 1.2), 170 * k, "#ff86ac", 2.0); light("AREA", (0, -4.2, 2.6), (0, .8, 1.3), 46 * k, "#cfe0ff", 3)
def fill(f, k=1.0, face=(0, -1)):  # on the rival alone: the lamp's bounce off the table
    linked(light("AREA", (.0, .2, 1.05), (0, 1.3, 1.55), 24 * k, "#ffd9b0", .8)); linked(light("AREA", (-1.8, -1.6, 2.3), (0, 1.3, 1.5), 95 * k, "#ffeedd", 1.2)); linked(light("AREA", (1.9, 2.6, 2.5), (0, 1.3, 1.5), 260 * k, "#ff9cba", .8)); linked(light("AREA", (-1.9, 2.6, 2.5), (0, 1.3, 1.5), 260 * k, "#86b6ff", .8))
MINE = [1, 5, 5, 3, 2]; THEIRS = [5, 1, 4, 6, 2]; SPOTS = [(-.13, .02, .2), (.09, .10, -.35), (.15, -.09, .1), (-.05, -.15, .5), (-.02, .19, .9)]
def heap(L, at, lit=(), s=.115, **k): return [die(v, (at[0] + x * 1.02, at[1] + y * 1.02, at[2]), r, YOU if i in lit else None, s, **k) for i, (v, (x, y, r)) in enumerate(zip(L, SPOTS))]
SM = (520, 1056)
def eyes(size=PH, dz=0, fov=24.0): return camera((.0, -2.30, 2.42 + dz), (0, .22, 1.02), fov, *size, fstop=9, focus=2.7, shift=(0, .012))
YC, TC = (0, -.40, TZ), (0, .46, TZ)
def rival(pose, k=1.0, y=1.30): f = who("farad", (0, y, 0), 0, pose); fill(f, k); return f
def marks(f=None): m = dict(mine=YC, theirs=TC, mid=(0, .03, TZ)); f and m.update(head=tuple(at_joint(f, "hed"))); return m
def row(L, lit, y, z=TZ, s=.15, gap=.185, dim=True):
    for i, v in enumerate(L): on = i in lit; die(v, ((i - (len(L) - 1) / 2) * gap, y, z), 0 if on else (i * 37 % 7 - 3) * .05, YOU if on else None, s, dim=dim and not on)
def play(size=PH, pose="guardcup", mine="clear", lampk=1.0, extra=None, L=(1, 5, 5, 2)):
    start([("farad", pose)]); room(lampk=lampk); f = rival(pose); cup(TC, RIV); cup(YC, YOU, mine == "clear"); mine == "clear" and heap(L, YC); extra and extra(); eyes(size); return marks(f)
def s1(): return play(SM, "lean", L=MINE)
def s2(): return play(SM, "guardcup", "shut")
def s3(): return play(SM, "lean", "shut")
def s4(): return play(SM, "guardcup", "clear", L=MINE)
def s5():
    start([("farad", "guardcup")]); room(lampk=1.7, lampc="#fff4e2", k=1.2); f = rival("guardcup", 1.3); cup((-.56, .74, TZ), RIV, lift=.34, tilt=(.25, -.62, 0)); cup((.70, -.16, TZ), YOU, lift=.40, tilt=(.15, .75, 0)); heap(MINE, YC); heap(THEIRS, TC); light("POINT", (0, .5, TZ + .35), (0, 0, 0), 14, "#ffd9b0", .1); eyes(SM); return marks(f)
def s6():
    start([("farad", "beaten")]); room(lampk=1.15); f = rival("beaten", .8); row(THEIRS, (0, 1), .34); row(MINE, (0, 1, 2), -.34, s=.150, gap=.178); light("POINT", (0, -.2, TZ + .5), (0, 0, 0), 16, "#ffc872", .2); eyes(SM); return {**marks(f), **spots(THEIRS, (0, 1), .34, .185), **spots(MINE, (0, 1, 2), -.34, .178, 2)}
def spots(L, lit, y, gap=.185, n0=0): return {f"n{n0 + k + 1}": ((i - (len(L) - 1) / 2) * gap, y, TZ + .20) for k, i in enumerate(lit)}
def far(size=PH): return camera((.0, -2.65, 2.22), (0, .5, 1.17), 25.5, *size, fstop=7, focus=3.4, shift=(0, -.14))
def win(size=PH):
    start([("captain", "take")]); room(k=1.25, lampc="#ffd89a", lampk=1.35, c=YOU); f = who("captain", (0, 1.12, 0), 0, "take"); fill(f, 1.5); row([3], (), .20, s=.17); row([5, 1], (0, 1), -.36, s=.20, gap=.26); light("POINT", (0, -.1, TZ + .55), (0, 0, 0), 22, "#ffc872", .2); sparks((0, .7, 2.0), 150, (2.4, 1.6, 2.4), size=.022); far(size); return marks(f)
def loss(size=PH):
    start([("captain", "beaten")]); room(k=.55, lampc="#a9c8ff", lampk=.55, c="#53607f"); f = who("captain", (0, 1.12, 0), 0, "beaten"); fill(f, .55); row([5, 5], (0, 1), .20, s=.17, gap=.22); row([2], (), -.36, s=.20); far(size); return marks(f)
def tv():
    start([("captain", "lean"), ("farad", "guardcup")]); obj(box(40, 30, .1, 0), mat("#0b1124", .35, coat=.4), (0, 0, -.05)); city(seed=8); e = set(C.scene.collection.objects); table(); lamp(2.52, 1.0)
    f = who("captain", (-1.30, .05, 0), math.pi / 2 - .12, "lean"); g = who("farad", (1.30, .05, 0), -math.pi / 2 + .12, "guardcup"); cup((-.62, -.02, TZ), YOU, r=.215, h=.32); cup((.62, -.02, TZ), RIV, r=.215, h=.32)
    for x, c in ((-1, "#ffe2b8"), (1, "#ffd9cf")): linked(light("AREA", (x * .3, -3.2, 2.6), (x * 1.3, 0, 1.4), 170, c, 1.4)); linked(light("AREA", (x * 3.2, 2.2, 2.6), (x * 1.3, 0, 1.4), 900, "#7fb2ff" if x < 0 else "#ff8fb0", .9))
    light("AREA", (-4, 3.4, 3.6), (0, .6, 1.2), 210, "#6fa8ff", 2.0); light("AREA", (0, -4.2, 2.6), (0, .8, 1.0), 50, "#cfe0ff", 3)
    camera((0, -4.5, 1.70), (0, 0, 1.46), 40, *TV, fstop=5, focus=4.6); return dict(you=tuple(at_joint(f, "hed")), rival=tuple(at_joint(g, "hed")), mid=(0, 0, TZ))
# ---- a full table: one long table, you at the near end on your phone; the TV sees it from the side
import mascot as MA
from sky import PICK
LEAN = ("lean", "guardcup")
col = lambda id: YOU if id == "sam" else RIV if id == "rowan" else MA.CAST[id]["c"]
own_ = lambda id: None if id in ("sam", "rowan") or PICK[id] != "captain" else dict(c=MA.CAST[id]["c"], c2=MA.CAST[id]["c2"], frame=MA.CAST[id]["frame"])
SIX = ["sam", "nkechi", "hana", "rowan", "ali", "jo"]; ALL = ["sam", "nkechi", "bart", "hana", "bilal", "kit", "freya", "dev", "rowan", "lu", "oskar", "ali", "tamsin", "marcus", "jo", "priya"]
def seats(ids, gap):
    """Round a long table, clockwise from the near end: you, up the left, the far end, down the right."""
    n = len(ids); k = (n - 2) // 2; L = k * gap; Q = {ids[0]: (0, -L / 2 - .55, math.pi)}
    for i in range(k): Q[ids[1 + i]] = (-1.0, -L / 2 + gap * (i + .5), math.pi / 2); Q[ids[k + 2 + i]] = (1.0, L / 2 - gap * (i + .5), -math.pi / 2)
    Q[ids[k + 1]] = (0, L / 2 + .55, 0); return Q, L
def longtable(L, c=PINK, w=.66, near=0):
    e = L / 2 + .22; q = e + near; A = [(-w, -q + .3), (-w + .3, -q), (w - .3, -q), (w, -q + .3), (w, e - .3), (w - .3, e), (-w + .3, e), (-w, e - .3)]; g = lambda k: [(x * k, y - (1 - k) * w * (1 if y > 0 else -1)) for x, y in A]
    obj(plate(A, TZ - .10, TZ, .02), mat("#0b1024", .10, .2, coat=1, spec=.7)); obj(tube([(x, y, TZ + .002) for x, y in g(.955)], .010, 8, 1, True), glow(c, 5)); obj(plate(g(.84), TZ, TZ + .004), mat("#141d44", .82, bump=.5, bs=220, sheen=.5)); obj(plate(g(1.01), TZ - .16, TZ - .10, .02), mat("#8f9bb3", .25, .95))
    for y in np.arange(-e + .8, e, 1.8): obj(cyl(.20, TZ - .1, .02, 40), mat("#1b2236", .3, .8), (0, y, 0))
def cupspot(x, y): return (x * .44, y - (.42 if y > 0 else -.42) * (abs(x) < .1), TZ)
def crowd_(ids, gap, spot, poses, side=None, me=True, reveal=None, face=None, k=1.0, cups=True):
    """spot: who the lamp is on. side: {id: colour} once people have picked. reveal: {id: (value, lit)} when the cups are up."""
    Q, L = seats(ids, gap); start([(PICK[i], poses.get(i, LEAN[j % 2])) for j, i in enumerate(ids) if me or i != "sam"]); obj(box(40, 40, .1, 0), mat("#0b1124", .35, coat=.4), (0, 0, -.05)); longtable(L, near=0 if me else .62); out = {}
    for j, i in enumerate(ids):
        x, y, yaw = Q[i]; c = (side or {}).get(i) or col(i); p = cupspot(x, y)
        if me or i != "sam":
            f = who(PICK[i], (x * 1.12, y, 0), yaw, poses.get(i, LEAN[j % 2]), own_(i), fine=max(FN, 1.7)); out[i] = tuple(at_joint(f, "hed")); hot = i in spot
            linked(light("AREA", (x * .2, y * .8 - .3, 2.5), (x * 1.1, y, 1.4), (150 if hot else 34) * k, "#ffe9cf", .7)); linked(light("AREA", (x * 2.4, y + 1.3, 2.7), (x * 1.1, y, 1.5), (190 if hot else 120) * k, mix(c, "#ffffff", .35), .7))
        if reveal: v, on = reveal[i]; die(v, p, 0 if yaw in (0, math.pi) else (.15 if x < 0 else -.15), YOU if on else None, .24, dim=not on); obj(torus(.23, .016, 60, 8), glow(c, 6), (p[0], p[1], TZ + .012))
        elif not cups: pass
        elif i != "sam" or not me and False: cup(p, c, r=.17, h=.26)
        elif not me: pass
        else: cup(p, c, r=.17, h=.26)
        if i in spot and not reveal: light("SPOT", (x * .9, y, 4.2), (x * .8, y * .97, 1.0), 420 * k, "#ffe6c0", .10, spot=.42, blend=.4); shaft((x * .9, y, 4.6), (x * .8, y * .97, TZ - .3), .10, .62, c="#ffe0b0", k=.55, a=.15)
        out["c_" + i] = (p[0], p[1], TZ + .2)
    q = light("AREA", (0, 0, 5.4), (0, 0, 0), 190 * k, "#cfdcff", 3); q.visible_glossy = False; return out, L
def mine_(at_, glass=True, r=.50, h=.62, L=(1, 4, 4), dull=False):  # drawn big: it is the one thing on the table you have to read
    cup(at_, YOU, glass, r=r, h=h); light("POINT", (at_[0], at_[1] - .1, at_[2] + .95), (0, 0, 0), 16, "#fff0d8", .15)
    for i, v in enumerate(L): a = i * tau / len(L) + .5; q = 0 if len(L) == 1 else .215; die(v, (at_[0] + q * math.cos(a), at_[1] + q * math.sin(a), at_[2]), (-.25, .2, .05)[i % 3], None, .25 if len(L) > 1 else .34, dull=dull)
def handrow(L, x, y, yaw, face, s_, gap, out, n):
    """One player's dice in a row in front of them, the ones that count lit. n: how many were lit before; returns the new count."""
    for i, v in enumerate(L):
        q = (i - (len(L) - 1) / 2) * gap; p = (x + q * math.cos(yaw), y + q * math.sin(yaw), TZ); on = v in (1, face)
        die(v, p, yaw + ((i * 37 % 5) - 2) * .04, YOU if on else None, s_, dim=not on)
        if on: n += 1; out[f"n{n}"] = (p[0], p[1], TZ + s_ * 1.25)
    return n
HAND6 = dict(sam=[4, 6, 2], nkechi=[1, 3, 5, 6], hana=[4, 2, 2, 5], rowan=[6, 3], ali=[4, 1, 5], jo=[2, 6])  # five 4s, two of them wild
def six(size, spot, poses, k=.95, L6=(1, 4, 4), dull=False, up=None):  # six, from your end of the table
    o, L = crowd_(SIX, 1.70, spot, poses, None, me=False, k=k, cups=not up); city(9.5, 3)
    if up:
        n = 0; Q, _ = seats(SIX, 1.70)
        for i in SIX: x, y, yaw = Q[i]; p = cupspot(x, y); n = handrow(up[i], 0 if i == "sam" else p[0] * .80, -L / 2 - .24 if i == "sam" else p[1] - (.22 if i == "rowan" else 0), 0 if yaw in (0, math.pi) else math.pi / 2, 4, .30 if i == "sam" else .25, .36 if i == "sam" else .285, o, n)
        light("POINT", (0, -1.6, TZ + 1.3), (0, 0, 0), 40, "#fff0d8", .3)
    else: mine_((0, -L / 2 - .12, TZ), L=L6, dull=dull)
    camera((0, -6.2, 6.9), (0, -.20, .98), 24.6, *size, fstop=11, focus=9, shift=(0, .055)); return o
def p6(size=PH): return six(size, ("jo",), {"jo": "guardcup"})                     # the bid has come round to you
def p6x(size=PH): return six(size, ("rowan",), {"rowan": "guardcup"}, L6=(4, 6, 2))  # Rowan has to answer. You may call it exact
def p6r(size=PH): return six(size, ("jo",), {"jo": "take", "hana": "lean"}, up=HAND6)
def p6l(size=PH): return six(size, ("jo",), {"jo": "beaten"}, L6=(3, 1, 6), dull=True)
def p16(size=PH, spot=("oskar",)):
    o, L = crowd_(ALL, .84, spot, {"oskar": "guardcup"}, None, me=False, k=.95); mine_((0, -L / 2 - .30, TZ), L=(5, 2)); city(9.5, 3)
    camera((0, -8.3, 7.0), (0, -.62, .95), 25.0, *size, fstop=16, focus=11, shift=(0, .080)); return o
def slab(x, y, w, d, c=PINK):
    b = lambda k: [(x + sx * (w / 2 - k), y + sy * (d / 2 - k)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    obj(plate(b(0), TZ - .10, TZ, .02), mat("#0b1024", .10, .2, coat=1, spec=.7)); obj(tube([(p, q, TZ + .002) for p, q in b(.03)], .010, 8, 1, True), glow(c, 5)); obj(plate(b(.09), TZ, TZ + .004), mat("#141d44", .82, bump=.5, bs=220, sheen=.5)); obj(box(w * .9, .06, TZ - .1, .02), mat("#0d142c", .3, .6), (x, y + d * .3, (TZ - .1) / 2))
def stage(ids, P, spot, poses, side=None, reveal=None, k=1.0, cr=.20, ds=.26, face=4):
    """The TV's table: everybody sits round the far side, so every face is seen. P: id -> (x, y, yaw)."""
    start([(PICK[i], poses.get(i, LEAN[j % 2])) for j, i in enumerate(ids)]); obj(box(40, 40, .1, 0), mat("#0b1124", .35, coat=.4), (0, 0, -.05)); city(9.5, 8); out = {}; n = 0
    for j, i in enumerate(ids):
        x, y, yaw = P[i]; c = (side or {}).get(i) or col(i); u = (math.sin(yaw), -math.cos(yaw)); p = (x + u[0] * .66, y + u[1] * .66, TZ); hot = i in spot
        f = who(PICK[i], (x, y, 0), yaw, poses.get(i, LEAN[j % 2]), own_(i), fine=max(FN, 1.5)); out[i] = tuple(at_joint(f, "hed")); t = (x, y, 1.4)
        linked(light("AREA", (x + u[0] * 2.4 - .5, y + u[1] * 2.4 - .6, 2.9), t, (210 if hot else 78) * k, "#fff0dc", .8)); linked(light("AREA", (x - u[0] * 1.2 + .8, y - u[1] * 1.2, 2.9), t, (260 if hot else 170) * k, mix(c, "#ffffff", .30), .7))
        if reveal: n = handrow(reveal[i], p[0], p[1], yaw, face, ds, ds * 1.18, out, n)
        else: cup(p, c, r=cr, h=cr * 1.5)
        if hot: light("SPOT", (x + u[0] * .3, y + u[1] * .3, 4.3), (x + u[0] * .2, y + u[1] * .2, 1.0), 520 * k, "#ffe6c0", .10, spot=.5, blend=.4); shaft((x + u[0] * .3, y + u[1] * .3, 4.6), (x + u[0] * .25, y + u[1] * .25, TZ - .3), .12, .75, c="#ffe0b0", k=.5, a=.13)
        out["c_" + i] = (p[0], p[1], TZ + .2)
    q = light("AREA", (0, -3, 5.4), (0, 0, 0), 240 * k, "#cfdcff", 3); q.visible_glossy = False; return out
def tv_six(spot, poses, up=None):
    P = dict(sam=(-2.62, -.15, math.pi / 2 - .30), nkechi=(-1.68, 1.02, .16), hana=(-.56, 1.10, .05), rowan=(.56, 1.10, -.05), ali=(1.68, 1.02, -.16), jo=(2.62, -.15, -math.pi / 2 + .30))
    o = stage(SIX, P, spot, poses, reveal=up, k=.85, cr=.215, ds=.20); longtable_x(3.9); camera((0, -6.6, 2.95), (0, .3, 1.22), 46, *TV, fstop=7, focus=6.4, shift=(0, -.025)); return o
def tv6(): return tv_six(("rowan",), {"rowan": "guardcup", "hana": "lean", "sam": "guardcup", "jo": "lean"})
def tv6r(): return tv_six(("jo",), {"jo": "take", "hana": "lean", "sam": "guardcup"}, HAND6)
def tvlast(): return tv_six(("jo",), {"jo": "beaten", "sam": "guardcup", "nkechi": "lean"})
def longtable_x(L):
    n = set(C.scene.collection.objects); longtable(L, w=.72); e = empty((0, .12, 0), (0, 0, math.pi / 2))
    for q in C.scene.collection.objects:
        if q not in n and q is not e and q.parent is None: q.parent = e
HAND16 = dict(sam=[5, 2], nkechi=[6], bart=[1, 3], hana=[4, 4], bilal=[5, 6], kit=[2], freya=[3, 5], dev=[6, 2], rowan=[1, 4], lu=[5, 5], oskar=[3], ali=[2, 6], tamsin=[5], marcus=[4, 3], jo=[6, 1], priya=[2, 4])  # nine 5s, three of them wild
def tv16():  # the cups are off: the 5s light gold and the wild ones blue, one at a time
    P = {}
    for i in range(3): P[ALL[i]] = (-4.72 + .08 * i, -1.35 + .98 * i, math.pi / 2 - .22); P[ALL[13 + i]] = (4.56 + .08 * i, .61 - .98 * i, -math.pi / 2 + .22)
    for i in range(10): P[ALL[3 + i]] = (-3.78 + .84 * i, 1.85, .12 - .027 * i)
    o = stage(ALL, P, ("lu", "oskar"), {"oskar": "point", "lu": "beaten"}, None, HAND16, k=.72, ds=.25, face=5)
    slab(0, 1.20, 8.4, .86); slab(-3.80, -.52, .86, 2.58); slab(3.80, -.52, .86, 2.58)
    camera((0, -9.4, 5.0), (0, .25, .98), 52, *TV, fstop=16, focus=9, shift=(0, -.03)); return o
if __name__ == "__main__": wants(sys.argv[1:], globals())
