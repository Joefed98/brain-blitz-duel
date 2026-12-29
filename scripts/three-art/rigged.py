"""
Rigged athletes for the Sports 3D views (looks build, December 2026; display only, never read by a sim).

The signed mockups pose a MakeHuman body (CC0), dress it, settle its cloth and write one still .glb a pose. A game needs
the same person to move, so this takes one such figure as the mockup's own scripts build it (sports_c/, copied from
docs/design/mockups-dec-2026/claude/sports/source-a/topbins/blender on claude/sports-mockups-a), cuts it down for a phone
and turns every vertex back into the skeleton's rest pose: put through the same skeleton again (athleteRig.ts, a port of
body.py's `solve`) it lands exactly where the mockup draws it, and any other pose bends the same mesh.

Meshes are written as plain props (JOINTS_0 / WEIGHTS_0 with no glTF skin; the rig lives in the data file), quantized
as common.py's are. COLOR_0 is not a colour: r is the baked occlusion, g the part's index in the figure's `kit` list.

Needs bpy 5.3, numpy, scipy, Pillow in a venv outside the repo, and MH_DATA: makehuman/data of
https://github.com/makehumancommunity/makehuman (its assets are CC0 1.0, LICENSE.ASSETS.md there).
"""
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "sports_c"))

import bpy  # noqa: E402,F401
from PIL import Image  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

import body as B  # noqa: E402
import dress as D  # noqa: E402

SIDE = ["upperleg01", "upperleg02", "lowerleg01", "lowerleg02", "foot", "clavicle", "shoulder01", "upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist"]
BONES = ["root", "spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head"] + [f"{n}.{s}" for s in "LR" for n in SIDE]
BI = {n: i for i, n in enumerate(BONES)}


def owner():
    """Every bone of the full skeleton → the kept bone it rides on (fingers on the wrist, the face on the head)."""
    b = B.base()
    out = []
    for n in b.order:
        while n not in BI:
            n = b.bones[n]["parent"] or "root"
        out.append(BI[n])
    return np.array(out)


def fold(W):
    """Full weights → the kept bones, the four heaviest of each vertex, in 255ths that sum to 255."""
    o = owner()
    K = np.zeros((len(W), len(BONES)))
    for i, k in enumerate(o):
        K[:, k] += W[:, i]
    top = np.argsort(-K, 1, kind="stable")[:, :4]
    w = np.take_along_axis(K, top, 1)
    w = w / w.sum(1, keepdims=True)
    q = np.floor(w * 255 + 0.5).astype(int)
    q[:, 0] += 255 - q.sum(1)
    top = np.where(q > 0, top, 0)
    return top.astype(np.uint8), q.astype(np.uint8)


def matrices(p, pose):
    G, pos = p.solve(pose)
    R = np.array([G[n] for n in BONES])
    t = np.array([pos[n] - G[n] @ p.head[n] for n in BONES])
    return R, t


def unpose(p, pose, v, n, j, w):
    """Posed vertices and normals → the rest pose, by the inverse of the linear blend the phone does."""
    R, t = matrices(p, pose)
    ww = w / 255.0
    A = np.einsum("vk,vkab->vab", ww, R[j])
    b = np.einsum("vk,vka->va", ww, t[j])
    v0 = np.linalg.solve(A, (v - b)[..., None])[..., 0]
    n0 = np.einsum("vba,vb->va", A, n)
    return v0, n0 / (np.linalg.norm(n0, axis=1, keepdims=True) + 1e-12)


class Part:
    """One posed part: positions, normals, uv, occlusion a corner; triangles; its full skin weights by vertex."""

    def __init__(self, mat, v, f, uv, W, ao=None):
        self.mat, self.v, self.f, self.uv, self.W, self.ao = mat, v, f, uv, W, ao


def cut(objs, weights, budget, ao=True, ratio_of=None):
    """Decimates each Blender object to `budget[mat]` triangles, bakes occlusion on the full figure, → [Part]."""
    if ao:
        D.bake_ao(objs, 64, 0.3)
    out = []
    for o, (v0, W) in zip(objs, weights):
        mat = o.data.materials[0].name.split(".")[0]
        tri = sum(len(q.vertices) - 2 for q in o.data.polygons)
        want = budget.get(o.name.rsplit("_", 1)[0], budget.get(mat, 400))
        t = o.modifiers.new("tri", "TRIANGULATE")
        t.quad_method = "FIXED"
        if tri > want:
            d = o.modifiers.new("thin", "DECIMATE")
            d.ratio = want / tri
            d.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get()
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        nv, nl = len(me.vertices), len(me.loops)
        co = np.zeros(nv * 3)
        me.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)
        no = np.zeros(nl * 3)
        me.corner_normals.foreach_get("vector", no)
        no = no.reshape(-1, 3)
        lv = np.zeros(nl, int)
        me.loops.foreach_get("vertex_index", lv)
        tl = np.zeros(len(me.loop_triangles) * 3, int)
        me.loop_triangles.foreach_get("loops", tl)
        uv = np.zeros((nl, 2))
        if me.uv_layers:
            u = np.zeros(nl * 2)
            me.uv_layers[0].uv.foreach_get("vector", u)
            uv = u.reshape(-1, 2)
        occ = np.ones(nl)
        if "AO" in me.color_attributes:
            c = np.zeros(nl * 4)
            me.color_attributes["AO"].data.foreach_get("color", c)
            occ = c.reshape(-1, 4)[:, 0]
        # one occlusion a vertex: the mean of its corners (a bake's corners differ by noise only)
        s = np.zeros(nv)
        k = np.zeros(nv)
        np.add.at(s, lv, occ)
        np.add.at(k, lv, 1)
        occ = (s / np.maximum(k, 1))[lv]
        near = cKDTree(v0).query(co)[1]
        part = Part(mat, co[lv], tl.reshape(-1, 3), uv, W[near][lv], occ)
        part.n = no
        out.append(part)
    return out


def join(parts, index):
    """Parts → one corner soup with a part index a corner."""
    v, n, uv, W, ao, ix, f, k = [], [], [], [], [], [], [], 0
    for p in parts:
        v.append(p.v), n.append(p.n), uv.append(p.uv), W.append(p.W), ao.append(p.ao)
        ix.append(np.full(len(p.v), index(p.mat)))
        f.append(p.f + k)
        k += len(p.v)
    return [np.concatenate(x) for x in (v, n, uv, W, ao, ix, f)]


def weld(cols, f):
    """Quantized corner columns (int arrays) → unique vertices in a canonical order, and the triangles on them."""
    flat = np.concatenate([c.astype(np.int64).reshape(len(c), -1) for c in cols], 1)
    _, first, inv = np.unique(flat, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    t = inv[f]
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    # each triangle starts at its lowest vertex, the list sorted, then vertices renumbered by first use (the cache)
    r = np.argmin(t, 1)
    t = np.stack([t[np.arange(len(t)), (r + i) % 3] for i in range(3)], 1)
    t = t[np.lexsort((t[:, 2], t[:, 1], t[:, 0]))]
    order, seen = np.unique(t.reshape(-1), return_index=True)
    order = order[np.argsort(seen)]
    renum = np.full(len(first), -1)
    renum[order] = np.arange(len(order))
    return [c[first][order] for c in cols], renum[t]


class Glb:
    def __init__(self):
        self.g = dict(asset=dict(version="2.0", generator="joulz rigged.py"), extensionsRequired=["KHR_mesh_quantization"], extensionsUsed=["KHR_mesh_quantization"],
                      accessors=[], bufferViews=[], meshes=[], nodes=[], scenes=[dict(nodes=[])], scene=0)
        self.b = bytearray()
        self.bounds = {}

    def view(self, a, target=None, stride=None):
        while len(self.b) % 4:
            self.b.append(0)
        v = dict(buffer=0, byteOffset=len(self.b), byteLength=a.nbytes)
        if target:
            v["target"] = target
        if stride:
            v["byteStride"] = stride
        self.b += a.tobytes()
        self.g["bufferViews"].append(v)
        return len(self.g["bufferViews"]) - 1

    def acc(self, a, kind, ctype, norm=False, target=34962, **k):
        d = dict(bufferView=self.view(a, target, None if target == 34963 else a.shape[1] * a.itemsize), componentType=ctype, count=len(a) if target != 34963 else a.size, type=kind)
        if norm:
            d["normalized"] = True
        d.update(k)
        self.g["accessors"].append(d)
        return len(self.g["accessors"]) - 1

    def prop(self, name, v, n, f, uv=None, colour=None, j=None, w=None):
        """Float corner data → one quantized prop."""
        lo, hi = v.min(0), v.max(0)
        c, h = (lo + hi) / 2, float(max((hi - lo).max() / 2, 1e-6))
        qp = np.zeros((len(v), 4), np.int16)
        qp[:, :3] = np.floor((v - c) / h * 32767 + 0.5).clip(-32767, 32767)
        qn = np.zeros((len(v), 4), np.int8)
        qn[:, :3] = np.floor(n * 127 + 0.5).clip(-127, 127)
        cols, keys = [qp, qn], ["POSITION", "NORMAL"]
        if uv is not None:
            cols.append(np.floor(np.stack([uv[:, 0], 1 - uv[:, 1]], 1).clip(0, 1) * 65535 + 0.5).astype(np.uint16))
            keys.append("TEXCOORD_0")
        if colour is not None:
            cols.append(colour.astype(np.uint8))
            keys.append("COLOR_0")
        if j is not None:
            cols += [j, w]
            keys += ["JOINTS_0", "WEIGHTS_0"]
        cols, f = weld(cols, f)
        at = {}
        for k, a in zip(keys, cols):
            if k == "POSITION":
                at[k] = self.acc(a, "VEC3", 5122, True, min=[int(x) for x in a[:, :3].min(0)], max=[int(x) for x in a[:, :3].max(0)])
            elif k == "NORMAL":
                at[k] = self.acc(a, "VEC3", 5120, True)
            elif k == "TEXCOORD_0":
                at[k] = self.acc(a, "VEC2", 5123, True)
            elif k == "COLOR_0":
                at[k] = self.acc(a, "VEC4", 5121, True)
            elif k == "JOINTS_0":
                at[k] = self.acc(a, "VEC4", 5121)
            else:
                at[k] = self.acc(a, "VEC4", 5121, True)
        ix = self.acc(f.astype(np.uint16).reshape(-1), "SCALAR", 5123, target=34963)
        self.g["meshes"].append(dict(primitives=[dict(attributes=at, indices=ix)]))
        self.g["nodes"].append(dict(name=name, mesh=len(self.g["meshes"]) - 1, translation=[round(float(x), 6) for x in c], scale=[round(h, 6)] * 3))
        self.g["scenes"][0]["nodes"].append(len(self.g["nodes"]) - 1)
        self.bounds[name] = dict(min=[round(float(x), 5) for x in lo], max=[round(float(x), 5) for x in hi])
        print(f"  {name}: {len(f)} triangles, {len(cols[0])} vertices")

    def bytes(self):
        while len(self.b) % 4:
            self.b.append(0)
        self.g["buffers"] = [dict(byteLength=len(self.b))]
        js = json.dumps(self.g, sort_keys=True, separators=(",", ":")).encode()
        js += b" " * (-len(js) % 4)
        return b"".join([struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(self.b)), struct.pack("<I4s", len(js), b"JSON"), js, struct.pack("<I4s", len(self.b), b"BIN\0"), bytes(self.b)])


def figure_props(glb, name, p, pose, parts, kit, shift=None, bare=()):
    """Writes a posed figure's parts as rest-pose props: `<name>_skin`, `<name>_shirt` and `<name>_kit` (the rest, by index).
    `bare`: parts that would have their own texture but go in the kit, plain."""
    groups = dict(skin=[], shirt=[], kit=[])
    for q in parts:
        groups[q.mat if q.mat in ("skin", "shirt") and q.mat not in bare else "kit"].append(q)
    for g, ps in groups.items():
        if not ps:
            continue
        v, n, uv, W, ao, ix, f = join(ps, lambda m: kit.index(m) if m in kit else 0)
        j, w = fold(W)
        v, n = unpose(p, pose, v, n, j, w)
        if shift is not None:
            v = v + shift
        c = np.zeros((len(v), 4), np.uint8)
        c[:, 0] = np.round(ao.clip(0, 1) * 31) * 255 // 31  # 32 steps: a bake's last bit of noise never reaches the file
        c[:, 1] = ix
        c[:, 3] = 255
        glb.prop(f"{name}_{g}", v, n, f, uv if g != "kit" else None, c, j, w)


def rig_data(p):
    """What athleteRig.ts needs of a person: every kept bone's rest head, the ankle, and each hand's own directions."""
    r = lambda a: [round(float(x), 5) for x in a]
    return dict(head={n: r(p.head[n]) for n in BONES}, hand={s: dict(f=r(p.rest[s]["f"]), p=r(p.rest[s]["p"])) for s in "LR"}, height=p.height)


def skin_webp(path, size, q=78):
    buf = io.BytesIO()
    Image.open(path).convert("RGB").resize((size, size), Image.LANCZOS).save(buf, "WEBP", quality=q, method=6)
    return buf.getvalue()
