"""
The Joulz studio, locked (stage 12 A1, docs/stage12-game-identity/art-pass.md "The direction").

One rig, one camera rule, one material library for every piece rendered from stage 12 on, so nothing is lit
differently from its neighbour on a screen:

- the rig: a large soft key from the top left (warm white), a cool rim from the right and behind, a warm low fill
  from the front left, and a dark navy world seen only in reflections (`rig()`, `world()`);
- the camera rule: orthographic over the exact box the app draws (`ortho_box()`), so a render drops into the
  drawing's place and no layout moves; a scene that fills a box of its own (a celebration) takes `scene_camera()`,
  a long lens with the same framing every time;
- the materials: champagne gold (the --jz-metal-gold stops), white gold, steel (brushed and polished), bronze,
  black nickel, platinum, navy enamel, black lacquer, satin (the Captain's suit), cut glass, and light only where
  something is a light (`emissive`). Roughness and bump carry wear; never a flat colour, never a plastic sheen.

Cycles on the CPU, a fixed seed, sample count and thread count, OpenImageDenoise, the AgX view: a render is
reproducible from the scripts alone (render_all.py --check proves it). No image inputs.

    import studio
    studio.reset(300, 400, samples=96, transparent=True)
    studio.world(); studio.rig()
    gold = studio.gold("polished")
"""
import math

import bpy
from mathutils import Vector

# ------------------------------------------------------------------------------------------------- colours


def lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hexc(h, a=1.0):
    """sRGB hex → a linear RGBA tuple."""
    h = h.lstrip("#")
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), a)


# The art metals' four stops (src/design/tokens.css --jz-metal-*): highlight, base, shadow, return.
METALS = {
    "gold": ("#FBEDC4", "#E6C67E", "#D2AC5E", "#EED79C"),
    "white-gold": ("#FFFFFF", "#EEF0F2", "#BFC4CC", "#F6F7F8"),
    "silver": ("#FFFFFF", "#D3DCEF", "#97A4C0", "#E6ECF8"),
    "bronze": ("#F6D2AE", "#D49461", "#9A5E30", "#E2AB76"),
    "platinum": ("#FFFFFF", "#E4E9F2", "#AEB8CB", "#F2F5FA"),
    "steel": ("#E8ECF2", "#A9B2C0", "#6C7686", "#C9D0DA"),
    "black-nickel": ("#8C93A3", "#3A3F4B", "#1C1F27", "#5A6070"),
    # The brand's warm gold for rendered pieces (Joe, 4 Dec 2026: "warmer and richer", then "a warm, rich
    # yellow-gold, between the old champagne and this one; gold, not bronze"): richer than the champagne token stops
    # above, which stay the flat art's.
    "gold-rich": ("#FFEDB5", "#EABC52", "#B0852A", "#F7D57E"),
}
NAVY = "#141A2E"  # the Captain's suit (CAPTAIN_SUIT in hero.renderer.ts)
SUIT = "#070A15"  # the rendered suit and helmet: near-black with a slight blue tint (Joe, 4 Dec 2026)
INK = "#06080F"  # --jz-bg / CAPTAIN_EDGE
CYAN = "#22E4FF"  # CAPTAIN_CYAN
GOLD_LIGHT = "#FFD9A0"  # a warm stage light's colour

VIEW = ("AgX", "AgX - Medium High Contrast", 0.0)
SEED = 7
THREADS = 4

# ------------------------------------------------------------------------------------------------- scene


def reset(w, h, samples=96, transparent=True):
    """A clean scene: Cycles CPU, fixed seed, samples and threads, OpenImageDenoise, AgX."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _CACHE.clear()
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.seed = SEED
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 8
    s.cycles.use_adaptive_sampling = False
    s.render.threads_mode = "FIXED"
    s.render.threads = THREADS
    s.render.resolution_x = w
    s.render.resolution_y = h
    s.render.resolution_percentage = 100
    s.render.film_transparent = transparent
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    s.render.image_settings.color_depth = "8"
    s.view_settings.view_transform = VIEW[0]
    s.view_settings.look = VIEW[1]
    s.view_settings.exposure = VIEW[2]
    return s


GLOW_NEAR = 0.012  # the glow's two spreads, as a share of the frame's height (a tight halo and a soft wide one)
GLOW_FAR = 0.045
GLOW_GAIN = 1.4
# Optional: a function (height, width) -> an h x w mask in 0..1 the glow is multiplied by, for a piece whose glow must
# stay inside a shape (the frames: inside the card's outer edge). None (the Captain, the celebrations) clips nothing.
GLOW_CLIP = None


def _glow_pass(exr):
    """A second, quick render of only what glows: every glowing material becomes its glow colour as pure emission,
    everything else a holdout (it still hides what is behind it), no world, no bounces; written as linear EXR."""
    s = bpy.context.scene
    glowing = [m for m in bpy.data.materials if "glow" in m]
    if not glowing:
        return False
    for m in bpy.data.materials:
        if not m.use_nodes:
            m.use_nodes = True
        nt = m.node_tree
        g = m.get("glow")
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        if g is not None:
            em = nt.nodes.new("ShaderNodeEmission")
            em.inputs[0].default_value = (g[0], g[1], g[2], 1.0)
            em.inputs[1].default_value = 1.0
            nt.links.new(em.outputs[0], out.inputs["Surface"])
        elif m.name.startswith("haze"):
            pass  # a volume of haze: nothing in the glow pass
        else:
            nt.links.new(nt.nodes.new("ShaderNodeHoldout").outputs[0], out.inputs["Surface"])
    for ob in s.objects:
        if ob.type == "LIGHT":
            ob.hide_render = True
    s.world = None
    s.cycles.samples = 16
    s.cycles.use_denoising = False
    s.cycles.max_bounces = 0
    s.render.film_transparent = True
    st = s.render.image_settings
    st.file_format, st.color_mode, st.color_depth = "OPEN_EXR", "RGBA", "32"
    s.render.filepath = str(exr)
    bpy.ops.render.render(write_still=True)
    return True


def _apply_glow(png, exr):
    """The soft glow, only round what glows (the visor, the chest bolt, a lightning strike), never the whole frame
    (no bloom on gold highlights or fireworks): the glow pass blurred at two spreads and screened over the image. On
    a transparent piece the glow raises the alpha where it falls outside the figure. (Blender 5's compositor needs a
    GPU context, which a headless session lacks, so this is numpy.)"""
    import numpy as np
    import OpenEXR
    from PIL import Image
    from scipy.ndimage import gaussian_filter

    with OpenEXR.File(str(exr), separate_channels=True) as f:
        ch = f.channels()
        key = next(k for k in ch if k.endswith("R"))
        g = np.stack([ch[key[:-1] + c].pixels for c in "RGB"], axis=-1).astype(np.float64)
    g = np.nan_to_num(np.maximum(g, 0.0))
    img = Image.open(png)
    has_alpha = img.mode == "RGBA"
    a = np.asarray(img.convert("RGBA")).astype(np.float64) / 255.0
    h = a.shape[0]
    blur = np.zeros_like(g)
    for share, weight in ((GLOW_NEAR, 0.6), (GLOW_FAR, 0.4)):
        sg = share * h
        blur += weight * np.stack([gaussian_filter(g[..., c], sg) for c in range(3)], axis=-1)
    d = 1.0 - np.exp(-GLOW_GAIN * blur)  # the glow as light on the display, soft-clipped
    if GLOW_CLIP is not None:
        d = d * np.asarray(GLOW_CLIP(h, a.shape[1]), dtype=np.float64)[..., None]
    rgb, al = a[..., :3], a[..., 3:4]
    pre = rgb * al
    pre = 1.0 - (1.0 - pre) * (1.0 - d)
    al2 = np.maximum(al, d.max(axis=-1, keepdims=True)) if has_alpha else al
    rgb2 = np.where(al2 > 1e-6, pre / np.maximum(al2, 1e-6), 0.0)
    out = np.concatenate([np.clip(rgb2, 0, 1), al2], axis=-1)
    im = Image.fromarray((out * 255.0 + 0.5).astype(np.uint8), "RGBA")
    (im if has_alpha else im.convert("RGB")).save(png)


def world(strength=1.0):
    """The dark navy room: a navy base with a soft warm glow up-left and a cool glow right, seen only in reflections
    (so polished metal has something to reflect besides black)."""
    w = bpy.data.worlds.new("studio")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    acc = None
    for direction, power, colour, gain in (
        ((-0.6, -0.5, 0.65), 6.0, "#FFF1DC", 1.6),  # the key's softbox, top left
        ((0.85, 0.35, 0.35), 10.0, "#CFE0FF", 0.9),  # the rim's strip, right and behind
        ((-0.3, -0.9, -0.2), 3.0, "#FFD9B0", 0.25),  # the warm floor bounce, low front
        ((-0.25, -0.9, 0.35), 4.0, "#FFFFFF", 1.1),  # the key's spill on everything facing the camera
    ):
        dot = nt.nodes.new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        dot.inputs[1].default_value = Vector(direction).normalized()
        nt.links.new(tc.outputs["Generated"], dot.inputs[0])
        mx = nt.nodes.new("ShaderNodeMath")
        mx.operation = "MAXIMUM"
        mx.inputs[1].default_value = 0.0
        nt.links.new(dot.outputs["Value"], mx.inputs[0])
        pw = nt.nodes.new("ShaderNodeMath")
        pw.operation = "POWER"
        pw.inputs[1].default_value = power
        nt.links.new(mx.outputs[0], pw.inputs[0])
        sc = nt.nodes.new("ShaderNodeVectorMath")
        sc.operation = "SCALE"
        sc.inputs[0].default_value = tuple(c * gain * strength for c in hexc(colour)[:3])
        nt.links.new(pw.outputs[0], sc.inputs["Scale"])
        if acc is None:
            acc = sc.outputs[0]
        else:
            add = nt.nodes.new("ShaderNodeVectorMath")
            add.operation = "ADD"
            nt.links.new(acc, add.inputs[0])
            nt.links.new(sc.outputs[0], add.inputs[1])
            acc = add.outputs[0]
    base = nt.nodes.new("ShaderNodeVectorMath")
    base.operation = "ADD"
    base.inputs[1].default_value = tuple(c * 0.05 * strength for c in hexc("#1E2640")[:3])
    nt.links.new(acc, base.inputs[0])
    nt.links.new(base.outputs[0], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    return w


def _aim(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def area(name, location, target, energy, size, colour="#FFFFFF", size_y=None):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = energy
    if size_y:
        ld.shape = "RECTANGLE"
        ld.size, ld.size_y = size, size_y
    else:
        ld.size = size
    ld.color = hexc(colour)[:3]
    ob = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = location
    _aim(ob, target)
    return ob


def rig(scale=1.0, target=(0.0, 0.0, 1.0), key=1.0, rim=1.0, fill=1.0):
    """The one rig, framed on `target`, sized by `scale` (the subject's height in Blender units, about 2):
    the key (large, soft, warm white) from the top left and front, the rim (a cool strip) from the right and behind,
    the fill (warm, low, weak) from the front left. Energies scale with the square of the distances."""
    t = Vector(target)
    k = scale * scale
    area("key", t + Vector((-2.6, -3.4, 3.2)) * scale, t, 900 * k * key, 3.4 * scale, "#FFFAF3")
    area("rim", t + Vector((3.0, 2.6, 1.6)) * scale, t, 300 * k * rim, 0.8 * scale, "#CFE0FF", size_y=3.6 * scale)
    area("fill", t + Vector((-1.6, -3.6, -0.6)) * scale, t, 120 * k * fill, 2.6 * scale, "#FFD9B0")


def ortho_box(box, unit, origin=(80.0, 184.0), depth=10.0):
    """The camera rule for app-box pieces: an orthographic camera straight on (-Y looking +Y) over the art box
    (x, y, w, h in art units, y down), `unit` Blender units an art unit, the art point `origin` at the world's
    (0, *, 0). Set the render's aspect to the box's before rendering."""
    x, y, w, h = box
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.ortho_scale = max(w, h) * unit
    cd.clip_end = 100.0
    ob = bpy.data.objects.new("cam", cd)
    bpy.context.scene.collection.objects.link(ob)
    cx, cy = x + w / 2, y + h / 2
    ob.location = ((cx - origin[0]) * unit, -depth, (origin[1] - cy) * unit)
    ob.rotation_euler = (math.radians(90), 0, 0)
    bpy.context.scene.camera = ob
    return ob


def scene_camera(location, target, lens=62.0):
    """The camera rule for scenes that fill their own box (celebrations): a long lens, no depth of field."""
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.clip_end = 200.0
    ob = bpy.data.objects.new("cam", cd)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = location
    _aim(ob, target)
    bpy.context.scene.camera = ob
    return ob


# Optional: a function (linear h x w x 3 or 4 array) -> a PIL image, which develops the raw light itself (the shop art
# build's second pass, shop_kit.develop). None keeps the AgX view and the glow pass below, as everything signed has.
DEVELOP = None


def render(path):
    """Render to `path` (PNG), then add the soft glow round what glows (_glow_pass(), _apply_glow()). The scene is
    spent afterwards (the glow pass rewrites its materials)."""
    import tempfile
    from pathlib import Path

    s = bpy.context.scene
    if DEVELOP:
        import numpy as np
        import OpenEXR

        st = s.render.image_settings
        st.file_format, st.color_mode, st.color_depth = "OPEN_EXR", "RGBA", "32"
        with tempfile.TemporaryDirectory() as tmp:
            exr = Path(tmp) / "raw.exr"
            s.render.filepath = str(exr)
            bpy.ops.render.render(write_still=True)
            with OpenEXR.File(str(exr), separate_channels=True) as f:
                ch = f.channels()
                key = next(k for k in ch if k.endswith("R"))
                raw = np.stack([ch[key[:-1] + c].pixels for c in "RGBA"], axis=-1).astype(np.float32)
        raw = np.nan_to_num(np.maximum(raw, 0.0))
        DEVELOP(raw if s.render.film_transparent else raw[..., :3]).save(path)
        return
    s.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    with tempfile.TemporaryDirectory() as tmp:
        exr = Path(tmp) / "glow.exr"
        if _glow_pass(exr):
            _apply_glow(path, exr)


# ------------------------------------------------------------------------------------------------- materials

_CACHE = {}


def _principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt, nt.nodes["Principled BSDF"]


def _bump(nt, p, kind, scale, strength):
    """A micro-surface: brushed (long thin streaks), sandblast (fine even noise) or wear (soft large noise)."""
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = {"brushed": (scale * 40, scale, scale), "sandblast": (scale,) * 3, "wear": (scale,) * 3}[kind]
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 4.0 if kind != "wear" else 2.0
    nz.inputs["Detail"].default_value = 8.0
    bm = nt.nodes.new("ShaderNodeBump")
    bm.inputs["Strength"].default_value = strength
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bm.inputs["Height"])
    nt.links.new(bm.outputs["Normal"], p.inputs["Normal"])


def metal(kind="gold", finish="polished", name=None, rough=None):
    """A metal from its token stops: base the second stop, tinted edges the first. finish: polished, brushed, matte;
    `rough` overrides the finish's roughness (a mirror polish for the edges that carry the highlights)."""
    key = (kind, finish, name, rough)
    if key in _CACHE:
        return _CACHE[key]
    stops = METALS[kind]
    m, nt, p = _principled(name or f"{kind}.{finish}")
    # The base: halfway between the highlight and base stops (a metal's F0 is brighter than its painted mid-tone).
    hi, mid = hexc(stops[0]), hexc(stops[1])
    p.inputs["Base Color"].default_value = tuple((a + b) / 2 for a, b in zip(hi, mid))
    p.inputs["Metallic"].default_value = 1.0
    p.inputs["Specular Tint"].default_value = hexc(stops[0])
    p.inputs["Roughness"].default_value = rough if rough is not None else {"polished": 0.14, "brushed": 0.27, "matte": 0.42}[finish]
    if finish == "brushed":
        p.inputs["Anisotropic"].default_value = 0.6
        _bump(nt, p, "brushed", 6, 0.035)
    elif finish == "matte":
        _bump(nt, p, "sandblast", 60, 0.03)
    else:
        _bump(nt, p, "wear", 3, 0.012)
    _CACHE[key] = m
    return m


def gold(finish="polished", rough=None):
    """The rendered gold: warm and rich (gold-rich), polished a little finer than the other metals so the edges carry
    strong highlights."""
    return metal("gold-rich", finish, rough=rough if rough is not None else {"polished": 0.1, "brushed": 0.2, "matte": 0.36}[finish])


def suit(name=None, coat=1.0, coat_rough=0.05, spec=0.12):
    """The Captain's suit and helmet: near-black with a slight blue tint under a glossy clear coat, so the highlights
    still draw the limbs' and the helmet's shape. A flat face (a medallion) takes a thinner, softer coat, or it mirrors
    the key as a grey band."""
    key = ("suit", name, coat, coat_rough, spec)
    if key in _CACHE:
        return _CACHE[key]
    m, nt, p = _principled(name or "suit")
    p.inputs["Base Color"].default_value = hexc(SUIT)
    p.inputs["Roughness"].default_value = 0.4
    p.inputs["Specular IOR Level"].default_value = spec
    p.inputs["Sheen Weight"].default_value = 0.04 if spec > 0.05 else 0.0
    p.inputs["Sheen Roughness"].default_value = 0.4
    p.inputs["Sheen Tint"].default_value = hexc("#3A4C86")
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = coat_rough
    _bump(nt, p, "wear", 3, 0.006)
    _CACHE[key] = m
    return m


def _glow(m, colour, strength):
    """Mark a material as glowing: `colour` x `strength` is what it adds to the glow (render())."""
    c = hexc(colour)
    m["glow"] = (c[0] * strength, c[1] * strength, c[2] * strength)


def enamel(colour, rough=0.06, name=None):
    """Hard glossy enamel: the colour under a clear coat (navy enamel, black lacquer with colour INK)."""
    key = ("enamel", colour, rough, name)
    if key in _CACHE:
        return _CACHE[key]
    m, nt, p = _principled(name or f"enamel.{colour}")
    p.inputs["Base Color"].default_value = hexc(colour)
    p.inputs["Roughness"].default_value = 0.4
    p.inputs["Specular IOR Level"].default_value = 0.3
    p.inputs["Coat Weight"].default_value = 0.9
    p.inputs["Coat Roughness"].default_value = rough
    _CACHE[key] = m
    return m


def lacquer(name="lacquer"):
    return enamel(INK, 0.03, name)


def satin(colour=NAVY, name=None):
    """Woven satin (the Captain's suit): a soft sheen, a faint weave, a thin coat; never plastic."""
    key = ("satin", colour, name)
    if key in _CACHE:
        return _CACHE[key]
    m, nt, p = _principled(name or f"satin.{colour}")
    p.inputs["Base Color"].default_value = hexc(colour)
    p.inputs["Roughness"].default_value = 0.46
    p.inputs["Sheen Weight"].default_value = 0.3
    p.inputs["Sheen Roughness"].default_value = 0.4
    p.inputs["Sheen Tint"].default_value = hexc("#5A6A9A")
    p.inputs["Coat Weight"].default_value = 0.15
    p.inputs["Coat Roughness"].default_value = 0.2
    _bump(nt, p, "sandblast", 140, 0.02)
    _CACHE[key] = m
    return m


def glass(colour="#FFFFFF", rough=0.02, name=None):
    """Cut glass: real refraction, a faint tint."""
    key = ("glass", colour, rough, name)
    if key in _CACHE:
        return _CACHE[key]
    m, nt, p = _principled(name or f"glass.{colour}")
    p.inputs["Base Color"].default_value = hexc(colour)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Transmission Weight"].default_value = 1.0
    p.inputs["IOR"].default_value = 1.52
    _CACHE[key] = m
    return m


def emissive(colour, strength=4.0, glass_colour=None, name=None, glow=0.0, base=None, coat=1.0):
    """Light, only where something is a light: a glossy face lit from inside (a visor, a neon tube, a lamp). `glow` >
    0 also gives it a soft glow; `base` makes it a lit metal (the chest bolt: gold with a warm light in it)."""
    key = ("emissive", colour, strength, glass_colour, name, glow, base, coat)
    if key in _CACHE:
        return _CACHE[key]
    m, nt, p = _principled(name or f"light.{colour}.{strength}")
    p.inputs["Base Color"].default_value = hexc(glass_colour or colour)
    p.inputs["Roughness"].default_value = 0.08
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Emission Color"].default_value = hexc(colour)
    p.inputs["Emission Strength"].default_value = strength
    if base:
        stops = METALS[base]
        hi, mid = hexc(stops[0]), hexc(stops[1])
        p.inputs["Base Color"].default_value = tuple((a + b) / 2 for a, b in zip(hi, mid))
        p.inputs["Metallic"].default_value = 1.0
        p.inputs["Coat Weight"].default_value = 0.0
        p.inputs["Roughness"].default_value = 0.1
    if glow:
        _glow(m, colour, glow)
    _CACHE[key] = m
    return m


def pure_light(colour, strength, name=None, glow=0.0, glow_colour=None, see_through=False):
    """Emission alone (a beam of light, a lit trace): no surface. `glow` > 0 also gives it a soft glow;
    `see_through` adds its light over what is inside or behind it (a strike's blue sheath round its white core)."""
    key = ("pure", colour, strength, name, glow, glow_colour, see_through)
    if key in _CACHE:
        return _CACHE[key]
    m = bpy.data.materials.new(name or f"pure.{colour}.{strength}")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = hexc(colour)
    em.inputs[1].default_value = strength
    if see_through:
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        add = nt.nodes.new("ShaderNodeAddShader")
        nt.links.new(em.outputs[0], add.inputs[0])
        nt.links.new(tr.outputs[0], add.inputs[1])
        nt.links.new(add.outputs[0], out.inputs[0])
    else:
        nt.links.new(em.outputs[0], out.inputs[0])
    if glow:
        _glow(m, glow_colour or colour, glow)
    _CACHE[key] = m
    return m


def haze(density=0.04, colour="#FFFFFF", name="haze"):
    """A volume of faint stage haze (beams of light show through it)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Density"].default_value = density
    vol.inputs["Color"].default_value = hexc(colour)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    return m


def reset_cache():
    _CACHE.clear()
