"""The five performance boxes: each an object out of its own game, front on, on clear film. One unit is 100 px of the phone. The words go on in the page."""
from base import *
from flip import wheel
from words import glyph
def shot(name, w, h, spp=72):
    cam = D.cameras.new("c"); o = D.objects.new("c", cam); C.scene.collection.objects.link(o); cam.type = "ORTHO"; cam.sensor_fit = "HORIZONTAL"; cam.ortho_scale = w; o.location = (0, 0, 20); C.scene.camera = o; r = C.scene.render; r.resolution_x, r.resolution_y = round(w * 200), round(h * 200); world([(-1, "#0a1230"), (1, "#8fa6e0")], .35)
    light("AREA", (-2.5, 4.5, 6), (0, 0, 0), 330, "#e6eeff", 2.6); light("AREA", (3, -4, 5), (0, -.5, 0), 150, "#ffd79a", 2.4).visible_glossy = False; light("AREA", (0, 5, 1.6), (0, 1, .1), 70, "#ffffff", 2.0); return go(name, spp, clear=True, exposure=0)
def well(w, h, at, c=CYAN, k=3, bev=.05, z=0):
    """A dark glass window set in a lit steel lip: where a line of words goes."""
    obj(box(w + .09, h + .09, .06, bev), STEEL(), (*at, z + .13)); obj(box(w + .03, h + .03, .06, bev), glow(c, k), (*at, z + .135)); obj(box(w, h, .07, bev), mat("#060a18", .12, coat=1), (*at, z + .14))
def screw(x, y, z=.12, m=None): obj(cyl(.05, .05, .01, 6), m or BRASS(), (x, y, z))
def dash(name="box-flip", fill=.945):
    """One More Flip: the bike's own clocks, between its handlebars."""
    reset(); g, navy = GUN(), mat("#13224f", .24, .35, coat=1)
    obj(bk.tube([(-1.98, 1.62, 0), (-1.45, 1.86, -.1), (-.8, 1.5, -.15), (.8, 1.5, -.15), (1.45, 1.86, -.1), (1.98, 1.62, 0)], .075, 16, 12), STEEL())
    for s in (-1, 1): obj(bk.tube([(s * 1.42, 1.87, .0), (s * 1.92, 1.66, .05)], .125, 16, 2), BLACK()); [obj(torus(.128, .012, 24, 6), glow(CYAN, 5), (s * (1.50 + .1 * i), 1.835 - .042 * i, .015 + .01 * i), (0, math.pi / 2, s * -.4)) for i in range(4)]
    P = [(-1.62, -2.70), (1.62, -2.70), (1.72, -2.55), (1.72, .30), (1.46, 1.0), (1.05, 1.0), (-1.05, 1.0), (-1.46, 1.0), (-1.72, .30), (-1.72, -2.55)]; obj(bk.plate(P, -.14, .10, .05), navy); obj(bk.tube([(x * .965, y * .965 - .03, .115) for x, y in P + P[:1]], .018, 8, 1), BRASS())
    R = 1.28; cy = 1.32; obj(lathe([(0, -.1), (R + .13, -.1), (R + .13, .16), (R + .05, .24), (R - .02, .24), (R - .04, .16), (0, .16)], 96), g, (0, cy, 0)); obj(torus(R + .015, .032, 96, 10), glow(CYAN, 6), (0, cy, .24)); obj(cyl(R - .05, .03, .005, 96), mat("#060a18", .12, coat=1), (0, cy, .155))
    for i in range(41):  # the scale round the dial, lit up to the score
        a = math.radians(222 - 264 * i / 40); r = R - .15; l = .14 if i % 5 == 0 else .07; obj(box(l, .022, .02, 0), glow(GOLD if i <= 40 * fill else "#2c3a6a", 6 if i <= 40 * fill else .7), (math.cos(a) * r, cy + math.sin(a) * r, .20), (0, 0, a))
    for i in range(3): well(3.06, .46, (0, -.42 - i * .60))
    for x in (-1.58, 1.58):
        for y in (-2.56, .16): screw(x, y)
    shot(name, 4.0, 5.7)
def hatch():
    """Who Blows First: the last bomb, opened and made safe."""
    reset(); iron, br = mat("#2a3350", .30, .8, coat=.5, bump=.2, bs=30, rv=.1), BRASS(); R = 1.30; cy = 1.25
    obj(bk.plate([(-1.62, -2.74), (1.62, -2.74), (1.78, -2.58), (1.78, .55), (1.5, 1.2), (-1.5, 1.2), (-1.78, .55), (-1.78, -2.58)], -.18, .08, .06), iron); obj(lathe([(0, -.1), (R + .24, -.1), (R + .24, .14), (R + .15, .24), (R + .02, .24), (R - .02, .14), (0, .14)], 96), iron, (0, cy, 0)); obj(torus(R + .01, .034, 96, 10), glow(CYAN, 7), (0, cy, .23))
    for i in range(12): a = tau * (i + .5) / 12; screw(math.cos(a) * (R + .16), cy + math.sin(a) * (R + .16), .20)
    obj(cyl(R - .03, .03, .005, 96), mat("#060a18", .12, coat=1), (0, cy, .13)); rr = np.random.default_rng(3)
    for i in range(14): a = tau * i / 14 + rr.uniform(-.1, .1); bolt_line((math.cos(a) * R * .97, cy + math.sin(a) * R * .97, .20), (math.cos(a + .15) * R * .72, cy + math.sin(a + .15) * R * .72, .22), "#a8f2ff", 7, .010, 6, .14, i)
    for s, c, z in ((-1, "#c0263a", 0), (-1, "#2a49b0", .1), (1, "#c9962e", 0), (1, "#c0263a", .1)):  # cut wires
        x = s * (1.62 + z * .9); obj(bk.tube([(x, 1.0 + z, .05), (x + s * .12, .7, .16), (x + s * .02, .38 + z, .20)], .040, 10, 10), mat(c, .35, coat=.7)); rod((x + s * .02, .38 + z, .20), (x + s * .0, .29 + z, .22), .018, mat("#e08a4a", .3, 1))
    for i in range(3): well(3.06, .46, (0, -.46 - i * .60), CYAN)
    for x in (-1.63, 1.63):
        for y in (-2.60, .06): screw(x, y, .10)
    shot("box-bombs", 4.0, 5.7)
def plank():
    """Solar Surf: the board itself, stood on its tail."""
    reset(); L_, w = 3.32, 1.62; pts = []
    for t in np.linspace(0, tau, 160, endpoint=False): c, s = math.cos(t), math.sin(t); pts.append((w * np.sign(c) * abs(c) ** .62 * (1 - .22 * max(0, s) ** 2 - .10 * max(0, -s) ** 2), L_ * np.sign(s) * abs(s) ** (.92 if s > 0 else .70)))
    obj(bk.plate(pts, -.10, .06, .05), mat("#0c2a4a", .14, .2, coat=1)); obj(bk.tube([(x, y, 0) for x, y in pts + pts[:1]], .060, 10, 1), glow(CYAN, 6)); obj(bk.plate([(x * .90, y * .945) for x, y in pts], .06, .075, 0), mat("#0a1a34", .16, coat=1, emit="#123c66", ek=.35)); obj(bk.tube([(x * .90, y * .945, .08) for x, y in pts + pts[:1]], .012, 8, 1), BRASS())
    obj(box(.03, 1.0, .01, 0), glow(GOLD, 3), (0, 2.45, .085)); B_ = [(.10, .5), (-.28, -.06), (-.05, -.06), (-.16, -.5), (.28, .10), (.05, .10), (.26, .5)]; obj(bk.plate([(x * .62, y * .62 + 2.32) for x, y in B_], .08, .12, 0), glow(GOLD, 3.5))
    for i in range(3): well(2.56, .46, (0, .06 - i * .60), CYAN)
    r = np.random.default_rng(2)
    for i in range(9): x = r.uniform(-1.2, 1.2); obj(blob(1, 1, 16, 10), mat("#ffb45a", .1, coat=1, emit=ORANGE, ek=2.0), (x, -2.55 - r.uniform(0, .5), .09), s=(r.uniform(.02, .05),) * 3)
    shot("box-surf", 3.7, 6.9)
def matchbox():
    """One Match: the box it came out of."""
    reset(); card, dark = mat("#101a3c", .55, .1, coat=.4, bump=.15, bs=60), mat("#0a0e1e", .8)
    obj(box(3.30, 1.5, .5, .04), mat("#c9a877", .8, bump=.3, bs=40), (0, 2.02, -.30)); obj(box(3.10, 1.4, .4, .03), dark, (0, 2.02, -.16)); r = np.random.default_rng(4)
    for i in range(11):  # what is left in the tray
        x = -1.36 + i * .272; y = 2.45 + r.uniform(-.05, .05); obj(box(.11, 1.5, .11, .01), mat("#e0b87a", .75, bump=.4, bs=30, var=.3, vs=6, var2="#b98647"), (x, y - .75, .06), (0, 0, r.normal(0, .02))); used = i > 5; obj(blob(1, 1, 24, 16), mat("#17100e", .95, bump=2, bs=22) if used else mat("#d8283a", .55, bump=.6, bs=40, emit="#ff3a20", ek=.15), (x, y + .03, .07), s=(.095, .14, .095))
    obj(box(3.56, 4.60, .52, .05), card, (0, -.42, 0)); obj(bk.tube([(-1.66, -2.60, .27), (1.66, -2.60, .27), (1.66, 1.76, .27), (-1.66, 1.76, .27), (-1.66, -2.60, .27)], .014, 8, 1), BRASS()); 
    for s in (-1, 1): obj(box(.17, 4.40, .02, .005), mat("#5a2a22", .95, bump=2.5, bs=120, var=.5, vs=40), (s * 1.62 * 1.0, -.42, .255)) if False else None
    obj(box(3.30, .20, .02, .004), mat("#6b2f24", .95, bump=2.5, bs=90, var=.6, vs=30, var2="#2a100c"), (0, 1.60, .262))  # the striker
    for x in (-1.2, -.4, .5): sparks((x, 1.60, .30), 8, ORANGE, 8, .02, .16, seed=int(x * 9 + 20), size=.008, spread=(1, .4, .3))
    for i in range(3): well(3.06, .46, (0, -.42 - i * .60), ORANGE, 2.4, z=.18)
    shot("box-match", 4.0, 5.8)
def signboard():
    """Knock One Out: a sign with its plates hung under it."""
    reset(); g, st = GUN(), STEEL(); c = GOLD
    for x in (-1.3, 1.3): obj(bk.tube([(x, 3.0, -.1), (x, 2.1, -.1)], .025, 8, 1), st)
    obj(box(3.66, 1.86, .20, .07), g, (0, 1.36, 0)); obj(box(3.44, 1.64, .06, .05), mat("#0b0e1a", .35, .4, coat=.5), (0, 1.36, .09)); P = [(math.cos(t), math.sin(t)) for t in np.linspace(0, tau, 100, endpoint=False)]; P = [(1.58 * np.sign(a) * abs(a) ** .28, 1.36 + .69 * np.sign(b) * abs(b) ** .28, .20) for a, b in P]; P = P + P[:1]; obj(bk.tube(P, .036, 10, 1), mat(mix(CYAN, "#ffffff", .3), .05, coat=1, emit=CYAN, ek=5)); obj(bk.tube(P, .015, 8, 1), glow("#dffbff", 11))
    for x in (-1.70, 1.70):
        for y in (.56, 2.16): screw(x, y, .10)
    for i in range(3):
        y = .02 - i * .62; [obj(torus(.045, .012, 16, 6), st, (x, y + .28 + j * .055, .04), (0, math.pi / 2 * (j % 2), 0)) for x in (-1.35, 1.35) for j in range(2)]; well(3.06, .46, (0, y), CYAN)
    [obj(torus(.045, .012, 16, 6), st, (x, -1.52 - j * .055, .04), (0, math.pi / 2 * (j % 2), 0)) for x in (-1.35, 1.35) for j in range(3)]; obj(box(3.30, 1.20, .12, .05), g, (0, -2.26, 0)); obj(box(3.16, 1.06, .04, .04), mat("#0b0e1a", .35, .4, coat=.5), (0, -2.26, .06)); [screw(x, y, .05) for x in (-1.5, 1.5) for y in (-2.72, -1.80)]
    shot("box-words", 4.0, 5.9)
ALL = {"flip": dash, "flip-loss": lambda: dash("box-flip-loss", .38), "bombs": hatch, "surf": plank, "match": matchbox, "words": signboard}
if __name__ == "__main__":
    for w in sys.argv[1:] or ALL: ALL[w]()
