/**
 * three-pool-check (the signed Sports redesign, Dec 2026; no browser): Cue Ball's 3D view (poolRev 6, and poolRev 7's
 * bigger ball since 19 Dec 2026) against the rules it must keep.
 *
 *  1. The bounds rule (CLAUDE.md rule 3) at the play camera, on the canvases a 375 × 667 phone and a 390 × 844 phone
 *     give the view (the arena slot, measured in the dev build: FRAMES below), on proven poolRev 6 and poolRev 7 runs
 *     (every bank layout's witness at a level, every 4th tick): every ball is drawn 15 % bigger than its revision's sim
 *     ball (the gallery's
 *     round 3) about the sim ball's own centre, and its outline on screen sits within 2 px of the sim ball's on every
 *     side (and visibly bigger: at least 0.3 px). The cushions' noses are the sim's cushion segments and their ends its
 *     jaws (their bevel rounds them under 2 px out), the pockets' wells the sim's pocket circles, the zone's ring the
 *     rule's own radius.
 *  2. Observe only (rule 1): the cameras and the record read a state and never write it (byte-identical before and
 *     after), and neither the view's source nor poolRev 6's presentation module assigns to the state it is given.
 *  3. The finger: a point on the screen taken back through the play camera lands on the table point drawn there
 *     (within 0.05 px), so a tap on a ball aims at that ball.
 *  4. The switch and loading: Cue Ball's view is a dynamic import from the engine's gate, on for everyone
 *     (THREE_ENGINE_GAMES), drawn for poolRev 6 and 7 only (older stamps keep the 2D renderer), the layout module never imports
 *     three.js, and three.js is imported only under src/lib/three/.
 *
 *   bun scripts/three-pool-check.ts
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { THREE_ENGINE_GAMES } from "../src/config/threeConfig";
import { decodeSportsRun } from "../src/lib/arcade/sportsKit";
import { POOL_BALL_R, POOL_CUSHIONS, POOL_JAWS, POOL_REV_BIG_BALL, POOL_REV_FIFTH, POOL_REV_ZONES, POOL_SET_SPOTS, POOL_SET_STRIPES, poolBallRFor, poolGameFor, type PoolState } from "../src/lib/arcade/pool";
import { POOL_BANK_V6 } from "../src/lib/duel/poolBankV6.server";
import { POOL_BANK_V7 } from "../src/lib/duel/poolBankV7.server";
import { POOL_BANK_V8 } from "../src/lib/duel/poolBankV8.server";
import { playV8, POOL_V8_LEVELS, POOL_WITNESS_V8 } from "./pool-bank-v8";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { project, type CameraMatrices } from "../src/lib/three/projection";
import {
  POOL3D_BALL_R,
  POOL3D_BALL_Y,
  POOL3D_DRAW,
  POOL3D_DRAW_R,
  POOL3D_M,
  pool3dBallR,
  pool3dDrawR,
  pool3dPlayCamera,
  pool3dPoint,
  pool3dReplayCamera,
  pool3dSphereBox,
  pool3dToWorld,
  pool3dUnits,
  type PoolFrame,
} from "../src/lib/three/games/pool3dLayout";

let passed = 0;
const failures: string[] = [];
const ok = (cond: boolean, what: string) => {
  if (cond) passed++;
  else failures.push(what);
};

/**
 * The canvases (CSS px) the view draws on: the arena slot measured in the dev build (scripts/shots/pool-v6-shots.ts
 * prints it) at 375 × 667 and 390 × 844, and the world box's top in it (the HUD's row sits 40 world px under it).
 */
const FRAMES: { name: string; frame: PoolFrame }[] = [
  // 375 × 667: the slot 375 × 515, the world box 271 × 515 at (52, 0); 390 × 844: the slot 390 × 692, the box 365 × 692 at (13, 0).
  { name: "375×667", frame: { w: 375, h: 515, top: Math.round(0 + 40 * (271 / 390)), side: 2, bottom: 4 } },
  { name: "390×844", frame: { w: 390, h: 692, top: Math.round(0 + 40 * (365 / 390)), side: 2, bottom: 4 } },
];
const LEVELS = [null, "easy", "hard", "expert"] as const;
const view = readFileSync("src/lib/three/games/pool3d.ts", "utf8");
const present = readFileSync("src/lib/arcade/poolV6.renderer.ts", "utf8");
const W = JSON.parse(readFileSync("scripts/fixtures/pool-witness-v6.json", "utf8")) as Record<string, string>;
const W7 = JSON.parse(readFileSync("scripts/fixtures/pool-witness-v7.json", "utf8")) as Record<string, string>;

// ---------------------------------------------------------------- 1. the bounds rule
ok(Math.abs(POOL3D_BALL_R - POOL_BALL_R * POOL3D_M) < 1e-12 && POOL3D_DRAW === 1.15 && Math.abs(POOL3D_DRAW_R - POOL3D_BALL_R * 1.15) < 1e-12, "the drawn ball is the sim's POOL_BALL_R × 1.15");
ok(/this\.ballGeo = new SphereGeometry\(RD, /.test(view) && /const RD = POOL3D_DRAW_R;/.test(view), "the view draws every ball at POOL3D_DRAW_R");
ok(/let h = this\.ballY;/.test(view) && /this\.ballY = pool3dBallR\(s\.rev\);/.test(view) && Math.abs(POOL3D_BALL_Y - POOL3D_BALL_R) < 1e-12, "every ball is drawn about its revision's sim ball's centre (its radius over the cloth)");
// poolRev 7 (19 Dec 2026): the bigger sim ball, drawn 15 % bigger than it, by scaling the poolRev 6 meshes.
ok(Math.abs(pool3dBallR(6) - POOL3D_BALL_R) < 1e-12 && Math.abs(pool3dBallR(7) - poolBallRFor(7) * POOL3D_M) < 1e-12 && Math.abs(pool3dDrawR(7) - pool3dBallR(7) * 1.15) < 1e-12 && pool3dBallR(7) > pool3dBallR(6), "poolRev 7's drawn ball is its sim ball (POOL_BALL_R_V7_UNITS) × 1.15; poolRev 6's as before");
ok(/this\.rd = pool3dDrawR\(s\.rev\);/.test(view) && /this\.big = this\.rd \/ RD;/.test(view) && /const scale = \(replay \? 1 \/ POOL3D_DRAW : 1\) \* this\.big;/.test(view), "the view scales every ball to its revision's drawn ball (POOL3D_DRAW_R × pool3dDrawR(rev) / POOL3D_DRAW_R)");

const cams = FRAMES.map((f) => ({ ...f, cam: pool3dPlayCamera(f.frame) }));
let worst = 0;
let least = Infinity;
let measured = 0;
let runs = 0;
const W8 = JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8")) as Record<string, number[][]>;
const RUNS: { seed: number; rev: number; raw: string; only?: string }[] = [
  ...POOL_BANK_V6.map((seed) => ({ seed, rev: POOL_REV_ZONES, raw: W[String(seed)]! })),
  ...POOL_BANK_V7.map((seed) => ({ seed, rev: POOL_REV_BIG_BALL, raw: W7[String(seed)]! })),
  // poolRev 8 (22 Dec 2026): ten layouts of each level's own bank.
  ...POOL_V8_LEVELS.flatMap((level) =>
    POOL_BANK_V8[level].slice(0, 10).map((seed) => ({ seed, rev: 8, only: level, raw: playV8(seed, W8[`${level}:${seed}`]!.map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! })), level).raw })),
  ),
];
let runs7 = 0;
for (const { seed, rev, raw, only } of RUNS) {
  const events = decodeSportsRun(raw, 99999).events;
  const simR = pool3dBallR(rev);
  const drawR = pool3dDrawR(rev);
  for (const lv of LEVELS) {
    if (only ? (lv ?? "normal") !== only : lv !== null && seed % 4 !== LEVELS.indexOf(lv)) continue;
    const set = seed % 2 ? POOL_SET_STRIPES : POOL_SET_SPOTS;
    const game = poolGameFor(rev, set, lv);
    if (rev === POOL_REV_BIG_BALL) runs7++;
    const byTick = new Map(events.map((e) => [e.t, e]));
    let s: PoolState = game.init(seed);
    runs++;
    while (!game.isOver(s)) {
      if (s.tick % 4 === 0) {
        const before = JSON.stringify(s);
        for (const { name, cam, frame } of cams) {
          for (const b of s.balls) {
            if (b.down) continue;
            const c = pool3dUnits(b.x, b.y, simR);
            const d = pool3dSphereBox(cam, c, drawR);
            const m = pool3dSphereBox(cam, c, simR);
            const off = Math.max(Math.abs(d.left - m.left), Math.abs(d.right - m.right), Math.abs(d.top - m.top), Math.abs(d.bottom - m.bottom));
            const grow = Math.min(m.left - d.left, d.right - m.right);
            worst = Math.max(worst, off);
            least = Math.min(least, grow);
            measured++;
            if (off > 2 || grow < 0.3) ok(false, `poolRev ${rev} seed ${seed} ${lv ?? "normal"} tick ${s.tick} ball ${b.id} ${name}: drawn ${off.toFixed(2)} px off the sim ball (grows ${grow.toFixed(2)} px)`);
            if (d.left < -2 || d.right > frame.w + 2 || d.bottom > frame.h + 2) ok(false, `seed ${seed} tick ${s.tick} ball ${b.id} ${name}: off the canvas`);
          }
        }
        // The replay's camera reads the record only (here: from the layout's start and its pockets).
        pool3dReplayCamera(cams[0]!.frame, { x: 195, y: 600 }, { x: 120, y: 200 }, { x: 28, y: 54 }, 0.6, 0.4);
        ok(JSON.stringify(s) === before, `seed ${seed} tick ${s.tick}: the cameras leave the state untouched`);
      }
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
    }
    ok(s.black === 1, `seed ${seed} ${lv ?? "normal"}: the witness clears the rack`);
  }
}
ok(worst <= 2, `every ball within 2 px of the sim's ball at the play camera (worst ${worst.toFixed(2)} px)`);
ok(least >= 0.3, `every ball drawn visibly bigger than the sim's (at least ${least.toFixed(2)} px a side)`);
ok(measured > 100000 && runs >= 118 && runs7 >= 59, `enough measured (${measured} ball placements over ${runs} runs, ${runs7} on poolRev 7)`);

// The cushions: their noses on the sim's segments and their ends on its jaws; the bevel under 2 px at the play camera.
ok(/for \(const c of POOL_CUSHIONS\)/.test(view) && /POOL_JAWS\.map/.test(view) && /out\.push\(\[a, b, \{ x: jb\.bx, y: jb\.by \}, \{ x: ja\.bx, y: ja\.by \}\]\)/.test(view), "each cushion is built from its sim segment and the two jaws at its ends");
ok(POOL_CUSHIONS.length === 6 && POOL_JAWS.length === 12, "six cushions, twelve jaws (every one drawn)");
{
  const bevel = Number(/bevelSize: ([0-9.]+)/.exec(view)?.[1] ?? "1");
  let worstBevel = 0;
  for (const { cam } of cams)
    for (const sg of POOL_CUSHIONS) {
      for (const u of [0, 0.5, 1]) {
        const x = (sg.ax + (sg.bx - sg.ax) * u) / 256;
        const y = (sg.ay + (sg.by - sg.ay) * u) / 256;
        const horiz = sg.ay === sg.by;
        const nx = horiz ? 0 : x < 195 ? 1 : -1;
        const ny = horiz ? (y < 378 ? 1 : -1) : 0;
        for (const h of [0, 0.04]) {
          const p = project(cam, pool3dPoint(x, y, h));
          const q = project(cam, pool3dPoint(x + (nx * bevel) / POOL3D_M, y + (ny * bevel) / POOL3D_M, h));
          worstBevel = Math.max(worstBevel, Math.hypot(p.x - q.x, p.y - q.y));
        }
      }
    }
  ok(worstBevel <= 2, `the cushions' bevel rounds their noses at most ${worstBevel.toFixed(2)} px off the sim's line`);
}
ok(/for \(const p of POOL_POCKETS\)/.test(view) && /const r = px\(p\.r\) \* M;/.test(view) && /new CircleGeometry\(r, 32\)/.test(view), "the pockets' wells are the sim's pocket circles");
ok(/const zr = POOL_ZONE_R \* M;/.test(view) && /new RingGeometry\(zr - 1\.6 \* M, zr, 64\)/.test(view), "the zone's ring is the rule's own radius (POOL_ZONE_R)");

// ---------------------------------------------------------------- 2. observe only (the sources)
{
  for (const [name, src] of [["pool3d.ts", view], ["poolV6.renderer.ts", present]] as const) {
    const writes = src.match(/\b(?:s|state)\.(?:\w+)(?:\[[^\]]*\])?\s*(?:[-+*/]?=(?!=)|\.push\(|\.splice\()/g) ?? [];
    ok(writes.length === 0, `${name} never writes to the state (${writes.join(" ; ") || "none"})`);
  }
}

// ---------------------------------------------------------------- 3. the finger
{
  let worstTap = 0;
  for (const { cam } of cams)
    for (let x = 40; x <= 350; x += 31)
      for (let y = 70; y <= 690; y += 31) {
        for (const by of [POOL3D_BALL_Y, pool3dBallR(POOL_REV_BIG_BALL)]) {
          const p = project(cam, pool3dPoint(x, y, by));
          const back = pool3dToWorld(cam, p.x, p.y, by);
          worstTap = Math.max(worstTap, back ? Math.hypot(back.x - x, back.y - y) : Infinity);
        }
      }
  ok(worstTap <= 0.05, `a point on the screen maps back to the table point drawn there (worst ${worstTap.toFixed(4)} px)`);
}

// ---------------------------------------------------------------- 4. the switch and loading
{
  ok(typeof THREE_VIEWS["pool"] === "function" && /pool: \(\) => import\("@\/lib\/three\/games\/pool3d"\)/.test(readFileSync("src/lib/three/gate.ts", "utf8")), "Cue Ball's view is a dynamic import from the engine's gate");
  ok(THREE_ENGINE_GAMES.includes("pool"), "Cue Ball's 3D is on for everyone (THREE_ENGINE_GAMES, Joe, 24 Dec 2026)");
  ok(!/from "three/.test(readFileSync("src/lib/three/games/pool3dLayout.ts", "utf8")), "the layout module never imports three.js");
  ok(!/from "three/.test(present), "poolRev 6's presentation module never imports three.js");
  const stage = readFileSync("src/puzzles/pool.tsx", "utf8");
  ok(/view3d=\{v6 \? "pool" : undefined\}/.test(stage) && /const v6 = rev >= POOL_REV_ZONES;/.test(stage), "the stage asks for the 3D view on poolRev 6 and later only");
  const m = await import("../src/lib/three/games/pool3d");
  ok(!m.threeView.supports(poolGameFor(POOL_REV_FIFTH).init(POOL_BANK_V6[0]!)) && m.threeView.supports(poolGameFor(POOL_REV_ZONES).init(POOL_BANK_V6[0]!)) && m.threeView.supports(poolGameFor(POOL_REV_BIG_BALL).init(POOL_BANK_V7[0]!)), "the view supports poolRev 6 and 7 and not poolRev 5");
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

// The win's replay camera comes close (a ball 15 % bigger would show more than 2 px past the sim's there): the view
// draws the balls at the sim's own size while it replays.
{
  const cam: CameraMatrices = pool3dReplayCamera(cams[1]!.frame, { x: 195, y: 600 }, { x: 120, y: 200 }, { x: 28, y: 54 }, 1, 1);
  const c = pool3dPoint(120, 200, pool3dBallR(POOL_REV_BIG_BALL));
  const d = pool3dSphereBox(cam, c, pool3dDrawR(POOL_REV_BIG_BALL));
  const mm = pool3dSphereBox(cam, c, pool3dBallR(POOL_REV_BIG_BALL));
  const past = Math.max(mm.left - d.left, d.right - mm.right);
  ok(/const scale = \(replay \? 1 \/ POOL3D_DRAW : 1\) \* this\.big;/.test(view) && /bm\.mesh\.scale\.setScalar\(scale\)/.test(view), `the replay draws the balls at the sim's size (15 % bigger would be ${past.toFixed(2)} px past it close in)`);
}

if (failures.length) {
  for (const f of failures.slice(0, 30)) console.log(`FAIL: ${f}`);
  console.log(`FAIL: ${failures.length} failed, ${passed} passed (three-pool-check)`);
  process.exit(1);
}
console.log(`PASS: ${passed} three-pool checks (${measured} ball placements, worst ${worst.toFixed(2)} px, every ball at least ${least.toFixed(2)} px bigger a side)`);
