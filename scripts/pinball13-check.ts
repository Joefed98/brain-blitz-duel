/**
 * pinball13-check (no browser, about 45 s): Pinball pinRev 13, the plunger (docs/gameplay/games/pinball.md,
 * docs/arcade-standard/pinball.md "pinRev 13"). The rules are pinball11-check's and the table pinball12-check's; this
 * proves the launch.
 *
 *  1. The deal: rooms deal pinRev 13 on its proved list; the pins deal the older stamps.
 *  2. The touch: how far a thumb goes is the power, inside the cancel distance nothing launches, a touch the phone takes
 *     away springs back, the half it lands on is the one that counts, one event a tick, and the keys.
 *  3. The launch: only a pull let go launches; every power flies tick for tick as pinRev 12's; nothing launches by itself.
 *  4. Naming the ramp: by half, both halves name none, a kept sequence goes on, and the first flips do not cancel it.
 *  5. While a ball waits a flipper can be let go but not raised, and the letters stay put.
 *  6. Every dealt seed at every level: the witness scores 200 through the server's grade, inside human input limits.
 *  7. pinRev 1 to 12 replay as recorded, drop a plunger event as they always did, and pinRev 12's proof runs score 200.
 *  8. The drawing: the glow and the lamp at once and with no words, the idle twitch, and never a change to the state.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas } from "./retro-render-lib";
import { PIN_CHECKPOINT_INTERVAL, PIN_INPUT_FLIPPERS, PIN_INPUT_PLUNGER, PIN_LEFT, PIN_PULL_MAX, PIN_REV_PLUNGER, PIN_REV_TALL, PIN_RIGHT, pinRunTicksFor } from "../src/lib/arcade/pinball";
import { P12_TABLE, P4_AUTO_LAUNCH, P4_LANE_COUNT, p4LaunchSpeed, p4PlungeLane, p4PowerAt, pinball12For, pinball13For, pinballGameForAny, pinCheckpointAny, pinballStdParts, type Pin4State } from "../src/lib/arcade/pinball4";
import { pinPlungerTracker, pinPullOf } from "../src/lib/arcade/pinballInput";
import { PLUNGER_CANCEL_PX, PLUNGER_PULL_PX, PLUNGER_SINK_PX, PLUNGER_TWITCH } from "../src/lib/arcade/pinballPlungerTuning";
import { PIN_CALL_STD, PIN_CALL_STD_V13, pinCallDone } from "../src/lib/arcade/pinballCalls";
import { pinballArtGameForAny, plungeNames, plungerTwitch } from "../src/lib/arcade/pinball4.renderer";
import { decodePinballRun, encodePinballRun, replayPinballRun } from "../src/lib/duel/pinball";
import { PINBALL_PLUNGER_DEALS } from "../src/lib/duel/pinballPlungerDeals.server";
import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PinballPuzzleData } from "../src/lib/duel/types";
import { dealAt } from "./level-tune";
import { dealSource, LEVELS, PINBALL13_DEAL, readWins, SPARE_S } from "./pinball13-deal";
import { readWins as readTallWins } from "./pinball12-deal";
import { legacy, PINBALL12_LEGACY } from "./pinball12-legacy";
import { MOVE, PULL, pinRunOf, pullOf, REACT, served } from "./pinball11-player";

const FP = 256;
const wins = readWins();
const flip = (t: number, a: number) => ({ t, k: PIN_INPUT_FLIPPERS, a, b: 0, c: 0, d: 0 });
const pulled = (t: number, a: number, b: number, c = 0) => ({ t, k: PIN_INPUT_PLUNGER, a, b, c, d: 0 });

/* 1. The deal (rooms deal pinRev 14 since 2 Jan 2027). */
setDealPin("arcadePreDifficulty", true);
assert.equal(readFileSync(PINBALL13_DEAL, "utf8"), dealSource(wins), "the deal is what its witnesses build");
for (const level of LEVELS) {
  const puzzle = dealAt("pinball", level, 11) as PinballPuzzleData;
  assert.equal(puzzle.pinRev, PIN_REV_PLUNGER);
  assert(PINBALL_PLUNGER_DEALS[level].includes(puzzle.seed) && new Set(PINBALL_PLUNGER_DEALS[level]).size === wins[level].length && wins[level].length >= 60);
  for (const [pin, rev] of [["pinballPrePlunger", 12], ["pinballPreTall", 11], ["pinballPreCalls", 10], ["pinballPreOvercharge", 9], ["pinballPreLadder", 8], ["preRetro", 6]] as [DealPin, number][])
    assert.equal((withDealOptions({ pins: [pin] }, () => dealAt("pinball", level, 11)) as PinballPuzzleData).pinRev, rev, pin);
}
assert.equal(pinRunTicksFor(PIN_REV_PLUNGER), pinRunTicksFor(PIN_REV_TALL));
assert.deepEqual(PIN_CALL_STD_V13.parts, PIN_CALL_STD.parts, "the scoring is pinRev 11's");
console.log("PASS deal: pinRev 13 on its proved list, older stamps under their pins");

/* 2. The touch. */
assert.deepEqual([pinPullOf(-50), pinPullOf(0), pinPullOf(PLUNGER_CANCEL_PX), pinPullOf(PLUNGER_CANCEL_PX + 0.5), pinPullOf(PLUNGER_CANCEL_PX + PLUNGER_PULL_PX), pinPullOf(900)], [0, 0, 0, 1, PIN_PULL_MAX, PIN_PULL_MAX]);
for (let px = 1; px < 200; px++) assert(pinPullOf(px) >= pinPullOf(px - 1), "further is never softer");
{
  // Five lanes, each a fifth of the travel.
  const widths = Array.from({ length: P4_LANE_COUNT }, () => 0);
  for (let i = 0; i < 1000; i++) widths[p4PlungeLane(pinPullOf(PLUNGER_CANCEL_PX + ((i + 0.5) * PLUNGER_PULL_PX) / 1000) - 1)]! += PLUNGER_PULL_PX / 1000;
  assert(widths.every((w) => Math.abs(w - PLUNGER_PULL_PX / P4_LANE_COUNT) <= 2), `lanes ${widths.map((w) => w.toFixed(1))}`);
}
for (const side of [0, 1]) {
  const mask = side ? PIN_RIGHT : PIN_LEFT;
  const t = pinPlungerTracker();
  assert.equal(t.takeTick(), null, "nothing touched, nothing logged");
  t.down(1, side, 400);
  assert.deepEqual(t.takeTick(), { pull: 0, sides: mask, go: 0 }, "a landing is told at once, before any pull");
  assert.equal(t.takeTick(), null, "and only once");
  t.move(1, 400 + PLUNGER_CANCEL_PX + 50);
  const half = t.takeTick()!;
  assert(half.pull === pinPullOf(PLUNGER_CANCEL_PX + 50) && half.sides === mask && half.go === 0);
  // Holding still is not a timer.
  for (let i = 0; i < 500; i++) assert.equal(t.takeTick(), null);
  t.up(1);
  assert.deepEqual(t.takeTick(), { pull: half.pull, sides: mask, go: 1 }, "let go: launched at the pull it had");
  assert.equal(t.takeTick(), null);
  // Slid back inside the cancel distance: nothing launches.
  t.down(2, side, 400);
  t.move(2, 480);
  t.takeTick();
  t.move(2, 400 + PLUNGER_CANCEL_PX);
  t.up(2);
  assert.deepEqual(t.takeTick(), { pull: 0, sides: 0, go: 0 }, "cancelled");
  // The phone takes the touch away at a full pull.
  t.down(3, side, 400);
  t.move(3, 700);
  t.takeTick();
  t.cancel(3);
  assert.deepEqual(t.takeTick(), { pull: 0, sides: 0, go: 0 }, "an interrupted touch springs back");
  // A second thumb on the other half unnames the ramp, lifting it names it again, and it never pulls.
  t.down(4, side, 400);
  t.move(4, 460);
  t.down(5, 1 - side, 100);
  t.move(5, 600);
  assert.deepEqual(t.takeTick(), { pull: pinPullOf(60), sides: 3, go: 0 });
  t.up(5);
  assert.deepEqual(t.takeTick(), { pull: pinPullOf(60), sides: mask, go: 0 });
  t.down(5, 1 - side, 100);
  t.up(4);
  assert.deepEqual(t.takeTick(), { pull: pinPullOf(60), sides: 3, go: 1 });
  t.move(5, 700);
  t.up(5);
  assert.equal(t.takeTick(), null, "the thumb left behind does nothing");
  // The keys: a flipper key alone launches nothing; down puts the pull in the middle of a lane.
  t.keyDown(side);
  t.keyUp(side);
  assert.notEqual(t.takeTick()?.go, 1);
  for (let lane = 1; lane <= P4_LANE_COUNT; lane++) {
    t.clear();
    for (let i = 0; i < lane; i++) t.lane(1);
    t.keyDown(side);
    t.keyUp(side);
    const go = t.takeTick()!;
    assert(go.go === 1 && go.sides === mask && p4PlungeLane(go.pull - 1) === P4_LANE_COUNT - lane, `key lane ${lane}`);
  }
  t.lane(1);
  t.lane(-1);
  t.keyDown(side);
  t.keyUp(side);
  assert.notEqual(t.takeTick()?.go, 1, "up again: nothing pulled");
}
console.log(`PASS touch: ${PLUNGER_PULL_PX} px past ${PLUNGER_CANCEL_PX}, five even lanes; cancel, interruption, two thumbs and keys`);

/* 3 to 5. The launch, the naming and the flippers. */
const [PW, TW] = [pinball13For, pinball12For];
let compared = 0;
for (const level of LEVELS) {
  const game = PW(level);
  const seed = wins[level][0]!.seed;
  const step = (s: Pin4State, e: ReturnType<typeof flip> | null = null) => game.step(s, e) as Pin4State;
  const put = (s: Pin4State, a: number, b: number, c = 0) => step(s, pulled(s.tick + 1, a, b, c));
  let ready = game.init(seed) as Pin4State;
  // Let go before the ball is ready: it springs back.
  assert(put(ready, 40, 1, 1).live === 0 && put(ready, 40, 1, 1).plunge!.pull === 0);
  while (ready.charge < 0) ready = step(ready);
  // Never by itself.
  let idle = ready;
  while (!game.isOver(idle)) idle = step(idle);
  assert(idle.launched === 0 && idle.lost === 0 && idle.tick === pinRunTicksFor(PIN_REV_PLUNGER) && idle.tick > P4_AUTO_LAUNCH && game.score(idle) === 0, "an untouched ball waits for the whole run");
  // Held at a full pull it waits too, and the ball sinks with the plunger.
  let held = put(ready, PIN_PULL_MAX, 2);
  for (let i = 0; i < 1000; i++) held = step(held);
  assert(held.live === 0 && held.y === (P12_TABLE.laneY + PLUNGER_SINK_PX) * FP, "a held pull is no timer");
  // Nothing else launches: a flipper, a landing, a let-go inside the cancel distance, a let-go with no thumb.
  for (const s of [step(ready, flip(ready.tick + 1, 1)), step(ready, flip(ready.tick + 1, 3)), put(ready, 0, 1), put(ready, 0, 1, 1), put(ready, 30, 0, 1)]) assert(s.live === 0 && s.launched === 0);
  // Every power flies as pinRev 12's does at that power.
  for (let hold = 1; hold <= 15; hold++) {
    const power = p4PowerAt(hold);
    let old = TW(level).init(seed) as Pin4State;
    while (old.charge < hold - 1) old = TW(level).step(old, null) as Pin4State;
    old = TW(level).step(old, flip(old.tick + 1, 1)) as Pin4State;
    // On the same tick as the old one's, so their clocks agree too.
    let now = ready;
    while (now.tick < old.tick - 1) now = step(now);
    now = put(now, power + 1, 1, 1);
    assert(now.live === 1 && now.power === power && old.power === power && now.vy === -p4LaunchSpeed(power) && now.plunge!.pull === 0 && now.plunge!.sides === 0);
    // The old launch raised a flipper: let it go before the ball comes down.
    old = TW(level).step(old, flip(old.tick + 1, 0)) as Pin4State;
    now = step(now);
    for (let i = 0; i < 260 && now.live && old.live; i++) {
      assert.deepEqual([now.x, now.y, now.vx, now.vy, now.ride, now.skills], [old.x, old.y, old.vx, old.vy, old.ride, old.skills], `${level}: power ${power}, ${i} ticks on`);
      compared++;
      now = step(now);
      old = TW(level).step(old, null) as Pin4State;
    }
  }
  for (let pull = 1; pull <= PIN_PULL_MAX; pull++) assert.equal(put(ready, pull, 1, 1).power, pull - 1);
  // The names.
  assert.deepEqual([1, 2, 3].map((b) => put(ready, 30, b, 1).call!.lit), [1, 2, 0]);
  const kept = { ...ready, call: { ...ready.call!, lit: 2, last: 1, clock: 200 } } as Pin4State;
  const on = put(kept, 30, 1, 1).call!;
  assert.deepEqual([on.lit, on.last, on.clock], [2, 1, 200], "a kept sequence goes on");
  // Both flippers straight after the launch: the call stays.
  let flown = put(ready, 30, 1, 1);
  flown = step(flown, flip(flown.tick + 1, 1));
  flown = step(flown, flip(flown.tick + 1, 3));
  assert.equal(flown.call!.lit, 1, "the first flips do not cancel the call");
  assert.equal(flown.held, 3);
  // The flippers rest while a ball waits.
  const lettered = { ...ready, joulz: 1, lanes: 1 } as Pin4State;
  const pressed = step(lettered, flip(lettered.tick + 1, 3));
  assert(pressed.held === 0 && pressed.joulz === 1, "no flip, no letter moved");
  const down = { ...ready, held: 3 } as Pin4State;
  assert.equal(step(down, flip(down.tick + 1, 1)).held, 1, "a flipper still held can be let go");
}
assert(compared > 5000);
console.log(`PASS launch: only a pull let go launches, and it flies as pinRev 12's (${compared} ticks compared); an idle ball waits; names, a kept sequence and the resting flippers`);

/* 6. Every seed's witness. */
assert(REACT * 1000 >= 250 * 60 && MOVE * 1000 >= 150 * 60 && PULL * 1000 >= 250 * 60, "the planner keeps the human limits");
assert(pullOf(100, 0, PIN_PULL_MAX).at(-1)!.t - 100 >= PULL);
for (const level of LEVELS) {
  const base = dealAt("pinball", level, 0) as PinballPuzzleData;
  const game = PW(level);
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
    const last = [-99, -99];
    let ready = 0;
    let landed = 0;
    while (!game.isOver(s)) {
      const e = byTick.get(s.tick + 1) ?? null;
      const n = game.step(s, e) as Pin4State;
      if (s.charge < 0 && n.charge === 0) ready = n.tick;
      for (const side of [0, 1]) if (((n.held & ~s.held) >> side) & 1) {
        assert(n.tick - last[side]! >= MOVE, `${tag}: one thumb used twice in ${n.tick - last[side]!} ticks`);
        last[side] = n.tick;
      }
      if (e?.k === PIN_INPUT_PLUNGER) {
        assert(!s.live && (e.b === 1 || e.b === 2), `${tag}: one thumb on a waiting ball`);
        if (!s.plunge!.sides) {
          landed = n.tick;
          assert(n.tick - last[e.b - 1]! >= MOVE && n.tick - ready >= REACT, `${tag}: a thumb landed ${n.tick - ready} ticks after the ball was ready`);
        }
        last[e.b - 1] = n.tick;
        if (e.c) {
          const need = (PULL * (PLUNGER_CANCEL_PX + ((e.a - 0.5) * PLUNGER_PULL_PX) / PIN_PULL_MAX)) / (PLUNGER_CANCEL_PX + PLUNGER_PULL_PX);
          assert(n.live && n.tick - landed >= need, `${tag}: pulled to ${e.a} in ${n.tick - landed} ticks`);
        }
      }
      s = n;
    }
    const c = s.call!;
    assert(s.endedTick < 90 * 60 && pinCallDone(s) && c.called >= 3 && c.lr >= 1 && c.rl >= 1 && s.multiballs >= 1 && s.jackpots >= 3 && s.skills >= 3 && s.tall === 1);
    assert.equal(pinballStdParts(s)!.reduce((a, p) => a + p.points, 0), 200);
  }
  assert(slowest <= 90 - SPARE_S + 0.05, `${level}: ${slowest}`);
  const none = served(wins[level][0]!.seed, level, pinRunOf(wins[level][0]!.seed, level, [], PIN_REV_PLUNGER).raw, PIN_REV_PLUNGER);
  assert(none.score === 0 && !none.flagged, "no input scores 0");
  console.log(`PASS ${level}: ${wins[level].length} of ${wins[level].length} dealt seeds score 200 through the server; slowest ${slowest.toFixed(1)} s`);
}

/* 7. The older stamps. */
const before = JSON.parse(readFileSync(PINBALL12_LEGACY, "utf8")) as Record<string, string>;
assert.deepEqual(legacy(), before, "pinRev 1 to 11 replay as recorded before pinRev 12");
let still = 0;
for (const level of LEVELS) {
  const base = withDealOptions({ pins: ["pinballPrePlunger"] }, () => dealAt("pinball", level, 0)) as PinballPuzzleData;
  assert.equal(base.pinRev, PIN_REV_TALL);
  for (const { seed, raw } of readTallWins()[level]) {
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    assert(g.score === 200 && g.extra!["flagged"] === false, `pinRev 12 ${level} ${seed}: ${g.score}`);
    still++;
  }
}
for (const rev of [1, 4, 8, 10, 11, 12]) {
  const game = pinballGameForAny(rev);
  let s = game.init(7);
  const checkpoints: ReturnType<typeof pinCheckpointAny>[] = [];
  while (!game.isOver(s)) {
    s = game.step(s, null);
    if (s.tick % PIN_CHECKPOINT_INTERVAL === 0) checkpoints.push(pinCheckpointAny(s));
  }
  const raw = encodePinballRun({ seed: 7, claimedScore: game.score(s), events: [pulled(200, 61, 1, 1)], endTick: s.tick, checkpoints });
  // The server logs the event it drops; that is what is being asked of it here.
  const warn = console.warn;
  console.warn = () => {};
  const r = replayPinballRun(7, raw, rev);
  console.warn = warn;
  assert(r.inputDiag.dropped === 1 && r.desyncTick === null && r.score === 0, `pinRev ${rev} has no plunger event`);
  assert.equal(pinCheckpointAny(r.state).checksum, pinCheckpointAny(s).checksum);
}
console.log(`PASS older stamps: ${Object.keys(before).length} runs on pinRev 1 to 11 replay as recorded; ${still} pinRev 12 proof runs still score 200; none reads a plunger event`);

/* 8. The drawing. */
for (const [width, height] of [[375, 599], [390, 776], [430, 864]] as const) {
  const game = pinballArtGameForAny(PIN_REV_PLUNGER, "normal");
  const step = (s: Pin4State, e: ReturnType<typeof flip> | null = null) => game.step(s, e) as unknown as Pin4State;
  let ready = game.init(5) as unknown as Pin4State;
  while (ready.charge < 1) ready = step(ready);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
  const texts: string[] = [];
  const fillText = ctx.fillText.bind(ctx);
  ctx.fillText = ((text: string, x: number, y: number) => { texts.push(text); fillText(text, x, y); }) as typeof ctx.fillText;
  /** The picture's mean green in a patch of open table on each half, and its words. */
  const look = (s: Pin4State) => {
    const kept = JSON.stringify(s);
    texts.length = 0;
    game.draw!(ctx, s as never, { width, height });
    assert.equal(JSON.stringify(s), kept, "drawing changes nothing");
    const green = [0.09, 0.8].map((x) => {
      const d = ctx.getImageData(Math.round(x * width), Math.round(0.72 * height), 24, 24).data;
      let sum = 0;
      for (let i = 1; i < d.length; i += 4) sum += d[i]!;
      return sum / (d.length / 4);
    });
    return { green, words: texts.join("|") };
  };
  const plain = look(ready);
  assert(!/TAP|PULL|DRAG|LAUNCH/i.test(plain.words), "no words about launching on the table");
  for (const side of [1, 2]) {
    const s = step(ready, pulled(ready.tick + 1, 0, side));
    assert(s.plunge!.pull === 0 && plungeNames(s) === side, "named by the landing alone");
    const lit = look(s);
    const [on, off] = side === 1 ? [0, 1] : [1, 0];
    assert(lit.green[on]! - plain.green[on]! > 8, `${width}: the half it landed on glows (${plain.green[on]} -> ${lit.green[on]})`);
    assert(Math.abs(lit.green[off]! - plain.green[off]!) < 3, `${width}: the other does not`);
    assert.equal(lit.words, plain.words, "and nothing is written");
  }
  const both = step(ready, pulled(ready.tick + 1, 0, 3));
  assert(plungeNames(both) === 0 && Math.abs(look(both).green[0]! - plain.green[0]!) < 3, "both halves: no name, no glow");
  const kept = { ...step(ready, pulled(ready.tick + 1, 0, 1)), call: { ...ready.call!, lit: 2, last: 1 } } as Pin4State;
  assert.equal(plungeNames(kept), 0, "a kept sequence: the landing names nothing");
}
{
  const game = PW("normal");
  let s = game.init(5) as Pin4State;
  const dips: number[] = [];
  let runs = 0;
  let was = 0;
  while (s.tick < 60 * 20) {
    s = game.step(s, null) as Pin4State;
    const kept = JSON.stringify(s);
    const dip = plungerTwitch(s);
    assert.equal(JSON.stringify(s), kept);
    assert(dip >= 0 && dip <= PLUNGER_TWITCH.px);
    if (dip > 0.01 && !was) dips.push(s.tick);
    was = dip > 0.01 ? 6 : Math.max(0, was - 1);
    runs = Math.max(runs, dip);
    assert.equal(s.y, P12_TABLE.laneY * FP, "the ball the sim holds never moves");
  }
  const gaps = dips.slice(1).map((t, i) => t - dips[i]!);
  assert(dips.length >= 5 && runs > PLUNGER_TWITCH.px * 0.9 && gaps.every((g) => Math.abs(g - PLUNGER_TWITCH.everyTicks) <= 1), `twitches at ${dips}`);
  const touched = game.step(s, pulled(s.tick + 1, 0, 1)) as Pin4State;
  let t = touched;
  for (let i = 0; i < 400; i++) { assert.equal(plungerTwitch(t), 0, "a touched plunger is still"); t = game.step(t, null) as Pin4State; }
}
console.log("PASS drawing: the half and its lamp light on landing with no words, an idle plunger twitches, and no state is ever changed");
console.log("pinball13-check passed");
