/**
 * overcharge-o3-check (stage 12 O3, 4 Dec 2026; docs/arcade-standard/ricochet.md, bastion.md, orbit.md, bubble.md and
 * balltrack.md, each with a new top section): Overcharge on Moon Climb (ricoRev 6), Iron Wall (bastionRev 6), Orbit
 * (orbitRev 18), Coral Pop (bubbleRev 13) and Ball Tracker (btRev 10). No browser, no database. overcharge-o2-check's six
 * proofs, for each game, with every game built from its dealt puzzle (Orbit and Ball Tracker play the stored course):
 *
 *  1. The deal: rooms and every level deal the new stamp on exactly the puzzle the stamp before dealt (the same seed,
 *     course and level); its era pin deals the stamp before, as before; LIVE_BANDS and the practice stamps follow.
 *  2. The window: one 8 s window a run (480 ticks) from the puzzle's seed alone, inside 25 %–65 % of the run, the same at
 *     every level and for every player.
 *  3. The same play: skill-band bot runs (weak, good, elite; every level, on dealt puzzles) on the stamp before, replayed
 *     on the new stamp tick for tick; only `oc` and `ocExtra` are added. Exactly the core units won inside the window are
 *     counted again; the core never passes its maximum; the score never falls and rises by no more than the core does;
 *     the server's replay of a new-stamp log scores as the sim says; the reveal's line names the units counted twice.
 *  4. Older stamps are untouched: no `oc` on their states, their checksums carry nothing new, the new stamp's does.
 *  5. The intro demo keeps playing: a demo recorded on the stamp before or on the new stamp plays.
 *  6. The words: the "?" help says what Overcharge is.
 *
 *   bun scripts/overcharge-o3-check.ts [ricochet|bastion|orbit|bubble|balltrack…]
 */
import type { ArcadeGame } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ocActive, ocWindow, OC_TICKS } from "../src/lib/arcade/overcharge";
import { moonCheckpoint, moonGameFor, moonStdParts, ninjaMetres, MOON_OC_REV, NINJA_CHECKPOINT_INTERVAL } from "../src/lib/arcade/ricochetNinja";
import { bastionStdParts, bastionTankCheckpoint, bastionTankGameFor, BASTION_REV_OC, BT2_CHECKPOINT_INTERVAL } from "../src/lib/arcade/bastionTank";
import { orbitCheckpoint, ORBIT_BELT_PERIOD_TICKS, ORBIT_BELT_REVISION, ORBIT_CHECKPOINT_INTERVAL, ORBIT_REV_OC, type OrbitState } from "../src/lib/arcade/orbit";
import { orbitOcUnits, orbitRev3Game, orbitStartForPuzzle, orbitStdScore } from "../src/lib/arcade/orbitRev3";
import { bubbleGameFor, bubbleStdParts, bubCheckpoint, BUB_CHECKPOINT_INTERVAL, BUB_REV_OC } from "../src/lib/arcade/bubble";
import { btCheckpoint, btStdScore, makeBallTrackGame, BT_CHECKPOINT_INTERVAL, BT_REV_OC, type BtCourse } from "../src/lib/arcade/ballTrack";
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { encodeMoonRun, replayMoonRun } from "../src/lib/duel/ricochet";
import { encodeBastionTankRun, replayBastionTankRun } from "../src/lib/duel/bastion";
import { encodeOrbitRun, replayOrbitRun } from "../src/lib/duel/orbit";
import { encodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import { encodeBallTrackRun, replayBallTrackRun } from "../src/lib/duel/ballTrack";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { acceptIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { withSeededRandom } from "../src/lib/duel/random";
import { bot as moonBot } from "./arcade-skill-bands/bots/ricochet";
import { bot as bastionBot } from "./arcade-skill-bands/bots/bastion";
import { bot as orbitBot } from "./arcade-skill-bands/bots/orbit";
import { bot as bubbleBot } from "./arcade-skill-bands/bots/bubble";
import { bot as balltrackBot } from "./arcade-skill-bands/bots/balltrack";
import { Human } from "./arcade-skill-bands/human";
import { setDealPin } from "../src/lib/duel/dealEra";
// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); this check's
// Ball Tracker lines are about the arcade marble run, dealt as rooms did before.
setDealPin("balltrackPreLogic", true);
// Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): rooms deal bubbleRev 16 now, so the Overcharge stamp's own era is pinned.
setDealPin("strategyPreRedesign", true); // bubbleRev 13

let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const LEVELS = ["normal", "easy", "hard", "expert"] as const;

type Puzzle = Record<string, unknown> & { seed: number; level?: string };
type AnyState = { tick: number; oc?: { from: number; to: number }; ocExtra?: number } & Record<string, unknown>;
type AnyGame = ArcadeGame<AnyState, unknown>;
type Parts = { key: string; points: number; max: number }[] | null;
interface Case {
  type: "ricochet" | "bastion" | "orbit" | "bubble" | "balltrack";
  name: string;
  field: string;
  rev: number;
  before: number;
  pin: DealPin;
  /** A later stamp rooms deal now (its own check proves it): the pin that deals `rev` again, and that live stamp. */ // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
  after?: { pin: DealPin; rev: number; dropped?: boolean };
  /** The game a dealt puzzle plays on the stamp `rev` (its own course and level). */
  gameFor: (puzzle: Puzzle, rev: number) => AnyGame;
  units: (s: AnyState) => number;
  /** The core's points and its maximum. */
  core: (s: AnyState) => [number, number];
  line: (s: AnyState) => string;
  bot: (args: never) => unknown;
  checkpoint: (s: AnyState) => { tick: number; checksum: number };
  interval: number;
  replay: (puzzle: Puzzle, events: unknown[], score: number, endTick: number, checkpoints: unknown[], rev: number) => { score: number; flagged: boolean };
  older: number[];
}
const quiet = <T>(f: () => T): T => {
  const err = console.error;
  const warn = console.warn;
  console.error = () => {};
  console.warn = () => {};
  try {
    return f();
  } finally {
    console.error = err;
    console.warn = warn;
  }
};
const coreOf = (parts: Parts): [number, number] => {
  const p = parts?.find((x) => x.key === "core");
  return [p?.points ?? 0, p?.max ?? 0];
};
const lvl = (p: Puzzle) => p.level;
const run = (p: Puzzle, events: unknown[], score: number, endTick: number, cps: unknown[]) => ({ seed: p.seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never });

const CASES: Case[] = [
  {
    type: "ricochet",
    name: "Moon Climb",
    field: "ricoRev",
    rev: MOON_OC_REV,
    before: 5,
    pin: "ricoPreOvercharge",
    after: { pin: "ricoPreVines", rev: 12, dropped: true }, // Changed 25 Dec 2026 (Joe's standing rule): rooms deal ricoRev 10 (the bigger Captain, 24 Dec 2026); before: rev: 9.
    gameFor: (p, rev) => moonGameFor(rev, lvl(p)) as never,
    units: (s) => ninjaMetres(s as never),
    core: (s) => coreOf(moonStdParts(s as never)),
    line: (s) => JSON.stringify(moonStdParts(s as never)),
    bot: moonBot as never,
    checkpoint: (s) => moonCheckpoint(s as never),
    interval: NINJA_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayMoonRun(p.seed, encodeMoonRun(run(p, events, score, endTick, cps)), rev, lvl(p)),
    older: [3, 4, 5],
  },
  {
    type: "bastion",
    name: "Iron Wall",
    field: "bastionRev",
    rev: BASTION_REV_OC,
    before: 5,
    pin: "bastionPreOvercharge",
    after: { pin: "bastionPreBig", rev: 10, dropped: true }, // bastionRev 10: the difficulty pass, 2 Jan 2027. Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
    gameFor: (p, rev) => bastionTankGameFor(rev, lvl(p)) as never,
    units: (s) => s.destroyedHp as number,
    core: (s) => coreOf(bastionStdParts(s as never)),
    line: (s) => JSON.stringify(bastionStdParts(s as never)),
    bot: bastionBot as never,
    checkpoint: (s) => bastionTankCheckpoint(s as never),
    interval: BT2_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayBastionTankRun(p.seed, encodeBastionTankRun(run(p, events, score, endTick, cps)), rev, lvl(p)),
    older: [3, 4, 5],
  },
  {
    type: "orbit",
    name: "Orbit",
    field: "orbitRev",
    rev: ORBIT_REV_OC,
    before: 17,
    pin: "orbitPreOvercharge",
    // Changed 25 Dec 2026 (Joe's standing rule): rooms deal orbitRev 21 (the bigger craft, 24 Dec 2026); before: rev: 20.
    after: { pin: "orbitPreChase", rev: 22, dropped: true }, // orbitRev 22: the difficulty pass, 2 Jan 2027. Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
    gameFor: (p, rev) => ({ ...orbitRev3Game, init: orbitStartForPuzzle({ ...(p as never), orbitRev: rev })! }) as never,
    units: (s) => orbitOcUnits(s as never),
    core: (s) => [orbitStdScore(s as never).core, 130],
    line: (s) => JSON.stringify(revealStdParts("orbit", s)),
    bot: orbitBot as never,
    checkpoint: (s) => orbitCheckpoint(s as unknown as OrbitState),
    interval: ORBIT_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) =>
      replayOrbitRun(p.seed, encodeOrbitRun(run(p, events, score, endTick, cps)), rev, p.planets as never, p.holes as never, p.extras as never, undefined, lvl(p)),
    older: [15, 16, 17],
  },
  {
    type: "bubble",
    name: "Coral Pop",
    field: "bubbleRev",
    rev: BUB_REV_OC,
    before: 12,
    pin: "bubblePreOvercharge",
    gameFor: (p, rev) => bubbleGameFor(rev, lvl(p)) as never,
    units: (s) => (s.popped as number) + (s.dropped as number),
    core: (s) => coreOf(bubbleStdParts(s as never)),
    line: (s) => JSON.stringify(bubbleStdParts(s as never)),
    bot: bubbleBot as never,
    checkpoint: (s) => bubCheckpoint(s as never),
    interval: BUB_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayBubbleRun(p.seed, encodeBubbleRun(run(p, events, score, endTick, cps)), rev, lvl(p)),
    older: [10, 11, 12],
  },
  {
    type: "balltrack",
    name: "Ball Tracker",
    field: "btRev",
    rev: BT_REV_OC,
    before: 9,
    pin: "balltrackPreOvercharge",
    gameFor: (p, rev) => makeBallTrackGame(p.course as BtCourse, rev) as never,
    units: (s) => s.home as number,
    core: (s) => [btStdScore(s as never).core, 140],
    line: (s) => JSON.stringify(revealStdParts("balltrack", s)),
    bot: balltrackBot as never,
    checkpoint: (s) => btCheckpoint(s as never),
    interval: BT_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayBallTrackRun(p.course as BtCourse, p.seed, encodeBallTrackRun(p.course as BtCourse, run(p, events, score, endTick, cps), rev), rev),
    older: [7, 8, 9],
  },
];

const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type))) {
  const t0 = Date.now();
  const n0 = checks;
  const f0 = failures.length;
  const T = c.name;

  /* 1. The deal */
  const dealt: Record<string, Puzzle[]> = {};
  for (const level of LEVELS) {
    let same = 0;
    dealt[level] = [];
    for (let n = 0; n < 8; n++) {
      const opts = level === "normal" ? undefined : { level };
      const deal = () => generatePuzzle(c.type, opts as never);
      const now = quiet(() => withSeededRandom(9600 + n, () => (c.after ? withDealOptions({ pins: [c.after.pin] }, deal) : deal()))) as unknown as Puzzle; // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
      const before = quiet(() => withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never)))) as unknown as Puzzle;
      const { [c.field]: r1, ...restNow } = now;
      const { [c.field]: r0, ...restBefore } = before;
      if (r1 === c.rev && r0 === c.before && JSON.stringify(restNow) === JSON.stringify(restBefore)) same++;
      dealt[level]!.push(now);
    }
    ok(same === 8, `${T} ${level}: 8 of 8 deals are ${c.field} ${c.rev} on ${c.field} ${c.before}'s puzzle; ${c.pin} deals ${c.field} ${c.before} (${same})`);
  }
  // Comebacks build 2 (18 Dec 2026, for Joe's yes): practice deals Ball Tracker's Logic puzzle now: btRev 12 (22 Dec 2026).
  const practiceRev = c.type === "balltrack" ? 12 : c.type === "bubble" ? 17 : (c.after?.rev ?? c.rev); // Changed 2 Jan 2027 (routine consequence of bubbleRev 17); Changed 22 Dec 2026 (routine consequence of bubbleRev 16): practice deals it
  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.type === "bubble" ? 17 : (c.after?.rev ?? c.rev)), `${T}: LIVE_BANDS lists ${c.field} ${c.type === "bubble" ? 17 : (c.after?.rev ?? c.rev)}`); // Changed 2 Jan 2027 (routine consequence of bubbleRev 17); Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): bubbleRev 16 // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
  ok(new RegExp(`${c.field}=${practiceRev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)

  /* 2. The window */
  {
    const runTicks = c.gameFor(dealt["normal"]![0]!, c.rev).runTicks;
    let inside = 0;
    const starts = new Set<number>();
    for (let k = 1; k <= 200; k++) {
      const w = ocWindow(k * 7919, runTicks);
      starts.add(w.from);
      if (w.to - w.from === OC_TICKS && w.from >= runTicks / 4 && w.to <= (runTicks * 65) / 100) inside++;
    }
    ok(inside === 200, `${T}: 200 of 200 windows are 8 s, inside 25 %–65 % of the ${runTicks / 60} s run (${inside})`);
    ok(starts.size > 80, `${T}: the start moves with the seed (${starts.size} different starts over 200 seeds)`);
    let seeded = 0;
    let all = 0;
    for (const level of LEVELS)
      for (const p of dealt[level]!) {
        all++;
        const s = c.gameFor(p, c.rev).init(p.seed);
        if (JSON.stringify(s.oc) === JSON.stringify(ocWindow(p.seed, runTicks)) && s.ocExtra === 0) seeded++;
      }
    ok(seeded === all, `${T}: every dealt puzzle at every level starts with its seed's window (${seeded} of ${all})`);
  }

  /* 3. The same play */
  let played = 0;
  let withExtra = 0;
  for (const level of LEVELS) {
    for (const [i, skill] of (["weak", "good", "elite"] as const).entries()) {
      const p = dealt[level]![i]!;
      const seed = p.seed;
      const g0 = c.gameFor(p, c.before);
      const g1 = c.gameFor(p, c.rev);
      const out = quiet(() => c.bot({ game: g0, seed, rev: c.before, human: new Human(c.type, seed, skill), fixes: true } as never)) as { taps?: number[]; events?: { t: number }[] };
      const byTick = new Map((out.events ?? []).map((e) => [e.t, e]));
      const label = `${T} ${level} ${skill} seed ${seed}`;
      let a = g0.init(seed);
      let b = g1.init(seed);
      let counted = 0;
      let diverged = false;
      const cps: unknown[] = [];
      while (!g0.isOver(a) && a.tick < g0.runTicks) {
        const unitsBefore = c.units(b);
        const t = a.tick + 1;
        a = g0.step(a, byTick.get(t) ?? null);
        b = g1.step(b, byTick.get(t) ?? null);
        if (ocActive(b.oc as never, b.tick)) counted += c.units(b) - unitsBefore;
        if (b.tick % c.interval === 0) cps.push(c.checkpoint(b));
        const { oc: _oc, ocExtra: _x, ...rest } = b;
        if (JSON.stringify(rest) !== JSON.stringify(a)) {
          ok(false, `${label}: ${c.field} ${c.rev} plays ${c.field} ${c.before} tick for tick (differs at tick ${a.tick})`);
          diverged = true;
          break;
        }
      }
      if (diverged) continue;
      played++;
      if ((b.ocExtra ?? 0) > 0) withExtra++;
      ok(g1.isOver(b) === g0.isOver(a), `${label}: both end together`);
      ok(b.ocExtra === counted, `${label}: exactly the units won inside the window are counted again (${b.ocExtra}, ${counted})`);
      const [ca] = c.core(a);
      const [cb, max] = c.core(b);
      ok(cb >= ca && cb <= max, `${label}: core ${ca} → ${cb}, never above ${max}`);
      const sa = g0.score(a);
      const sb = g1.score(b);
      ok(sb >= sa && sb - sa <= cb - ca, `${label}: the score never falls and rises by no more than the core (${sa} → ${sb}, core +${cb - ca})`);
      if ((b.ocExtra ?? 0) > 0) ok(c.line(b).includes("in Overcharge)"), `${label}: the reveal's line names the units counted twice`);
      ok(!c.line(a).includes("Overcharge"), `${label}: ${c.field} ${c.before}'s line is as before`);
      const log = (out.events ?? []).filter((e) => e.t <= b.tick);
      const replay = quiet(() => c.replay(p, log, sb, b.tick, cps, c.rev));
      ok(replay.score === sb && !replay.flagged, `${label}: the server's replay on ${c.field} ${c.rev} scores ${sb} (${replay.score}${replay.flagged ? ", flagged" : ""})`);
    }
  }
  ok(played === 12 && withExtra > 0, `${T}: ${played} bot runs replayed on both stamps, ${withExtra} of them with units in Overcharge`);

  /* 4. Older stamps untouched */
  const p0 = dealt["normal"]![0]!;
  for (const rev of c.older) {
    const s = c.gameFor({ ...p0, [c.field]: rev }, rev).init(p0.seed);
    ok(s.oc === undefined && s.ocExtra === undefined, `${T} ${c.field} ${rev}: no Overcharge on its state`);
  }
  {
    const s0 = c.gameFor(p0, c.rev).init(p0.seed);
    const { oc: _o, ocExtra: _e, ...plain } = s0;
    ok(c.checkpoint(plain as AnyState).checksum === c.checkpoint(c.gameFor(p0, c.before).init(p0.seed)).checksum, `${T}: without its window, ${c.field} ${c.rev}'s state checksums as ${c.field} ${c.before}'s`);
    ok(c.checkpoint(s0).checksum !== c.checkpoint(plain as AnyState).checksum, `${T}: ${c.field} ${c.rev}'s checksum carries the window`);
  }

  /* 5. The intro demo keeps playing (an Orbit demo's log carries the belts it was recorded with, as a saved one does) */
  const demo = (rev: number): IntroDemoRow => ({ game_type: c.type, seed: 1, puzzle: { ...p0, [c.field]: rev } as never, input_log: { run: "1|0||0|", ...(c.type === "orbit" ? { orbitBeltPeriodTicks: ORBIT_BELT_PERIOD_TICKS, orbitBeltRevision: ORBIT_BELT_REVISION } : {}) }, start_tick: 0, length_ticks: 600 });
  if (c.after?.dropped) {
    // The agreed gameplay changes (22 Dec 2026): another game is dealt now, so the intro never plays the old one.
    ok(acceptIntroDemo(c.type, demo(c.before)) === null && acceptIntroDemo(c.type, demo(c.rev)) === null, `${T}: a demo recorded on ${c.field} ${c.before} or ${c.rev} no longer plays`);
    ok(acceptIntroDemo(c.type, demo(c.after.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.after.rev} plays`);
  } else {
    if (c.type === "bubble") ok(acceptIntroDemo(c.type, demo(c.before)) === null && acceptIntroDemo(c.type, demo(c.rev)) === null, `${T}: a demo recorded on ${c.field} ${c.before} or ${c.rev} no longer plays`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): the intro plays only today's stamp
    else ok(acceptIntroDemo(c.type, demo(c.before)) !== null, `${T}: a demo recorded on ${c.field} ${c.before} still plays`);
    ok(acceptIntroDemo(c.type, demo(c.type === "bubble" ? 17 : c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.type === "bubble" ? 17 : c.rev} plays`); // Changed 2 Jan 2027 (routine consequence of bubbleRev 17); Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): bubbleRev 16
  }

  /* 6. The words */
  const help = PUZZLE_INSTRUCTIONS[c.type]!;
  // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): Coral Pop's live game has no Overcharge, so its help no longer names it.
  if (c.type === "bubble") ok(!help.how.some((h) => /Overcharge/.test(`${h.action} ${h.detail}`)), `${T}: the live help no longer mentions Overcharge`);
  else if (c.after?.dropped) ok(!/overcharge/i.test(JSON.stringify(help)), `${T}: the live help no longer names Overcharge`);
  else ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);

  console.log(`  ${T} ${c.field} ${c.rev}: ${checks - n0} checks, ${failures.length - f0} failed (${Date.now() - t0} ms)`);
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`overcharge-o3-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`overcharge-o3-check: PASS (${checks} checks)`);
