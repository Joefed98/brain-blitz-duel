"""The same model, inked for a flat drawn game. python toon.py <sprites dir> <out dir> [names]: smooth, step the light into bands, lift the darks, then an ink line inside and out. 200 px to a unit, as the drawn games hold their hero."""
import sys, os, json, glob
import numpy as np, cv2
def toon(im, ink=3.6, inner=.75, lift=.06, sat=1.18, bands=(.22, .46, .72, 1.0)):
    a = im[..., 3].astype(np.float32) / 255; c = im[..., :3].copy(); c[a < .5] = 0
    for _ in range(3): c = cv2.bilateralFilter(c, 7, 34, 5)
    h = cv2.cvtColor(c.astype(np.float32) / 255, cv2.COLOR_BGR2HSV); v = h[..., 2]; b = np.array(bands, np.float32); q = np.zeros_like(v); e = np.r_[0, (b[1:] + b[:-1]) / 2, 9]; lo = lift + (1 - lift) * b
    for i in range(len(b)): q += lo[i] * ((v >= e[i]) & (v < e[i + 1]))
    h[..., 2] = np.clip(q * .82 + np.clip(v, 0, 1) * .22, 0, 1); h[..., 1] = np.clip(h[..., 1] * sat, 0, 1); o = cv2.cvtColor(h, cv2.COLOR_HSV2BGR)
    g = cv2.GaussianBlur(c, (0, 0), 1.0); L = cv2.cvtColor(g, cv2.COLOR_BGR2LAB).astype(np.float32); m = sum(np.hypot(cv2.Sobel(L[..., k], cv2.CV_32F, 1, 0), cv2.Sobel(L[..., k], cv2.CV_32F, 0, 1)) for k in range(3)); ln = np.clip((m - 70) / 110, 0, 1); ln = cv2.GaussianBlur(cv2.dilate(ln, np.ones((2, 2))), (0, 0), .6) * inner * (1 - np.clip((cv2.GaussianBlur(c.max(-1).astype(np.float32) * (c.max(-1).astype(np.float32) > 246), (0, 0), 1.2) / 255 - .35) / .3, 0, 1)); INK = np.array([12, 7, 6], np.float32) / 255
    o = o * (1 - ln[..., None]) + INK * ln[..., None]; k = int(ink * 2) | 1; d = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k * 2 + 1, k * 2 + 1))) if False else cv2.GaussianBlur(cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))), (0, 0), .7); out = o * a[..., None] + INK * (1 - a[..., None]); return (np.dstack([out, np.maximum(d, a)]) * 255).clip(0, 255).astype(np.uint8)
if __name__ == "__main__":
    src, dst, *only = sys.argv[1:]; os.makedirs(dst, exist_ok=True); A = {}
    for f in sorted(glob.glob(src + "/*.png")):
        n = os.path.basename(f)[:-4]
        if only and n not in only or not (n.endswith("side") or n.endswith("flat")): continue
        im = cv2.imread(f, -1); M = json.load(open(f[:-4] + ".json")); k = 650 / im.shape[0]; im = cv2.resize(im, (650, 650), interpolation=cv2.INTER_AREA); an = {a: [v[0] / 1300 * 650, v[1] / 1300 * 650] for a, v in M.items()}
        if json.load(open(f[:-4] + ".json")).get("chest") and max(v[0] for v in M.values()) < 650 and k > 1: pass
        if "wall" in n: y = an["bootL"][1]; xs = np.where(im[int(y) - 12:int(y) + 60, :, 3] > 128)[1]; an["bootL"][0] = float(xs.max()) - 2
        cv2.imwrite(f"{dst}/{n}.png", toon(im)); A[n] = an
    p = dst + "/anchors.json"; old = json.load(open(p)) if os.path.exists(p) else {}; json.dump({**old, **A}, open(p, "w"))
