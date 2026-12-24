"""Cuts the mockup's own code into iron.js's parts, so the look is theirs and only the map is ours."""
import re, sys
M = sys.argv[1] + "/"
R = open(M + "bastion-reach.js").read().split("\n"); F = open(M + "bastion-field.js").read()
def take(prefix, upto=None):
    i = next(k for k, l in enumerate(R) if l.strip().startswith(prefix)); j = i
    if upto: j = next(k for k in range(i, len(R)) if R[k].strip().endswith(upto))
    return "\n".join(R[i:j + 1])
kit = "\n".join([take("const O = new THREE.Object3D(), many"), take("const paint = (geo, f)"), take("const ridge ="), take("const mt = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { a:"), take("const grp = (x, y, k")])
tank = "\n".join([take("const coat ="), take("const INK ="), take("const MARK ="), take("const dress ="), take("${live ?"), take("float lum=dot"), take("const LOW ="), take("const edge =")])
far = F[F.index("export async function scenery("):F.index("/** The player's cover")]
def cut(a, b):
    global far
    i = far.index(a); j = far.index(b, i); far = far[:i] + far[j:]
cut("  // Wire: iron pickets", "  // Sandbags on the ditch's near lip"); cut("  { const S = [], row =", "  // Steel hedgehogs"); cut("  // Steel hedgehogs", "  // Short stakes"); cut("  // Short stakes", "  // ---------- the crossings"); cut("  // ---------- the crossings", "  // ---------- far-end landmarks"); cut("  // Two burnt hulls", "  // Low bare rises")
# Water and the trunks between the roads: ours (roadside).
cut("  // Water standing", "  // Splintered trunks"); cut("    for (let i = 0; i < 4000 && n < 212", "    V.forEach((g, i)")
far = far.replace("Math.hypot(x, (y - 236) * 0.8) < 21 ||", "Math.hypot(x, (y - 236) * 0.8) < 24 ||").replace("(r() * 2 - 1) * 0.24 * (y + 45)", "(r() * 2 - 1) * SPAN * (y + 45)").replace("n < 150", "n < 150 * SPAN / 0.24").replace("n < 196", "n < 150 * SPAN / 0.24 + 60").replace("lerp(0.10, 0.24, r())", "lerp(0.02, SPAN, r())")
far = far.replace("craters, middle,", "SPAN, craters, middle,")
tank = tank.replace("INK(1.5)", "INK(window.INKPX ?? 1.5)")
open(M + "iron-parts.js", "w").write('import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";\nimport { TAU, W, rng, lerp, clamp, smooth, noise2 } from "./kit.js";\nimport { BAGS, WOOD, MUD, CONC, RUST, IRON } from "./bastion-field.js";\n' + far + "\nexport const kitOf = ({ THREE, scene, add, r, hAt, SUN, RoundedBoxGeometry, HZN }) => { const Z = (a, b, c) => c;\n" + kit.replace("const X = 0.27 * D", "const X = 0.27 * D").replace("X = 0.27 * D", "X = HZN * D").replace("n = 260", "n = Math.round(260 * HZN / 0.27)") + "\n return { many, box, paint, bare, ridge, grp, put, B3 }; };\nexport const tankOf = ({ THREE, W, H, M, part }) => { const FIX = true;\n" + tank + "\n return { coat, INK, dress, edge }; };\n")
