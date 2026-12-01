"""Version B2 (format of 28 Nov): the hero object only, rendered in Blender, no text baked in. python render_b2.py [game ...] -> b2/<game>.png"""
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, bmesh
import render_b as R
from render_b import *
from tiles2 import *
from tiles import CAT
from PIL import Image, ImageDraw, ImageFont

TMP = os.path.join(HERE, "b2", "_tex"); os.makedirs(TMP, exist_ok=True)
FONT = os.environ.get("ARCHIVO_TTF", "/tmp/claude-0/archivo-var.ttf")

def tex_mat(name, path, rough=.35, coat=.5, emit=0.0, alpha=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; n = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(path); t.extension = "EXTEND"
    c = nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(c.outputs["Generated"], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], n.inputs["Base Color"])
    n.inputs["Roughness"].default_value = rough
    if "Coat Weight" in n.inputs: n.inputs["Coat Weight"].default_value = coat
    if emit:
        nt.links.new(t.outputs["Color"], n.inputs["Emission Color"]); n.inputs["Emission Strength"].default_value = emit
    if alpha: nt.links.new(t.outputs["Alpha"], n.inputs["Alpha"]); m.blend_method = "BLEND" if hasattr(m, "blend_method") else None
    return m

def digits_png(it):
    cell, pos, x0, y0, tw, th = sudoku_geom()
    S = 24  # px per tile unit
    W, H = int(tw * S), int(th * S)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, int(cell * S * .72)); f.set_variation_by_axes([800, 100])
    for (r, c), v in SUDOKU_DIGITS.items():
        cx, cy = (pos(c, 3) + cell / 2) * S, (pos(r, 2) + cell / 2) * S
        col = (6, 8, 15, 255) if (r, c) == SEL else (46, 211, 183, 255)
        d.text((cx, cy), str(v), font=f, fill=col, anchor="mm")
    p = os.path.join(TMP, "digits.png"); im.save(p); return p

def hook_digits(it, m):
    cell, pos, x0, y0, tw, th = sudoku_geom()
    bpy.ops.mesh.primitive_plane_add(size=1, location=P(x0 + tw / 2, y0 + th / 2, it["z0"] + 0.05))
    o = bpy.context.active_object; o.scale = (tw * U, th * U, 1)
    mt = bpy.data.materials.new("digits"); mt.use_nodes = True; nt = mt.node_tree; n = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(digits_png(it))
    nt.links.new(t.outputs["Color"], n.inputs["Base Color"]); nt.links.new(t.outputs["Alpha"], n.inputs["Alpha"])
    nt.links.new(t.outputs["Color"], n.inputs["Emission Color"]); n.inputs["Emission Strength"].default_value = 0.5
    n.inputs["Roughness"].default_value = .4
    o.data.materials.append(mt)
# the digits plane lies on tile cells; UVs of a default plane are 0..1 with y up, which matches
def hook_pball(it, m):
    x, y, r = it["cx"], it["cy"], it["r"]
    sphere(x, y, r, it["z0"] + r, m)
    if it.get("spot"):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r * .42 * U, depth=r * .1 * U, location=P(x, y, it["z0"] + r * 2 - r * .02))
        o = bpy.context.active_object; o.data.materials.append(R.EXTRA["b_white"]); bpy.ops.object.shade_smooth()
def hook_card(it, m):
    idx = it["idx"]; cw, ch = ATLAS_CELL
    atlas = Image.open(os.path.join(HERE, "..", "..", "..", "public", "cards-board", "cards.webp")).convert("RGB")
    c, r = idx % 8, idx // 8
    crop = atlas.crop((int(c * cw + 3), int(r * ch + 3), int((c + 1) * cw - 3), int((r + 1) * ch - 3)))
    p = os.path.join(TMP, f"card{idx}.png"); crop.save(p)
    w, h = it["w"], it["h"]
    o = extrude(rrect_pts(50 - w / 2, 50 - h / 2, w, h, 1.8), it["z0"], it["t"], tex_mat(f"card{idx}", p, .45, .3), 0.012)
    o.location = P(it["x"] + w / 2, it["y"] + h / 2, 0); o.rotation_euler = (0, 0, -math.radians(it["rot"]))

HOOKS.update({"digits": hook_digits, "pball": hook_pball, "card": hook_card})

def setup_mats():
    def L(n, b, m=0, r=.3, c=.5, **k): return mat(n, b, m, r, c, **k)
    R.EXTRA.update({
        "walnut": L("walnut", "#3A2416", 0, .35, .5), "felt": L("felt", "#1C6B38", 0, .95, 0), "felt_blue": L("feltb", "#123A66", 0, .95, 0),
        "b_yellow": L("b_yellow", "#F2C230", 0, .14, 1), "b_blue": L("b_blue", "#1D4FB8", 0, .14, 1), "ink8": L("ink8", "#07080C", 0, .12, 1),
        "b_red": L("b_red", "#C8281E", 0, .14, 1), "b_orange": L("b_orange", "#E8721C", 0, .14, 1), "b_purple": L("b_purple", "#5B2E91", 0, .14, 1),
        "b_white": L("b_white", "#F6F4EC", 0, .14, 1), "card": L("card", "#F2EEE3", 0, .4, .3),
    })

if __name__ == "__main__":
    out = os.path.join(HERE, "b2"); os.makedirs(out, exist_ok=True)
    for g in (sys.argv[1:] or ORDER2):
        R.CAT[g] = CAT2[g]
        sc = R.build(g, layout2(g), pre=setup_mats)
        sc.render.filepath = os.path.join(out, g + ".png"); bpy.ops.render.render(write_still=True); print("rendered", g, flush=True)
