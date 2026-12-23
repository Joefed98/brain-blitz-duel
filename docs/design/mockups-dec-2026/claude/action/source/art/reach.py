"""Iron Wall's valley opened up, so a tank is read from the moment it enters: three wide roads that fan apart as they go back, ground between them all the way, the far entries laid open below the horizon.
   Same method as lanes.py. python3 reach.py writes ../assets/bastion/reach-c.webp, reach.bin and reach.json; python3 reach.py war paints the same ground in campaign colours, reach-war-c.webp."""
import json, sys
import numpy as np
from PIL import Image
from scipy.interpolate import splprep, splev
from scipy.spatial import cKDTree
from valley import fbm, sm, hexc, OUT
NEAR, FAR, HALF = 46.0, 620.0, .30; mix = lambda a, b, t: a + (b - a) * t[..., None]
FARR = 1.7                                                # more rows for the far ground, whose hills stand up to the eye
def rows(v): return 1 / (1 / NEAR + (1 / FAR - 1 / NEAR) * (1 - (1 - v) ** FARR))
def grid(nx, ny): u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, ny)); d = rows(v); return u, v, u * HALF * d, d - 45, d
def line(P, n=1400):
    P = np.array(P, float); t, _ = splprep(P.T, s=0, k=3); q = np.array(splev(np.linspace(0, 1, n), t)).T; return q
D0, D1 = 53.0, 178.0                                      # distances from the eye: the foot of the wall, and where the game's tanks first appear
def across(d): return 7.89 + (d - D0) * (21.0 - 7.89) / (D1 - D0) + 1.0 * np.sin(np.pi * np.clip((d - D0) / (D1 - D0), 0, 1))   # a side road's middle, metres: 134 px out at the wall, still 106 px out at the far end
def half(d): return .5 * (6.5 + (np.minimum(d, D1) - D0) * (14.4 - 6.5) / (D1 - D0)) * (1 - .55 * sm(D1 + 8, 245, d))           # half its width: 110 px, then 73 px
RIVER = line([(-110, 118), (-70, 108), (-44, 92), (-30, 70), (-24, 54), (-12, 47), (0, 47), (12, 46), (24, 42), (38, 34), (60, 28), (90, 26)])
dd = np.linspace(47, D1, 500); up = lambda P: line(P, 500)
ROADS = [np.concatenate([np.stack([sg * across(dd) if sg else dd * 0, dd - 45], -1), up(P)[1:]]) for sg, P in ((-1, [(-21, 133), (-23.5, 150), (-29, 168), (-29, 186), (-34, 202)]), (0, [(0, 133), (0.6, 150), (4, 172), (-2.5, 192), (0, 214)]), (1, [(21, 133), (23.5, 150), (30, 166), (29.5, 185), (36, 202)]))]
KR = cKDTree(RIVER); KT = [cKDTree(r) for r in ROADS]
RW = 6.6                                                  # half the river
def dist(k, x, y): return k.query(np.stack([x, y], -1), workers=-1)[0]
def bump(x, y, a, b, w, l, h): return h * np.exp(-(((x - a) / w) ** 2 + ((y - b) / l) ** 2))
def height(x, y):
    d = y + 45; near = np.minimum.reduce([dist(k, x, y) for k in KT]); out = sm(0, 7, near - half(d) - .6)
    z = out * (.5 * fbm(x, y, 30, 3, 2) + .2 * fbm(x, y, 9, 2, 4)) * (1 - .5 * sm(60, 140, y))          # low, so nothing hides a road
    z = z + 13.5 * sm(140, 222, y) + 26 * sm(215, 420, y)                                                 # past the entries the valley's head climbs away
    z = z + bump(x, y, -37, 214, 16, 24, 9) + bump(x, y, 39, 214, 16, 24, 11) + bump(x, y, 0, 242, 17, 22, 7)
    z = z + bump(x, y, -105, 230, 34, 60, 18) + bump(x, y, 108, 230, 34, 60, 20)
    r = dist(KR, x, y); bank = np.minimum(z, .15 + (r - RW) * .30); z = np.where((r < RW + 16) & (y < 130), np.minimum(z, np.maximum(bank, .15)), z)
    z = np.where(r < RW + 1.6, -2.3 * (1 - sm(RW - 2.2, RW + 1.2, r)) + z * sm(RW - .5, RW + 1.6, r), z)
    for a, b, q in CR: k = np.hypot(x - a, y - b) / q; z = z - .55 * q * np.exp(-(k / .62) ** 2) + .24 * q * np.exp(-((k - 1.02) / .24) ** 2)
    return z
CR = []
C = {k: hexc(v) for k, v in dict(earth="#b98a55", earth2="#a87848", grass="#8f9a45", grass2="#7c8a3c", wheat="#dcb050", wheat2="#c9993f", plough="#a06a42", hill="#7f8c44", hill2="#6d7d42", sand="#d8bd85", left="#bd7a45", leftd="#a96a39", mid="#7a7484", midd="#6c6677", right="#8d9a86", rightd="#7f8c78", cl="#ff9a2e", cm="#a585ea", cr="#36dccb", line="#f4ead2", edge="#ecdcb4").items()}
WAR = "war" in sys.argv                                    # olive and moss, khaki and mud: the roads are the lightest ground there is, so a dark tank stands out
if WAR: C.update({k: hexc(v) for k, v in dict(earth="#8a6e4a", earth2="#7a5f3f", grass="#6f7d3f", grass2="#606f38", wheat="#8f8550", wheat2="#7f7746", plough="#6e553a", hill="#6a7743", hill2="#5b683b", sand="#a39468", left="#ab8459", leftd="#98734b", mid="#c4b388", midd="#b1a077", right="#aaa384", rightd="#989172", cl="#e08a2c", cm="#8f76cf", cr="#3fae9e", edge="#d8c89c").items()})
def paint(N=2816):
    u, v, x, y, d = grid(N, N); ax = np.abs(x); px = d / 900                               # one picture px, in metres
    e = lambda a, b=0.0, w=1.2: sm(-w, w, (a - b) / np.maximum(px, .012))                     # an edge about a pixel soft, wherever it lies
    big = fbm(x, y, 26, 3, 3); mid_ = fbm(x, y, 7, 3, 5)
    c = np.broadcast_to(C["earth"], x.shape + (3,)).copy(); c = mix(c, C["earth2"], e(mid_, .55) * .8)
    edge1 = 20 + 3.0 * mid_ * .5; g = mix(np.broadcast_to(C["grass"], c.shape), C["grass2"], e(fbm(x, y, 9, 2, 8), .5)); c = mix(c, g, np.maximum(e(y, edge1), 1 - e(ax, 13.2 + .5 * mid_)))
    # Fields: long plots that run up the valley, each one plain colour, with a hedge line between them.
    fz = e(y, 74 + 2 * mid_) * (1 - e(y, 143 + 4 * big)); tilt = x + .22 * (y - 74); col = np.floor(tilt / 11.5); row = np.floor((y - 74 + .35 * x) / 27); pick = ((col * 5 + row * 3) % 4).astype(int); F = np.stack([C["wheat"], C["grass2"], C["wheat2"], C["plough"]])[pick]
    fur = np.sin((tilt - col * 11.5) * 2 * np.pi / 1.9); F = F * (1 - .10 * (fur > .1) * (1 - sm(110, 150, y)) * np.isin(pick, (0, 2, 3)))[..., None]; c = mix(c, F, fz)
    gx = np.abs((tilt / 11.5 + .5) % 1 - .5) * 11.5; gy = np.abs(((y - 74 + .35 * x) / 27 + .5) % 1 - .5) * 27; c = mix(c, C["hill2"] * .82, np.maximum(1 - e(gx, .42), 1 - e(gy, .55)) * fz)
    h = mix(np.broadcast_to(C["hill"], c.shape), C["hill2"], e(big + .3 * mid_, .25, 3)); c = mix(c, h, e(y, 143 + 4 * big))
    for a, b, w, l, q in ((-13, 196, 7, 16, "wheat"), (17, 204, 8, 18, "wheat2"), (-58, 190, 11, 24, "wheat2"), (60, 196, 12, 26, "wheat"), (24, 262, 12, 24, "wheat"), (-26, 270, 13, 26, "wheat2")): c = mix(c, C[q], e(1 - ((x - a) / w) ** 2 - ((y - b) / l) ** 2 - .12 * mid_, 0, .06 / 1))
    # The roads: terracotta, slate, sea-green stone, each with a verge, a pale kerb and a thin line in its own colour.
    DD = np.stack([dist(k, x, y) for k in KT]); k = DD.argmin(0); near = DD.min(0); wide = half(d); on = 1 - e(y, 222)
    c = mix(c, C["grass"], (1 - e(near, wide + 1.0 + .3 * fbm(x, y, 3, 2, 6))) * on)
    Q = lambda *n: np.stack([C[m] for m in n])[k]; ln = np.maximum(.12, 1.1 * px); c = mix(c, C["edge"], (1 - e(near, wide)) * on); c = mix(c, Q("cl", "cm", "cr"), (1 - e(near, wide - ln)) * on); wear = np.abs(near - wide * .50) < wide * .15; c = mix(c, np.where((wear & (y < 150))[..., None], Q("leftd", "midd", "rightd"), Q("left", "mid", "right")), (1 - e(near, wide - 2.2 * ln)) * on)
    # The river's banks: a pale strand, then the wet bed under the water.
    r = np.where(y < 135, dist(KR, x, y), 99.); c = mix(c, C["sand"], 1 - e(r, RW + 1.5 + .4 * fbm(x, y, 4, 2, 9))); c = mix(c, hexc("#47564c" if WAR else "#3b6a74"), 1 - e(r, RW - .6))
    for a, b, q_ in CR: k_ = np.hypot(x - a, y - b) / q_; c = mix(c, C["earth2"] * .72, 1 - e(k_ - .70, 0, .5)); 
    c = c * (1 - .20 * np.exp(-((near - wide - .15) / .30) ** 2) * (near > wide) * (r > RW + 1))[..., None] * (1 - .35 * (1 - sm(-1.5, 1.4, y)))[..., None]
    Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / ("reach-war-c.webp" if WAR else "reach-c.webp"), "WEBP", quality=94, method=4)
if __name__ == "__main__" and WAR: paint(); sys.exit()
if __name__ == "__main__":
    u, v, x, y, d = grid(420, 640); z = height(x, y); np.stack([x, z, -y, (u + 1) / 2, v], -1).astype(np.float32).tofile(OUT / "reach.bin")
    json.dump(dict(river=RIVER[::10].round(2).tolist(), roads=[r[::10].round(2).tolist() for r in ROADS], rw=RW), open(OUT / "reach.json", "w"))
    "ground" in sys.argv or paint(); print("wrote reach", z.min(), z.max())
