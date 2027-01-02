/**
 * racing-v7-check (2 Jan 2027, the difficulty pass; docs/arcade-standard/racing.md "racingRev 7"): Apex's clean exits.
 * (arcade-difficulty-check proves every dealt deal at 200 and that older rounds replay as before.)
 *
 *  1. The surge: a corner carried at its mark with the wheels on the road gives the full one, a little slower the short one,
 *     slower still none, and a touch of the gravel or the wall none.
 *  2. A surge is faster than the same road without it, ends after its time, and scores nothing by itself.
 *  3. The mark on the dial is shown before and through a signed corner only, and is the speed the sim asks for.
 *  4. The levels: each asks for more than the one below, and no circuit is more than 6 s longer than another.
 *  5. Running wide costs by how long it lasts, and the dial shows it. (That never braking no longer pays is arcade-difficulty-check's.)
 *  6. A push asked for on the brake waits, lit, and goes as the brake is let go, if the car is still on the pit straight.
 *  7. racingRev 6 knows nothing of it. The words say it.
 */
import { racingCornerAdviceOf, racingDusty, racingExitMark, racingGameFor, racingLevelOf, racingScore, racingSegAt, racingV7Level, RACING_CIRCUITS, RACING_REV_7, RACING_REV_DEALT, RACING_SEG, RACING_V7_LEVELS, racingCircuitOf, type RacingLevelSettings, type RacingState } from "../src/lib/arcade/racing";
import { RACING_DEAL_V4 } from "../src/lib/duel/racingDealV4.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { RACING_V7_NOTES } from "../src/lib/levels/levelNotes";
import { ORACLE_TUNING, racingDriverInput, racingSpeedProfile, racingV2StickFor, racingV6Oracle } from "./racing-oracle";
import { racingPushReady, racingTrackOf, RACING_INPUT_PUSH, RACING_INPUT_STICK, RACING_LAP_SEGS } from "../src/lib/arcade/racing";

let passes = 0;
let failures = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) passes++;
  else {
    failures++;
    console.log(`  FAIL: ${label}`);
  }
};
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const settings = (l: (typeof LEVELS)[number]): RacingLevelSettings | null => (l === "normal" ? null : racingLevelOf(racingV7Level(gameLevelSettings<RacingLevelSettings>("racing", l)!, l)));
const seedOf = (c: number) => RACING_DEAL_V4.find((s) => racingCircuitOf(s) === c)!;

/** Drives one corner from a little before it, holding `share` % of its sign's speed, and says how the car came out. */
function corner(l: (typeof LEVELS)[number], c: number, i: number, share: number, rev: number = RACING_REV_7, wide = false): RacingState {
  const game = racingGameFor(rev, settings(l));
  const start = game.init(seedOf(c)) as RacingState;
  const sign = racingCornerAdviceOf(start)[i]!;
  const v = Math.ceil((sign.limit * share) / 100);
  let s: RacingState = { ...start, tick: 1000, acted: 1, s: (sign.corner.start - 2) * RACING_SEG, v };
  const end = sign.corner.start + sign.corner.len;
  const flat = new Int32Array(racingSpeedProfile(racingTrackOf(start), 1, 1).length).fill(v);
  while (racingSegAt(s.s) < end) {
    const ctl = racingDriverInput(s, flat, { ...ORACLE_TUNING, line: 0 });
    if (wide && racingSegAt(s.s) === sign.corner.start + 4) s = { ...s, x: 90000 };
    s = game.step(s, { t: s.tick + 1, k: RACING_INPUT_STICK, a: racingV2StickFor(ctl.steer), b: ctl.pedal, c: 0, d: 0 }) as RacingState;
    s.v = v;
  }
  return s;
}

/* 1. The surge. */
for (const l of LEVELS) {
  const own = RACING_V7_LEVELS[l];
  for (let c = 0; c < 3; c++) {
    const signs = racingCornerAdviceOf(racingGameFor(RACING_REV_7, settings(l)).init(seedOf(c)) as RacingState);
    ok(signs.length >= 3, `${l} ${RACING_CIRCUITS[c]!.name}: at least three signed corners a lap (${signs.length})`);
    for (let i = 0; i < signs.length; i++) {
      const at = (share: number) => corner(l, c, i, share);
      const [full, short, none] = [at(own.near + 2), at(own.close + 2), at(own.close - 4)];
      const where = `${l} ${RACING_CIRCUITS[c]!.name} corner ${i + 1}`;
      ok(full.exits === 1 && full.exitOf === 2 && full.surge! > own.surge - 3, `${where}: carried at its mark it gives the full surge`);
      ok(short.shorts === 1 && short.exitOf === 1 && short.exits === 0 && short.surge! > own.surgeShort - 3, `${where}: a little slower, the short one`);
      ok(none.exits === 0 && none.shorts === 0 && !none.surge, `${where}: slower still, none`);
      if (i === 0) {
        const off = corner(l, c, i, own.near + 2, RACING_REV_7, true);
        ok(off.exits === 0 && off.shorts === 0 && !off.surge, `${where}: with a wheel on the gravel, none`);
      }
    }
  }
}

/* 2. Faster, over in its time, worth nothing by itself. */
{
  const game = racingGameFor(RACING_REV_7);
  const base: RacingState = { ...(game.init(seedOf(0)) as RacingState), tick: 1000, acted: 1, s: 20 * RACING_SEG, v: 1400, pedal: 100 };
  let a: RacingState = { ...base, surge: RACING_V7_LEVELS.normal.surge };
  let b: RacingState = base;
  for (let t = 0; t < RACING_V7_LEVELS.normal.surge; t++) (a = game.step(a, null) as RacingState), (b = game.step(b, null) as RacingState);
  ok(a.v > b.v + 200 && a.s > b.s && a.surge === 0, `a surge is faster than the same road without it (${a.v} to ${b.v}) and ends after its time`);
  ok(racingScore({ ...base, exits: 20, shorts: 9 }) === racingScore(base), "clean exits score nothing by themselves");
  const s6 = corner("normal", 0, 0, 95, 6);
  ok(s6.surge === undefined && s6.exits === undefined && racingExitMark(s6) === null, "racingRev 6 knows nothing of surges or the mark");
}

/* 3. The mark. */
for (let c = 0; c < 3; c++) {
  const s = racingGameFor(RACING_REV_7).init(seedOf(c)) as RacingState;
  const signs = racingCornerAdviceOf(s);
  let right = true;
  for (let seg = 0; seg < 1290; seg++) {
    const sign = signs.find((a) => seg >= a.corner.start - 60 && seg < a.corner.start + a.corner.len);
    const mark = racingExitMark({ ...s, s: seg * RACING_SEG, carry: 0 });
    if (sign ? mark !== Math.ceil((sign.limit * RACING_V7_LEVELS.normal.near) / 100) : mark !== null) right = false;
  }
  ok(right, `${RACING_CIRCUITS[c]!.name}: the gold mark stands from 60 segments before each signed corner to its end, at the speed the full surge asks for`);
}

/* 4. The levels and the circuits. */
LEVELS.forEach((l, k) => {
  const own = RACING_V7_LEVELS[l];
  const below = k ? RACING_V7_LEVELS[LEVELS[k - 1]!] : null;
  ok(own.close < own.near && own.surgeShort < own.surge && (!below || (own.near > below.near && own.close > below.close && own.road.every((r, c) => r < below.road[c]!) && own.time.every((t, c) => t > below.time[c]!))), `${l}: ${below ? "asks for more speed over a longer race than the level below" : "its own settings"}`);
  const secs = [0, 1, 2].map((c) => (racingV6Oracle(seedOf(c), settings(l), [true, false], RACING_REV_7).state.finishTick - 180) / 60);
  ok(Math.max(...secs) - Math.min(...secs) < 6 && Math.min(...secs) > 60, `${l}: the best driven runs are within 6 s of each other on the three circuits (${secs.map((x) => x.toFixed(1)).join(", ")} s)`);
});

/* 5. Running wide: a wheel over the edge costs a second or two, a long slide several, and the tyres stay dusty for a while. */
for (const l of LEVELS) {
  const run = (off: number): { road: number; dusty: number } => {
    const game = racingGameFor(RACING_REV_7, settings(l));
    let s: RacingState = { ...(game.init(seedOf(0)) as RacingState), tick: 1000, acted: 1, s: 20 * RACING_SEG, v: 1600, pedal: 100 };
    let [dusty, road] = [0, 0];
    for (let i = 0; i < 1200; i++) {
      s = game.step({ ...s, x: i < off ? (s.lv?.road ?? 65536) + 9000 : 0, s: 20 * RACING_SEG }, null) as RacingState;
      road += s.s - 20 * RACING_SEG;
      if (racingDusty(s)) dusty++;
    }
    return { road, dusty };
  };
  const [clean, touch, slide] = [run(0), run(10), run(90)];
  const per = clean.road / 1200;
  const cost = (r: { road: number }) => (clean.road - r.road) / per / 60;
  ok(clean.dusty === 0 && touch.dusty > 10 && slide.dusty > touch.dusty, `${l}: dusty tyres show after the gravel and not before (${touch.dusty}, ${slide.dusty} ticks)`);
  console.log(`  ${l}: a wheel over the edge costs ${cost(touch).toFixed(1)} s, a long slide ${cost(slide).toFixed(1)} s`);
  ok(cost(touch) > 0.3 && cost(touch) < 2.5 && cost(slide) > 3 && cost(slide) < 12, `${l}: a wheel over the edge costs ${cost(touch).toFixed(1)} s, a long slide ${cost(slide).toFixed(1)} s`);
}

/* 6. A push asked for on the brake. */
for (const l of LEVELS) {
  const at = (rev: number, over: Partial<RacingState> = {}): RacingState => {
    const start = racingGameFor(rev, rev === RACING_REV_7 ? settings(l) : null).init(seedOf(0)) as RacingState;
    const last = racingTrackOf(start).sections.at(-1)!.start;
    return { ...start, acted: 1, tick: 2000, s: last * RACING_SEG, v: 1200, pedal: -60, ...over };
  };
  const game = racingGameFor(RACING_REV_7, settings(l));
  const press = (s: RacingState) => ({ t: s.tick + 1, k: RACING_INPUT_PUSH, a: 1, b: 0, c: 0, d: 0 });
  const stick = (s: RacingState, b: number) => ({ t: s.tick + 1, k: RACING_INPUT_STICK, a: 0, b, c: 0, d: 0 });
  let s = game.step(at(RACING_REV_7), press(at(RACING_REV_7))) as RacingState;
  ok(s.armed === 1 && !s.pushAt && !s.push && racingPushReady(s), `${l}: a push asked for on the brake waits, unspent`);
  for (let i = 0; i < 20; i++) s = game.step(s, null) as RacingState;
  ok(s.armed === 1 && !s.pushAt && s.v < 1200, `${l}: it waits for as long as the brake is held, and the car goes on braking`);
  const go = game.step(s, stick(s, 0)) as RacingState;
  ok(go.pushAt === s.tick + 1 && go.push! > 0 && !go.armed && go.v > s.v, `${l}: it starts on the tick the brake is let go`);
  const again = game.step(go, stick(go, -60)) as RacingState;
  ok(again.push === 0 && !again.armed, `${l}: braking still ends it, and it does not come back`);
  const first = racingTrackOf(s).sections[0]!.len;
  let out: RacingState = { ...s, s: (RACING_LAP_SEGS + first) * RACING_SEG - 1 };
  out = game.step(game.step(out, null), null) as RacingState;
  const late = game.step(out, stick(out, 100)) as RacingState;
  ok(!racingPushReady(out) && !out.armed && !late.pushAt, `${l}: off the pit straight it lapses, unspent`);
  const free = at(RACING_REV_7, { pedal: 50 });
  ok((game.step(free, press(free)) as RacingState).pushAt === 2001, `${l}: off the brake it starts at once, as before`);
}
{
  const g6 = racingGameFor(6, null);
  const s6 = { ...(g6.init(seedOf(0)) as RacingState), acted: 1, tick: 2000, v: 1200, pedal: -60 };
  s6.s = racingTrackOf(s6).sections.at(-1)!.start * RACING_SEG;
  const lost = g6.step(s6, { t: 2001, k: RACING_INPUT_PUSH, a: 1, b: 0, c: 0, d: 0 }) as RacingState;
  ok(!("armed" in lost) && !(g6.step(lost, { t: 2002, k: RACING_INPUT_STICK, a: 0, b: 0, c: 0, d: 0 }) as RacingState).pushAt, "racingRev 6 loses a push asked for on the brake, as it did");
}

/* 7. The words. */
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.racing);
  ok(RACING_REV_DEALT === RACING_REV_7 && /surges out of it/.test(help) && /gold mark/.test(help) && /Brake before sharp corners/.test(help) && /goes as you let the brake go/.test(help), "the help says what a clean exit is and where its speed is shown");
  ok(Object.values(RACING_V7_NOTES).every((n) => /corners/.test(n) && !/…/.test(n)), "each level's line says how much speed its corners ask for");
}

console.log(failures ? `FAIL racing-v7-check: ${failures} failed, ${passes} passed` : `racing-v7-check: ${passes} passed, 0 failed`);
process.exit(failures ? 1 : 0);
