"""Blueprint (Pattern puzzle), round 3: real lit cubes on a drafting-table plinth, rendered with Cycles.

The page (src/pages/blueprint.js) is the one source of the layout. For every state and phone size it writes
window.__spec3d: the board's size, the cube edge e in px, the screen point (ox, oy) of the cell grid's corner, the cubes
([x, y, z, look, lift] in cube units), the light ("play", "win", "loss", "reveal"), the win glow and the lamp's view.
`--scenes` opens the page in headless Chromium (node + playwright from the repo) and saves those specs to
assets/3d/blueprint/scenes.json; a render reads that file, so the camera numbers are written once, in the page.

Camera: a true isometric ORTHOGRAPHIC camera looking down the (1, 1, 1) diagonal. A Blender unit (one cube edge) then
spans sqrt(1.5) x e px on screen, exactly the page's projection P(x, y, z) = (ox + (x - y) 0.866 e, oy + (x + y) 0.5 e - z e).
The page's x (toward the front) is Blender +Y and its y (toward the side) is Blender +X, so the SVG outlines, labels and
touch rings drawn over the render land on the cubes.

    ~/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/blueprint.py --scenes        # refresh scenes.json
    ~/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/blueprint.py [--states a,b] [--sizes 390x844] [--draft]
    ~/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/blueprint.py --clip [--draft]
"""
import json
import math
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402  (bmesh loads with bpy)

from common import GALLERY, aim, args, assign, light, mat, render_clip_frame, render_still, reset, set_world_color  # noqa: E402

GAME = "blueprint"
SCENES = os.path.join(GALLERY, "assets", "3d", GAME, "scenes.json")
ISO = math.sqrt(1.5)
PLATE, PLINTH, MARGIN = 0.22, 0.42, 0.34  # the same numbers as the page

# The scene dump: run by --scenes. Loads every still state at both sizes and every clip frame, keeps the clip frames whose
# render differs (the page names them by their first frame index), and prints the JSON.
DUMP = r"""
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.REPO + "/")("playwright");
const G = process.env.GALLERY, id = process.env.GAME;
const STATES = ["start", "play-a", "play-b", "win", "loss", "reveal", "easy", "normal", "hard", "expert"];
const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
const stills = [], clip = [];
for (const [w, hh] of [[390, 844], [375, 667]]) {
  const p = await b.newPage({ viewport: { width: w, height: hh } });
  for (const st of STATES) {
    await p.goto(`file://${G}/${id}.html?s=${st}`);
    await p.waitForFunction(() => window.__mock && window.__mock.ready);
    stills.push({ state: st, size: [w, hh], ...(await p.evaluate(() => window.__spec3d)) });
  }
  await p.close();
}
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto(`file://${G}/${id}.html?s=clip&t=0`);
await p.waitForFunction(() => window.__mock && window.__mock.ready);
const seen = new Set();
for (let i = 0; i < 160; i++) {
  await p.evaluate((t) => window.__mock.setT(t), i / 20);
  const sp = await p.evaluate(() => window.__spec3d);
  if (!seen.has(sp.file)) { seen.add(sp.file); clip.push({ frame: i, ...sp }); }
}
await b.close();
process.stdout.write(JSON.stringify({ stills, clip }));
"""


def dump_scenes(game=GAME, out=SCENES):
    env = dict(os.environ, REPO=os.path.normpath(os.path.join(GALLERY, "..", "..", "..")), GALLERY=GALLERY, GAME=game)
    env.setdefault("CHROMIUM_PATH", "/opt/pw-browsers/chromium")
    res = subprocess.run(["node", "--input-type=module", "-e", DUMP], env=env, capture_output=True, text=True, check=True)
    data = json.loads(res.stdout)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"scenes: {len(data['stills'])} stills, {len(data['clip'])} distinct clip frames -> {out}")


# ───────── materials ─────────
def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]


def grid_lines(nodes, links, scale, width, axes=("X", "Y")):
    """A 0/1 factor that is 1 on lines every 1/scale units along the given axes (world position)."""
    geo = nodes.new("ShaderNodeNewGeometry")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geo.outputs["Position"], sep.inputs[0])
    acc = None
    for ax in axes:
        mul = nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = scale
        links.new(sep.outputs[ax], mul.inputs[0])
        fr = nodes.new("ShaderNodeMath"); fr.operation = "FRACT"
        links.new(mul.outputs[0], fr.inputs[0])
        sub = nodes.new("ShaderNodeMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = 0.5
        links.new(fr.outputs[0], sub.inputs[0])
        ab = nodes.new("ShaderNodeMath"); ab.operation = "ABSOLUTE"
        links.new(sub.outputs[0], ab.inputs[0])
        gt = nodes.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 0.5 - width * scale / 2
        links.new(ab.outputs[0], gt.inputs[0])
        if acc is None:
            acc = gt
        else:
            mx = nodes.new("ShaderNodeMath"); mx.operation = "MAXIMUM"
            links.new(acc.outputs[0], mx.inputs[0]); links.new(gt.outputs[0], mx.inputs[1])
            acc = mx
    return acc.outputs[0]


def mix_rgb(nodes, links, fac, a, b):
    mx = nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
    links.new(fac, mx.inputs["Factor"])
    mx.inputs["A"].default_value = (*a, 1); mx.inputs["B"].default_value = (*b, 1)
    return mx.outputs["Result"]


def paper_mat():
    """The drafting sheet: deep blueprint blue with a fine and a coarse grid of pale lines."""
    m, nodes, links, b = node_mat("paper")
    fine = grid_lines(nodes, links, 2.0, 0.018)
    coarse = grid_lines(nodes, links, 0.5, 0.03)
    mx = nodes.new("ShaderNodeMath"); mx.operation = "MAXIMUM"
    f2 = nodes.new("ShaderNodeMath"); f2.operation = "MULTIPLY"; f2.inputs[1].default_value = 0.45
    links.new(fine, f2.inputs[0])
    links.new(f2.outputs[0], mx.inputs[0]); links.new(coarse, mx.inputs[1])
    links.new(mix_rgb(nodes, links, mx.outputs[0], (0.010, 0.045, 0.19), (0.16, 0.34, 0.78)), b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.82
    return m


def plate_mat():
    """The base plate: navy lacquer with the cell grid engraved (darker, rougher lines on whole units)."""
    m, nodes, links, b = node_mat("plate")
    lines = grid_lines(nodes, links, 1.0, 0.035)
    links.new(mix_rgb(nodes, links, lines, (0.018, 0.045, 0.14), (0.45, 0.62, 0.92)), b.inputs["Base Color"])
    rough = nodes.new("ShaderNodeMapRange")
    links.new(lines, rough.inputs["Value"])
    rough.inputs["To Min"].default_value = 0.5; rough.inputs["To Max"].default_value = 0.7
    links.new(rough.outputs["Result"], b.inputs["Roughness"])
    b.inputs["Specular IOR Level"].default_value = 0.25
    return m


def walnut_mat():
    m, nodes, links, b = node_mat("walnut")
    tc = nodes.new("ShaderNodeTexCoord")
    wave = nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = 2.2
    wave.inputs["Distortion"].default_value = 6.0
    wave.inputs["Detail"].default_value = 3.0
    wave.bands_direction = "Z"
    links.new(tc.outputs["Object"], wave.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.055, 0.025, 0.012, 1)
    ramp.color_ramp.elements[1].color = (0.20, 0.10, 0.045, 1)
    links.new(wave.outputs["Fac"], ramp.inputs[0])
    links.new(ramp.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.38
    b.inputs["Coat Weight"].default_value = 0.5
    b.inputs["Coat Roughness"].default_value = 0.12
    return m


def cube_mats():
    return {
        # soft studio ceramic: a pale ice white with a thin clear coat
        "plain": mat("cube", color=(0.70, 0.80, 0.95), rough=0.36, coat=0.35),
        "gold": mat("gold", color=(1.0, 0.60, 0.16), rough=0.24, metal=1.0, emit=(1.0, 0.5, 0.12), emit_strength=0.12),
        "graphite": mat("graphite", color=(0.06, 0.065, 0.08), rough=0.42, metal=0.3),
        "amber": mat("amber", color=(1.0, 0.62, 0.18), rough=0.04, transmission=1.0, ior=1.45, emit=(1.0, 0.55, 0.15), emit_strength=0.35),
    }


# ───────── geometry ─────────
def bevel_box(name, size, bevel, segments=3):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segments, profile=0.5, affect="EDGES")
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    return me


def add_obj(name, me, loc, m=None):
    o = bpy.data.objects.new(name, me)
    o.location = loc
    bpy.context.scene.collection.objects.link(o)
    wn = o.modifiers.new("wn", "WEIGHTED_NORMAL")
    wn.keep_sharp = True
    if m is not None:
        o.data.materials.clear(); o.data.materials.append(m)
    return o


def build(spec):
    sc = reset()
    sc.cycles.max_bounces = 8
    sc.cycles.transmission_bounces = 8
    sc.cycles.blur_glossy = 0.5
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = -1.3
    n, e, bw, bh = spec["n"], spec["e"], spec["bw"], spec["bh"]
    lt, glow = spec["light"], spec.get("glow", 1)
    set_world_color((0.03, 0.05, 0.12) if lt != "loss" else (0.04, 0.02, 0.03), 1.0)

    # the camera: true isometric, orthographic, placed from the page's own numbers
    bpy.ops.object.camera_add(location=(60, 60, 60))
    cam = bpy.context.object
    aim(cam, (0, 0, 0))
    sc.camera = cam
    cam.data.type = "ORTHO"
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.ortho_scale = bw / (ISO * e)
    cam.data.shift_x = -(spec["ox"] - bw / 2) / bw
    cam.data.shift_y = (spec["oy"] - bh / 2) / bw
    cam.data.clip_start = 1
    cam.data.clip_end = 400

    # the drafting sheet, the walnut plinth and the base plate (top at z = 0, cells on whole units)
    zf = -(PLATE + PLINTH)
    bpy.ops.mesh.primitive_plane_add(size=400, location=(n / 2, n / 2, zf))
    assign(bpy.context.object, paper_mat())
    ext = n + 2 * MARGIN
    add_obj("plinth", bevel_box("plinth", (ext, ext, PLINTH), 0.05), (n / 2, n / 2, zf + PLINTH / 2), walnut_mat())
    add_obj("plate", bevel_box("plate", (n + 0.04, n + 0.04, PLATE), 0.035), (n / 2, n / 2, -PLATE / 2), plate_mat())
    # a brass edge where the plate meets the walnut
    add_obj("trim", bevel_box("trim", (n + 0.14, n + 0.14, 0.05), 0.02, 2), (n / 2, n / 2, -PLATE - 0.02),
            mat("brass", color=(0.95, 0.72, 0.38), rough=0.28, metal=1.0))

    # the cubes: bevelled, one mesh per look (page x -> Blender Y, page y -> Blender X)
    mats = cube_mats()
    meshes = {}
    for i, (x, y, z, look, lift) in enumerate(spec["cubes"]):
        if look not in meshes:
            meshes[look] = bevel_box("cube_" + look, (0.95, 0.95, 0.95), 0.075)
            meshes[look].materials.append(mats[look])
        add_obj(f"c{i}", meshes[look], (y + 0.5, x + 0.5, z + 0.5 + lift))

    # studio light: a big soft key from the upper left of the camera, a cool fill from the right, a warm rim behind
    c = (n / 2, n / 2, 0.5)
    key = 1.0 if lt != "loss" else 0.45
    k = light("AREA", (n / 2 - 9, n / 2 + 10, 12), 3600 * key, (1.0, 0.97, 0.92), size=7)
    k.data.spread = math.radians(55)
    aim(k, c)
    f = light("AREA", (n / 2 + 12, n / 2 - 3, 6), 70 * key, (0.75, 0.85, 1.0), size=7)
    aim(f, c)
    r = light("AREA", (n / 2 - 8, n / 2 - 8, 7), 1800 if lt != "loss" else 2600, (1.0, 0.78, 0.5) if lt != "loss" else (1.0, 0.12, 0.16), size=5)
    aim(r, c)
    # the lamp: a warm light from the side of the view it keeps live
    lamp = spec.get("lamp")
    if lamp and lt in ("play", "win", "reveal"):
        where = {"front": (n / 2, n + 5.5, 2.6), "side": (n + 5.5, n / 2, 2.6), "over": (n / 2, n / 2, 9)}[lamp]
        lp = light("AREA", where, 260, (1.0, 0.74, 0.38), size=2.2)
        aim(lp, c)
    if lt == "win":
        # the win: the cubes go gold and a warm light blooms over the stack
        w = light("POINT", (n / 2, n / 2, spec["hm"] + 2.5), 900 * glow, (1.0, 0.72, 0.35), size=1.5)
        set_world_color((0.06, 0.045, 0.03), 1.0)
    return sc


def todo(spec, what):
    return [s for s in spec[what]]


def main():
    a = args()
    if "--scenes" in sys.argv:
        dump_scenes()
        return
    with open(SCENES) as fh:
        data = json.load(fh)
    if a["clip"]:
        for s in data["clip"]:
            build(s)
            render_clip_frame(GAME, s["frame"], s["bw"], s["bh"], samples=6 if a["draft"] else 10, scale=1.0 if a["draft"] else 1.5)
        return
    for s in data["stills"]:
        if a["states"] and s["state"] not in a["states"]:
            continue
        if a["sizes"] and f"{s['size'][0]}x{s['size'][1]}" not in a["sizes"]:
            continue
        build(s)
        render_still(GAME, s["state"], s["bw"], s["bh"], samples=10 if a["draft"] else 40, scale=1 if a["draft"] else 2)


if __name__ == "__main__":
    main()
