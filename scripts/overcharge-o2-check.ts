/**
 * overcharge-o2-check (stage 12 O2, 4 Dec 2026; docs/arcade-standard/pinball.md, rally.md, beat.md and cross.md, each with
 * a new top section): Overcharge on Pinball (pinRev 10), Rally (rallyRev 15), Tempo (beatRev 14) and Spacewalk (crossRev
 * 15). No browser, no database. The same six proofs as overcharge-o1-check, for each game:
 *
 *  1. The deal: rooms and every level deal the new stamp on exactly the seed the stamp before dealt (the same proved
 *     deals); its era pin deals the stamp before, as before; LIVE_BANDS and the practice stamps follow the dealt stamp.
 *  2. The window: one 8 s window a run (480 ticks) from the seed alone, inside 25 %–65 % of the run, the same at every
 *     level and for every player.
 *  3. The same play: skill-band bot runs (weak, good, elite; every level, on dealt seeds) on the stamp before, replayed on
 *     the new stamp tick for tick; only `oc` and `ocExtra` are added. Exactly the core units won inside the window are
 *     counted again; the core never passes its maximum; the score never falls and rises by no more than the core does;
 *     the server's replay of a new-stamp log scores as the sim says; the reveal's line names the units counted twice.
 *  4. Older stamps are untouched: no `oc` on their states, their checksums carry nothing new, the new stamp's does.
 *  5. The intro demo keeps playing: a demo recorded on the stamp before (it replays on its own stamp, with no window) or
 *     on the new stamp plays.
 *  6. The words: the "?" help says what Overcharge is.
 *
 *   bun scripts/overcharge-o2-check.ts [pinball|rally|beat|cross…]
 */
import type { ArcadeGame } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ocActive, ocWindow, OC_TICKS } from "../src/lib/arcade/overcharge";
import { PIN_CHECKPOINT_INTERVAL, PIN_REV_OVERCHARGE, PIN_REV_BUILD } from "../src/lib/arcade/pinball";
import { pinballGameForAny, pinballStdParts, pinCheckpointAny } from "../src/lib/arcade/pinball4";
import { rallyCheckpoint, rallyGameFor, rallyStdParts, RALLY_CHECKPOINT_INTERVAL, RALLY_REV_OVERCHARGE } from "../src/lib/arcade/rally";
import { beatCheckpoint, beatGameFor, beatQuarters, beatStdParts, BEAT_CHECKPOINT_INTERVAL, BEAT_REV_OVERCHARGE } from "../src/lib/arcade/beat";
import { crossBandParts, crossCheckpoint, crossFlowScore, crossGameFor, crossTotalLanes, CROSS_CHECKPOINT_INTERVAL, CROSS_REV_OVERCHARGE } from "../src/lib/arcade/cross";
import { encodePinballRun, replayPinballRun } from "../src/lib/duel/pinball";
import { encodeRallyRun, replayRallyRun } from "../src/lib/duel/rally";
import { encodeBeatRun, replayBeatRun } from "../src/lib/duel/beat";
import { encodeCrossRun, replayCrossRun } from "../src/lib/duel/cross";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { acceptIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { withSeededRandom } from "../src/lib/duel/random";
import type { Level } from "../src/lib/levels/levels";
import { bot as pinballBot } from "./arcade-skill-bands/bots/pinball";
import { bot as rallyBot } from "./arcade-skill-bands/bots/rally";
import { bot as beatBot } from "./arcade-skill-bands/bots/beat";
import { bot as crossBot } from "./arcade-skill-bands/bots/cross";
import { Human } from "./arcade-skill-bands/human";

/** Games whose dealt stamp has no Overcharge any more. */
const OVERCHARGE_GONE = new Set<string>(["cross", "rally", "beat", "pinball"]);
let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const LEVELS = ["normal", "easy", "hard", "expert"] as const;
const levelOf = (l: string): Level | undefined => (l === "normal" ? undefined : (l as Level));

type AnyState = { tick: number; oc?: { from: number; to: number }; ocExtra?: number } & Record<string, unknown>;
type AnyGame = ArcadeGame<AnyState, unknown>;
interface Case {
  type: "pinball" | "rally" | "beat" | "cross";
  name: string;
  field: string;
  rev: number;
  /** The stamp dealt before, at Normal and at a level (Spacewalk's levels were crossRev 14). */
  before: (level: string) => number;
  pin: DealPin;
  gameFor: (rev: number, level?: Level) => AnyGame;
  units: (s: AnyState) => number;
  core: (s: AnyState) => number;
  coreMax: number;
  line: (s: AnyState) => string;
  bot: (args: never) => unknown;
  taps: boolean;
  checkpoint: (s: AnyState) => { tick: number; checksum: number };
  interval: number;
  replay: (seed: number, events: unknown[], score: number, endTick: number, checkpoints: unknown[], rev: number, level?: Level) => { score: number; flagged: boolean };
  /** Older stamps whose states must carry no window. */
  older: number[];
  /** Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15): a later stamp rooms deal now (its era pin, the stamp, and whether a demo on this stage's stamps still plays). */
  later?: { pin: DealPin; rev: number; demos: boolean };
}
const quiet = <T>(f: () => T): T => {
  const err = console.error;
  console.error = () => {};
  try {
    return f();
  } finally {
    console.error = err;
  }
};
const g = (f: unknown) => f as (rev: number, level?: Level) => AnyGame;
const s_ = <S>(f: (s: S) => unknown) => f as unknown as (s: AnyState) => never;

const corePoints = (parts: { key: string; points: number }[] | null) => parts?.find((p) => p.key === "core")?.points ?? 0;

const CASES: Case[] = [
  {
    type: "pinball",
    name: "Pinball",
    field: "pinRev",
    rev: PIN_REV_OVERCHARGE,
    before: () => 9,
    pin: "pinballPreOvercharge",
    gameFor: g(pinballGameForAny),
    units: (s) => Math.max(0, s.points as number),
    core: (s) => corePoints(pinballStdParts(s as never)),
    coreMax: 130,
    line: (s) => JSON.stringify(pinballStdParts(s as never)),
    bot: pinballBot as never,
    taps: false,
    checkpoint: s_(pinCheckpointAny),
    interval: PIN_CHECKPOINT_INTERVAL,
    replay: (seed, events, score, endTick, cps, rev, level) =>
      replayPinballRun(seed, encodePinballRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
    older: [7, 8, 9],
    later: { pin: "pinballPreCalls", rev: PIN_REV_BUILD, demos: false }, // pinRev 14 since 2 Jan 2027 (was PIN_REV_PLUNGER, PIN_REV_TALL)
  },
  {
    type: "rally",
    name: "Rally",
    field: "rallyRev",
    rev: RALLY_REV_OVERCHARGE,
    before: () => 14,
    pin: "rallyPreOvercharge",
    gameFor: g(rallyGameFor),
    units: (s) => s.goldHits as number,
    core: (s) => corePoints(rallyStdParts(s as never)),
    coreMax: 130,
    line: (s) => JSON.stringify(rallyStdParts(s as never)),
    bot: rallyBot as never,
    taps: false,
    checkpoint: s_(rallyCheckpoint),
    interval: RALLY_CHECKPOINT_INTERVAL,
    replay: (seed, events, score, endTick, cps, rev, level) =>
      replayRallyRun(seed, encodeRallyRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
    older: [12, 13, 14],
    later: { pin: "rallyPreRedesign", rev: 18, demos: false }, // rallyRev 18 since 2 Jan 2027 (was rev: 17); rallyRev 17 since 22 Dec 2026 (was rev: 16); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
  },
  {
    type: "beat",
    name: "Tempo",
    field: "beatRev",
    rev: BEAT_REV_OVERCHARGE,
    before: () => 13,
    pin: "beatPreOvercharge",
    gameFor: g(beatGameFor),
    units: s_(beatQuarters),
    core: (s) => corePoints(beatStdParts(s as never)),
    coreMax: 130,
    line: (s) => JSON.stringify(beatStdParts(s as never)),
    bot: beatBot as never,
    taps: false,
    checkpoint: s_(beatCheckpoint),
    interval: BEAT_CHECKPOINT_INTERVAL,
    replay: (seed, events, score, endTick, cps, rev, level) =>
      replayBeatRun(seed, encodeBeatRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
    older: [11, 12, 13],
    later: { pin: "beatPreRedesign", rev: 17, demos: false }, // beatRev 17 since 2 Jan 2027, the difficulty pass (was rev: 16); beatRev 16 since 22 Dec 2026 (was rev: 15, demos: true); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)
  },
  {
    type: "cross",
    name: "Spacewalk",
    field: "crossRev",
    rev: CROSS_REV_OVERCHARGE,
    before: (l) => (l === "normal" ? 13 : 14),
    pin: "crossPreOvercharge",
    gameFor: g(crossGameFor),
    units: (s) => crossTotalLanes(s as never) + 2 * (s.crossings as number),
    core: (s) => crossFlowScore(s as never).core,
    coreMax: 150,
    line: (s) => JSON.stringify(crossBandParts(s as never)),
    bot: crossBot as never,
    taps: false,
    checkpoint: s_(crossCheckpoint),
    interval: CROSS_CHECKPOINT_INTERVAL,
    replay: (seed, events, score, endTick, cps, rev, level) =>
      replayCrossRun(seed, encodeCrossRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
    older: [12, 13, 14],
    later: { pin: "crossPreRedesign", rev: 20, demos: false }, // crossRev 20 since 2 Jan 2027 (was rev: 19); crossRev 19 since 26 Dec 2026 (was rev: 18); Changed under Joe's rule of 24 Dec 2026 (crossRev 18 is dealt, on its own rules; had no later stamp)
  },
];

const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
/**
 * --part=k/n (24 Dec 2026): Spacewalk's 200 opening states are 800 full courses to generate (~4.5 min whole). Part 1 runs
 * every check but those of the seeds it does not own; each other part starts only its own seeds' states, on every game.
 * Together the n parts start exactly the 200 seeds a whole run does.
 */
const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
if (!(PARTS >= 1 && PART >= 1 && PART <= PARTS)) {
  console.log(`FAIL: bad --part=${PART}/${PARTS}`);
  process.exit(1);
}
for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type))) {
  const t0 = Date.now();
  const n0 = checks;
  const f0 = failures.length;
  const T = c.name;

  /* 1. The deal */
  const dealt: Record<string, number[]> = {};
  for (const level of LEVELS) {
    let same = 0;
    dealt[level] = [];
    for (let n = 0; n < 8; n++) {
      const opts = level === "normal" ? undefined : { level };
      const now = withSeededRandom(9600 + n, () => withDealOptions({ pins: c.later ? [c.later.pin] : [] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>; // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (the stage's stamp under the later stamp's era pin)
      const before = withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
      if (now[c.field] === c.rev && before[c.field] === c.before(level) && now.seed === before.seed && now.level === before.level) same++;
      dealt[level]!.push(now.seed as number);
    }
    ok(same === 8, `${T} ${level}: 8 of 8 deals are ${c.field} ${c.rev} on ${c.field} ${c.before(level)}'s seed; ${c.pin} deals ${c.field} ${c.before(level)} (${same})`);
  }
  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.later?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${c.later?.rev ?? c.rev}`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (c.rev → c.later?.rev ?? c.rev)
  ok(new RegExp(`${c.field}=${c.later?.rev ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (c.rev → c.later?.rev ?? c.rev)

  /* 2. The window */
  {
    const runTicks = c.gameFor(c.rev).runTicks;
    let inside = 0;
    const starts = new Set<number>();
    let begun = 0;
    for (let k = 1; k <= 200; k++) {
      const seed = k * 7919;
      const w = ocWindow(seed, runTicks);
      starts.add(w.from);
      if (w.to - w.from === OC_TICKS && w.from >= runTicks / 4 && w.to <= (runTicks * 65) / 100) inside++;
      if (k % PARTS !== PART - 1) continue;
      for (const l of LEVELS) {
        const s = c.gameFor(c.rev, levelOf(l)).init(seed);
        if (JSON.stringify(s.oc) !== JSON.stringify(w) || s.ocExtra !== 0) {
          ok(false, `${T} seed ${seed} ${l}: starts with the seed's window`);
          break;
        }
      }
      begun++;
    }
    ok(inside === 200, `${T}: 200 of 200 windows are 8 s, inside 25 %–65 % of the ${runTicks / 60} s run (${inside})`);
    ok(starts.size > 80, `${T}: the start moves with the seed (${starts.size} different starts over 200 seeds)`);
    ok(begun === Math.floor((200 - (PART - 1)) / PARTS) + (PART > 1 ? 1 : 0), `${T}: ${begun} seeds' states started in part ${PART}/${PARTS}`);
  }
  if (PART > 1) {
    console.log(`  ${T}: part ${PART}/${PARTS}'s opening states, ${checks - n0} checks, ${failures.length - f0} failed (${Date.now() - t0} ms)`);
    continue;
  }

  /* 3. The same play */
  let played = 0;
  let withExtra = 0;
  for (const level of LEVELS) {
    for (const [i, skill] of (["weak", "good", "elite"] as const).entries()) {
      const seed = dealt[level]![i]!;
      const old = c.before(level);
      const g0 = c.gameFor(old, levelOf(level));
      const g1 = c.gameFor(c.rev, levelOf(level));
      const out = c.bot({ game: g0, seed, rev: old, human: new Human(c.type, seed, skill), fixes: true } as never) as { taps?: number[]; events?: { t: number }[] };
      const taps = new Set(out.taps ?? []);
      const byTick = new Map((out.events ?? []).map((e) => [e.t, e]));
      const input = (t: number) => (c.taps ? taps.has(t) : (byTick.get(t) ?? null));
      const label = `${T} ${level} ${skill} seed ${seed}`;
      let a = g0.init(seed);
      let b = g1.init(seed);
      let counted = 0;
      let diverged = false;
      const cps: unknown[] = [];
      while (!g0.isOver(a) && a.tick < g0.runTicks) {
        const unitsBefore = c.units(b);
        const t = a.tick + 1;
        a = g0.step(a, input(t));
        b = g1.step(b, input(t));
        if (ocActive(b.oc as never, b.tick)) counted += c.units(b) - unitsBefore;
        if (b.tick % c.interval === 0) cps.push(c.checkpoint(b));
        const { oc: _oc, ocExtra: _x, ...rest } = b;
        if (JSON.stringify(rest) !== JSON.stringify(a)) {
          ok(false, `${label}: ${c.field} ${c.rev} plays ${c.field} ${old} tick for tick (differs at tick ${a.tick})`);
          diverged = true;
          break;
        }
      }
      if (diverged) continue;
      played++;
      if ((b.ocExtra ?? 0) > 0) withExtra++;
      ok(g1.isOver(b) === g0.isOver(a), `${label}: both end together`);
      ok(b.ocExtra === counted, `${label}: exactly the units won inside the window are counted again (${b.ocExtra}, ${counted})`);
      const ca = c.core(a);
      const cb = c.core(b);
      ok(cb >= ca && cb <= c.coreMax, `${label}: core ${ca} → ${cb}, never above ${c.coreMax}`);
      const sa = g0.score(a);
      const sb = g1.score(b);
      ok(sb >= sa && sb - sa <= cb - ca, `${label}: the score never falls and rises by no more than the core (${sa} → ${sb}, core +${cb - ca})`);
      if ((b.ocExtra ?? 0) > 0) ok(c.line(b).includes("in Overcharge)"), `${label}: the reveal's line names the units counted twice`);
      ok(!c.line(a).includes("Overcharge"), `${label}: ${c.field} ${old}'s line is as before`);
      const log = c.taps ? [...taps].sort((x, y) => x - y) : (out.events ?? []).filter((e) => e.t <= b.tick);
      const replay = quiet(() => c.replay(seed, log, sb, b.tick, cps, c.rev, levelOf(level)));
      ok(replay.score === sb && !replay.flagged, `${label}: the server's replay on ${c.field} ${c.rev} scores ${sb} (${replay.score}${replay.flagged ? ", flagged" : ""})`);
    }
  }
  ok(played === 12 && withExtra > 0, `${T}: ${played} bot runs replayed on both stamps, ${withExtra} of them with units in Overcharge`);

  /* 4. Older stamps untouched */
  for (const rev of c.older) {
    const s = c.gameFor(rev).init(4242);
    ok(s.oc === undefined && s.ocExtra === undefined, `${T} ${c.field} ${rev}: no Overcharge on its state`);
  }
  {
    const s0 = c.gameFor(c.rev).init(4242);
    const { oc: _o, ocExtra: _e, ...plain } = s0;
    ok(c.checkpoint(plain as AnyState).checksum === c.checkpoint(c.gameFor(c.before("normal")).init(4242)).checksum, `${T}: without its window, ${c.field} ${c.rev}'s state checksums as ${c.field} ${c.before("normal")}'s`);
    ok(c.checkpoint(s0).checksum !== c.checkpoint(plain as AnyState).checksum, `${T}: ${c.field} ${c.rev}'s checksum carries the window`);
  }

  /* 5. The intro demo keeps playing */
  const demo = (rev: number): IntroDemoRow => ({ game_type: c.type, seed: 1, puzzle: { type: c.type, seed: 1, [c.field]: rev } as never, input_log: { run: "1|0||0|" }, start_tick: 0, length_ticks: 600 });
  const demosPlay = c.later?.demos ?? true; // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15): Rally's rallyRev 16 stops its older demos (the bigger ball)
  ok((acceptIntroDemo(c.type, demo(c.before("normal"))) !== null) === demosPlay, `${T}: a demo recorded on ${c.field} ${c.before("normal")} ${demosPlay ? "still plays" : `stops (${c.field} ${c.later?.rev} accepts only its own)`}`);
  ok((acceptIntroDemo(c.type, demo(c.rev)) !== null) === demosPlay, `${T}: a demo recorded on ${c.field} ${c.rev} ${demosPlay ? "plays" : "stops"}`);
  if (c.later) ok(acceptIntroDemo(c.type, demo(c.later.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.later.rev} plays`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15)

  /* 6. The words */
  const help = PUZZLE_INSTRUCTIONS[c.type]!;
  // The gameplay build (22 Dec 2026) takes Overcharge out of these games with their next stamp (crossRev 18): their help must not name it.
  if (OVERCHARGE_GONE.has(c.type)) ok(!help.how.some((h) => /Overcharge/.test(h.action + h.detail)) && !/Overcharge/.test(help.score), `${T}: the help no longer names Overcharge`);
  else ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);

  console.log(`  ${T} ${c.field} ${c.rev}: ${checks - n0} checks, ${failures.length - f0} failed (${Date.now() - t0} ms)`);
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`overcharge-o2-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`overcharge-o2-check: PASS (${checks} checks)`);
