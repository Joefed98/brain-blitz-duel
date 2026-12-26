"""One of the cast as a ghost, in a game that is not a party game: Static ahead of you in Downhill.
python ghost.py tuck turn   draws him alone; then: python ghost.py put <signed frames folder> <out folder>   lays him on Joe's signed frames, untouched otherwise."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
WHERE = {"tuck": ("tuck", 496, 1262, 420), "turn": ("turn1", 268, 1010, 238)}  # the signed frame; where his feet are, and how tall the picture of him is, in its pixels (780 across)
def put(src, out):
    from PIL import Image, ImageFilter, ImageChops
    import json; os.makedirs(out, exist_ok=True)
    for k, (f, x, y, h) in WHERE.items():
        if not os.path.exists(f"{os.environ['OUT']}/ghost/{k}.png"): continue
        im = Image.open(f"{src}/{f}.webp").convert("RGB"); g = Image.open(f"{os.environ['OUT']}/ghost/{k}.png").convert("RGBA"); at = json.load(open(f"{os.environ['OUT']}/ghost/{k}.json"))["feet"]; s = h / g.height * 1.0; n = 900 / g.width * s if g.width != 900 else s
        g = g.resize((round(g.width * s), round(g.height * s)), Image.LANCZOS); px, py = round(x - at[0] * h / 900), round(y - at[1] * h / 900); r, gg, b, a = g.split(); lum = ImageChops.lighter(ImageChops.lighter(r, gg), b); al = ImageChops.multiply(a, lum.point(lambda v: min(255, int(118 + v * .55))))
        halo = Image.new("L", im.size); halo.paste(a, (px, py)); halo = halo.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .30)); im.paste(Image.new("RGB", im.size, "#ff2f45"), (0, 0), halo); im.paste(Image.merge("RGB", (r, gg, b)), (px, py), al); im.save(f"{out}/{k}.png"); print(k, im.size)
if len(sys.argv) > 1 and sys.argv[1] == "put": put(sys.argv[2], sys.argv[3]); sys.exit()
from figure import *
import json
HE.K.CACHE = os.environ.get("SCULPT_CACHE", HE.K.CACHE); FN = float(os.environ.get("FINE", "2" if DRAFT else "1")); P_, Hd, Ft = HE.K.P_, HE.K.H, HE.K.F
HE.K.POSES["tuck"] = P_((-.10, 0, .735), (0, 26, 0), (0, 50, 0), (0, 14, 0), Hd(.50, .06, -.36, (-.4, .9, -.4), "fist", dir=(.8, -.2, .3)), Hd(.50, .06, -.36, (-.4, .9, -.4), "fist", dir=(.8, -.2, .3)), Ft(.02, .17, 0, (1, 0, 0), pole=(1, .2, .3)), Ft(.02, .17, 0, (1, 0, 0), pole=(1, .2, .3)))
HE.K.POSES["turn"] = P_((-.04, 0, .74), (-10, 30, 0), (-20, 42, 0), (10, 4, 8), Hd(.34, .56, -.20, (-.5, .9, -.2), "fist", dir=(.7, .4, -.2)), Hd(.40, .40, -.38, (-.5, .9, -.2), "fist", dir=(.7, .3, -.3)), Ft(.12, .15, 0, (1, 0, 0), pole=(1, .2, .3)), Ft(-.06, .15, 0, (1, 0, 0), pole=(1, .2, .3)))
body.FLOW.update({"static-tuck": ((-.75, -.12, -.55), (-.55, .10, -1)), "static-turn": ((-1, .35, .05), (-1, .6, .15))})
def shade(e, dark, lite):
    """Light you can see through: a dim body, bright where the surface turns away."""
    k = ("spectre", e, dark, lite)
    if k in MATS: return MATS[k]
    m = D.materials.new("spectre"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new("ShaderNodeOutputMaterial"); em = N.new("ShaderNodeEmission"); lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .38; r = N.new("ShaderNodeValToRGB"); L.new(lw.outputs["Facing"], r.inputs[0]); E = r.color_ramp.elements; E[0].color = lin(mix("#4a0214", e, dark)); E[1].color = lin(mix(e, "#ffffff", lite)); E[0].position = .10; E[1].position = .95; L.new(r.outputs[0], em.inputs[0]); L.new(em.outputs[0], o.inputs[0]); MATS[k] = m; return m
if __name__ == "__main__":
    e = "#FF2F45"; T = dict(glow=(1, .9), visor=(.95, .5), crown=(.85, .62), trim=(.8, .6), mine=(.62, .42), cloth=(.24, .16), black=(.24, .16))
    for k in sys.argv[1:]:
        PO.warm([("static_crown", k, FN)]); reset(); F = person("static_crown", (0, 0, 0), math.pi + (0 if k == "tuck" else .35), k, tilt=(0, 0 if k == "tuck" else .42, 0), fine=FN, over=lambda n: shade(e, *next((T[q] for q in sorted(T, key=len, reverse=True) if n.startswith(q)), (.30, .28)))); J = F.J
        for s in "LR":
            f = J["an" + s]; sk = shade(e, .9, .7); F.add(grid(40, 2, lambda u, v: (-.72 + 1.75 * u, (v - .5) * .092 * (1 - .55 * max(0, u - .86) / .14), .012 + .20 * max(0, (u - .84) / .16) ** 2)), sk, None, (f[0], f[1], 0)); F.add(box(1.5, .088, .024, .008), sk, None, (f[0] + .05, f[1], .002))
            h = J["wr" + s]; q = A(h[0] - .95, h[1] + (.10 if s == "L" else -.10), max(.10, h[2] - .30)); d = (q - h) / np.linalg.norm(q - h); F.add(tube([tuple(h - d * .12), tuple(q)], .011, 8, 2), shade(e, .9, .7)); F.add(torus(.045, .008, 24, 6), shade(e, .9, .7), None, tuple(q - d * .08))
        camera((0, -9, 4.0), (0, 0, .82), 19, 900, 900); C.view_layer.update(); bk.render(f"ghost/{k}", 24, clear=True, marks=dict(feet=V((0, 0, 0))), view="Standard", pct=100)
