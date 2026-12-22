"""Coral Pop round 4: the chamber for the three earned specials, a brass tray curved round the launcher's left side.
   <venv>/bin/python art/chamber.py    writes ../assets/chamber.webp (150 x 160 px, centred 60 px left of the launcher)"""
import os, sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../../bubble-round-2/source/art")))
from lib import *
import lib

lib.ASSETS = Path(__file__).resolve().parent.parent / "assets"
def css_cam(w, h): camera((0, 0, 20), (0, 0, 0), ortho=max(w, h) / 100); c = bpy.context.scene.camera; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = (1, 0, 0, 0)
def warm(): sun((-.7, 1.2, 1.6), 4.0, "#fff4e0", 8); area((3, -4, 4), (0, 0, 0), 120, 4, "#6fd4ff"); world_gradient("#fff2d8", "#b8977a", "#3a2c2a", .85)  # the launcher's own light


SLOT, R0 = [math.radians(a) for a in (148.5, 180, 211.5)], .885


def tray(r, z0, z1, mat, bev):
    """A band curved round the launcher, round at both ends."""
    a0, a1, n, m = SLOT[0], SLOT[2], 40, 20; P = []
    for i in range(n + 1): a = a0 + (a1 - a0) * i / n; P.append((math.cos(a) * (R0 + r), math.sin(a) * (R0 + r)))
    for i in range(1, m): t = a1 + math.pi * i / m; P.append((math.cos(a1) * R0 + math.cos(t) * r, math.sin(a1) * R0 + math.sin(t) * r))
    for i in range(n + 1): a = a1 + (a0 - a1) * i / n; P.append((math.cos(a) * (R0 - r), math.sin(a) * (R0 - r)))
    for i in range(1, m): t = a0 + math.pi + math.pi * i / m; P.append((math.cos(a0) * R0 + math.cos(t) * r, math.sin(a0) * R0 + math.sin(t) * r))
    q = len(P); V = [(x, y, z) for z in (z0, z1) for x, y in P]
    F = [tuple(range(q))[::-1], tuple(range(q, 2 * q))] + [(i, (i + 1) % q, q + (i + 1) % q, q + i) for i in range(q)]
    o = mesh(V, F, "tray", mat, False); b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 4; b.limit_method = "ANGLE"; b.angle_limit = .9; return o


reset(64, "Standard", "None", .1); warm()
br = Mat("brass", "#e2a03a", 1, .24); br.set("Base Color", br.mix(br.math("MULTIPLY", br.edges(.03), 2.5, True), br.ramp(br.noise(4, 6), [(.3, "#a8661c"), (.7, "#f0b44a")]), "#ffe9a8"))
dk = Mat("in", "#06202e", .2, .4); st = Mat("copper", "#b8552a", 1, .3); gl = Mat("gl", "#0b3f55", 0, .1, Coat_Weight=1)
tray(.262, -.04, .05, br, .03); tray(.226, .0, .066, dk, .012)
for a in SLOT:
    x, y = math.cos(a) * R0, math.sin(a) * R0; r = .188
    lathe([(r - .012, .05), (r - .012, .12), (r + .004, .145), (r + .026, .145), (r + .04, .12), (r + .04, .05)], 72, (x, y, 0), (0, 0, 0), br, None, 25); cyl(r - .008, .02, (x, y, .075), mat=gl, seg=48)
for a, q in ((SLOT[0], 1), (SLOT[2], -1)):
    t = a - q * .16; sphere(.024, (math.cos((SLOT[0] + SLOT[1]) / 2 if q > 0 else (SLOT[1] + SLOT[2]) / 2) * (R0 + .205), math.sin((SLOT[0] + SLOT[1]) / 2 if q > 0 else (SLOT[1] + SLOT[2]) / 2) * (R0 + .205), .07), st, 3)
css_cam(150, 160); bpy.context.scene.camera.location = (-.60, 0, 20)
render("chamber.webp", 450, 480, quality=95)
