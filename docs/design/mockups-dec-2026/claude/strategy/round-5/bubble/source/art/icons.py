"""Coral Pop round 5: the first Claude trial's five icons (claude-trial/source/art/coral.py, `relief`), rendered on their own so they sit in
   round 4's bubbles. Same outlines, relief, colours and eyes; only the grid is finer, so the edges stay clean close up.
   <venv>/bin/python art/icons.py [crab starfish fish jellyfish shell]    writes ../assets/icon-*.webp"""
import os, sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../../bubble-round-2/source/art")))
from lib import *
import lib
import numpy as np

lib.ASSETS = Path(__file__).resolve().parent.parent / "assets"
INK = {"crab": "#7a0018", "starfish": "#a04a00", "fish": "#005c38", "jellyfish": "#062a96", "shell": "#520c9c"}
N = 660


def stage():
    """The trial's own light and camera."""
    reset(64, "Standard", "None", 0.0); world_gradient("#c8f0ff", "#4a8fc4", "#0a3a6a", .75); area((-3.6, 4.6, 6.4), (0, 0, 0), 640, 2.4, "#ffffff"); area((3.0, -5.5, 2.2), (0, 0, 0), 90, 3, "#9fe8ff")
    for o in bpy.data.objects:
        if o.type == "LIGHT": o.data.shape = "DISK"
    camera((0, 0, 10), (0, 0, 0), ortho=2.12); c = bpy.context.scene.camera; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = (1, 0, 0, 0)


EYES = {"fish": [(-.40, .06, .085)], "crab": [(-.13, .02, .075), (.13, .02, .075)], "jellyfish": [(-.13, .15, .06), (.13, .15, .06)]}


def icon(kind, mask=None, eyes=None):
    n, f = N, N // 220
    a = np.asarray(Image.open(mask or lib.ASSETS / f"mask-{kind}.png").resize((n, n), Image.LANCZOS), float)[..., 3] / 255
    ins = a > .4; dt = np.zeros((n, n)); cur = ins.copy()
    for _ in range(26 * f):
        dt += cur; e = cur.copy()
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)): e &= np.roll(cur, s, ax)
        cur = e
    dt /= f; H = np.sqrt(np.clip(dt / 16, 0, 1)) * .13; yy, xx = np.mgrid[0:n, 0:n]; X = (xx - n / 2) / (n / 2) * 1.04; Y = -(yy - n / 2) / (n / 2) * 1.04
    if kind == "shell": H += ins * (np.abs(np.cos(np.arctan2(X, Y + .80) * 11.0)) * .055 - .02) * np.clip(dt / 5, 0, 1)
    if kind == "starfish": H += ins * np.cos(np.arctan2(X, Y) * 5) * .03
    for _ in range(2 * f * f): H = (H + np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1)) / 5
    k = 1.0 + H - .012; Z = np.sqrt(1 - np.clip(X * X + Y * Y, 0, .92)); V = np.stack([X * k, Y * k, Z * k], -1).reshape(-1, 3); idx = np.arange(n * n).reshape(n, n)
    q = ins[:-1, :-1] & ins[1:, :-1] & ins[:-1, 1:] & ins[1:, 1:]; F = np.stack([idx[1:, :-1][q], idx[1:, 1:][q], idx[:-1, 1:][q], idx[:-1, :-1][q]], -1)
    mesh(V.tolist(), F.tolist(), "icon", Mat("ink", INK[kind], .0, .28, Coat_Weight=1.0, Coat_Roughness=.10).emit(INK[kind], .35), True)
    W = Mat("eye", "#ffffff", 0, .2).emit("#ffffff", .4); K = Mat("pupil", "#0a1420", 0, .1)
    for x, y, r in EYES.get(kind, []) if eyes is None else eyes:
        z = math.sqrt(1 - x * x - y * y); sphere(r, (x * 1.09, y * 1.09, z * 1.09), W, 3); sphere(r * .55, (x * 1.09 + r * .15, y * 1.09, z * 1.09 + r * .62), K, 3)


if __name__ == "__main__":
    for k in sys.argv[1:] or INK: stage(); icon(k); render(f"icon-{k}.webp", 400, 400, quality=95)
