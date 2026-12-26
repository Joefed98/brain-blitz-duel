"""The night stadium: one bowl for all five events. Metres. The straight runs up +y; lanes 1 to 8 are x 0 to 9.76; the field is x below 0.
Nothing here is from a picture: every seat, lamp and board is built from code."""
from moves5 import *
from PIL import Image, ImageDraw, ImageFont
CX, HS, R0 = -33.0, 40.0, 46.0  # the bowl's middle, half its straight, and the radius of its front rail
LANE = 1.22; lane = lambda n: (n - .5) * LANE
BOLT = [(p[0] * 3.1, p[1] * 3.1) for p in HE.BOLT] if hasattr(HE, "BOLT") else [(.112, .465), (-.26, -.056), (-.05, -.056), (-.16, -.49), (.267, .112), (.056, .112), (.254, .465)]
GOLD, CYAN, NAVY = "#FFC04A", "#22E4FF", "#0b1230"
def path(d, n=260):
    """The bowl's line, d metres out from the rail: points and outward normals, going round once."""
    r = R0 + d; a = HS * 2; b = math.pi * R0; L = 2 * (a + b); P = []
    for i in range(n):
        s = L * i / n
        if s < a: p, q = (CX + r, -HS + s), (1, 0)
        elif s < a + b: t = (s - a) / R0; q = (math.cos(t), math.sin(t)); p = (CX + r * q[0], HS + r * q[1])
        elif s < 2 * a + b: p, q = (CX - r, HS - (s - a - b)), (-1, 0)
        else: t = math.pi + (s - 2 * a - b) / R0; q = (math.cos(t), math.sin(t)); p = (CX + r * q[0], -HS + r * q[1])
        P.append((*p, *q))
    return np.array(P), L
def sweep(prof, m, n=260, smooth=False, uvrep=None):
    """A cross-section [(out, up)...] taken all the way round."""
    rings = [path(d, n)[0] for d, _ in prof]; V_, Fc, U = [], [], []
    for (d, z), P in zip(prof, rings):
        for i in range(n + 1): p = P[i % n]; V_.append((p[0], p[1], z)); U.append((0, 0))
    k = n + 1
    for j in range(len(prof) - 1):
        for i in range(n): Fc.append((j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i))
    if uvrep: U = [(-i / n * uvrep, j / (len(prof) - 1)) for j in range(len(prof)) for i in range(n + 1)]
    return obj(make(None, V_, Fc, smooth, U), m)
def led(name, draw, w=2048, h=64, k=2.0, rep=1):
    """A light board that shows a drawn strip."""
    f = os.path.join(os.environ.get("SCULPT_CACHE", "/tmp"), name + ".png"); im = Image.new("RGB", (w, h), (3, 6, 18)); draw(ImageDraw.Draw(im), w, h); im.save(f)
    m = D.materials.new("led"); t, N, L = nodes(m); N.clear(); u = N.new("ShaderNodeUVMap"); i = N.new("ShaderNodeTexImage"); i.image = D.images.load(f); e = N.new("ShaderNodeEmission"); e.inputs[1].default_value = k; o = N.new("ShaderNodeOutputMaterial"); L.new(u.outputs[0], i.inputs[0]); L.new(i.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0]); return m
FNT = lambda s: ImageFont.truetype(os.environ["FONT"], s)
def bolt2(d, x, y, s, c): d.polygon([(x + a * s, y - b * s) for a, b in [(.10, .5), (-.28, -.06), (-.05, -.06), (-.16, -.5), (.28, .10), (.05, .10), (.26, .5)]], fill=c)
def ribbon(d, w, h):
    d.rectangle((0, 0, w, h), fill=(5, 14, 48)); d.rectangle((0, 0, w, 3), fill=(34, 228, 255)); d.rectangle((0, h - 4, w, h), fill=(34, 228, 255))
    for x in range(0, w, 512): d.text((x + 150, h / 2), "JOULZ", font=FNT(44), fill=(235, 244, 255), anchor="mm"); bolt2(d, x + 256, h / 2, 46, (255, 190, 60)); [d.polygon([(x + 330 + 34 * i, 14), (x + 346 + 34 * i, 14), (x + 330 + 34 * i, h - 14), (x + 314 + 34 * i, h - 14)], fill=(20, 90, 170)) for i in range(5)]
def beam(c=("#cfe4ff"), k=.5, a=.10):
    kk = ("beam", c, k, a)
    if kk in MATS: return MATS[kk]
    m = D.materials.new("beam"); t, N, L = nodes(m); N.clear(); e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(c); e.inputs[1].default_value = k; tr = N.new("ShaderNodeBsdfTransparent"); x = N.new("ShaderNodeMixShader"); o = N.new("ShaderNodeOutputMaterial")
    co = N.new("ShaderNodeTexCoord"); s = N.new("ShaderNodeSeparateXYZ"); L.new(co.outputs["Generated"], s.inputs[0]); p = N.new("ShaderNodeMath"); p.operation = "POWER"; L.new(s.outputs[2], p.inputs[0]); p.inputs[1].default_value = 2.0
    lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .5; f = N.new("ShaderNodeMath"); f.operation = "SUBTRACT"; f.inputs[0].default_value = 1; L.new(lw.outputs["Facing"], f.inputs[1]); q = N.new("ShaderNodeMath"); q.operation = "POWER"; L.new(f.outputs[0], q.inputs[0]); q.inputs[1].default_value = 2.2
    g = N.new("ShaderNodeMath"); g.operation = "MULTIPLY"; L.new(p.outputs[0], g.inputs[0]); L.new(q.outputs[0], g.inputs[1]); h = N.new("ShaderNodeMath"); h.operation = "MULTIPLY"; L.new(g.outputs[0], h.inputs[0]); h.inputs[1].default_value = a
    L.new(h.outputs[0], x.inputs[0]); L.new(tr.outputs[0], x.inputs[1]); L.new(e.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); MATS[kk] = m; return m
def shaft(p, q, r0=.6, r1=5, **k):
    """A beam of light in the air from a to b."""
    a, b = V(p), V(q); l = (a - b).length; o = obj(lathe([(r1, 0), (r0, l)], 40), beam(**k), b); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = V((0, 0, 1)).rotation_difference((a - b).normalized()); o.visible_shadow = False; o.visible_diffuse = o.visible_glossy = False; return o
def crowdmat(k):
    if ("crowd", k) in MATS: return MATS[("crowd", k)]
    m = mat("#ffffff", .85, key=("crowd", k)); t, N, L = nodes(m); b = N["Principled BSDF"]; a = N.new("ShaderNodeVertexColor"); a.layer_name = "c"; L.new(a.outputs[0], b.inputs["Base Color"]); L.new(a.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = k; return m
def crowd(rows, seed=4, lit=.10, step=.66, near=None):
    """Everyone in the seats: a body, a head, some with their arms up. rows: [(out, up)]."""
    r = np.random.default_rng(seed); import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); sv = np.array([v.co[:] for v in bm.verts]); sf = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free()
    parts_ = [((0, 0, .30), (.13, .21, .32), "b"), ((0, 0, .74), (.105, .10, .125), "h")]; arms = [((-.05, .24, .72), (.05, .05, .27), "h"), ((-.05, -.24, .72), (.05, .05, .27), "h")]
    PV, PF, PC = [], [], []; n0 = 0; cl = np.array([lin(c)[:3] for c in ("#1c2a66", "#23387f", "#e9edf6", "#f0b43a", "#0f7fae", "#b3283c", "#2a2f45", "#3f4a72", "#d7dbe8", "#1b2036")]); sk = np.array([lin(c)[:3] for c in ("#e8b794", "#c68a63", "#8c5a3c", "#5a3826", "#f0c9a8")])
    for d, z in rows:
        L = path(d, 4)[1] + 2 * math.pi * d; n = int(L / step); P = path(d, n)[0]; P = P[r.random(n) > .06]; m = len(P); up = r.random(m) < .30; jz = r.normal(0, .035, m); sc = r.uniform(.92, 1.08, m); cb, ch = cl[r.integers(0, len(cl), m)] * r.uniform(.7, 1.15, (m, 1)), sk[r.integers(0, len(sk), m)]
        for (c, s, kind) in parts_ + arms:
            I = np.arange(m) if len(parts_) and (c, s, kind) in parts_ else np.where(up)[0]; q = P[I]; loc = sv * np.array(s) + np.array(c); ox, oy = q[:, 2:3], q[:, 3:4]; X = q[:, 0:1] + (loc[:, 0][None] * ox - loc[:, 1][None] * oy); Y = q[:, 1:2] + (loc[:, 0][None] * oy + loc[:, 1][None] * ox); Z = z + jz[I][:, None] + loc[:, 2][None] * sc[I][:, None]
            PV.append(np.stack([X, Y, Z], -1).reshape(-1, 3)); PF.append((sf[None] + (np.arange(len(I)) * len(sv))[:, None, None] + n0).reshape(-1, 3)); PC.append(np.repeat((cb if kind == "b" else ch)[I], len(sv), 0)); n0 += len(I) * len(sv)
    v, f, c = np.concatenate(PV), np.concatenate(PF), np.concatenate(PC); me = D.meshes.new("crowd"); me.vertices.add(len(v)); me.vertices.foreach_set("co", v.astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", [True] * len(f))
    a = me.color_attributes.new("c", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel()); return obj(me, crowdmat(lit))
def phones(rows, n=260, seed=9, k=14):
    r = np.random.default_rng(seed); g = blob(1, 1, 8, 5); m = glow("#f4f8ff", k)
    for i in range(n): d, z = rows[r.integers(0, len(rows))]; P = path(d, 700)[0]; p = P[r.integers(0, 700)]; o = obj(g, m, (p[0] - p[2] * .25, p[1] - p[3] * .25, z + r.uniform(.6, 1.0)), s=float(r.uniform(.035, .06))); o.visible_diffuse = o.visible_glossy = False
def bowl(rail=1.05, ncrowd=.62, lit=.26, lamps=26.0, beams=True, flashes=260, roof=True, lampc="#cfe4ff", lampk=.8, lit_lamps=None, cam=None):
    """Two decks of seats, light ribbons, a roof of steel and glass, and a crown of lamps."""
    dark, steel_, conc = mat("#0c1122", .6), mat("#8f9bb3", .28, .95), mat("#151b30", .8)
    lo = [(1.2 + .86 * i, 1.5 + .52 * i) for i in range(17)]; hi = [(18.2 + .84 * i, 13.4 + .64 * i) for i in range(18)]
    st = lambda rows: [q for d, z in rows for q in ((d - .43, z - .02), (d + .43, z - .02))]
    sweep([(0, 0), (0, 1.25)] + st(lo) + [(16.2, 12.4)], conc); sweep([(15.6, 11.6), (15.6, 12.9)] + st(hi) + [(33.8, 26)], conc); sweep([(33.8, 12), (33.8, 36)], dark)
    rb = led("ribbon", ribbon, k=2.4); sweep([(-.06, .12), (-.06, 1.22)], rb, uvrep=10); sweep([(15.5, 11.75), (15.5, 12.85)], rb, uvrep=12)
    sweep([(15.42, 11.6), (15.42, 11.7)], steel_); sweep([(-.02, 1.25), (-.02, 1.33)], steel_)
    sweep([(16.4, 10.9), (33.6, 10.9)], mat("#05070f", .9)); gl = mat("#bcd4ff", .05, 0, coat=1, trans=0, alpha=.22, emit="#5d86d8", ek=.35); sweep([(17.0, 10.95), (17.0, 13.3)], mat("#ffd9a0", .5, emit="#ffca86", ek=.9, key="boxes"))
    crowd(lo + hi, lit=lit, step=ncrowd); phones(lo + hi, flashes)
    if roof:
        sweep([(6.0, 33.4), (34.0, 37.6)], gl, n=200); sweep([(5.7, 32.8), (5.7, 33.9), (6.3, 33.9), (6.3, 32.8), (5.7, 32.8)], steel_, n=200); P = path(5.8, 60)[0]; Q = path(34, 60)[0]
        for a, b in zip(P, Q):
            obj(bk.tube([(a[0], a[1], 33.6), (b[0], b[1], 38.0)], .16, 8, 1), steel_); obj(bk.tube([(a[0], a[1], 33.2), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 34.0), (b[0], b[1], 36.6)], .10, 6, 4), steel_)
        P = path(5.4, 30)[0]; W_, off = glow(mix("#ffffff", lampc, .25), lamps), mat("#3a4258", .3); fr = mat("#1b2234", .4, .7); L5 = [(u, v) for v in (0, 1) for u in range(-2, 3)]
        for i, p in enumerate(P):  # the crown: a slanted frame of ten lamps, thirty times round
            yaw = math.atan2(p[3], p[2]); e = empty((p[0], p[1], 35.4), (0, 0, yaw)); t = empty((0, 0, 0), (0, math.radians(24), 0), parent=e); obj(box(.22, 5.6, 2.5, .05), fr, (.16, 0, 0), parent=t)
            on = lit_lamps is None or i in lit_lamps
            for u, v in L5: obj(cyl(.44, .10, .02, 20), W_ if on else off, (0, u * 1.06, -.56 + v * 1.12), (0, -math.pi / 2, 0), parent=t)
            if beams and on and (i % 2 == 0 or lit_lamps): shaft((p[0], p[1], 35.4), (CX + (p[0] - CX) * .30, p[1] * .30, 0), 1.0, 9.0, k=lampk, a=.50, c=lampc)
def ground(track="#0f46b4", grass="#0b4f38"):
    """The oval of track, eight lanes and the turf inside it."""
    tr = mat(track, .50, bump=.22, bs=90, var=.28, vs=.6, spec=.40); tf = mat(grass, .85, bump=.6, bs=60, var=.25, vs=2); w = mat("#f4f8ff", .5, emit="#ffffff", ek=.10); obj(box(300, 300, .1, 0), mat("#0a0f1e", .8), (CX, 0, -.12))
    sweep([(-13.0, .0), (-.4, .0)], tr, smooth=True)
    P = path(-13.0, 260)[0]; me = make(None, [(x, y, .004) for x, y, *_ in P], [tuple(range(len(P)))], False); obj(me, tf); t2 = mat(mix(grass, "#38c08a", .16), .85, bump=.6, bs=60, var=.2, vs=2)
    for j in range(-12, 13, 2):  # mown in stripes
        y0, y1 = j * 6.0 - 3, j * 6.0 + 3; hw = lambda y: math.sqrt(max(0, (R0 - 13.2) ** 2 - max(0, abs(y) - HS) ** 2)); Y = np.linspace(y0, y1, 7); q = [(CX - hw(y), y, .008) for y in Y] + [(CX + hw(y), y, .008) for y in Y[::-1]]; obj(make(None, q, [tuple(range(len(q)))][:1], False), t2) if hw(y0) > 0 and hw(y1) > 0 else None
    for i in range(9): d = -13.0 + LANE * i; sweep([(d - .025, .008), (d + .025, .008)], w)
def finish(y=20): obj(box(8 * LANE, .10, .01, 0), mat("#f4f8ff", .5, emit="#ffffff", ek=.3), (4 * LANE, y, .012))
def sky(k=.35): world([(-1, "#04060e"), (.0, "#0b1a46"), (.18, "#081236"), (.6, "#040a20"), (1, "#02040e")], k)
def wash(k=1.0, c="#dbe8ff", at=(0, 0)):
    """The floodlights: four big soft lamps off the roof."""
    x, y = at
    for a, e in (((x + 16, y - 14, 30), 16000), ((x - 34, y - 10, 32), 15000), ((x + 14, y + 40, 32), 15000), ((x - 30, y + 38, 32), 15000)): light("AREA", a, (x, y + 4, 0), e * k, c, 5)
HERO = []  # the figures' own parts, so their lights fall on them and not on the floor
def linked(o):
    """Shine this light on the athletes only."""
    c = D.collections.get("hero") or D.collections.new("hero")
    for h in HERO:
        if h.name not in c.objects: c.objects.link(h)
    o.light_linking.receiver_collection = c; return o
def hero_light(p, face=0, k=1.0, warm_="#fff0d8", rim="#bfe0ff", pool=1.0, only=True):
    """On the athlete: a warm key from the camera's side, a cold rim either side behind him, and a spot that follows him. face: the way he is going, radians from +y."""
    c, s = math.cos(face), math.sin(face); g = lambda x, y, z: (p[0] + x * c - y * s, p[1] + x * s + y * c, p[2] + z); f = linked if only else (lambda o: o)
    f(light("AREA", g(-3.0, -5, 4.2), g(0, 0, 1.1), 620 * k, warm_, 1.6)); f(light("AREA", g(3.6, -4, 2.0), g(0, 0, 1.1), 150 * k, "#cfe0ff", 2.5)); f(light("AREA", g(3.6, 4.4, 4.0), g(0, 0, 1.1), 1500 * k, rim, 1.0)); f(light("AREA", g(-3.8, 4.2, 3.4), g(0, 0, 1.1), 1300 * k, rim, 1.0))
    if pool: light("SPOT", (p[0] + 2 * c, p[1] + 2 * s - 3, 16), (p[0], p[1], 0), 5200 * pool, "#fff2dc", .25, spot=.26, blend=.55)
def go(name, spp=48, **k): return bk.render(name, spp, view="Khronos PBR Neutral", exposure=-.15, bounces=5, **k)
