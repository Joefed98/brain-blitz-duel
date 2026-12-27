"""Race crew. Each head is modelled in the same two-unit fitting. The ID pass isolates
the stone, lamp and bezel for tinting and for the separate Cycles material exposures."""

from pathlib import Path
import sys, json

sys.path.insert(0, str(Path(__file__).resolve().parent))
from stones import *

# Casing, headpiece, optics, width and height. Optics occupy most of the 16 px thumbnail.
designs = {
    "captain-joulz": ("round", "bolt", "wings", 0.71, 0.74),
    "gemstone": ("kite", "jewel", "prism", 0.71, 0.78),
    "hover": ("wide", "aerial", "bar", 0.83, 0.55),
    "apex": ("round", "racing", "race", 0.71, 0.685),
    "pinball": ("round", "flash", "bumper", 0.76, 0.76),
    "crazy-golf": ("cap", "flag", "shade", 0.68, 0.60),
    "iron-wall": ("box", "castle", "grille", 0.76, 0.67),
    "wavefront": ("round", "surf", "curl", 0.68, 0.70),
    "breaker": ("box", "bricks", "three", 0.74, 0.635),
    "fission": ("kite", "fork", "split", 0.61, 0.75),
    "tempo": ("round", "cans", "pulse", 0.63, 0.706),
    "nucleus": ("round", "atoms", "triad", 0.67, 0.681),
    "blackout": ("kite", "ears", "slash", 0.68, 0.74),
    "hanoi": ("box", "tower", "twin", 0.65, 0.50),
    "polypotions": ("round", "bubble", "flask", 0.66, 0.66),
    "safe-cracker": ("box", "locks", "dial", 0.71, 0.693),
    "coral-pop": ("round", "fins", "diver", 0.665, 0.687),
    "swish": ("round", "seams", "net", 0.78, 0.767),
    "flightpath": ("kite", "wings", "delta", 0.58, 0.78),
    "home-run": ("cap", "bill", "catcher", 0.681, 0.66),
    "cue-ball": ("round", "eight", "pool", 0.716, 0.73),
    "blockzone": ("box", "steps", "pixels", 0.703, 0.63),
    "spacewalk": ("round", "radio", "gold", 0.764, 0.74),
    "meteor": ("kite", "comet", "comet", 0.641, 0.673),
    "moon-climb": ("round", "moon", "ninja", 0.67, 0.688),
    "curl-champ": ("wide", "handle", "curling", 0.788, 0.544),
    "top-bins": ("kite", "hex", "keeper", 0.736, 0.686),
    "lightbender": ("kite", "beam", "rainbow", 0.726, 0.74),
    "cryptogrid": ("box", "key", "code", 0.628, 0.704),
    "high-rise": ("box", "spire", "windows", 0.605, 0.647),
    "rainbow-bridge": ("round", "arch", "bridge", 0.71, 0.636),
    "orbit": ("round", "saturn", "star", 0.648, 0.66),
}
shell = mat("Lacquer", (0.76, 0.79, 0.83), 0.54, 0.21, 0.23)
edge = mat("Fibre", (1, 1, 1), 0.21, 0.14, 2.35)
lamp = mat("Emitter", (1, 1, 1), 0.17, 0.1, 4)
glass = mat("Smoked visor", (0.002, 0.006, 0.022), 0.68, 0.146)


def plate(p, z, m, bv=0.022):
    return poly(p, z, 0.112, m, bv)


def box(x, y, w, h, z, m, a=0):
    return plate(rect(x, y, w, h, a), z, m, min(w, h, 0.035) * 0.77)


def coin(x, y, r, z, m, n=48):
    disc(r, z, 0.113, m, min(0.023, r * 0.28), x, y, n)


def reflect(p, z, m):
    for k in [-1, 1]:
        plate([(k * x, y) for x, y in p], z, m)


def eye(x, y, r, n=48, iris=0.57):
    for sc, z, m in [
        (1, 0.686, gun),
        (0.89, 0.724, glass),
        (0.69, 0.761, lamp),
        (0.58, 0.783, glass),
        (iris * 0.7, 0.806, lamp),
    ]:
        coin(x, y, r * sc, z, m, n)
    ball(x - 0.23 * r, y + 0.33 * r, 0.816, r * 0.131, r * 0.076, 0.017, white)


def visor(p, outline=True):
    for sc, z, m in [(1, 0.668, gun), (0.94, 0.701, glass)] + (
        [(0.81, 0.728, lamp), (0.698, 0.758, glass)] if outline else []
    ):
        plate(move(p, sc), z, m)


def dome(w, h, y=0.016):
    ball(0, y, 0.531, w, h, 0.165, gun)
    ball(0, y, 0.563, w * 0.938, h * 0.913, 0.165, glass)


def build(name):
    body, crest, opt, w, h = designs[name]
    clear()
    disc(1.056, -0.61, 0.1, black, 0.028)
    n = list(designs).index(name)
    divisions = [1, 4, 2, 3, 6, 1, 4, 2][n % 8]
    if divisions == 1:
        ring(0.991, -0.55, 0.039, edge)
    else:
        for j in range(divisions):
            start = (2 * pi * j / divisions) + n * 0.28
            arc(0.99, -0.528, start + 0.084, start + 2 * pi / divisions - 0.084, 0.037, edge)
            coin(0.99 * sin(start), 0.99 * cos(start), 0.029, -0.49, silver, 6)
    ring(0.924, -0.545, 0.013, steel)
    ball(0, -0.628, -0.21, 0.622, 0.238, 0.238, gun)
    reflect(
        [(0.101, -0.599), (0.448, -0.449), (0.646, -0.598), (0.355, -0.825), (0.147, -0.789)], 0.04, shell
    )
    reflect([(0.198, -0.648), (0.469, -0.524), (0.53, -0.594), (0.241, -0.743)], 0.085, glass)
    coin(0, -0.709, 0.122, 0.138, steel, 6)
    plate(move(bolt, 0.102, 0, -0.703), 0.21, lamp, 0.006)
    if body in ["round", "wide", "cap"]:
        ball(0, 0.024, 0, w, h, 0.54, shell)
    else:
        profile = (
            [(0, 1), (0.73, 0.817), (1, 0.27), (0.81, -0.496), (0.31, -0.91), (0, -1)]
            if body == "kite"
            else [(0, 1), (0.75, 0.98), (1, 0.69), (1, -0.58), (0.64, -0.97), (0, -1)]
        )
        p = [(x * w, y * h + 0.02) for x, y in profile]
        p += [(-x, y) for x, y in p[1:-1][::-1]]
        poly(p, 0.404, 0.54, shell, 0.145)
        facets(p, 0.407, 0.71, 0.134, [shell])
    for k in [-1, 1]:
        box(k * min(0.757, w), -0.032, 0.093, 0.208, 0.214, gun)
        box(k * min(0.784, w + 0.043), -0.03, 0.05, 0.15, 0.287, lamp)
    # Helmet crowns and side silhouettes
    if crest == "bolt":
        plate(move(bolt, 0.193, 0, 0.536), 0.57, lamp)
    if crest == "jewel":
        gem(0, 0.561, 0.594, 0.345, 0.307, shell, lamp)
    if crest == "aerial":
        for k in [-1, 1]:
            box(k * 0.32, 0.535, 0.031, 0.208, 0.1, silver, -k * 0.45)
            coin(k * 0.41, 0.73, 0.09, 0.196, lamp)
    if crest == "racing":
        for k in [-1, 1]:
            box(k * 0.118, 0.494, 0.065, 0.191, 0.58, white)
        reflect([(0.43, 0.247), (0.776, 0.435), (0.676, 0.057)], 0.493, shell)
    if crest == "flash":
        for k in [-1, 1]:
            for j in range(3):
                coin(k * (0.216 + j * 0.134), 0.57 - j * 0.094, 0.061, 0.522, lamp)
    if crest in ["flag", "bill"]:
        box(-0.067, 0.252, 0.748, 0.109, 0.758, shell, 0.104 if crest == "flag" else -0.11)
        if crest == "flag":
            box(0.06, 0.641, 0.025, 0.207, 0.552, steel)
            plate([(0.057, 0.86), (0.454, 0.731), (0.057, 0.599)], 0.584, scarlet)
        else:
            plate(move(star, 0.139, 0, 0.513), 0.59, white)
    if crest == "castle":
        for k in [-1, 0, 1]:
            box(0.368 * k, 0.628 - 0.07 * abs(k), 0.137, 0.184, 0.493, shell)
    if crest in ["surf", "comet", "beam"]:
        for i in range(3):
            d = 0.12 * i
            plate(
                [
                    (-0.45 + d, 0.261),
                    (-0.27 + d, 0.689),
                    (0.32 + d, 0.818 - d),
                    (0.13 + d, 0.581 - d),
                    (0.007 + d, 0.27),
                ],
                0.556 + 0.04 * i,
                lamp if i == 1 else shell,
            )
    if crest in ["bricks", "steps", "spire"]:
        for k, j in enumerate({"bricks": [2, 2, 2], "steps": [1, 2, 3], "spire": [1, 3, 1]}[crest]):
            for l in range(j):
                box((k - 1) * 0.319, 0.398 + 0.169 * l, 0.145, 0.078, 0.56, shell if l != 1 else lamp)
    if crest in ["fork", "ears", "fins", "wings", "moon"]:
        fin = {
            "fork": [(0.12, 0.351), (0.309, 0.866), (0.496, 0.321)],
            "ears": [(0.28, 0.423), (0.563, 0.737), (0.629, 0.211)],
            "fins": [(0.418, 0.221), (0.824, 0.394), (0.803, -0.056), (0.548, -0.113)],
            "wings": [(0.317, 0.092), (0.87, 0.259), (0.47, -0.37)],
            "moon": [(0.407, 0.392), (0.775, 0.482), (0.732, 0.12), (0.542, 0.084)],
        }[crest]
        reflect(fin, 0.564, shell if crest != "fins" else pink)
        if crest == "moon":
            arc(0.165, 0.61, -2.89, 0.87, 0.069, lamp, 0, 0.521)
    if crest in ["cans", "radio", "locks"]:
        for k in [-1, 1]:
            ball(k * 0.69, 0.012, 0.32, 0.196, 0.367 if crest == "cans" else 0.246, 0.146, gun)
            box(k * 0.732, 0.031, 0.076, 0.251 if crest == "cans" else 0.114, 0.507, shell)
        if crest == "cans":
            arc(0.746, 0.12, -1.29, 1.29, 0.065, lamp)
        if crest == "radio":
            box(0.412, 0.545, 0.028, 0.213, 0.308, lamp)
    if crest in ["atoms", "bubble"]:
        for j, (x, y) in enumerate([(-0.44, 0.557), (-0.15, 0.751), (0.201, 0.61), (0.502, 0.479)]):
            ball(x, y, 0.393, 0.105 + 0.025 * j, 0.105 + 0.025 * j, 0.101, lamp if j == 1 else shell)
    if crest == "tower":
        for j in range(3):
            box(0, 0.374 + 0.181 * j, 0.563 - 0.112 * j, 0.088, 0.586, shell if j != 1 else lamp)
    if crest == "seams":
        box(0, 0.486, 0.04, 0.267, 0.588, glass)
        for k in [-1, 1]:
            arc(0.481, 0.593, k * 1.57 - 0.218, k * 1.57 + 0.47, 0.033, glass, -k * 0.11, 0.462)
    if crest == "eight":
        coin(0, 0.476, 0.195, 0.6, white)
        for y in [0.424, 0.532]:
            ring(0.055, 0.686, 0.024, glass, 0, y)
    if crest == "handle":
        for m, y, r in [(shell, 0.637, 0.184), (glass, 0.583, 0.105)]:
            box(0, y, 0.399, r, 0.71 if m == glass else 0.598, m)
    if crest == "hex":
        coin(0, 0.479, 0.203, 0.619, lamp, 5)
    if crest == "key":
        coin(0, 0.481, 0.129, 0.551, glass)
        box(0, 0.379, 0.058, 0.132, 0.567, glass)
    if crest == "arch":
        for j, m in enumerate([scarlet, ray, lime, cyan, orchid]):
            arc(0.828 - 0.076 * j, 0.588, -1.19, 1.19, 0.043, m, 0, -0.012)
    optics(opt)
    if crest == "saturn":
        for k in [-1, 1]:
            arc(0.81, 0.6, k * 1.57 - 0.41, k * 1.57 + 0.41, 0.053, lamp)
        box(0, -0.159, 0.888, 0.043, 0.909, lamp, 0.405)
        coin(0.724, 0.149, 0.13, 0.954, shell)


def optics(opt):
    if opt == "wings":
        visor(
            [
                (-0.724, 0.284),
                (0, 0.206),
                (0.724, 0.284),
                (0.621, -0.127),
                (0.31, -0.117),
                (0, -0.387),
                (-0.31, -0.117),
                (-0.621, -0.127),
            ]
        )
        reflect([(0.053, 0.082), (0.474, 0.144), (0.383, 0.018), (0.133, -0.027)], 0.794, lamp)
    elif opt == "prism":
        visor([(0, 0.311), (0.632, 0.058), (0, -0.483), (-0.632, 0.058)])
        gem(0, -0.021, 0.782, 0.177, 0.177, lamp, silver)
    elif opt in ["bar", "curling", "bridge"]:
        y = -0.085 if opt == "bridge" else 0.029
        box(0, y, 0.801 if opt != "bridge" else 0.666, 0.212, 0.682, glass)
        if opt == "bar":
            box(0, y, 0.678, 0.072, 0.743, lamp)
            box(0, y, 0.413, 0.027, 0.79, pearl)
        elif opt == "curling":
            for k in [-1, 1]:
                box(0.343 * k, y, 0.238, 0.071, 0.762, lamp)
            box(0, -0.257, 0.624, 0.041, 0.744, silver)
        else:
            for k in range(5):
                box(0.213 * (k - 2), y, 0.094, 0.069, 0.763, [scarlet, ray, lime, cyan, orchid][k])
    elif opt in ["race", "shade", "delta"]:
        if opt == "delta":
            visor([(-0.792, 0.183), (0, -0.493), (0.792, 0.183), (0, 0.032)])
            box(0, 0.103, 0.063, 0.283, 0.79, lamp)
        elif opt == "race":
            visor(
                [
                    (-0.735, 0.215),
                    (0.704, 0.215),
                    (0.596, -0.14),
                    (0.257, -0.265),
                    (-0.265, -0.265),
                    (-0.649, -0.132),
                ]
            )
            box(0.31, -0.015, 0.133, 0.044, 0.79, white)
            for k in [-1, 1]:
                for j in range(3):
                    box(0.246 * k, -0.331 - 0.066 * j, 0.129, 0.02, 0.51, gun, 0.236 * k)
        else:
            reflect([(0.019, 0.125), (0.683, 0.229), (0.536, -0.221), (0.127, -0.231)], 0.668, glass)
            for k in [-1, 1]:
                box(k * 0.312, 0.012, 0.151, 0.032, 0.741, lamp, 0.139 * k)
    elif opt in ["bumper", "dial", "pool", "star"]:
        if opt == "bumper":
            eye(0, -0.036, 0.502, 48, 0.38)
            for k in [-1, 1]:
                box(0.558 * k, -0.06, 0.051, 0.192, 0.722, shell, k * -0.21)
        if opt == "dial":
            eye(0, -0.023, 0.493, 12, 0.0 + 0.165)
            for k in range(8):
                a = k * pi / 4
                box(0.275 * sin(a), 0.275 * cos(a) - 0.023, 0.022, 0.065, 0.826, white, -a)
            box(0.111, 0.079, 0.056, 0.213, 0.847, ray, -0.717)
        if opt == "pool":
            dome(0.581, 0.35, -0.102)
            coin(0, -0.088, 0.233, 0.768, white)
            coin(0, -0.088, 0.126, 0.799, glass)
        if opt == "star":
            dome(0.511, 0.45, 0.032)
            plate(move(star, 0.331, 0, 0.034), 0.79, lamp)
    elif opt in ["grille", "windows", "catcher", "net", "code"]:
        y = -0.098 if opt in ["catcher", "windows"] else -0.009
        box(0, y, 0.594, 0.361, 0.671, glass)
        if opt == "grille":
            for k in range(-2, 3):
                box(k * 0.211, 0, 0.054, 0.262 - 0.037 * abs(k), 0.745, lamp)
        if opt == "windows":
            for x in [-0.184, 0.184]:
                for v in [-0.216, 0.015]:
                    box(x, v, 0.109, 0.076, 0.751, lamp)
        if opt == "catcher":
            box(0, 0.046, 0.462, 0.07, 0.738, lamp)
            for j in range(3):
                box(0, -0.126 - j * 0.116, 0.54, 0.026, 0.769, silver)
            for k in [-1, 1]:
                box(0.234 * k, -0.196, 0.024, 0.194, 0.785, silver)
        if opt == "net":
            for k in [-1, 1]:
                for j in [-1, 0, 1]:
                    box(0.196 * j, -0.127, 0.031, 0.221, 0.757, lamp, k * 0.684)
            box(0, 0.176, 0.503, 0.075, 0.782, lamp)
        if opt == "code":
            for j in [-1, 1]:
                for k in [-1, 1]:
                    box(0.294 * j, 0.101 * k, 0.043, 0.172, 0.758, lamp, -k * 0.841)
    elif opt in ["curl", "pulse", "comet", "rainbow", "slash"]:
        dome(0.708, 0.324, -0.023)
        if opt == "curl":
            for j in range(14):
                x = (j - 6.5) * 0.078
                box(x, 0.113 * sin(6 * x) - 0.018, 0.061, 0.051, 0.797, lamp, 0.64 * cos(6 * x))
        if opt == "pulse":
            for j, h in enumerate([0.061, 0.172, 0.093, 0.256, 0.098, 0.125, 0.061]):
                box(0.159 * (j - 3), 0, 0.048, h, 0.756, lamp)
        if opt in ["comet", "slash"]:
            for j in range(3 if opt == "comet" else 1):
                box(
                    0.31 * (j - 1) if opt == "comet" else 0,
                    0,
                    0.276 if opt == "comet" else 0.758,
                    0.073,
                    0.759,
                    lamp,
                    0.944 if opt == "comet" else 0.513,
                )
        if opt == "rainbow":
            box(-0.36, 0, 0.334, 0.037, 0.748, white)
            for j, m in enumerate([scarlet, lime, cyan]):
                box(0.301, (j - 1) * 0.096, 0.364, 0.042, 0.769, m, 0.254 * (j - 1))
            plate(move(radial(3), 0.237), 0.832, orchid)
    elif opt in ["three", "triad", "diver", "flask", "twin"]:
        if opt == "triad":
            eye(0, 0.256, 0.288, 6)
            for k in [-1, 1]:
                eye(k * 0.301, -0.153, 0.278, 6)
        elif opt == "three":
            for k in [-1, 0, 1]:
                eye(k * 0.411, -0.028, 0.209, 8, 0.6)
        else:
            for k in [-1, 1]:
                if opt == "flask":
                    eye(k * 0.277, 0.056 * k - 0.055, 0.251 + k * 0.121)
                if opt == "diver":
                    eye(k * 0.32, 0.036, 0.34, 48, 0.761)
                if opt == "twin":
                    eye(k * 0.321, -0.047, 0.271, 4)
            if opt == "diver":
                coin(0, -0.361, 0.158, 0.723, glass, 6)
                for j in [-1, 0, 1]:
                    box(0, -0.363 + j * 0.071, 0.096, 0.018, 0.813, lamp)
    elif opt == "split":
        for k in [-1, 1]:
            box(0.229 * k, 0.008, 0.172, 0.414, 0.677, glass, 0.21 * k)
            box(0.229 * k, 0.008, 0.064, 0.287, 0.741, lamp, 0.21 * k)
    elif opt == "ninja":
        dome(0.67, 0.32)
        reflect([(0.051, -0.106), (0.566, 0.153), (0.497, -0.062), (0.141, -0.216)], 0.755, lamp)
        reflect([(0.024, -0.215), (0.512, -0.131), (0.412, -0.382), (0.02, -0.565)], 0.628, gun)
    elif opt == "keeper":
        for k in [-1, 1]:
            eye(0.278 * k, -0.033, 0.291, 5, 0.06)
        box(0, -0.404, 0.238, 0.076, 0.61, glass)
    elif opt == "gold":
        dome(0.652, 0.535)
        ball(0, 0.016, 0.615, 0.542, 0.432, 0.179, mat("Sun shield", (0.54, 0.215, 0.011), 0.94, 0.132))
        ball(-0.191, 0.216, 0.782, 0.172, 0.027, 0.026, pale).rotation_euler.z = 0.246
    elif opt == "pixels":
        for k in [-1, 1]:
            box(0.274 * k, -0.047, 0.271, 0.238, 0.647, glass)
            box(0.274 * k, -0.047, 0.127, 0.118, 0.731, lamp)
    else:
        raise ValueError(opt)


if __name__ == "__main__":
    fast = "proof" in sys.argv
    s.render.resolution_x = s.render.resolution_y = 96 if fast else 280
    s.camera.data.ortho_scale = 2.19
    s.cycles.adaptive_threshold = 0.064
    s.cycles.max_bounces = 3
    s.cycles.adaptive_min_samples = 3
    mattes = [av.black()] + [av.emit("ID", c, 1) for c in ["#FF0000", "#00FF00", "#0000FF"]]
    for name in designs:
        target = folder.parent / ("proof" if fast else "layers") / name
        if (target / "id.png").exists():
            continue
        target.mkdir(exist_ok=True, parents=True)
        build(name)
        for mask in [False, True]:
            s.use_nodes = not mask
            s.view_settings.view_transform = "Standard" if mask else "AgX"
            s.view_settings.look = "None" if mask else "AgX - High Contrast"
            if mask:
                for o in s.objects:
                    if o.type == "MESH":
                        m = o.data.materials[0]
                        o.data.materials[0] = mattes[{shell: 1, edge: 2, lamp: 3}.get(m, 0)]
            s.cycles.samples = 4 if mask or fast else 14
            s.render.filepath = str(target / ("id.png" if mask else "lit.png"))
            b.ops.render.render(write_still=True)
