"""Roofbound and Spacewalk. python others.py <signed looks> <sprites dir> <toon dir> <out dir>
Roofbound: the signed frame with its hero painted out of the floor, and one of ours running in his place. Spacewalk: the signed frame, the astronaut painted out, and ours set down as pixels of the game's own size, with its own two outlines."""
import sys, os, json
import numpy as np, cv2
sg, spr, toon_, out, *only = sys.argv[1:]; os.makedirs(out, exist_ok=True); WHO = ["volta", "amp", "ohm", "farad", "gauss"]
def lay(bg, im, x, y): # im: BGRA uint8, its corner at x, y
    h, w = im.shape[:2]; x, y = int(x), int(y); r = bg[y:y + h, x:x + w].astype(np.float32); a = im[..., 3:].astype(np.float32) / 255; bg[y:y + h, x:x + w] = (r * (1 - a) + im[..., :3] * a).clip(0, 255).astype(np.uint8)
def crop(im): ys, xs = np.where(im[..., 3] > 40); return im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def roof():
    im = cv2.imread(f"{sg}/flip/mid-390x844.jpg"); k = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(k, [np.array([[262, 1286], [330, 1220], [345, 1172], [385, 1158], [425, 1172], [440, 1195], [478, 1190], [486, 1262], [452, 1290], [440, 1390], [452, 1470], [400, 1520], [360, 1520], [345, 1420], [310, 1395]])], 255); k = cv2.dilate(k, np.ones((9, 9))); a = im.copy()
    # floor from beside him, over the part that shows; the lava's edge is filled in
    src = np.roll(im, -175, 1); m = cv2.GaussianBlur(k, (0, 0), 5).astype(np.float32)[..., None] / 255; a = (im * (1 - m) + src * m).astype(np.uint8); top = k.copy(); top[1212:] = 0; a2 = np.roll(im, 120, 1); m = cv2.GaussianBlur(top, (0, 0), 3).astype(np.float32)[..., None] / 255; return (a * (1 - m) + a2 * m).astype(np.uint8)
def runner(bg, w):
    s = cv2.imread(f"{spr}/{w}-run-back.png", -1); s = crop(s); H = 400; s = cv2.resize(s, (round(s.shape[1] * H / s.shape[0]), H), interpolation=cv2.INTER_AREA); o = bg.copy(); cx, y = 392, 1545; ys, xs = np.where(s[-14:, :, 3] > 90); fx = cx - s.shape[1] // 2 + int(xs.mean())
    sh = np.zeros(o.shape[:2], np.float32); cv2.ellipse(sh, (fx + 4, y - 8), (62, 15), 0, 0, 360, .72, -1); sh = cv2.GaussianBlur(sh, (0, 0), 11)[..., None]; o = (o * (1 - sh)).astype(np.uint8); c = s[..., :3].astype(np.float32); t = np.linspace(1.08, .90, H)[:, None, None]; s[..., :3] = np.clip(c * t * np.array([.96, 1.0, 1.10]), 0, 255); lay(o, s, cx - s.shape[1] // 2, y - H); return o
def space():
    im = cv2.imread(f"{sg}/cross/390x844-mid.webp"); a = im.copy(); y0, y1, x0, x1 = 864, 1016, 384, 510
    for y in range(y0, y1): a[y, x0:x1] = im[y, 512:512 + x1 - x0] if y < 916 else a[y, x0:x1]
    a[y0:904, x0:x1] = im[y0:904, 528:528 + x1 - x0]; a[904:916, x0:x1] = im[892:904, 528:528 + x1 - x0]
    p, q = 916, 1016; src = im[p + 136:q + 136, 340:340 + x1 - x0]; h = cv2.cvtColor(src, cv2.COLOR_BGR2HSV); m = h[..., 1] > 60; h[..., 0] = np.where(m, 163, h[..., 0]); a[p:q, x0:x1] = cv2.cvtColor(h, cv2.COLOR_HSV2BGR)
    t = np.linspace(0, 1, x1 - x0)[:, None]
    for y in [*range(900, 928), *range(1002, q)]: a[y, x0:x1] = im[y, x0 - 8:x0].mean(0) * (1 - t) + im[y, x1 + 2:x1 + 10].mean(0) * t  # the dark above and below the deck
    return a
# the visors, placed by hand: at this size each is five or six pixels of its unit's own sign (o light, k its guard)
VISOR = dict(volta=((255, 248, 240), "o.....o oo...oo .oo.oo. ..ooo.. ...o..."), amp=((60, 214, 255), "..ooo.. .ookoo. oo.k.oo"), ohm=((214, 255, 176), "..ooo.. .oo.oo. .o...o. .oo.oo. oo...oo"), farad=((160, 150, 255), "ooooooo ....... ooooooo"), gauss=((255, 120, 180), ".ooooooo. oohhooooo ohhoooooo .ooooooo."))
HELM = dict(volta=(255, 100, 30), amp=(20, 100, 235), ohm=(120, 190, 10), farad=(40, 20, 215), gauss=(250, 246, 240))
def visor(C, on, w):
    col, m = VISOR[w]; m = m.split(); xs = np.where(on[4])[0]; cx = int(round((xs.min() + xs.max()) / 2)); y0 = 4 if w != "volta" else 3; h = np.array(HELM[w], float); x0 = cx - len(m[0]) // 2
    for y in range(y0 - 1, y0 + len(m) + 1):
        for x in range(x0 - 1, x0 + len(m[0]) + 1):
            if on[y, x]: C[y, x] = h * (.72 if y > y0 + 1 else .95)
    for j, r in enumerate(m):
        for i, k in enumerate(r):
            if k != "." and on[y0 + j, x0 + i]: C[y0 + j, x0 + i] = col if k == "o" else (255, 235, 245) if k == "h" else (40, 26, 22)
def pixels(bg, w, P=4, tall=46):
    s = cv2.imread(f"{spr}/{w}-guard-front.png", -1); M = json.load(open(f"{spr}/{w}-guard-front.json")); q = s.shape[0] / 1300; hx, hy = M["head"][0] * q, M["head"][1] * q; r = int(56 * s.shape[0] / 650); x0, y0 = int(hx) - r, int(hy) - r; hd = s[y0:y0 + int(1.62 * r), x0:x0 + 2 * r].copy(); z = 1.42; hd = cv2.resize(hd, None, fx=z, fy=z, interpolation=cv2.INTER_AREA); yy = int(y0 + 1.62 * r - hd.shape[0] + 3); xx = int(hx - hd.shape[1] / 2); t = s[yy:yy + hd.shape[0], xx:xx + hd.shape[1]]; m_ = hd[..., 3:] / 255.; cut = int(hd.shape[0] * .97); t[:cut] = (t * (1 - m_) + hd * m_)[:cut]; s = crop(s); H = tall; W = max(8, round(s.shape[1] * H / s.shape[0])); a = s[..., 3].astype(np.float32) / 255; c = s[..., :3].astype(np.float32) * a[..., None]; A = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA); C = cv2.resize(c, (W, H), interpolation=cv2.INTER_AREA) / np.maximum(A, .01)[..., None]; C = np.clip(C, 0, 255).astype(np.uint8)
    n = int(H * .24); u = s.shape[0] / H; mx = c.max(-1) * (c.max(-1) - c.min(-1) + 40)  # the visor must survive: a square of the head takes the brightest thing in it
    for y in range(n):
        for x in range(W):
            t = c[int(y * u):int((y + 1) * u), int(x * u):int((x + 1) * u)].reshape(-1, 3); w_ = t.max(-1)
            if len(t) and A[y, x] > .5 and (w_ > 225).mean() > .30: C[y, x] = t[w_ > 225].mean(0)
    h = cv2.cvtColor(C, cv2.COLOR_BGR2HSV).astype(np.float32); h[..., 1] = np.clip(h[..., 1] * 1.25, 0, 255); h[..., 2] = np.clip(h[..., 2] * 1.18 + 14, 0, 255); C = cv2.cvtColor(h.astype(np.uint8), cv2.COLOR_HSV2BGR); on = A > .5; px = C[on].astype(np.float32); cv2.setRNGSeed(4); _, lab, cen = cv2.kmeans(px, 11, None, (3, 60, .2), 6, cv2.KMEANS_PP_CENTERS); C[on] = cen[lab[:, 0]].astype(np.uint8); visor(C, on, w)
    G = np.zeros((H + 4, W + 4, 4), np.uint8); I = np.zeros((H + 4, W + 4), np.uint8); I[2:-2, 2:-2] = on; d1 = cv2.dilate(I, np.ones((3, 3))); d2 = cv2.dilate(d1, cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3))); G[d2 > 0] = (255, 250, 236, 255); G[d1 > 0] = (44, 24, 18, 255); G[2:-2, 2:-2][on] = np.dstack([C, np.full(C.shape[:2], 255, np.uint8)])[on]; G = np.kron(G, np.ones((P, P, 1), np.uint8)); o = bg.copy(); lay(o, G, 448 - G.shape[1] // 2, 1012 - G.shape[0]); return o
if __name__ == "__main__":
    R, X = roof(), space(); cv2.imwrite(f"{out}/plate-roof.png", R); cv2.imwrite(f"{out}/plate-space.png", X)
    for w in only or WHO:
        if os.path.exists(f"{spr}/{w}-run-back.png"): cv2.imwrite(f"{out}/roofbound-{w}.png", runner(R, w))
        if os.path.exists(f"{spr}/{w}-guard-front.png"): cv2.imwrite(f"{out}/spacewalk-{w}.png", pixels(X, w))
