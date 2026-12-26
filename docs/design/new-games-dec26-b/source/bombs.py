"""Who Blows First: a steel rack of glass bombs, one beat a second. Front on. x across, z up, the rack's face is y 0 and faces us (-y)."""
from base import *
KIND = {"drop": CYAN, "climb": ORANGE, "half": VIOLET}
def plasma(at, r, c, k, seed, arcs=9):
    """What is alive inside the glass."""
    rr = np.random.default_rng(seed); obj(blob(1, 1, 28, 18), glow(mix(c, "#ffffff", .2), 2.2 * k), (at[0], at[1] + r * .32, at[2]), s=(r * .55, r * .2, r * .55))
    for i in range(arcs):
        a = tau * i / arcs + rr.uniform(-.3, .3); e = (at[0] + math.cos(a) * r * .86, at[1] - r * .15 + rr.normal(0, .1 * r), at[2] + math.sin(a) * r * .86); bolt_line((at[0] + math.cos(a) * r * .22, at[1] + r * .10, at[2] + math.sin(a) * r * .22), e, mix(c, "#ffffff", .35), 9 * k, .012 * r / .6, 6, .14, seed * 31 + i)
def bomb(x, z, q, r=.62, seed=1, plates=True, tell=False):
    """One socket, and whatever is in it."""
    st, gun, brass = STEEL(), GUN(), BRASS(); face = (math.pi / 2, 0, 0)
    obj(lathe([(r * 1.22, 0), (r * 1.22, .10), (r * 1.14, .15), (r * 1.02, .15), (r * .98, .08), (r * .98, 0)], 72), gun, (x, 0, z), face)
    for i in range(8): a = tau * (i + .5) / 8; obj(cyl(.032, .03, .006, 6), st, (x + math.cos(a) * r * 1.12, -.145, z + math.sin(a) * r * 1.12), face)
    obj(cyl(r * .98, .04, 0, 48), mat("#05070e", .5, .4), (x, .02, z), face)
    if q.get("empty") or q.get("wait"): obj(torus(r * .5, .012, 48, 8), glow("#2c3a6a", 1.2), (x, -.04, z), face); [rod((x + sx * r * .3, -.03, z), (x + sx * r * .3, -.12, z), .03, brass) for sx in (-1, 1)]; return
    if q.get("shut"):  # an iris still closed
        for i in range(8): a = tau * i / 8; obj(bk.plate([(0, 0), (r * .96, 0), (r * .96 * math.cos(tau / 8), r * .96 * math.sin(tau / 8)), (r * .30, r * .34)], 0, .03, .006), mat("#2f3850", .35, .85), (x, -.05 - .008 * (i % 2), z), (math.pi / 2, a, 0) if False else (math.pi / 2, -a, 0))
        obj(cyl(.10, .05, .02), brass, (x, -.06, z), face); return
    if q.get("out"):  # what is left of one that blew
        obj(cyl(r * .92, .02, 0, 48), mat("#0b0706", .95, bump=2, bs=14, var=.8, vs=4, var2="#5a1606"), (x, -.0, z), face); rr = np.random.default_rng(seed)
        for i in range(13):
            a = tau * i / 13 + rr.uniform(-.1, .1); w = r * .22; h = r * rr.uniform(.18, .5); o = obj(bk.plate([(-w / 2, 0), (w / 2, 0), (w * rr.uniform(-.4, .4), -h)], 0, .015, 0), mat("#cfe6ff", .04, coat=1, alpha=.35), (x + math.cos(a) * r * .95, -.10, z + math.sin(a) * r * .95), (math.pi / 2, -a + math.pi / 2, 0))
        for i in range(9): a, d = rr.uniform(0, tau), rr.uniform(.1, .8) * r; obj(blob(1, 1, 8, 6), glow(ORANGE, 8), (x + math.cos(a) * d, -.03, z + math.sin(a) * d), s=rr.uniform(.008, .022))
        return
    c = KIND[q["kind"]]; hot = tell and q["left"] == 1; jam = q.get("jam"); c = RED if jam else ORANGE if hot else c; k = 1.5 if hot else .5 if jam else 1.0
    obj(torus(r * 1.0, .030, 72, 10), glow(c, 11 * k), (x, -.15, z), face); plasma((x, -.02, z), r * .9, c, k * .8, seed)
    g = mat(mix(c, "#ffffff", .75), .02, coat=1, alpha=.13, spec=.9); obj(lathe([(r * .97 * math.cos(t), r * .74 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 22)], 72), g, (x, -.12, z), face)
    # a curved shine on the glass, and the metal cap the number sits in
    fr_ = [(x - r * .62 * math.cos(t), -.12 - r * .60, z + r * .62 * math.sin(t)) for t in np.linspace(.35, 1.25, 16)]; ribbon(fr_, .012, .05, .15, .75, "#ffffff", 1.4, (0, 1, 0))
    light("POINT", (x, -.9, z), (0, 0, 0), 22 * k, c, .25)
def rack(n, w=3.62, z0=-4.7, z1=4.5):
    """The machine the bombs sit in."""
    body = mat("#2c3658", .42, .8, coat=.3, bump=.10, bs=120, rv=.12, vs=3); obj(box(w + .30, .5, z1 - z0 + .3, .12, 4), body, (0, .30, (z0 + z1) / 2)); 
    for s in (-1, 1):
        obj(box(.10, .16, z1 - z0, .03), STEEL(), (s * (w / 2 + .06), .0, (z0 + z1) / 2)); obj(box(.022, .02, z1 - z0 - .4, .004), glow(CYAN, 4), (s * (w / 2 + .06), -.09, (z0 + z1) / 2))
        for i in range(9): obj(cyl(.03, .03, .006, 6), BRASS(), (s * (w / 2 + .06), -.075, z0 + .2 + i * (z1 - z0 - .4) / 8), (math.pi / 2, 0, 0))
    rr = np.random.default_rng(4)  # cable runs behind the sockets
    for i in range(7): y = -.0; x = rr.uniform(-.5, .5); obj(bk.tube([(x, .02, z1 + .3), (x + rr.uniform(-.3, .3), -.06, 1.4), (x + rr.uniform(-.3, .3), -.06, -.6), (x + rr.uniform(-.4, .4), .02, z0 - .3)], .035, 10, 14), mat(["#7a1f2c", "#1d2a55", "#8a6a22", "#1f2a3c"][i % 4], .4, coat=.6))
def lamps(n, x0=0, z=3.42):
    """Five shields: lamps along the top. A blast puts one out for good."""
    for i in range(5):
        x = (i - 2) * .56; on = i < n; obj(box(.48, .12, .20, .04), GUN(), (x, -.06, z)); obj(box(.40, .04, .11, .03), glow(CYAN, 7) if on else mat("#1a0d14", .3, coat=.6), (x, -.125, z))
        if not on: bolt_line((x - .1, -.15, z + .05), (x + .1, -.15, z - .05), "#3a2030", .6, .008, 4, .1, i)
def spots(n):
    rows = (n + 1) // 2; gy = 6.55 / rows; r = min(.735, gy / 2.55); return [((-1 if i % 2 == 0 else 1) * .91, 2.98 - gy * (i // 2 + .5), r) for i in range(n)]
def ahead(x, z, y, y0=-.12):
    """The same place on the screen, brought forward to y."""
    c = C.scene.camera.location; f = (y - c.y) / (y0 - c.y); return (c.x + (x - c.x) * f, y, c.z + (z - c.z) * f)
def number(q, x, z, r, plates):
    """Bright numerals cut from metal, standing off the glass."""
    if q.get("v") is None or q.get("out") or q.get("wait"): return
    s = str(q["v"]); up = .16 * r if plates else 0; size = r * (1.02 if len(s) < 2 else .92 if len(s) == 2 else .70); m = glow("#ffffff", 3.4) if not q.get("jam") else glow("#ffb7c0", 2.2)
    text(s, size, .02, m, ahead(x, z + up, -.12 - r * .80), (math.pi / 2, 0, 0)); text(s, size * 1.0, .10, mat("#0a1026", .3, .6), ahead(x, z + up, -.12 - r * .80 + .13), (math.pi / 2, 0, 0))
    if plates: 
        t = {"drop": "−%d", "climb": "+%d", "half": "÷%d"}[q["kind"]] % (q["k"] if q["kind"] != "half" else 2); c = KIND[q["kind"]]; obj(box(r * .98, .05, r * .44, .06), BLACK(), ahead(x, z - r * .56, -.12 - r * .72)); obj(box(r * 1.04, .03, r * .50, .06), BRASS(), ahead(x, z - r * .56, -.12 - r * .69)); text(t, r * .40, .008, glow(c, 4), ahead(x, z - r * .56, -.12 - r * .72 - .035), (math.pi / 2, 0, 0))
def blast(x, z, r, seed=2):
    """One going up: a white heart, a ring, fire and glass."""
    disc((x, -1.0, z), r * 3.4, ORANGE, 2.4, .75); disc((x, -1.1, z), r * 1.9, "#ffd27a", 5, .9); disc((x, -1.2, z), r * .9, "#ffffff", 16, 1); rr = np.random.default_rng(seed)
    P = [(x + math.cos(a) * r * 2.0, -1.0, z + math.sin(a) * r * 2.0) for a in np.linspace(0, tau, 80)]; ribbon(P, .10, .10, .7, .7, "#ffcf8a", 4, (0, 1, 0))
    for i in range(16): a = tau * i / 16 + rr.uniform(-.15, .15); flame((x + math.cos(a) * r * .3, -.95, z + math.sin(a) * r * .3), (math.cos(a), -.25, math.sin(a)), r * rr.uniform(1.2, 2.6), r * rr.uniform(.22, .42), seed=i, k=.8)
    sparks((x, -1.0, z), 150, ORANGE, 14, r * .8, r * 4.2, seed=seed, size=.028, spread=(1, .4, 1), stretch=4); sparks((x, -1.0, z), 60, "#d8ecff", 4, r, r * 3.6, seed=seed + 9, size=.05, spread=(1, .5, 1), stretch=1)
    light("POINT", (x, -1.8, z), (0, 0, 0), 900, "#ffa04a", .4)
def cut(x, z, r, c=GOLD, pay=3):
    """Made safe: the bomb drops out of its socket and the charge jumps off it."""
    disc((x, -.7, z), r * 1.9, c, 1.5, .55); P = [(x + math.cos(a) * r * 1.32, -.6, z + math.sin(a) * r * 1.32) for a in np.linspace(0, tau, 80)]; ribbon(P, .06, .06, .9, .9, c, 6, (0, 1, 0)); sparks((x, -.7, z), 110, c, 13, r * .7, r * 2.7, seed=5, size=.024, spread=(1, .4, 1), stretch=4)
    for i in range(7): a = tau * i / 7 + .2; bolt_line((x + math.cos(a) * r * .4, -.7, z + math.sin(a) * r * .4), (x + math.cos(a) * r * 1.3, -.7, z + math.sin(a) * r * 1.3), "#fff2cf", 12, .014, 6, .12, i + 3)
def scene(fr, name, small=False, after=None, spp=56, shields=None, hide=()):
    reset(); s, x = fr["s"], fr["x"]; n = len(x["slots"]); world([(-1, "#04060f"), (0, "#0a1230"), (1, "#0b1536")], .8); camera((0, -12.4, .5), (0, 0, -.05), 18.0, W2, H2)
    rack(n); lamps(s["shields"] if shields is None else shields); L = spots(n)
    for i, (q, (px_, pz, r)) in enumerate(zip(x["slots"], L)):
        if i in hide: q = {"wait": 1}
        bomb(px_, pz, q, r, i + 3, x.get("plates"), x.get("tell")); number(q, px_, pz, r, x.get("plates"))
    light("AREA", (-3.5, -7, 5), (0, 0, 0), 760, "#e6eeff", 3.4); light("AREA", (4, -5, -3), (0, 0, -1), 420, "#ffcf9a", 2.5); light("AREA", (0, -3, 5.4), (0, 0, 2.4), 240, "#9fc4ff", 2)
    if after: after(L, x["slots"])
    return go(name, spp, small=small)
def won(L, S_):
    for i, (x, z, r) in enumerate(L): disc((x, -.35, z), r * 1.5, GOLD, 1.1, .45); obj(torus(r * .72, .05, 64, 10), glow(GOLD, 7), (x, -.10, z), (math.pi / 2, 0, 0)); obj(bk.tube([(x - r * .34, -.20, z - r * .02), (x - r * .08, -.20, z - r * .28), (x + r * .38, -.20, z + r * .30)], .055, 10, 1), glow("#fff0c4", 7))
    for (x, z, c, q, sd) in ((-1.0, 1.4, GOLD, 2.0, 1), (1.1, -.6, CYAN, 1.8, 2), (-.4, -2.3, GOLD, 1.6, 3)): sparks((x, -1.4, z), 130, c, 12, .3, q, seed=sd, size=.026, spread=(1, .3, 1), stretch=4)
F_ = lambda k, a="a": ST[k]["frames"][a]
def tapped(k, a): fr = F_(k, a); return fr, fr["act"]
def story(a, name):
    fr, i = tapped("bombsStory", a); slots = fr["x"]["slots"]
    if a in ("2", "6") and i is not None: return scene(fr, name, True, lambda L, S_: cut(*L[i]), hide=(i,))
    if a == "4": return scene(fr, name, True, lambda L, S_: [blast(*L[j], seed=j + 2) for j, q in enumerate(slots) if q.get("out")][:0] or [blast(*L[j], seed=j + 2) for j in [j for j, q in enumerate(slots) if q.get("out")][:1]])
    return scene(fr, name, True)
def lost():
    fr = F_("bombsLoss"); slots = [dict(q, out=60) for q in fr["x"]["slots"]]; fr = dict(fr, x=dict(fr["x"], slots=slots)); return scene(fr, "bombs-loss", after=lambda L, S_: (blast(*L[3], seed=4), [sparks((x, -.5, z), 26, ORANGE, 9, .1, 1.0, seed=i, size=.016, up=.6) for i, (x, z, r) in enumerate(L)], [disc((L[0][0] + .1 * j, -1.2, L[0][1] + .28 * j), .5 + .07 * j, "#6b7592", .4, .30 - .02 * j) for j in range(10)]), shields=0)
SHOTS = {"easy": lambda: scene(F_("bombsEasy"), "bombs-easy"), "expert": lambda: scene(F_("bombsExpert"), "bombs-expert"), "win": lambda: scene(F_("bombsWin"), "bombs-win", after=won), "loss": lost, **{"s" + a: (lambda a=a: story(a, "bombs-s" + a)) for a in "123456"}}
if __name__ == "__main__":
    for w in sys.argv[1:] or SHOTS: SHOTS[w]()
