"""Pictures of them for the games: python sprites4.py <who>-<swing|wall|run|guard|...>-<side|back|front> ...
Clear background, square on, 400 px to a unit, with the points a game holds them by (.json)."""
from studio4 import *
VIEW = {"side": (1.22, 0, 0), "flat": (1.50, 0, 0), "back": (2.80, 0, .40), "front": (-.18, 0, .02)}
def lamp(kind):
    if kind == "lava": world([(-1, "#5a2410"), (0, "#4a2a26"), (.4, "#2a3550"), (1, "#39486c")], k=.9); light("AREA", (0, 6, 1.6), (0, 0, 1), 620, "#ff9a4a", 3); light("AREA", (4, -3, 5), (0, 0, 1), 420, "#dfe6ff", 3); light("AREA", (-4, 1, 3), (0, 0, 1), 420, "#ffb070", 2)
    else: world([(-1, "#6f7888"), (0, "#a9b3c4"), (1, "#e8eefb")], k=.95); light("AREA", (4, -6, 6), (0, 0, 1), 900, "#fff6e6", 2.5); light("AREA", (-5, -4, 3), (0, 0, 1), 160, "#cfe0ff", 4)
# plain colours for the drawn games: no scratches, nothing smaller than an ink line
FLAT = {"volta": ("#2f6bff", "#6f7f98", dict(pale="#f4f2ea", braid="#8fa3c8")), "amp": ("#ff6a1c", "#454c5a", dict(pale="#fff6e6", dark="#15171c")), "ohm": ("#2c9a70", "#4a6259", dict(glaze="#fbf1da")), "farad": ("#d81f35", "#3c3f4d", dict(drape="#a3142a", lining="#2a2b35", lacquer="#4a4e5e")), "gauss": ("#f6f2e8", "#6a52c0", dict(violet="#7a55e0", rubber="#4a4266", glove="#4d3f8c"))}
GL = dict(volta="#d6e6ff", amp="#ffc01e", ohm="#8dffc8", farad="#ff8a90", gauss="#c58bff")
def flat(d):
    pl, cl, more = FLAT[d]; e = DES[d]["e"]; M = {**dict(mine=pl, pale="#efe9da", cloth=cl, steel="#7d8896", dark="#1b1e25", web="#574c3a", canvas="#6d6048", rubber="#343944", brass="#e2a94c", copper="#d9824a", glove="#4c4038", boot="#4c4038", mark="#fffaf0", glassdark="#101218", seam="#15171c", seal="#2b2f38"), **more}; keys = sorted([*M, "visor", "light", "cell"], key=len, reverse=True)
    def m(n):
        k = next((k for k in keys if n.startswith(k)), "steel"); return glow(GL[d] if k == "visor" else mix(e, "#ffffff", .6), 1.5 if k == "visor" else 1.9) if k in ("visor", "light", "cell") else mat(M[k], .85, spec=.2)
    return m
def go(what):
    who, pose, view = what.split("-"); yaw, dx, el = VIEW[view]; warm([(who, pose, FN)]); reset(); f = person(who, (0, 0, 0), yaw, pose, fine=FN, over=None if view == "back" else flat(who)); lamp("lava" if view == "back" else "day"); r = 12; o = camera((dx, -r * math.cos(el), 1.05 + r * math.sin(el)), (0, 0, 1.05), 10, 1300, 1300); o.data.type = "ORTHO"; o.data.ortho_scale = 3.25; C.view_layer.update(); W = f.g2.matrix_world; J = f.J
    M = {n: W @ V(tuple(J[k])) for n, k in (("chest", "chs"), ("head", "hed"), ("ankL", "anL"), ("ankR", "anR"), ("wrL", "wrL"), ("wrR", "wrR")) if k in J}
    # the soles and the palm, from the solids themselves
    for n, key in (("bootL", "bootL"), ("bootR", "bootR"), ("handL", "gloveL"), ("handR", "gloveR")):
        try: v = parts(who, pose, FN)[0]; v = next(v[k][0] for k in v if k.startswith(key)); q = v.mean(0); M[n] = W @ V(tuple(map(float, q)))
        except StopIteration: pass
    print(sorted(k for k in J if isinstance(k, str))[:60] if "-v" in sys.argv else "", end=""); bk.render(f"sprites/{what}", 40, clear=True, marks=M, pct=PCT or 100)
if __name__ == "__main__":
    for w in sys.argv[1:]:
        if w != "-v": go(w)
