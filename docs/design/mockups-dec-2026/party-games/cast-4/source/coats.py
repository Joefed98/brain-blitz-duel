"""What it is all made of. Paint over primer over steel, chipped where a plate has an edge, dusty towards the boots, dark where dirt sits."""
from paint import *
from paint import _p, _math, _attr, _bump, _ramp
def _noise(N, L, s, d=6, r=.6, st=None, w=0.):
    co = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = s; n.inputs["Detail"].default_value = d; n.inputs["Roughness"].default_value = r; n.inputs["Distortion"].default_value = w; src = co.outputs["Object"]
    if st: mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = st; mp.inputs["Rotation"].default_value = (.5, .3, .2); L.new(src, mp.inputs[0]); src = mp.outputs[0]
    L.new(src, n.inputs["Vector"]); return n.outputs[0]
def _rng(N, L, s, a, b, c=0., d=1.): r = N.new("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; L.new(s, r.inputs[0]); [setattr(r.inputs[i + 1], "default_value", v) for i, v in enumerate((a, b, c, d))]; return r.outputs[0]
def _mx(N, L, f, a, b):
    x = N.new("ShaderNodeMix"); x.data_type = "RGBA"
    if isinstance(f, (int, float)): x.inputs[0].default_value = f
    else: L.new(f, x.inputs[0])
    for i, c in ((6, a), (7, b)):
        if isinstance(c, str): x.inputs[i].default_value = lin(c)
        else: L.new(c, x.inputs[i])
    return x.outputs[2]
def _dirt(N, L, col, k=.8, dist=.05, dark="#0c0b0b"):
    ao = N.new("ShaderNodeAmbientOcclusion"); ao.samples = 4; ao.inputs["Distance"].default_value = dist; return _mx(N, L, _rng(N, L, ao.outputs["AO"], .20, .88, k, 0), col, dark)
def _dust(N, L, col, k, tone="#a08d74"):
    """Settled on whatever faces up, and thicker towards the ground."""
    co = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(co.outputs["Object"], sp.inputs[0]); ge = N.new("ShaderNodeNewGeometry"); sn = N.new("ShaderNodeSeparateXYZ"); L.new(ge.outputs["Normal"], sn.inputs[0]); low = _rng(N, L, sp.outputs[2], .02, .75, 1, .10); up = _rng(N, L, sn.outputs[2], .2, 1, .25, 1); n = _rng(N, L, _noise(N, L, 7, 8, .7), .34, .72); return _mx(N, L, _math(N, L, "MULTIPLY", _math(N, L, "MULTIPLY", _math(N, L, "MULTIPLY_ADD", up, .5, low), n), k), col, tone), n
def coat(c, wear=1., rough=.40, metal=.10, lac=.22, dust=.48, steel="#8f969c", primer=None, edge=None, scuffs=1., grime=.8, flat=False):
    """Painted plate. wear: how far the chips run in from an edge."""
    def mk():
        m = mat(c, rough, metal, coat=lac).copy(); t, N, L, b = _p(m); b.inputs["Coat Roughness"].default_value = .22; e = _attr(N, "e"); big, sml = _noise(N, L, 6.5, 7, .62), _noise(N, L, 62, 7, .66, None, .6); mid = _noise(N, L, 21, 6, .6)
        v = _math(N, L, "ADD", _math(N, L, "MULTIPLY", sml, 2.4), _math(N, L, "MULTIPLY_ADD", big, 2.0, -2.28)); chip = _math(N, L, "SUBTRACT", v, _math(N, L, "DIVIDE", e, .0050 * max(wear, .01)))
        sc = _math(N, L, "MULTIPLY_ADD", mid, 5.0, _math(N, L, "MULTIPLY_ADD", sml, 3.2, -5.20 + .20 * (1 - scuffs))); chip = _math(N, L, "MAXIMUM", chip, sc) if scuffs else chip
        bare = _rng(N, L, chip, .02, .10); prim = _rng(N, L, chip, -.20, -.12); col = _mx(N, L, _rng(N, L, big, .36, .66, 0, .55), c, mix(c, "#0a0b0d", .36)); col = _mx(N, L, _rng(N, L, mid, .52, .74, 0, .28), col, mix(c, "#cfc7b8", .42)); col = _mx(N, L, _rng(N, L, e, .0, .010, .42, 0), col, edge or mix(c, "#ffffff", .35))
        ln = _noise(N, L, 30, 3, .5, (.8, 26, 9)); ln2 = _noise(N, L, 26, 3, .5, (24, 1.0, 11)); s = _math(N, L, "MAXIMUM", _rng(N, L, ln, .690, .715), _rng(N, L, ln2, .700, .725)); col = _mx(N, L, _math(N, L, "MULTIPLY", s, .55), col, mix(c, "#e8e4da", .55)); col = _mx(N, L, prim, col, primer or mix(c, "#14100d", .72)); col = _mx(N, L, bare, col, steel)
        col = _mx(N, L, _math(N, L, "MULTIPLY", _attr(N, "c"), .82), col, "#0b0a0a"); col, dn = _dust(N, L, col, dust); col = _dirt(N, L, col, grime); L.new(col, b.inputs["Base Color"]); L.new(_math(N, L, "MULTIPLY_ADD", bare, .82 - metal, metal), b.inputs["Metallic"])
        L.new(_math(N, L, "ADD", _rng(N, L, big, .3, .7, rough - .08, rough + .16), _math(N, L, "MULTIPLY", dn, .10)), b.inputs["Roughness"]); L.new(_rng(N, L, prim, 0, 1, lac, 0), b.inputs["Coat Weight"]); h = _math(N, L, "SUBTRACT", _math(N, L, "MULTIPLY", sml, .10), prim); _bump(N, L, b, h, .55, .0011); return m
    return fresh(("coat", c, wear, rough, metal, lac, dust, steel, primer, scuffs, grime), mk)
def steel(c="#3b4047", bright="#aeb6bd", rough=.38, dust=.22, wear=1.):
    """Bare metal: dark in the field, rubbed bright on its edges."""
    def mk():
        m = mat(c, rough, .92).copy(); t, N, L, b = _p(m); e = _attr(N, "e"); big, sml = _noise(N, L, 9, 6), _noise(N, L, 70, 6, .65); k = _math(N, L, "SUBTRACT", _math(N, L, "MULTIPLY_ADD", sml, 2.2, _math(N, L, "MULTIPLY_ADD", big, 1.2, -1.10)), _math(N, L, "DIVIDE", e, .0045 * wear)); col = _mx(N, L, _rng(N, L, big, .35, .68, 0, .5), c, mix(c, "#000000", .45)); col = _mx(N, L, _rng(N, L, k, -.25, .35), col, bright); ln = _noise(N, L, 30, 3, .5, (1, 30, 11)); col = _mx(N, L, _rng(N, L, ln, .68, .71, 0, .5), col, bright)
        col = _mx(N, L, _math(N, L, "MULTIPLY", _attr(N, "c"), .8), col, "#0a0a0b"); col, dn = _dust(N, L, col, dust); col = _dirt(N, L, col, .8); L.new(col, b.inputs["Base Color"]); L.new(_rng(N, L, sml, .3, .7, rough - .10, rough + .14), b.inputs["Roughness"]); L.new(_math(N, L, "MULTIPLY_ADD", dn, -.25, .95), b.inputs["Metallic"]); _bump(N, L, b, sml, .18, .0010); return m
    return fresh(("steel4", c, bright, rough, dust, wear), mk)
def stuff(c, n=300, rough=.82, sheen=.35, dust=.35, deep=.45, tint=None, fray=0.):
    """Heavy cloth, webbing or canvas."""
    def mk():
        m = weave(c, rough, n, deep, sheen, tint or mix(c, "#ffffff", .4), .16).copy(); t, N, L, b = _p(m); col = b.inputs["Base Color"].links[0].from_socket
        if fray: col = _mx(N, L, _rng(N, L, _attr(N, "e"), 0, .006, fray, 0), col, mix(c, "#ffffff", .5))
        col = _mx(N, L, _rng(N, L, _noise(N, L, 8, 7), .42, .72, 0, .45), col, mix(c, "#060606", .5)); col, _ = _dust(N, L, col, dust); col = _dirt(N, L, col, .85, .06); L.new(col, b.inputs["Base Color"]); return m
    return fresh(("stuff", c, n, rough, sheen, dust, deep, fray), mk)
def rubber(c="#17191c", rough=.55, dust=.35):
    def mk(): m = mat(c, rough, 0, bump=.12, bs=180).copy(); t, N, L, b = _p(m); col = _mx(N, L, _rng(N, L, _attr(N, "e"), 0, .008, .35, 0), c, mix(c, "#ffffff", .3)); col, _ = _dust(N, L, col, dust); col = _dirt(N, L, col, .7); L.new(col, b.inputs["Base Color"]); return m
    return fresh(("rubber", c, rough, dust), mk)
def glaze(c="#e6dcc6", deep="#8a5a34", dust=.20):
    """Fired porcelain, as on a pylon: thick glaze, brown where it runs thin on an edge, crazed and stained."""
    def mk():
        m = mat(c, .16, 0, coat=1).copy(); t, N, L, b = _p(m); b.inputs["Coat Roughness"].default_value = .05; e = _attr(N, "e"); n = _noise(N, L, 24, 6); col = _mx(N, L, _rng(N, L, _math(N, L, "MULTIPLY_ADD", n, -.006, e), -.004, .003, .85, 0), c, deep); vo = N.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 46; co = N.new("ShaderNodeTexCoord"); L.new(co.outputs["Object"], vo.inputs["Vector"]); col = _mx(N, L, _rng(N, L, vo.outputs[0], .0, .025, .30, 0), col, deep); col, _ = _dust(N, L, col, dust); col = _dirt(N, L, col, .7); L.new(col, b.inputs["Base Color"]); return m
    return fresh(("glaze", c, deep), mk)
def pane(e, k=1., deep=.5, lines=0):
    """A visor: dark tinted glass, lit from inside. Bright at its rim, deeper in the middle, with a hard shine over it."""
    def mk():
        m = mat("#020407", .05, coat=1).copy(); t, N, L, b = _p(m); b.inputs["Coat Roughness"].default_value = .02; d = _attr(N, "e"); g = _rng(N, L, d, 0, .017, 1, deep); lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .35; g = _math(N, L, "MULTIPLY", g, _rng(N, L, lw.outputs["Facing"], .2, 1, 1, .35)); col = _mx(N, L, _rng(N, L, d, 0, .006, .55, 0), e, mix(e, "#ffffff", .75)); L.new(col, b.inputs["Emission Color"])
        if lines: co = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(co.outputs["Object"], sp.inputs[0]); w = _math(N, L, "SINE", _math(N, L, "MULTIPLY", sp.outputs[2], lines)); g = _math(N, L, "MULTIPLY", g, _rng(N, L, w, -.2, .4, .72, 1))
        L.new(_math(N, L, "MULTIPLY", g, 1.45 * k), b.inputs["Emission Strength"]); return m
    return fresh(("pane", e, k, deep, lines), mk)
def charge(e, k=2.6):
    """Stored light: a white-hot core that wanders, in its own colour."""
    def mk(): m = mat("#050505", .1).copy(); t, N, L, b = _p(m); lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .5; n = _rng(N, L, _noise(N, L, 38, 4, .6, None, 1.5), .40, .62); col = _mx(N, L, _math(N, L, "MULTIPLY", _rng(N, L, lw.outputs["Facing"], 0, .75, 1, 0), _math(N, L, "MULTIPLY_ADD", n, .6, .30)), e, "#ffffff"); L.new(col, b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = k; return m
    return fresh(("charge", e, k), mk)
def spray(c, wear=.5):
    """Stencilled paint, worn thin."""
    def mk():
        m = mat(c, .55).copy(); t, N, L, b = _p(m); n = _math(N, L, "ADD", _math(N, L, "MULTIPLY", _noise(N, L, 62, 7, .66, None, .6), .55), _math(N, L, "MULTIPLY", _noise(N, L, 21, 6), .45)); L.new(_rng(N, L, n, .50 + .10 * (1 - wear), .54 + .10 * (1 - wear), 1, .12), b.inputs["Alpha"]); col, _ = _dust(N, L, _mx(N, L, 0., c, c), .25); L.new(col, b.inputs["Base Color"]); return m
    return fresh(("spray", c, wear), mk)
