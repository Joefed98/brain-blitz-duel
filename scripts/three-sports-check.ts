/**
 * three-sports-check (comebacks build 2, 18 Dec 2026; no browser): Top Bins' and Home Run's 3D views (Joe's signed
 * galleries, docs/mockups/retired-return-dec-2026/) against the rules they must keep. The views draw from pure layouts
 * (src/lib/three/games/freekick3dLayout.ts, homerun3dLayout.ts); this proves those numbers.
 *
 *  1. Top Bins, the bounds rule (CLAUDE.md rule 3), on every state of the proved deal's runs (the oracle's, 3 seeds a
 *     level) and the showcase kicks: the 3D camera is the sim's own (fk8Camera), so each piece is measured in the 2D
 *     view's px at a 390- and a 375-px-wide arena. The ball is drawn at most 2 px wider than the sim's (110 mm) and never
 *     smaller; the hoop's inner edge is the sim's hoop radius; the wall's outer men end within 2 px of the sim's wall
 *     edge and its top is the sim's (1.85 m plus the jump); the keeper's glove reaches the sim's low reach.
 *  2. Home Run, the bounds rule: on every state of the proved deal's runs (3 seeds a level), the pitch and the strike
 *     zone keep the sim's sizes to each other (the 3D ball's radius over the 3D zone's width is the sim's ball radius
 *     over its 92-px zone at every flight share, so a ball the sim calls on the edge is drawn on the edge), and the zone
 *     is the sim's zone through the 2D camera at the plate.
 *  3. Observe only (rule 1): every layout and camera call leaves the state byte-identical, and the run's score is the
 *     sim's.
 *  4. Wiring: gate.ts loads both views by dynamic import, the layouts never import three.js, and each stage asks for its
 *     view on today's stamp only (freekickRev 8, homerunRev 7) with the slot-filling stage (portraitFill).
 *
 *   bun scripts/three-sports-check.ts
 */
import { readFileSync } from "node:fs";
import { FK8_BALL_R, FK8_LEVELS, FK8_REACH_LOW, FK8_WALL_H, FK8_WALL_SPACING, fk8Hoop, fk8Init, fk8IsOver, fk8KickOf, fk8Score, fk8Step, type Fk8State } from "../src/lib/arcade/freekickV8";
import { fk8Camera, fk8PxPerMetre } from "../src/lib/arcade/freekickV8.view";
import { fk8Pose } from "../src/lib/arcade/freekickV8.renderer";
import { FREEKICK_DEAL_V8 } from "../src/lib/duel/freekickDealV8.server";
import { HOMERUN_REV_7, HOMERUN_ZONE_X0, HOMERUN_ZONE_X1, HOMERUN_ZONE_Y0, HOMERUN_ZONE_Y1, homerunGameFor, type HomerunState } from "../src/lib/arcade/homerun";
import { HR_CAM, hr7PitchR } from "../src/lib/arcade/homerun.renderer";
import { HOMERUN_DEAL_V7 } from "../src/lib/duel/homerunDealV7.server";
import { FK3D_GLOVE_R, FK3D_GLOVE_X, FK3D_RIG_H, FK3D_RIG_HALF_W, fk3dLayout } from "../src/lib/three/games/freekick3dLayout";
import { FT, hr3dCamera, hr3dLayout, hr3dZone } from "../src/lib/three/games/homerun3dLayout";
import { THREE_VIEWS } from "../src/lib/three/gate";
import { fk8OracleRun } from "./freekick-v8-oracle";
import { oracleRunV7 } from "./homerun-v7-oracle";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { HrLevel } from "../src/lib/arcade/homerunInnings";

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.log(`FAIL ${msg}`);
};
const pass = (msg: string) => console.log(`PASS ${msg}`);
const SEEDS_A_LEVEL = 3;
const ARENAS = [390, 375];

// ------------------------------------------------------------------------------------------- 1. Top Bins' bounds
{
  let states = 0;
  let worstBall = 0;
  let worstWall = 0;
  const bad: string[] = [];
  const observe: string[] = [];
  for (const level of FK8_LEVELS) {
    for (const seed of FREEKICK_DEAL_V8[level].slice(0, SEEDS_A_LEVEL)) {
      const run = fk8OracleRun(seed, level);
      const at = new Map(run.events.map((e) => [e.t, e]));
      let s: Fk8State = fk8Init(seed, level);
      while (!fk8IsOver(s)) {
        s = fk8Step(s, at.get(s.tick + 1) ?? null);
        states++;
        const before = JSON.stringify(s);
        const cam = fk8Camera(s);
        const pose = fk8Pose(s);
        const ppm = fk8PxPerMetre(cam, pose.ball.x, pose.ball.y, pose.ball.z);
        const lay = fk3dLayout(s, ppm);
        if (JSON.stringify(s) !== before) {
          observe.push(`${level} ${seed} tick ${s.tick}`);
          break;
        }
        for (const w of ARENAS) {
          const k = w / 390;
          // The ball: drawn radius minus the sim's, in the arena's px.
          const extra = (lay.ball.r - FK8_BALL_R / 1000) * ppm * k;
          worstBall = Math.max(worstBall, extra);
          if (extra > 2 + 1e-9 || extra < 0) bad.push(`${level} ${seed} tick ${s.tick} @${w}: ball drawn ${extra.toFixed(2)} px off the sim's`);
        }
        // The hoop: the torus (radius r + tube, tube `tube`) has its inner edge on the sim's hoop.
        const h = fk8Hoop(fk8KickOf(s));
        if (Math.abs(lay.hoop.r + lay.hoop.tube - lay.hoop.tube - h.r / 1000) > 1e-9 || lay.hoop.x !== h.x / 1000 || lay.hoop.y !== h.y / 1000) bad.push(`${level} ${seed} tick ${s.tick}: hoop is not the sim's`);
        // The wall: its outer men's outer edges against the sim's wall edge, its top against the sim's.
        const kick = fk8KickOf(s);
        const half = Math.trunc(((kick.wallN - 1) * FK8_WALL_SPACING) / 2) + 260;
        const wallPpm = fk8PxPerMetre(cam, kick.wx, FK8_WALL_H / 2, kick.wz);
        const offs = lay.wall.map((m) => Math.hypot(m.x - kick.wx / 1000, m.z - kick.wz / 1000));
        const edge = Math.max(...offs) + FK3D_RIG_HALF_W * (lay.wall[0]?.sx ?? 0);
        for (const w of ARENAS) {
          const d = Math.abs(edge - half / 1000) * wallPpm * (w / 390);
          worstWall = Math.max(worstWall, d);
          if (d > 2) bad.push(`${level} ${seed} tick ${s.tick} @${w}: wall edge ${d.toFixed(2)} px off the sim's`);
        }
        const top = (lay.wall[0]?.lift ?? 0) + FK3D_RIG_H * (lay.wall[0]?.sy ?? 0);
        if (lay.wall.length !== kick.wallN || Math.abs(top - (FK8_WALL_H + pose.lift) / 1000) > 1e-9) bad.push(`${level} ${seed} tick ${s.tick}: wall of ${lay.wall.length} men, top ${top.toFixed(3)} m (sim ${(FK8_WALL_H + pose.lift) / 1000})`);
      }
      if (fk8Score(s) !== run.score) bad.push(`${level} ${seed}: score ${fk8Score(s)} drawing the 3D layout, ${run.score} without`);
    }
  }
  if (Math.abs(FK3D_GLOVE_X + FK3D_GLOVE_R - FK8_REACH_LOW / 1000) > 1e-9) bad.push(`keeper's glove reaches ${(FK3D_GLOVE_X + FK3D_GLOVE_R).toFixed(3)} m, the sim's ${FK8_REACH_LOW / 1000}`);
  if (bad.length) for (const b of bad.slice(0, 12)) fail(`Top Bins bounds: ${b}`);
  else pass(`Top Bins bounds: ${states.toLocaleString("en-GB")} states (${SEEDS_A_LEVEL} proved-deal seeds a level) at 390 and 375 px: the ball at most ${worstBall.toFixed(2)} px wider than the sim's (never smaller), the hoop's inner edge the sim's, the wall's edge within ${worstWall.toFixed(2)} px and its top the sim's, the glove's reach the sim's`);
  if (observe.length) fail(`Top Bins observe only: the layout changed the state (${observe.join(", ")})`);
  else pass("Top Bins observe only: every layout and camera call left the state byte-identical, and every run scores as the sim does");
}

// ------------------------------------------------------------------------------------------- 2. Home Run's bounds
{
  const zone = hr3dZone();
  const d0 = HR_CAM.CAM_BACK;
  const want = { w: ((HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0) * d0 * FT) / HR_CAM.F, h: ((HOMERUN_ZONE_Y1 - HOMERUN_ZONE_Y0) * d0 * FT) / HR_CAM.F };
  if (Math.abs(zone.x1 - zone.x0 - want.w) < 1e-9 && Math.abs(zone.y1 - zone.y0 - want.h) < 1e-9) pass(`Home Run zone: the sim's ${HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0}×${HOMERUN_ZONE_Y1 - HOMERUN_ZONE_Y0}-px zone through the 2D camera at the plate (${want.w.toFixed(3)}×${want.h.toFixed(3)} m)`);
  else fail(`Home Run zone: ${(zone.x1 - zone.x0).toFixed(4)}×${(zone.y1 - zone.y0).toFixed(4)} m, want ${want.w.toFixed(4)}×${want.h.toFixed(4)}`);
  let states = 0;
  let pitches = 0;
  let worst = 0;
  const bad: string[] = [];
  const observe: string[] = [];
  for (const level of ["easy", "normal", "hard", "expert"] as HrLevel[]) {
    const game = homerunGameFor(HOMERUN_REV_7, level);
    for (const seed of HOMERUN_DEAL_V7[level].slice(0, SEEDS_A_LEVEL)) {
      const log: ArcadeInputEvent[] = oracleRunV7(seed, level) ?? [];
      const at = new Map(log.map((e) => [e.t, e]));
      let s: HomerunState = game.init(seed);
      let plain: HomerunState = game.init(seed);
      while (!game.isOver(s)) {
        s = game.step(s, at.get(s.tick + 1) ?? null);
        plain = game.step(plain, at.get(plain.tick + 1) ?? null);
        states++;
        const before = JSON.stringify(s);
        const lay = hr3dLayout(s);
        hr3dCamera(lay, 656);
        if (JSON.stringify(s) !== before) {
          observe.push(`${level} ${seed} tick ${s.tick}`);
          break;
        }
        if (!lay?.ball) continue;
        pitches++;
        // The drawn ball over the drawn zone's width, against the sim's ball over its zone (at the same flight share).
        const sim = hr7PitchR(Math.min(1, lay.ball.u)) / (HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0);
        // At its own depth d the ball is r = R(u)·d/F·FT, the zone's width at that depth is 92·d/F·FT: their ratio is R(u)/92.
        const d = lay.ball.z / -FT + d0;
        const ratio = lay.ball.r / (((HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0) * d * FT) / HR_CAM.F);
        const off = Math.abs(ratio - sim) * (HOMERUN_ZONE_X1 - HOMERUN_ZONE_X0);
        worst = Math.max(worst, off);
        if (off > 1e-6) bad.push(`${level} ${seed} tick ${s.tick}: ball ${ratio.toFixed(4)} of the zone, the sim's ${sim.toFixed(4)}`);
      }
      if (JSON.stringify(s) !== JSON.stringify(plain)) bad.push(`${level} ${seed}: the run drawn with the 3D layout ends in another state`);
    }
  }
  if (bad.length) for (const b of bad.slice(0, 12)) fail(`Home Run bounds: ${b}`);
  else pass(`Home Run bounds: ${states.toLocaleString("en-GB")} states, ${pitches.toLocaleString("en-GB")} with a pitch in the air (${SEEDS_A_LEVEL} proved-deal seeds a level): the 3D ball keeps the sim's size against the zone at every flight share (worst ${worst.toExponential(1)} px)`);
  if (observe.length) fail(`Home Run observe only: the layout changed the state (${observe.join(", ")})`);
  else pass("Home Run observe only: every layout and camera call left the state byte-identical, and every run ends as the sim's");
}

// -------------------------------------------------------------------------------------------------- 3. wiring
{
  const gate = readFileSync("src/lib/three/gate.ts", "utf8");
  const views = Object.keys(THREE_VIEWS);
  if (views.includes("freekick") && views.includes("homerun") && /import\("@\/lib\/three\/games\/freekick3d"\)/.test(gate) && /import\("@\/lib\/three\/games\/homerun3d"\)/.test(gate)) pass("wiring: gate.ts loads Top Bins' and Home Run's views by dynamic import");
  else fail(`wiring: gate.ts views ${views.join(", ")}`);
  const light = ["src/lib/three/games/freekick3dLayout.ts", "src/lib/three/games/homerun3dLayout.ts"];
  const heavy = light.filter((f) => /from\s+["']three(\/[^"']*)?["']/.test(readFileSync(f, "utf8")));
  if (heavy.length) fail(`wiring: ${heavy.join(", ")} import three.js`);
  else pass("wiring: the two layouts never import three.js");
  const fk = readFileSync("src/puzzles/freekickV8Stage.tsx", "utf8");
  const hr = readFileSync("src/puzzles/homerun.tsx", "utf8");
  const fkOk = /portraitFill/.test(fk) && /view3d="freekick"/.test(fk) && readFileSync("src/lib/three/games/freekick3d.ts", "utf8").includes("freekickRev ?? 0) >= 8");
  const hrOk = /portraitFill=\{v7\}/.test(hr) && /view3d=\{v7 \? "homerun" : undefined\}/.test(hr);
  if (fkOk && hrOk) pass("wiring: Top Bins asks for its 3D view on freekickRev 8 and Home Run on homerunRev 7 only, both filling the slot (portraitFill)");
  else fail(`wiring: stage switches (Top Bins ${fkOk}, Home Run ${hrOk})`);
}

console.log(failures ? `\nthree-sports-check: ${failures} FAIL` : "\nthree-sports-check: all PASS");
process.exit(failures ? 1 : 0);
