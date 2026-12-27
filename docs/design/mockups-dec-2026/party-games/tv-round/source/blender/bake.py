"""Fits the six signed finishes and the Captain over each pose and keeps every figure as one light object.
Run in cast-codex-4 of codex/joulz-cast-dec26: python bake.py <npz dir> <out dir> <who> [pose ...]"""
import sys, os
from pathlib import Path
src, out, who, *tags = sys.argv[1:]
out = Path(out)
sys.path.insert(0, os.getcwd())
sys.argv = ["forge", "--", src]
import bpy
import forge as f
from picks import r
tags = tags or sorted(p.stem for p in Path(src).glob("*.npz"))
for tag in tags:
    dst = out / f"{who}-{tag}.blend"
    if dst.exists(): continue
    f.who = who
    f.rig(tag)
    dg = bpy.context.evaluated_depsgraph_get()
    obs = [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE") and o.data and len(o.data.materials)]
    new = []
    for o in obs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
        if not len(me.polygons): continue
        n = bpy.data.objects.new("p", me); n.matrix_world = o.matrix_world.copy(); new.append(n)
    for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o)
    tris = 0
    for n in new:
        bpy.context.scene.collection.objects.link(n)
        if len(n.data.polygons) > 9000:
            m = n.modifiers.new("d", "DECIMATE"); m.ratio = max(.16, 5000 / len(n.data.polygons)) if len(n.data.polygons) > 30000 else .4
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    for n in new:
        if n.modifiers:
            me = bpy.data.meshes.new_from_object(n.evaluated_get(dg), depsgraph=dg); n.modifiers.clear(); n.data = me
        tris += len(n.data.polygons)
    bpy.ops.object.select_all(action="DESELECT")
    for n in new: n.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = f"{who}-{tag}"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for m in o.data.materials: m.name = f"{who}:{m.name.split('.')[0]}"
    bpy.data.libraries.write(str(dst), {o}, compress=True)
    print(who, tag, tris, flush=True)
