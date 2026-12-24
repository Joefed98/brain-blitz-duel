"""python -I model3d.py <out dir> <POSE>[@fine] … : the lit 3D Captain, a pose a file (captain-<POSE>.glb), for the engine's materials in captain3d.ts.
Each corner of the mesh carries two things the light needs: how open it is to the sky (red) and how sharp an edge it stands on (green)."""
import multiprocessing as mp, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def edges(v, f, n):
    """How sharply the surface turns outward at each corner, 1 over units."""
    import numpy as np
    i = np.concatenate([f[:, k] for k in range(f.shape[1])]); j = np.concatenate([f[:, (k + 1) % f.shape[1]] for k in range(f.shape[1])])
    i, j = np.concatenate([i, j]), np.concatenate([j, i])
    d = v[j] - v[i]
    c = ((n[j] - n[i]) * d).sum(1) / np.maximum((d * d).sum(1), 1e-9)
    s, w = np.zeros(len(v)), np.zeros(len(v))
    np.add.at(s, i, c); np.add.at(w, i, 1)
    s = s / np.maximum(w, 1)
    t = np.zeros(len(v)); np.add.at(t, i, s[j])  # once smoothed
    return 0.5 * s + 0.5 * t / np.maximum(w, 1)


def one(a):
    import bpy, numpy as np
    import human, poses
    out, what = a
    name, _, fine = what.partition("@")
    pose = {k: v for k, v in getattr(poses, name).items() if k != "mask"}
    parts, J = human.build(pose, float(fine or 1.1))
    parts.pop("capebolt", None)  # the bolt is printed on the cape: its outline rides in the cape's blue channel
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.world = bpy.data.worlds.new("w"); sc.world.light_settings.distance = 0.55
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = int(os.environ.get("RAYS", 10)); sc.cycles.use_denoising = False
    sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("THREADS", 2))
    mat = bpy.data.materials.new("m"); mat.use_nodes = True
    vc = mat.node_tree.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Color"
    mat.node_tree.links.new(vc.outputs["Color"], mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    obs = []
    for n, part in parts.items():
        v, f = part
        me = bpy.data.meshes.new(n)
        v, f = np.asarray(v, np.float32), np.asarray(f, np.int32)
        me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel())
        me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel())
        me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, f.shape[1], dtype=np.int32))
        me.update(calc_edges=True); me.shade_smooth()
        if getattr(part, "n", None) is not None:
            me.normals_split_custom_set_from_vertices(part.n.tolist())
        me.color_attributes.new("ao", "FLOAT_COLOR", "POINT"); me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        me.color_attributes.active_color = me.color_attributes["ao"]
        me.materials.append(mat)
        ob = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(ob); obs.append(ob)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    for o, (n, part) in zip(obs, parts.items()):
        me, (v, f) = o.data, part
        c = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes["ao"].data.foreach_get("color", c)
        c = c.reshape(-1, 4)
        nn = getattr(part, "n", None)
        if nn is None:
            nn = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("normal", nn); nn = nn.reshape(-1, 3)
        e = edges(np.asarray(v, float), np.asarray(f), np.asarray(nn, float))
        fi = np.asarray(f); i = np.concatenate([fi[:, k] for k in range(fi.shape[1])]); j = np.concatenate([fi[:, (k + 1) % fi.shape[1]] for k in range(fi.shape[1])])
        i, j = np.concatenate([i, j]), np.concatenate([j, i]); w = np.bincount(i, minlength=len(c)) + 1.0
        for _ in range(5):  # few rays a corner, evened out over the surface
            c[:, 0] = (np.bincount(i, c[j, 0], minlength=len(c)) + c[:, 0]) / w
        c[:, 1], c[:, 2], c[:, 3] = np.clip((e - 18) / 70, 0, 1), 1, 1
        if n == "cape":
            assert len(J["capebolt"]) == len(c)
            c[:, 2] = np.clip(0.5 + 6 * J["capebolt"], 0, 1)
        me.color_attributes["Color"].data.foreach_set("color", c.ravel())
        me.color_attributes.remove(me.color_attributes["ao"])
        me.color_attributes.active_color = me.color_attributes["Color"]; me.color_attributes.render_color_index = 0
        o.select_set(True)
    path = f"{out}/captain-{name}.glb"
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=True, export_normals=True, export_texcoords=False, export_materials="EXPORT", export_cameras=False, export_lights=False, export_animations=False)
    return f"{name} {os.path.getsize(path) // 1024} KB head {J['hed'].round(3).tolist()}"


if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    with mp.get_context("spawn").Pool(int(os.environ.get("JOBS", 3)), maxtasksperchild=1) as p:
        for r in p.imap_unordered(one, [(out, n) for n in sys.argv[2:]]):
            print("GLB", r, flush=True)
