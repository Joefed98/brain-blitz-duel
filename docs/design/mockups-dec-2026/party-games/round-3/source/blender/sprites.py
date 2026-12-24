"""Photographs the 3D cast for the two pixel games, small and flat-lit, so the pixel players are the same people. pixels.py turns these into sprites."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mascot import *
POSED = {"run": ("run", "grin", .95), "run2": ("run2", "fierce", .95), "back": ("run", "shock", -.95), "back2": ("run2", "scream", -.95), "front": ("brace", "worry", .15), "cheer": ("cheer", "happy", .1), "hang": ("hang", "scream", .12), "fall": ("fly", "scream", .3), "stomp": ("stomp", "roar", .25), "ghost": ("ride", "happy", .1), "push": ("shove", "roar", 1.25)}
for a in sys.argv[1:]:
    for id in a.split(","):
        for k, (po, ex, yaw) in POSED.items():
            reset(); world([(-1, "#8a90b0"), (0, "#ffffff"), (1, "#ffffff")], .95); light("SUN", (-3, -6, 8), e=1.8, angle=.3); m = mascot(id, (0, 0, 0), yaw, po, ex, 1, ring=False, hair=0, res=.5)
            cam = camera((0, -12, 2.6), (0, 0, 1.12), 40, 208, 208); C.scene.camera.data.type = "ORTHO"; C.scene.camera.data.ortho_scale = 3.05; render(f"sprites/{id}-{k}", 16, clear=True, pct=100)
