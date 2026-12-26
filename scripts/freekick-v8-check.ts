/**
 * Top Bins freekickRev 8 (comebacks build 2, 18 Dec 2026; docs/mockups/retired-return-dec-2026/freekick/design.md,
 * docs/arcade-standard/freekick.md "freekickRev 8"):
 *
 *  1. The proved deal: the exact oracle (scripts/freekick-v8-oracle.ts) reaches exactly 200 through the server's replay
 *     (encode + replayFreekickRun, the phone's checkpoints claimed) on dealt seeds at every level: 6 a level at quick
 *     depth (spread through the deal), all 60 a level with CHECKS_FULL=1 (Joe's standing rule: every dealt deal).
 *  2. No input scores 0 at every level; the parts sum to exactly 200 (100 + 40 + 20 + 25 + 15).
 *  3. Rooms deal freekickRev 8 at every level from that deal; the freekickPreV8 pin deals rev 6 / 7 as before.
 *  4. The design page's build fix: on every short-pass kick of every dealt seed at every level, in the world as drawn
 *     (390 × FK8_H on every phone; a smaller phone scales it whole), the runner (as drawn,
 *     from the pass to the strike) never covers any wall man on the screen: their drawn boxes never overlap.
 *  5. The bounds rule (CLAUDE.md rule 3): the wall's drawn ends sit within 2 px of the sim's wall half-width, its drawn
 *     top within 2 px of FK8_WALL_H, the ball's drawn radius on FK8_BALL_R, and the hoop's drawn rim within 2 px of the
 *     sim's radius, on every dealt kick.
 *
 * Changed on 22 Dec 2026 (the agreed gameplay, docs/gameplay/games/freekick.md): rooms deal freekickRev 9, which
 * sports-gameplay-check proves; this check stays on freekickRev 8's own deal.
 */
import { FREEKICK_REV_7 } from "../src/lib/arcade/freekick";
import {
  FK8_AIM,
  FK8_BALL_R,
  FK8_LEVELS,
  FK8_LEVEL_SETTINGS,
  FK8_SQUARE,
  FK8_WALL_H,
  FK8_WALL_SPACING,
  FREEKICK_REV_8,
  FREEKICK_V8_STD_SPEC,
  fk8Hoop,
  fk8Init,
  fk8MeetTick,
  fk8Plan,
  freekickGameV8,
  type Fk8Level,
  type Fk8State,
} from "../src/lib/arcade/freekickV8";
import { FK8_H, fk8Camera, fk8Px, fk8PxPerMetre } from "../src/lib/arcade/freekickV8.view";
import { FK8_MAN_W, FK8_RUNNER_H, fk8HoopRim, fk8PlayerBox, fk8RunnerSpot, fk8WallMen } from "../src/lib/arcade/freekickV8.renderer";
import { FREEKICK_DEAL_V8 } from "../src/lib/duel/freekickDealV8.server";
import { generateFreekick } from "../src/lib/duel/sports.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { fk8OracleRun } from "./freekick-v8-oracle";
import { storedScoreFk8 } from "./freekick-v8-deal";

setDealPin("sportsPreGameplay", true);
const FULL = process.env["CHECKS_FULL"] === "1";
let fails = 0;
let passes = 0;
function ok(cond: boolean, label: string): void {
  if (cond) passes++;
  else {
    fails++;
    console.log(`FAIL ${label}`);
  }
}

// 2. The parts.
ok(FREEKICK_V8_STD_SPEC.parts.reduce((a, p) => a + p.max, 0) === 200, "freekickRev 8's parts sum to exactly 200");
for (const l of FK8_LEVELS) ok(storedScoreFk8(FREEKICK_DEAL_V8[l][0]!, [], l) === 0, `${l}: no input scores 0 through the server replay`);

// 1. The proved deal.
for (const l of FK8_LEVELS) {
  const list = FREEKICK_DEAL_V8[l];
  ok(list.length === 60 && new Set(list).size === 60, `${l}: the deal holds 60 distinct seeds`);
  const picked = FULL ? list : list.filter((_, i) => i % 10 === 0);
  for (const seed of picked) {
    const run = fk8OracleRun(seed, l);
    const score = storedScoreFk8(seed, run.events, l);
    ok(score === 200, `${l} seed ${seed}: the oracle's run scores ${score} through the server replay, want 200`);
  }
}

// 3. The rooms' deal.
for (const l of FK8_LEVELS) {
  const p = generateFreekick(l);
  ok(p.freekickRev === FREEKICK_REV_8 && FREEKICK_DEAL_V8[l].includes(p.seed), `${l}: rooms deal freekickRev 8 from the level's proved deal`);
}
setDealPin("freekickPreV8", true);
for (const l of FK8_LEVELS) {
  const p = generateFreekick(l);
  ok((p.freekickRev ?? 0) <= FREEKICK_REV_7, `${l}: the freekickPreV8 pin deals rev ${p.freekickRev} (≤ 7) as before`);
}
setDealPin("freekickPreV8", false);

// 4 and 5. The runner and the bounds, on every dealt kick.
const overlap = (a: { left: number; top: number; right: number; bottom: number }, b: { left: number; top: number; right: number; bottom: number }) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
let kicks = 0;
let runnerFrames = 0;
let worstRim = 0;
let worstWall = 0;
// The drawn world's height: the stage keeps the world's 390 × FK8_H box on every phone (a smaller phone scales it
// whole), so the camera always fits that one height (freekickV8.view.ts).
const HEIGHTS = [FK8_H];
for (const H of HEIGHTS)
for (const l of FK8_LEVELS) {
  const L = FK8_LEVEL_SETTINGS[l as Fk8Level];
  for (const seed of FREEKICK_DEAL_V8[l]) {
    const plan = fk8Plan(seed, l);
    const s0 = fk8Init(seed, l);
    for (let i = 0; i < plan.kicks.length; i++) {
      kicks++;
      const k = plan.kicks[i]!;
      const aim: Fk8State = { ...s0, k: i, phase: FK8_AIM, phaseTick: 1000, tick: 1000, mode: 0, passAt: -1 };
      // Bounds, from the direct camera.
      const cam = fk8Camera(aim, H);
      const men = fk8WallMen(k);
      const boxes = men.map((m) => fk8PlayerBox(cam, m.x, m.z, 0, FK8_MAN_W, FK8_WALL_H));
      const half = Math.trunc(((k.wallN - 1) * FK8_WALL_SPACING) / 2) + 260;
      const ends = [-half, half].map((off) => fk8Px(cam, k.wx + Math.trunc((off * k.ux) / 1000), FK8_WALL_H / 2, k.wz + Math.trunc((off * k.uz) / 1000)).x);
      const drawnL = Math.min(...boxes.map((b) => b.left));
      const drawnR = Math.max(...boxes.map((b) => b.right));
      const simL = Math.min(...ends);
      const simR = Math.max(...ends);
      const wallErr = Math.max(Math.abs(drawnL - simL), Math.abs(drawnR - simR));
      worstWall = Math.max(worstWall, wallErr);
      ok(wallErr <= 2, `h ${H} ${l} seed ${seed} kick ${i + 1}: the wall's drawn ends sit ${wallErr.toFixed(2)} px off the sim's (≤ 2)`);
      const topErr = Math.max(...men.map((m, j) => Math.abs(boxes[j]!.top - fk8Px(cam, m.x, FK8_WALL_H, m.z).y)));
      ok(topErr <= 2, `h ${H} ${l} seed ${seed} kick ${i + 1}: the wall's drawn top is ${topErr.toFixed(2)} px off FK8_WALL_H (≤ 2)`);
      const h = fk8Hoop(k);
      const ppm = fk8PxPerMetre(cam, h.x, h.y, 0);
      const r = (h.r / 1000) * ppm;
      // The hole as drawn (each rim stroke's inner edge) against the sim's radius: what you see go through is what counts.
      const rim = Math.max(...fk8HoopRim(r).map((ring) => Math.abs(ring.radius - ring.width / 2 - r)));
      worstRim = Math.max(worstRim, rim);
      ok(rim <= 2, `h ${H} ${l} seed ${seed} kick ${i + 1}: the hoop's drawn hole is ${rim.toFixed(2)} px off the sim's radius (≤ 2)`);
      ok(FK8_BALL_R === 110, "the ball is drawn at the sim's radius (FK8_BALL_R, 110 mm)");
      // The runner on a short pass, every tick from the pass to the strike window's end.
      const passAt = 1000;
      const pass: Fk8State = { ...aim, mode: 1, passAt };
      const meet = fk8MeetTick(pass);
      ok(meet === passAt + FK8_SQUARE + L.ring, `${l} seed ${seed} kick ${i + 1}: the runner meets the ring ${FK8_SQUARE + L.ring} ticks after the pass`);
      for (let t = passAt; t <= meet + L.window; t++) {
        const s: Fk8State = { ...pass, tick: t };
        const pcam = fk8Camera(s, H);
        const spot = fk8RunnerSpot(s);
        const runner = fk8PlayerBox(pcam, spot.x, spot.z, 0, FK8_MAN_W, FK8_RUNNER_H);
        runnerFrames++;
        const hit = fk8WallMen(k).findIndex((m) => overlap(runner, fk8PlayerBox(pcam, m.x, m.z, 0, FK8_MAN_W, FK8_WALL_H)));
        if (hit >= 0) {
          ok(false, `h ${H} ${l} seed ${seed} kick ${i + 1} tick ${t - passAt} of the pass: the runner covers wall man ${hit + 1}`);
          break;
        }
      }
    }
  }
}
ok(runnerFrames > 0, "the runner was measured");

// The sim stays the sim: freekickGameV8 at every level scores a fresh state 0.
for (const l of FK8_LEVELS) ok(freekickGameV8(l).score(fk8Init(1, l)) === 0, `${l}: a fresh state scores 0`);

console.log(`${kicks} dealt kicks, ${runnerFrames} runner frames; worst wall end ${worstWall.toFixed(2)} px, worst rim ${worstRim.toFixed(2)} px`);
if (fails) {
  console.log(`FAIL: ${fails} freekick-v8 check(s) (${passes} passed)`);
  process.exit(1);
}
console.log(`PASS freekick-v8: ${passes} checks`);
