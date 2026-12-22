"""Touchdown's lander: modelled, lit, then brought down to clean pixels (40 across) on a fixed palette."""
from lib import *
PAL = ["#1a0f2e", "#3a1d3f", "#6b2f3a", "#a8501f", "#dd7f1c", "#ffb22e", "#ffd95a", "#fff3b8", "#10235c", "#1d57b8", "#2fa4f0", "#8fe6ff", "#ffffff", "#4d4a78", "#8a88b8", "#c9cbe8", "#ff5a8a"]
def lander(parent, legs=1.0, foil=True):
    r = parent; g = Mat("gold", "#ffb52a", 0.35, 0.28, Coat_Weight=0.5); g2 = Mat("gold2", "#e88a18", 0.35, 0.35); dk = Mat("dk", "#33264f", 0.5, 0.45); st = Mat("st", "#c3c6e4", 0.8, 0.3); gl = Mat("gl", "#1f7fe0", 0.0, 0.05, Coat_Weight=1.0).emit("#1f6fd8", 0.35); lamp = Mat("lamp", "#bff6ff").emit("#8ff0ff", 6); red = Mat("red", "#ff4f86").emit("#ff4f86", 1.0)
    lathe([(0, .34), (.46, .34), (.70, .27), (1.02, .10), (1.10, .02), (1.10, -.06), (.98, -.13), (.60, -.30), (.42, -.36), (0, -.36)], 72, (0, 0, 0), (0, 0, 0), g, r, 25); lathe([(1.09, .035), (1.135, .02), (1.135, -.065), (1.09, -.08)], 72, (0, 0, 0), (0, 0, 0), dk, r); lathe([(.50, .345), (.53, .37), (.53, .30), (.50, .30)], 60, (0, 0, 0), (0, 0, 0), st, r)
    for i in range(20): a = math.tau * i / 20; sphere(.036, (math.cos(a) * 1.13, math.sin(a) * 1.13, -.02), lamp if i % 2 == 0 else red, 2, r)
    for i in range(12): a = math.tau * i / 12 + .13; box((.03, .34, .012), (math.cos(a) * .86, math.sin(a) * .86, .195), (0, 0, a - math.pi / 2), g2, .003, parent=r).rotation_euler = (math.radians(28) * 0, 0, a - math.pi / 2)
    sphere(.47, (0, 0, .33), gl, 5, r, scale=(1, 1, .92)); sphere(.15, (0, -.30, .50), Mat("helmet", "#ffffff", 0, .3).emit("#ffffff", .25), 4, r); box((.17, .06, .07), (0, -.425, .51), mat=dk, bev=.02, parent=r)
    lathe([(.26, -.34), (.30, -.42), (.20, -.46), (.24, -.60), (.20, -.60), (.10, -.46)], 40, (0, 0, 0), (0, 0, 0), dk, r); tube([(.0, 0, .75), (0, 0, .95)], .016, st, 6, r); sphere(.045, (0, 0, .98), red, 3, r)
    for a in (-2.45, -.69, .69 + .3, 2.45 - .3):
        c, s = math.cos(a), math.sin(a); k = (1.12, -.66 * legs - .06); tube([(c * .60, s * .60, -.24), (c * 1.12, s * 1.12, k[1] + .02)], .05, st, 8, r); tube([(c * .34, s * .34, -.32), (c * .98, s * .98, k[1] + .16)], .034, st, 8, r); cyl(.17, .06, (c * 1.12, s * 1.12, k[1]), (0, 0, 0), dk, 28, .015, parent=r); cyl(.12, .05, (c * 1.12, s * 1.12, k[1] + .045), (0, 0, 0), g, 28, .01, parent=r)
def pixel(src, dst, n):
    """Area-averaged to n across, snapped to the palette in Lab, with a dark keyline."""
    import numpy as np
    im = Image.open(ASSETS / src).convert("RGBA"); a = np.asarray(im, np.float32) / 255; k = im.width // n; h = im.height // k; a = a[: h * k, : n * k].reshape(h, k, n, k, 4); al = a[..., 3:]; rgb = (a[..., :3] * al).sum((1, 3)) / np.maximum(al.sum((1, 3)), 1e-4); A = al.mean((1, 3))[..., 0] > .42
    def lab(c): c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); m = c @ np.array([[.4122, .2119, .0883], [.5363, .6807, .2817], [.0514, .1074, .6300]]); m = np.cbrt(np.maximum(m, 0)); return m @ np.array([[.2105, 1.978, .0259], [.7936, -2.4286, .7828], [-.0041, .4506, -.8087]])
    P = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for h in PAL]); d = ((lab(np.clip(rgb * 1.24, 0, 1))[:, :, None] - lab(P)[None, None]) ** 2 * [1, 1.6, 1.6]).sum(-1); q = (P[d.argmin(-1)] * 255).astype(np.uint8); o = np.zeros((h + 2, n + 2, 4), np.uint8); o[1:-1, 1:-1, :3] = q; o[1:-1, 1:-1, 3] = A * 255; B = o[..., 3] > 0; e = np.zeros_like(B)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): e |= np.roll(np.roll(B, dx, 1), dy, 0)
    e &= ~B; o[e] = [18, 10, 36, 255]; im = Image.fromarray(o); im = im.crop(im.getbbox()); im.save(ASSETS / dst, "WEBP", lossless=True); os.unlink(ASSETS / src); print("wrote", dst, im.size)
for nm, deg, legs, n in (("lander-fly", 9, 1, 44), ("lander-level", 0, 1, 44), ("lander-down", 0, .78, 44), ("lander-tip", 17, .8, 44), ("lander-fall", -21, 1, 44)):
    if not want(nm): continue
    reset(48, "Standard", "None", 0.1); world_gradient("#6f5bd8", "#b04aa8", "#3a1a5a", 0.75); sun((1.3, -1.2, 1.3), 3.6, "#fff0d8", 4); area((-3, -2, 1), (0, 0, 0), 60, 2, "#5a8cff"); r = empty(rot=(0, -math.radians(deg) * -1, 0)); lander(r, legs); camera((0, -8, 1.5), (0, 0, .08), ortho=2.85, up="Y"); render(f"touchdown/{nm}-big.webp", n * 12, n * 12, crop=False, quality=100); pixel(f"touchdown/{nm}-big.webp", f"touchdown/{nm}.webp", n)
