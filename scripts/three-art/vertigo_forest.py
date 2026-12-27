"""blender -b -t 3 -P scripts/three-art/vertigo_forest.py then bun scripts/action-art.ts.
Bake crowns and their afternoon shadows into the existing mirrored valley tile.
"""
import math
import os
import random

import bpy
import bmesh
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 5
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 1
scene.view_settings.view_transform = 'Standard'
scene.world = bpy.data.worlds.new("Skylight")
scene.world.color = (.42, .53, .66)
scene.render.resolution_x = scene.render.resolution_y = 768
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 84
scene.render.filepath = os.path.abspath("public/action/vertigo/valley.webp")
bpy.ops.object.camera_add(location=(0, 0, 30))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 40
bpy.ops.object.light_add(type='SUN', rotation=(.6, -.72, .15))
sun = bpy.context.object.data
sun.energy = 3.1
sun.color = (1, .92, .74)
sun.angle = .12
bpy.ops.mesh.primitive_plane_add(size=40)
ground = bpy.data.materials.new("Meadow")
ground.use_nodes = True
tree = ground.node_tree
color = tree.nodes.new("ShaderNodeTexImage")
color.image = bpy.data.images.load(os.path.abspath("docs/art/blender/vertigo/meadow.webp"))
tree.links.new(color.outputs[0], tree.nodes["Principled BSDF"].inputs[0])
bpy.context.object.data.materials.append(ground)
pixels = np.empty(768*768*4, dtype=np.float32)
color.image.pixels.foreach_get(pixels)
pixels = pixels.reshape(768, 768, 4)
rng = random.Random(24)
mesh = bpy.data.meshes.new("Woodland")
obj = bpy.data.objects.new("Woodland", mesh)
scene.collection.objects.link(obj)
for tint in [(.028,.16,.025),(.09,.24,.039),(.04,.19,.056),(.13,.28,.038)]:
    mat = bpy.data.materials.new("Leaves")
    mat.diffuse_color = (*tint, 1)
    mesh.materials.append(mat)
bm = bmesh.new()
for _ in range(26000):
    x,y = rng.randrange(10,758),rng.randrange(10,758)
    r,g,b,_ = pixels[y,x]
    if b > .12 or r > g*.36 or g < .04:
        continue
    size = rng.uniform(.10,.255)
    verts = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=size)['verts']
    tint = rng.randrange(4)
    for v in verts:
        v.co.z = (v.co.z+size)*1.22
        v.co.x += (x-384)/19.2
        v.co.y += (y-384)/19.2
        for f in v.link_faces:
            f.material_index = tint
bm.to_mesh(mesh)
bm.free()
bpy.ops.render.render(write_still=True)
