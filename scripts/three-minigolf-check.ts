/**
 * three-minigolf-check (the signed Sports redesign, Dec 2026; no browser): Crazy Golf's 3D view (golfRev 5) against
 * the rules it must keep.
 *
 *  1. The bounds rule (CLAUDE.md rule 3): through every camera the view uses (aim, roll, rest, win, and the plan) on
 *     the world box a 375 × 667 phone gives (333 × 615) and a 390 × 844 phone gives (390 × 720), on proven golfRev 5 runs
 *     (a dealt course's witnesses at every level, every 4th tick):
 *      - the ball: the drawn sphere's sides sit within 2 px of its collision circle (the sim's MG_BALL_R, at the ball's
 *        centre height) on screen;
 *      - every wall of the hole in play (minigolf3dLayout.ts mg3dWalls, which the view draws): its face on the fairway
 *        side lies on the collision edge (the fence's inner face on the outline, every other wall's faces its collision
 *        radius from its segment), within 2 px on screen along its whole length, at the felt and at its top;
 *      - the towers, boulders, planters, the windmill's house and the pads are built from the sim's own circles and
 *        boxes (the view's source: radius r, the box's own width and depth, the pad's own radius).
 *  2. Observe only (rule 1): the cameras read a state and never write it (byte-identical before and after), and the
 *     view's source never assigns to the state it is given.
 *  3. The switch and loading: Crazy Golf's view is a dynamic import from the engine's gate, on for everyone
 *     (THREE_ENGINE_GAMES), drawn for golfRev 5 only (older stamps keep the 2D renderer), the layout module never
 *     imports three.js, and three.js is imported only under src/lib/three/.
 *  4. The ball is never hidden (Joe's review of #764): on every aiming state of the proven runs (Putt and Chip aim from
 *     the same camera and the same ball), at 375 × 667 and 390 × 844 as the stage lays them out (the 3D canvas over the
 *     arena slot, the world box in it, the Putt / Chip switch on the world box's foot: measured in Chromium), the ball's
 *     on-screen box overlaps neither the tip's box ("DRAG BACK · LET GO TO PUTT / CHIP", taken across the full width)
 *     nor the switch's box, in 3D (through the aim camera on that canvas) and in 2D (golfRev 5's 2D camera); and the
 *     loss frame keeps the play camera (its place, aim and lens on the last tick of play) and holds the ball (a run lost on
 *     feather putts).
 *
 *   bun scripts/three-minigolf-check.ts
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { THREE_ENGINE_GAMES } from "../src/config/threeConfig";
import { MG_AIM, MG_BALL_R, MG_INPUT_PUTT, MG_LEVEL_NAMES, MINIGOLF_HOLES, MINIGOLF_REV_D6, MINIGOLF_REV_SIG, MINIGOLF_W, mgStrokeLimit, minigolfGameFor, type MinigolfState } from "../src/lib/arcade/minigolf";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { MG5_SHOT_CSS, MG5_VIEW_H, mg5Camera2D, mg5TipRect } from "../src/lib/arcade/minigolfV5.renderer";
import { MINIGOLF_HOLES_BANK_V5 } from "../src/lib/duel/minigolfHolesBankV5.server";
import { pickMinigolfHolesV5 } from "../src/lib/duel/sports.server";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { project, type CameraMatrices, type Vec3 } from "../src/lib/three/projection";
import { MG3D_BALL_R, MG3D_M, mg3dBallLift, mg3dBox, mg3dCamera, mg3dHole, mg3dPlanCamera, mg3dPoint, mg3dPose, mg3dShot, mg3dSphere, mg3dStand, mg3dUnits, mg3dWalls, type Box, type Mg3dFit, type Mg3dWall } from "../src/lib/three/games/minigolf3dLayout";
import { playCourseV5, WITNESS_FILE_V5 } from "./minigolf-holes-bank-v5";
import type { WitnessFile } from "./minigolf-holes-bank";

let passed = 0;
const failures: string[] = [];
const ok = (cond: boolean, what: string) => {
  if (cond) passed++;
  else failures.push(what);
};

const BOXES: [number, number][] = [
  [333, 615],
  [390, 720],
];
const W = JSON.parse(readFileSync(WITNESS_FILE_V5, "utf8")) as WitnessFile;

/**
 * The play screens as the stage lays them out (css px, measured in Chromium on the practice page, Dec 2026): the 3D
 * canvas covers the arena slot; the world box (390 × 720 world px, drawn at k) sits in it at (ox, oy); the Putt / Chip
 * switch is MG5_SHOT_CSS.h tall, MG5_SHOT_CSS.bottom above the world box's foot, SHOT_W wide and centred on it.
 */
const SCREENS: { name: string; cw: number; ch: number; ox: number; oy: number; k: number }[] = [
  { name: "375×667", cw: 375, ch: 599, ox: 25, oy: 0, k: 324 / MINIGOLF_W },
  { name: "390×844", cw: 390, ch: 776, ox: 0, oy: 0, k: 1 },
];
const SHOT_W = 108;
const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** The tip's and the switch's boxes on a screen's canvas (css px). */
function footBoxes(sc: (typeof SCREENS)[number]): { tip: Box; shot: Box } {
  const t = mg5TipRect(MG5_VIEW_H);
  const foot = sc.oy + MG5_VIEW_H * sc.k;
  return {
    tip: { left: sc.ox + t.x * sc.k, right: sc.ox + (t.x + t.w) * sc.k, top: sc.oy + t.y * sc.k, bottom: sc.oy + (t.y + t.h) * sc.k },
    shot: { left: sc.ox + (MINIGOLF_W * sc.k) / 2 - SHOT_W / 2, right: sc.ox + (MINIGOLF_W * sc.k) / 2 + SHOT_W / 2, top: foot - MG5_SHOT_CSS.bottom - MG5_SHOT_CSS.h, bottom: foot - MG5_SHOT_CSS.bottom },
  };
}
let aimSeen = 0;
let aimWorst3d = -Infinity;
let aimWorst2d = -Infinity;
/** The ball clear of the tip and the switch while aiming, in 3D and in 2D, on every screen. */
function ballClear(s: MinigolfState, what: string): void {
  for (const sc of SCREENS) {
    const { tip, shot } = footBoxes(sc);
    const fit: Mg3dFit = { oy: sc.oy, k: sc.k };
    const cam = mg3dCamera(s, sc.cw, sc.ch, 0, fit);
    const ball3 = mg3dBox(cam, mg3dSphere(mg3dUnits(s.x, s.y, MG3D_BALL_R), MG3D_BALL_R, 12));
    aimWorst3d = Math.max(aimWorst3d, ball3.bottom - tip.top);
    ok(!overlaps(ball3, tip) && !overlaps(ball3, shot), `${what} ${sc.name} 3D: the ball (${ball3.top.toFixed(1)}–${ball3.bottom.toFixed(1)} px) is hidden by the tip (from ${tip.top.toFixed(1)}) or the switch (from ${shot.top.toFixed(1)})`);
    const c2 = mg5Camera2D(s, MG5_VIEW_H);
    const bx = sc.ox + (c2.x + (s.x / 256) * c2.k) * sc.k;
    const by = sc.oy + (c2.y + (s.y / 256) * c2.k) * sc.k;
    const br = MG_BALL_R * c2.k * sc.k;
    const ball2: Box = { left: bx - br, right: bx + br, top: by - br, bottom: by + br };
    aimWorst2d = Math.max(aimWorst2d, ball2.bottom - tip.top);
    ok(!overlaps(ball2, tip) && !overlaps(ball2, shot), `${what} ${sc.name} 2D: the ball (${ball2.top.toFixed(1)}–${ball2.bottom.toFixed(1)} px) is hidden by the tip (from ${tip.top.toFixed(1)}) or the switch (from ${shot.top.toFixed(1)})`);
    ok(ball3.top >= sc.oy - 1 && ball2.top >= sc.oy - 1, `${what} ${sc.name}: the ball is on screen`);
  }
  aimSeen++;
}
const view = readFileSync("src/lib/three/games/minigolf3d.ts", "utf8");

// ---------------------------------------------------------------- 1. the bounds rule
ok(Math.abs(MG3D_BALL_R - MG_BALL_R * MG3D_M) < 1e-12, "the drawn ball's radius is the sim's MG_BALL_R");
ok(/new SphereGeometry\(MG3D_BALL_R, /.test(view), "the view draws the ball at MG3D_BALL_R");

/** A wall's two long faces (world px). */
function faces(w: Mg3dWall): { a: [number, number]; b: [number, number] }[] {
  const l = Math.hypot(w.bx - w.ax, w.by - w.ay);
  const nx = -(w.by - w.ay) / l;
  const ny = (w.bx - w.ax) / l;
  return [-1, 1].map((sd) => ({ a: [w.ax + nx * w.half * sd, w.ay + ny * w.half * sd], b: [w.bx + nx * w.half * sd, w.by + ny * w.half * sd] }));
}

/** The worst screen distance (px) between the wall's drawn face(s) on the fairway side and the collision edge they stand on. */
function wallOff(cam: CameraMatrices, w: Mg3dWall, segs: { ax: number; ay: number; bx: number; by: number; r: number }[], bw: number, bh: number): number {
  const per: number[] = [];
  for (const f of faces(w)) {
    let worst = 0;
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      const x = f.a[0] + (f.b[0] - f.a[0]) * u;
      const y = f.a[1] + (f.b[1] - f.a[1]) * u;
      // The nearest point on any collision capsule's edge (world px).
      let best = Infinity;
      let bx = x;
      let by = y;
      for (const sg of segs) {
        const ax = sg.ax / 256;
        const ay = sg.ay / 256;
        const dx = sg.bx / 256 - ax;
        const dy = sg.by / 256 - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        const cx = ax + dx * t;
        const cy = ay + dy * t;
        const d = Math.hypot(x - cx, y - cy);
        const r = sg.r / 256;
        const off = Math.abs(d - r);
        if (off < best) {
          best = off;
          const k2 = d > 1e-9 ? r / d : 0;
          bx = cx + (x - cx) * k2;
          by = cy + (y - cy) * k2;
        }
      }
      for (const hgt of [0, w.h]) {
        const p = project(cam, mg3dPoint(x, y, hgt));
        const q = project(cam, mg3dPoint(bx, by, hgt));
        if (p.depth <= -1 || p.depth >= 1 || p.x < -40 || p.x > bw + 40 || p.y < -40 || p.y > bh + 40) continue;
        worst = Math.max(worst, Math.hypot(p.x - q.x, p.y - q.y));
      }
    }
    per.push(worst);
  }
  // A fence's thickness is laid outside the fairway: only its inner face stands on the edge. Every other wall: both faces.
  return w.kind === "fence" ? Math.min(...per) : Math.max(...per);
}

let worstBall = 0;
let worstWall = 0;
let measured = 0;
let walls = 0;
const shotsSeen = new Set<string>();
for (const lv of MG_LEVEL_NAMES) {
  for (let n = 0; n < 2; n++) {
    let x = (n * 131 + MG_LEVEL_NAMES.indexOf(lv) * 977 + 3) >>> 0;
    const draw = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0), (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0) ^ (x >>> 7)) >>> 0;
    const picks = pickMinigolfHolesV5(lv, draw);
    const holes = picks.map((e) => e.id);
    const pars = picks.map((e) => e.pars[MG_LEVEL_NAMES.indexOf(lv)]!);
    const { events } = playCourseV5(holes, pars, lv, W);
    const game = minigolfGameFor(pars, MINIGOLF_REV_SIG, { holes, level: lv });
    const byTick = new Map(events.map((e) => [e.t, e]));
    let s: MinigolfState = game.init(1);
    const wallsOf = new Map<number, ReturnType<typeof mg3dWalls>>();
    while (!game.isOver(s) || s.tick % 4 !== 0) {
      if (s.tick % 4 === 0) {
        const before = JSON.stringify(s);
        const h = mg3dHole(s);
        let ws = wallsOf.get(s.hole);
        if (!ws) {
          ws = mg3dWalls(h);
          wallsOf.set(s.hole, ws);
        }
        for (const [bw, bh] of BOXES) {
          const cams: [string, CameraMatrices][] = [[mg3dShot(s), mg3dCamera(s, bw, bh, 1.5)]];
          if (s.tick % 40 === 0) cams.push(["plan", mg3dPlanCamera(h, bw, bh)]);
          for (const [name, cam] of cams) {
            shotsSeen.add(name);
            // The ball: its drawn sides against the collision circle at its centre height.
            const c = mg3dUnits(s.x, s.y, MG3D_BALL_R + mg3dBallLift(s));
            const q = project(cam, c);
            if (q.depth > -1 && q.depth < 1 && q.x > -40 && q.x < bw + 40 && q.y > -40 && q.y < bh + 40) {
              const drawn = mg3dSphere(c, MG3D_BALL_R, 14).map((p) => project(cam, p));
              const ring: Vec3[] = [];
              for (let k = 0; k < 48; k++) ring.push([c[0] + Math.cos((k / 48) * Math.PI * 2) * MG3D_BALL_R, c[1], c[2] + Math.sin((k / 48) * Math.PI * 2) * MG3D_BALL_R]);
              const coll = ring.map((p) => project(cam, p));
              const dl = Math.min(...drawn.map((p) => p.x));
              const dr = Math.max(...drawn.map((p) => p.x));
              const cl = Math.min(...coll.map((p) => p.x));
              const cr = Math.max(...coll.map((p) => p.x));
              const off = Math.max(Math.abs(dl - cl), Math.abs(dr - cr));
              worstBall = Math.max(worstBall, off);
              measured++;
              ok(off <= 2, `${lv} ${holes.join("-")} tick ${s.tick} ${name} ${bw}×${bh}: the ball drawn ${off.toFixed(2)} px off its collision circle`);
            }
            // The walls (every 20th tick: they don't move).
            if (s.tick % 20 === 0) {
              for (const w of ws) {
                const off = wallOff(cam, w, w.kind === "fence" ? (h.fence ?? []) : h.segs.filter((sg) => sg.r > 0), bw, bh);
                worstWall = Math.max(worstWall, off);
                walls++;
                ok(off <= 2, `${lv} hole ${h.holeId} ${name} ${bw}×${bh}: a ${w.kind} wall drawn ${off.toFixed(2)} px off its collision edge`);
              }
            }
          }
        }
        if (mg3dShot(s) === "aim") ballClear(s, `${lv} ${holes.join("-")} tick ${s.tick}`);
        ok(JSON.stringify(s) === before, `${lv} tick ${s.tick}: the cameras leave the state untouched`);
      }
      if (game.isOver(s)) break;
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
    }
    ok(s.holed.every((v) => v === 1), `${lv} ${holes.join("-")}: the witness course holes every hole`);
  }
}
ok(["aim", "roll", "rest", "plan"].every((k) => shotsSeen.has(k)), `every camera measured (${[...shotsSeen].join(", ")})`);
ok(measured > 2000 && walls > 2000, `enough measured (${measured} ball placements, ${walls} walls)`);
ok(MINIGOLF_HOLES_BANK_V5.every((s) => s.length > 0), "golfRev 5's bank has every slot");
// The round things and boxes are built from the sim's own sizes.
ok(/new CylinderGeometry\(r, r, 1\.15, 16\)/.test(view) && /const r = \(t\.r \/ 256\) \* M;/.test(view), "castle towers stand on their collision circles (radius r)");
ok(/new CylinderGeometry\(r, r \* 0\.9, 0\.22, 16\)/.test(view) && /new IcosahedronGeometry\(r \* 0\.92, 1\)/.test(view), "planters stand on their circles (their bushes inside them)");
ok(/new IcosahedronGeometry\(r, 0\)/.test(view), "boulders are their collision circles");
ok(/new BoxGeometry\(w \* M, 0\.6, d \* M\)/.test(view) && /const w = \(b\.x1 - b\.x0\) \/ 256;/.test(view), "the windmill's house stands on its boxes");
ok(/g\.arc\(x, y, rr, 0, Math\.PI \* 2\);/.test(view) && /const rr = p\.r \/ 256;/.test(view), "the pads are painted on their own circles");
ok(/g\.arc\(cx, cy, MG_CUP_R, 0, Math\.PI \* 2\);/.test(view), "the cup is painted at the sim's MG_CUP_R");
ok(/mgInWaterV3\(h, ux, uy\)/.test(view) && /mgInSandV3\(h, ux, uy\)/.test(view), "ponds and bunkers are painted from the sim's own tests");

// ---------------------------------------------------------------- 4. the ball is never hidden; the loss frame
ok(aimSeen > 150, `enough aiming states measured (${aimSeen})`);
ok(aimWorst3d < 0 && aimWorst2d < 0, `the ball's foot stays above the tip's top (3D worst ${aimWorst3d.toFixed(1)} px, 2D worst ${aimWorst2d.toFixed(1)} px)`);
{
  // A run lost on feather putts on the last hole (the witness run to the last hole): the loss camera's frame.
  let losses = 0;
  for (const lv of MG_LEVEL_NAMES) {
    let x = (MG_LEVEL_NAMES.indexOf(lv) * 577 + 11) >>> 0;
    const draw = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0), (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0) ^ (x >>> 7)) >>> 0;
    const picks = pickMinigolfHolesV5(lv, draw);
    const holes = picks.map((e) => e.id);
    const pars = picks.map((e) => e.pars[MG_LEVEL_NAMES.indexOf(lv)]!);
    const { events: proven } = playCourseV5(holes, pars, lv, W);
    const game = minigolfGameFor(pars, MINIGOLF_REV_SIG, { holes, level: lv });
    const byTick = new Map(proven.map((e) => [e.t, e]));
    const events: ArcadeInputEvent[] = [];
    let s: MinigolfState = game.init(1);
    let before = s;
    while (!game.isOver(s)) {
      before = s;
      const t = s.tick + 1;
      let ev: ArcadeInputEvent | null = null;
      if (s.hole === MINIGOLF_HOLES - 1) {
        if (s.phase === MG_AIM && s.tick % 20 === 0) {
          const last = s.strokes === mgStrokeLimit(MINIGOLF_REV_SIG, pars[s.hole]!, lv) - 1;
          recordInput(events, { t, k: MG_INPUT_PUTT, a: 4096, b: 0, c: last ? 140 : 1, d: 0 }, game.inputRanges);
          ev = events[events.length - 1]!;
        }
      } else ev = byTick.get(t) ?? null;
      s = game.step(s, ev);
    }
    if (s.holed[MINIGOLF_HOLES - 1] === 1) continue;
    losses++;
    const pts: Vec3[] = [mg3dUnits(s.x, s.y, MG3D_BALL_R)];
    for (const sc of SCREENS) {
      const cam = mg3dCamera(s, sc.cw, sc.ch, 1.5, { oy: sc.oy, k: sc.k });
      // The play camera is the one the last tick of play was drawn through: the same place (one tick of its own easing is 2.3 cm), aim and lens.
      const fit: Mg3dFit = { oy: sc.oy, k: sc.k };
      const poseOf = (q: MinigolfState, endS: number) => mg3dPose(q, sc.cw / sc.ch, endS, mg3dStand(q, sc.cw, sc.ch, fit));
      const [play, held] = [poseOf(before, 0), poseOf(s, 1.5)];
      const moved = Math.hypot(...held.eye.map((v, i) => v - play.eye[i]!));
      const aimOf = (c: typeof play) => { const d = c.target.map((v, i) => v - c.eye[i]!); return d.map((v) => v / Math.hypot(...d)); };
      const [a, b] = [aimOf(play), aimOf(held)];
      const turned = (2 * Math.asin(Math.min(1, Math.hypot(...a.map((v, i) => v - b[i]!)) / 2)) * 180) / Math.PI;
      const keepsPlayCamera = moved <= 0.03 && turned <= 0.25 && Math.abs(held.fovY - play.fovY) <= 0.25;
      const inFrame = pts.every((p) => {
        const q = project(cam, p);
        return q.depth > -1 && q.depth < 1 && q.x >= 0 && q.x <= sc.cw && q.y >= sc.oy && q.y <= sc.oy + MG5_VIEW_H * sc.k;
      });
      ok(before.over === 0 && keepsPlayCamera && inFrame, `${lv} ${holes.join("-")} ${sc.name}: the loss frame keeps the play camera (moved ${moved.toFixed(3)} m of 0.03, turned ${turned.toFixed(2)}° of 0.25°, lens ${held.fovY.toFixed(2)}° from ${play.fovY.toFixed(2)}°) and holds the ball`);
      // The greyed ball stands clear above the RUN BANKED pill (34 px tall, 22 px above the view's foot).
      const ballY = project(cam, pts[0]!).y;
      ok(ballY + 12 * sc.k < sc.oy + (MG5_VIEW_H - 22 - 34) * sc.k, `${lv} ${sc.name}: the greyed ball (${ballY.toFixed(0)} px) is clear of the RUN BANKED pill`);
    }
  }
  ok(losses >= 3, `enough lost runs framed (${losses})`);
}

// ---------------------------------------------------------------- 2. observe only (the view's source)
{
  const writes = view.match(/\b(?:s|state)\.(?:\w+)(?:\[[^\]]*\])?\s*(?:[-+*/]?=(?!=)|\.push\(|\.splice\()/g) ?? [];
  ok(writes.length === 0, `the 3D view never writes to the state (${writes.join(" ; ") || "none"})`);
}

// ---------------------------------------------------------------- 3. the switch and loading
{
  ok(typeof THREE_VIEWS["minigolf"] === "function" && /minigolf: \(\) => import\("@\/lib\/three\/games\/minigolf3d"\)/.test(readFileSync("src/lib/three/gate.ts", "utf8")), "Crazy Golf's view is a dynamic import from the engine's gate");
  ok(THREE_ENGINE_GAMES.includes("minigolf"), "Crazy Golf's 3D is on for everyone (THREE_ENGINE_GAMES, Joe, 24 Dec 2026)");
  const layout = readFileSync("src/lib/three/games/minigolf3dLayout.ts", "utf8");
  ok(!/from "three/.test(layout), "the layout module never imports three.js");
  const stage = readFileSync("src/puzzles/minigolf.tsx", "utf8");
  ok(/view3d=\{v5 \? "minigolf" : undefined\}/.test(stage), "the stage asks for the 3D view on golfRev 5 only");
  const m = await import("../src/lib/three/games/minigolf3d");
  const holes = MINIGOLF_HOLES_BANK_V5.map((s) => s[0]!.id);
  const g4 = minigolfGameFor([3, 3, 3, 3, 3], MINIGOLF_REV_D6, { holes }).init(1);
  const g5 = minigolfGameFor([3, 3, 3, 3, 3], MINIGOLF_REV_SIG, { holes }).init(1);
  ok(!m.threeView.supports(g4) && m.threeView.supports(g5), "the view supports golfRev 5 and not golfRev 4");
  const walk = (dir: string, out: string[] = []): string[] => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p, out);
      else if (/\.(ts|tsx)$/.test(name)) out.push(p);
    }
    return out;
  };
  const strays = walk("src").filter((f) => !f.startsWith(join("src", "lib", "three")) && /from "three(\/|")/.test(readFileSync(f, "utf8")));
  ok(strays.length === 0, `three.js is imported only under src/lib/three/ (${strays.join(", ") || "none outside"})`);
}

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`FAIL: ${f}`);
  console.log(`FAIL: ${failures.length} failed, ${passed} passed (three-minigolf-check)`);
  process.exit(1);
}
console.log(`PASS: ${passed} three-minigolf checks (${measured} ball placements, worst ${worstBall.toFixed(2)} px; ${walls} walls, worst ${worstWall.toFixed(2)} px; ${aimSeen} aiming states, the ball's foot at worst ${(-aimWorst3d).toFixed(1)} px (3D) and ${(-aimWorst2d).toFixed(1)} px (2D) above the tip)`);
