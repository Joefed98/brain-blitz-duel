"""Gemstone's cut stones: real refraction through a three-tier cut, lit from the upper left over a bright bench."""
import math

import bpy
from kit import *

GEMS = {
    "gold": ("#FFB21E", "circle"), "red": ("#FF2F3D", "square"), "blue": ("#2F7BFF", "triangle"),
    "green": ("#19D676", "diamond"), "purple": ("#9A4DFF", "star"), "pink": ("#FF4FC6", "hexagon"), "cyan": ("#1FE0E6", "heart"),
}


def outline(shape):
    P = []
    ring = lambda n, rot, f: [P.append((math.cos(rot + k / n * math.tau) * f(k), math.sin(rot + k / n * math.tau) * f(k))) for k in range(n)]
    if shape == "circle": ring(12, math.pi / 12, lambda k: 0.97)
    elif shape == "square":
        s, c = 0.9, 0.3
        P += [(s, -s + c), (s, s - c), (s - c, s), (-s + c, s), (-s, s - c), (-s, -s + c), (-s + c, -s), (s - c, -s)]
    elif shape == "triangle":
        t = [(0, 0.98), (-1.0, -0.8), (1.0, -0.8)]
        for i in range(3):
            a, b, z = t[i], t[(i + 1) % 3], t[i - 1]
            f = 0.13
            P += [(a[0] + (z[0] - a[0]) * f, a[1] + (z[1] - a[1]) * f), (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)]
    elif shape == "diamond":
        t = [(0, 1), (-0.92, 0), (0, -1), (0.92, 0)]
        for i in range(4):
            a, b, z = t[i], t[(i + 1) % 4], t[i - 1]
            f = 0.09
            P += [(a[0] + (z[0] - a[0]) * f, a[1] + (z[1] - a[1]) * f), (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)]
    elif shape == "star": ring(10, math.pi / 2, lambda k: 1.04 if k % 2 == 0 else 0.56)
    elif shape == "heart":
        for k in range(18):
            t = -k / 18 * math.tau + math.pi
            x = 16 * math.sin(t) ** 3
            y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
            P.append((x * 0.98 / 16, (y + 2.2) * 0.98 / 16))
    else: ring(6, math.pi / 2, lambda k: 1.0)
    area = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
    return P if area > 0 else P[::-1]


def cut(shape):
    O = outline(shape)
    n = len(O)
    cx, cy = sum(p[0] for p in O) / n, sum(p[1] for p in O) / n
    if shape == "heart": cy -= 0.02
    at = lambda p, f: (cx + (p[0] - cx) * f, cy + (p[1] - cy) * f)
    mid = [((O[k][0] + O[(k + 1) % n][0]) / 2, (O[k][1] + O[(k + 1) % n][1]) / 2) for k in range(n)]
    V = [(*p, -0.05) for p in O] + [(*p, 0.05) for p in O]
    V += [(*at(m, 0.86), 0.24) for m in mid]
    V += [(*at(p, 0.6 if shape != "star" else 0.56), 0.42) for p in O]
    V += [(*at(m, 0.55), -0.45) for m in mid] + [(cx, cy, -0.85)]
    F = []
    for k in range(n):
        j, i = (k + 1) % n, (k - 1) % n
        F += [(k, j, n + j, n + k), (n + k, n + j, 2 * n + k), (n + k, 2 * n + k, 3 * n + k, 2 * n + i), (2 * n + k, 3 * n + j, 3 * n + k)]
        F += [(j, k, 4 * n + k), (k, 4 * n + i, 5 * n, 4 * n + k)]
    F.append(tuple(3 * n + k for k in range(n)))
    return link("gem", V, F)


def stone(colour, lit=False):
    m = bpy.data.materials.new("gem")
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    r, g, b = 0.9, 0.9, 0.9
    p.inputs["Base Color"].default_value = (r, g, b, 1)
    p.inputs["Transmission Weight"].default_value = 0.97
    p.inputs["Roughness"].default_value = 0.0
    p.inputs["IOR"].default_value = 2.1
    p.inputs["Emission Color"].default_value = (r, g, b, 1)
    p.inputs["Emission Strength"].default_value = 0.0
    return m


def studio(lit=False):
    """A dark studio ringed with soft boxes: every facet inside the stone returns either a box or the dark."""
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links
    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(tc.outputs["Generated"], sep.inputs[0])
    def math_(op, a, b=None):
        n = N.new("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    ang = math_("ARCTAN2", sep.outputs[1], sep.outputs[0])
    st = math_("SINE", math_("MULTIPLY", ang, 5.0))
    el = math_("SINE", math_("MULTIPLY", sep.outputs[2], 11.0))
    chk = math_("GREATER_THAN", math_("MULTIPLY", st, el), 0.12)
    key = math_("ADD", math_("MULTIPLY", sep.outputs[0], -0.5), math_("MULTIPLY", sep.outputs[1], 0.6))
    v = math_("ADD", math_("MULTIPLY", chk, math_("ADD", math_("MAXIMUM", key, 0.0), 0.55)), 0.06)
    bg = N["Background"]
    L.new(v, bg.inputs[0])
    bg.inputs[1].default_value = 3.4 if lit else 1.75
    area((-2.2, 2.6, 3.4), (0, 0, 0), 70, 0.9, (1, 0.97, 0.92))


RAMP = {  # deep shadow, body, bright facet
    "gold": ("#8A3A00", "#FF9E0A", "#FFE36B"), "red": ("#6E0018", "#F01832", "#FF8A7A"), "blue": ("#0A1F86", "#1F68FF", "#86CBFF"),
    "green": ("#00502E", "#0CBF62", "#8DFFB4"), "purple": ("#35108A", "#8A3CF5", "#D9A8FF"), "pink": ("#85106A", "#F43DB4", "#FFB3E6"),
    "cyan": ("#00505F", "#0FC3D2", "#A6FFF6"),
}


def grade(png, name):
    """The stone's light, in its own colour: the render's brightness runs through shadow, body, flash and white."""
    import numpy as np
    a = np.asarray(Image.open(png).convert("RGBA")).astype(np.float32) / 255
    lum, al = a[..., :3].mean(2), a[..., 3]
    s = lum[al > 0.9]
    lo, hi = np.percentile(s, 4), np.percentile(s, 97)
    t = np.clip((lum - lo) / (hi - lo), 0, 1)
    # Calm the stone's inner glitter: the big facets lead, the small ones only hint.
    im = Image.fromarray((t * 255).astype("uint8"))
    big = np.asarray(im.filter(ImageFilter.MedianFilter(21)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    t = big * 0.62 + t * 0.38
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w] / h - 0.5
    form = np.clip(-(xx * 0.55 + yy * 0.95), -0.5, 0.5)
    c = [np.array([int(x[i : i + 2], 16) / 255 for i in (1, 3, 5)]) for x in RAMP[name]] + [np.array([1, 1, 1])]
    for tag, gain, lift in (("", 0.9, 0.13), ("-lit", 0.75, 0.42), ("-dim", 0.7, 0.02)):
        v = np.clip(t * gain + lift + form * 0.26, 0, 1)[..., None]
        k = (0.0, 0.42, 0.8, 1.0)
        rgb = np.zeros((h, w, 3))
        for i in range(3):
            u = np.clip((v - k[i]) / (k[i + 1] - k[i]), 0, 1)
            rgb = np.where((v >= k[i]), c[i] + (c[i + 1] - c[i]) * u, rgb)
        if tag == "-dim": rgb = rgb * 0.5 + rgb.mean(2, keepdims=True) * 0.14
        out = np.dstack([np.clip(rgb, 0, 1), al])
        Image.fromarray((out * 255).astype("uint8")).resize((192, 192), Image.LANCZOS).save(os.path.join(ART, f"gem-{name}{tag}.webp"), "WEBP", quality=92, method=6)


if __name__ == "__main__":
    for name, (c, shape) in GEMS.items():
        if not want("gem-" + name): continue
        if "--grade" not in sys.argv:
            reset(384, 384, 48, "None", "Standard")
            o = cut(shape)
            o.data.materials.append(stone(c))
            bevel(o, 0.014, 2, 8)
            studio()
            cam((0, 0, 6), (0, 0, 0), ortho=2.14)
            bpy.context.scene.render.filepath = os.path.join(TMP, f"gem-{name}.png")
            bpy.ops.render.render(write_still=True)
        os.makedirs(ART, exist_ok=True)
        grade(os.path.join(TMP, f"gem-{name}.png"), name)
