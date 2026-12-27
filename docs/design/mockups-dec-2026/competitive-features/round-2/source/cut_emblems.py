"""Cuts the Flight emblems out of Codex's full-size review sheets (PR 1009, docs/art/rank-prize-dec27/round-two), on the app's 503 x 578 frame.
python3 cut_emblems.py <folder with native-ranks-1.png, native-ranks-2.png, v-divisions.png> <out dir>
The sheets sit on a flat #080B14, so the glow comes back as light with its own alpha and the shield itself stays solid."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1:3]
BG = np.array([8, 11, 20], float)
a, b = Image.open(src + "/native-ranks-1.png").convert("RGB"), Image.open(src + "/native-ranks-2.png").convert("RGB")
K1, K2 = 2761 / 1218, 2761 / 1400
AT = {"spark": (a, 250 * K1), "charge": (a, 572 * K1), "volt": (a, 894 * K1), "surge": (a, 1216 * K1), "storm": (b, 290 * K2), "lightning": (b, 660 * K2), "top500": (b, 1030 * K2)}
def glow(px):
    d = np.clip(px - BG, 0, None); al = np.clip((d / (255 - BG)).max(2) * 1.25, 0, 1); al[al < 0.02] = 0
    rgb = np.where(al[..., None] > 0, BG + (px - BG) / np.maximum(al, 1e-3)[..., None], 0)
    return np.clip(rgb, 0, 255), al
def im8(m): return Image.fromarray((np.asarray(m) * 255).astype("uint8"))
def shield(px):  # the closed outline of the plate, holes filled
    m = Image.fromarray(np.pad((px.max(2) > 96).astype("uint8") * 255, 6)).filter(ImageFilter.MaxFilter(9)); ImageDraw.floodfill(m, (0, 0), 128)
    return np.asarray(im8(np.asarray(m) != 128).filter(ImageFilter.MinFilter(9)))[6:-6, 6:-6] > 128
crops = {t: np.asarray(im.crop((845 - 251, int(cy) - 289, 845 + 252, int(cy) + 289)), float) for t, (im, cy) in AT.items()}
sp = np.asarray(im8(shield(crops["spark"])).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))) > 128
ys, xs = np.where(sp); sp = sp[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
TIP = {"lightning": 453, "top500": 450}
for t, px in crops.items():
    m = shield(px)
    if t in TIP:  # the ring closes round the shield, so its plate is Spark's outline at this size, set on the tip
        w = 238; p = np.asarray(im8(sp).resize((w, int(sp.shape[0] * w / sp.shape[1])))) > 128
        m = np.zeros(m.shape, bool); y0 = TIP[t] - p.shape[0]; m[y0:TIP[t], 251 - w // 2:251 - w // 2 + w] = p
    soft = np.asarray(im8(m).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.8)), float) / 255
    rgb, al = glow(px); A = np.maximum(al, soft); C = px * soft[..., None] + rgb * (1 - soft[..., None])
    Image.fromarray(np.dstack([C, A * 255]).round().astype("uint8"), "RGBA").save(f"{out}/{t}.webp", quality=92, method=6)
# the division lights: one for III, two for II, three for I
v = Image.open(src + "/v-divisions.png").convert("RGB"); k = 1790 / 1400
for d, x in (("3", 340), ("2", 754), ("1", 1169)):
    px = np.asarray(v.crop((int((x - 84) * k), int(336 * k), int((x + 84) * k), int(396 * k))), float); rgb, al = glow(px)
    Image.fromarray(np.dstack([rgb, al * 255]).round().astype("uint8"), "RGBA").save(f"{out}/division-{d}.webp", quality=92, method=6)
