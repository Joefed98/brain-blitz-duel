"""
Cuts a signed mockup's model down for phones (Dec 2026; display only). Used by curling/live.py and homerun/live.py.

A mockup's .glb is imported part by part (one part a material), each part is thinned to its own share of its triangles,
and the plain-coloured parts are gathered into two materials, matt and shiny, with the parts' own colours (times the
mockup's baked shading, where it has any) kept on the vertices. So a figure costs one draw call a texture plus two.
"""
import json
import math
import struct

import bpy
from common import export_glb, quantize_glb, read_glb, accessor_values

SHINY = ("helm", "vis", "slider", "pole", "shoe", "trim", "helmet", "bat", "eye", "iris", "ball")


def load(path, name=None):
    """The file's mesh objects in the scene, by node name (rotations and scales applied)."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    new = [o for o in bpy.data.objects if o not in before]
    out = {}
    for o in new:
        if o.type != "MESH":
            continue
        m = o.matrix_world.copy()
        o.parent = None
        o.data.transform(m)
        o.matrix_world.identity()
        out[o.name] = o
    for o in new:
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    return out


def split(ob):
    """One object a material: {material name: object}."""
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    if len(ob.data.materials) > 1:
        before = set(bpy.data.objects)
        bpy.ops.mesh.separate(type="MATERIAL")
        parts = [ob] + [o for o in bpy.data.objects if o not in before]
    else:
        parts = [ob]
    return {p.material_slots[0].material.name.split(".")[0]: p for p in parts}


def thin(ob, share, angle=40.0, planar=False):
    """Keeps about `share` of a part's triangles; its normals are worked out afresh, creased past `angle`."""
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    if ob.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.00005)
    bpy.ops.object.mode_set(mode="OBJECT")
    if planar:
        d = ob.modifiers.new("d", "DECIMATE")
        d.decimate_type = "DISSOLVE"
        d.angle_limit = math.radians(2)
        bpy.ops.object.modifier_apply(modifier="d")
    if share < 1:
        d = ob.modifiers.new("d", "DECIMATE")
        d.ratio = share
        bpy.ops.object.modifier_apply(modifier="d")
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle), keep_sharp_edges=False)


def colours(path):
    """Each material's own colour (linear) and whether it has a picture, as the file says it."""
    gltf, _ = read_glb(path.read_bytes())
    out = {}
    for m in gltf["materials"]:
        p = m.get("pbrMetallicRoughness", {})
        out[m["name"]] = (p.get("baseColorFactor", [1, 1, 1, 1]), "baseColorTexture" in p)
    return out


def no_uvs(ob):
    while ob.data.uv_layers:
        ob.data.uv_layers.remove(ob.data.uv_layers[0])


def paint(ob, rgb):
    """Multiplies the part's vertex colours (white where it has none) by a linear colour."""
    me = ob.data
    ca = me.color_attributes
    old = ca[0] if len(ca) else None
    n = len(me.vertices)
    sums = [[0.0, 0.0, 0.0, 0] for _ in range(n)]
    if old is not None:
        if old.domain == "POINT":
            for i, d in enumerate(old.data):
                sums[i] = [*d.color[:3], 1]
        else:
            for l, d in zip(me.loops, old.data):
                s = sums[l.vertex_index]
                for k in range(3):
                    s[k] += d.color[k]
                s[3] += 1
    while len(ca):
        ca.remove(ca[0])
    a = ca.new("Color", "FLOAT_COLOR", "POINT")
    for i, s in enumerate(sums):
        c = [s[k] / s[3] for k in range(3)] if s[3] else [1, 1, 1]
        a.data[i].color = (*[min(1.0, c[k] * rgb[k]) for k in range(3)], 1)
    ca.active_color = a
    ca.render_color_index = 0


def dyed(mat):
    """Takes the material's colour from the vertex colours (the exporter writes them only for a material that reads them)."""
    t = mat.node_tree
    n = t.nodes.new("ShaderNodeVertexColor")
    n.layer_name = "Color"
    t.links.new(n.outputs["Color"], next(x for x in t.nodes if x.type == "BSDF_PRINCIPLED").inputs["Base Color"])
    return mat


def join(parts, name):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    ob = parts[0]
    ob.name = name
    ob.data.name = name
    return ob


def by_material(objs):
    """A model of many nodes as one object a material."""
    sets = {}
    for ob in objs.values():
        for k, p in split(ob).items():
            sets.setdefault(k, []).append(p)
    return {k: join(ps, k) for k, ps in sets.items()}


def figure(path, node, name, shares, matt, shiny, textures, default=0.2, dye=None, keep=(), crease=40.0):
    """
    A person cut down: his textured parts keep their own material (shared by name in `textures`), the rest go into matt or
    shiny. `node` None: the file is a node a part. `dye`: a part's colour (linear) in place of the file's; `keep`: parts
    that keep their lie on a picture the browser paints.
    """
    parts = by_material(load(path)) if node is None else split(load(path)[node])
    file = colours(path)
    for k, p in parts.items():
        thin(p, shares.get(k, default), crease)
        mat = p.material_slots[0].material
        rgb, tex = file[k]
        if tex or k in keep:
            textures.setdefault(k, mat)
            paint(p, (1, 1, 1))
            p.material_slots[0].material = textures[k]
        else:
            paint(p, (dye or {}).get(k, rgb))
            for d in p.data.uv_layers[0].data if p.data.uv_layers else ():
                d.uv = (0, 0)
            p.material_slots[0].material = shiny if k in SHINY else matt
    ob = join(list(parts.values()), name)
    merge_slots(ob)
    print(name, sum(len(f.vertices) - 2 for f in ob.data.polygons), "tris")
    return ob


def merge_slots(ob):
    """One slot a material."""
    mats = []
    to = []
    for s in ob.material_slots:
        if s.material not in mats:
            mats.append(s.material)
        to.append(mats.index(s.material))
    idx = [to[f.material_index] for f in ob.data.polygons]
    ob.data.materials.clear()
    for m in mats:
        ob.data.materials.append(m)
    for f, i in zip(ob.data.polygons, idx):
        f.material_index = i


def byte_colours(raw):
    """The exporter's 16-bit or float vertex colours as bytes (read by three.js unchanged); no place on a picture for a part that has none."""
    gltf, bin_ = read_glb(raw)
    bin_ = bytearray(bin_)
    done = {}
    for mesh in gltf["meshes"]:
        for prim in mesh["primitives"]:
            if "baseColorTexture" not in gltf["materials"][prim["material"]].get("pbrMetallicRoughness", {}):
                prim["attributes"].pop("TEXCOORD_0", None)
            i = prim["attributes"].get("COLOR_0")
            if i is None:
                continue
            for extra in [k for k in prim["attributes"] if k.startswith("COLOR_") and k != "COLOR_0"]:
                del prim["attributes"][extra]
            if i not in done:
                acc = gltf["accessors"][i]
                k = 1 / 65535 if acc["componentType"] == 5123 else 1 / 255 if acc["componentType"] == 5121 else 1
                vals = accessor_values(gltf, bytes(bin_), i)
                while len(bin_) % 4:
                    bin_.append(0)
                at = len(bin_)
                for v in vals:
                    c = [max(0, min(255, round(x * k * 255))) for x in v[:3]]
                    bin_ += bytes([*c, 255])
                gltf["bufferViews"].append({"buffer": 0, "byteOffset": at, "byteLength": len(vals) * 4})
                gltf["accessors"].append({"bufferView": len(gltf["bufferViews"]) - 1, "componentType": 5121, "normalized": True, "count": len(vals), "type": "VEC4"})
                done[i] = len(gltf["accessors"]) - 1
            prim["attributes"]["COLOR_0"] = done[i]
    gltf["buffers"] = [{"byteLength": len(bin_)}]
    return write_glb(gltf, bin_)


def bare_uvs(raw):
    """Gives a part without a place on a picture an empty one (an accessor with no data is all noughts and costs nothing), so a figure's parts can be merged."""
    gltf, bin_ = read_glb(raw)
    for mesh in gltf["meshes"]:
        some = any("TEXCOORD_0" in p["attributes"] for p in mesh["primitives"])
        for p in mesh["primitives"]:
            if some and "TEXCOORD_0" not in p["attributes"]:
                gltf["accessors"].append({"componentType": 5126, "count": gltf["accessors"][p["attributes"]["POSITION"]]["count"], "type": "VEC2"})
                p["attributes"]["TEXCOORD_0"] = len(gltf["accessors"]) - 1
    return write_glb(gltf, bin_)


def write_glb(gltf, bin_):
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    bin_ = bytes(bin_) + b"\0" * (-len(bin_) % 4)
    return struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(bin_)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(bin_), 0x004E4942) + bin_


def pack(tmp, objects):
    export_glb(tmp, objects)
    return bare_uvs(quantize_glb(byte_colours(tmp.read_bytes())))
