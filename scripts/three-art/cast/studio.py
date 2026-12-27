"""The Squad page's pictures, finished exactly as the signed sheet's (Codex's display.py: raw, bloom, sculpt).

python -I studio.py <studio renders> <out dir> <who>...

The studio renders are forge.py's `studio-<who>` (full-<who>.png and head-<who>.png, the Captain's always with them). Each
character is cut to the Captain's own outline, as on the sheet, and his glow is laid on before the cut.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageEnhance

TINT = {
    "captain": "#ffbd26",
    "switch": "#ff6457",
    "bank": "#ffbd30",
    "luna": "#e0f1ff",
    "relay": "#53efbb",
    "surge": "#5ca8ff",
    "veil": "#c08aff",
}
TALL = {"full": 720, "head": 300}
cv2.setNumThreads(1)
src, out = Path(sys.argv[1]), Path(sys.argv[2])


def raw(tag):
    im = Image.open(src / f"{tag}.png").convert("RGBA")
    a = cv2.bilateralFilter(np.array(im.convert("RGB")), 7, 62, 3)
    a = cv2.addWeighted(a, 0.29, cv2.medianBlur(a, 3), 0.71, 0)
    m = ImageEnhance.Color(Image.fromarray(a)).enhance(1.14)
    m.putalpha(im.getchannel("A"))
    return m


def bloom(rgb, who, alpha):
    a = rgb.astype(np.float32) / 255
    c = np.array(list(bytes.fromhex(TINT[who][1:])), np.float32) / 255
    luna = who == "luna"
    energy = np.clip((a.min(2) - (0.90 if luna else 0.62)) * (7 if luna else 3.7), 0, 1) * alpha / 255
    k = max(1.1, len(a) / 170)
    halo = sum(cv2.GaussianBlur(energy, (0, 0), k * s) * w for s, w in [(1, 0.72), (4, 1.2), (9, 0.72)])
    halo = np.minimum(halo * (0.56 if luna else 1.28), 0.64)
    a = a * (1 - 0.45 * energy[:, :, None] * (1 - c**2))
    a += (1 - a) * np.clip(halo[:, :, None] * c**2, 0, 1)
    return np.uint8(np.clip(a * 255, 0, 255))


def sculpt(view, who):
    a, ref = raw(f"{view}-{who}"), raw(f"{view}-captain")
    alpha, colour = np.array(a.getchannel("A")), np.array(a.convert("RGB"))
    if who != "captain":
        gap = (np.array(ref.getchannel("A")) > 0) & (alpha < 120)
        if gap.any():
            tint = np.float32(list(bytes.fromhex(TINT[who][1:]))) / 255
            shell = np.float32(ref.convert("RGB"))[gap] @ np.array([0.299, 0.587, 0.114], np.float32)
            colour[gap] = np.clip((shell[:, None] + 18) * (0.35 + 0.55 * tint), 0, 255)
        colour = bloom(colour, who, alpha)
    m = Image.fromarray(colour)
    m.putalpha(ref.getchannel("A"))
    return m


for who in sys.argv[3:]:
    (out / who).mkdir(parents=True, exist_ok=True)
    for view, tall in TALL.items():
        # One frame for everyone, the Captain's, so every character stands on the same spot at the same size.
        box = raw(f"{view}-captain").getbbox()
        im = sculpt(view, who).crop(box)
        im = im.resize((round(tall * im.width / im.height), tall), Image.Resampling.LANCZOS)
        im.save(out / who / f"{view}.webp", quality=84, method=6)
        print(json.dumps({who: view, "size": im.size, "bytes": (out / who / f"{view}.webp").stat().st_size}))
