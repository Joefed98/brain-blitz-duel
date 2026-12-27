"""Past Lives' and Return to Sender's sprites, from the signed mockup's own models (docs/design/new-games-dec26, stage 2).
   python sheets.py <out dir> <sheet...>   needs bpy 5; one PNG a sheet at 2 px to a world px. pack.cjs turns them into webp.
   1 unit = 10 world px, camera straight down, y up."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; from parts import *
# Return to Sender's five ships: none of them green or yellow, so each one stands off the emerald sky (Joe, 27 Dec 2026).
HUE = ["#2fa8ff", "#ff6a1f", "#ff3fae", "#eef2ff", "#9a5cff"]
# Its light: a yellow sun over an emerald sky.
SUNNY = dict(warm=(1, .88, .56), cool=(.42, 1, .66), rim=(1, .82, .3))
def sheet(w, h, samples=24, clear=True):
    reset(samples, 2, clear, w, h); cam_ortho(max(w, h)); return lambda x, y, z=0: Vector(((x - w / 2) / 10, (h / 2 - y) / 10, z))

def NAVY():
    """Past Lives' light: cold blue from the top left, cyan from below, no purple (Joe, 27 Dec 2026)."""
    area((-18, 30, 34), (0, 0, 0), 26, 9000, (.42, .66, 1)); area((25, -35, 20), (0, -5, 0), 16, 5200, (.10, .62, 1)); area((-28, -30, 12), (-5, -10, 0), 12, 2600, (.2, .8, 1))

def past_floor():
    """The deck: hexagonal plates with lit seams. 390 x 780, nothing on it."""
    sheet(390, 780, 48, False); world((.01, .03, .10), .8, (.05, .16, .44))
    dk = mat("deck", "#132a63", .8, .34, bump=.10, scale=2.2, wear=.14); gl = mat("seam", "#000000", 0, .5, "#1c8cff", .55)
    obj("floor", [(-30, -45, -.6), (30, -45, -.6), (30, 45, -.6), (-30, 45, -.6)], [[0, 1, 2, 3]], gl); R = 5.2; random.seed(4)
    for i in range(-6, 7):
        for j in range(-10, 11):
            x = i * R * 1.5; y = j * R * math.sqrt(3) + (i % 2) * R * math.sqrt(3) / 2
            if abs(x) < 25 and abs(y) < 45: o = plate([(math.cos(k * math.pi / 3) * R * .985, math.sin(k * math.pi / 3) * R * .985) for k in range(6)], -.5, 0, dk, .10); o.location = (x, y, random.uniform(-.05, .05)); o.rotation_euler = (random.uniform(-.012, .012), random.uniform(-.012, .012), 0)
    NAVY()

def past_kit():
    """A wall bar standing and lying (22 x 150, 150 x 22: the ends are kept and the middle is stretched), a cell lit and unlit."""
    at = sheet(240, 170, 48); world((.04, .06, .14), 1, (.06, .18, .44)); st = mat("steel", "#5a6c8e", 1, .28, wear=.1); dark = mat("dark", "#0f1c38", .9, .4); cy = mat("cy", "#000000", 0, .4, "#18bfff", 2.2); mg = mat("mg", "#000000", 0, .4, "#8fd0ff", 7); glass = mat("gl", "#c8f6ff", 0, .03, glass=1.0)
    def wall(x, y, w, h):
        c = at(x + w / 2, y + h / 2); a, b = w / 10, h / 10; box((c.x, c.y, 1.0), (a, b, 2.0), dark, .22, seg=3); box((c.x, c.y, 2.05), (a - .5, b - .5, .3), st, .1)
        if a > b: box((c.x, c.y, 2.25), (a - 1.3, .28, .12), mg, .03)
        else: box((c.x, c.y, 2.25), (.28, b - 1.3, .12), mg, .03)
        for s in (-1, 1): box((c.x + (s * (a / 2 - .55) if a > b else 0), c.y + (0 if a > b else s * (b / 2 - .55)), 2.1), (.35, 1.28, .4) if a > b else (1.28, .35, .4), dark, .06)
    wall(10, 10, 22, 150); wall(50, 10, 150, 22)
    for k, x in enumerate((75, 135)):
        p = at(x, 80); torus(1.15, .16, st, (p.x, p.y, .5)); 
        if k == 0: torus(1.15, .06, cy, (p.x, p.y, .68)); ball(.72, cy, (p.x, p.y, .9)); ball(1.02, glass, (p.x, p.y, .9)); point((p.x, p.y, 2.6), 90, (.15, .8, 1), .5)
        else: lathe([(.82, 0), (.82, .3), (.6, .42)], dark, 40, None, (p.x, p.y, .3))
        for q in range(3): t = q * 2.094 + .5; box((p.x + math.cos(t) * 1.3, p.y + math.sin(t) * 1.3, .55), (.55, .42, .45), dark, .08, rot=(0, 0, t))
    NAVY()

def past_box():
    """The performance box: a power cell with steel caps. 290 x 530."""
    at = sheet(290, 530, 40); world((.12, .13, .22), 1.0); studio((1, .9, .78), (.4, .7, 1), 1.0, (.1, .7, 1))
    st = mat("st", "#a9b3cf", 1, .24, wear=.1); dk = mat("dk", "#262d48", .9, .4, wear=.1); em = mat("em", "#000000", 0, .4, "#22d6ff", 9); gl = mat("in", "#04101f", .1, .12, "#0a5fa0", .35, coat=1)
    box((0, 0, -1), (24.5, 40, 3), gl, 3.2, seg=8)
    for a in (-1, 1): box((a * 12.6, 0, .3), (2.0, 34, 3.2), st, .7, seg=4); box((a * 11.3, 0, 1.3), (.5, 33, .8), em, .12)
    for a in (-1, 1):
        box((0, a * 20.6, .6), (30 * .93, 4.6, 5), st, 1.1, seg=5); box((0, a * 18.0, 1.4), (26, 1.0, 4), dk, .3); box((0, a * 23.6, .3), (20, 2.4, 4), dk, .6, seg=4); box((0, a * 25.4, .2), (9, 1.8, 3), mat("gd", "#d9a441", 1, .24), .5, seg=4); box((0, a * 20.6, 3.15), (20, .55, .2), em, .05)
        for b in (-1, 1): cyl((b * 12.2, a * 20.6, 3), (b * 12.2, a * 20.6, 3.5), .9, dk, n=6)

CELL = dict(g=(0, 72), w=(72, 80), h=(152, 80), F=(232, 116))
def city(at, x, y, k, alive):
    c = at(x, y); r = random.Random(k + 3); gl = mat("dome", "#e6ffe2", 0, .02, glass=1, alpha=.35); bd = mat("bd", "#1d3329", .7, .35); wn = mat("wn", "#000000", 0, .5, "#ffd84a", 5); wc = mat("wc", "#000000", 0, .5, "#b8ffd0", 5); rn = mat("rim", "#cbb27a", 1, .25); bk = mat("burnt", "#171313", .4, .8)
    cyl((c.x, c.y - 1.2, 0), (c.x, c.y - .1, 0), 4.4, rn if alive else bk, n=48)
    for q in range(9):
        u = -3 + q * .75; h = (3.4 - abs(u) * .75 + r.random() * .7) * (1 if alive else .28 + .3 * r.random()); box((c.x + u, c.y + h / 2, r.uniform(-1, .6)), (.62, h, .62), bd if alive else bk, .05, rot=(0, 0, 0 if alive else r.uniform(-.3, .3)))
        if alive:
            for j in range(int(h / .32)):
                for i in (-1, 1):
                    if r.random() < .62: box((c.x + u + i * .14, c.y + .2 + j * .32, 1.0), (.12, .13, .05), wn if r.random() < .75 else wc, 0)
    if alive: ball(3.95, gl, (c.x, c.y, 0), None, 5)
def sender_kit():
    """Five colours across (144 px each): gunship, twin, heavy, flagship, missile nose up; then three cities and their ruins."""
    at = sheet(720, 468, 22); world((.08, .16, .11), .9, (.55, .7, .4)); studio(**SUNNY)
    for i, col in enumerate(HUE):
        for k, (y, h) in CELL.items(): ship(k, col, at(i * 144 + 72, y + h / 2 + (-6 if k == "F" else 0)), 1.0)
        missile(at(i * 144 + 72, 370, 1.5), -math.pi / 2 * -1, col, 1.05)
    for k in range(3): city(at, 60 + k * 120, 448, k, True); city(at, 420 + k * 120, 448, k, False)

def sender_box():
    """The performance box: a glass dome over a skyline on a steel base. 400 x 430."""
    sheet(400, 430, 40); world((.09, .17, .12), 1.0); studio(**SUNNY); y0 = -3.4
    st = mat("st", "#cbb27a", 1, .26, wear=.1); dk = mat("dk", "#16271f", .9, .4, wear=.1); em = mat("em", "#000000", 0, .4, "#ffd21f", 9); gl = mat("dome", "#05301f", .1, .05, "#0a6a40", .35, coat=1); bd = mat("bd", "#0e2219", .7, .35); wn = mat("wn", "#000000", 0, .5, "#ffd84a", 5); wc = mat("wc", "#000000", 0, .5, "#b8ffd0", 5); r = random.Random(8)
    n = 60; plate([(math.cos(math.pi * q / n) * 16.6, y0 + math.sin(math.pi * q / n) * 23) for q in range(n + 1)], -3, -2, gl, .3)
    v = [(math.cos(math.pi * q / n), math.sin(math.pi * q / n)) for q in range(n + 1)]
    for q in range(n): a, b = v[q], v[q + 1]; cyl((a[0] * 16.8, y0 + a[1] * 23.2, 0), (b[0] * 16.8, y0 + b[1] * 23.2, 0), .55, st, n=16); cyl((a[0] * 15.9, y0 + a[1] * 22.2, .2), (b[0] * 15.9, y0 + b[1] * 22.2, .2), .16, em, n=8)
    for q in range(17):
        x = -14.4 + q * 1.8; k = abs(x) / 15; h = 2.2 + (3.2 + r.random() * 3.6) * (.35 + k * .75) * math.sqrt(max(0, 1 - k * k * .9)); box((x, y0 + h / 2, -1.4 + r.random() * .4), (1.55, h, .9), bd, .1)
        for j in range(int(h / .62)):
            for i in (-1, 0, 1):
                if r.random() < .5: box((x + i * .42, y0 + .4 + j * .62, -.62), (.22, .28, .1), wn if r.random() < .8 else wc, 0)
    box((0, y0 - 8.2, 0), (37.4, 17.4, 3), dk, 1.4, seg=5); box((0, y0 - .2, 1), (38.4, 1.9, 4), st, .5, seg=4); box((0, y0 - 16.4, 1), (34, 1.4, 3.4), st, .5, seg=4); box((0, y0 - .2, 3.05), (30, .4, .2), em, .05)

def sender_ground():
    """The world's edge, 390 x 780, clear above it: its top is at y 746 in the middle."""
    sheet(390, 780, 24); world((.08, .16, .11), .9, (.55, .7, .4)); studio(**SUNNY); gr = mat("ground", "#1d2f22", .3, .75, bump=.6, scale=1.4)
    lathe([(122.6, -8), (122.6, 8)], gr, 400, None, (0, 39 - 74.6 - 122.6, 0))

if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:]: _m.clear() if "_m" in globals() else None; import lib; lib._m.clear(); globals()[n](); render(os.path.join(out, n + ".png")); print("SHEET", n, flush=True)
