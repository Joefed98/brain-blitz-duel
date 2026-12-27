"""Gold Grab: the vault is open and the doors are closing. How much can you carry, and how late dare you leave?"""
from kit import *
def bar(s, at, yaw=0, tilt=0, k=1.): 
    w, h, l = .20 * k, .15 * k, .52 * k; me = bpy.data.meshes.get("bar") 
    if not me: me = bpy.data.meshes.new("bar"); vs = [(-w, -l, 0), (w, -l, 0), (w, l, 0), (-w, l, 0), (-w * .72, -l * .92, 2 * h), (w * .72, -l * .92, 2 * h), (w * .72, l * .92, 2 * h), (-w * .72, l * .92, 2 * h)]; me.from_pydata(vs, [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); me.materials.append(s.mat("bullion", "ffb01e", 1, .17, .4, lit=.10, noise=.05))
    o = bpy.data.objects.new("bar", me); s.sc.collection.objects.link(o); o.location = at; o.rotation_euler = (tilt, RND.uniform(-.1, .1) if tilt else 0, yaw); return o
def heap(s, x, y, r, h, n):
    for i in range(n):
        a = RND.uniform(0, 2 * pi); q = r * math.sqrt(RND.random()); z = h * max(0, 1 - q / r) ** 1.15; bar(s, (x + q * cos(a), y + q * sin(a) * .62, z + RND.uniform(-.05, .15)), RND.uniform(0, 3.1), RND.uniform(-.4, .4))
def vault(s, gap, w=17, d=9, lid=False):
    """Doors slide in from both sides along y = 0. We stand outside; the gold is behind them."""
    s.world("1a1408", .45); fl = s.mat("vf", "12161e", .8, .15, 1, noise=.05, scale=1.2)
    for i in range(int(w / 1.7) + 2):
        for j in range(-3, 6): x, y = -w / 2 - .8 + i * 1.7, j * 1.7; s.box((x, y, -.1), (1.66, 1.66, .2), fl, bevel=.02)
    for sx in (-1, 1):  # a leaf of the door: a metre thick, bolts out
        x0 = sx * (gap / 2 + 3.6); s.box((x0, 0, 2.1), (7.2, 1.3, 4.2), s.steel, bevel=.10); s.box((x0, -.70, 2.1), (6.7, .16, 3.7), s.gun, bevel=.06)
        e = sx * gap / 2; [s.cyl((e - sx * .28, 0, z), .22, .7, s.gold, rot=(0, pi / 2, 0), n=32, bevel=.05) for z in (.6, 1.6, 2.6, 3.6)]; s.box((e + sx * .06, -.72, 2.1), (.10, .10, 4.2), s.glow("ff3a2a", 22), bevel=0); s.box((e + sx * .06, 0, 4.24), (.10, 1.3, .06), s.glow("ff3a2a", 22), bevel=0)
        c = (sx * (gap / 2 + 3.3), -.86, 2.15); s.cyl(c, 1.35, .22, s.steel, rot=(pi / 2, 0, 0), bevel=.05); s.cyl((c[0], c[1] - .12, c[2]), .95, .16, s.black, rot=(pi / 2, 0, 0), bevel=.04); s.ring((c[0], c[1] - .2, c[2]), 1.15, .05, s.glow("ffb84a", 7), tilt=(pi / 2, 0, 0))
        for k in range(5): a = 2 * pi * k / 5 + .3; s.box((c[0] + .5 * cos(a), c[1] - .24, c[2] + .5 * sin(a)), (1.0, .10, .12), s.gold, (0, -a, 0), .03)
        s.cyl((c[0], c[1] - .28, c[2]), .24, .16, s.gold, rot=(pi / 2, 0, 0), bevel=.04)
        for k in range(4): s.box((x0 - sx * 2.6 + sx * k * 2.1, -.80, 3.75), (.9, .04, .09), s.glow("ffb84a", 8), bevel=0)
        s.box((sx * (w / 2 + 2.8), 0, 3), (3.4, 3, 7), s.black, bevel=.15); s.box((sx * (w / 2 + 1.0), -1.55, 3), (.10, .06, 5), s.glow("2fb8ff", 7), bevel=0)
    if lid: s.box((0, 0, 4.9), (w + 6, 1.9, 1.1), s.gun, bevel=.12); s.box((0, -.98, 4.9), (w, .04, .09), s.glow("2fb8ff", 9), bevel=0)
    [s.box((x, 0, .012), (.05, 1.5, .02), s.glow("ff3a2a", 12), bevel=0) for x in np.linspace(-gap / 2, gap / 2, 9)]
    s.box((0, -.72, .02), (w, .06, .03), s.glow("ff3a2a", 14), bevel=0)
    for sx in (-1, 1):  # deposit boxes down the sides of the vault
        for j in range(6): s.box((sx * (w / 2 + .2), 1.6 + j * 1.5, 2.6), (.6, 1.42, 5.2), s.gun, bevel=.06); [s.box((sx * (w / 2 - .12), 1.6 + j * 1.5, z), (.05, 1.2, .55), s.gold if (j + int(z * 2)) % 4 == 0 else s.steel, bevel=.03) for z in np.arange(.5, 5, .72)]
    s.greeble(-w / 2, w / 2, d + 1, 0, 7, 40, .8, ("ffb84a",), 5, 5, s.steel, .2); s.cyl((0, d + .9, 3.4), 2.6, .3, s.gold, rot=(pi / 2, 0, 0), bevel=.08); s.cyl((0, d + .7, 3.4), 2.2, .2, s.black, rot=(pi / 2, 0, 0)); s.ring((0, d + .55, 3.4), 2.0, .06, s.glow("ffc24a", 14), tilt=(pi / 2, 0, 0))
    s.area((0, 4.5, 8.5), (0, 4, 0), 2300, "ffc878", 9, 6); s.area((0, -12, 10), (0, 0, 0), 1100, "cfe2ff", 9, 5); s.point((0, 5.5, 3), 700, "ffb040", 1.0)
def loot(s, n, pose, x, y, w, k, sc, r=.8):
    s.player(n, pose, (x, y), w, sc, r=r); f = V((cos(rad(w)), sin(rad(w)), 0)); 
    g = V((-f.y, f.x, 0)); n0 = 1 if k < 3 else 2
    for i in range(k): bar(s, tuple(V((x, y, 1.0 * sc + .29 * (i // n0))) + f * .66 * sc + g * (.23 * (2 * (i % 2) - 1) if n0 == 2 and not (i == k - 1 and k % 2) else 0)), rad(w) + pi / 2 * 0, 0, 1)
def tv4():
    s = Stage(); vault(s, 8.4); heap(s, 0, 6.6, 5.2, 2.2, 420); heap(s, -5.4, 4.2, 1.7, .5, 40); heap(s, 5.6, 3.7, 1.5, .4, 34); loot(s, "Sam", "haul", 2.2, -2.0, -78, 3, 1.45); loot(s, "Dev", "haul", -1.5, .2, -100, 6, 1.45); loot(s, "Kit", "haul", 2.5, 2.6, -110, 4, 1.45); s.player("Rowan", "squash", (-2.6, 3.6), 40, 1.45, r=.8, top=1.7)
    for p in [(2.6, -1.2), (.2, 2.6), (-.6, -.8), (1.9, 1.0)]: bar(s, (*p, .02), RND.uniform(0, 3))
    s.cam((0, -12.8, 9.2), (0, .55, 1.0), 33); s.shoot("gold-4")
def tv16():
    s = Stage(); vault(s, 11.6, 24, 11); heap(s, 0, 8.4, 6.0, 2.6, 640); heap(s, -8.0, 5.0, 2.0, .6, 60); heap(s, 8.2, 4.8, 2.0, .6, 60)
    for n, x, y, w, k in [("Sam", -5.2, -3.3, -110, 4), ("Priya", 5.0, -3.6, -70, 2), ("Jo", .4, -3.2, -92, 5), ("Kit", 2.5, -1.0, -84, 3), ("Nkechi", -2.3, -.6, -96, 4), ("Rowan", .2, 1.3, -90, 7), ("Dev", -2.9, 2.6, -70, 8), ("Hana", 2.9, 2.5, -108, 5), ("Bilal", -5.6, 3.2, -40, 3), ("Freya", 5.6, 3.6, -140, 4), ("Lu", 0, 4.0, -86, 6), ("Ali", -8.0, -2.6, -120, 1), ("Tamsin", 3.4, 5.2, -110, 6)]: loot(s, n, "haul", x, y, w, k, 1.24, .74)
    for n, x, y, w in [("Oskar", -3.4, 5.4, 80), ("Marcus", 6.6, 5.8, 120), ("Bart", -6.9, 5.7, 60)]: s.player(n, "squash", (x, y), w, 1.24, r=.74, top=1.7)
    s.cam((0, -15.6, 12.6), (0, .7, .9), 33); s.shoot("gold-16")
def win():
    s = Stage(); vault(s, 2.0, lid=True); heap(s, 0, 6.6, 4.6, 2.3, 200); heap(s, .5, -3.6, 1.5, .95, 46); s.player("Dev", "champ", (-2.1, -3.0), -64, 1.5, r=.72); s.player("Rowan", "flail", (.05, .55), -92, 1.4, ring=False); s.point((0, 1.8, 3.2), 420, "ffb040", .3); s.cone((0, 2.4, 2.2), (0, -7, .4), 1.0, 3.0, s.beam("ffb53a", .12, 1.0)); s.sparks((-1.0, -.7, 1.2), 26, 1.4, "ffb27a"); s.sparks((1.0, -.7, 2.6), 26, 1.4, "ffb27a"); s.spot((-6, -10, 8), (-2.1, -3, 1.8), 900, "fff0d8", 24)
    s.cam((-3.4, -11.2, 2.3), (.35, 0, 2.25), 28, (-2.1, -3.0, 1.8), 2.6); s.shoot("gold-win")
if __name__ == "__main__":
    for f in sys.argv[1:]: globals()[f]()
