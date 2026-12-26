"""Phone colour trim for the eight December Blender renders, after the scene's AgX/shine pass.

Work in display space just before WebP encoding. Never lift the dark strip behind a name.
Light passes share each scene's palette. Preserve the frame cutouts and all animated alpha.
"""
import numpy as np
from PIL import Image

CARDS = ("card-art.tier.charge", "card-art.lava", "card-art.maple-dusk", "card-art.frost")
FRAMES = ("frame.s1-surge", "frame.championship", "frame.firebird", "frame.gold")


def finish(item, image):
    if item not in CARDS + FRAMES:
        return image
    data = np.array(image)
    rgb = data[..., :3].astype(np.float32) / 255
    r, g, b = rgb.transpose(2, 0, 1)
    if item == "card-art.tier.charge":
        # Turquoise light, with white-hot filament cores above the stone.
        target = (r + 0.36 * g**4, g, b + 0.29 * np.maximum(g - r, 0))
    elif item == "card-art.lava":
        # A red falloff around the gold core and a violet cast on the cooled rock.
        target = (r * 1.14, g**1.25, b + 0.16 * (1 - g) * r**0.7)
    elif item == "card-art.maple-dusk":
        # Separate vermilion sunlight from the plum shadows.
        target = (r * 1.24, g + 0.12 * r**2, b + 0.095 * r)
    elif item == "card-art.frost":
        # Clear blue shadows, more neutral crystal highlights.
        target = (r + 0.48 * np.maximum(g - r, 0), g * 1.08, b)
    elif item == "frame.s1-surge":
        target = (r**1.28, g**1.27, b**1.08)
    elif item == "frame.championship":
        red = np.maximum(r - 1.75 * g, 0)
        target = (1.05 * r**1.3, g**1.16, b + 0.085 * red)
    elif item == "frame.firebird":
        target = (r * 1.10, g**1.18, b * 0.90)
    else:
        target = (r * 1.06, g * 1.04, b**1.2)
    graded = np.stack(target, axis=-1)
    if item in CARDS:
        # Fade the trim in beyond the name, including on the animated overlays.
        x = np.linspace(0, 300, image.width)
        y = np.linspace(0, 112, image.height)[:, None]
        mix = np.clip(np.maximum((x - 252) / 16, (abs(y - 39.5) - 10) / 12), 0, 1)
        graded = rgb + (graded - rgb) * mix[..., None]
    data[..., :3] = np.rint(255 * np.clip(graded, 0, 1)).astype(np.uint8)
    return Image.fromarray(data)
