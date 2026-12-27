"""Transparent phone prints from the Cycles take. Bloom is seeded only by visible glass and the chest bolt."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def develop(image, portrait, light):
    x, y, right, bottom = image.getbbox()
    if light:
        rgb = np.asarray(image, dtype=float) / 255
        r, g, b, a = rgb.transpose(2, 0, 1)
        mask = (g > r + 0.15) & (b > 0.68) & (g > 0.65)
        # Keep the cyan even when AgX rolls the visor's bright centre towards white.
        r[mask] *= .43
        b[mask] = np.minimum(1, b[mask] * 1.12)
        g[mask] = np.minimum(1, g[mask] * 1.06)
        warm = (r > 0.6) & (r > b + .13) & (g > b)
        b[warm] *= .62
        glow = np.zeros_like(rgb)
        yy, xx = np.indices(a.shape)
        if mask.any():
            cx, cy = xx[mask].mean(), yy[mask].mean()
            h = bottom - y
            bolt = (r > 0.94) & (g > 0.66) & (b < 0.72) & (abs(xx - cx) < h*.095) & (yy > cy + h*.08) & (yy < cy + h*.31)
            for area, color in [(mask, (0.01, 0.94, 1)), (bolt, (1, 0.74, 0.09))]:
                seed = area * a
                amt = np.clip(gaussian_filter(seed, h*.014) * .82 + gaussian_filter(seed, h*.045) * 1.6, 0, .85)
                glow[..., :3] += amt[..., None] * np.array(color)
                glow[..., 3] += amt
            alpha = np.minimum(1, a + glow[..., 3] * (1 - a))
            combined = rgb[..., :3] * a[..., None] + glow[..., :3] * (1 - rgb[..., :3] * a[..., None])
            result = np.dstack((combined / np.maximum(alpha[..., None], 1.e-5), alpha))
            image = Image.fromarray(np.uint8(np.clip(result * 255 + .5, 0, 255)))
    if not portrait:
        return image
    scale = min(278 / (right - x), 374 / (bottom - y))
    im = image.resize(tuple(round(s * scale) for s in image.size), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (300, 400))
    canvas.alpha_composite(im, (round(150 - (x + right)*scale/2), round(200 - (y + bottom)*scale/2)))
    return canvas
