/**
 * three-rally-check (18 Dec 2026, the Retro redesign; no browser): Rally's neon table (rallyRev 16) and Tempo's note
 * highway (beatRev 15), 3D and 2D, against the rules they must keep.
 *
 *  1. One camera: the matrices the 3D views set (rallyCourtMatrices) project every court and highway point exactly where
 *     the 2D renderers' arithmetic (courtAt) draws it, at heights too, in a 375 × 599 and a 390 × 776 box (and others).
 *  2. The finger's mapping: Rally's paddle line spans the box exactly (a drag's box x is the paddle's drawn x); Tempo's
 *     hit line spans the box exactly and every lane boundary at the line is the tap mapping's (the box's width over the
 *     lanes, beatLaneAtOf), for 3, 4, 5 and 6 lanes.
 *  3. The bounds rule (CLAUDE.md rule 3): a Rally ball's drawn circle (its sprite, centre at its radius above the court)
 *     is within 2 px of its sphere's outline through the camera, all over the court; the corner pads the renderer
 *     stripes are the sim's own boxes (rallyV16Corner).
 *  4. Observe only (rule 1): the 2D renderers draw every 15th state of stored 200 runs (Rally's deal witnesses at every
 *     level, Tempo's flawless run) and each state is byte-identical before and after its draw; the runs still score 200.
 *
 *   bun scripts/three-rally-check.ts
 */
import { createCanvas } from "./retro-render-lib";
import { readWitnesses, levelPuzzle, proveLog } from "./ladder-deal-lib";
import { RALLY_REDESIGN_DEAL_PLAN } from "./rally-redesign-deal";
import { project } from "../src/lib/three/projection";
import { courtAt, rallyCourtCam, rallyCourtMatrices } from "../src/lib/arcade/rallyCourt";
import { beatHighwayCam } from "../src/lib/arcade/beatHighway";
import { rallyBallOnScreen, drawRallyCourt } from "../src/lib/arcade/rallyCourt.renderer";
import { drawBeatHighway } from "../src/lib/arcade/beatHighway.renderer";
import { RALLY_REV_PLACE, RALLY_V16_BALL_R, rallyGameFor, rallyPaddleY, rallyV16Corner, rallyWorldHFor, rallyWorldWFor } from "../src/lib/arcade/rally";
import { BEAT_REV_STREAK25, BEAT_WORLD_W, beatGameFor, beatWorldHFor } from "../src/lib/arcade/beat";
import { decodeBeatRun as decodeBeat } from "../src/lib/duel/beat";
import { beatLaneAtOf } from "../src/components/puzzles/tapMapping";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

let failed = 0;
let passed = 0;
const ok = (cond: boolean, msg: string) => {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  ✗ ${msg}`);
  }
};
const BOXES: [number, number][] = [
  [375, 599],
  [390, 776],
  [375, 667],
  [430, 860],
];

/* 1 and 2: one camera, the finger's mapping. */
{
  const RW = rallyWorldWFor(RALLY_REV_PLACE);
  const RH = rallyWorldHFor(RALLY_REV_PLACE);
  const BH = beatWorldHFor(BEAT_REV_STREAK25);
  for (const [bw, bh] of BOXES) {
    for (const [name, cam] of [
      ["Rally", rallyCourtCam(RW, RH, bw, bh)],
      ["Tempo", beatHighwayCam(BH, bw, bh)],
    ] as const) {
      const m = rallyCourtMatrices(cam);
      let worst = 0;
      for (let i = 0; i <= 10; i++)
        for (let j = 0; j <= 10; j++)
          for (const h of [0, 6, 12, 40]) {
            const x = (cam.W * i) / 10;
            const y = cam.yF + ((cam.yN - cam.yF) * j) / 10;
            const a = courtAt(cam, x, y, h);
            const b = project(m, [x, h, y]);
            worst = Math.max(worst, Math.abs(a.x - b.x), Math.abs(a.y - b.y));
          }
      ok(worst < 0.01, `${name} ${bw}×${bh}: the 3D camera draws every point where the 2D court does (worst ${worst.toFixed(4)} px)`);
    }
    const rc = rallyCourtCam(RW, RH, bw, bh);
    const py = rallyPaddleY({ worldH: RH });
    const l = courtAt(rc, 0, py);
    const r = courtAt(rc, RW, py);
    ok(Math.abs(l.x) < 0.01 && Math.abs(r.x - bw) < 0.01, `Rally ${bw}×${bh}: the paddle's line spans the box (${l.x.toFixed(2)}…${r.x.toFixed(2)})`);
    const hc = beatHighwayCam(BH, bw, bh);
    for (const lanes of [3, 4, 5, 6]) {
      let worst = 0;
      let mapped = true;
      for (let i = 0; i <= lanes; i++) {
        const p = courtAt(hc, (BEAT_WORLD_W * i) / lanes, hc.yN);
        worst = Math.max(worst, Math.abs(p.x - (bw * i) / lanes));
        if (i < lanes) {
          const mid = courtAt(hc, (BEAT_WORLD_W * (i + 0.5)) / lanes, hc.yN).x;
          if (beatLaneAtOf({ left: 0, width: bw } as never, mid, lanes) !== i) mapped = false;
        }
      }
      ok(worst < 0.01 && mapped, `Tempo ${bw}×${bh}, ${lanes} lanes: the hit line's lanes are the tap columns (worst ${worst.toFixed(4)} px)`);
    }
  }
}

/* 3: the bounds rule for the ball and the corner pads. */
{
  const RW = rallyWorldWFor(RALLY_REV_PLACE);
  const RH = rallyWorldHFor(RALLY_REV_PLACE);
  for (const [bw, bh] of BOXES) {
    const cam = rallyCourtCam(RW, RH, bw, bh);
    const m = rallyCourtMatrices(cam);
    let worst = 0;
    for (let i = 1; i < 10; i++)
      for (let j = 0; j <= 10; j++) {
        const x = (RW * i) / 10;
        const y = cam.yF + 20 + ((cam.yN - cam.yF - 40) * j) / 10;
        const s = rallyBallOnScreen(cam, x, y, RALLY_V16_BALL_R);
        // The sphere's outline through the camera: its silhouette's extent left, right, top and bottom.
        const R = RALLY_V16_BALL_R;
        const pts = [project(m, [x - R, R, y]), project(m, [x + R, R, y]), project(m, [x, 2 * R, y]), project(m, [x, 0, y])];
        const half = Math.max((pts[1]!.x - pts[0]!.x) / 2, (pts[3]!.y - pts[2]!.y) / 2);
        worst = Math.max(worst, Math.abs(s.r - half), Math.abs(s.x - (pts[0]!.x + pts[1]!.x) / 2));
      }
    ok(worst <= 2, `Rally ${bw}×${bh}: the ball is drawn within 2 px of its sphere everywhere on the court (worst ${worst.toFixed(2)} px)`);
  }
  const c = rallyV16Corner(RW);
  ok(c.w === Math.trunc((RW * 22) / 100) && c.y > 0, `the corner pads drawn are the sim's boxes (${c.w} px wide, to y ${c.y})`);
}

/* 4: observe only. */
{
  const data = readWitnesses(RALLY_REDESIGN_DEAL_PLAN.witnessFile);
  for (const level of ["normal", "easy", "hard", "expert"] as const) {
    const w = data.witnesses.find((x) => x.level === level)!;
    const puzzle = levelPuzzle(RALLY_REDESIGN_DEAL_PLAN, w.seed, level);
    const game = rallyGameFor(RALLY_REV_PLACE, level === "normal" ? null : level);
    const byTick = new Map((w.events as ArcadeInputEvent[]).map((e) => [e.t, e]));
    const ctx = createCanvas(390, 776).getContext("2d") as unknown as CanvasRenderingContext2D;
    let s = game.init(w.seed);
    let changed = 0;
    let draws = 0;
    while (!game.isOver(s)) {
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
      if (s.tick % 15 === 0 || game.isOver(s)) {
        const before = JSON.stringify(s);
        drawRallyCourt(ctx, s, { width: 390, height: 776 });
        draws++;
        if (JSON.stringify(s) !== before) changed++;
      }
    }
    ok(changed === 0 && draws > 100, `Rally ${level}: ${draws} draws of a 200 run, no state changed (${changed})`);
    ok(proveLog("rally", puzzle, w.events as ArcadeInputEvent[]).score === 200, `Rally ${level}: the run still scores 200 through the server`);
  }
  const { BEAT_DEAL_V13 } = await import("../src/lib/duel/beatDealV13.server");
  const { playDealt } = await import("./d5-ladder-lib");
  for (const level of ["normal", "expert"] as const) {
    const seed = BEAT_DEAL_V13[level][0]!;
    const puzzle = { type: "beat", seed, beatRev: BEAT_REV_STREAK25, ...(level === "normal" ? {} : { level }) };
    const run = await playDealt("beat", puzzle as never, "perfect");
    const events = decodeBeat(run.raw).events as ArcadeInputEvent[];
    const game = beatGameFor(BEAT_REV_STREAK25, level === "normal" ? null : level);
    const byTick = new Map(events.map((e) => [e.t, e]));
    const ctx = createCanvas(390, 776).getContext("2d") as unknown as CanvasRenderingContext2D;
    let s = game.init(seed);
    let changed = 0;
    let draws = 0;
    while (!game.isOver(s)) {
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
      if (s.tick % 15 === 0 || game.isOver(s)) {
        const before = JSON.stringify(s);
        drawBeatHighway(ctx, s, { width: 390, height: 776 });
        draws++;
        if (JSON.stringify(s) !== before) changed++;
      }
    }
    ok(changed === 0 && draws > 100, `Tempo ${level}: ${draws} draws of a flawless run, no state changed (${changed})`);
    ok(game.score(s) === 200, `Tempo ${level}: the flawless run scores 200 (${game.score(s)})`);
  }
}

console.log(failed ? `FAIL three-rally-check: ${failed} of ${passed + failed} checks failed` : `three-rally-check: PASS (${passed} checks)`);
process.exit(failed ? 1 : 0);
