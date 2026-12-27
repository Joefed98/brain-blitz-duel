"""python -I suit2d.py <poses dir (pose.py)> <out dir> <who> [views]: one of the cast in every view the game draws the Captain in.

The armour is the signed one (armoury/forge.py: Codex's final round), fitted on the Captain's own joints and seen from the
direction his drawing is seen from. <who>/<view>.png holds the painted suit, `PX` picture pixels to one of the drawing's own
(he stands 400 tall), over the drawing's box and a margin. Nothing here decides an outline: the game lays this picture inside
the Captain's own drawing (src/lib/arcade/castSuit.renderer.ts), so what falls outside him is never seen, and where the armour ends
early the nearest plate is carried on under his edge.
"""
import json, math, os, sys
from pathlib import Path

poses, out, who, *views = sys.argv[1:]
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here / "armoury"))
sys.argv = [sys.argv[0], "--", poses]
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import bpy
import numpy as np
from mathutils import Matrix, Vector as V

import forge
import cv2
from PIL import Image, ImageEnhance

p, r = forge.p, forge.r
PX = 2.0
MARGIN = 14
SAMPLES = int(os.environ.get("SAMPLES", 14))
GLOW = {"captain": "ffbd26", "switch": "ff6457", "bank": "ffbd30", "luna": "e0f1ff", "relay": "53efbb", "surge": "5ca8ff", "veil": "c08aff"}


def studio(im):
    """The signed sheets' own finish (display.py `raw`)."""
    a = cv2.bilateralFilter(np.array(im.convert("RGB")), 7, 62, 3)
    a = cv2.addWeighted(a, 0.29, cv2.medianBlur(a, 3), 0.71, 0)
    return np.array(ImageEnhance.Color(Image.fromarray(a)).enhance(1.14))


def bloom(rgb, colour, alpha, white):
    """The signed sheets' own glow (display.py `bloom`): the powered details light the metal round them."""
    a = rgb.astype(np.float32) / 255
    c = np.array(list(bytes.fromhex(colour)), np.float32) / 255
    energy = np.clip((a.min(2) - (0.90 if white else 0.62)) * (7 if white else 3.7), 0, 1) * alpha / 255
    k = max(1.1, len(a) / 170)
    halo = sum(cv2.GaussianBlur(energy, (0, 0), k * s) * w for s, w in [(1, 0.72), (4, 1.2), (9, 0.72)])
    tint = c**2
    halo = np.minimum(halo * (0.56 if white else 1.28), 0.64)
    a = a * (1 - 0.45 * energy[:, :, None] * (1 - tint))
    a += (1 - a) * np.clip(halo[:, :, None] * tint, 0, 1)
    return np.uint8(np.clip(a * 255, 0, 255))


def carry(rgb, alpha):
    """The nearest plate carried on past the armour's edge, so the picture has a colour wherever the Captain has."""
    from scipy.ndimage import distance_transform_edt as edt

    at = edt(alpha < 200, return_distances=False, return_indices=True)
    return rgb[tuple(at)]


def one(view):
    data = np.load(f"{poses}/{view}.npz")
    yaw, el, below = data["view"]
    p.J = p.prev.J = data
    p.H = p.prev.H = p.Mount(data["hed"], data["Rh"])
    p.C = p.prev.C = p.Mount(data["chs"], data["Rc"])
    p.prev.action = view
    forge.who = who
    h, f, l, weight = forge.looks[who]
    p.setup(h, f, l, 0, weight)
    if h:
        forge.mantle(data)
    A, E = math.radians(yaw), math.radians(el)
    eye = np.array([math.sin(A) * math.cos(E), -math.cos(A) * math.cos(E), math.sin(E)])
    right = np.array([math.cos(A), math.sin(A), 0.0])
    up = np.cross(eye, right)
    pts = np.concatenate([data[k] for k in data.files if k.startswith("v_")])
    x0, x1 = (pts @ right).min() * 200 - MARGIN, (pts @ right).max() * 200 + MARGIN
    y0, y1 = -(pts @ up).max() * 200 - MARGIN, -(pts @ up).min() * 200 + MARGIN
    x0, y0, x1, y1 = math.floor(x0), math.floor(y0), math.ceil(x1), math.ceil(y1)
    sc = r.scene
    # The one lighting rig of the signed sheets, carried round with the view so his light comes from the same side everywhere.
    turn = Matrix.Rotation(math.radians(yaw - 90) + 0.38, 4, "Z")
    for o in sc.objects:
        if o.type == "LIGHT":
            o.matrix_world = turn @ o.matrix_world
    cam = sc.camera
    c = right * ((x0 + x1) / 400) - up * ((y0 + y1) / 400) + eye * 9
    cam.matrix_world = Matrix.Translation(V(c)) @ Matrix((right, up, eye)).transposed().to_4x4()
    w, hh = x1 - x0, y1 - y0
    cam.data.ortho_scale = max(w, hh) / 200
    sc.render.resolution_x, sc.render.resolution_y = int(w * PX), int(hh * PX)
    sc.cycles.samples = SAMPLES
    sc.render.threads_mode, sc.render.threads = "FIXED", int(os.environ.get("THREADS", 2))
    raw = f"{out}/{who}/{view}.raw.png"
    sc.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    im = Image.open(raw).convert("RGBA")
    alpha = np.array(im.getchannel("A"))
    rgb = studio(im)
    if h:
        rgb = bloom(rgb, GLOW[who], alpha, who == "luna")
    Image.fromarray(np.dstack([carry(rgb, alpha), alpha])).save(f"{out}/{who}/{view}.png")
    os.remove(raw)
    json.dump(dict(box=[x0, y0, x1, y1]), open(f"{out}/{who}/{view}.json", "w"))
    print("suited", who, view, im.size, flush=True)


os.makedirs(f"{out}/{who}", exist_ok=True)
for v in views or sorted(f[:-4] for f in os.listdir(poses) if f.endswith(".npz") and f != "captain.npz"):
    one(v)
