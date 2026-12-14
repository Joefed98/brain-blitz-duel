"""
The 3D engine's Blender pipeline, shared by every game's script in scripts/three-art/ (14 Dec 2026; display only, never
read by a sim).

Each game's script builds its models, materials and baked textures with bpy (Blender as a Python module from a venv
outside the repo), exports one .glb with Blender's own glTF exporter (WebP textures), then compresses it here:

  * KHR_mesh_quantization: positions to normalized int16 (the node's scale carries each mesh's extent back), normals
    to normalized int8, texture coordinates to normalized uint16; indices keep Blender's triangles, put in one canonical order. three.js's
    GLTFLoader reads this with no decoder (Draco would need a 280 KB decoder; the bpy wheel on PyPI has no Draco bridge
    either, `libbf_intern_draco_bridge.so`);
  * buffers repacked in a fixed order, the JSON written with sorted keys and no whitespace, 4-byte aligned chunks.

Deterministic: fixed node inputs, one bake sample on one thread, the exporter's fixed WebP quality, no timestamps; the
same bytes every run on the same Blender (bpy 5.3) and libwebp. `--check` rebuilds and compares without writing.

Writes public/3d/<game>/<game>.glb and src/lib/three/games/<game>3d.data.ts (the URL with a content hash, the bytes,
and each prop's bounds in its own unit frame, which the bounds check compares with what the renderer draws).
"""
import hashlib
import json
import struct
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parent.parent.parent


def srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hexc(h, a=1.0):
    h = h.lstrip("#")
    return (srgb_to_linear(int(h[0:2], 16)), srgb_to_linear(int(h[2:4], 16)), srgb_to_linear(int(h[4:6], 16)), a)


def fresh_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 1
    sc.cycles.use_denoising = False
    sc.cycles.seed = 0
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 1
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    return sc


def principled(name, colour, metallic=0.0, roughness=0.5, alpha=1.0, coat=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hexc(colour) if isinstance(colour, str) else colour
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.surface_render_method = "BLENDED"
    return mat


def assign(ob, *mats):
    """Puts `mats` in the object's material slots in order (faces keep their material index)."""
    slots = ob.data.materials
    while len(slots) < len(mats):
        slots.append(None)
    for i, m in enumerate(mats):
        slots[i] = m
    while len(slots) > len(mats):
        slots.pop()


def export_glb(path, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_image_format="WEBP",
        export_image_quality=82,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_extras=False,
    )


# ----------------------------------------------------------------------------------------------- glb compression

COMP = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}
NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read_glb(data):
    magic, version, length = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67 and version == 2
    jlen, jtype = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20 : 20 + jlen])
    off = 20 + jlen
    blen, btype = struct.unpack_from("<II", data, off)
    return gltf, bytearray(data[off + 8 : off + 8 + blen])


def accessor_values(gltf, bin_, idx):
    acc = gltf["accessors"][idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    fmt, size = COMP[acc["componentType"]]
    n = NCOMP[acc["type"]]
    stride = bv.get("byteStride", size * n)
    base = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    out = []
    for i in range(acc["count"]):
        out.append(struct.unpack_from("<" + fmt * n, bin_, base + i * stride))
    return out


def quantize_glb(raw):
    """Rewrites the exporter's float attributes as KHR_mesh_quantization data and repacks the buffer."""
    gltf, bin_ = read_glb(raw)
    blobs = []  # (bytes, target)

    def add_view(data, target=None):
        blobs.append((bytes(data), target))
        return len(blobs) - 1

    new_acc = []
    remap = {}

    def put_acc(acc):
        new_acc.append(acc)
        return len(new_acc) - 1

    # Each mesh: its position extent, carried by the nodes that use it.
    mesh_extent = {}
    for mi, mesh in enumerate(gltf.get("meshes", [])):
        ext = 0.0
        for prim in mesh["primitives"]:
            for v in accessor_values(gltf, bin_, prim["attributes"]["POSITION"]):
                ext = max(ext, *(abs(c) for c in v))
        mesh_extent[mi] = ext if ext > 0 else 1.0

    def quant(idx, kind, extent=1.0):
        key = (idx, kind)
        if key in remap:
            return remap[key]
        acc = gltf["accessors"][idx]
        vals = accessor_values(gltf, bin_, idx)
        n = NCOMP[acc["type"]]
        if kind == "pos":
            q = [tuple(max(-32767, min(32767, round(c / extent * 32767))) for c in v) for v in vals]
            fmt, ctype, pad = "h", 5122, 4  # VEC3 int16, padded to 8 bytes a vertex
            data = bytearray()
            for v in q:
                data += struct.pack("<hhhh", *v, 0)
            mn = [min(v[i] for v in q) for i in range(3)]
            mx = [max(v[i] for v in q) for i in range(3)]
            view = add_view(data, 34962)
            out = put_acc({"bufferView": view, "componentType": ctype, "normalized": True, "count": len(q), "type": "VEC3", "min": mn, "max": mx})
            gltf["_strides"][view] = 8
        elif kind == "nrm":
            data = bytearray()
            for v in vals:
                data += struct.pack("<bbbb", *(max(-127, min(127, round(c * 127))) for c in v), 0)
            view = add_view(data, 34962)
            out = put_acc({"bufferView": view, "componentType": 5120, "normalized": True, "count": len(vals), "type": "VEC3"})
            gltf["_strides"][view] = 4
        elif kind == "uv":
            data = bytearray()
            for v in vals:
                data += struct.pack("<HH", *(max(0, min(65535, round(c * 65535))) for c in v))
            view = add_view(data, 34962)
            out = put_acc({"bufferView": view, "componentType": 5123, "normalized": True, "count": len(vals), "type": "VEC2"})
        else:  # indices and anything else: copied as they are (triangles put in one canonical order, below)
            fmt, size = COMP[acc["componentType"]]
            if kind == "idx" and len(vals) % 3 == 0:
                # Blender's exporter can write the same triangles in a different order from run to run; each triangle
                # is turned (winding kept) to start at its lowest index and the list sorted, so --check is byte for byte.
                flat = [v[0] for v in vals]
                tris = [tuple(flat[i : i + 3]) for i in range(0, len(flat), 3)]
                tris = sorted(min(t[k:] + t[:k] for k in range(3)) for t in tris)
                vals = [(i,) for t in tris for i in t]
            data = bytearray()
            for v in vals:
                data += struct.pack("<" + fmt * n, *v)
            view = add_view(data, 34963 if kind == "idx" else None)
            a = {"bufferView": view, "componentType": acc["componentType"], "count": acc["count"], "type": acc["type"]}
            for k in ("min", "max", "normalized"):
                if k in acc:
                    a[k] = acc[k]
            out = put_acc(a)
        remap[key] = out
        return out

    gltf["_strides"] = {}
    for mi, mesh in enumerate(gltf.get("meshes", [])):
        for prim in mesh["primitives"]:
            at = prim["attributes"]
            for name in list(at):
                if name == "POSITION":
                    at[name] = quant(at[name], "pos", mesh_extent[mi])
                elif name == "NORMAL":
                    at[name] = quant(at[name], "nrm")
                elif name.startswith("TEXCOORD"):
                    at[name] = quant(at[name], "uv")
                else:
                    at[name] = quant(at[name], "copy")
            if "indices" in prim:
                prim["indices"] = quant(prim["indices"], "idx")
    for node in gltf.get("nodes", []):
        if "mesh" in node:
            e = mesh_extent[node["mesh"]]
            s = node.get("scale", [1, 1, 1])
            node["scale"] = [s[0] * e, s[1] * e, s[2] * e]
            # Children of a scaled node would be scaled too: the scripts export flat scenes only.
            assert not node.get("children"), "quantize_glb: nested nodes are not supported"
    # Images: their buffer views copied unchanged.
    for img in gltf.get("images", []):
        bv = gltf["bufferViews"][img["bufferView"]]
        start = bv.get("byteOffset", 0)
        img["bufferView"] = add_view(bin_[start : start + bv["byteLength"]])
    strides = gltf.pop("_strides")
    out_bin = bytearray()
    views = []
    for i, (data, target) in enumerate(blobs):
        while len(out_bin) % 4:
            out_bin.append(0)
        v = {"buffer": 0, "byteOffset": len(out_bin), "byteLength": len(data)}
        if target:
            v["target"] = target
        if i in strides:
            v["byteStride"] = strides[i]
        views.append(v)
        out_bin += data
    while len(out_bin) % 4:
        out_bin.append(0)
    gltf["accessors"] = new_acc
    gltf["bufferViews"] = views
    gltf["buffers"] = [{"byteLength": len(out_bin)}]
    used = set(gltf.get("extensionsUsed", [])) | {"KHR_mesh_quantization"}
    req = set(gltf.get("extensionsRequired", [])) | {"KHR_mesh_quantization"}
    gltf["extensionsUsed"] = sorted(used)
    gltf["extensionsRequired"] = sorted(req)
    js = json.dumps(gltf, sort_keys=True, separators=(",", ":")).encode()
    while len(js) % 4:
        js += b" "
    total = 12 + 8 + len(js) + 8 + len(out_bin)
    return (
        struct.pack("<III", 0x46546C67, 2, total)
        + struct.pack("<II", len(js), 0x4E4F534A)
        + js
        + struct.pack("<II", len(out_bin), 0x004E4942)
        + bytes(out_bin)
    )


def glb_bounds(data):
    """Each named mesh node's bounds in the scene (dequantized accessor min / max × the node's scale and translation)."""
    gltf, _ = read_glb(data)
    out = {}
    for node in gltf.get("nodes", []):
        if "mesh" not in node:
            continue
        s = node.get("scale", [1, 1, 1])
        t = node.get("translation", [0, 0, 0])
        mn = [float("inf")] * 3
        mx = [float("-inf")] * 3
        for prim in gltf["meshes"][node["mesh"]]["primitives"]:
            acc = gltf["accessors"][prim["attributes"]["POSITION"]]
            k = 1 / 32767 if acc.get("normalized") and acc["componentType"] == 5122 else 1.0
            for i in range(3):
                a, b = acc["min"][i] * k * s[i] + t[i], acc["max"][i] * k * s[i] + t[i]
                mn[i] = min(mn[i], a, b)
                mx[i] = max(mx[i], a, b)
        out[node["name"]] = {"min": [round(x, 5) for x in mn], "max": [round(x, 5) for x in mx]}
    return out


def write_outputs(game, glb, extra_ts=""):
    out_dir = ROOT / "public" / "3d" / game
    out_glb = out_dir / f"{game}.glb"
    data_ts = ROOT / "src" / "lib" / "three" / "games" / f"{game}3d.data.ts"
    h = hashlib.sha256(glb).hexdigest()[:10]
    bounds = glb_bounds(glb)
    text = (
        f"/** {game}'s 3D models (built in Blender by scripts/three-art/{game}.py; display only, never read by a sim). */\n"
        f'export const {game.upper()}_3D_URL = "/3d/{game}/{game}.glb?v={h}";\n'
        f"/** The .glb's size in bytes. */\nexport const {game.upper()}_3D_BYTES = {len(glb)};\n"
        "/** Each prop's bounds in its own frame (scene units, y up), read from the exported file: the bounds check's measure. */\n"
        f"export const {game.upper()}_3D_BOUNDS: Readonly<Record<string, {{ min: readonly number[]; max: readonly number[] }}>> = "
        + json.dumps(bounds, sort_keys=True)
        + ";\n"
        + extra_ts
    )
    if "--check" in sys.argv:
        bad = []
        if not out_glb.exists() or out_glb.read_bytes() != glb:
            bad.append(str(out_glb.relative_to(ROOT)))
        if not data_ts.exists() or data_ts.read_text() != text:
            bad.append(str(data_ts.relative_to(ROOT)))
        if bad:
            print(f"FAIL three-art {game}: differs {bad}")
            sys.exit(1)
        print(f"PASS three-art {game}: {out_glb.name} rebuilt byte for byte ({len(glb)} bytes)")
        return
    out_dir.mkdir(parents=True, exist_ok=True)
    out_glb.write_bytes(glb)
    data_ts.parent.mkdir(parents=True, exist_ok=True)
    data_ts.write_text(text)
    print(f"wrote {out_glb.relative_to(ROOT)} ({len(glb)} bytes) and {data_ts.relative_to(ROOT)}")
