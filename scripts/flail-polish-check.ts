/**
 * Flail, flailRev 2 (30 Dec 2026; docs/arcade-standard/flail.md "Rev 2").
 *
 *  1. flailRev 1 is untouched: twelve runs recorded on main before flailRev 2 (fixtures/flail-rev1.json) replay to the same score,
 *     parts, tick and state through the server replay.
 *  2. What flailRev 2 adds: the fire holds a moment; a ship wrecked just after it touched costs nothing; your own ball bites only when
 *     it is coming at you; the ship is hit from 2 px inside its hull; longer cover.
 *  3. Rooms and Practice deal flailRev 2, the server grades it on its own stamp, and an unknown stamp is refused.
 *  4. Every dealt seed at every level reaches exactly 200 on flailRev 2 through the server replay: on its first proof where that stands,
 *     else on its own (fixtures/flail-rev2-witness.json.gz, scripts/flail-rev2-witness.ts).
 *  5. A fixed circle still scores little.
 */
import { readFileSync } from "node:fs";
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { ARMOUR, BOSS, DRONE, FLAIL_BALL_R, FLAIL_BLAST_SHIP, FLAIL_BRUSH, FLAIL_EMBER, FLAIL_INV_FAIR, FLAIL_LEVELS, FLAIL_R, FLAIL_REV, FLAIL_REV_DEALT, FLAIL_REV_FAIR, FLAIL_SHIP_HURT_R, FLAIL_SHIP_R, flailChecksum, flailClampTarget, flailCold, flailGameFor, flailHot, flailInit, flailStep, HURT_BALL, HURT_MINE, HURT_TOUCH, MINE, type FlailEnemy, type FlailKind, type FlailState } from "../src/lib/arcade/flail";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { setDealPin } from "../src/lib/duel/dealEra";
import { flailDealOf } from "../src/lib/duel/flail";
import { FLAIL_DEALS } from "../src/lib/duel/flailDeal.server";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { flailThroughServer } from "./flail-deal";
import { unpackLog } from "./proved-deal-lib";
import { flailProof } from "./space-runs";

let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string) => {
  checks++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};

/* 1. */
interface Kept { who: string; level: Level; seed: number; log: number[]; score: number; parts: number[]; shields: number; bigs: number; tick: number; checksum: number }
const kept = (JSON.parse(readFileSync(new URL("fixtures/flail-rev1.json", import.meta.url), "utf8")) as { runs: Kept[] }).runs;
ok(kept.length === 12, "flailRev 1: twelve kept runs");
for (const k of kept) {
  const r = flailThroughServer(k.seed, k.level, unpackLog(k.log, ARCADE_INPUT_DRAG)).result;
  ok(!r.flagged && r.score === k.score && r.parts.map((p) => p.points).join() === k.parts.join() && r.shields === k.shields && r.bigs === k.bigs && r.state.tick === k.tick && flailChecksum(r.state) === k.checksum, `flailRev 1: ${k.level} ${k.who} still scores ${k.score} (got ${r.score})`);
}

/* 2. The ship parked at (195, 470), the ball where it is put, only these ships about. */
const ship = (kind: FlailKind, x: number, y: number, over: Partial<FlailEnemy> = {}): FlailEnemy => ({ id: 100 + Math.round(x) + Math.round(y) * 1000, kind, x: x * 256, y: y * 256, vx: 0, vy: 0, hp: kind === BOSS ? 5 : 1, hit: 0, clock: 0, fx: 0, fy: 256, down: 0, pair: 0, ...over });
const scene = (enemies: FlailEnemy[], ball: { x: number; y: number; vx?: number; vy?: number }, rev: number = FLAIL_REV_FAIR, over: Partial<FlailState> = {}, level: Level = "normal"): FlailState => ({
  ...flailInit(1, level, rev), acted: 1, tick: 500, wave: 0, waveTick: 100, come: 99, bx: ball.x * 256, by: ball.y * 256, bvx: ball.vx ?? 0, bvy: ball.vy ?? 0, enemies: [...enemies, ship(DRONE, -4000, -4000)], ...over,
});
const steps = (s: FlailState, n: number): FlailState => {
  for (let i = 0; i < n && !s.ended; i++) s = flailStep(s, null);
  return s;
};
const lv = FLAIL_LEVELS.normal;
const hot = lv.hot + 300;
const said = (s: FlailState, k: string) => s.events.some((e) => e.k === k);
{
  const near = { x: 255, y: 470 };
  const plate = () => ship(ARMOUR, near.x + FLAIL_R[ARMOUR] + FLAIL_BALL_R - 2, near.y);
  const slow = { ...near, vx: lv.hot - 150 };
  ok(flailStep(scene([plate()], slow, FLAIL_REV_FAIR, { ember: 3 }), null).killed === 1, "the fire holds: armour still breaks a moment after the ball drops under its heat");
  ok(flailStep(scene([plate()], slow), null).killed === 0, "(not on a ball that was not burning)");
  ok(steps(scene([], { x: 195, y: 520, vx: hot }, FLAIL_REV), 3).ember === 0, "(flailRev 1 never holds it)");
  let s = flailStep(scene([], { x: 195, y: 520, vx: hot }), null);
  ok(s.ember === FLAIL_EMBER && flailHot(s), "a burning ball holds its fire full");
  s = { ...s, bvx: 0, bvy: 0 };
  ok(flailHot(steps(s, FLAIL_EMBER - 1)) && !flailHot(steps(s, FLAIL_EMBER)), `and is out ${FLAIL_EMBER} ticks after`);
  const off = flailStep(scene([ship(BOSS, near.x + FLAIL_R[BOSS] + FLAIL_BALL_R - 2, near.y, { fx: -256, fy: 0 })], { ...near, vx: hot }, FLAIL_REV_FAIR, { ember: 5 }, "hard"), null);
  ok(off.ember === 0 || off.speed >= FLAIL_LEVELS.hard.hot, "a plate knocks the fire out");
  const cold = flailStep(scene([], { x: 195, y: 520, vx: hot }, FLAIL_REV_FAIR, { ember: 5, wind: lv.turns * 65536 + 9000 }), null);
  ok(flailCold(cold) && cold.ember === 0 && !flailHot(cold), "a cold ball holds none");
}
{
  const at = (d: number) => ship(DRONE, 195 + d, 470);
  const far = { x: 195, y: 550 };
  const touch = flailStep(scene([at(20)], far), null);
  ok(touch.shields === lv.shields && said(touch, "brush"), "a touch costs nothing yet");
  const paid = steps(touch, FLAIL_BRUSH);
  ok(paid.shields === lv.shields - 1 && paid.cause === HURT_TOUCH, `and a shield ${FLAIL_BRUSH} ticks on`);
  ok(paid.inv > 80 && steps(paid, 60).shields === lv.shields - 1 && FLAIL_INV_FAIR === 100, "with longer cover after it");
  // The ball comes through the ship that has just touched.
  const by = touch.enemies.find((e) => e.id === touch.brush)!;
  const saved = steps({ ...touch, bx: by.x + 10 * 256, by: by.y, bvx: 1200, bvy: 0 }, FLAIL_BRUSH + 2);
  ok(saved.shields === lv.shields && saved.killed === 1 && said(saved, "save"), "wreck what touched you in time and the shield is saved");
  ok(flailStep(scene([at(20)], far, FLAIL_REV), null).shields === lv.shields - 1, "(on flailRev 1 it is gone at once)");
  const graze = FLAIL_R[DRONE] + FLAIL_SHIP_R - 1;
  ok(!said(flailStep(scene([{ ...at(graze), hit: 30 }], far, FLAIL_REV_FAIR), null), "brush") && FLAIL_SHIP_R - FLAIL_SHIP_HURT_R <= 2, "the ship is hit from 2 px inside its hull, no more than the drawing allows");
}
{
  const ball = (x: number, vx: number, vy: number, rev = FLAIL_REV_FAIR) => flailStep(scene([], { x, y: 470, vx, vy }, rev), null);
  ok(ball(195 + 34, -hot, 0).shields === lv.shields - 1 && ball(195 + 34, -hot, 0).cause === HURT_BALL, "your own ball, burning and coming at you, costs a shield");
  ok(ball(195 + 16, hot, 0).shields === lv.shields && ball(195 + 16, hot, 0, FLAIL_REV).shields === lv.shields - 1, "on its way out it does not (on flailRev 1 it did)");
  ok(ball(195 + 26, 0, hot).shields === lv.shields, "nor does one brushing past");
  const mine = flailStep(scene([ship(MINE, 195 + 20, 470)], { x: 195, y: 550 }), null);
  ok(mine.shields === lv.shields - 1 && mine.cause === HURT_MINE && FLAIL_BLAST_SHIP === 62, "a mine still takes its shield at once, from as far as it did");
}

/* 3. */
// flailRev 3 (1 Jan 2027) is dealt now (flail-throw-check): flailRev 2 is what was dealt before it, behind flailPreThrow.
ok(FLAIL_REV_DEALT === 3 && LIVE_BANDS.flail.rev === 3 && LIVE_BANDS.flail.std!.rev === 3, "flailRev 3 is the stamp dealt and the live score's");
const wasPinned = setDealPin("flailPreThrow", true);
for (const level of LEVELS) {
  const p = generatePuzzle("flail", { bankSeed: 11, ...(level === "normal" ? {} : { level }) } as never) as unknown as { seed: number; flailRev: number };
  ok(p.flailRev === 2 && FLAIL_DEALS[level].includes(p.seed) && flailDealOf(p) !== null, `${level}: generatePuzzle dealt flailRev 2 on a proved seed`);
}
setDealPin("flailPreThrow", wasPinned);
ok(flailDealOf({ type: "flail", seed: 1, flailRev: 1 }) !== null && flailDealOf({ type: "flail", seed: 1, flailRev: 4 }) === null && flailDealOf({ type: "flail", seed: 1 }) === null, "a flailRev 1 round is still read, an unknown stamp is not");
for (const k of kept.filter((r) => r.level === "normal")) {
  const log = unpackLog(k.log, ARCADE_INPUT_DRAG);
  for (const rev of [1, 2]) {
    const run = flailThroughServer(k.seed, "normal", log, rev);
    ok(!run.result.flagged && gradeAnswer({ type: "flail", seed: k.seed, flailRev: rev } as never, run.raw, 0).score === run.result.score && (rev > 1 || run.result.score === k.score), `the server grades ${k.who}'s log on flailRev ${rev}'s own rules (${run.result.score})`);
  }
}

/* 4. */
for (const level of LEVELS) {
  let proved = 0;
  for (const seed of FLAIL_DEALS[level]) {
    const r = flailThroughServer(seed, level, flailProof(seed, level, FLAIL_REV_FAIR), FLAIL_REV_FAIR).result;
    if (r.score === 200 && !r.flagged) proved++;
    else console.log(`  ${level} ${seed}: ${r.score}`);
  }
  ok(proved === 120 && FLAIL_DEALS[level].length === 120, `${level}: ${proved} of ${FLAIL_DEALS[level].length} dealt seeds reach 200 on flailRev 2 through the server replay`);
  console.log(`  ${level}: ${proved} of ${FLAIL_DEALS[level].length} dealt seeds at 200 on flailRev 2`);
}

/* 5. The limit is flail-check's own, measured the same way. */
for (const level of LEVELS) {
  const game = flailGameFor(level, FLAIL_REV_FAIR);
  let best = 0;
  for (const r of [25, 45, 65, 90, 120])
    for (const rate of [0.08, 0.12, 0.15, 0.18, 0.24]) {
      const got = FLAIL_DEALS[level].slice(0, 3).map((seed) => {
        let s = game.init(seed);
        for (let a = rate; !s.ended; a += rate) {
          const t = flailClampTarget(Math.round(195 + Math.cos(a) * r), Math.round(400 + Math.sin(a) * r));
          s = game.step(s, { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: t.x, b: t.y, c: 0, d: 0 });
        }
        return game.score(s);
      });
      best = Math.max(best, got.reduce((a, b) => a + b, 0) / got.length);
    }
  ok(best <= 60, `lazy ${level}: the best fixed circle averages ${best.toFixed(0)} of 200 on flailRev 2, at most 60`);
  console.log(`  ${level}: the best fixed circle averages ${best.toFixed(0)}`);
}
console.log(`${failures.length ? "FAIL" : "PASS"} flail-polish-check: ${failures.length ? `${failures.length} of ${checks} failed` : `${checks} checks`}`);
process.exit(failures.length ? 1 : 0);
