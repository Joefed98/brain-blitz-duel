"""Bakes the tanks and the gun for the 3D engine: one atlas each (colour with its wear and soot, roughness, metal), tracks apart."""
import valley
from valley import *
def flat(root):
    """Everything under root as plain meshes with their modifiers applied."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in [c for c in root.children_recursive if c.type in ("MESH", "CURVE")]:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg); me.transform(o.matrix_world); n = bpy.data.objects.new(o.name, me)
        if not me.materials and o.data.materials: me.materials.append(o.data.materials[0])
        bpy.context.collection.objects.link(n); out.append(n)
    return out
def join(obs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o
def bake(o, size, tag):
    s = bpy.context.scene; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name="uv"); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0015, area_weight=0.6); bpy.ops.object.mode_set(mode="OBJECT")
    mats = [m for m in o.data.materials if m]; ims = {}
    def run(kind, what):
        im = bpy.data.images.new(tag + what, size, size, alpha=False); im.generated_color = (0.2, 0.2, 0.17, 1); nd = []
        if what != "c": im.colorspace_settings.name = "Non-Color"
        for m in mats:
            n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = im; m.node_tree.nodes.active = n; nd.append((m, n))
        s.render.bake.margin = 6; s.render.bake.use_clear = False
        if kind == "DIFFUSE": bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"})
        else: bpy.ops.object.bake(type=kind)
        for m, n in nd: m.node_tree.nodes.remove(n)
        ims[what] = im; return im
    # Metal hides the diffuse colour, so colour and metal are baked through emission.
    keep = []
    for m in mats:
        n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; out = next(x for x in n if x.type == "OUTPUT_MATERIAL"); e = n.new("ShaderNodeEmission"); i = b.inputs["Base Color"]
        if i.links: l.new(i.links[0].from_socket, e.inputs[0])
        else: e.inputs[0].default_value = i.default_value
        l.new(e.outputs[0], out.inputs[0]); keep.append((m, b, out, e))
    run("EMIT", "c")
    for m, b, out, e in keep:
        for k in list(e.inputs[0].links): m.node_tree.links.remove(k)
        r = b.inputs["Roughness"]; mt = b.inputs["Metallic"].default_value; c = m.node_tree.nodes.new("ShaderNodeCombineColor"); c.inputs[0].default_value = 1; c.inputs[2].default_value = mt
        if r.links: m.node_tree.links.new(r.links[0].from_socket, c.inputs[1])
        else: c.inputs[1].default_value = r.default_value
        m.node_tree.links.new(c.outputs[0], e.inputs[0])
    run("EMIT", "m"); o.data.materials.clear(); mm = bpy.data.materials.new(tag); mm.use_nodes = True; n, l = mm.node_tree.nodes, mm.node_tree.links; b = n["Principled BSDF"]
    for p in o.data.polygons: p.material_index = 0
    t = n.new("ShaderNodeTexImage"); t.image = ims["c"]; l.new(t.outputs[0], b.inputs["Base Color"]); u = n.new("ShaderNodeTexImage"); u.image = ims["m"]; sp = n.new("ShaderNodeSeparateColor"); l.new(u.outputs[0], sp.inputs[0]); l.new(sp.outputs[1], b.inputs["Roughness"]); l.new(sp.outputs[2], b.inputs["Metallic"]); o.data.materials.append(mm)
    for im in ims.values(): im.pack()
def ship(name, obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    p = str(ASSETS / f"bastion/{name}.glb"); bpy.ops.export_scene.gltf(filepath=p, use_selection=True, export_apply=True, export_format="GLB", export_image_format="WEBP", export_image_quality=90); print("wrote", name, os.path.getsize(p) // 1024, "KB", flush=True)
for nm, fn, sz in (("heavy", heavy, 2048), ("medium", medium, 2048), ("scout", scout, 2048)):
    if not want(nm): continue
    reset(8); bpy.context.scene.cycles.use_denoising = False; r, HH, T = fn(); tz = tuple(T.location); fl = flat(r)
    # Which mesh came from where: tracks, hull, turret; the lit parts keep their own glow.
    src = [c for c in r.children_recursive if c.type in ("MESH", "CURVE")]; inT = {o.name for o in T.children_recursive}; A = {"hull": [], "turret": [], "tracks": [], "glow": []}
    for s0, o in zip(src, fl):
        mn = o.data.materials[0].name if o.data.materials else ""; k = "glow" if mn.startswith(("lamp",)) else "tracks" if s0.name.startswith("link") else "turret" if s0.name in inT else "hull"; A[k].append(o)
    for o in list(r.children_recursive) + [r]: bpy.data.objects.remove(o)
    for m in bpy.data.materials: 
        if m.name.startswith("lens"): m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0
    parts = [join(v, k) for k, v in A.items() if v]
    for o in parts:
        if o.name == "hull": bake(o, sz, nm + "H")
        if o.name == "turret": o.data.transform(Matrix.Translation(-Vector(tz))); o.location = tz; bpy.context.view_layer.update(); bake(o, 1024, nm + "T")
        if o.name == "tracks":
            o.data.materials.clear(); m = Mat("trackmat", "#4d4a48", .55, .55); o.data.materials.append(m.m)
            for p in o.data.polygons: p.material_index = 0
    ship(nm, parts)
if want("wallgun"):
    reset(8); bpy.context.scene.cycles.use_denoising = False; r = wallgun(0, 0.20); r.location = (0, 0, 0); r.scale = (1, 1, 1); fl = flat(r); [bpy.data.objects.remove(o) for o in list(r.children_recursive) + [r]]; o = join(fl, "gun"); bake(o, 2048, "gun"); ship("wallgun", [o])
if want("shell"):
    reset(8); e = shells(1); e.location = (0, 0, 0); e.scale = (1, 1, 1); fl = [o for o in flat(e) if o.data.materials and o.data.materials[0].name.startswith("shell")]
    for m in bpy.data.materials:
        if m.use_nodes and m.name.startswith("shell"):
            i = m.node_tree.nodes["Principled BSDF"].inputs["Normal"]; [m.node_tree.links.remove(k) for k in list(i.links)]
    [bpy.data.objects.remove(o) for o in list(e.children_recursive) + [e]]; o = join(fl, "shell"); o.data.transform(Matrix.Translation((.29, 0, 0))); ship("shell", [o])
