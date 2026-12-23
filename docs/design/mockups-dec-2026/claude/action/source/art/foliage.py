"""Leaf, needle and grass cards for the valley: drawn blade by blade (PIL), then placed as real cards. Writes ../assets/bastion/{grass,needle,leaf,reed}.webp and foliage.npz."""
import numpy as np, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
OUT = Path(__file__).resolve().parent.parent / "assets" / "bastion"; r = np.random.RandomState(5)
def hx(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def save(im, n, size):
    a = np.asarray(im.resize(size, Image.LANCZOS)).astype(float); al = a[..., 3:] / 255; rgb = a[..., :3] * al; b = np.asarray(Image.fromarray(np.concatenate([rgb, a[..., 3:]], -1).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(float); f = b[..., :3] / np.maximum(b[..., 3:] / 255, .02); mean = (rgb.sum((0, 1)) / al.sum()); f = np.where(b[..., 3:] > 6, f, mean); out = a[..., :3] * al + np.clip(f, 0, 255) * (1 - al); Image.fromarray(np.concatenate([out, a[..., 3:]], -1).clip(0, 255).astype(np.uint8)).save(OUT / n, "WEBP", quality=92, exact=True)
def blade(d, x, y, h, lean, w, c0, c1, n=14):
    P = [(x + lean * h * t ** 1.8, y - h * t * (1 - .12 * abs(lean) * t)) for t in np.linspace(0, 1, n)]
    for i in range(n - 1): t = i / (n - 1); c = tuple((c0 + (c1 - c0) * t).astype(int)); ww = w * (1 - t) ** .7 + .6; (x0, y0), (x1, y1) = P[i], P[i + 1]; d.polygon([(x0 - ww, y0), (x0 + ww, y0), (x1 + ww * .9, y1), (x1 - ww * .9, y1)], fill=c + (255,))
def grass(n="grass.webp", tall=1.0, k=95, cols=(("#2f3a17", "#8d9446"), ("#3a4419", "#b0a65a"), ("#2c3716", "#6f8238"), ("#4a4420", "#cdb873"))):
    im = Image.new("RGBA", (1024, 1024)); d = ImageDraw.Draw(im)
    for i in range(k): c = cols[r.randint(len(cols))]; blade(d, 512 + r.randn() * 150, 1024, (380 + r.rand() * 560) * tall, r.randn() * .38, 5 + r.rand() * 6, hx(c[0]) * (.7 + .4 * r.rand()), hx(c[1]) * (.8 + .3 * r.rand()))
    save(im, n, (256, 256))
def needle():
    im = Image.new("RGBA", (1536, 768)); d = ImageDraw.Draw(im); y = 384
    def twig(x0, y0, L, a, w, dep):
        n = 22
        for i in range(n):
            t = i / n; x, yy = x0 + math.cos(a) * L * t, y0 + math.sin(a) * L * t + (0.06 * L * t * t if dep == 0 else 0)
            for s in (-1, 1):
                for _ in range(4 if dep else 3): na = a + s * (.75 + r.rand() * .5); nl = 58 * (1 - .35 * t) * (.7 + .5 * r.rand()); c = hx("#1f3320") * (1 - .5 * r.rand()) + hx("#5c7a44") * (.5 * r.rand() + .1); d.line([(x, yy), (x + math.cos(na) * nl, yy + math.sin(na) * nl)], fill=tuple(c.clip(0, 255).astype(int)) + (255,), width=7)
            if dep == 0 and i > 0:
                for s in (-1, 1): twig(x, yy, L * .36 * (1 - .75 * t) + 40, a + s * (.8 - .25 * t), w * .5, 1)
        d.line([(x0, y0), (x0 + math.cos(a) * L, y0 + math.sin(a) * L)], fill=(58, 42, 28, 255), width=int(w))
    twig(0, y, 1440, 0, 16, 0); save(im, "needle.webp", (512, 256))
def leaf():
    im = Image.new("RGBA", (1024, 1024)); d = ImageDraw.Draw(im); L = []
    for i in range(330): a = r.rand() * 6.283; q = 420 * r.rand() ** .6; L.append((512 + math.cos(a) * q, 512 + math.sin(a) * q))
    for i in range(12): a = i / 12 * 6.283 + r.rand(); d.line([(512, 512), (512 + math.cos(a) * 380, 512 + math.sin(a) * 380)], fill=(52, 42, 28, 255), width=8)
    for i, (x, y) in enumerate(L):
        a = r.rand() * 6.283; s = 30 + r.rand() * 26; t = i / len(L); c = (hx("#24331a") * (1 - t) + hx("#7c8c3c") * t) * (.8 + .4 * r.rand()); P = [(x + math.cos(a) * s * u - math.sin(a) * s * .42 * math.sin(math.pi * (u + 1) / 2) * v, y + math.sin(a) * s * u + math.cos(a) * s * .42 * math.sin(math.pi * (u + 1) / 2) * v) for v in (1, -1) for u in (np.linspace(-1, 1, 8) if v == 1 else np.linspace(1, -1, 8))]; d.polygon(P, fill=tuple(c.clip(0, 255).astype(int)) + (255,)); d.line([(x - math.cos(a) * s, y - math.sin(a) * s), (x + math.cos(a) * s, y + math.sin(a) * s)], fill=tuple((c * .75).clip(0, 255).astype(int)) + (255,), width=3)
    save(im, "leaf.webp", (256, 256))
def quad(o, a, b, n):  # corners from o with edge vectors a (u) and b (v)
    return np.array([o, o + a, o + a + b, o + b]), np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float), np.array([n] * 4 if np.ndim(n) == 1 else n)
def pine(seed):
    q = np.random.RandomState(seed); P = []; H = 7.6 + q.rand() * 1.8
    for lv in range(17):
        t = lv / 16; z = H * (.10 + .86 * t); R = (2.15 * (1 - t) ** .85 + .22) * (.85 + .3 * q.rand()); k = int(9 - 4 * t)
        for i in range(k):
            a = (i + q.rand() * .7) / k * 6.283 + lv * 1.3; L = R * (.82 + .36 * q.rand()); dr = -.34 + .55 * t + .12 * q.randn(); d = np.array([math.cos(a) * math.cos(dr), math.sin(a) * math.cos(dr), math.sin(dr)]); sd = np.array([-math.sin(a), math.cos(a), 0]); w = L * .56 + .12; ro = (q.rand() - .5) * .8; sd = sd * math.cos(ro) + np.array([0, 0, 1]) * math.sin(ro); n = np.array([math.cos(a) * .62, math.sin(a) * .62, .78]); P.append(quad(np.array([0, 0, z]) - sd * w / 2, d * L, sd * w, n))
    return P
def oak(seed, H=6.0, small=False):
    q = np.random.RandomState(seed); P = []; C = [((q.rand(3) - .5) * [3.0, 3.0, 1.9] + [0, 0, H * .66], 1.05 + q.rand() * .6) for _ in range(8)] if not small else [((q.rand(3) - .5) * [1.1, 1.1, .3] + [0, 0, .45], .55 + .25 * q.rand()) for _ in range(4)]
    for c, R in C:
        for i in range(24 if not small else 12): n = q.randn(3); n /= np.linalg.norm(n); n[2] = abs(n[2]) * .8 + n[2] * .2; o = c + n * R * (.72 + .35 * q.rand()); f = n + .55 * q.randn(3); f /= np.linalg.norm(f); a = np.cross(f, [0, 0, 1.0]) + 1e-3; a /= np.linalg.norm(a); b = np.cross(f, a); s = (1.15 if not small else .62) * (.75 + .5 * q.rand()); m = o - np.array([0, 0, H * .5 if not small else .1]); m /= np.linalg.norm(m); P.append(quad(o - a * s / 2 - b * s / 2, a * s, b * s, m * .85 + [0, 0, .35]))
    return P
def merge(T, pts, s0, s1, low=0.0):
    V, U, N, C = [], [], [], []
    for i, (x, y, z, a, k) in enumerate(pts):
        v, u, n = T[i % len(T)]; c, s = math.cos(a), math.sin(a); M = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); sc = s0 + (s1 - s0) * k; V.append(v @ M.T * sc + [x, y, z - low]); U.append(u); N.append(n @ M.T); C.append(np.full(len(v), k))
    return [np.concatenate(q).astype(np.float32) for q in (V, U, N, C)]
if __name__ == "__main__":
    grass(); grass("reed.webp", 1.05, 60, (("#4a3f22", "#c3a866"), ("#3b3a1c", "#9b8d4c"))); needle(); leaf(); Z = np.load(OUT / "valley.npz"); o = {}
    J = lambda P: tuple(np.concatenate([p[i] for p in P]) for i in range(3)); tuft = lambda h, w: J([quad(np.array([-math.cos(a) * w / 2, -math.sin(a) * w / 2, 0]), np.array([math.cos(a) * w, math.sin(a) * w, 0]), np.array([0, 0, h]), np.array([0, 0, 1.0])) for a in (0, 2.1)])
    for n, T, s0, s1, low in (("grass", [tuft(.80, .85)], .45, 1.25, .04), ("reed", [tuft(1.5, .9)], .7, 1.3, .1), ("bush", [J(oak(s, small=True)) for s in range(3)], .7, 1.5, .1), ("pine", [J(pine(s)) for s in range(6)], .62, 1.15, .1), ("oak", [J(oak(20 + s)) for s in range(4)], .7, 1.1, .1)):
        for k, a in zip("vunk", merge(T, Z[n], s0, s1, low)): o[f"{n}_{k}"] = a
    np.savez_compressed(OUT / "foliage.npz", **o); print({k: v.shape for k, v in o.items() if k.endswith("_v")})
