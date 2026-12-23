"""
The 2D render of Captain Joulz: Blender gives, for each pixel, which part it is, which way it faces, where it is and
whether the key light reaches it; the inking and the colour are drawn from those (flat cel tones, a crisp shadow, a
rim light, coloured line work, thicker round the silhouette).
"""
import math
import os
import tempfile

import bpy
import numpy as np
import OpenEXR
from PIL import Image
from scipy import ndimage as ndi

HEX = lambda h: np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], float) / 255

# part prefix -> (material)
MATS = {
    # the man in armour (human.py)
    "cloth": "cloth", "armour": "armour", "heavy": "heavy", "shellhelm": "armour", "skin": "skin", "lip": "lip", "neckseal": "seal", "breather": "rubber",
    # the soldier (hero.py)
    "under": "under", "shoe": "glove", "plate": "plate", "ridge": "plate2", "rib": "plate2", "gorget": "plate2", "trim": "gold", "seam": "ink", "slot": "ink", "inset": "dark", "belt": "gold", "pouch": "plate2", "glove": "glove", "knuckle": "gold",
    "rimvisor": "dark", "rimear": "plate2", "vent": "ink",
    "suit": "navy", "cap": "steel", "captrim": "gold", "knee": "steel", "helmet": "shell", "crest": "gold", "rim": "gold", "visor": "visor",
    "ear": "gold", "earlight": "glow", "bolt": "bolt", "belt": "gold", "buckle": "bolt", "gaunt": "gold", "cuff": "bolt", "hand": "gold",
    "boot": "gold", "bootcuff": "bolt", "sole": "dark", "cape": "cape", "capein": "capein", "capebolt": "emblem", "clasp": "bolt", "collar": "cape",
    "sack": "sack", "sackneck": "sack", "rope": "rope", "bar": "bar", "mask": "mask", "knot": "mask", "strap": "rope", "vine": "vine", "leaf": "leaf", "wall": "stone", "wallcap": "stone",
}
# shadow, base, light, ink
PAL = {
    "cloth": ("#0B0C0F", "#24272C", "#3B4048", "#010102"),
    "armour": ("#08090B", "#1A1D22", "#5E6875", "#020304"),
    "heavy": ("#0F1216", "#2A2F37", "#7D8998", "#020304"),
    "rubber": ("#15191E", "#3C444F", "#808C9B", "#020304"),
    "seal": ("#1A1F26", "#38404A", "#76828F", "#020304"),
    "skin": ("#A3654A", "#D69A72", "#F0C09A", "#3A1A0E"),
    "lip": ("#9C6046", "#C98A6A", "#DBA285", "#4A2214"),
    "under": ("#08090C", "#15181D", "#2C3139", "#020304"),
    "plate": ("#0E1014", "#262A32", "#667080", "#030406"),
    "plate2": ("#0A0B0E", "#1B1E24", "#444B56", "#030406"),
    "glove": ("#090A0D", "#191C21", "#363C45", "#020304"),
    "ink": ("#020304", "#050608", "#0C0E12", "#000000"),
    "navy": ("#0D1840", "#1C3478", "#3259B4", "#060B1F"),
    "steel": ("#1D3678", "#3560B8", "#6FA0EE", "#060B1F"),
    "shell": ("#0D0F13", "#23272E", "#66707F", "#020304"),
    "gold": ("#D07F12", "#FFBE2E", "#FFE58C", "#4A2306"),
    "bolt": ("#EBA41E", "#FFDB56", "#FFF6C4", "#4A2306"),
    "cape": ("#CF7510", "#FFB521", "#FFDC6E", "#4A2306"),
    "capein": ("#DD8E17", "#F0A622", "#FFCB55", "#4A2306"),
    "emblem": ("#09090B", "#151619", "#33353B", "#020203"),
    "visor": ("#0FA6D6", "#2BE4FF", "#C9FBFF", "#04243A"),
    "glow": ("#17B4E0", "#4DEBFF", "#D8FDFF", "#04243A"),
    "dark": ("#07080A", "#121418", "#282C34", "#020304"),
    "sack": ("#7B4A22", "#B97A3E", "#E2AE6B", "#2C1606"),
    "rope": ("#8A5A22", "#D9A552", "#F6D592", "#2C1606"),
    "bar": ("#D98A0C", "#FFC928", "#FFE27A", "#4A2306"),
    "mask": ("#05070F", "#10152A", "#2B355C", "#02030A"),
    "vine": ("#2B6B2A", "#57A83C", "#9CDC62", "#0E2A12"),
    "leaf": ("#2F7A2E", "#62B944", "#AEE676", "#0E2A12"),
    "stone": ("#2A3358", "#46527F", "#6877A8", "#0B1026"),
}
PAL = {k: tuple(HEX(c) for c in v) for k, v in PAL.items()}


def mat_of(part):
    key = part
    while key and key not in MATS:
        key = key[:-1]
    return MATS[key]


def to_scene(parts):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = bpy.data.materials.new("w")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    b.inputs["Roughness"].default_value = 1
    b.inputs["Specular IOR Level"].default_value = 0
    names = []
    for i, (n, part) in enumerate(parts.items()):
        v, f = part
        me = bpy.data.meshes.new(n)
        me.from_pydata(v.tolist(), [], f.tolist())
        me.shade_smooth()
        if getattr(part, "n", None) is not None:
            me.normals_split_custom_set_from_vertices(part.n.tolist())
        me.materials.append(m)
        ob = bpy.data.objects.new(n, me)
        ob.pass_index = i + 1
        bpy.context.collection.objects.link(ob)
        names.append(n)
    return names


def gbuffer(eye_dir, up, centre, w, h, px, light):
    """An orthographic view w × h units at px pixels a unit; `light` points from him to the lamp."""
    sc = bpy.context.scene
    from mathutils import Matrix

    z = np.asarray(eye_dir, float)
    z /= np.linalg.norm(z)
    x = np.cross(up, z)
    x /= np.linalg.norm(x)
    y = np.cross(z, x)
    cam = bpy.data.cameras.new("c")
    cam.type = "ORTHO"
    cam.ortho_scale = max(w, h)
    cam.clip_end = 100
    co = bpy.data.objects.new("c", cam)
    M = np.eye(4)
    M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, z, np.asarray(centre) + z * 20
    co.matrix_world = Matrix(M.tolist())
    sc.collection.objects.link(co)
    sc.camera = co
    su = bpy.data.lights.new("s", "SUN")
    su.energy = math.pi
    su.angle = 0
    so = bpy.data.objects.new("s", su)
    lz = np.asarray(light, float)
    lz /= np.linalg.norm(lz)
    lx = np.cross((0, 0.01, 1), lz)
    lx /= np.linalg.norm(lx)
    M = np.eye(4)
    M[:3, 0], M[:3, 1], M[:3, 2] = lx, np.cross(lz, lx), lz
    so.matrix_world = Matrix(M.tolist())
    sc.collection.objects.link(so)
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 1
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.cycles.pixel_filter_type = "BOX"
    sc.cycles.filter_width = 0.01
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = int(w * px), int(h * px)
    vl = sc.view_layers[0]
    vl.use_pass_normal = vl.use_pass_position = vl.use_pass_object_index = True
    im = sc.render.image_settings
    if hasattr(im, "media_type"):
        im.media_type = "MULTI_LAYER_IMAGE"
    im.file_format = "OPEN_EXR_MULTILAYER"
    im.color_depth = "32"
    path = os.path.join(tempfile.gettempdir(), f"g{os.getpid()}.exr")
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    f = OpenEXR.File(path, separate_channels=True)
    ch = {k: c.pixels for p in f.parts for k, c in p.channels.items()}
    os.remove(path)

    def get(name, comps):
        out = []
        for c in comps:
            k = [q for q in ch if q.endswith(f"{name}.{c}")]
            out.append(ch[k[0]])
        return np.stack(out, -1)

    return {
        "lit": get("Combined", "R")[..., 0],
        "n": get("Normal", "XYZ"),
        "p": get("Position", "XYZ"),
        "id": np.rint(get("Object Index", "X")[..., 0]).astype(int),
        "cam": (x, y, z),
        "light": lz,
    }


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def behind(c, P, z, J):
    """A faint face behind the glass: each line of sight carries on to his head, where the brows, eyes and nose are drawn."""
    t = np.zeros(len(P))
    for _ in range(28):
        t += np.clip(J["face"](P - z * t[:, None]), -0.01, 0.03) * 0.9
    q = (P - z * t[:, None] - J["hed"]) @ J["Rh"]
    y, h = np.abs(q[:, 1]), q[:, 2]
    seen = smooth(0.16, 0.10, t)
    skin = smooth(0.020, 0.075, q[:, 0])
    brow = smooth(0.0062, 0.0044, np.abs(h - (0.0190 + 0.26 * np.minimum(y - 0.010, 0.034) - 0.40 * np.maximum(y - 0.044, 0))) + 0.06 * np.maximum(y - 0.030, 0)) * smooth(0.008, 0.012, y) * smooth(0.060, 0.054, y)
    e = (y - 0.0325) / 0.0150
    lid = 0.0036 * (1 - e * e) + 0.0010 * e
    low = -0.0036 * (1 - e * e)
    eye = smooth(-0.0006, 0.0006, np.minimum(lid - (h - 0.0075), (h - 0.0075) - low)) * (np.abs(e) < 1)
    lash = smooth(0.0022, 0.0010, np.abs(h - 0.0075 - lid)) * smooth(1.12, 1.0, np.abs(e))
    iris = smooth(0.0046, 0.0036, np.hypot(y - 0.0320, h - 0.0074)) * eye
    socket = np.exp(-(((y - 0.030) / 0.020) ** 2) - ((h - 0.013) / 0.011) ** 2)
    nose = np.exp(-(((y - 0.0125 - 0.10 * np.maximum(-h, 0)) / 0.0045) ** 2)) * smooth(0.016, 0.0, h) * smooth(-0.040, -0.024, h) * 0.8 + np.exp(-((h + 0.0385) / 0.004) ** 2 - (y / 0.014) ** 2)
    deep = HEX("#0878A8")
    k = (np.maximum(1 - skin, 1 - seen) * 0.45)[:, None]  # past the edge of his face
    c = c * (1 - k) + deep * k
    for k, o, tone in ((socket, 0.40, deep), (nose, 0.38, deep), (eye, 0.42, HEX("#E6FEFF")), (brow, 0.50, HEX("#075E86")), (lash, 0.56, HEX("#064C6E")), (iris, 0.60, HEX("#064C6E"))):
        k = (k * seen * o * 0.85)[:, None]
        c = c * (1 - k) + tone * k
    return c


def shade(g, names, px, J, look=None):
    """The drawing. look: rim colour / direction, a shadow tint, ink weight (units)."""
    L = {"rim": "#DCE8F4", "rimdir": (-0.75, 0.66), "rimw": 0.017, "ink": 0.0105, "inner": 0.0050, "tint": None, "tintk": 0.0, "bounce": None, "light": 1.0, "rimk": 0.95, "rim2": 0.42, "glow": 1.0}
    L.update(look or {})
    idm, N, P = g["id"], g["n"], g["p"]
    x, y, z = g["cam"]
    H, W = idm.shape
    on = idm > 0
    ndl = N @ g["light"]
    vis = np.where(ndl > 0.02, g["lit"] / np.maximum(ndl, 0.02), 0) > 0.5
    nx, ny, nz = N @ x, N @ y, N @ z
    col = np.zeros((H, W, 3))
    ink = np.zeros((H, W, 3))
    grp = np.zeros((H, W), int)
    mats = sorted(set(mat_of(n) for n in names))
    Rh, hc = J["Rh"], J["hed"]
    for i, n in enumerate(names):
        m = idm == i + 1
        if not m.any():
            continue
        mt = mat_of(n)
        sh, ba, li, ik_ = PAL[mt]
        d, v = ndl[m], vis[m]
        lit = smooth(0.10, 0.16, d) * v
        gold = mt in ("gold", "bolt", "cape", "bar")
        hi_at = {"navy": 0.86, "under": 0.90, "cape": 0.90, "sack": 0.88, "capein": 0.95, "cloth": 0.88, "skin": 0.90, "armour": 0.86, "seal": 0.84, "rubber": 0.80}.get(mt, 0.80)
        hi = smooth(hi_at, hi_at + 0.03, d) * v
        c = sh * (1 - lit)[:, None] + ba * lit[:, None]
        # a soft turn inside each tone keeps it from going flat
        c = c * (0.90 + 0.13 * np.clip(d, -0.4, 1) + 0.03 * ny[m])[:, None]
        if mt not in ("visor", "glow"):
            c = c * (1 - hi)[:, None] + li * hi[:, None]
        if mt in ("shell", "gold", "bolt", "steel", "plate"):  # a small hard glint
            h = g["light"] + z
            h = h / np.linalg.norm(h)
            s = N[m] @ h
            t0 = 0.985 if mt == "shell" else 0.988 if mt == "armour" else 0.965
            k = smooth(t0, t0 + 0.006, s) * v * (0.95 if mt not in ("steel", "plate", "armour", "heavy") else 0.6)
            c = c * (1 - k)[:, None] + np.array([1, 1, 1.0]) * k[:, None]
        if mt in ("gold", "cape", "bolt"):  # warm bounce in the shade, by the lower edge
            k = smooth(-0.35, -0.65, ny[m]) * (1 - lit) * 0.55
            c = c * (1 - k)[:, None] + HEX("#FF9A2E") * k[:, None]
        if mt == "visor":
            q = (P[m] - hc) @ Rh
            az = np.degrees(np.arctan2(q[:, 1], q[:, 0]))
            el = np.degrees(np.arctan2(q[:, 2], np.hypot(q[:, 0], q[:, 1])))
            t = smooth(-24, 20, el)
            t = 0.35 + 0.65 * smooth(26, 2, np.abs(el + 2)) * smooth(95, 30, np.abs(az))  # lit from inside: hottest along the middle
            c = HEX("#0FA9E8") * (1 - t)[:, None] + HEX("#7DF6FF") * t[:, None]
            vz = J.get("visor") or {"face": False, "glare": ((-34, -17, 0.92), (-12, -7, 0.70)), "hi": 9}
            if vz["face"]:
                c = behind(c, P[m], z, J)
            k = smooth(vz["hi"], vz["hi"] + 0.8, el - 0.10 * np.abs(az))
            c = c * (1 - 0.70 * k)[:, None] + HEX("#D9FDFF") * 0.70 * k[:, None]
            s = az + el * 0.75
            for a, b, o in vz["glare"]:  # the streaks of light across the glass
                k = smooth(a, a + 0.8, s) * smooth(b + 0.8, b, s) * o
                c = c * (1 - k)[:, None] + k[:, None]
        if mt == "visor" and vz.get("gold"):  # gold glass: a mirror, the sky in its upper half, the ground in its lower
            r = N[m] * (2 * nz[m])[:, None] - z
            e = r @ y + 0.16 * (r @ x)
            stops = np.array([-1.0, -0.62, -0.30, -0.10, -0.07, 0.10, 0.42, 0.75, 1.0])
            tones = np.array([HEX(t) for t in ("#5A2204", "#8E3F06", "#C8690C", "#F09A18", "#FFC43A", "#FFB01E", "#FFCF52", "#FFE99A", "#FFF7D6")])
            c = np.stack([np.interp(e, stops, tones[:, k]) for k in range(3)], -1)
            s = az + el * 0.75
            for a, b, o in vz["glare"]:
                k = (smooth(a, a + 0.8, s) * smooth(b + 0.8, b, s) * o)[:, None]
                c = c * (1 - k) + HEX("#FFF6D2") * k
        if mt == "seal":  # each ring of the neck seal is lit above and dark below, in the shade too
            c = c * (0.62 + 0.62 * smooth(-0.55, 0.55, ny[m]))[:, None]
        if mt == "glow":
            c = np.broadcast_to(HEX("#5CF0FF"), c.shape)
        if n.startswith("bolt"):  # it gives light: no shade falls on it
            f = ndi.distance_transform_edt(m)[m] / px
            k = smooth(0.004, 0.022, f)
            c = HEX("#FFB414") * (1 - k)[:, None] + HEX("#FFF3B4") * k[:, None]
        if mt in ("cape", "capein"):
            fold = ndl[m]
            k = smooth(0.62, 0.50, fold) * lit * 0.55
            c = c * (1 - k)[:, None] + (sh * 0.35 + ba * 0.65) * np.array([1.0, 0.93, 0.8]) * k[:, None]
        col[m] = c
        ink[m] = ik_
        grp[m] = mats.index(mt) + 1

    # the plates' edges catch the light: a bright line where the surface turns sharply outward
    arm_ = np.isin(idm, [i + 1 for i, n in enumerate(names) if mat_of(n) in ("plate", "plate2", "armour", "heavy")])
    if arm_.any():
        gx = ndi.gaussian_filter(nx, 2.4 * px / 1200)
        gy = ndi.gaussian_filter(ny, 2.4 * px / 1200)
        turn = (np.gradient(gx, axis=1) - np.gradient(gy, axis=0)) * px
        k = (smooth(26, 44, turn) * arm_ * (0.35 + 0.65 * smooth(-0.1, 0.4, ndl)) * 0.75)[..., None]
        k[idm == (names.index("armourjaw") + 1 if "armourjaw" in names else -1)] *= 0.75
        k *= (ndi.maximum_filter(idm, 5) == ndi.minimum_filter(idm, 5))[..., None]  # never along a part's outline
        col = col * (1 - k) + HEX("#C3CEDB") * k

    # the far side of him sits back a tone
    dep = np.where(on, P @ z, 0)
    far = smooth(0.10, 0.30, L.get("farat", 0.0) + (J["pel"] @ z) - dep) * L.get("far", 0.62)
    far = np.where(np.isin(idm, [i + 1 for i, n in enumerate(names) if n.startswith(("cape", "capein", "capebolt", "vis"))]), far * 0.3, far)
    warm = np.isin(idm, [i + 1 for i, n in enumerate(names) if mat_of(n) in ("gold", "bolt", "cape", "capein", "sack", "rope", "bar")])
    farcol = np.where(warm[..., None], col * np.array([0.72, 0.52, 0.38]), col * 0.62 + HEX("#1A1E26") * 0.12)
    col = col * (1 - far[..., None]) + farcol * far[..., None]
    if L["bounce"]:  # light coming up from the ground / the world
        k = (smooth(-0.15, -0.75, ny) * 0.45 * on)[..., None]
        col = col * (1 - k) + HEX(L["bounce"]) * k
    if L["tint"]:
        k = L["tintk"] * on[..., None]
        col = col * (1 - k) + (col * HEX(L["tint"]) * 1.25) * k
    col = col * np.where(warm, 1.0, L["light"])[..., None]  # the gold keeps its own tone

    # the rim: the silhouette's band on the light's side, of a constant width, as an illustrator draws it
    dx, dy = L["rimdir"]
    r = L["rimw"] * px
    solid = ndi.binary_dilation(on, iterations=1)
    sh = ndi.shift(solid.astype(np.float32), (-dy * -1 * -r, -dx * r), order=1)  # moved away from the rim side
    # (rows run down: the rim side is up for +dy)
    sh = ndi.shift(solid.astype(np.float32), (dy * r, -dx * r), order=1)
    band = on & (sh < 0.5)
    fac = smooth(0.05, 0.35, nx * dx + ny * dy)
    k = ndi.gaussian_filter(band.astype(np.float32), 0.8) * fac * L["rimk"] * on
    k = np.where(np.isin(idm, [i + 1 for i, n in enumerate(names) if mat_of(n) in ("visor", "glow")]), k * 0.3, k)[..., None]
    col = col * (1 - k) + HEX(L["rim"]) * k

    # a thinner, dimmer rim down the other side, so black armour keeps its shape on a dark ground
    if L["rim2"]:
        q = r * 0.62
        sh = ndi.shift(solid.astype(np.float32), (dy * 0.25 * q, dx * 1.25 * q), order=1)
        k = ndi.gaussian_filter((on & (sh < 0.5)).astype(np.float32), 0.8) * smooth(0.05, 0.35, nx * -dx) * L["rim2"] * on
        k = np.where(np.isin(idm, [i + 1 for i, n in enumerate(names) if mat_of(n) in ("visor", "glow", "bolt")]), 0, k)[..., None]
        col = col * (1 - k) + HEX("#9FB4CC") * k

    # the line work
    dep = P @ z
    dep = np.where(on, dep, -9)

    def edge(a, thr):
        e = np.zeros((H, W), bool)
        d0 = np.abs(np.diff(a, axis=0)) > thr
        d1 = np.abs(np.diff(a, axis=1)) > thr
        e[:-1] |= d0
        e[:, :-1] |= d1
        return e

    # a seam is part of its plate: no line round it
    whole = idm.copy()
    for i, n in enumerate(names):
        if n.startswith("seam_"):
            whole[idm == i + 1] = names.index(n.split("_")[1]) + 1
        if n.startswith(("lip", "slotmouth")):  # nor round his mouth
            whole[idm == i + 1] = names.index("skin") + 1
    e_id = edge(whole, 0)
    slope = 1.2 / px * 6
    e_dep = edge(dep, 0.030 + slope)
    e_nrm = np.zeros((H, W), bool)
    for ax in (0, 1):  # creases (fingers, folds): facing changes sharply between neighbours
        dd = (np.take(N, range(1, N.shape[ax]), ax) * np.take(N, range(0, N.shape[ax] - 1), ax)).sum(-1) < 0.80
        if ax == 0:
            e_nrm[:-1] |= dd
        else:
            e_nrm[:, :-1] |= dd
    fold = [i + 1 for i, n in enumerate(names) if n.startswith(("hand", "glove", "cape", "suit", "under", "cloth", "neckseal", "skin", "shoe", "sack", "leaf"))]
    e_nrm &= np.isin(idm, fold)

    def clean(e, least):
        lab, k = ndi.label(ndi.binary_dilation(e, iterations=2))
        if not k:
            return e
        size = ndi.sum(e, lab, range(1, k + 1))
        return e & np.isin(lab, 1 + np.flatnonzero(size > least))

    e_dep = clean(e_dep & ~ndi.binary_dilation(e_id, iterations=3), 0.045 * px) | (e_dep & e_id)
    e_nrm = clean(e_nrm, 0.030 * px)
    soft_ids = [i + 1 for i, n in enumerate(names) if n.startswith(("earlight", "capebolt", "captrim", "cuff", "bootcuff", "buckle", "clasp"))]
    outer = ndi.distance_transform_edt(on)
    ro, ri = L["ink"] * px, L["inner"] * px
    din = ndi.distance_transform_edt(~(e_id | e_dep | e_nrm))
    aa = lambda dist, r_: np.clip(r_ - dist + 0.5, 0, 1)
    k_in = aa(din, np.where(np.isin(idm, soft_ids), ri * 0.75, ri)) * on
    # coloured lines inside, dark round the outside
    fine_ = np.isin(idm, [i + 1 for i, n in enumerate(names) if n.startswith(("vent", "armourvalve", "armourport", "armourboss", "trimboss", "trimport", "trimridge", "trimbrow", "trimkeel", "trimtemple", "earlightbolt", "earlighttemple", "earlightcheek", "armourear", "armourchin", "neckseal", "armourneck"))])  # the helmets' small parts
    k_in = np.where(ndi.binary_dilation(fine_, iterations=max(1, int(ri))), aa(din, ri * 0.45) * on, k_in)
    dark = ink
    col = col * (1 - k_in[..., None]) + dark * k_in[..., None]
    dist_out = ndi.distance_transform_edt(~on)
    k_out = aa(dist_out, ro) * ~on
    k_edge = aa(outer, ri * 0.7) * on
    col = col * (1 - k_edge[..., None]) + dark * k_edge[..., None]
    o = HEX(L.get("inkcol", "#030405"))
    a = np.where(on, 1.0, k_out)
    col = np.where(on[..., None], col, o)
    col = np.clip(col, 0, 1)
    # the light the visor and the bolt give: over him, and out into the air round him
    pm = col * a[..., None]
    for pre, tone, amount in (("visor", "#FFAE22" if (J.get("visor") or {}).get("gold") else "#22D6FF", (J.get("visor") or {}).get("glow", 1.0)), ("earlight", "#22D6FF", 0.8), ("bolt", "#FFB21E", 1.0)):
        m = np.isin(idm, [i + 1 for i, n in enumerate(names) if n.startswith(pre)])
        if not m.any() or not L["glow"]:
            continue
        g_ = sum(w * ndi.gaussian_filter(m.astype(np.float32), s_ * px, truncate=3) for s_, w in ((0.010, 0.42), (0.030, 0.55), (0.075, 0.55)))
        g_ = np.clip(g_ * amount * L["glow"], 0, 0.88) * np.where(m, 0.12, 1.0)
        t = HEX(tone)
        pm = 1 - (1 - pm) * (1 - g_[..., None] * t)
        a = 1 - (1 - a) * (1 - g_)
    return np.dstack([np.clip(pm / np.maximum(a, 1e-4)[..., None], 0, 1), a])


def downsample(img, ss):
    H, W = img.shape[0] // ss * ss, img.shape[1] // ss * ss
    im = img[:H, :W]
    pm = im[..., :3] * im[..., 3:]
    f = lambda a: a.reshape(H // ss, ss, W // ss, ss, -1).mean((1, 3))
    a = f(im[..., 3:])
    c = f(pm) / np.maximum(a, 1e-6)
    out = np.dstack([c, a])
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")


def draw(parts, J, yaw=30, elev=6, centre=None, w=None, h=None, px=330, ss=3, light=(-0.42, -0.80, 0.80), look=None, roll=0.0):
    """yaw: how far the camera comes round from his right side towards his front. light is in the view's axes (right, away, up)."""
    a, e = math.radians(yaw), math.radians(elev)
    eye = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])
    names = to_scene(parts)
    right = np.array([math.cos(a), math.sin(a), 0])
    upv = np.cross(eye, right)
    lw = right * light[0] - eye * light[1] + upv * light[2]
    up = np.array([0, 0, 1.0]) if abs(elev) < 80 else np.array([math.cos(a + math.pi / 2), math.sin(a + math.pi / 2), 0.0])
    if roll:
        up = upv * math.cos(math.radians(roll)) + right * math.sin(math.radians(roll))
    if centre is None:  # frame him: every part, with room for the line round him
        A = np.concatenate([v[::7] for v, _ in parts.values()])
        r_ = np.cross(up, eye)
        r_ /= np.linalg.norm(r_)
        u_ = np.cross(eye, r_)
        a0, a1, b0, b1 = (A @ r_).min(), (A @ r_).max(), (A @ u_).min(), (A @ u_).max()
        w, h = a1 - a0 + 0.24, b1 - b0 + 0.24
        centre = r_ * (a0 + a1) / 2 + u_ * (b0 + b1) / 2
    draw.frame = (centre, w, h)
    g = gbuffer(eye, up, centre, w, h, px * ss, lw)
    for i, (n, part) in enumerate(parts.items()):  # the hard armour: its normal pixel by pixel, from the field itself
        if getattr(part, "f", None) is None or n.startswith(("under", "glove", "shoe", "sole", "collar")):
            continue
        m = g["id"] == i + 1
        if m.any():
            v = g["p"][m].astype(np.float64)
            slope = lambda v: np.stack([part.f(v + e_) - part.f(v - e_) for e_ in np.eye(3) * 0.0010], -1) / 0.0020
            d = slope(v)
            v = v - d * np.clip(part.f(v), -0.004, 0.004)[:, None] / ((d**2).sum(1, keepdims=True) + 1e-6)  # the mesh cuts corners: back onto the true surface
            d = slope(v)
            g["n"][m] = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9)
    return downsample(shade(g, names, px * ss, J, look), ss)
