"""Fire, smoke and dust: volumes rendered in Cycles, one sprite each, used by Swerve and Iron Wall."""
from lib import *


def puff(name, kind, seed, w=440, h=440, samples=20, tall=1.0):
    """kind: fire (young fireball), burn (fire turning to smoke), smoke, dust, column."""
    reset(samples, "Standard" if kind == "fire" else "AgX", exposure=0.0); s = bpy.context.scene; s.cycles.volume_step_rate = 2.0; s.cycles.volume_max_steps = 128; s.cycles.volume_bounces = 2
    world("#8ea0c8" if kind != "fire" else "#201a30", 0.5); sun((-0.5, -0.5, 0.8), 5.0, "#ffe6c4", 4)
    m = bpy.data.materials.new("v"); m.use_nodes = True; t = m.node_tree; n, l = t.nodes, t.links
    for x in list(n): n.remove(x)
    out = n.new("ShaderNodeOutputMaterial"); v = n.new("ShaderNodeVolumePrincipled"); l.new(v.outputs[0], out.inputs["Volume"])
    H = Mat.__new__(Mat); H.m, H.t, H.n, H.l, H.b = m, t, n, l, None
    co = H.coord(); mp = H.node("Mapping", {"Vector": co}); mp.inputs["Location"].default_value = (seed * 3.7, seed * 1.3, seed * 7.1); p = mp.outputs[0]
    big = H.noise(1.5, 4, 0.55, 0.3, p); med = H.noise(3.6, 9, 0.62, 0.5, p); vo = H.voronoi(2.3, "SMOOTH_F1", H.mix(0.25, p, H.noise(2.5, 4, 0.5, 0, p, "Color")))
    ln = H.node("VectorMath", operation="LENGTH"); l.new(co, ln.inputs[0]); d = ln.outputs["Value"]
    if kind == "column":
        sx = H.node("SeparateXYZ", {0: co}); z = sx.outputs["Z"]; lean = H.math("MULTIPLY", H.math("ADD", z, 1.0), 0.16); w1 = H.math("MULTIPLY", H.math("SUBTRACT", H.noise(0.9, 3, vec=p), 0.5), 0.9); xx = H.math("SUBTRACT", H.math("ADD", sx.outputs["X"], w1), lean)
        rr = H.math("SQRT", H.math("ADD", H.math("POWER", xx, 2.0), H.math("POWER", sx.outputs["Y"], 2.0))); d = H.math("DIVIDE", rr, H.math("ADD", H.math("MULTIPLY", H.math("ADD", z, 1.0), 0.26), 0.13))
    rad = H.math("ADD", H.math("MULTIPLY", big, 0.95), H.math("ADD", H.math("MULTIPLY", med, 0.55), H.math("MULTIPLY", vo, -0.45)))
    f = H.math("SUBTRACT", rad, H.math("MULTIPLY", d, 0.80 if kind != "column" else 0.62)); dens = H.ramp(f, [(0.02, 0.0), (0.10, 0.5), (0.30, 1.0)])
    if kind == "column": edge = H.math("MULTIPLY", H.ramp(H.node("MapRange", {0: z, 1: 0.5, 2: 1.0}).outputs[0], [(0.0, 1.0), (1.0, 0.0)]), 1.0); dens = H.math("MULTIPLY", dens, edge)
    col = {"fire": "#3a2a22", "burn": "#3b332f", "smoke": "#8c8a8c", "dust": "#c9a877", "column": "#4a4546"}[kind]; v.inputs["Color"].default_value = hx(col)
    l.new(H.math("MULTIPLY", dens, {"fire": 5, "burn": 13, "smoke": 9, "dust": 9, "column": 11}[kind]), v.inputs["Density"])
    if kind in ("fire", "burn"):
        heat = H.math("ADD", H.math("SUBTRACT", 1.05 if kind == "fire" else 0.70, H.math("MULTIPLY", d, 1.0)), H.math("MULTIPLY", H.math("SUBTRACT", med, 0.5), 1.7)); ec = H.ramp(heat, [(0.12, "#000000"), (0.28, "#a01800"), (0.48, "#ff5a08"), (0.70, "#ffb030"), (0.95, "#fff2c8")]); l.new(ec, v.inputs["Emission Color"]); l.new(H.math("MULTIPLY", dens, H.ramp(heat, [(0.12, 0.0), (0.5, 0.45), (1.0, 1.0)])), v.inputs["Emission Strength"])
        v.inputs["Emission Strength"].default_value = 0; mul = H.math("MULTIPLY", v.inputs["Emission Strength"].links[0].from_socket, 11.0 if kind == "fire" else 9.0); l.new(mul, v.inputs["Emission Strength"])
    bx = bm_obj(lambda bm: bmesh.ops.create_cube(bm, size=2.3), "dom", m); bx.scale = (1, 1, 1)
    camera((0, -8, 1.2 if kind != "column" else 0), (0, 0, 0), ortho=2.3 * 1.03); render(f"fx/{name}.webp", w, h, crop=True)


L = {"fire0": ("fire", 1), "fire1": ("fire", 4), "burn0": ("burn", 2), "burn1": ("burn", 6), "smoke0": ("smoke", 3), "smoke1": ("smoke", 8), "dust0": ("dust", 5), "dust1": ("dust", 9), "column0": ("column", 7), "column1": ("column", 12)}
for k, (kind, sd) in L.items():
    if want(k): puff(k, kind, sd)
