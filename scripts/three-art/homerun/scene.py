"""Writes homerunart.ts beside the mockup's homerun.ts: the same park and people, one part at a time on a clear ground."""
import sys
d = sys.argv[1]
s = open(d + "/homerun.ts").read()
def r(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:70])
    s = s.replace(a, b)
r("  board(c, o.board);\n", "  if (!Q.has('noboard')) board(c, o.board);\n")
r("const C0: V3 =", "const Q = new URLSearchParams(location.search), N = (k: string, v: number) => +(Q.get(k) ?? v);\nconst C0: V3 =")
i = s.index("export const shots: Shot[] = [")
s = s[:i] + '''
/** The play camera's own turn, with the picture's middle at its principal point: f in CSS px, so any part keeps the game's scale. */
function aim(c: Ctx) { c.cam([-0.2, 2.1, 5.0], [-0.3, 1.5, -3], (2 * Math.atan(c.size.h / 2 / N("f", 956)) * 180) / Math.PI); }
const KITS: Record<string, [Kit, string, number]> = { home: [HOME, "12", 0], away: [AWAY, "21", 0], runner: [HOME, "5", 0], fielder: [AWAY, "8", 0] };
export const shots: Shot[] = [
  { name: "park", async run(c) {
      aim(c); lights(c, [-0.2, 0, -5], 12);
      await park(c, { board: { b: 0, s: 0, o: 0, on: [false, false, false], runs: 0 }, cheer: Q.has("cheer") });
  } },
  { name: "fig", async run(c) {
      const kit = KITS[Q.get("kit")!]!, at: V3 = [N("x", 0), N("y", 0), N("z", 0)];
      // the figure at the middle of the picture, seen from the game's own eye
      const cy = N("cy", 1), eye: V3 = [-0.2, 2.1, 5.0];
      const D = Math.hypot(at[0] - eye[0], at[1] + cy - eye[1], at[2] - eye[2]);
      c.cam(eye, [at[0], at[1] + cy, at[2]], (2 * Math.atan(N("tall", 2.6) / 2 / D) * 180) / Math.PI);
      if (Q.has("play")) aim(c); // the batter, as the play camera itself sees him
      lights(c, [at[0], 0, at[2]], 4);
      c.scene.background = null; c.scene.fog = null;
      const o = await who(c, Q.get("pose")!, { ...kit[0], num: Q.get("num") ?? kit[1], ...(Q.get("kit") === "home" ? { belt: HOME.shirt } : {}) }, at, N("yaw", 0), 0);

      const g = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ opacity: N("sh", 0.42), color: "#1a0d08" }));
      g.rotation.x = -Math.PI / 2; g.position.set(at[0], 0.004, at[2]); g.receiveShadow = true;
      if (N("sh", 0.42) > 0) c.scene.add(g);
      const foot = screen(c, at); (window as never as { __foot: unknown }).__foot = foot;
  } },
];
'''
s = s.replace("  type Ctx,\n", "  screen,\n  type Ctx,\n", 1)
open(d + "/homerunart.ts", "w").write(s)
open(d + "/art.html", "w").write('''<!doctype html><meta charset=utf8><style>@font-face{font-family:Archivo;src:url(/archivo-var.woff2);font-weight:100 900}*{margin:0;box-sizing:border-box}body{background:transparent}#stage{position:relative;overflow:hidden}</style><div id=stage></div><script type=module>import { go } from "./main"; import { shots } from "./homerunart"; go(shots);</script>''')
