# mask-aware median + light blur on a baked lightmap: removes speckle, keeps islands apart
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd

for p in sys.argv[1:]:
    a = np.asarray(Image.open(p).convert("RGB")).astype(np.float32)
    m = a.sum(2) > 0
    # fill gaps with the nearest lit texel first, so tiny islands and seams never sample black
    idx = nd.distance_transform_edt(~m, return_distances=False, return_indices=True)
    f = a[idx[0], idx[1]]
    lum = f.mean(2)
    med = np.stack([nd.median_filter(f[..., c], size=9) for c in range(3)], -1)
    d = np.abs(f - med).max(2)
    w = np.clip((d - 3) / 8, 0, 1)[..., None]
    edge = np.abs(nd.gaussian_filter(lum, 1.5) - nd.gaussian_filter(lum, 6))[..., None]
    keep = np.clip((edge - 10) / 14, 0, 1)
    w = w * (1 - keep)
    out = f * (1 - w) + med * w
    out = np.where(m[..., None], np.maximum(out, 1), f)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(p)
    print(p, round(float(w.mean()), 3))
