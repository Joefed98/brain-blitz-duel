"""Bake the cobalt ball's pearlescent grain into its 36 by 24 UV sphere.
Run from the repo root with Blender 4.3: blender -b -t 1 -P scripts/three-art/ringer_resin.py
No image request or extra sampler on the phone. Each byte colours one vertex.
"""
import base64
import math
from pathlib import Path
import sys

from mathutils import Vector, noise


def grain(u, v):
    # Sample the same solid at the seam and both poles.
    a = math.tau * (u % 36) / 36
    b = math.pi * v / 24
    p = Vector((-math.cos(a) * math.sin(b), math.cos(b), math.sin(a) * math.sin(b)))
    vein = noise.noise(p * 1.7, noise_basis='PERLIN_NEW')
    pearl = math.cos(11 * p.y + 4 * p.x + 7 * vein)
    return round(255 * (0.5 + 0.5 * pearl) ** 3)


values = bytes(grain(u, v) for v in range(25) for u in range(37))
out = Path(__file__).resolve().parents[2] / "src/lib/three/games/ringerResin.data.ts"
source = '// Baked by scripts/three-art/ringer_resin.py with Blender 4.3.\nexport const RESIN = "' + base64.b64encode(values).decode() + '";\n'
if '--check' in sys.argv:
    assert out.read_text() == source
else:
    out.write_text(source)
