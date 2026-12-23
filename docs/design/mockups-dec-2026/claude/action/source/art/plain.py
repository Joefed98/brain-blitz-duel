"""Iron Wall seen as today's game sees it: one straight three-lane road over a worn plain, on the game's own projection (src/lib/arcade/bastionView.ts).
   A thing at view scale s stands 45/s - 45 metres out, X * .05 metres across, on ground 20.5 metres under the eye. python3 plain.py writes ../assets/bastion/plain-{c,n}.webp and plain.bin.
   The picture is laid out as the eye sees it: across by the angle, down by the row, so its detail is even on the screen."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from valley import fbm, sm, hexc, OUT
U = .05; NEAR, FAR, HALF = 42.5, 1100.0, .30          # distances from the eye, metres; half the width seen, a little over
N = 2304; mix = lambda a, b, t: a + (b - a) * t[..., None]
def rows(v): return 1 / (1 / NEAR + (1 / FAR - 1 / NEAR) * v)
def grid(nx, ny): u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, ny)); d = rows(v); return u, v, u * HALF * d, d - 45, d
def zof(y): s = 45 / np.maximum(y + 45, 1); w = np.maximum(s, 1e-4) ** (410 / 350); return 320 / w - 320    # the game's own depth there
def road_half(y): return (192 * (.04 + .96 / 1.0)) * U * np.ones_like(y)
def dunes(x, y): return sum(h * np.exp(-(((x - a) / w) ** 2 + ((y - b) / l) ** 2)) for a, b, w, l, h in D)
D = [(-16.5, 9, 4.4, 3.2, 1.0), (-15.5, 33, 5, 5, 1.3), (17.5, 27, 5, 4.5, 1.2), (-25, 52, 8, 8, 1.7), (24, 62, 8, 8, 1.8), (-18, 82, 9, 9, 1.6), (22, 104, 11, 12, 2.0), (-36, 118, 14, 15, 2.6), (17, 4, 3.6, 3, .8), (45, 140, 16, 18, 3), (-50, 180, 20, 24, 3.6), (40, 215, 24, 26, 3.8)]
CR = [(-13.2, 17, 1.25), (12.6, 13, 1.1), (15.5, 41, 1.6), (-14.6, 57, 1.9), (13.2, 78, 1.7), (-21, 24, 1.3), (22, 47, 1.6), (-13.4, 104, 2.2), (-19.5, 3.5, 1.2)]        # shell holes, clear of the road
def height(x, y):
    e = np.abs(x) - 9.6; out = sm(.2, 3.5, e); z = out * (.10 * fbm(x, y, 3.2, 4, 1) + .26 * fbm(x, y, 13, 4, 2) + dunes(x, y) * (1 + .12 * fbm(x, y, 2.2, 3, 3))) - .10 * sm(0, .5, e)
    for a, b, r in CR: q = np.hypot(x - a, (y - b)) / r; q = q + .10 * fbm(x, y, 1.1, 3, 4); z = z - .62 * r * .8 * np.exp(-(q / .62) ** 2) + .24 * r * np.exp(-((q - 1.0) / .22) ** 2)
    z = z + 20.2 * np.clip((y - 155) / 900, 0, 1) ** 1.5      # the far ground lifts to today's horizon line
    return z + sm(150, 420, y) * 1.5 * fbm(x, y, 60, 3, 5) * sm(8, 40, np.abs(x))
def paint():
    u, v, x, y, d = grid(N, N); e = np.abs(x) - 9.6; w = .10 * fbm(x, y, .9, 4, 2); on = 1 - sm(-.05, .10, e + w * .9)
    # The plain: bare brown earth, ochre dust on the rises, dry grass in the lee.
    a = fbm(x, y, 7, 6, 1); b = fbm(x, y, 1.4, 5, 3); f = fbm(x, y * .8, .30, 4, 4)
    c = mix(hexc("#5d4127"), hexc("#8a6439"), sm(-1.0, 1.1, a + .35 * b)); c = mix(c, hexc("#b58a4f"), sm(.2, 1.5, dunes(x, y) * 1.4 + .35 * b) * .85); c = mix(c, hexc("#59692c"), sm(.35, 1.2, fbm(x, y, 9, 5, 5) + .35 * f) * .80 * sm(.4, 2.0, e)); c = c * (1 + .085 * f + .06 * b)[..., None]
    peb = sm(1.55, 2.1, fbm(x, y, .16, 2, 2)); c = mix(c, hexc("#b9a88a"), peb * .5)
    for p, q, r in CR: k = np.hypot(x - p, y - q) / r + .12 * fbm(x, y, 1.1, 3, 4); c = mix(c, hexc("#1f1610"), np.exp(-(k / .74) ** 4) * .82); c = mix(c, hexc("#3a281a"), np.exp(-(k / 1.9) ** 2) * .45)
    h = .030 * f + .05 * b + .05 * peb
    # Old tank tracks that left the road.
    for (x0, y0, x1, y1) in ((-10, 20, -24, 46), (10, 34, 27, 60), (10, 8, 20, 20)):
        t = np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); L = np.hypot(x1 - x0, y1 - y0); off = ((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / L + 1.2 * np.sin(t * 5); g = np.maximum(np.exp(-((off - .95) / .26) ** 4), np.exp(-((off + .95) / .26) ** 4)) * sm(0, .1, t) * (1 - sm(.7, 1, t)) * (e > .1); c = mix(c, c * .62, g * (.65 + .35 * (np.sin(t * L * 13) > 0))); h = h - .05 * g
    # Asphalt: grit, the darker worn wheel lines of each lane, cracks, patches, white paint.
    gr = fbm(x, y, .10, 3, 1); big = fbm(x, y, 5, 4, 4); fine = 1 - sm(60, 150, y)
    R = mix(hexc("#55585f"), hexc("#737780"), sm(-1.2, 1.2, big)); R = R * (1 + (.10 * gr * fine) + .05 * fbm(x, y, .6, 3, 2))[..., None]
    lane = 128 * U; wear = 0
    for i in (-1, 0, 1):
        for s in (-1, 1): wear = np.maximum(wear, np.exp(-((x - i * lane - s * 1.55 + .07 * fbm(x * 0, y, 9, 2, 3)) / .52) ** 4))
    tread = (np.sin(y * 9.0) > -.1) * (1 - sm(28, 70, y)); R = mix(R, hexc("#38383b"), wear * (.50 + .16 * tread)); R = mix(R, hexc("#8d7a5e"), sm(-1.5, -.1, e + .45 * b) * .60 + .12 * sm(.6, 1.6, big))
    for px, py, sx, sy in ((3.4, 12.5, 1.1, 1.6), (-7.6, 30, 1.0, 2.2), (.8, 47, 1.2, 2.6), (6.6, 66, 1.2, 3)): k = (1 - sm(sx - .04, sx + .04, np.abs(x - px + .05 * b))) * (1 - sm(sy - .06, sy + .06, np.abs(y - py + .05 * b))); R = mix(R, hexc("#434448") * 1.0, k * .75)
    ck = np.abs(fbm(x, y * .7, 3.4, 5, 3)); ck2 = np.abs(fbm(x + 40, y * .8, 6.5, 6, 5)); mask = sm(-.1, .9, fbm(x, y, 10, 2, 2)); cr = np.maximum((1 - sm(.012, .045, ck)) * mask, (1 - sm(.006, .020, ck2)) * .9) * (1 - sm(45, 95, y)); R = mix(R, hexc("#1d1c1e"), cr * .82)
    dash = (np.mod(y + 1.2, 9.4) < 4.5); chip = sm(-1.5, -.6, fbm(x, y, .42, 4, 5)); wline = lambda x0, w: 1 - sm(w - .03, w + .03, np.abs(x - x0 + .012 * f))
    pl = np.maximum(np.maximum(wline(-64 * U, .15), wline(64 * U, .15)) * dash, np.maximum(wline(-9.05, .13), wline(9.05, .13))) * (.30 + .70 * chip); R = mix(R, hexc("#ece4d2"), pl * .93)
    c = mix(c, R, on); h = mix(h[..., None], (.010 * gr * fine - .030 * cr + .006 * pl - .010 * wear)[..., None], on)[..., 0]
    # Shade gathered at the road's edge and under the wall.
    c = c * (1 - .30 * np.exp(-((e - .12) / .22) ** 2))[..., None] * (1 - .42 * (1 - sm(-1.5, 1.2, y)))[..., None]
    dx = 2 * HALF * d / N; dv = np.gradient(y, axis=0); nx = -np.gradient(h, axis=1) / dx; ny = -np.gradient(h, axis=0) / dv; nx, ny = [np.clip(q * 1.0, -1.2, 1.2) * (1 - sm(80, 220, y)) for q in (nx, ny)]; n = np.stack([nx, ny, np.ones_like(nx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    im = lambda a, f, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / f, "WEBP", quality=q, method=4); im(c, "plain-c.webp", 92); im(n * .5 + .5, "plain-n.webp", 90)
if __name__ == "__main__":
    u, v, x, y, d = grid(360, 560); np.stack([x, height(x, y), -y, (u + 1) / 2, v], -1).astype(np.float32).tofile(OUT / "plain.bin"); import sys; "ground" in sys.argv or paint(); print("wrote plain", x.min(), x.max(), y.max())
