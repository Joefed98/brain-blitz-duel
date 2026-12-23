"""Iron Wall's valley on today's own view: three roads side by side where the game has its three lanes, a river that winds across them, and ground that changes from front to back. Flat colours; the shape is in the ground itself.
   Laid out as the eye sees it, like plain.py. python3 lanes.py writes ../assets/bastion/lanes-c.webp, lanes.bin and lanes.json (the roads, the river and where things stand)."""
import json, sys
import numpy as np
from PIL import Image
from scipy.interpolate import splprep, splev
from scipy.spatial import cKDTree
from valley import fbm, sm, hexc, OUT
NEAR, FAR, HALF = 42.5, 620.0, .30; mix = lambda a, b, t: a + (b - a) * t[..., None]
FARR = 1.7                                                # more rows for the far ground, whose hills stand up to the eye
def rows(v): return 1 / (1 / NEAR + (1 / FAR - 1 / NEAR) * (1 - (1 - v) ** FARR))
def grid(nx, ny): u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, ny)); d = rows(v); return u, v, u * HALF * d, d - 45, d
def line(P, n=1400):
    P = np.array(P, float); t, _ = splprep(P.T, s=0, k=3); q = np.array(splev(np.linspace(0, 1, n), t)).T; return q
LANE = 6.4; W2 = 2.72                                    # the game's lane centres, metres; half a road
RIVER = line([(-96, 140), (-66, 127), (-40, 114), (-24, 98), (-29, 78), (-25, 56), (-12, 44), (0, 43), (12, 44), (19, 58), (21, 80), (36, 98), (62, 106), (95, 124)])
ROADS = [line([(-6.4, 138), (-7.5, 150), (-15, 158), (-30, 156), (-46, 163), (-47, 172), (-33, 173), (-21, 178), (-23, 188), (-32, 190)]),
         line([(0, 138), (1, 160), (9, 188), (-2, 220), (-13, 255), (2, 292), (15, 330), (4, 372), (5, 420)]),
         line([(6.4, 138), (9, 156), (20, 172), (38, 182), (58, 196), (58, 208), (42, 212), (30, 222), (34, 233), (45, 238)])]
KR = cKDTree(RIVER); KT = [cKDTree(r) for r in ROADS]
RW = 6.6                                                  # half the river
def dist(k, x, y): return k.query(np.stack([x, y], -1), workers=-1)[0]
def lanes(x): return np.minimum(np.minimum(np.abs(x + LANE), np.abs(x)), np.abs(x - LANE))
def bump(x, y, a, b, w, l, h): return h * np.exp(-(((x - a) / w) ** 2 + ((y - b) / l) ** 2))
def height(x, y):
    ax = np.abs(x); out = sm(10.2, 17, ax) * sm(-2, 6, y) + sm(150, 200, y) * (1 - sm(10.2, 17, ax))
    z = out * (1.1 * fbm(x, y, 34, 3, 2) + .35 * fbm(x, y, 11, 2, 4)) * (1 + sm(100, 300, y) * 1.4)
    z = z + 30 * sm(150, 440, y) ** 1.15                   # the valley floor climbs away
    z = z + bump(x, y, -34, 188, 21, 24, 21) + bump(x, y, 46, 240, 22, 28, 24) + bump(x, y, 6, 436, 46, 52, 22)   # the three hills the roads lead to
    z = z + bump(x, y, -74, 250, 34, 60, 22) + bump(x, y, 98, 170, 34, 50, 16) + bump(x, y, -20, 14, 5.5, 7, 1.5) + bump(x, y, 21, 26, 6, 7, 1.7) + bump(x, y, 30, 62, 8, 14, 3.0) + bump(x, y, -40, 92, 9, 18, 3.6)
    r = dist(KR, x, y); bank = np.minimum(z, .15 + (r - RW) * .30); z = np.where(r < RW + 16, np.minimum(z, np.maximum(bank, .15)), z)
    z = np.where(r < RW + 1.6, -2.3 * (1 - sm(RW - 2.2, RW + 1.2, r)) + z * sm(RW - .5, RW + 1.6, r), z)
    for a, b, q in CR: k = np.hypot(x - a, y - b) / q; z = z - .55 * q * np.exp(-(k / .62) ** 2) + .24 * q * np.exp(-((k - 1.02) / .24) ** 2)
    return z
CR = [(-13.4, 15, 1.5), (13.2, 6, 1.3), (14.4, 19, 1.7), (-13.0, 3.0, 1.2), (-17.5, 26, 1.7)]
C = {k: hexc(v) for k, v in dict(earth="#b98a55", earth2="#a87848", grass="#8f9a45", grass2="#7c8a3c", wheat="#dcb050", wheat2="#c9993f", plough="#a06a42", hill="#7f8c44", hill2="#6d7d42", sand="#d8bd85", left="#a9713f", leftd="#94602f", mid="#85807c", midd="#75706d", right="#d2bd97", rightd="#c0a981", line="#f4ead2", edge="#ecdcb4").items()}
def paint(N=2816):
    u, v, x, y, d = grid(N, N); ax = np.abs(x); px = d / 900                               # one picture px, in metres
    e = lambda a, b=0.0, w=1.2: sm(-w, w, (a - b) / np.maximum(px, .012))                     # an edge about a pixel soft, wherever it lies
    big = fbm(x, y, 26, 3, 3); mid_ = fbm(x, y, 7, 3, 5)
    c = np.broadcast_to(C["earth"], x.shape + (3,)).copy(); c = mix(c, C["earth2"], e(mid_, .55) * .8)
    edge1 = 29 + 3.0 * mid_ * .5; g = mix(np.broadcast_to(C["grass"], c.shape), C["grass2"], e(fbm(x, y, 9, 2, 8), .5)); c = mix(c, g, e(y, edge1))
    for a, b, q, s in ((-14.5, 9, 3.0, 1), (15.5, 13, 3.4, 2), (-19, 21, 3.2, 3), (13.6, 1, 2.2, 4)): c = mix(c, C["grass"], e(1 - np.hypot(x - a, (y - b)) / q - .22 * fbm(x, y, 2.4, 2, s), 0, .2 / 1) )
    # Fields: long plots that run up the valley, each one plain colour, with a hedge line between them.
    fz = e(y, 74 + 2 * mid_) * (1 - e(y, 150 + 5 * big)) * (1 - e(bump(x, y, -34, 188, 21, 24, 21) + bump(x, y, 46, 240, 22, 28, 24), 1.2, .3)); tilt = x + .22 * (y - 74); col = np.floor(tilt / 11.5); row = np.floor((y - 74 + .35 * x) / 27); pick = ((col * 5 + row * 3) % 4).astype(int); F = np.stack([C["wheat"], C["grass2"], C["wheat2"], C["plough"]])[pick]
    fur = np.sin((tilt - col * 11.5) * 2 * np.pi / 1.9); F = F * (1 - .10 * (fur > .1) * (1 - sm(110, 150, y)) * np.isin(pick, (0, 2, 3)))[..., None]; c = mix(c, F, fz)
    gx = np.abs((tilt / 11.5 + .5) % 1 - .5) * 11.5; gy = np.abs(((y - 74 + .35 * x) / 27 + .5) % 1 - .5) * 27; c = mix(c, C["hill2"] * .82, np.maximum(1 - e(gx, .42), 1 - e(gy, .55)) * fz)
    h = mix(np.broadcast_to(C["hill"], c.shape), C["hill2"], e(big + .3 * mid_, .25, 3)); c = mix(c, h, e(y, 150 + 5 * big))
    c = mix(c, C["wheat"] * .96, e(1 - ((x - 20) / 13) ** 2 - ((y - 262) / 20) ** 2) + e(1 - ((x + 32) / 11) ** 2 - ((y - 285) / 26) ** 2)); 
    # Verges by the roads, then the roads: brown earth, grey stone, pale sand. Beyond the fields each winds off on its own.
    on = 1 - e(y, 140); q = lanes(x); c = mix(c, mix(np.broadcast_to(C["grass"], c.shape), C["grass2"], (x * 0 + 1) * .15), on * (1 - e(ax, LANE + W2 + 1.1 + .25 * fbm(x, y, 3, 2, 6))))
    k = np.clip(np.round(x / LANE), -1, 1).astype(int) + 1; near = q
    DD = np.stack([dist(KT[i], x, y) for i in range(3)]); fan = y > 141; k = np.where(fan, DD.argmin(0), k); near = np.where(fan, DD.min(0), near); wide = W2 * (1 + .25 * sm(150, 330, y)); R = np.stack([C["left"], C["mid"], C["right"]])[k]; D = np.stack([C["leftd"], C["midd"], C["rightd"]])[k]
    c = mix(c, C["edge"], (1 - e(near, wide + .10)) * 1.0); wear = np.abs(near - 1.45) < .42; R = np.where((wear & (y < 140))[..., None], D, R); c = mix(c, R, 1 - e(near, wide - .16))
    dash = (np.mod(y + 1.2, 8.4) < 3.6) & (y < 140) & (np.abs(x) < .13); c = mix(c, C["line"], dash * 1.0)
    # The river's banks: a pale strand, then the wet bed under the water.
    r = dist(KR, x, y); c = mix(c, C["sand"], 1 - e(r, RW + 1.5 + .4 * fbm(x, y, 4, 2, 9))); c = mix(c, hexc("#3b6a74"), 1 - e(r, RW - .6))
    for a, b, q_ in CR: k_ = np.hypot(x - a, y - b) / q_; c = mix(c, C["earth2"] * .72, 1 - e(k_ - .70, 0, .5)); 
    c = c * (1 - .20 * np.exp(-((near - wide - .15) / .30) ** 2) * (near > wide) * (r > RW + 1))[..., None] * (1 - .35 * (1 - sm(-1.5, 1.4, y)))[..., None]
    Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / "lanes-c.webp", "WEBP", quality=94, method=4)
if __name__ == "__main__":
    u, v, x, y, d = grid(420, 640); z = height(x, y); np.stack([x, z, -y, (u + 1) / 2, v], -1).astype(np.float32).tofile(OUT / "lanes.bin")
    json.dump(dict(river=RIVER[::10].round(2).tolist(), roads=[r[::10].round(2).tolist() for r in ROADS], rw=RW), open(OUT / "lanes.json", "w"))
    "ground" in sys.argv or paint(); print("wrote lanes", z.min(), z.max())
