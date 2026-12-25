"""
The shine pass (25 Dec 2026, docs/design/shop-art-dec24/shine/README.md): colour, light and gleam for the shop art
build's scenes. Nothing here models anything. It holds the room a polished thing is photographed in (`room`: hard bright
windows in a black studio, so metal runs from near black to white hot), the metals and stones that answer it, and the
finish (`develop`): bloom that spills in the light's own hue, contrast where the form turns, and glints set on the
brightest points of the render.
"""
import math

import bpy
import numpy as np
from mathutils import Vector

import shop_kit as K
from shop_kit import bsdf, hexc, mth


def _step(nt, v, lo, hi):
    n = nt.nodes.new("ShaderNodeMapRange")
    n.interpolation_type = "SMOOTHSTEP"
    n.inputs["From Min"].default_value, n.inputs["From Max"].default_value = lo, hi
    nt.links.new(v, n.inputs["Value"])
    return n.outputs["Result"]


def room(windows, base="#020308", strength=1.0, wobble=0.0):
    """A black studio with hard-edged windows. Each is (azimuth, half width, z0, z1, colour, gain): degrees round the
    card (0 right, 90 up on screen), and the span of the reflected ray's height (1 straight back to the lens, 0 level
    with the card). Seen from above, a face tilted by t mirrors height cos 2t, so a bead or a bevel picks up each window
    as one clean line with black between them. `wobble` bends the windows' edges, as a hand-polished surface does."""
    w = bpy.data.worlds.new("room")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nrm = nt.nodes.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    nt.links.new(tc.outputs["Generated"], nrm.inputs[0])
    flat = nt.nodes.new("ShaderNodeVectorMath")
    flat.operation = "MULTIPLY"
    flat.inputs[1].default_value = (1, 1, 0)
    nt.links.new(nrm.outputs[0], flat.inputs[0])
    round_ = nt.nodes.new("ShaderNodeVectorMath")
    round_.operation = "NORMALIZE"
    nt.links.new(flat.outputs[0], round_.inputs[0])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(nrm.outputs[0], sep.inputs[0])
    z = sep.outputs[2]
    if wobble:
        z = mth(nt, "ADD", z, mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", K.noise(nt, nrm.outputs[0], 3.0, 3.0), 0.5), wobble))
    rgb = nt.nodes.new("ShaderNodeRGB")
    rgb.outputs[0].default_value = hexc(base)
    acc = rgb.outputs[0]
    for az, half, z0, z1, colour, gain in windows:
        k = mth(nt, "MULTIPLY", _step(nt, z, z0 - 0.05, z0 + 0.03), mth(nt, "SUBTRACT", 1.0, _step(nt, z, z1 - 0.03, z1 + 0.05)))
        if half < 180:
            dot = nt.nodes.new("ShaderNodeVectorMath")
            dot.operation = "DOT_PRODUCT"
            dot.inputs[1].default_value = Vector((math.cos(math.radians(az)), math.sin(math.radians(az)), 0))
            nt.links.new(round_.outputs[0], dot.inputs[0])
            c = math.cos(math.radians(half))
            k = mth(nt, "MULTIPLY", k, _step(nt, dot.outputs["Value"], c - 0.12, c + 0.12))
        sc = nt.nodes.new("ShaderNodeVectorMath")
        sc.operation = "SCALE"
        sc.inputs[0].default_value = hexc(colour)[:3]
        nt.links.new(mth(nt, "MULTIPLY", k, gain), sc.inputs["Scale"])
        add = nt.nodes.new("ShaderNodeVectorMath")
        add.operation = "ADD"
        nt.links.new(acc, add.inputs[0])
        nt.links.new(sc.outputs[0], add.inputs[1])
        acc = add.outputs[0]
    bg = nt.nodes["Background"]
    nt.links.new(acc, bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    return w


def jeweller(key="#FFFFFF", cool="#6FA8FF", low="#3A6CD0", face=0.16, gain=1.0):
    """The room for metal and stone: a tall window up and left, a strip behind it, a coloured one low on the right,
    and a dim ceiling that a flat face gives back."""
    for n in ("front", "key", "rim", "fill"):
        if n in bpy.data.lights:
            bpy.data.lights[n].energy *= {"front": 0.0, "key": 0.35, "rim": 0.4, "fill": 0.0}[n]
    return room([
        (0, 180, 0.93, 1.2, key, face),
        (118, 62, 0.62, 0.84, key, 5.5),
        (112, 78, 0.02, 0.22, key, 9.0),
        (-62, 58, 0.50, 0.70, cool, 1.7),
        (-75, 80, -0.05, 0.14, low, 3.2),
        (10, 34, 0.24, 0.42, key, 3.6),
    ], strength=gain)


def metal(name, colour, deep, hot, rough=0.10, edge=1.0, crease=5.0, grain=0.35):
    """Polished metal with its whole range in it: `deep` where forms meet, `colour` on the open faces, and `hot` along
    every edge that turns, bright enough to bloom."""
    m, nt, p = bsdf(name, colour, metallic=1.0, rough=rough, coat=1.0, coat_rough=0.03)
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = crease
    pos, _ = K.pos_sep(nt)
    # A long soft streak in the polish, so a flat blade is never one flat tone.
    st = nt.nodes.new("ShaderNodeMapping")
    st.inputs["Rotation"].default_value = (0, 0, math.radians(28))
    st.inputs["Scale"].default_value = (0.03, 0.15, 0.03)
    nt.links.new(pos, st.inputs["Vector"])
    streak = K.noise(nt, st.outputs[0], 1.0, 1.5, 0.45, 0.3)
    K.bump(nt, p, streak, grain, 3.0)
    col = K.ramp(nt, [(0.22, deep), (0.58, colour), (1.0, colour)], ao.outputs["AO"])
    # The same streak in the metal's own tone: bright runs beside dark ones, softly.
    tone = nt.nodes.new("ShaderNodeMix")
    tone.data_type, tone.blend_type = "RGBA", "MULTIPLY"
    tone.inputs["Factor"].default_value = 1.0
    nt.links.new(col, tone.inputs["A"])
    nt.links.new(K.ramp(nt, [(0.36, "#6E6E6E"), (0.50, "#D8D8D8"), (0.62, "#FFFFFF")], streak), tone.inputs["B"])
    nt.links.new(tone.outputs["Result"], p.inputs["Base Color"])
    p.inputs["Specular Tint"].default_value = hexc(hot)
    geo, bev, dot = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeBevel"), nt.nodes.new("ShaderNodeVectorMath")
    bev.samples, bev.inputs["Radius"].default_value, dot.operation = 6, 0.45, "DOT_PRODUCT"
    nt.links.new(geo.outputs["True Normal"], dot.inputs[0])
    nt.links.new(bev.outputs[0], dot.inputs[1])
    worn = _step(nt, mth(nt, "SUBTRACT", 1.0, dot.outputs["Value"]), 0.015, 0.16)
    # Only the edges the key reaches burn; the others keep a thin line.
    up = nt.nodes.new("ShaderNodeVectorMath")
    up.operation = "DOT_PRODUCT"
    up.inputs[1].default_value = Vector((-0.5, 0.75, 0.45)).normalized()
    nt.links.new(bev.outputs[0], up.inputs[0])
    lit = mth(nt, "ADD", 0.22, mth(nt, "POWER", mth(nt, "MAXIMUM", up.outputs["Value"], 0.0), 2.0))
    p.inputs["Emission Color"].default_value = hexc(hot)
    nt.links.new(mth(nt, "MULTIPLY", mth(nt, "MULTIPLY", worn, lit), edge), p.inputs["Emission Strength"])
    return m


def film(x):
    x = x * 0.82
    y = np.clip(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0, 1)
    return np.where(y <= 0.0031308, y * 12.92, 1.055 * np.maximum(y, 1e-9) ** (1 / 2.4) - 0.055)


def star(shape, x, y, size, colour, core=1.0):
    """One glint in linear light at a pixel: a white core, four tapering rays and a soft round halo."""
    h, w = shape
    r = int(size * 3)
    x0, x1, y0, y1 = max(0, int(x) - r), min(w, int(x) + r + 1), max(0, int(y) - r), min(h, int(y) + r + 1)
    yy, xx = np.mgrid[y0:y1, x0:x1]
    dx, dy = np.abs(xx - x), np.abs(yy - y)
    d = np.hypot(dx, dy)
    thin = max(0.75, size * 0.045)
    ray = lambda along, across: np.exp(-((across / (thin * np.clip(1.25 - along / (size * 1.5), 0.15, 1.25))) ** 2)) * np.clip(1 - along / (size * 1.5), 0, 1) ** 2.2
    white = 3.4 * np.exp(-((d / (size * 0.13)) ** 2)) + 2.4 * ray(dy, dx) + 1.9 * ray(dx, dy)
    halo = 0.34 * np.exp(-((d / (size * 0.55)) ** 2)) + 0.10 * np.exp(-((d / (size * 1.1)) ** 2))
    c = np.array(hexc(colour)[:3], np.float32)
    return (slice(y0, y1), slice(x0, x1)), core * (white[..., None] * (0.55 + 0.45 * c) + halo[..., None] * c * 1.6)


def snap(lum, x, y, r):
    """The brightest pixel within `r` of a point: a glint sits on a real highlight."""
    h, w = lum.shape
    x0, x1, y0, y1 = max(0, int(x - r)), min(w, int(x + r + 1)), max(0, int(y - r)), min(h, int(y + r + 1))
    win = lum[y0:y1, x0:x1]
    j, i = np.unravel_index(int(win.argmax()), win.shape)
    return x0 + i, y0 + j


HAZE = 0.085  # the most light a frame lets into its clear centre, as opacity


def develop(raw, ev=0.0, bloom=0.5, start=0.8, sat=1.2, deep=1.0, clip=None, clarity=0.35, pop=0.35, spread=(0.007, 0.03, 0.085), weight=(0.45, 0.35, 0.2), glints=(), to_px=None, reach=4.0, black=0.0, quiet=(), window=None):
    """K.develop taken further. Light past `start` spreads in its own hue; `clarity` deepens tone against its own
    surroundings (form, not noise); `pop` is an S-curve; and each of `glints` (card x, y, size, colour[, strength]) is
    set on the nearest real highlight. `quiet` (card x0, y0, x1, y1, soft, keep) shades the strip a player's name crosses
    on a full picture, every layer alike (`keep` is one number, or red, green and blue: white water in shade is blue), so the name reads and the light above and below it keeps its strength. `window` (top, right, bottom, left, in card
    units) is a frame's clear centre: light spills into it only as a faint haze (card-frame-windows.ts counts anything
    stronger as part of the frame, and takes its room from the name)."""
    from PIL import Image
    from scipy.ndimage import gaussian_filter

    clear = raw.shape[-1] == 4
    rgb = np.clip(raw[..., :3] * 2.0**ev, 0, 40.0)
    h, w = rgb.shape[:2]
    a = np.clip(raw[..., 3:], 0, 1) if clear else np.ones((h, w, 1), np.float32)
    peak = rgb.max(-1, keepdims=True)
    if window is not None:
        # The shadow a frame casts on the card, held to a soft edge before any light tints it (shop_frames.soft_shadow
        # judges a finished picture, where the glow has already hidden which pixels are shadow).
        cast = np.clip((0.05 - peak / np.maximum(a, 1e-3)) / 0.035, 0, 1)
        a = a + cast * (np.interp(a, [0, 0.2, 0.72, 0.97], [0, 0.09, 0.12, 0.97]).astype(np.float32) - a)
    if clarity:
        # Local contrast on a log scale, within the piece's own outline.
        L = np.log2(np.maximum(peak[..., 0] / np.maximum(a[..., 0], 1e-3), 1e-3) + 0.02)
        k = a[..., 0]
        near = gaussian_filter(L * k, h * 0.022) / np.maximum(gaussian_filter(k, h * 0.022), 1e-3)
        rgb = rgb * (2.0 ** np.clip((L - near) * clarity, -1.6, 1.3))[..., None]
        peak = rgb.max(-1, keepdims=True)
    hot = np.minimum(rgb * np.clip((peak - start) / np.maximum(peak, 1e-6), 0, 1), 7.0)
    halo = np.zeros_like(rgb)
    for share, wt in zip(spread, weight):
        for c in range(3):
            halo[..., c] += wt * gaussian_filter(hot[..., c], h * share, mode="constant")
    halo *= bloom
    if glints:
        lum = gaussian_filter(peak[..., 0] * a[..., 0], 0.8)
        for g in glints:
            x, y, size, colour = g[:4]
            px, py = to_px(x, y, w, h)
            u = h / 132.0 if clear else h / 112.0
            if reach:
                px, py = snap(lum, px, py, reach * u)
            at, light = star((h, w), px, py, size * u, colour, g[4] if len(g) > 4 else 1.0)
            halo[at] += light

    def tone(v):
        v = film(v)
        if pop:
            v = v + pop * (v * v * (3 - 2 * v) - v)
        return np.clip(v, 0, 1) ** deep

    if not clear:
        out = np.asarray(K.grade(Image.fromarray((tone(rgb + halo) * 255 + 0.5).astype(np.uint8), "RGB"), sat, black)).astype(np.float32)
        yy, xx = np.mgrid[0:h, 0:w]
        for x0, y0, x1, y1, soft, keep in quiet:
            (ax, ay), (bx, by), sp = to_px(x0, y0, w, h), to_px(x1, y1, w, h), to_px(soft, 0, w, h)[0]
            far = np.hypot(np.maximum(np.maximum(ax - xx, xx - bx), 0), np.maximum(np.maximum(ay - yy, yy - by), 0))
            t = np.clip(1 - far / sp, 0, 1)
            out *= 1 - (1 - np.broadcast_to(np.asarray(keep, np.float64), 3)) * (t * t * (3 - 2 * t))[..., None]
        return Image.fromarray((out + 0.5).astype(np.uint8), "RGB")
    body = tone((rgb + halo * a) / np.maximum(a, 1e-4))
    air = film(halo) * (1 - a)
    if clip is not None:
        air *= clip(h, w)[..., None]
    if window is not None:
        top, right, bottom, left = window
        (ax, ay), (bx, by) = to_px(left, top, w, h), to_px(300 - right, 112 - bottom, w, h)
        yy, xx = np.mgrid[0:h, 0:w]
        deep_in = np.clip(np.minimum(np.minimum(xx - ax, bx - xx), np.minimum(yy - ay, by - yy)) / (1.5 * h / 132.0) + 1, 0, 1)[..., None]
        most = np.maximum(air.max(-1, keepdims=True), 1e-5)
        air *= 1 - deep_in + deep_in * HAZE * (1 - np.exp(-most / HAZE)) / most
    alpha = a + air.max(-1, keepdims=True)
    col = (body * a + air) / np.maximum(alpha, 1e-4)
    out = np.concatenate([np.clip(col, 0, 1), np.clip(alpha, 0, 1)], -1)
    return K.grade(Image.fromarray((out * 255 + 0.5).astype(np.uint8), "RGBA"), sat, black)


def frame_px(x, y, w, h):
    """A card point (y down) in a frame's render (a 10-unit margin all round)."""
    return (x + 10) / 320 * w, (y + 10) / 132 * h


def art_px(x, y, w, h):
    return x / 300 * w, y / 112 * h


def stone(name, k, deep, mid, pale, cells=0.55, split=0.4, hot="#FFFFFF", rough=0.03, body=0.10, faces=False):
    """A cut stone alive inside: each face's own "fire" broken again by the reflections of the facets behind it, so one
    stone holds near black, its full colour and white. `k` is the light in it; `body` what it keeps with the light out.
    `faces`: the mesh carries no "fire", so each flat face draws its own from the way it lies."""
    m, nt, p = bsdf(name, "#FFFFFF", rough=rough, coat=1.0, coat_rough=0.0, spec=0.8, emit="#FFFFFF", emit_k=0.0)
    if faces:
        geo, wn = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeTexWhiteNoise")
        snapped = nt.nodes.new("ShaderNodeVectorMath")
        snapped.operation, snapped.inputs[1].default_value = "SNAP", (0.05, 0.05, 0.05)
        nt.links.new(geo.outputs["True Normal"], snapped.inputs[0])
        nt.links.new(snapped.outputs[0], wn.inputs["Vector"])
        f = wn.outputs["Value"]
    else:
        at = nt.nodes.new("ShaderNodeAttribute")
        at.attribute_name = "fire"
        f = at.outputs["Fac"]
    pos, _ = K.pos_sep(nt)

    def cell(scale, seed):
        v = nt.nodes.new("ShaderNodeTexVoronoi")
        v.inputs["Scale"].default_value = scale
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Location"].default_value = (seed, seed * 1.7, 0.3)
        mp.inputs["Rotation"].default_value = (0.2, 0.3, 0.6 + seed)
        mp.inputs["Scale"].default_value = (1.0, 0.55, 0.4)
        nt.links.new(pos, mp.inputs["Vector"])
        nt.links.new(mp.outputs[0], v.inputs["Vector"])
        s = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(v.outputs["Color"], s.inputs[0])
        return s.outputs[0]

    inner = mth(nt, "ADD", mth(nt, "MULTIPLY", cell(cells, 3.1), 0.6), mth(nt, "MULTIPLY", cell(cells * 2.1, 7.7), 0.4))
    q = mth(nt, "ADD", mth(nt, "MULTIPLY", f, 1.0 - split), mth(nt, "MULTIPLY", inner, split))
    q = _step(nt, q, 0.10, 0.90)
    col = K.ramp(nt, [(0.0, deep), (0.40, mid), (0.72, pale), (0.92, hot), (1.0, hot)], q)
    nt.links.new(col, p.inputs["Base Color"])
    nt.links.new(col, p.inputs["Emission Color"])
    nt.links.new(mth(nt, "ADD", mth(nt, "MULTIPLY", mth(nt, "POWER", q, 2.4), k), body), p.inputs["Emission Strength"])
    return m


def enamel(name, k, deep, mid, bright, vein, body=0.05, scale=0.10, rough=0.08):
    """Glass enamel over foil: a dark ground, soft pools of its full colour, and a few thin veins of light running
    through it that light up with `k`."""
    m, nt, p = bsdf(name, mid, rough=rough, coat=1.0, coat_rough=0.02, spec=0.7, emit=bright, emit_k=0.0)
    pos, _ = K.pos_sep(nt)
    pool = K.noise(nt, pos, scale, 3.0, 0.5, 0.4)
    line = mth(nt, "ABSOLUTE", mth(nt, "SUBTRACT", K.noise(nt, pos, scale * 0.8, 3.0, 0.5, 0.8), 0.5))
    veins = mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", 1.0, _step(nt, line, 0.0, 0.014)), _step(nt, pool, 0.42, 0.62))
    col = K.ramp(nt, [(0.32, deep), (0.52, mid), (0.70, bright)], pool)
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(veins, mix.inputs["Factor"])
    nt.links.new(col, mix.inputs["A"])
    mix.inputs["B"].default_value = hexc(vein)
    nt.links.new(mix.outputs["Result"], p.inputs["Base Color"])
    nt.links.new(mix.outputs["Result"], p.inputs["Emission Color"])
    glow = mth(nt, "ADD", _step(nt, pool, 0.40, 0.72), mth(nt, "MULTIPLY", veins, 1.5))
    nt.links.new(mth(nt, "ADD", mth(nt, "MULTIPLY", glow, k), body), p.inputs["Emission Strength"])
    return m


def foam(name, k):
    """Spray: white where the light strikes it, sea blue where it turns away, broken into froth."""
    m, nt, p = bsdf(name, "#FFFFFF", rough=0.35, coat=0.4, spec=0.4, emit="#FFFFFF", emit_k=0.0)
    pos, _ = K.pos_sep(nt)
    froth = K.noise(nt, pos, 1.1, 5.0, 0.7, 0.3)
    geo, dot, ao = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeVectorMath"), nt.nodes.new("ShaderNodeAmbientOcclusion")
    dot.operation, dot.inputs[1].default_value = "DOT_PRODUCT", Vector((-0.35, 0.65, 0.65)).normalized()
    nt.links.new(geo.outputs["Normal"], dot.inputs[0])
    ao.samples, ao.inputs["Distance"].default_value = 6, 2.4
    lit = mth(nt, "ADD", mth(nt, "MULTIPLY", dot.outputs["Value"], 0.45), mth(nt, "ADD", mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", froth, 0.5), 1.5), mth(nt, "MULTIPLY", ao.outputs["AO"], 0.35)))
    col = K.ramp(nt, [(0.12, "#0A5CC0"), (0.38, "#48C8F0"), (0.62, "#D8FBFF"), (0.80, "#FFFFFF")], lit)
    nt.links.new(col, p.inputs["Base Color"])
    nt.links.new(col, p.inputs["Emission Color"])
    nt.links.new(mth(nt, "MULTIPLY", _step(nt, lit, 0.3, 0.9), k), p.inputs["Emission Strength"])
    K.bump(nt, p, froth, 0.6, 0.5)
    return m
