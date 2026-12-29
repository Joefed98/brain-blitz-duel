"""The scenes' reflection panoramas, from the build scripts' .exr to an 8-bit sRGB picture over `scale` (kit3d reads it back
through the same number). python env.py <build folder>, with Blender as a Python module (docs/three-engine.md)."""
import sys

import bpy
import numpy as np
from PIL import Image

SCALE = {"puckapp": 8, "ringerapp": 8, "swishapp": 16, "flight": 1.6}
for name, scale in SCALE.items():
    im = bpy.data.images.load(f"{sys.argv[1]}/{name}-env.exr")
    w, h = im.size
    a = np.clip(np.array(im.pixels[:], dtype="f4").reshape(h, w, 4)[::-1, :, :3] / scale, 0, 1)
    s = np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
    Image.fromarray(np.round(s * 255).astype("uint8")).save(f"{sys.argv[1]}/{name}-env.png")
