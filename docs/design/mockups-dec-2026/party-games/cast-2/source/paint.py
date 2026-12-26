"""Round two's materials: paint with depth, chrome, pearl, carbon, foil, cracked light, hot metal, flame."""
import kit  # finds the first round's source
from looks import *  # its materials, and round 3's Blender kit under it
def fresh(key, make):
    if key in MATS: return MATS[key]
    m = make(); MATS[key] = m; return m
def _p(m): t, N, L = nodes(m); return t, N, L, N["Principled BSDF"]
def _bump(N, L, b, src, strength, dist): u = N.new("ShaderNodeBump"); u.inputs["Strength"].default_value = strength; u.inputs["Distance"].default_value = dist; L.new(src, u.inputs["Height"]); L.new(u.outputs[0], b.inputs["Normal"]); return u
def _attr(N, n): a = N.new("ShaderNodeAttribute"); a.attribute_name = n; return a.outputs["Fac"]
def _ramp(N, L, src, stops, interp="LINEAR"):
    r = N.new("ShaderNodeValToRGB"); L.new(src, r.inputs[0]); r.color_ramp.interpolation = interp; E = r.color_ramp.elements
    while len(E) < len(stops): E.new(.5)
    for e, (p, c) in zip(E, stops): e.position = p; e.color = lin(c) if isinstance(c, str) else c
    return r.outputs[0]
def _math(N, L, op, a, b=None, c=None, clamp=False):
    n = N.new("ShaderNodeMath"); n.operation = op; n.use_clamp = clamp
    for i, v in enumerate((a, b, c)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: L.new(v, n.inputs[i])
    return n.outputs[0]
BORDER = (.0085, .0022, .021, .0011)  # how wide a plate's border is, the groove inside it, and a second fine line
def _plate(N, L, b, col, border=None, grime=.75, lines=True):
    """A plate is not one flat colour: a border along its edge, a groove, a fine line, and dirt where light does not reach."""
    def mixin(q, c, x0): x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(q, x.inputs[0]); L.new(x0, x.inputs[6]); x.inputs[7].default_value = lin(c); return x.outputs[2]
    if isinstance(col, str): r = N.new("ShaderNodeRGB"); r.outputs[0].default_value = lin(col); col = r.outputs[0]
    if lines:
        e = _attr(N, "e"); w, g, w2, g2 = BORDER; at = lambda c, h, k: _math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", _math(N, L, "ABSOLUTE", _math(N, L, "SUBTRACT", e, c)), h), -k, .5, True)
        if border: col = mixin(_math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", e, w), -900., .5, True), border, col)
        gv = _math(N, L, "MAXIMUM", at(w, g * .5, 1100.), _math(N, L, "MULTIPLY", at(w2, g2 * .5, 1100.), .75)); col = mixin(_math(N, L, "MULTIPLY", gv, .88), "#07080a", col)
        u = N.new("ShaderNodeBump"); u.invert = True; u.inputs["Strength"].default_value = .7; u.inputs["Distance"].default_value = .0030; L.new(gv, u.inputs["Height"])
        if b.inputs["Normal"].links: L.new(b.inputs["Normal"].links[0].from_socket, u.inputs["Normal"])
        L.new(u.outputs[0], b.inputs["Normal"])
    if grime:
        ao = N.new("ShaderNodeAmbientOcclusion"); ao.samples = 4; ao.inputs["Distance"].default_value = .07; r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .25; r.inputs[2].default_value = .85; r.inputs[3].default_value = grime; r.inputs[4].default_value = 0; L.new(ao.outputs["AO"], r.inputs[0]); col = mixin(r.outputs[0], "#0b0a0c", col)
    return col
def _worn(N, L, b, col, edge, wear=.6):
    """Bare metal showing on the edges."""
    g = N.new("ShaderNodeNewGeometry"); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 34; no.inputs["Detail"].default_value = 6; co = N.new("ShaderNodeTexCoord"); L.new(co.outputs["Object"], no.inputs["Vector"]); a = _math(N, L, "MULTIPLY_ADD", no.outputs[0], .14, g.outputs["Pointiness"]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .615; r.inputs[2].default_value = .70; r.inputs[4].default_value = wear; L.new(a, r.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(r.outputs[0], x.inputs[0])
    if isinstance(col, str): x.inputs[6].default_value = lin(col)
    else: L.new(col, x.inputs[6])
    x.inputs[7].default_value = lin(edge); L.new(x.outputs[2], b.inputs["Base Color"]); return x.outputs[2]
def candy(c, deep=None, flake=.35, rough=.24, metal=.72, edge=None, wear=.45, a=None, line=None, border=None, grime=.75):
    """Car paint: metal flake under colour under clear lacquer; it goes deeper as it turns away."""
    def mk():
        m = mat(c, rough, metal, coat=1).copy(); t, N, L, b = _p(m); b.inputs["Coat Roughness"].default_value = .035; lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .42; col = _ramp(N, L, lw.outputs["Facing"], [(0, mix(c, "#ffffff", .10)), (.45, c), (1, deep or mix(c, "#05060c", .68))])
        for cc, sh in ((line, .0030), (a, 0)):  # a second colour painted on it, inside the mark a, with a thin line round it
            if cc: q = _math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", _attr(N, "a"), sh), -900., .5, True); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(q, x.inputs[0]); L.new(col, x.inputs[6]); x.inputs[7].default_value = lin(cc); col = x.outputs[2]
        if flake: v = N.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 420; co = N.new("ShaderNodeTexCoord"); L.new(co.outputs["Object"], v.inputs["Vector"]); _bump(N, L, b, v.outputs["Color"], flake * .35, .0016)
        _worn(N, L, b, _plate(N, L, b, col, border, grime), edge or mix(c, "#ffffff", .6), wear)
        return m
    return fresh(("candy", c, deep, flake, rough, metal, wear, a, line, border, grime), mk)
def chrome(c="#dfe6ee", rough=.07, bump=.0): return fresh(("chrome", c, rough, bump), lambda: mat(c, rough, 1, coat=.3, bump=bump, bs=9, rv=.03, vs=4).copy())
def pearl(c, a, z, rough=.20, metal=.25, wear=.35, edge="#ffffff", border=None, grime=.8):
    """A shell that changes colour as it turns: c facing you, a on the slope, z at the rim."""
    def mk():
        m = mat(c, rough, metal, coat=1).copy(); t, N, L, b = _p(m); b.inputs["Coat Roughness"].default_value = .04; lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .5; col = _ramp(N, L, lw.outputs["Facing"], [(.05, c), (.42, mix(c, a, .55)), (.68, a), (1, z)]); _worn(N, L, b, _plate(N, L, b, col, border, grime), edge, wear); return m
    return fresh(("pearl", c, a, z, rough, metal, wear, border, grime), mk)
def carbon(c="#101317", c2="#2b3138", n=46):
    """Woven carbon under lacquer."""
    def mk():
        m = mat(c, .32, .35, coat=1).copy(); t, N, L, b = _p(m); b.inputs["Coat Roughness"].default_value = .03; co = N.new("ShaderNodeTexCoord"); k = N.new("ShaderNodeTexChecker"); mp = N.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (.6, .4, .785); L.new(co.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], k.inputs[0]); k.inputs["Scale"].default_value = n; k.inputs["Color1"].default_value = lin(c); k.inputs["Color2"].default_value = lin(c2); L.new(k.outputs[0], b.inputs["Base Color"]); r = N.new("ShaderNodeMapRange"); L.new(k.outputs[1], r.inputs[0]); r.inputs[3].default_value = .22; r.inputs[4].default_value = .5; L.new(r.outputs[0], b.inputs["Roughness"]); return m
    return fresh(("carbon", c, c2, n), mk)
def foil(c="#cfd6dd", rough=.26, crease=.9, n=15):
    """Crumpled metal cloth, as a furnace suit is made of."""
    def mk():
        m = mat(c, rough, .92, coat=.15).copy(); t, N, L, b = _p(m); co = N.new("ShaderNodeTexCoord"); a = N.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = n; a.inputs["Detail"].default_value = 3; a.inputs["Distortion"].default_value = 1.4; L.new(co.outputs["Object"], a.inputs["Vector"]); v = N.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = n * 1.1; L.new(co.outputs["Object"], v.inputs["Vector"]); s = _math(N, L, "MULTIPLY_ADD", v.outputs[0], .5, a.outputs[0]); _bump(N, L, b, s, crease * .75, .022); return m
    return fresh(("foil", c, rough, crease, n), mk)
def panels(base, a=None, b=None, line=None, lit=None, rough=.46, metal=.05, coat=.35, sheen=.15, knit=.25, w=.0028, n=420, ribs=1.0):
    """A suit in panels. a, b: the colours inside each mark; line: piping along their edges; lit: piping that glows."""
    def mk():
        m = mat(base, rough, metal, coat=coat, sheen=sheen).copy(); t, N, L, p = _p(m); p.inputs["Coat Roughness"].default_value = .18; col = None
        for k, c in (("a", a), ("b", b)):
            if not c: continue
            q = _math(N, L, "MULTIPLY_ADD", _attr(N, k), -900., .5, True); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(q, x.inputs[0]); x.inputs[7].default_value = lin(c)
            if col is None: x.inputs[6].default_value = lin(base)
            else: L.new(col, x.inputs[6])
            col = x.outputs[2]
        if line or lit:
            q = _math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", _math(N, L, "ABSOLUTE", _attr(N, "a")), w), -900., .5, True); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(q, x.inputs[0]); x.inputs[7].default_value = lin(lit or line)
            if col is None: x.inputs[6].default_value = lin(base)
            else: L.new(col, x.inputs[6])
            col = x.outputs[2]
            if lit: p.inputs["Emission Color"].default_value = lin(lit); L.new(_math(N, L, "MULTIPLY", q, 1.7), p.inputs["Emission Strength"])
        if col is not None: L.new(col, p.inputs["Base Color"])
        ao = N.new("ShaderNodeAmbientOcclusion"); ao.samples = 4; ao.inputs["Distance"].default_value = .06; r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .2; r.inputs[2].default_value = .8; r.inputs[3].default_value = .7; r.inputs[4].default_value = 0; L.new(ao.outputs["AO"], r.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(r.outputs[0], x.inputs[0]); x.inputs[7].default_value = lin("#08080a")
        if col is None: x.inputs[6].default_value = lin(base)
        else: L.new(col, x.inputs[6])
        L.new(x.outputs[2], p.inputs["Base Color"])
        if ribs:  # the joints are ribbed, like a pressure suit's
            q = _math(N, L, "MULTIPLY_ADD", _attr(N, "b"), -260., .5, True); wv = _math(N, L, "POWER", _math(N, L, "ABSOLUTE", _math(N, L, "SINE", _math(N, L, "MULTIPLY", _attr(N, "r"), math.pi / .0145))), .6); u = N.new("ShaderNodeBump"); u.inputs["Strength"].default_value = ribs; u.inputs["Distance"].default_value = .0075; L.new(_math(N, L, "MULTIPLY", wv, q), u.inputs["Height"]); rb = u.outputs[0]; L.new(rb, p.inputs["Normal"])
        if knit: co = N.new("ShaderNodeTexCoord"); v = N.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = n * .55; L.new(co.outputs["Object"], v.inputs["Vector"]); u2 = _bump(N, L, p, v.outputs[0], knit, .0022); ribs and L.new(rb, u2.inputs["Normal"])
        return m
    return fresh(("panels", base, a, b, line, lit, rough, metal, coat, knit, w, ribs), mk)
def cracked(under, e, scale=5.5, wide=.028, k=3.0, some=.55, seed=0.0):
    """Any material, broken by cracks with light in them. some: how much of it is whole."""
    def mk():
        m = under.copy(); t, N, L, b = _p(m); co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (seed, seed * .7, seed * 1.3); L.new(co.outputs["Object"], mp.inputs[0]); wr = N.new("ShaderNodeTexNoise"); wr.inputs["Scale"].default_value = 9; L.new(mp.outputs[0], wr.inputs["Vector"]); ad = N.new("ShaderNodeVectorMath"); ad.operation = "MULTIPLY_ADD"; L.new(wr.outputs["Color"], ad.inputs[0]); ad.inputs[1].default_value = (.09,) * 3; L.new(mp.outputs[0], ad.inputs[2])
        v = N.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = scale; L.new(ad.outputs[0], v.inputs["Vector"]); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.2; n.inputs["Detail"].default_value = 2; L.new(mp.outputs[0], n.inputs["Vector"]); wd = _math(N, L, "MULTIPLY", _math(N, L, "SUBTRACT", n.outputs[0], some, clamp=True), wide * 5); q = _math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", v.outputs[0], wd), -140., .5, True); dk = _math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", v.outputs[0], _math(N, L, "MULTIPLY", wd, 1.9)), -70., .5, True)
        f = b.inputs["Base Color"].links[0].from_socket if b.inputs["Base Color"].links else None; x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(_math(N, L, "MULTIPLY", dk, .92), x.inputs[0]); x.inputs[7].default_value = lin(mix(e, "#000000", .85))
        if f is not None: L.new(f, x.inputs[6])
        else: x.inputs[6].default_value = b.inputs["Base Color"].default_value
        L.new(x.outputs[2], b.inputs["Base Color"]); b.inputs["Emission Color"].default_value = lin(e); L.new(_math(N, L, "MULTIPLY", q, k), b.inputs["Emission Strength"]); return m
    return fresh(("cracked", under.name, e, scale, wide, some, seed), mk)
def hot(under, k=2.6, cool="#7a0d02"):
    """Metal heated from one end: h is 0 where it is cold and 1 where it is about to run."""
    def mk():
        m = under.copy(); t, N, L, b = _p(m); co = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 11; n.inputs["Detail"].default_value = 5; L.new(co.outputs["Object"], n.inputs["Vector"]); h = _math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", n.outputs[0], .5), .42, _attr(N, "h"), True); L.new(_ramp(N, L, h, [(.12, "#000000"), (.38, cool), (.60, "#e8360a"), (.82, "#ff8a1c"), (1, "#ffd27a")]), b.inputs["Emission Color"]); L.new(_ramp(N, L, h, [(.12, "#000000"), (.4, "#555555"), (1, "#ffffff")]), b.inputs["Emission Strength"]); s = b.inputs["Emission Strength"].links[0].from_socket; L.new(_math(N, L, "MULTIPLY", s, k), b.inputs["Emission Strength"]); return m
    return fresh(("hot", under.name, k), mk)
def fire(a="#fff0b0", b="#ff9a24", c="#ff3d08", k=3.2, thick=.92):
    """Flame: near white at the root, thinning to nothing at the tip."""
    def mk():
        m = D.materials.new("fire"); t, N, L = nodes(m); N.clear(); h = _attr(N, "h"); e = N.new("ShaderNodeEmission"); L.new(_ramp(N, L, h, [(0, a), (.28, b), (.75, c), (1, mix(c, "#200000", .5))]), e.inputs[0]); e.inputs[1].default_value = k; lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .35; al = _math(N, L, "MULTIPLY", _math(N, L, "SUBTRACT", 1.0, _math(N, L, "MULTIPLY", h, .80)), _math(N, L, "SUBTRACT", thick, _math(N, L, "MULTIPLY", lw.outputs["Facing"], .75), clamp=True)); tr = N.new("ShaderNodeBsdfTransparent"); x = N.new("ShaderNodeMixShader"); L.new(al, x.inputs[0]); L.new(tr.outputs[0], x.inputs[1]); L.new(e.outputs[0], x.inputs[2]); o = N.new("ShaderNodeOutputMaterial"); L.new(x.outputs[0], o.inputs[0]); return m
    return fresh(("fire", a, b, c, k), mk)
def mirror(c, tint=None, k=.0, rough=.03):
    """Visor glass you cannot see into: a dark mirror with colour in it. k: a little light of its own."""
    def mk():
        m = mat(c, rough, .85, coat=1).copy(); t, N, L, b = _p(m); b.inputs["Coat Roughness"].default_value = .01; lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .5; q = _ramp(N, L, lw.outputs["Facing"], [(0, c), (.55, mix(c, tint or c, .6)), (1, tint or c)]); L.new(q, b.inputs["Base Color"])
        if k: L.new(q, b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = k
        return m
    return fresh(("mirror", c, tint, k, rough), mk)
def satin(c, c2=None, rough=.34, sheen=.6):
    """Heavy cloth with a shine along its folds."""
    def mk():
        m = mat(c, rough, .12, coat=.12, sheen=sheen).copy(); t, N, L, b = _p(m); lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .5; L.new(_ramp(N, L, lw.outputs["Facing"], [(0, mix(c, "#ffffff", .10)), (.5, c), (1, c2 or mix(c, "#000000", .55))]), b.inputs["Base Color"]); return m
    return fresh(("satin", c, c2, rough), mk)
def leather_(c, rough=.36): return fresh(("lea", c, rough), lambda: mat(c, rough, coat=.45, bump=.30, bs=85, var=.16, vs=6, sheen=.1).copy())
def veil(e, a=.30, k=1.2):
    """Cloth made of light: see-through, brighter where it folds away from you."""
    def mk():
        m = D.materials.new("veil"); t, N, L = nodes(m); N.clear(); lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .30; em = N.new("ShaderNodeEmission"); L.new(_ramp(N, L, lw.outputs["Facing"], [(0, mix(e, "#000820", .45)), (.6, e), (1, mix(e, "#ffffff", .55))]), em.inputs[0]); em.inputs[1].default_value = k; tr = N.new("ShaderNodeBsdfTransparent"); gl = N.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .12; m1 = N.new("ShaderNodeMixShader"); m1.inputs[0].default_value = .22; L.new(em.outputs[0], m1.inputs[1]); L.new(gl.outputs[0], m1.inputs[2]); x = N.new("ShaderNodeMixShader"); L.new(_math(N, L, "MULTIPLY_ADD", lw.outputs["Facing"], .75, a, True), x.inputs[0]); L.new(tr.outputs[0], x.inputs[1]); L.new(m1.outputs[0], x.inputs[2]); o = N.new("ShaderNodeOutputMaterial"); L.new(x.outputs[0], o.inputs[0]); return m
    return fresh(("veil", e, a, k), mk)

def lite(e, k=1.0, hot=.30):
    """A lit part: a paler middle, its own colour at the sides, and never so bright that the colour goes."""
    def mk():
        m = D.materials.new("lite"); t, N, L = nodes(m); N.clear(); lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .5; em = N.new("ShaderNodeEmission"); L.new(_ramp(N, L, lw.outputs["Facing"], [(0, mix(e, "#ffffff", hot)), (.35, mix(e, "#ffffff", hot * .25)), (1, mix(e, "#000000", .35))]), em.inputs[0]); em.inputs[1].default_value = k; o = N.new("ShaderNodeOutputMaterial"); L.new(em.outputs[0], o.inputs[0]); return m
    return fresh(("lite", e, k, hot), mk)
def slick(a="#0c1222", b="#1d8f9a", c="#7a2be0", d="#e0359a", rough=.16, metal=.85, ribs=1.0):
    """Oil on water: the colour runs as the body turns."""
    def mk():
        m = mat(a, rough, metal, coat=1).copy(); t, N, L, p = _p(m); lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .5; co = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.4; n.inputs["Distortion"].default_value = 1.2; L.new(co.outputs["Object"], n.inputs["Vector"]); q = _math(N, L, "MULTIPLY_ADD", _math(N, L, "SUBTRACT", n.outputs[0], .5), .8, lw.outputs["Facing"], True); L.new(_ramp(N, L, q, [(0, a), (.22, mix(a, c, .5)), (.42, c), (.62, d), (.80, b), (1, mix(b, "#ffffff", .3))]), p.inputs["Base Color"])
        if ribs: q = _math(N, L, "MULTIPLY_ADD", _attr(N, "b"), -260., .5, True); wv = _math(N, L, "POWER", _math(N, L, "ABSOLUTE", _math(N, L, "SINE", _math(N, L, "MULTIPLY", _attr(N, "r"), math.pi / .0145))), .6); _bump(N, L, p, _math(N, L, "MULTIPLY", wv, q), ribs, .0075)
        return m
    return fresh(("slick", a, b, c, d, rough, ribs), mk)
