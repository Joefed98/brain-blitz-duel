/**
 * pinball12-check (no browser, about 45 s): Pinball pinRev 12, the taller table (docs/gameplay/games/pinball.md,
 * docs/arcade-standard/pinball.md "pinRev 12"). pinRev 11's rules are pinball11-check's; this proves the table.
 *
 *  1. The deal: rooms deal pinRev 12 on its proved list; the pins deal the older stamps.
 *  2. The table: 390 x 776, every part pinRev 11's own, each group moved whole, most of the length in the middle.
 *  3. The physics: a launch climbs tick for tick as it did, and a ball over the flippers plays tick for tick as it did.
 *  4. Every dealt seed at every level: the witness scores 200 through the server's grade, inside human input limits.
 *  5. The calls on this table: launches, a ball save, a drain, the endings, no input.
 *  6. pinRev 1 to 11 replay as recorded before this stamp (pinball12-legacy.ts), and every pinRev 11 proof run still scores 200.
 *  7. The drawing: at its own size on a 390 x 844 phone, the eight objectives lit inside the table and nothing over it.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas } from "./retro-render-lib";
import { PIN_INPUT_FLIPPERS, PIN_REV_CALLS, PIN_REV_TALL, PIN_SLING, PIN_TARGET, pinRunTicksFor } from "../src/lib/arcade/pinball";
import { P12_TABLE, P4_AUTO_LAUNCH, P4_TABLE, P4_WORLD_W, p4TableOf, pinball11For, pinball12For, pinballStdParts, type P4Table, type Pin4State } from "../src/lib/arcade/pinball4";
import { hudBandFor } from "../src/lib/gameFrame/hudBands";
import { P12_INSERTS, P12_LOWER_SHIFT, P12_MIDDLE_SHIFT, P12_RAMP_SHIFT, P12_TOP_SHIFT, P12_WORLD_H } from "../src/lib/arcade/pinballTallTuning";
import { PIN_CALL_STD, PIN_CALL_STD_V12, pinCallDone, pinCallInit } from "../src/lib/arcade/pinballCalls";
import { PIN_CALL_LEVELS } from "../src/lib/arcade/pinballCallTuning";
import { pinballArtGameForAny, pinballWorldHFor, tableView } from "../src/lib/arcade/pinball4.renderer";
import { decodePinballRun } from "../src/lib/duel/pinball";
import { PINBALL_TALL_DEALS } from "../src/lib/duel/pinballTallDeals.server";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PinballPuzzleData } from "../src/lib/duel/types";
import { dealAt } from "./level-tune";
import { dealSource, LEVELS, PINBALL12_DEAL, readWins, SPARE_S } from "./pinball12-deal";
import { readWins as readCallWins } from "./pinball11-deal";
import { legacy, PINBALL12_LEGACY } from "./pinball12-legacy";
import { HOLD, MOVE, pinRunOf, REACT, served } from "./pinball11-player";

const FP = 256;
const wins = readWins();
const flip = (t: number, a: number) => ({ t, k: PIN_INPUT_FLIPPERS, a, b: 0, c: 0, d: 0 });

/* 1. The deal. */
assert.equal(readFileSync(PINBALL12_DEAL, "utf8"), dealSource(wins), "the deal is what its witnesses build");
for (const level of LEVELS) {
  const puzzle = withDealOptions({ pins: ["pinballPrePlunger"] }, () => dealAt("pinball", level, 11)) as PinballPuzzleData;
  assert.equal(puzzle.pinRev, PIN_REV_TALL);
  assert(PINBALL_TALL_DEALS[level].includes(puzzle.seed) && new Set(PINBALL_TALL_DEALS[level]).size === wins[level].length && wins[level].length >= 60);
  for (const [pin, rev] of [["pinballPreTall", 11], ["pinballPreCalls", 10], ["pinballPreOvercharge", 9], ["pinballPreLadder", 8], ["preRetro", 6]] as [DealPin, number][])
    assert.equal((withDealOptions({ pins: [pin] }, () => dealAt("pinball", level, 11)) as PinballPuzzleData).pinRev, rev, pin);
}
assert.equal(pinRunTicksFor(PIN_REV_TALL), pinRunTicksFor(PIN_REV_CALLS));
assert.deepEqual(PIN_CALL_STD_V12.parts, PIN_CALL_STD.parts, "the scoring is pinRev 11's");
console.log("PASS deal: pinRev 12 on its proved list, older stamps under their pins");

/* 2. The table. */
const [old, tall] = [P4_TABLE, P12_TABLE];
assert.equal(old.h, 820);
assert.equal(tall.h, 776);
assert.equal(P12_WORLD_H, tall.h);
assert.equal(hudBandFor("pinball"), undefined, "a computer cuts nothing off the top: the table starts at the world's top");
assert.equal(pinballWorldHFor(PIN_REV_TALL), tall.h);
assert.equal(pinballWorldHFor(PIN_REV_CALLS), old.h);
assert.equal(old.segs.length, tall.segs.length);
old.segs.forEach((a, i) => {
  const b = tall.segs[i]!;
  assert.deepEqual([b.a[0], b.b[0], b.r, b.kind, b.id], [a.a[0], a.b[0], a.r, a.kind, a.id], `segment ${i}: the same part at the same place across`);
  if (a.kind === PIN_TARGET) assert.deepEqual([b.a[1] - a.a[1], b.b[1] - a.b[1]], [P12_MIDDLE_SHIFT, P12_MIDDLE_SHIFT]);
  if (a.kind === PIN_SLING) assert.deepEqual([b.a[1] - a.a[1], b.b[1] - a.b[1]], [P12_LOWER_SHIFT, P12_LOWER_SHIFT]);
});
assert(tall.bumpers.every(([x, y], i) => x === old.bumpers[i]![0] && y === old.bumpers[i]![1] + P12_MIDDLE_SHIFT));
assert.equal(tall.archCy - old.archCy, P12_TOP_SHIFT, "the arch is moved, never stretched");
assert.equal(tall.rampY - old.rampY, P12_RAMP_SHIFT);
const flippers = (t: P4Table) => t.pivots[0]![1];
const open = (t: P4Table) => t.sling[0]![1] - t.targetY;
const length = (t: P4Table) => flippers(t) - t.archCy;
const middle = open(tall) - open(old);
const gained = length(tall) - length(old);
assert(gained > 0 && middle > gained, `the playfield is longer (${gained}) and its middle more so (${middle})`);
assert(flippers(tall) - tall.targetY > flippers(old) - old.targetY && flippers(tall) - tall.rampY > flippers(old) - old.rampY, "every shot from the flippers is longer");
for (const level of LEVELS) {
  const s = pinball12For(level).init(1) as Pin4State;
  const len = s.lv!.flipLen ?? 56;
  // A resting bat hangs 30 degrees down; its tip's round end is inside the table.
  assert(flippers(tall) + len / 2 + 6 < tall.h, `${level}: the bats rest above the table's foot`);
  assert(p4TableOf(s) === tall && p4TableOf(pinball11For(level).init(1) as Pin4State) === old);
}
console.log(`PASS table: 390 x ${tall.h}; flippers to drops ${flippers(old) - old.targetY} -> ${flippers(tall) - tall.targetY}, to the ramp mouths ${flippers(old) - old.rampY} -> ${flippers(tall) - tall.rampY}, drops to slingshots ${open(old)} -> ${open(tall)}`);

/* 3. The physics. */
let compared = 0;
for (const level of LEVELS) {
  const games = [pinball11For(level), pinball12For(level)] as const;
  // A launch, from the meter to the rail, at every fourth tick of the meter.
  for (let hold = 1; hold < 60; hold += 4) {
    const [a, b] = games.map((g) => {
      let s = g.init(5) as Pin4State;
      const t = p4TableOf(s);
      while (s.charge < hold) s = g.step(s, null) as Pin4State;
      s = g.step(s, flip(s.tick + 1, 1)) as Pin4State;
      const path: number[] = [];
      while (!s.ride && path.length < 200 && s.y < (t.laneY + 1) * FP) {
        path.push(s.y - t.laneY * FP, s.vy, s.power);
        s = g.step(s, null) as Pin4State;
      }
      return path;
    });
    assert.deepEqual(a, b, `${level}: a launch at ${hold}`);
    compared += a!.length;
  }
  // A ball set down over the flippers, with flips, until it leaves the lower table or drains.
  for (let k = 0; k < 60; k++) {
    const [a, b] = games.map((g) => {
      let s = g.init(5) as Pin4State;
      const t = p4TableOf(s);
      const top = t.sling[0]![1] + 12;
      s = { ...s, live: 1, wait: 0, launched: 1, launchTick: -9999, x: (64 + 4 * k) * FP, y: top * FP + 7 * k, vx: ((k * 397) % 1400) - 700, vy: 200 + ((k * 211) % 1500) } as Pin4State;
      const path: number[] = [];
      while (!s.lost && path.length < 900 && s.y >= top * FP && s.y <= (t.pivots[0]![1] + 44) * FP) {
        path.push(s.x, s.y - t.pivots[0]![1] * FP, s.vx, s.vy, s.flips[0]!, s.flips[1]!, s.slings);
        const at = (s.tick + 1) % 23;
        s = g.step(s, at === 0 ? flip(s.tick + 1, 1 + (k % 3)) : at === 9 ? flip(s.tick + 1, 0) : null) as Pin4State;
      }
      return path;
    });
    assert.deepEqual(a, b, `${level}: ball ${k} over the flippers`);
    compared += a!.length;
  }
}
assert(compared > 20_000, `${compared} figures compared`);
console.log(`PASS physics: launches, flippers and slingshots move the ball exactly as pinRev 11's (${compared} figures)`);

/* 4. Every seed's witness. */
assert(REACT * 1000 >= 250 * 60 && MOVE * 1000 >= 150 * 60, "the planner keeps the human limits");
for (const level of LEVELS) {
  const base = withDealOptions({ pins: ["pinballPrePlunger"] }, () => dealAt("pinball", level, 0)) as PinballPuzzleData;
  const game = pinball12For(level);
  let slowest = 0;
  for (const { seed, raw } of wins[level]) {
    const tag = `${level} ${seed}`;
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    const x = g.extra!;
    assert(g.score === 200 && g.isCorrect && x["flagged"] === false, `${tag}: ${g.score}`);
    const reveal = x["reveal"] as { lines: string[]; outcome: string };
    assert(reveal.outcome === "finish" && /Total → 200\b/.test(reveal.lines.at(-1)!), `${tag}: results ${JSON.stringify(reveal)}`);
    slowest = Math.max(slowest, Number(x["endedSeconds"]));
    const byTick = new Map(decodePinballRun(raw).events.map((e) => [e.t, e]));
    let s = game.init(seed) as Pin4State;
    const lastPress = [-99, -99];
    while (!game.isOver(s)) {
      const n = game.step(s, byTick.get(s.tick + 1) ?? null) as Pin4State;
      const pressed = n.held & ~s.held;
      for (const side of [0, 1]) {
        if ((pressed >> side) & 1) {
          assert(n.tick - lastPress[side]! >= MOVE, `${tag}: one thumb pressed twice in ${n.tick - lastPress[side]!} ticks`);
          lastPress[side] = n.tick;
        }
        if (((s.held & ~n.held) >> side) & 1) assert(n.tick - lastPress[side]! >= Math.min(HOLD, 5), `${tag}: a press of ${n.tick - lastPress[side]!} ticks`);
      }
      s = n;
    }
    const c = s.call!;
    assert(s.endedTick < 90 * 60 && pinCallDone(s) && c.called >= 3 && c.lr >= 1 && c.rl >= 1 && s.multiballs >= 1 && s.jackpots >= 3 && s.tall === 1);
    assert.equal(pinballStdParts(s)!.reduce((a, p) => a + p.points, 0), 200);
  }
  assert(slowest <= 90 - SPARE_S + 0.05, `${level}: ${slowest}`);
  console.log(`PASS ${level}: ${wins[level].length} of ${wins[level].length} dealt seeds score 200 through the server; slowest ${slowest.toFixed(1)} s`);
}

/* 5. The calls on this table. */
for (const level of LEVELS) {
  const lv = PIN_CALL_LEVELS[level];
  const game = pinball12For(level);
  const seed = wins[level][0]!.seed;
  const step = (s: Pin4State, a?: number) => game.step(s, a === undefined ? null : flip(s.tick + 1, a)) as Pin4State;
  const run = (s: Pin4State, n: number) => { for (let i = 0; i < n; i++) s = step(s); return s; };
  let ready = game.init(seed) as Pin4State;
  while (ready.charge < 5) ready = step(ready);
  assert.deepEqual([step(ready, 1).call!.lit, step(ready, 2).call!.lit, step(ready, 3).call!.lit, run(ready, P4_AUTO_LAUNCH + 1).call!.lit], [1, 2, 0, 0]);
  const flying = step(ready, 1);
  const gone = (s: Pin4State, over: Partial<Pin4State>) => step({ ...s, y: (tall.h + 40) * FP, ride: 0, call: { ...s.call!, lit: 2, last: 1, clock: 200 }, ...over } as Pin4State);
  const waiting = [367 * FP, tall.laneY * FP];
  if (lv.saveS > 0) {
    const saved = gone(flying, {});
    assert(saved.lost === 0 && saved.ballSaves === 1 && saved.call!.lit === 2 && saved.call!.last === 1, "a ball save keeps the sequence");
    assert.deepEqual([saved.x, saved.y], waiting, "and puts the ball back on this table's plunger");
  }
  const lost = gone(flying, { launchTick: flying.tick - 11 * 60 });
  assert(lost.lost === 1 && lost.call!.lit === 0 && lost.call!.last === 0, "a drain ends the sequence");
  assert.deepEqual([lost.x, lost.y], waiting);
  // The foot of the table is where the ball is lost, not the old one's.
  assert.equal(step({ ...flying, x: 181 * FP, y: (tall.h + 9) * FP, vx: 0, vy: 0, ride: 0, launchTick: -9999 } as Pin4State).lost, 1);
  assert.equal(step({ ...flying, x: 181 * FP, y: (tall.h - 4) * FP, vy: 0, ride: 0, launchTick: -9999 } as Pin4State).lost, 0);
  const full = { ...flying, acted: 1, bumps: 9999, slings: 9999, spins: 9999, laneSets: 1, skills: 3, multiballs: 1, jackpots: 3, call: { ...pinCallInit(), called: 3, lr: 1, rl: 1, drops: 15 } } as Pin4State;
  assert(game.score(full) === 200 && game.isOver(step(full)), "200 ends the run");
  assert(game.isOver(gone(flying, { lost: lv.balls - 1, launchTick: flying.tick - 11 * 60 })), "the last ball ends it");
  assert(game.isOver(step({ ...flying, tick: 90 * 60 - 1 } as Pin4State)), "90 seconds end it");
  const idle = served(seed, level, pinRunOf(seed, level, [], PIN_REV_TALL).raw, PIN_REV_TALL);
  assert(idle.score === 0 && !idle.flagged, `no input scores 0 (${idle.score})`);
}
console.log("PASS rules: launches, a ball save, drains and the endings on the taller table, at every level");

/* 6. The older stamps. */
const before = JSON.parse(readFileSync(PINBALL12_LEGACY, "utf8")) as Record<string, string>;
assert.deepEqual(legacy(), before, "every older stamp replays as recorded before pinRev 12");
let kept = 0;
for (const level of LEVELS) {
  const base = withDealOptions({ pins: ["pinballPreTall"] }, () => dealAt("pinball", level, 0)) as PinballPuzzleData;
  assert.equal(base.pinRev, PIN_REV_CALLS);
  for (const { seed, raw } of readCallWins()[level]) {
    // The run carries the checkpoints it was played with: the server flags a replay that leaves them.
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    assert(g.score === 200 && g.extra!["flagged"] === false, `pinRev 11 ${level} ${seed}: ${g.score}`);
    kept++;
  }
}
console.log(`PASS older stamps: ${Object.keys(before).length} runs on pinRev 1 to 11 replay and score as recorded before pinRev 12; ${kept} pinRev 11 proof runs still score 200`);

/* 7. The drawing. */
{
  const { y } = tableView(tall.h, tall);
  for (let v = 0; v <= tall.h; v++) assert(Math.abs(y(v) - v) < 1e-6, "drawn at its own size on a 390 x 844 phone: art and collisions are the same pixels");
}
const LABELS = ["TABLE", "DROP", "COMBO", "JOULZ", "CALL", "SKILL", "MULTI", "JACK"];
// The box at 375 x 667, 390 x 844 and 430 x 932.
for (const [width, height] of [[375, 599], [390, 776], [430, 864]] as const) {
  const unit = width / P4_WORLD_W;
  const { y } = tableView(height / unit, tall);
  const inside = { top: y(tall.targetY + 8) * unit, bottom: y(tall.sling[0]![1]) * unit, left: 51 * unit, right: 349 * unit };
  for (const level of LEVELS) {
    const game = pinballArtGameForAny(PIN_REV_TALL, level);
    const w = wins[level][0]!;
    const byTick = new Map(decodePinballRun(w.raw).events.map((e) => [e.t, e]));
    const ctx = createCanvas(width, height).getContext("2d") as unknown as CanvasRenderingContext2D;
    const texts: { text: string; x: number; y: number }[] = [];
    const fillText = ctx.fillText.bind(ctx);
    ctx.fillText = ((text: string, tx: number, ty: number) => {
      const m = ctx.getTransform();
      texts.push({ text, x: m.a * tx + m.e, y: m.d * ty + m.f });
      fillText(text, tx, ty);
    }) as typeof ctx.fillText;
    let s = game.init(w.seed);
    let draws = 0;
    while (!game.isOver(s)) {
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
      if (s.tick % 60) continue;
      const kept = JSON.stringify(s);
      texts.length = 0;
      game.draw!(ctx, s, { width, height });
      assert.equal(JSON.stringify(s), kept, "drawing changes nothing");
      for (const label of LABELS) {
        const spots = texts.filter((t) => t.text === label && t.y > inside.top && t.y < inside.bottom && t.x > inside.left && t.x < inside.right);
        assert.equal(spots.length, 1, `${width}: ${label} is lit once in the open middle`);
      }
      // The chips' rows were the top 58 px: only the table is there now.
      assert(!texts.some((t) => t.y < 58 * unit * (height / unit / tall.h) && LABELS.includes(t.text)), `${width}: no objective above the table`);
      draws++;
    }
    assert(draws > 30);
  }
  // The rows clear the drops above and the slingshots below, and each other.
  const h = Math.min(P12_INSERTS.h, y(P12_INSERTS.y[1]) - y(P12_INSERTS.y[0]) - 3);
  assert(h >= 26 && (y(P12_INSERTS.y[0]) - h / 2) * unit >= inside.top - 0.5 && (y(P12_INSERTS.y[1]) + h / 2) * unit < inside.bottom, `${width}: the inserts fit (${h.toFixed(1)} high)`);
  const { x, pitch, w } = P12_INSERTS;
  assert(x - w / 2 > 51 && x + 3 * pitch + w / 2 < 349 && pitch >= w);
}
console.log("PASS drawing: no state changed; eight inserts inside the table at 375 x 667, 390 x 844 and 430 x 932, nothing over its top");
console.log("pinball12-check passed");
