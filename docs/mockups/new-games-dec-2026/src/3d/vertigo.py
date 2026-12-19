"""Vertigo (Action), round 3: the floating course in a dusk sky, rendered in Blender (Cycles).

A small craft (the Dart) runs forward on its own down a course of modular track pieces hung above a sea of clouds: lit
decks, glass bridges, crumbling tiles, sliding platforms and the finish gate. A chase camera sits behind the Dart and
banks into the turns. In the app the 3D engine draws these same models live with three.js (docs/three-engine.md); these
stills stand for that.

The course is the page's own course (src/pages/vertigo.js buildCourse, ported line for line with the same seeded PRNG),
so the reveal map on the page and these renders show the same pieces, tiles and gems.

    /tmp/.../bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/vertigo.py [--states start,win] [--sizes 375x667] [--draft]
    /tmp/.../bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/vertigo.py --clip [--draft]
Deterministic: no random module; every scatter comes from the seeded PRNG below.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Matrix, Quaternion, Vector  # noqa: E402

import common as K  # noqa: E402

GAME = "vertigo"
# the field's CSS size at each phone size (header 52, field padding 8, control band 88): the page picks the still by size
SIZES = {"375x667": (359, 511), "390x844": (374, 688)}
CLIP_SIZE = (374, 688)
# camera numbers (also in the page's header comment): back 2.0, up 0.9, look 3.4 ahead; vertical field of view 70 deg
CAM = {"back": 2.0, "up": 0.9, "ahead": 3.4, "look": 0.1, "lens": 17.0, "sensor": 24.0}

LV = {
    "easy": dict(name="Easy", v=2.6, hw=1.35, bw=0.62, k=0.1, weak=0.18, cols=3, A=0, code="S5 D5 L8 D5 G1.1 D5 R8 D4 B5 D5 G1.1 D5^ L8 D5 T5 D5 R7 D4 F12", seed=5),
    "normal": dict(name="Normal", v=3.2, hw=1.0, bw=0.46, k=0.14, weak=0.34, cols=3, A=0.55, code="S5 D4 L7 D4 G1.5 D3 T6 D3 R6 D3 BR5 D4^ G1.6 D3 L6 T5 D3 M2.4 D3 R6 B5 D4 G1.5 D1.2 T5 D4 F12", seed=9),
    "hard": dict(name="Hard", v=3.9, hw=0.85, bw=0.4, k=0.17, weak=0.4, cols=3, A=0.6, code="S5 D4 BL6 D2 M2.6 D3 TR6 G1.7 D3 BR6 M2.6 D3 L6 T6 G1.7 BL6 D3 F12", seed=14),
    "expert": dict(name="Expert", v=4.6, hw=0.72, bw=0.34, k=0.2, weak=0.46, cols=3, A=0.62, code="S5 D3 TL6 G1.9 BR6 M2.8 TL5 G1.9 BR6 M2.8 TR6 G2 BL6 D3 F12", seed=21),
}
KIND = {"S": "start", "D": "deck", "L": "deck", "R": "deck", "B": "glass", "BL": "glass", "BR": "glass", "T": "tiles", "TL": "tiles", "TR": "tiles", "G": "gap", "M": "mover", "F": "finish"}


def clamp(v, a, b):
    return max(a, min(b, v))


def lerp(a, b, x):
    return a + (b - a) * clamp(x, 0, 1)


def smooth(x):
    c = clamp(x, 0, 1)
    return c * c * (3 - 2 * c)


def keys(kk, t):
    if t <= kk[0][0]:
        return kk[0][1]
    for i in range(1, len(kk)):
        if t <= kk[i][0]:
            return lerp(kk[i - 1][1], kk[i][1], smooth((t - kk[i - 1][0]) / (kk[i][0] - kk[i - 1][0])))
    return kk[-1][1]


def rng(seed):
    """The kit's mulberry32, in unsigned 32-bit arithmetic: the same numbers as the page."""
    st = [seed & 0xFFFFFFFF]
    M = 0xFFFFFFFF

    def imul(a, b):
        return (a * b) & M

    def nxt():
        a = (st[0] + 0x6D2B79F5) & M
        st[0] = a
        x = imul(a ^ (a >> 15), 1 | a)
        x = ((x + imul(x ^ (x >> 7), 61 | x)) & M) ^ x
        return ((x ^ (x >> 14)) & M) / 4294967296

    return nxt


class Course:
    """buildCourse from the page, ported: pieces along the distance s, laid out from a bending heading."""

    def __init__(self, L):
        import re
        self.L = L
        R = rng(L["seed"])
        pieces, s0, nb = [], -5.0, 0
        for tok in L["code"].split(" "):
            m = re.match(r"^([A-Z]+)([\d.]+)(\^?)$", tok)
            code, ln = m.group(1), float(m.group(2))
            kind = KIND[code]
            if code == "L":
                turn = -1
            elif code == "R":
                turn = 1
            elif len(code) > 1 and code.endswith("L"):
                turn = -1
            elif len(code) > 1 and code.endswith("R"):
                turn = 1
            else:
                turn = 0
            hw = L["bw"] if kind == "glass" else L["hw"] * 1.5 if kind == "start" else 2.1 if kind == "finish" else L["hw"]
            p = dict(kind=kind, s1=s0, s2=s0 + ln, len=ln, hw=hw, k=turn * L["k"], turn=turn, i=len(pieces), boost=0)
            if m.group(3):
                p["boost"] = -1 if nb % 2 else 1
                nb += 1
            if kind == "tiles":
                p["rows"], p["safe"] = [], []
                n = round(ln / 0.8)
                safe = 1
                for r in range(n):
                    if r > 0 and R() < 0.5:
                        safe = clamp(safe + (-1 if R() < 0.5 else 1), 0, L["cols"] - 1)
                    row = []
                    for c in range(L["cols"]):
                        row.append(c != safe and R() < L["weak"] + (0.25 if r > 1 else 0))
                    p["rows"].append(row)
                    p["safe"].append(safe)
            if kind == "mover":
                p["ph"] = R() * 6.28
                p["A"] = L["A"] * L["hw"]
            pieces.append(p)
            s0 += ln
        self.pieces = pieces
        self.fin = pieces[-1]
        DS, S0 = 0.05, -8.0
        n = math.ceil((self.fin["s2"] + 16 - S0) / DS)
        X, Z, TH, E = [0.0] * n, [0.0] * n, [0.0] * n, [0.0] * n
        x = z = th = e = 0.0
        z = S0
        for i in range(n):
            s = S0 + i * DS
            p = self.piece_at(s)
            X[i], Z[i], TH[i], E[i] = x, z, th, e
            k = 0 if s > self.fin["s2"] else p["k"]
            th += k * DS
            x += math.sin(th) * DS
            z += math.cos(th) * DS
            if p["kind"] in ("gap", "mover"):
                de = -0.13 / p["len"]
            elif p["kind"] in ("finish", "start"):
                de = 0
            else:
                de = -0.012
            e += de * DS
        self._arr = dict(X=X, Z=Z, TH=TH, E=E)
        self.S0, self.DS, self.n = S0, DS, n
        gems = []
        for p in pieces:
            if p["kind"] in ("gap", "mover"):
                for o, hh in ((-0.45, 0.42), (0, 0.72), (0.45, 0.42)):
                    gems.append(dict(s=(p["s1"] + p["s2"]) / 2 + o * p["len"], u=0, h=hh, air=True))
            if p["turn"]:
                for f in (0.32, 0.5, 0.68):
                    gems.append(dict(s=lerp(p["s1"], p["s2"], f), u=p["turn"] * p["hw"] * 0.55, h=0, air=False))
            if p["boost"]:
                for f in (0.35, 0.7):
                    gems.append(dict(s=lerp(p["s1"], p["s2"], f), u=p["boost"] * p["hw"] * 0.8, h=0, air=False))
        self.gems = gems

    def piece_at(self, s):
        for p in reversed(self.pieces):
            if p["s1"] <= s:
                return p
        return self.pieces[0]

    def at(self, key, s):
        a = self._arr[key]
        f = clamp((s - self.S0) / self.DS, 0, self.n - 1.001)
        i = int(math.floor(f))
        return a[i] + (a[i + 1] - a[i]) * (f - i)

    def pt(self, s, u=0.0, lift=0.0):
        th = self.at("TH", s)
        return Vector((self.at("X", s) + u * math.cos(th), self.at("Z", s) - u * math.sin(th), self.at("E", s) + lift))

    def fwd(self, s):
        th = self.at("TH", s)
        return Vector((math.sin(th), math.cos(th), 0))

    def first(self, kind, frm=0, turn=None, nth=0):
        out = [p for p in self.pieces if p["kind"] == kind and p["s1"] >= frm and (turn is None or p["turn"] == turn)]
        return out[nth]


COURSES = {}


def course(lv):
    if lv not in COURSES:
        COURSES[lv] = Course(LV[lv])
    return COURSES[lv]


# ───────── materials: everything fades into the warm haze with distance (aerial perspective) ─────────
HAZE = (0.9, 0.3, 0.2)


def haze(m, near=10.0, far=120.0, top=0.8, col=HAZE, strength=1.0):
    nt = m.node_tree
    out = nt.nodes["Material Output"]
    src = out.inputs["Surface"].links[0].from_socket
    cam = nt.nodes.new("ShaderNodeCameraData")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = near
    mr.inputs["From Max"].default_value = far
    mr.inputs["To Max"].default_value = top
    nt.links.new(cam.outputs["View Distance"], mr.inputs["Value"])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*col, 1)
    em.inputs["Strength"].default_value = strength
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mr.outputs["Result"], mix.inputs["Fac"])
    nt.links.new(src, mix.inputs[1])
    nt.links.new(em.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return m


def hmat(name, **kw):
    return haze(K.mat(name, **kw))


def deck_mat(name, c1, c2, mortar, rough=0.42, glow=None):
    """Brushed deck panels: a brick pattern on the loft's UVs (across, along)."""
    m = K.mat(name, color=c1, rough=rough, metal=0.55, coat=0.4)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    uv = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.inputs["Color1"].default_value = (*c1, 1)
    br.inputs["Color2"].default_value = (*c2, 1)
    br.inputs["Mortar"].default_value = (*mortar, 1)
    br.inputs["Scale"].default_value = 2.0
    br.inputs["Mortar Size"].default_value = 0.018
    br.inputs["Brick Width"].default_value = 0.66
    br.inputs["Row Height"].default_value = 0.5
    br.offset = 0.5
    nt.links.new(uv.outputs["UV"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    if glow:
        # the seams glow faintly
        inv = nt.nodes.new("ShaderNodeMath")
        inv.operation = "MULTIPLY"
        inv.inputs[1].default_value = glow[1]
        nt.links.new(br.outputs["Fac"], inv.inputs[0])
        b.inputs["Emission Color"].default_value = (*glow[0], 1)
        nt.links.new(inv.outputs["Value"], b.inputs["Emission Strength"])
    return haze(m)


def crack_mat(name):
    """Weak tiles: dark maroon stone with glowing amber cracks (a Voronoi edge mask on the UVs)."""
    m = K.mat(name, color=(0.16, 0.035, 0.05), rough=0.6)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    uv = nt.nodes.new("ShaderNodeTexCoord")
    vo = nt.nodes.new("ShaderNodeTexVoronoi")
    vo.feature = "DISTANCE_TO_EDGE"
    vo.inputs["Scale"].default_value = 4.5
    nt.links.new(uv.outputs["UV"], vo.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.05
    mr.inputs["From Max"].default_value = 0.0
    mr.inputs["To Max"].default_value = 9.0
    nt.links.new(vo.outputs["Distance"], mr.inputs["Value"])
    b.inputs["Emission Color"].default_value = (1.0, 0.45, 0.08, 1)
    nt.links.new(mr.outputs["Result"], b.inputs["Emission Strength"])
    return haze(m)


def trail_mat(name, col, strength):
    """A ribbon that fades from the Dart (v = 1) to nothing (v = 0)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    out = nt.nodes["Material Output"]
    uv = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs["UV"], sep.inputs["Vector"])
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 1.6
    nt.links.new(sep.outputs["Y"], pw.inputs[0])
    # soft across: 1 - |2x - 1|
    a1 = nt.nodes.new("ShaderNodeMath"); a1.operation = "MULTIPLY_ADD"; a1.inputs[1].default_value = 2; a1.inputs[2].default_value = -1
    nt.links.new(sep.outputs["X"], a1.inputs[0])
    a2 = nt.nodes.new("ShaderNodeMath"); a2.operation = "ABSOLUTE"
    nt.links.new(a1.outputs[0], a2.inputs[0])
    a3 = nt.nodes.new("ShaderNodeMath"); a3.operation = "SUBTRACT"; a3.inputs[0].default_value = 1
    nt.links.new(a2.outputs[0], a3.inputs[1])
    fac = nt.nodes.new("ShaderNodeMath"); fac.operation = "MULTIPLY"
    nt.links.new(pw.outputs[0], fac.inputs[0])
    nt.links.new(a3.outputs[0], fac.inputs[1])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*col, 1)
    em.inputs["Strength"].default_value = strength
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(fac.outputs[0], mix.inputs["Fac"])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def cloud_mat():
    m = K.mat("cloud", color=(1.0, 0.86, 0.84), rough=1.0, emit=(0.6, 0.25, 0.55), emit_strength=0.12)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Sheen Weight"].default_value = 0.6
    b.inputs["Sheen Tint"].default_value = (1.0, 0.7, 0.6, 1)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.9
    nz.inputs["Detail"].default_value = 6
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.55
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return haze(m, near=10, far=110, top=0.85)


MATS = {}


def build_mats():
    MATS["deck"] = deck_mat("deck", (0.05, 0.06, 0.17), (0.07, 0.08, 0.22), (0.25, 0.5, 1.0), glow=((0.2, 0.5, 1.0), 1.2))
    MATS["start"] = deck_mat("startdeck", (0.1, 0.11, 0.26), (0.12, 0.13, 0.3), (0.02, 0.02, 0.05))
    MATS["fin"] = deck_mat("findeck", (0.32, 0.22, 0.08), (0.36, 0.25, 0.1), (0.05, 0.03, 0.01))
    MATS["finwin"] = deck_mat("findeckwin", (0.3, 0.17, 0.04), (0.34, 0.2, 0.05), (1.0, 0.6, 0.15), rough=0.3, glow=((1.0, 0.55, 0.12), 1.6))
    MATS["tile"] = deck_mat("tile", (0.12, 0.13, 0.34), (0.14, 0.15, 0.38), (0.03, 0.03, 0.07))
    MATS["weak"] = crack_mat("weak")
    MATS["under"] = hmat("under", color=(0.025, 0.025, 0.06), rough=0.45, metal=0.7)
    MATS["edge"] = hmat("edge", color=(0.0, 0.05, 0.1), emit=(0.02, 0.6, 1.0), emit_strength=3.2)
    MATS["edgeglass"] = hmat("edgeglass", color=(0.0, 0.08, 0.1), emit=(0.1, 0.85, 1.0), emit_strength=2.2)
    MATS["edgegold"] = hmat("edgegold", color=(0.1, 0.05, 0.0), emit=(1.0, 0.55, 0.1), emit_strength=4)
    MATS["edgered"] = hmat("edgered", color=(0.1, 0, 0), emit=(1.0, 0.02, 0.04), emit_strength=2.6)
    MATS["underglow"] = hmat("underglow", color=(0.6, 0.3, 1), emit=(0.5, 0.15, 1.0), emit_strength=3)
    MATS["glass"] = hmat("glass", color=(0.75, 0.95, 1.0), rough=0.04, transmission=1.0, ior=1.45)
    MATS["amber"] = hmat("amber", color=(0.1, 0.05, 0), emit=(1.0, 0.45, 0.02), emit_strength=3.5)
    MATS["dark"] = hmat("dark", color=(0.02, 0.02, 0.04), rough=0.5)
    MATS["boost"] = hmat("boost", color=(0.1, 0.03, 0), emit=(1.0, 0.35, 0.02), emit_strength=5)
    MATS["mover"] = deck_mat("mover", (0.05, 0.2, 0.26), (0.06, 0.24, 0.3), (0.01, 0.05, 0.06))
    MATS["moveredge"] = hmat("moveredge", color=(0, 0.1, 0.08), emit=(0.1, 1.0, 0.7), emit_strength=4)
    MATS["white"] = hmat("white", color=(1, 1, 1), emit=(1.0, 0.93, 0.8), emit_strength=2.5)
    MATS["mast"] = hmat("mast", color=(0.05, 0.045, 0.1), rough=0.4, metal=0.8)
    MATS["beacon"] = hmat("beacon", color=(1, 0.2, 0.3), emit=(1.0, 0.05, 0.12), emit_strength=12)
    MATS["cable"] = hmat("cable", color=(0.5, 0.45, 0.7), rough=0.3, metal=1.0)
    MATS["gem"] = hmat("gem", color=(0.2, 0.9, 1), rough=0.05, emit=(0.05, 0.85, 1.0), emit_strength=4, transmission=0.3)
    MATS["gold"] = hmat("gold", color=(1, 0.75, 0.35), rough=0.18, metal=1.0, emit=(1.0, 0.7, 0.3), emit_strength=0.6)
    MATS["goldglow"] = hmat("goldglow", color=(1, 0.8, 0.4), emit=(1.0, 0.55, 0.1), emit_strength=3.5)
    MATS["hull"] = K.mat("hull", color=(0.82, 0.86, 0.95), rough=0.22, metal=0.35, coat=1.0)
    MATS["hullgold"] = K.mat("hullgold", color=(1.0, 0.72, 0.3), rough=0.2, metal=1.0)
    MATS["canopy"] = K.mat("canopy", color=(0.02, 0.05, 0.1), rough=0.03, coat=1.0, emit=(0.15, 0.6, 1.0), emit_strength=0.8)
    MATS["engine"] = K.mat("engine", color=(0.6, 0.95, 1), emit=(0.2, 0.85, 1.0), emit_strength=25)
    MATS["flame"] = K.mat("flame", color=(1, 0.7, 0.3), emit=(1.0, 0.4, 0.05), emit_strength=25)
    MATS["trail"] = trail_mat("trail", (0.02, 0.6, 1.0), 1.8)
    MATS["trailboost"] = trail_mat("trailboost", (1.0, 0.3, 0.02), 2.2)
    MATS["trailcore"] = trail_mat("trailcore", (0.5, 0.95, 1.0), 2.5)
    MATS["streak"] = trail_mat("streak", (1.0, 0.85, 0.7), 3)
    MATS["cloud"] = cloud_mat()
    for k, c in (("fw_gold", (1.0, 0.75, 0.3)), ("fw_cyan", (0.35, 0.9, 1.0)), ("fw_pink", (1.0, 0.4, 0.7))):
        MATS[k] = K.mat(k, color=c, emit=c, emit_strength=1.4)


# ───────── mesh helpers ─────────
def mesh_obj(name, verts, faces, mats, mat_idx=None, uvs=None, coll=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if uvs is not None:
        lay = me.uv_layers.new(name="UV")
        for poly in me.polygons:
            for li, vi in zip(poly.loop_indices, poly.vertices):
                lay.data[li].uv = uvs[poly.index][list(poly.vertices).index(vi)]
    for m in mats:
        me.materials.append(m)
    if mat_idx is not None:
        for poly, mi in zip(me.polygons, mat_idx):
            poly.material_index = mi
    me.validate()
    ob = bpy.data.objects.new(name, me)
    (coll or bpy.context.scene.collection).objects.link(ob)
    return ob


def loft(name, C, svals, section, mats, mi, coll=None, cap=None, xf=None):
    """A slab along the course: section(s) -> [(u, dz)] closed loop; mi[j] = material of edge j; caps use `cap`."""
    verts, faces, idx, uvs = [], [], [], []
    rings = []
    for s in svals:
        sec = section(s)
        ring = []
        for (u, dz) in sec:
            p = C.pt(s, u, dz)
            if xf:
                p = xf(p, s, u, dz)
            ring.append(len(verts))
            verts.append(p)
        rings.append((s, sec, ring))
    n = len(rings[0][2])
    for i in range(len(rings) - 1):
        s1, sec1, r1 = rings[i]
        s2, sec2, r2 = rings[i + 1]
        per = [0.0]
        for j in range(n):
            a, b = sec1[j], sec1[(j + 1) % n]
            per.append(per[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        for j in range(n):
            j2 = (j + 1) % n
            faces.append((r1[j], r1[j2], r2[j2], r2[j]))
            idx.append(mi[j])
            uvs.append([(per[j], s1), (per[j + 1], s1), (per[j + 1], s2), (per[j], s2)])
    if cap is not None:
        for (s, sec, ring) in (rings[0], rings[-1]):
            faces.append(tuple(reversed(ring)) if s == rings[0][0] else tuple(ring))
            idx.append(cap)
            uvs.append([(u, dz) for (u, dz) in sec] if s != rings[0][0] else list(reversed([(u, dz) for (u, dz) in sec])))
    return mesh_obj(name, verts, faces, mats, idx, uvs, coll)


def tube(name, pts, r, m, coll=None, sides=6, r2=None):
    """A tube along points (radius r, tapering to r2)."""
    verts, faces = [], []
    N = len(pts)
    for i, p in enumerate(pts):
        p = Vector(p)
        d = (Vector(pts[min(i + 1, N - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        a = d.orthogonal().normalized()
        b = d.cross(a).normalized()
        rr = r if r2 is None else lerp(r, r2, i / max(1, N - 1))
        for k in range(sides):
            an = 2 * math.pi * k / sides
            verts.append(p + (a * math.cos(an) + b * math.sin(an)) * rr)
    for i in range(N - 1):
        for k in range(sides):
            k2 = (k + 1) % sides
            faces.append((i * sides + k, i * sides + k2, (i + 1) * sides + k2, (i + 1) * sides + k))
    faces.append(tuple(range(sides - 1, -1, -1)))
    faces.append(tuple((N - 1) * sides + k for k in range(sides)))
    return mesh_obj(name, verts, faces, [m], coll=coll)


def ball(name, loc, r, m, coll=None, scale=(1, 1, 1), seg=12):
    verts, faces = [], []
    rings = max(4, seg // 2)
    for i in range(rings + 1):
        th = math.pi * i / rings
        for k in range(seg):
            ph = 2 * math.pi * k / seg
            verts.append(Vector((loc[0] + r * scale[0] * math.sin(th) * math.cos(ph), loc[1] + r * scale[1] * math.sin(th) * math.sin(ph), loc[2] + r * scale[2] * math.cos(th))))
    for i in range(rings):
        for k in range(seg):
            k2 = (k + 1) % seg
            faces.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k))
    ob = mesh_obj(name, verts, faces, [m], coll=coll)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def octa(name, loc, r, m, coll=None, spin=0.0):
    c, sn = math.cos(spin), math.sin(spin)
    v = [(0, 0, r * 1.4), (0, 0, -r * 1.4)] + [(r * (c * x - sn * y), r * (sn * x + c * y), 0) for (x, y) in ((1, 0), (0, 1), (-1, 0), (0, -1))]
    verts = [Vector(loc) + Vector(p) for p in v]
    faces = [(0, 2, 3), (0, 3, 4), (0, 4, 5), (0, 5, 2), (1, 3, 2), (1, 4, 3), (1, 5, 4), (1, 2, 5)]
    return mesh_obj(name, verts, faces, [m], coll=coll)


def srange(a, b, step):
    out, s = [a], a
    while s < b - 1e-6:
        s = min(b, s + step)
        out.append(s)
    return out


# ───────── the static course ─────────
DECK_SEC = lambda hw, th=0.3: [(-hw, 0), (hw, 0), (hw * 0.94, -th * 0.45), (hw * 0.55, -th), (-hw * 0.55, -th), (-hw * 0.94, -th * 0.45)]


def build_course(C, coll, win=False):
    L = C.L
    for p in C.pieces:
        kind, hw = p["kind"], p["hw"]
        if kind in ("gap", "mover", "tiles"):
            if kind == "tiles":
                # the tiles' frame: a slim rail each side so the pieces read as one course
                for sd in (-1, 1):
                    loft(f"tframe{p['i']}{sd}", C, srange(p["s1"], p["s2"], 0.25), lambda s, sd=sd, hw=hw: [(sd * hw - 0.04, 0.02), (sd * hw + 0.04, 0.02), (sd * hw + 0.04, -0.3), (sd * hw - 0.04, -0.3)], [MATS["edge"], MATS["under"], MATS["under"], MATS["under"]], [0, 1, 2, 3], coll, cap=1)
            continue
        ss = srange(p["s1"], p["s2"], 0.25)
        if kind == "glass":
            loft(f"glass{p['i']}", C, ss, lambda s, hw=hw: [(-hw, 0), (hw, 0), (hw, -0.07), (-hw, -0.07)], [MATS["glass"]], [0, 0, 0, 0], coll, cap=0)
            # the glass bridge's lit rails, with a fine spine of lights below
            for sd in (-1, 1):
                loft(f"grail{p['i']}{sd}", C, ss, lambda s, sd=sd, hw=hw: [(sd * hw - 0.035, 0.035), (sd * hw + 0.035, 0.035), (sd * hw + 0.035, -0.08), (sd * hw - 0.035, -0.08)], [MATS["edgeglass"]], [0, 0, 0, 0], coll, cap=0)
            loft(f"gspine{p['i']}", C, ss, lambda s: [(-0.05, -0.16), (0.05, -0.16), (0.05, -0.24), (-0.05, -0.24)], [MATS["under"]], [0, 0, 0, 0], coll, cap=0)
            for s in srange(p["s1"] + 0.3, p["s2"] - 0.2, 0.7):
                tube(f"gstrut{p['i']}_{s:.1f}", [C.pt(s, -hw, -0.07), C.pt(s, 0, -0.2), C.pt(s, hw, -0.07)], 0.012, MATS["cable"], coll, sides=4)
            continue
        th = 0.42 if kind in ("start", "finish") else 0.3
        top = MATS["start"] if kind == "start" else (MATS["finwin"] if win else MATS["fin"]) if kind == "finish" else MATS["deck"]
        loft(f"deck{p['i']}", C, ss, lambda s, hw=hw, th=th: DECK_SEC(hw, th), [top, MATS["under"]], [0, 1, 1, 1, 1, 1], coll, cap=1)
        edge = MATS["edgegold"] if kind == "finish" else MATS["edge"]
        for sd in (-1, 1):
            loft(f"edge{p['i']}{sd}", C, ss, lambda s, sd=sd, hw=hw: [(sd * hw - 0.05, 0.03), (sd * hw + 0.015, 0.03), (sd * hw + 0.015, -0.06), (sd * hw - 0.05, -0.06)], [edge], [0, 0, 0, 0], coll, cap=0)
            # an under-glow strip beneath each side (violet), so the deck floats
            loft(f"uglow{p['i']}{sd}", C, ss, lambda s, sd=sd, hw=hw, th=th: [(sd * hw * 0.6, -th - 0.005), (sd * hw * 0.5, -th - 0.005), (sd * hw * 0.5, -th - 0.03), (sd * hw * 0.6, -th - 0.03)], [MATS["underglow"]], [0, 0, 0, 0], coll, cap=0)
        # boost strip: amber chevrons along one edge (ride it to charge a boost cell)
        if p["boost"]:
            sd = p["boost"]
            loft(f"bstrip{p['i']}", C, ss, lambda s, sd=sd, hw=hw: [(sd * hw * 0.66, 0.004), (sd * hw * 0.9, 0.004), (sd * hw * 0.9, 0.0), (sd * hw * 0.66, 0.0)], [K.mat("bfloor", color=(0.6, 0.25, 0.05), rough=0.3, emit=(1, 0.4, 0.05), emit_strength=1.2)], [0, 0, 0, 0], coll)
            for s in srange(p["s1"] + 0.2, p["s2"] - 0.25, 0.5):
                um, ua, ub = sd * hw * 0.78, sd * hw * 0.68, sd * hw * 0.88
                tube(f"chev{p['i']}_{s:.2f}", [C.pt(s, ua, 0.012), C.pt(s + 0.2, um, 0.012), C.pt(s, ub, 0.012)], 0.022, MATS["boost"], coll, sides=4)
        # a hazard edge before a gap or a sliding platform: amber and dark stripes across
        nxt = C.pieces[p["i"] + 1] if p["i"] + 1 < len(C.pieces) else None
        if nxt and nxt["kind"] in ("gap", "mover"):
            for c in range(10):
                if c % 2:
                    continue
                u0, u1 = -hw + 2 * hw * c / 10, -hw + 2 * hw * (c + 1) / 10
                loft(f"haz{p['i']}_{c}", C, [p["s2"] - 0.32, p["s2"]], lambda s, u0=u0, u1=u1: [(u0, 0.006), (u1, 0.006), (u1, 0.0), (u0, 0.0)], [MATS["amber"]], [0, 0, 0, 0], coll)
        prv = C.pieces[p["i"] - 1] if p["i"] > 0 else None
        if prv and prv["kind"] in ("gap", "mover"):
            loft(f"lip{p['i']}", C, [p["s1"], p["s1"] + 0.06], lambda s, hw=hw: [(-hw, 0.008), (hw, 0.008), (hw, 0), (-hw, 0)], [MATS["white"]], [0, 0, 0, 0], coll)
        if kind == "start":
            # the launch pad: two lit rings and a start line
            cp = C.pt(-2.7, 0, 0.01)
            for rr, mm in ((0.62, MATS["edge"]), (0.86, MATS["edgegold"])):
                pts = [cp + Vector((rr * math.cos(a), rr * math.sin(a), 0)) for a in [2 * math.pi * i / 48 for i in range(49)]]
                tube(f"pad{rr}", pts, 0.022, mm, coll, sides=6)
            for c in range(12):
                u0, u1 = -hw + 2 * hw * c / 12, -hw + 2 * hw * (c + 1) / 12
                loft(f"sl{c}", C, [-0.15, 0.1], lambda s, u0=u0, u1=u1: [(u0, 0.006), (u1, 0.006), (u1, 0), (u0, 0)], [MATS["white"] if c % 2 == 0 else MATS["dark"]], [0, 0, 0, 0], coll)
        if kind == "finish":
            finish_gate(C, p, coll, win)
    # masts beside the course, each with a red beacon and cables to the deck edge
    sp = 6.0
    while sp < C.fin["s2"]:
        side = 1 if round(sp / 13) % 2 else -1
        p = C.piece_at(sp)
        hwm = max(p["hw"], 0.8)
        u = side * (hwm + 2.2)
        base, top = C.pt(sp, u, -9), C.pt(sp, u, 3.6)
        tube(f"mast{sp}", [base, top], 0.12, MATS["mast"], coll, sides=6, r2=0.06)
        for k in range(1, 9):
            q = C.pt(sp, u, lerp(-9, 3.6, k / 9))
            tube(f"mrung{sp}_{k}", [q + Vector((0, 0, 0)), q + Vector((0, 0, 0.02))], 0.16 - 0.01 * k, MATS["mast"], coll, sides=6)
        ball(f"beacon{sp}", top + Vector((0, 0, 0.12)), 0.11, MATS["beacon"], coll)
        for ds in (-2.2, 2.2):
            q = C.pt(sp + ds, side * p["hw"], 0)
            mid = (top + q) / 2 + Vector((0, 0, -0.5))
            tube(f"cab{sp}{ds}", [top, (top + mid) / 2 + Vector((0, 0, -0.1)), mid, (mid + q) / 2 + Vector((0, 0, -0.05)), q], 0.012, MATS["cable"], coll, sides=4)
        sp += 13


def finish_gate(C, p, coll, win):
    da = p["s1"] + 0.6
    hwA, top = p["hw"] + 0.15, 2.0
    fwd = C.fwd(da)
    L1, R1 = C.pt(da, -hwA, 0), C.pt(da, hwA, 0)
    for P0 in (L1, R1):
        tube(f"gatep{P0.x:.1f}", [P0 + Vector((0, 0, -0.4)), P0 + Vector((0, 0, top))], 0.13, MATS["gold"], coll, sides=8)
        tube(f"gatel{P0.x:.1f}", [P0 + Vector((0, 0, 0.1)), P0 + Vector((0, 0, top - 0.1))], 0.03, MATS["goldglow"], coll, sides=6)
    # the arch: a half ellipse of lit gold
    arch = []
    for i in range(25):
        a = math.pi * i / 24
        arch.append(C.pt(da, -hwA * math.cos(a), top + 0.9 * math.sin(a)))
    tube("arch", arch, 0.09, MATS["gold"], coll, sides=8)
    tube("archglow", [q + Vector((0, 0, -0.02)) for q in arch], 0.105 if win else 0.04, MATS["goldglow"], coll, sides=8)
    # the checker line
    for c in range(16):
        if c % 2:
            continue
        u0, u1 = -p["hw"] + 2 * p["hw"] * c / 16, -p["hw"] + 2 * p["hw"] * (c + 1) / 16
        loft(f"chk{c}", C, [da - 0.14, da + 0.14], lambda s, u0=u0, u1=u1: [(u0, 0.006), (u1, 0.006), (u1, 0), (u0, 0)], [MATS["white"]], [0, 0, 0, 0], coll)
    # landing lights along the finish deck
    for s in srange(p["s1"] - 3.0, p["s2"] - 0.4, 0.55):
        q = C.piece_at(s)
        hw = q["hw"] if q["kind"] not in ("gap", "mover", "tiles") else q["hw"]
        if q["kind"] in ("gap", "mover"):
            continue
        for sd in (-1, 1):
            ball(f"ll{s:.2f}{sd}", C.pt(s, sd * (hw - 0.14), 0.04), 0.035 if not win else 0.05, MATS["goldglow"] if win else MATS["white"], coll, seg=8)


def clouds(C, coll):
    xs = [C.at("X", s) for s in srange(-8, C.fin["s2"] + 10, 1)]
    zs = [C.at("Z", s) for s in srange(-8, C.fin["s2"] + 10, 1)]
    x0, x1, y0, y1 = min(xs) - 30, max(xs) + 30, min(zs) - 20, max(zs) + 60
    R = rng(77)
    sc = 0.55
    mb = bpy.data.metaballs.new("sea")
    mb.resolution = 0.8
    mb.render_resolution = 0.5
    mb.threshold = 0.6
    step = 6.5
    y = y0
    while y < y1:
        x = x0
        while x < x1:
            if R() < 0.62:
                cx, cy = x + (R() - 0.5) * step, y + (R() - 0.5) * step
                for _ in range(4):
                    el = mb.elements.new()
                    el.co = (cx + (R() - 0.5) * 3.5, cy + (R() - 0.5) * 3.5, (-7.0 + R() * 1.4) / sc)
                    el.radius = 1.6 + R() * 2.0
            x += step
        y += step
    ob = bpy.data.objects.new("sea", mb)
    ob.scale = (1, 1, sc)
    coll.objects.link(ob)
    mb.materials.append(MATS["cloud"])
    mb3 = bpy.data.metaballs.new("deep")
    mb3.resolution = 1.6
    mb3.render_resolution = 1.1
    mb3.threshold = 0.6
    step = 7.0
    y = y0 - 20
    while y < y1 + 20:
        x = x0 - 20
        while x < x1 + 20:
            el = mb3.elements.new()
            el.co = (x + (R() - 0.5) * step, y + (R() - 0.5) * step, (-15.5 + R() * 2.0) / 0.5)
            el.radius = 4.5 + R() * 3.5
            x += step
        y += step
    ob3 = bpy.data.objects.new("deep", mb3)
    ob3.scale = (1, 1, 0.5)
    coll.objects.link(ob3)
    mb3.materials.append(MATS["cloud"])
    # far banks of cumulus on the horizon, for depth
    mb2 = bpy.data.metaballs.new("banks")
    mb2.resolution = 3
    mb2.render_resolution = 2.2
    mb2.threshold = 0.6
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    for i in range(70):
        a = 2 * math.pi * R()
        d = 95 + R() * 70
        el = mb2.elements.new()
        el.co = (cx + math.sin(a) * d, cy + math.cos(a) * d, -14 + R() * 12)
        el.radius = 10 + R() * 14
    ob2 = bpy.data.objects.new("banks", mb2)
    coll.objects.link(ob2)
    mb2.materials.append(MATS["cloud"])
    # a floor under it all so no gap shows the void
    mesh_obj("floor", [(x0 - 200, y0 - 200, -15.5), (x1 + 200, y0 - 200, -15.5), (x1 + 200, y1 + 200, -15.5), (x0 - 200, y1 + 200, -15.5)], [(0, 1, 2, 3)], [MATS["cloud"]], coll=coll)


SUN = Vector((0.36, 1.0, 0.1)).normalized()
AMBIENT = tuple(float(x) for x in os.environ.get("VZ_AMB", "0.3,0.28,0.55").split(","))


def sky(sc):
    w = sc.world
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -0.25
    mr.inputs["From Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    stops = [(0.0, (0.03, 0.01, 0.06)), (0.16, (0.35, 0.08, 0.2)), (0.2, (1.0, 0.36, 0.08)), (0.235, (0.85, 0.15, 0.1)), (0.3, (0.38, 0.04, 0.16)), (0.42, (0.09, 0.015, 0.11)), (0.65, (0.015, 0.008, 0.05)), (1.0, (0.003, 0.003, 0.015))]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*stops[0][1], 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*stops[-1][1], 1)
    for pos, col in stops[1:-1]:
        e = cr.elements.new(pos)
        e.color = (*col, 1)
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    # the low sun: a wide warm glow and a bright disc
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = tuple(SUN)
    nt.links.new(tc.outputs["Generated"], dot.inputs[0])
    g1 = nt.nodes.new("ShaderNodeMapRange")
    g1.inputs["From Min"].default_value = 0.88
    g1.inputs["From Max"].default_value = 1.0
    nt.links.new(dot.outputs["Value"], g1.inputs["Value"])
    p1 = nt.nodes.new("ShaderNodeMath"); p1.operation = "POWER"; p1.inputs[1].default_value = 2.2
    nt.links.new(g1.outputs["Result"], p1.inputs[0])
    g2 = nt.nodes.new("ShaderNodeMapRange")
    g2.inputs["From Min"].default_value = 0.9993
    g2.inputs["From Max"].default_value = 0.9997
    g2.inputs["To Max"].default_value = 14.0
    nt.links.new(dot.outputs["Value"], g2.inputs["Value"])
    glow = nt.nodes.new("ShaderNodeMix"); glow.data_type = "RGBA"; glow.blend_type = "ADD"
    glow.inputs["B"].default_value = (0.9, 0.3, 0.07, 1)
    nt.links.new(p1.outputs[0], glow.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], glow.inputs["A"])
    disc = nt.nodes.new("ShaderNodeMix"); disc.data_type = "RGBA"; disc.blend_type = "ADD"
    disc.inputs["B"].default_value = (1.0, 0.9, 0.7, 1)
    nt.links.new(g2.outputs["Result"], disc.inputs["Factor"])
    nt.links.new(glow.outputs["Result"], disc.inputs["A"])
    # a few stars high up
    vo = nt.nodes.new("ShaderNodeTexVoronoi")
    vo.inputs["Scale"].default_value = 260
    vo.feature = "F1"
    nt.links.new(tc.outputs["Generated"], vo.inputs["Vector"])
    st = nt.nodes.new("ShaderNodeMapRange")
    st.inputs["From Min"].default_value = 0.06
    st.inputs["From Max"].default_value = 0.0
    nt.links.new(vo.outputs["Distance"], st.inputs["Value"])
    hi = nt.nodes.new("ShaderNodeMapRange")
    hi.inputs["From Min"].default_value = 0.22
    hi.inputs["From Max"].default_value = 0.55
    nt.links.new(sep.outputs["Z"], hi.inputs["Value"])
    sm = nt.nodes.new("ShaderNodeMath"); sm.operation = "MULTIPLY"
    nt.links.new(st.outputs["Result"], sm.inputs[0])
    nt.links.new(hi.outputs["Result"], sm.inputs[1])
    sm2 = nt.nodes.new("ShaderNodeMath"); sm2.operation = "POWER"; sm2.inputs[1].default_value = 3
    nt.links.new(sm.outputs[0], sm2.inputs[0])
    stars = nt.nodes.new("ShaderNodeMix"); stars.data_type = "RGBA"; stars.blend_type = "ADD"
    stars.inputs["B"].default_value = (0.9, 0.85, 1.0, 1)
    nt.links.new(sm2.outputs[0], stars.inputs["Factor"])
    nt.links.new(disc.outputs["Result"], stars.inputs["A"])
    disc = stars
    # the camera (and reflections) see the full sky; diffuse light from it is dimmer and cooler, so shadows go deep violet
    lp = nt.nodes.new("ShaderNodeLightPath")
    see = nt.nodes.new("ShaderNodeMath"); see.operation = "MAXIMUM"
    nt.links.new(lp.outputs["Is Camera Ray"], see.inputs[0])
    nt.links.new(lp.outputs["Is Glossy Ray"], see.inputs[1])
    dim = nt.nodes.new("ShaderNodeMix"); dim.data_type = "RGBA"; dim.blend_type = "MULTIPLY"
    dim.inputs["Factor"].default_value = 1.0
    dim.inputs["B"].default_value = (*AMBIENT, 1)
    nt.links.new(disc.outputs["Result"], dim.inputs["A"])
    pick = nt.nodes.new("ShaderNodeMix"); pick.data_type = "RGBA"
    nt.links.new(see.outputs[0], pick.inputs["Factor"])
    nt.links.new(dim.outputs["Result"], pick.inputs["A"])
    nt.links.new(disc.outputs["Result"], pick.inputs["B"])
    nt.links.new(pick.outputs["Result"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    # the sun lamp, from the same direction
    sun = K.light("SUN", (0, 0, 10), 3.0, color=(1.0, 0.6, 0.35))
    sun.data.angle = math.radians(1.5)
    sun.rotation_euler = (-SUN).to_track_quat("-Z", "Y").to_euler()
    # a cool fill from above-behind, as the sky overhead
    fill = K.light("SUN", (0, 0, 10), 0.25, color=(0.55, 0.45, 1.0))
    fill.rotation_euler = Vector((0.1, 0.5, -1)).to_track_quat("-Z", "Y").to_euler()
    # a warm key from the right, low, to model the clouds
    key = K.light("SUN", (0, 0, 10), 2.2, color=(1.0, 0.55, 0.3))
    key.data.angle = math.radians(4)
    key.rotation_euler = Vector((-1.0, -0.25, -0.3)).to_track_quat("-Z", "Y").to_euler()


# ───────── the moving things: Dart, trail, tiles, gems, platforms, effects ─────────
def dart(coll, loc, fwd, bank=0.0, pitch=0.0, boost=False, scale=1.45, win=False):
    up = Vector((0, 0, 1))
    f = fwd.normalized()
    right = f.cross(up).normalized()
    upv = right.cross(f).normalized()
    rot = Matrix((right, f, upv)).transposed().to_4x4()
    q = Quaternion(f, bank) @ Quaternion(right, pitch)
    Mw = Matrix.Translation(loc) @ q.to_matrix().to_4x4() @ rot @ Matrix.Scale(scale, 4)
    V = [(0, 0.26, 0.015), (0, -0.0, 0.085), (0, -0.15, 0.06), (-0.21, -0.15, 0.0), (0.21, -0.15, 0.0), (0, 0.0, -0.045), (0, -0.14, -0.025), (-0.08, 0.04, 0.03), (0.08, 0.04, 0.03)]
    F = [(0, 7, 1), (7, 3, 1), (1, 3, 2), (0, 1, 8), (8, 1, 4), (1, 2, 4), (0, 5, 7), (7, 5, 3), (5, 6, 3), (0, 8, 5), (8, 4, 5), (5, 4, 6), (3, 6, 2), (4, 2, 6)]
    hull = mesh_obj("dart", [Mw @ Vector(v) for v in V], F, [MATS["hull"]], coll=coll)
    # a gold stripe along each wing's leading edge
    for sd in (-1, 1):
        tube(f"wing{sd}", [Mw @ Vector((0.03 * sd, 0.2, 0.02)), Mw @ Vector((0.21 * sd, -0.15, 0.002))], 0.008 * scale, MATS["hullgold"], coll, sides=5)
        ball(f"tip{sd}", Mw @ Vector((0.21 * sd, -0.15, 0.0)), 0.018 * scale, MATS["engine"], coll, seg=8)
    tube("fin", [Mw @ Vector((0, -0.05, 0.08)), Mw @ Vector((0, -0.15, 0.15))], 0.01 * scale, MATS["hullgold"], coll, sides=4)
    tube("spine", [Mw @ Vector((0, 0.2, 0.035)), Mw @ Vector((0, 0.0, 0.092)), Mw @ Vector((0, -0.14, 0.066))], 0.007 * scale, MATS["engine"], coll, sides=5)
    can = ball("canopy", Mw @ Vector((0, 0.05, 0.07)), 0.05 * scale, MATS["canopy"], coll, scale=(0.7, 1.5, 0.55))
    # the canopy ellipsoid follows the hull's turn: rebuild it in hull space
    can.data.transform(Matrix.Translation(-(Mw @ Vector((0, 0.05, 0.07)))))
    can.data.transform(q.to_matrix().to_4x4() @ rot)
    can.data.transform(Matrix.Translation(Mw @ Vector((0, 0.05, 0.07))))
    eng = ball("engine", Vector((0, 0, 0)), 0.045 * scale, MATS["engine"], coll, scale=(1.2, 0.5, 0.6))
    eng.data.transform(q.to_matrix().to_4x4() @ rot)
    eng.data.transform(Matrix.Translation(Mw @ Vector((0, -0.155, 0.02))))
    if boost:
        fl = tube("flame", [Mw @ Vector((0, -0.16, 0.02)), Mw @ Vector((0, -0.34, 0.02)), Mw @ Vector((0, -0.6, 0.02))], 0.045 * scale, MATS["flame"], coll, sides=8, r2=0.002)
    # the Dart's own glow on the deck
    g = K.light("POINT", Mw @ Vector((0, -0.05, -0.08)), 6 if not boost else 12, color=(0.45, 0.9, 1.0) if not boost else (1.0, 0.6, 0.25), size=0.08)
    return Mw


def ribbon(name, pts, width, m, coll, vert=False):
    """A flat ribbon through points (from tail to head), width tapering from 0 at the tail."""
    verts, faces, uvs = [], [], []
    N = len(pts)
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, N - 1)] - pts[max(i - 1, 0)])
        d = d.normalized() if d.length > 1e-6 else Vector((0, 1, 0))
        side = Vector((0, 0, 1)) if vert else d.cross(Vector((0, 0, 1))).normalized()
        w = width * (0.15 + 0.85 * i / (N - 1))
        verts += [p - side * w / 2, p + side * w / 2]
    for i in range(N - 1):
        faces.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        v1, v2 = i / (N - 1), (i + 1) / (N - 1)
        uvs.append([(0, v1), (1, v1), (1, v2), (0, v2)])
    return mesh_obj(name, verts, faces, [m], uvs=uvs, coll=coll)


def tiles(C, coll, sb, T, fall_from=None):
    """Tiles: weak ones wobble one beat ahead (amber cracks), drop as the Dart nears; tiles behind it crumble away."""
    for p in C.pieces:
        if p["kind"] != "tiles" or p["s2"] < sb - 3 or p["s1"] > sb + 45:
            continue
        nR, nC = len(p["rows"]), len(p["rows"][0])
        tl = p["len"] / nR
        for r in range(nR):
            t1, t2 = p["s1"] + r * tl, p["s1"] + (r + 1) * tl
            mid = (t1 + t2) / 2
            ahead = mid - sb
            for c in range(nC):
                weak = p["rows"][r][c]
                drop, wob = 0.0, 0.0
                if weak:
                    if ahead < 1.3:
                        drop = (1.3 - ahead) * 1.6
                    elif ahead < 5.6:
                        wob = 1
                if ahead < -1.1:
                    drop = max(drop, (-1.1 - ahead) * 0.9)
                drop = drop * drop * 0.9
                if drop > 9:
                    continue
                u0 = -p["hw"] + 2 * p["hw"] * c / nC + 0.035
                u1 = -p["hw"] + 2 * p["hw"] * (c + 1) / nC - 0.035
                um = (u0 + u1) / 2
                ang = 0.05 * math.sin(T * 34 + r * 1.7 + c * 2.3) * wob + drop * 0.25 * (1 if (r + c) % 2 else -1)
                centre = C.pt(mid, um, -0.1)
                fw = C.fwd(mid)
                rax = fw.cross(Vector((0, 0, 1))).normalized()

                def xf(pp, s, u, dz, centre=centre, ang=ang, rax=rax, fw=fw, drop=drop):
                    v = pp - centre
                    v = Quaternion(fw, ang) @ (Quaternion(rax, ang * 0.7) @ v)
                    return centre + v + Vector((0, 0, -drop))

                m = MATS["weak"] if weak and (wob or drop) else MATS["tile"]
                loft(f"tile{p['i']}_{r}_{c}", C, [t1 + 0.035, mid, t2 - 0.035], lambda s, u0=u0, u1=u1: [(u0, 0), (u1, 0), (u1, -0.2), (u0, -0.2)], [m, MATS["under"], MATS["under"], MATS["under"]], [0, 1, 2, 3], coll, cap=1, xf=xf)
                if weak and (wob or drop):
                    loft(f"trim{p['i']}_{r}_{c}", C, [t1 + 0.035, mid, t2 - 0.035], lambda s, u0=u0, u1=u1: [(u0, 0.004), (u0 + 0.025, 0.004), (u0 + 0.025, -0.02), (u0, -0.02)], [MATS["amber"]], [0, 0, 0, 0], coll, xf=xf)
                    loft(f"trimr{p['i']}_{r}_{c}", C, [t1 + 0.035, mid, t2 - 0.035], lambda s, u1=u1: [(u1 - 0.025, 0.004), (u1, 0.004), (u1, -0.02), (u1 - 0.025, -0.02)], [MATS["amber"]], [0, 0, 0, 0], coll, xf=xf)
                if drop > 0.3:
                    # crumbs falling off the tile
                    R = rng(int(mid * 100) + c)
                    for k in range(5):
                        ball(f"crumb{p['i']}_{r}_{c}_{k}", centre + Vector(((R() - 0.5) * 0.4, (R() - 0.5) * 0.4, -drop - 0.3 - R() * drop * 0.6)), 0.03 + R() * 0.03, MATS["weak"], coll, seg=6)


def movers(C, coll, T):
    L = C.L
    for p in C.pieces:
        if p["kind"] != "mover":
            continue
        off = p["A"] * math.sin(T * 2.2 + p["ph"])
        pw = L["hw"] * 0.62
        sa, sb2 = p["s1"] + 0.1, p["s2"] - 0.1
        ss = srange(sa, sb2, 0.3)
        loft(f"mov{p['i']}", C, ss, lambda s: [(off - pw, -0.04), (off + pw, -0.04), (off + pw * 0.9, -0.24), (off - pw * 0.9, -0.24)], [MATS["mover"], MATS["under"], MATS["under"], MATS["under"]], [0, 1, 2, 3], coll, cap=1)
        for sd in (-1, 1):
            loft(f"move{p['i']}{sd}", C, ss, lambda s, sd=sd: [(off + sd * pw - 0.04, -0.02), (off + sd * pw + 0.02, -0.02), (off + sd * pw + 0.02, -0.1), (off + sd * pw - 0.04, -0.1)], [MATS["moveredge"]], [0, 0, 0, 0], coll)
            # arrows that show the way it slides
            q = (sa + sb2) / 2
            tube(f"marr{p['i']}{sd}", [C.pt(q - 0.18, off + sd * pw * 0.35, -0.03), C.pt(q, off + sd * pw * 0.62, -0.03), C.pt(q + 0.18, off + sd * pw * 0.35, -0.03)], 0.025, MATS["moveredge"], coll, sides=4)
        # the slide rails at each end of the gap
        for sv in (p["s1"] + 0.05, p["s2"] - 0.05):
            tube(f"mrail{p['i']}{sv:.1f}", [C.pt(sv, -L["hw"] * 1.25, -0.28), C.pt(sv, L["hw"] * 1.25, -0.28)], 0.025, MATS["amber"], coll, sides=6)


def gems(C, coll, sb, T, taken=None):
    for i, g in enumerate(C.gems):
        if g["s"] > C.fin["s1"] or g["s"] < sb - 0.1 or g["s"] > sb + 40:
            continue
        if taken is not None and not taken(i, g):
            continue
        p = C.pt(g["s"], g["u"], 0.28 + g["h"] + 0.04 * math.sin(T * 3 + i))
        octa(f"gem{i}", p, 0.085, MATS["gem"], coll, spin=T * 2 + i)


def fireworks(C, coll, da, T):
    R = rng(404)
    for (u, lift, ds, mk, rad) in ((-1.6, 4.2, 1.5, "fw_gold", 1.3), (1.8, 5.2, 4.0, "fw_cyan", 1.5), (0.2, 6.4, 7.5, "fw_pink", 1.8), (-2.6, 3.0, 6.0, "fw_gold", 1.1)):
        c = C.pt(da + ds, u, lift)
        for k in range(26):
            z = R() * 2 - 1
            a = R() * 2 * math.pi
            d = Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z))
            p1, p2 = c + d * rad * 0.55, c + d * rad + Vector((0, 0, -0.15))
            tube(f"fw{ds}_{k}", [p1, (p1 + p2) / 2, p2], 0.03, MATS[mk], coll, sides=4, r2=0.008)
            ball(f"fws{ds}_{k}", p2, 0.06, MATS[mk], coll, seg=6)
        lt = K.light("POINT", c, 250, color={"fw_gold": (1, 0.75, 0.35), "fw_cyan": (0.4, 0.9, 1), "fw_pink": (1, 0.45, 0.75)}[mk], size=0.5)


def streaks(C, coll, sb, seed=9, n=26):
    R = rng(seed)
    for k in range(n):
        s = sb - 1.5 + R() * 7
        u = (1 if R() < 0.5 else -1) * (0.7 + R() * 2.2)
        lift = -0.5 + R() * 2.4
        ln = 0.8 + R() * 1.6
        ribbon(f"streak{k}", [C.pt(s + ln * i / 6, u, lift) for i in range(7)], 0.025, MATS["streak"], coll, vert=True)


# ───────── a shot: camera, Dart, trail and everything that moves ─────────
def set_camera(C, cam, sb, ub, hop=0.0, o=None):
    o = o or {}
    back, up, ahead = o.get("back", CAM["back"]), o.get("up", CAM["up"]), o.get("ahead", CAM["ahead"])
    cs = sb - back
    loc = C.pt(cs, ub * 0.8, up + hop * 0.35) if "loc" not in o else o["loc"]
    tgt = C.pt(sb + ahead, ub * 0.3, CAM["look"] + hop * 0.2) if "tgt" not in o else o["tgt"]
    cam.location = loc
    q = (tgt - loc).to_track_quat("-Z", "Y")
    k = C.piece_at(sb + 2.0)["k"]
    roll = o.get("roll", -k * 0.9)
    cam.rotation_euler = (q @ Quaternion((0, 0, 1), roll)).to_euler()
    cam.data.lens = o.get("lens", CAM["lens"])


def shot(C, coll, cam, V):
    """V: sb, ub, hop, T, steer, boost, u_hist(s), lift_hist(s), win, fall{...}, cam{...}, taken(i, g)."""
    sb, ub, hop, T = V["sb"], V["ub"], V.get("hop", 0.0), V.get("T", 0.0)
    tiles(C, coll, sb, T)
    movers(C, coll, T)
    gems(C, coll, sb, T, V.get("taken"))
    hover = 0.16
    uh = V.get("u_hist") or (lambda s: ub)
    lh = V.get("lift_hist") or (lambda s: hover)
    fall = V.get("fall")
    if fall:
        loc = C.pt(fall["s"], fall["u"], fall["e"])
        fw = (C.pt(fall["s"] + 0.4, fall["u"] - 0.25, fall["e"] - 0.55) - loc)
        dart(coll, loc, fw, bank=fall.get("bank", 1.9), pitch=-0.5)
        # the trail runs off the edge and down
        pts = []
        for i in range(32):
            f = i / 31
            if f < 0.55:
                s = lerp(fall["edgeS"] - 2.6, fall["edgeS"], f / 0.55)
                pts.append(C.pt(s, lerp(-0.25, fall["edgeU"], smooth(f / 0.55)), hover))
            else:
                g = (f - 0.55) / 0.45
                a = C.pt(fall["edgeS"], fall["edgeU"], hover)
                pts.append(a.lerp(loc, g) + Vector((0, 0, 0.25 * math.sin(math.pi * g) * (1 - g))))
        ribbon("trail", pts, 0.2, MATS["trail"], coll)
        ribbon("trailc", pts, 0.05, MATS["trailcore"], coll)
        # the red mark where it went over the edge
        sd = -1 if fall["edgeU"] < 0 else 1
        p = C.piece_at(fall["edgeS"])
        loft("overmark", C, srange(fall["edgeS"] - 0.45, fall["edgeS"] + 0.45, 0.1), lambda s: [(sd * p["hw"] - 0.05, 0.04), (sd * p["hw"] + 0.02, 0.04), (sd * p["hw"] + 0.02, -0.09), (sd * p["hw"] - 0.05, -0.09)], [MATS["edgered"]], [0, 0, 0, 0], coll)
        K.light("POINT", C.pt(fall["edgeS"], sd * p["hw"], 0.2), 25, color=(1, 0.15, 0.2), size=0.2)
        K.light("POINT", loc + Vector((0, 0, 0.3)), 18, color=(0.4, 0.9, 1), size=0.2)
    else:
        lift = hover + hop
        loc = C.pt(sb, ub, lift)
        fw = C.pt(sb + 0.3, uh(sb + 0.3), lh(sb + 0.3) if V.get("lift_hist") else lift) - C.pt(sb, ub, lh(sb) if V.get("lift_hist") else lift)
        pitch = V.get("pitch", 0.0)
        dart(coll, loc, fw, bank=-V.get("steer", 0.0) * 0.45, pitch=pitch, boost=V.get("boost", False))
        L = 4.6 if V.get("boost") else 2.8
        if V.get("no_trail"):
            L = 0
        pts = []
        for i in range(36):
            s = sb - 0.16 - L * (1 - i / 35)
            pts.append(C.pt(s, uh(s), lh(s) + 0.02))
        if L:
          ribbon("trail", pts, 0.24 if V.get("boost") else 0.2, MATS["trailboost"] if V.get("boost") else MATS["trail"], coll)
          ribbon("trailc", pts, 0.035, MATS["trailcore"], coll)
        # two thin wingtip trails
        for sd in ((-1, 1) if L else ()):
            tp = [C.pt(s, uh(s) + sd * 0.19, lh(s)) for s in [sb - 0.15 - L * 0.7 * (1 - i / 20) for i in range(21)]]
            ribbon(f"wt{sd}", tp, 0.022, MATS["trailcore"], coll, vert=True)
        if V.get("boost"):
            streaks(C, coll, sb)
    if V.get("win"):
        fireworks(C, coll, C.fin["s1"] + 0.6, T)
    if V.get("burst"):
        # a gem being taken: a ring of sparks
        c = C.pt(*V["burst"])
        for k in range(14):
            a = 2 * math.pi * k / 14
            d = Vector((math.cos(a), 0.3 * math.sin(a), math.sin(a)))
            ball(f"spark{k}", c + d * (0.18 + 0.06 * (k % 2)), 0.012, MATS["gem"], coll, seg=6)
        K.light("POINT", c, 6, color=(0.4, 0.9, 1), size=0.1)
    set_camera(C, cam, V.get("camS", sb), V.get("camU", ub), hop, V.get("cam"))


# ───────── the states (the same moments as the page's captions) ─────────
def state_V(lv, st):
    C = course(lv)
    L = C.L
    if st == "start":
        return dict(sb=-2.7, ub=0, T=0, no_trail=True, cam=dict(back=2.1, up=1.0, ahead=4.0))
    if st == "play-a":
        # riding the edge boost strip into the right turn of the glass bridge's run-out: a boost cell filling
        p = [q for q in C.pieces if q["boost"]][0]
        sb = lerp(p["s1"], p["s2"], 0.5)
        u = p["boost"] * p["hw"] * 0.78
        return dict(sb=sb, ub=u, T=2.3, steer=0.3, u_hist=lambda s: lerp(0, u, smooth((s - p["s1"] + 1.2) / 1.6)), cam=dict(), burst=(lerp(p["s1"], p["s2"], 0.35) + 0.05, u, 0.32))
    if st == "play-b":
        gp = [q for q in C.pieces if q["kind"] == "gap"][2]
        sb = gp["s1"] + 0.85
        return dict(sb=sb, ub=0.05, hop=0.72, T=5.4, boost=True, u_hist=lambda s: 0.05,
                    lift_hist=lambda s: 0.16 + max(0.0, 0.72 * (1 - ((s - sb) / 1.45) ** 2)) if s > gp["s1"] - 0.6 else 0.16, cam=dict(lens=15.0))
    if st == "win":
        sb = C.fin["s1"] - 0.7
        return dict(sb=sb, ub=0, T=7, win=True, cam=dict(back=3.0, up=0.85, ahead=6.0, lens=15.5), u_hist=lambda s: 0)
    if st == "loss":
        br = C.first("glass", 0, 1)
        edgeS = lerp(br["s1"], br["s2"], 0.55)
        edgeU = -br["hw"]
        fall = dict(s=edgeS + 0.85, u=edgeU - 0.75, e=-1.15, edgeS=edgeS, edgeU=edgeU, bank=2.2)
        tgt = C.pt(edgeS + 0.55, edgeU - 0.35, -0.75)
        loc = C.pt(edgeS - 0.9, edgeU - 1.7, 0.85)
        return dict(sb=edgeS, ub=edgeU, T=4, fall=fall, cam=dict(loc=loc, tgt=tgt, roll=0.0, lens=19.0))
    # the level pictures: a stretch that shows what the level adds
    if lv == "easy":
        p = C.first("deck", 0, -1)
        return dict(sb=p["s1"] + 0.6, ub=-0.2, T=1, steer=-0.3, u_hist=lambda s: -0.2 * smooth((s - p["s1"] + 2) / 2))
    if lv == "normal":
        g = [q for q in C.pieces if q["kind"] == "gap"][0]
        return dict(sb=g["s1"] - 1.1, ub=0, T=2)
    if lv == "hard":
        p = C.first("glass", 0, -1)
        return dict(sb=p["s1"] + 5.0, ub=0.08, T=0.6)
    p = C.first("tiles", 0, -1)
    u = -p["hw"] + (2 * p["hw"] * (p["safe"][0] + 0.5)) / 3
    return dict(sb=p["s1"] - 1.3, ub=u, T=1.4, boost=False)


# ───────── the clip: 8 s on Normal: glass bridge, ride the boost strip, boost, boosted hop, a turn, onto weak tiles ─────────
CLIP = dict(s0=33.2, v0=3.3, tBoost=3.35, boostLen=1.6, vBoost=5.2, v1=3.7)


def clip_s(t):
    """Distance at clip time t: integrate the speed (cruise, a 1.6 s boost, then a little faster)."""
    c = CLIP
    s, dt, x = c["s0"], 0.01, 0.0
    while x < t - 1e-9:
        h = min(dt, t - x)
        if x < c["tBoost"]:
            v = c["v0"]
        elif x < c["tBoost"] + c["boostLen"]:
            v = lerp(c["v0"], c["vBoost"], (x - c["tBoost"]) / 0.25)
        else:
            v = lerp(c["vBoost"], c["v1"], (x - c["tBoost"] - c["boostLen"]) / 0.4)
        s += v * h
        x += h
    return s


def clip_plan(C):
    bp = [q for q in C.pieces if q["boost"]][0]
    gap = C.pieces[bp["i"] + 1]
    lt = C.pieces[gap["i"] + 2]
    tl = C.pieces[lt["i"] + 1]
    uB = bp["boost"] * bp["hw"] * 0.78
    nR = len(tl["rows"])
    tlen = tl["len"] / nR

    def u_of(s):
        if s < bp["s1"] - 1.0:
            return 0.0
        if s < bp["s2"] - 1.0:
            return lerp(0, uB, smooth((s - bp["s1"] + 1.0) / 1.5))
        if s < gap["s1"]:
            return lerp(uB, 0, smooth((s - bp["s2"] + 1.0) / 0.9))
        if s < lt["s1"]:
            return 0.0
        if s < tl["s1"] - 0.6:
            return lerp(0, lt["turn"] * lt["hw"] * 0.55, smooth((s - lt["s1"]) / 1.6))
        r = clamp(int((s - tl["s1"] + 0.6) // tlen), 0, nR - 1)
        return -tl["hw"] + (2 * tl["hw"] * (tl["safe"][r] + 0.5)) / 3

    def u_s(s):
        a = 0.0
        for k in range(-4, 5):
            a += u_of(s + k * 0.12)
        return a / 9

    # the hop: take off 0.55 before the gap; the boosted hop is longer
    tOff = 0.0
    for k in range(800):
        if clip_s(k / 100) >= gap["s1"] - 0.55:
            tOff = k / 100
            break
    sOff = clip_s(tOff)
    hopLen = gap["len"] + 1.25

    def hop_of(s):
        f = (s - sOff) / hopLen
        return 0.62 * 4 * f * (1 - f) if 0 < f < 1 else 0.0

    return dict(bp=bp, gap=gap, lt=lt, tl=tl, u=u_s, hop=hop_of, tOff=tOff, sOff=sOff, hopLen=hopLen)


def clip_V(C, t, plan):
    sb = clip_s(t)
    c = CLIP
    boost = c["tBoost"] <= t < c["tBoost"] + c["boostLen"]
    u = plan["u"]
    steer = clamp((u(sb + 0.4) - u(sb)) * 5, -1, 1)
    hop = plan["hop"](sb)
    return dict(sb=sb, ub=u(sb), hop=hop, T=t, steer=steer, boost=boost, u_hist=u, lift_hist=lambda s: 0.16 + plan["hop"](s),
                cam=dict(lens=15.5 if boost else CAM["lens"]))


# ───────── main ─────────
def setup(lv, win=False):
    sc = K.reset()
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 6
    sc.cycles.transparent_max_bounces = 12
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = float(os.environ.get("VZ_EXP", "0"))
    if os.environ.get("VZ_VT"):
        sc.view_settings.view_transform = os.environ["VZ_VT"]
        sc.view_settings.look = os.environ.get("VZ_LOOK", "None")
    build_mats()
    sky(sc)
    C = course(lv)
    stat = bpy.data.collections.new("static")
    sc.collection.children.link(stat)
    build_course(C, stat, win)
    clouds(C, stat)
    dyn = bpy.data.collections.new("dyn")
    sc.collection.children.link(dyn)
    bpy.ops.object.camera_add(location=(0, 0, 0))
    cam = bpy.context.object
    cam.data.sensor_fit = "VERTICAL"
    cam.data.sensor_height = CAM["sensor"]
    cam.data.clip_start = 0.05
    cam.data.clip_end = 600
    sc.camera = cam
    return sc, C, dyn, cam


def clear(coll):
    for ob in list(coll.objects):
        d = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        if d is not None and d.users == 0:
            if isinstance(d, bpy.types.Mesh):
                bpy.data.meshes.remove(d)
            elif isinstance(d, bpy.types.Light):
                bpy.data.lights.remove(d)


def lights_into(coll):
    """Lights made with the helper land in the scene's root collection: move the new ones into `coll`."""
    for ob in list(bpy.context.scene.collection.objects):
        if ob.type == "LIGHT" and ob.get("keep") is None:
            bpy.context.scene.collection.objects.unlink(ob)
            coll.objects.link(ob)


def main():
    a = K.args()
    draft = a["draft"]
    if a["clip"]:
        sc, C, dyn, cam = setup("normal")
        for ob in sc.collection.objects:
            if ob.type == "LIGHT":
                ob["keep"] = 1
        plan = clip_plan(C)
        print("CLIP", "tOff=%.2f" % plan["tOff"], "boost=%.2f..%.2f" % (CLIP["tBoost"], CLIP["tBoost"] + CLIP["boostLen"]),
              "bp=%.2f..%.2f" % (plan["bp"]["s1"], plan["bp"]["s2"]), "tiles=%.2f" % plan["tl"]["s1"], "s8=%.2f" % clip_s(8))
        for gi, g in enumerate(C.gems):
            if CLIP["s0"] < g["s"] < clip_s(8):
                tt = next(k / 100 for k in range(801) if clip_s(k / 100) >= g["s"])
                print("GEM", gi, "t=%.2f" % tt)
        for tt in (0, 1, 2, 3, 4, 5, 6, 7, 8):
            print("T", tt, "s=%.2f" % clip_s(tt))
        n = K.FPS * K.CLIP_SECS
        frames = range(0, n, 8 if draft else 1)
        only = os.environ.get("VZ_FRAMES")
        if only:
            frames = [] if only == "none" else [int(x) for x in only.split(",")]
        for i in frames:
            clear(dyn)
            shot(C, dyn, cam, clip_V(C, i / K.FPS, plan))
            lights_into(dyn)
            K.render_clip_frame(GAME, i, *CLIP_SIZE, samples=4 if draft else 10, scale=0.75 if draft else 1.25)
        return
    states = a["states"] or ["start", "play-a", "play-b", "win", "loss", "easy", "normal", "hard", "expert"]
    sizes = a["sizes"] or list(SIZES)
    for st in states:
        lv = st if st in LV else "normal"
        sc, C, dyn, cam = setup(lv, win=(st == "win"))
        for ob in sc.collection.objects:
            if ob.type == "LIGHT":
                ob["keep"] = 1
        shot(C, dyn, cam, state_V(lv, st))
        lights_into(dyn)
        for sz in sizes:
            w, h = SIZES[sz]
            K.render_still(GAME, st, w, h, samples=10 if draft else 40, scale=1 if draft else 2)


if __name__ == "__main__":
    main()
