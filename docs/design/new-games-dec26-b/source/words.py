"""Knock One Out: a word in neon on a wet wall at night. Front on. x across, z up; the wall faces us (-y)."""
from base import *
W_ = 5.4; H_ = W_ * H2 / W2; D_ = 15; ZS = 1.15  # the picture's width in metres, and the height the sign hangs at
def glyph(ch, size, m, at, rot=(0, 0, 0), rad=.030, parent=None, inner=None):
    """One letter bent out of glass tube: its outline, with a finer line of light inside."""
    c = D.curves.new("n", "FONT"); c.body = ch; c.size = size; c.fill_mode = "NONE"; c.bevel_depth = rad; c.bevel_resolution = 4; c.align_x = "CENTER"; c.align_y = "CENTER"; f = os.environ["FONT2"]; c.font = D.fonts.get(os.path.basename(f)) or D.fonts.load(f); o = D.objects.new("n", c); C.scene.collection.objects.link(o); c.materials.append(m); o.location = at; o.rotation_euler = rot; o.parent = parent
    if inner: glyph(ch, size, inner, (at[0], at[1], at[2]), rot, rad * .42, parent)
    return o
def wall():
    """Wet black brick, and the street below it."""
    m = mat("#3a4260", .32, .1, coat=.5, bump=1.2, bs=14, var=.6, vs=2.2, var2="#1c2136", rv=.2); m2 = mat("#07080f", .6); bw, bh = .62, .25; r = np.random.default_rng(3); obj(box(12, .1, 24, 0), m2, (0, .20, 0)); V_, Fc = [], []; b = bk.box(bw - .03, .16, bh - .03, .018, 2); pts = np.empty(len(b.vertices) * 3, np.float32); b.vertices.foreach_get("co", pts); pts = pts.reshape(-1, 3); polys = [tuple(p.vertices) for p in b.polygons]
    for j in range(-9, 36):
        for i in range(-6, 7):
            x = i * bw + (bw / 2 if j % 2 else 0); z = j * bh; q = pts + np.array([x, .10 + r.normal(0, .010), z]); k = len(V_); V_ += [tuple(p) for p in q]; Fc += [tuple(k + v for v in p) for p in polys]
    obj(make(None, V_, Fc, False), m)
    g = mat("#10131f", .10, .2, coat=1, bump=.35, bs=2.2, rv=.10, vs=1.2); obj(grid(60, 60, lambda u, v: ((u - .5) * 12, .1 - v * 9, -1.55 + .015 * fbm((u * 20, v * 16, 1)))), g)
    for x in (-2.35, 2.35): obj(bk.tube([(x, -.10, 6), (x, -.10, -1.5)], .055, 12, 1), mat("#2b3247", .35, .85)); [obj(torus(.075, .02, 20, 6), STEEL(), (x, -.10, z)) for z in (5.2, 3.3, -.9)]
def fbm(p, o=4): return NZ.fractal(V(p), 1.0, 2.1, o)
def frame(n, w, h, par, done, c):
    """A steel carrier with a row of lamps over it: one for each letter that can go."""
    st, gun = STEEL(), GUN(); obj(box(w + .16, .10, h, .04), mat("#0b0e1a", .45, .6, coat=.3), (0, -.10, ZS))
    for z in (ZS + h / 2, ZS - h / 2): obj(box(w + .26, .16, .09, .025), gun, (0, -.14, z)); obj(box(w + .20, .02, .018, .004), glow(c, 2.2), (0, -.225, z))
    for x in (-w / 2 - .09, w / 2 + .09): obj(box(.09, .16, h + .09, .025), gun, (x, -.14, ZS)); [obj(cyl(.022, .03, .005, 6), BRASS(), (x, -.22, z), (math.pi / 2, 0, 0)) for z in (ZS + h / 2 - .1, ZS - h / 2 + .1)]
    for x in (-w / 2 + .12, w / 2 - .12): obj(bk.tube([(x, -.12, ZS + h / 2), (x, -.12, 7)], .020, 8, 1), st)
    obj(box(.62, .20, .34, .05), gun, (w / 2 - .5, -.16, ZS - h / 2 - .30)); obj(box(.30, .03, .05, .01), glow(c, 4), (w / 2 - .5, -.27, ZS - h / 2 - .26)); obj(bk.tube([(w / 2 - .5, -.16, ZS - h / 2 - .1), (w / 2 - .62, -.18, ZS - h / 2 - .02), (w / 2 - .5, -.14, ZS - h / 2 + .06)], .025, 8, 8), BLACK())
    for i in range(par):
        x = (i - (par - 1) / 2) * .34; z = ZS + h / 2 + .30; on = i < done; obj(cyl(.075, .07, .012, 24), gun, (x, -.10, z), (math.pi / 2, 0, 0)); obj(blob(1, 1, 24, 16), glow(GOLD, 8) if on else mat("#25304f", .08, coat=1, emit="#4b5f94", ek=.5), (x, -.18, z), s=(.062, .045, .062))
def lay(n): z = min((W_ - .62) / n, 1.13); return [((i - (n - 1) / 2) * z) for i in range(n)], z
def letters(w, c, size_n=None, k=1.0, flick=None, slide=0, gapat=None):
    n = len(w); X, z = lay(n); size = min(2.35, z * 2.05); tubes = mat(mix(c, "#ffffff", .35), .05, coat=1, emit=c, ek=5.5 * k); core = glow(mix(c, "#ffffff", .75), 12 * k); off = mat("#3a4058", .10, coat=1, alpha=.75)
    for i, ch in enumerate(w):
        x = X[i] + (0 if gapat is None else (slide * z / 2 * (1 if i >= gapat else -1))); dark = flick and i in flick; glyph(ch.upper(), size, off if dark else tubes, (x, -.36, ZS), (math.pi / 2, 0, 0), .030 * min(1.25, size / 1.5), inner=None if dark else core)
        for s in (-1, 1): rod((x + s * size * .10, -.14, ZS + size * .24 * s), (x + s * size * .10, -.36, ZS + size * .24 * s), .014, STEEL())
        if not dark: light("POINT", (x, -1.0, ZS), (0, 0, 0), 55 * k * z, c, .30).visible_glossy = False
    wash(c, k); return X, z, size
def wash(c, k=1.0):
    for x in (-1.6, 1.6):
        for z in (ZS + 1.9, ZS - 1.5): light("POINT", (x, -1.3, z), (0, 0, 0), 70 * k, c, .5).visible_glossy = False
def neon_bolt(c, k=1.0):
    P = [(p[0] * 1.05, p[1] * 1.05) for p in [(.10, .5), (-.28, -.06), (-.05, -.06), (-.16, -.5), (.28, .10), (.05, .10), (.26, .5)]]; L = [(a, -.22, 4.35 + b) for a, b in P]
    for i in range(len(L)): rod(L[i], L[(i + 1) % len(L)], .030, mat(mix(c, "#ffffff", .35), .05, coat=1, emit=c, ek=5 * k)); rod(L[i], L[(i + 1) % len(L)], .013, glow(mix(c, "#ffffff", .75), 11 * k))
    obj(torus(.86, .024, 80, 10), mat(mix(CYAN, "#ffffff", .3), .05, coat=1, emit=CYAN, ek=4 * k), (0, -.20, 4.35), (math.pi / 2, 0, 0)); obj(cyl(.98, .06, .02, 64), mat("#0b0e1a", .45, .6), (0, -.02, 4.35), (math.pi / 2, 0, 0)); light("POINT", (0, -1.0, 4.35), (0, 0, 0), 60 * k, c, .3)
def fallen(chs, seed=1):
    """What has been knocked out lies dead in the wet street."""
    r = np.random.default_rng(seed); n = len(chs)
    for i, ch in enumerate(chs):
        x = (i - (n - 1) / 2) * min(1.0, 4.4 / max(1, n)) + r.normal(0, .08); y = -1.1 - (i % 2) * 1.0 - r.uniform(0, .3); glyph(ch.upper(), 1.5, mat("#9fb4d8", .08, .1, coat=1, alpha=.75, emit="#5b7fd6", ek=.55), (x, y, -1.42), (r.uniform(-.12, .12), r.uniform(-.1, .1), r.uniform(-.9, .9)), .026)
    shards((0, -1.8, -1.50), 60, seed, 2.3, flat=True)
def shards(at, n, seed, R, flat=False, dirn=None):
    r = np.random.default_rng(seed); g = mat("#dfeeff", .03, coat=1, alpha=.55, emit="#bfe0ff", ek=.35)
    for i in range(n):
        d = r.normal(size=3); d /= np.linalg.norm(d); p = np.array(at) + (d * np.array([1, .45, 0 if flat else 1]) * R * r.random() ** .6); s = r.uniform(.02, .075); obj(bk.plate([(0, 0), (s * r.uniform(.4, 1), s * .2), (s * .2, s * r.uniform(.6, 1.6))], 0, .006, 0), g, tuple(p), (0, 0, r.uniform(0, 6)) if flat else tuple(r.uniform(0, 6, 3)))
def smash(x, size, c, seed=2):
    """The letter going: glass out of the frame and the charge let loose."""
    p = (x, -.6, ZS); disc((x, -.45, ZS), size * .95, c, 2.0, .7); disc((x, -.8, ZS), size * .42, "#ffffff", 9, .9); shards(p, 70, seed, size * 1.15); sparks(p, 170, "#fff0c8", 13, .1, size * 1.7, seed=seed, size=.016, spread=(1, .6, 1), stretch=5, up=-.12); r = np.random.default_rng(seed)
    for i in range(9): a = tau * i / 9 + r.uniform(-.2, .2); bolt_line(p, (x + math.cos(a) * size * .8, -.7, ZS + math.sin(a) * size * .8), mix(c, "#ffffff", .5), 14, .012, 9, .10, seed + i)
    light("POINT", (x, -1.5, ZS), (0, 0, 0), 120, "#fff0d0", .2)
def rain(n=420, seed=1):
    r = np.random.default_rng(seed); V_, Fc = [], []
    for i in range(n): x, y, z, l = r.uniform(-3.4, 3.4), r.uniform(-4, -.4), r.uniform(-2.3, 6), r.uniform(.12, .34); k = len(V_); V_ += [(x - .003, y, z), (x + .003, y, z), (x + .003 - l * .10, y, z - l), (x - .003 - l * .10, y, z - l)]; Fc.append((k, k + 1, k + 2, k + 3))
    fade(V_, Fc, [.30] * len(V_), "#bcd4ff", .9, "rain")
def scene(fr, name, small=False, c=None, flick=None, spp=60, going=None, blackout=False, after=None, k=1.0, word=None):
    """going: the letter smashed this moment is shown going, in the place it stood."""
    reset(); s, x = fr["s"], fr["x"]; hist = s["hist"]; w = word or s["w"]; c = c or (GOLD if s["run"] and hist else CYAN); world([(-1, "#03040a"), (0, "#070a18"), (1, "#0a1026")], .6); camera((0, -D_, 3.6), (0, 0, 1.55), 2 * math.degrees(math.atan(W_ / 2 / D_)), W2, H2); wall()
    X, z = lay(len(w)); size = min(2.35, z * 2.05); fw = max(2.6, z * len(w) + .1); frame(len(w), min(fw, W_ - .36) + (.16 if len(w) > 3 else 0), size * .86 + .24, x["par"], len(hist), c)
    gone = [h["w"][h["pos"]] for h in hist]
    if going and hist:  # the letters have not closed up yet
        h = hist[-1]; p = h["pos"]; X, z = lay(len(h["w"])); size = min(2.35, z * 2.05)
        for i, ch in enumerate(h["w"]):
            if i != p: tubes = mat(mix(c, "#ffffff", .35), .05, coat=1, emit=c, ek=5.5); glyph(ch.upper(), size, tubes, (X[i], -.36, ZS), (math.pi / 2, 0, 0), .030 * min(1.25, size / 1.5), inner=glow(mix(c, "#ffffff", .75), 12)); light("POINT", (X[i], -1.0, ZS), (0, 0, 0), 55 * z, c, .30).visible_glossy = False
        wash(c); smash(X[p], size, c, 3 + p); gone = gone[:-1]
    else: letters(w, c, k=k, flick=flick)
    if gone: fallen(gone, len(gone) + 2)
    neon_bolt(GOLD if after is cheers else c if c == RED else CYAN, .35 if c == RED else 1); rain(); light("AREA", (-3, -6, 6), (0, 0, 1), 170, "#8fb0ff", 3); light("AREA", (3.5, -5, -1), (0, 0, -1), 90, VIOLET, 3); light("AREA", (0, -1.0, 7), (0, 0, 2), 90, "#5b7cff", 3)
    if after: after()
    return go(name, spp, small=small)
F_ = lambda k, a="a": ST[k]["frames"][a]
def cheers():
    for (x, z, c, r_, sd) in ((-1.6, 3.5, GOLD, 1.3, 1), (1.6, 4.2, CYAN, 1.2, 2)): sparks((x, -1.0, z), 150, c, 12, .2, r_, seed=sd, size=.018, spread=(1, .4, 1), stretch=4.5); disc((x, -.9, z), r_ * 1.3, c, 1.1, .4)
    sparks((0, -.7, ZS), 160, GOLD, 12, .6, 2.2, seed=6, size=.018, spread=(1, .4, 1), stretch=4)
def faulty(): bolt_line((-1.6, -.5, ZS + .8), (-1.1, -.6, ZS + .2), "#ffb0b8", 12, .010, 8, .12, 3); sparks((1.55, -.4, ZS - 1.0), 70, ORANGE, 10, .05, 1.0, seed=3, size=.012, spread=(.6, .5, 1), dirn=(.1, -.2, -1), cone=.6, stretch=4)
SHOTS = {
 "easy": lambda: scene(F_("wordsEasy"), "words-easy"), "expert": lambda: scene(F_("wordsExpert"), "words-expert", going=True),
 "win": lambda: scene(F_("wordsStory", "6"), "words-win", after=cheers), "loss": lambda: scene(F_("wordsStory", "3"), "words-loss", c=RED, flick=[1, 3], after=faulty, k=.7),
 "s1": lambda: scene(F_("wordsStory", "1"), "words-s1", small=True), "s2": lambda: scene(F_("wordsStory", "2"), "words-s2", small=True, going=True), "s3": lambda: scene(F_("wordsStory", "3"), "words-s3", small=True, c=RED),
 "s4": lambda: scene(F_("wordsStory", "4"), "words-s4", small=True, going=True), "s5": lambda: scene(F_("wordsStory", "5"), "words-s5", small=True, going=True), "s6": lambda: scene(F_("wordsStory", "6"), "words-s6", small=True, after=cheers),
}
if __name__ == "__main__":
    for w in sys.argv[1:] or SHOTS: SHOTS[w]()
