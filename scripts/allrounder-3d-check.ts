/**
 * All-Rounder's picture against its sim (rounderRev 1, Sports, 2 Jan 2027; no browser). The 3D view and its flat stand-in both
 * draw what `arPicture` says through `arCamera`, so this reads those two and compares them with the numbers the sim scores by, at
 * the play areas of a 375 x 667, a 390 x 844 and a 390 x 831 screen, and on a wide desktop one. Everything is within 2 px:
 *
 *  1. Sprint: the light due is under his boot on the tick it is due, and the finish line is where the clock stops.
 *  2. Long jump: each gold stretch is gold under his toes exactly while holding pays; the red line is where a foul starts; the
 *     ruler's mark is where he lands.
 *  3. High jump: the line on the ground is the light's own path; the bar is at the height being jumped, and he clears it in the
 *     picture exactly when the sim says he did.
 *  4. Hammer: the ball and the gold stand at the sim's own angles, so a release that looks in the gold is in it.
 *  5. Pole vault: the pole's tip reaches the box on the tick the plant is due, and the bar is at its height.
 *  6. What the thumb follows is where it is drawn: a place of the thumb's own world is the same place on every screen.
 *  7. Drawing reads the sim and never writes to it, and two drawings of one state are the same.
 *
 *   bun scripts/allrounder-3d-check.ts
 */
import { AR_DO, AR_H, AR_HAMMER, AR_HIGH, AR_HJ_RUN, AR_LAG, AR_LONG, AR_PH, AR_SPRINT, AR_TRACK, AR_VAULT, AR_W, arEvent, arGoldHalf, arLight, arOnGold, arThrow, rounderAdvance, rounderInit, type ArState } from "../src/lib/arcade/allrounder";
import { arCamera, arFit, arPicture, arSpot, BALL_R, BOX_Y, HAMMER_SHOT, highShot, LINE_Y, LONG_X, RING, SPRINT_X, toScene, type P3, type Shot } from "../src/lib/arcade/allrounder.picture";
import { allrounderDealSeed } from "../src/lib/duel/allrounderDeal.server";
import type { CanvasSize } from "../src/lib/arcade/engine";
import { LEVELS } from "../src/lib/levels/levels";
import { project } from "../src/lib/three/projection";
import { player } from "./allrounder-players";

const TOL = 2;
const SIZES: readonly CanvasSize[] = [{ width: 375, height: 615 }, { width: 390, height: 792 }, { width: 390, height: 779 }, { width: 960, height: 740 }];
/** His toes ahead of the middle of him (the picture's own TOE). */
const TOE = 0.3;
const on = (shot: Shot, p: P3, size: CanvasSize) => project(arCamera(shot, size), toScene(p));
const apart = (shot: Shot, a: P3, b: P3): number => Math.max(...SIZES.map((size) => Math.hypot(on(shot, a, size).x - on(shot, b, size).x, on(shot, a, size).y - on(shot, b, size).y)));

const worst: Record<string, { px: number; n: number; where: string }> = {};
const note = (what: string, px: number, where: string): void => {
  const w = (worst[what] ??= { px: 0, n: 0, where: "" });
  w.n++;
  if (!(px <= w.px)) Object.assign(w, { px, where });
};
const wrong: string[] = [];
const say = (fine: boolean, line: string): void => void (fine || wrong.length > 12 || wrong.push(line));

let states = 0;
const cleared = { over: 0, under: 0 };
function look(s: ArState, where: string, was: ArState | null): void {
  const before = JSON.stringify(s);
  const p = arPicture(s);
  states++;
  say(JSON.stringify(s) === before, `${where}: drawing wrote to the state`);
  if (states % 60 === 0) say(JSON.stringify(arPicture(s)) === JSON.stringify(p), `${where}: two drawings of one state differ`);
  if (s.ph !== AR_PH.play) return;
  const ev = arEvent(s);
  if (ev === AR_SPRINT && s.act === AR_DO.run) {
    if (s.k === s.beatT && s.beat < s.deal.nomAt.length - 1 && p.lamps.length) {
      const due = p.lamps[0]!;
      note("sprint: the light due under his boot", apart(p.shot, [due.x, due.y, 0], [due.x, p.him.at[1] + 0.42, 0]), where);
      say(due.kind === 0, `${where}: the light due is not the gold one`);
    }
    if (was && was.dist < AR_TRACK && s.dist >= AR_TRACK - s.v) note("sprint: the finish line where the clock stops", apart(p.shot, [SPRINT_X, LINE_Y, 0], [SPRINT_X, p.him.at[1] + (AR_TRACK - s.dist) / 100_000, 0]), where);
  }
  if (ev === AR_LONG && s.act === AR_DO.run) {
    const toe = p.him.at[1] + TOE;
    const gold = p.golds.some(([a, b]) => toe >= a - 1e-6 && toe < b - 1e-6);
    say(gold === arOnGold(s.deal.golds[s.no]!, s.k), `${where}: gold under his toes ${gold}, paying ${!gold}`);
  }
  if (ev === AR_LONG && s.act === AR_DO.fly && s.ak === s.flight - 1) {
    // His heels, 0.74 m ahead of the middle of him as he lands, and the mark the ruler shows in the payoff.
    const down = arPicture({ ...s, ak: s.flight });
    const shown = arPicture({ ...s, ph: AR_PH.show, k: 1, ok: 1 }).last!;
    note("long jump: the ruler's mark where his heels land", apart(down.shot, [LONG_X, down.him.at[1] + 0.74, 0], [LONG_X, shown, 0]), where);
  }
  if (ev === AR_HIGH && p.path) {
    const k = Math.min(AR_HJ_RUN, s.act === AR_DO.set ? 0 : s.ak);
    const n = Math.round(k / 6);
    const l = arLight(s, n * 6);
    for (const size of SIZES) {
      const at = on(highShot(s.deal.side), p.path[n]!, size);
      const f = arFit(size);
      note("high jump: the painted line under the light", Math.hypot(at.x - (f.x + (l.x / 16) * f.k), at.y - (f.y + (l.y / 16) * f.k)), where);
    }
    say(Math.abs(p.bar - s.bar / 100) < 1e-9 && p.fallen === 0, `${where}: the bar is drawn at ${p.bar}, jumped at ${s.bar}`);
  }
  if (ev === AR_HAMMER && s.act === AR_DO.spin && p.ball && p.gold) {
    const a = (-s.th * Math.PI * 2) / 65536;
    note("hammer: the ball at the sim's angle", apart(p.shot, p.ball, [RING[0] + BALL_R * Math.cos(a), RING[1] + BALL_R * Math.sin(a), p.ball[2]]), where);
    // The gold's two ends are where a throw stops counting, to one step of the ball's 65536.
    const half = arGoldHalf(s);
    say(p.gold[0] === s.deal.gold - half && p.gold[1] === s.deal.gold + half && arThrow(s.w, half, half) !== null && arThrow(s.w, half + Math.ceil(half / 400), half) === null, `${where}: the gold's ends are not the throw's`);
  }
  if (ev === AR_VAULT) {
    if (s.act === AR_DO.run && s.k === s.box) note("pole vault: the pole's tip in the box as the plant is due", apart(p.shot, [p.pole![0]![0], p.pole![0]![1], 0], [p.pole![0]![0], BOX_Y, 0]), where);
    say(Math.abs(p.bar - s.bar / 100) < 1e-9, `${where}: the bar is drawn at ${p.bar}, vaulted at ${s.bar}`);
  }
}
/** A cleared bar has him over it in the payoff, a lost one has the bar down. */
function landed(s: ArState, where: string): void {
  const ev = arEvent(s);
  if (s.ph !== AR_PH.show || (ev !== AR_HIGH && ev !== AR_VAULT) || s.k !== 30) return;
  const p = arPicture(s);
  if (s.ok) cleared.over++;
  else cleared.under++;
  const through = ev === AR_VAULT && s.energy <= 0;
  say(s.ok ? p.fallen === 0 : p.fallen > 0.9 || through, `${where}: the bar is ${p.fallen ? "down" : "up"} after a jump that ${s.ok ? "cleared" : "missed"}`);
}

for (const level of LEVELS)
  for (let n = 1; n <= 6; n++)
    for (const who of ["perfect", "good", "beginner"] as const) {
      const seed = allrounderDealSeed(n * 7919, level);
      const hand = player(who, n);
      const s = rounderInit(seed, level);
      let was: ArState | null = null;
      while (!s.ended) {
        was = { ...s };
        rounderAdvance(s, hand(s));
        const where = `${level} ${seed} ${who} tick ${s.tick}`;
        look(s, where, was);
        landed(s, where);
      }
    }
// 6. One place, every screen.
for (const size of SIZES) {
  const f = arFit(size);
  const name = `${size.width} x ${size.height}`;
  say(f.x >= -1e-6 && f.y >= -1e-6 && Math.abs(f.y + AR_H * f.k - size.height) < 1e-6, `${name}: part of the thumb's ${AR_W} x ${AR_H} is off the screen`);
  for (const shot of [highShot(1), highShot(-1), HAMMER_SHOT])
    for (const p of [[shot.look[0], shot.look[1], 0], [shot.look[0] + 1, shot.look[1] - 1, 0], [shot.look[0] - 1, shot.look[1] + 1, 2]] as const) {
      const world = arSpot(shot, p);
      const at = on(shot, p, size);
      note("every screen: a place in the picture at the thumb's own place", Math.hypot(at.x - (f.x + world.x * f.k), at.y - (f.y + world.y * f.k)), name);
    }
}
say(AR_LAG === 2, `the thumb is allowed ${AR_LAG} ticks, not 2`);
say(LONG_X < 0, "the runway moved");
say(cleared.over > 40 && cleared.under > 20, `${cleared.over} bars cleared and ${cleared.under} missed: too few to tell`);

let bad = 0;
for (const [what, w] of Object.entries(worst)) {
  const fine = w.px <= TOL && w.n > 0;
  if (!fine) bad++;
  console.log(`${fine ? "PASS" : "FAIL"} ${what}: ${w.n} looked at, worst ${w.px.toFixed(2)} px (allowed ${TOL})${fine ? "" : ` at ${w.where}`}`);
}
const wanted = 7;
if (Object.keys(worst).length !== wanted) {
  bad++;
  console.log(`FAIL ${Object.keys(worst).length} measures taken, want ${wanted}`);
}
for (const line of wrong) console.log(`FAIL ${line}`);
if (!wrong.length) console.log(`PASS ${states} states drawn: gold pays exactly where it is gold, a bar stands or falls as the sim says, and nothing wrote to the sim`);
console.log(bad + wrong.length ? `allrounder-3d-check: ${bad + wrong.length} FAILED` : "allrounder-3d-check: all passed");
process.exit(bad + wrong.length ? 1 : 0);
