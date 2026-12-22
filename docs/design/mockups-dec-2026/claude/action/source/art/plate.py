"""Iron Wall, look A: turns the render's own light, depth, normals and object passes into an inked, painted plate (assets/bastion/plate.webp, clear sky)."""
import OpenEXR, numpy as np, cv2, sys
from PIL import Image
f = OpenEXR.File(sys.argv[1]); P = {k.replace("ViewLayer.", ""): c.pixels.astype(np.float32) for p in f.parts for k, c in p.channels.items()}
if len(sys.argv) > 2:  # a later re-render of the shell rack only
    R = {k.replace("ViewLayer.", ""): c.pixels.astype(np.float32) for p in OpenEXR.File(sys.argv[2]).parts for k, c in p.channels.items()}; y0, x0 = int(1584 * .64) + 3, int(780 * .58) + 3
    for k in P: P[k][y0:, x0:] = R[k][y0:, x0:]
rgb, a, z, n, ob = P["Combined"][..., :3], np.clip(P["Combined"][..., 3], 0, 1), P["Depth.Z"], np.dstack([P["Normal." + c] for c in "XYZ"]), np.rint(P["Object Index.X"]).astype(int)
alb, ao = P["Diffuse Color"], P["Ambient Occlusion"].mean(2); aa = np.maximum(a, 1e-3)[..., None]; rgb = np.where(a[..., None] > .01, rgb / aa, 0)
x = np.clip(rgb * 1.02, 0, 60); x = x * (2.51 * x * .72 + .03) / (x * .72 * (2.43 * x * .72 + .59) + .14) * .98; x = np.clip(x, 0, 1) ** (1 / 2.2)
# Paint: flatten the grain, keep every edge.
b = (x * 255).astype(np.uint8)[..., ::-1].copy(); solid = (ob > 0) & (ob != 1)
p = cv2.bilateralFilter(b, 7, 26, 4)
for _ in range(2): p = cv2.bilateralFilter(p, 5, 20, 3)
q = cv2.edgePreservingFilter(b, flags=1, sigma_s=14, sigma_r=.24); m = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 1)[..., None]; p = p * m + (q * .6 + p * .4) * (1 - m); p = p.astype(np.float32) / 255
# Light in soft steps, warm on the lit side and blue in the shade.
hsv = cv2.cvtColor(p, cv2.COLOR_BGR2HSV); v = hsv[..., 2]; L = 9.; s = v * L; fr = s - np.floor(s); st = (np.floor(s) + np.clip((fr - .5) * 2.6 + .5, 0, 1)) / L; v2 = v * .5 + st * .5; v2 = np.clip(v2 + (v2 - .42) * .16 + .03, 0, 1); hsv[..., 2] = v2; hsv[..., 1] = np.clip(hsv[..., 1] * 1.20, 0, 1); p = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
sh = np.clip((.45 - v2) / .45, 0, 1)[..., None]; hi = np.clip((v2 - .55) / .45, 0, 1)[..., None]; p = p * (1 - sh * np.array([-.10, .03, .12])) + sh * np.array([.050, .022, .010]); p = p * (1 + hi * np.array([-.07, .015, .06]))
# Open up the deep shade so the pines and the lit armour's far side keep their drawing.
p = p + (np.clip(.34 - p.mean(2, keepdims=True), 0, 1) ** 1.0) * .34 * np.array([1.12, 1.0, .82])
# Ink: outlines where depth or object changes, finer lines on creases; it thins with distance and never touches leaves or grass.
lz = np.log(np.clip(z, .5, 2000)); so = (ob >= 3).astype(np.float32)
def grad(i): return np.maximum(np.abs(cv2.Laplacian(i, cv2.CV_32F, ksize=1)), 0)
dz = grad(lz.astype(np.float32)); dn = sum(np.abs(cv2.Sobel(n[..., c], cv2.CV_32F, 1, 0)) + np.abs(cv2.Sobel(n[..., c], cv2.CV_32F, 0, 1)) for c in range(3)) / 4; ob8 = ob.astype(np.uint8); k3 = np.ones((3, 3), np.uint8); od = (cv2.dilate(ob8, k3) != cv2.erode(ob8, k3)).astype(np.float32)
nz = np.clip((z - 4) / 110, 0, 1); near = 1 - nz; ed = np.clip((dz - .012) / .05, 0, 1) * so; cr = np.clip((dn - .55) / .8, 0, 1) * so * np.clip(1 - z / 46, 0, 1); od = od * cv2.dilate(so, k3)
ink = np.maximum(np.maximum(ed * .85, od), cr * .50); ink = cv2.GaussianBlur(ink, (0, 0), .62) * 1.45; big = cv2.GaussianBlur(np.maximum(ed, od), (0, 0), 1.25) * 1.5 * (z < 30); ink = np.clip(np.maximum(ink, big), 0, 1) * (.38 + .56 * near) * np.isin(ob8, [3, 4, 5, 6, 7, 8, 9, 10, 2]).astype(np.float32).clip(0, 1); ink = ink[..., None]
p = p * (1 - ink) + np.array([.115, .075, .058]) * ink
# Smooth the outlines' stair-steps.
e2 = cv2.GaussianBlur(cv2.dilate(np.maximum(od, ed * .8), k3), (0, 0), .7).clip(0, 1)[..., None]; p = p * (1 - e2) + cv2.GaussianBlur(p, (0, 0), .85) * e2
# A thin lit rim on the sun side of the armour.
rim = np.clip(cv2.GaussianBlur(so, (0, 0), 1) - np.roll(cv2.GaussianBlur((ob8 >= 6).astype(np.float32), (0, 0), 1), -3, 1), 0, 1) * np.isin(ob8, [6, 7, 8, 9]) ; rim = np.clip(rim * 1.6, 0, 1)[..., None] * (1 - ink); p = p + rim * np.array([.16, .27, .36])
# Distance: today's blue haze in the far valley.
hz = np.clip((z - 60) / 520, 0, 1)[..., None] ** .75 * .52; p = p * (1 - hz) + np.array([.74, .66, .58]) * hz
o = np.dstack([np.clip(p[..., ::-1], 0, 1) * 255, cv2.GaussianBlur(a, (0, 0), .5) * 255]).astype(np.uint8); Image.fromarray(o, "RGBA").save("../assets/bastion/plate.webp", quality=93, method=5); print("plate", o.shape)
