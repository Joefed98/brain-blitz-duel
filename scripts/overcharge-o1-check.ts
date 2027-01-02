/**
 * overcharge-o1-check (stage 12 O1, 3 Dec 2026; docs/arcade-standard/snake.md, blockfall.md, hover.md, burst.md and
 * wavefront.md, each with a new top section): Overcharge on Meteor (snakeRev 17), Blockzone (blockfallRev 4), Hover
 * (hoverRev 13), Fission (burstRev 15) and Wavefront (wavRev 17). No browser, no database.
 *
 * For each game:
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
 *   bun scripts/overcharge-o1-check.ts [snake|blockfall|hover|burst|wavefront…]
 */
import { SNAKE_REV_RUSH } from "../src/lib/arcade/meteorRush"; // snakeRev 19 (31 Dec 2026, the rush)
import type { ArcadeGame } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ocActive, ocWindow, OC_TICKS } from "../src/lib/arcade/overcharge";
import {
  snakeCheckpoint,
  snakeCoreStars,
  snakeGameFor,
  snakeBandParts,
  snakeV16Parts,
  SNAKE_CHECKPOINT_INTERVAL,
  SNAKE_REV_OVERCHARGE,
} from "../src/lib/arcade/snake";
import { bfCheckpoint, blockfallGameFor, blockfallStdParts, BF_CHECKPOINT_INTERVAL, BLOCKFALL_REV_OVERCHARGE } from "../src/lib/arcade/blockfall";
import { hoverCheckpoint, hoverGameFor, hoverStandardBandParts, hoverStandardParts, HOVER_CHECKPOINT_INTERVAL, HOVER_REV_OVERCHARGE } from "../src/lib/arcade/hover";
import { burstCheckpoint, burstGameFor, burstStdBandParts, burstStdParts, BURST_CHECKPOINT_INTERVAL, BURST_REV_OVERCHARGE } from "../src/lib/arcade/burst";
import { wavCheckpoint, wavefrontGameFor, wavefrontStdParts, wavStdScore, wavStdUnits, WAV_CHECKPOINT_INTERVAL, WAV_REV_OVERCHARGE } from "../src/lib/arcade/wavefront";
import { encodeSnakeRun, replaySnakeRun } from "../src/lib/duel/snake";
import { encodeBlockfallRun, replayBlockfallRun } from "../src/lib/duel/blockfall";
import { encodeHoverRun, replayHoverRun } from "../src/lib/duel/hover";
import { encodeBurstRun, replayBurstRun } from "../src/lib/duel/burst";
import { encodeWavefrontRun, replayWavefrontRun } from "../src/lib/duel/wavefront";
import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra"; // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): setDealPin
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { acceptIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { withSeededRandom } from "../src/lib/duel/random";
import type { Level } from "../src/lib/levels/levels";
import { bot as snakeBot } from "./arcade-skill-bands/bots/snake";
import { bot as blockfallBot } from "./arcade-skill-bands/bots/blockfall";
import { bot as hoverBot } from "./arcade-skill-bands/bots/hover";
import { bot as burstBot } from "./arcade-skill-bands/bots/burst";
import { bot as wavefrontBot } from "./arcade-skill-bands/bots/wavefront";
import { Human } from "./arcade-skill-bands/human";

/** Games whose dealt stamp has no Overcharge any more. */
const OVERCHARGE_GONE = new Set<string>(["wavefront", "burst"]);
// Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): rooms deal later stamps now, so the Overcharge stamps' own eras are pinned.
setDealPin("blockfallPreChain", true); // blockfallRev 4
setDealPin("hoverPreZoom", true); // hoverRev 13
setDealPin("burstPreRedesign", true); // burstRev 15
setDealPin("wavPreRedesign", true); // wavRev 17
/** The stamps rooms deal today (each has its own check). */
const LIVE_REV: Partial<Record<string, number>> = { blockfall: 7, hover: 18, burst: 19, wavefront: 20 }; // Changed 2 Jan 2027 (routine consequence of hoverRev 18: hover was 17). Changed 31 Dec 2026 (routine consequence of hoverRev 17: hover was 16)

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
  type: "snake" | "blockfall" | "hover" | "burst" | "wavefront";
  name: string;
  field: string;
  rev: number;
  /** The stamp dealt before, at Normal and at a level (Blockzone's levels were blockfallRev 3). */
  before: (level: string) => number;
  pin: DealPin;
  /** The stamp dealt since, and the pin that deals this one again (Meteor: snakeRev 18 and 19 deal no Overcharge). */
  since?: { rev: number; pin: DealPin };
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

const CASES: Case[] = [
  {
    type: "snake",
    name: "Meteor",
    field: "snakeRev",
    rev: SNAKE_REV_OVERCHARGE,
    before: () => 16,
    pin: "snakePreOvercharge",
    since: { rev: SNAKE_REV_RUSH, pin: "snakePreLoops" },
    gameFor: g(snakeGameFor),
    units: s_(snakeCoreStars),
    core: (s) => snakeV16Parts(s as never).core,
    coreMax: 120,
    line: (s) => JSON.stringify(snakeBandParts(s as never)),
    bot: snakeBot as never,
    taps: false,
    checkpoint: s_(snakeCheckpoint),
    interval: SNAKE_CHECKPOINT_INTERVAL,
    replay: (seed, events, score, endTick, cps, rev, level) =>
      replaySnakeRun(seed, encodeSnakeRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
    older: [14, 15, 16],
  },
  {
    type: "blockfall",
    name: "Blockzone",
    field: "blockfallRev",
    rev: BLOCKFALL_REV_OVERCHARGE,
    before: (l) => (l === "normal" ? 2 : 3),
    pin: "blockfallPreOvercharge",
    gameFor: g(blockfallGameFor),
    units: (s) => s.lines as number,
    core: (s) => blockfallStdParts(s as never)!.find((p) => p.key === "core")!.points,
    coreMax: 95,
    line: (s) => JSON.stringify(blockfallStdParts(s as never)),
    bot: blockfallBot as never,
    taps: false,
    checkpoint: s_(bfCheckpoint),
    interval: BF_CHECKPOINT_INTERVAL,
    replay: (seed, events, score, endTick, cps, rev, level) =>
      replayBlockfallRun(seed, encodeBlockfallRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
    older: [1, 2, 3],
  },
  {
    type: "hover",
    name: "Hover",
    field: "hoverRev",
    rev: HOVER_REV_OVERCHARGE,
    before: () => 12,
    pin: "hoverPreOvercharge",
    gameFor: g(hoverGameFor),
    units: (s) => s.gates as number,
    core: (s) => hoverStandardParts(s as never).core,
    coreMax: 120,
    line: (s) => JSON.stringify(hoverStandardBandParts(s as never)),
    bot: hoverBot as never,
    taps: true,
    checkpoint: s_(hoverCheckpoint),
    interval: HOVER_CHECKPOINT_INTERVAL,
    replay: (seed, taps, score, endTick, cps, rev, level) =>
      replayHoverRun(seed, encodeHoverRun({ seed, claimedScore: score, inputs: taps as number[], endTick, checkpoints: cps as never }), rev, level),
    older: [10, 11, 12],
  },
  {
    type: "burst",
    name: "Fission",
    field: "burstRev",
    rev: BURST_REV_OVERCHARGE,
    before: () => 14,
    pin: "burstPreOvercharge",
    gameFor: g(burstGameFor),
    units: (s) => s.hits as number,
    core: (s) => burstStdParts(s as never).core,
    coreMax: 140,
    line: (s) => JSON.stringify(burstStdBandParts(s as never)),
    bot: burstBot as never,
    taps: false,
    checkpoint: s_(burstCheckpoint),
    interval: BURST_CHECKPOINT_INTERVAL,
    replay: (seed, events, score, endTick, cps, rev, level) =>
      replayBurstRun(seed, encodeBurstRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
    older: [12, 13, 14],
  },
  {
    type: "wavefront",
    name: "Wavefront",
    field: "wavRev",
    rev: WAV_REV_OVERCHARGE,
    before: () => 16,
    pin: "wavPreOvercharge",
    gameFor: g(wavefrontGameFor),
    units: s_(wavStdUnits),
    core: (s) => wavStdScore(s as never).core,
    coreMax: 150,
    line: (s) => JSON.stringify(wavefrontStdParts(s as never)),
    bot: wavefrontBot as never,
    taps: false,
    checkpoint: s_(wavCheckpoint),
    interval: WAV_CHECKPOINT_INTERVAL,
    replay: (seed, events, score, endTick, cps, rev, level) =>
      replayWavefrontRun(seed, encodeWavefrontRun({ seed, claimedScore: score, events: events as never, endTick, checkpoints: cps as never }), rev, level),
    older: [14, 15, 16],
  },
];

const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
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
      const now = withSeededRandom(9600 + n, () => withDealOptions({ pins: c.since ? [c.since.pin] : [] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
      const before = withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
      if (now[c.field] === c.rev && before[c.field] === c.before(level) && now.seed === before.seed && now.level === before.level) same++;
      dealt[level]!.push(now.seed as number);
    }
    ok(same === 8, `${T} ${level}: 8 of 8 deals are ${c.field} ${c.rev} on ${c.field} ${c.before(level)}'s seed; ${c.pin} deals ${c.field} ${c.before(level)} (${same})`);
  }
  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (LIVE_REV[c.type] ?? c.since?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${LIVE_REV[c.type] ?? c.since?.rev ?? c.rev}`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV
  ok(new RegExp(`${c.field}=${LIVE_REV[c.type] ?? c.since?.rev ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV

  /* 2. The window */
  {
    const runTicks = c.gameFor(c.rev).runTicks;
    let inside = 0;
    const starts = new Set<number>();
    for (let k = 1; k <= 200; k++) {
      const seed = k * 7919;
      const w = ocWindow(seed, runTicks);
      starts.add(w.from);
      if (w.to - w.from === OC_TICKS && w.from >= runTicks / 4 && w.to <= (runTicks * 65) / 100) inside++;
      for (const l of LEVELS) {
        const s = c.gameFor(c.rev, levelOf(l)).init(seed);
        if (JSON.stringify(s.oc) !== JSON.stringify(w) || s.ocExtra !== 0) {
          ok(false, `${T} seed ${seed} ${l}: starts with the seed's window`);
          break;
        }
      }
    }
    ok(inside === 200, `${T}: 200 of 200 windows are 8 s, inside 25 %–65 % of the ${runTicks / 60} s run (${inside})`);
    ok(starts.size > 80, `${T}: the start moves with the seed (${starts.size} different starts over 200 seeds)`);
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
  if (c.since) {
    ok(acceptIntroDemo(c.type, demo(c.before("normal"))) === null && acceptIntroDemo(c.type, demo(c.rev)) === null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} or ${c.rev} stays stopped`);
    ok(acceptIntroDemo(c.type, demo(c.since.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.since.rev} plays`);
  } else {
    ok(acceptIntroDemo(c.type, demo(c.before("normal"))) === null && acceptIntroDemo(c.type, demo(c.rev)) === null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} or ${c.rev} stays stopped`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): the intro plays only today's stamp
    ok(acceptIntroDemo(c.type, demo(LIVE_REV[c.type] ?? c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${LIVE_REV[c.type] ?? c.rev} plays`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV
  }

  /* 6. The words */
  const help = PUZZLE_INSTRUCTIONS[c.type]!;
  // Blockzone's blockfallRev 6 and Hover's hoverRev 16 (22 Dec 2026, the gameplay record) deal no Overcharge, so their help must not name it.
  if (c.type === "blockfall" || c.type === "hover") ok(!/overcharge/i.test(JSON.stringify(help)), `${T}: the help no longer names Overcharge`);
  else // The gameplay build (22 Dec 2026) takes Overcharge out of these games with their next stamp (wavRev 19): their help must not name it.
  if (OVERCHARGE_GONE.has(c.type)) ok(!help.how.some((h) => /Overcharge/.test(h.action + h.detail)) && !/Overcharge/.test(help.score), `${T}: the help no longer names Overcharge`);
  else if (c.since) ok(!/overcharge/i.test(JSON.stringify(help)), `${T}: the help no longer names Overcharge`);
  else ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);

  console.log(`  ${T} ${c.field} ${c.rev}: ${checks - n0} checks, ${failures.length - f0} failed (${Date.now() - t0} ms)`);
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`overcharge-o1-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`overcharge-o1-check: PASS (${checks} checks)`);
