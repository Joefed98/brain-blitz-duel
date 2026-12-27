from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *

s.cycles.samples = 8


def block(q, j):
    m = [gold, silver, mat("F36B27")][j]
    c = ["FFAB10", "64BAFF", "FF5514"][j]
    l = mat(c, "light")
    g = mat(c, "glass")
    iv = white if j == 1 else hot
    H = [0.56, 0.486, 0.412][j]

    def slab(w, h, x, y, z, a, bevel=0.016):
        cut = 0.095
        P = [
            (-w, h - cut),
            (-w + cut, h),
            (w, h),
            (w, -h + cut),
            (w - cut, -h),
            (-w, -h),
        ]
        if q == 1:
            P = [
                (-w, -h * 0.5),
                (-w, h * 0.5),
                (-w + 0.138, h),
                (w - 0.138, h),
                (w, h * 0.5),
                (w, -h * 0.5),
                (w - 0.138, -h),
                (-w + 0.138, -h),
            ]
        if q == 2:
            P = [
                (-w, -h * 0.5),
                (-w + 0.202, h),
                (w, h),
                (w - 0.098, -h * 0.49),
                (w - 0.272, -h),
                (-w + 0.092, -h),
            ]
        if q == 3:
            P = [
                (-w, h - 0.063),
                (-w + 0.063, h),
                (w - 0.063, h),
                (w, h - 0.063),
                (w, -h + 0.16),
                (w - 0.16, -h),
                (-w + 0.16, -h),
                (-w, -h + 0.16),
            ]
        face(P, a, z, bevel, x=x, y=y)

    slab(1.195, H, 0, 0, 0, ink)
    slab(1.186, H - 0.044, 0, -0.018, 0.038, l)
    slab(1.204, H - 0.054, 0, 0.045, 0.091, m, 0.027)
    slab(1.143, H - 0.112, 0, 0.046, 0.138, dark)
    if q == 1 or q == 2:
        slab(1.107, H - 0.142, 0, 0.046, 0.161, g)
    slab(0.865, H - 0.146, -0.153, 0.057, 0.196, l, 0.009)
    slab(
        0.838, H - 0.165, -0.153, 0.057, 0.232, mat(c, "satin") if q in (0, 3) else dark
    )
    if q == 0:
        (
            sig(2, 0.34, 0.48, iv, 0.057)
            if False
            else face(bolt, iv, 0.32, 0.012, k=0.462, x=0.9, y=0.057)
        )
    elif q == 1:
        ring(0.155, 0.021, 0.24, m, 48, x=0.906, y=0.057)
        face(poly(4, 0.123), l, 0.294, 0.015, x=0.906, y=0.057)
    elif q == 2:
        for i in range(j + 1):
            x = 0.864 + 0.065 * (i - 0.5 * j)
            face(
                [(-0.038, -0.156), (0.008, -0.156), (0.099, 0.156), (0.052, 0.156)],
                l,
                0.33,
                0.004,
                x=x,
                y=0.057,
            )
    else:
        face(crown, m, 0.32, 0.006, k=0.376, x=0.916, y=0.067)
        face(poly(4, 0.054), l, 0.377, 0.006, x=0.916, y=-0.056)
    for i in range(j + 1):
        x = -0.16 + 0.16 * (i - 0.5 * j)
        face(poly(4, 0.067), dark, 0.306, 0.004, x=x, y=-H + 0.149)
        facet(poly(4, 0.046), 0.325, iv, x=x, y=-H + 0.149, depth=0.015)
    for i in range(3):
        x = -1.067 + i * 0.09
        face(poly(4, 0.022), l, 0.306, 0.004, x=x + 0.06, y=H - 0.071)


for q in range(4):
    for j in range(3):
        block(q, j)
        shoot("p%d%d" % (q, j), 744, 384, 2.76)
