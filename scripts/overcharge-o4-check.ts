/**
 * overcharge-o4-check (stage 12 O4, 4 Dec 2026; docs/arcade-standard/mahjong.md, tripeaks.md and pyramid.md, each with a
 * new top section, and docs/stage12/overcharge-pull-bonk.md): Overcharge on Mahjong (mahjongRev 4), Summit (tripeaksRev 5), Thirteen
 * (pyramidRev 5), Pull! (clayRev 12) and Bonk (whackRev 6). No browser, no database. overcharge-o3-check's six proofs, for
 * each game, with every game built from its dealt puzzle and level, and one more for the games with Undo and Reset:
 *
 *  1. The deal: rooms and every level deal the new stamp on exactly the puzzle the stamp before dealt (the same seed and
 *     level; Mahjong's levels on mahjongRev 3, its Normal on 2); its era pin deals the stamp before, as before;
 *     LIVE_BANDS (the three card games; Pull! and Bonk have no band entry) and the practice stamps follow.
 *  2. The window: one 8 s window a run (480 ticks) from the puzzle's seed alone, inside 25 %–65 % of the run, the same at
 *     every level and for every player.
 *  3. The same play: skill runs (weak, good, elite: the skill-band bots for the card games, the engine kits' players for
 *     Pull! and Bonk; every level, on dealt puzzles) on the stamp before, replayed on the new stamp tick for tick; only
 *     `oc`, `ocExtra` (and, with Undo, `ocHigh`) are added. Exactly the core units won inside the window are counted
 *     again; the core never passes its maximum; the score never falls and rises by no more than the core does; the
 *     server's replay of a new-stamp log scores as the sim says; the reveal's lines name the units counted twice.
 *  3c. Pull! and Bonk's stored parts: the grader stores the window's extra (`extra.depth.ocExtra`), so the reveal's
 *     engine rows add up to the stored score and name the units counted twice.
 *  3b. Undo and Reset (Mahjong, Thirteen, Summit's Easy): a unit taken inside the window, undone and taken again counts
 *     once (the most units held, `ocHigh`), and an undo never takes an extra back.
 *  4. Older stamps are untouched: no `oc` on their states, their checksums carry nothing new, the new stamp's does.
 *  5. The intro demo keeps playing: a demo recorded on the stamp before or on the new stamp plays.
 *  6. The words: the "?" help says what Overcharge is.
 *
 *   bun scripts/overcharge-o4-check.ts [mahjong|tripeaks|pyramid|clayshoot|whack…]
 */
import type { ArcadeGame, ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ocActive, ocWindow, OC_TICKS } from "../src/lib/arcade/overcharge";
import { mahjongCheckpoint, mahjongGameAt, mahjongParts, MAHJONG_BUTTON_UNDO, MAHJONG_CHECKPOINT_INTERVAL, MAHJONG_INPUT_BUTTON, MAHJONG_REV_OC } from "../src/lib/arcade/mahjong";
import { tpCheckpoint, tripeaksGameAt, tripeaksStdParts, TP_CHECKPOINT_INTERVAL, TP_INPUT_UNDO, TP_REV_OC } from "../src/lib/arcade/cards/tripeaks";
import { pyCheckpoint, pyramidGameAt, pyramidStdParts, PY_CHECKPOINT_INTERVAL, PY_INPUT_UNDO, PY_REV_OC } from "../src/lib/arcade/cards/pyramid";
import { clayCheckpoint, clayDepthScore, clayGameFor, clayOcUnits, CLAY_CHECKPOINT_INTERVAL, CLAY_REV_OC } from "../src/lib/arcade/clayShoot";
import { whackCheckpoint, whackDepthScore, whackGameFor, WHACK_CHECKPOINT_INTERVAL, WHACK_REV_OC } from "../src/lib/arcade/whack";
import { buildArcadeReveal } from "../src/lib/arcade/reveal";
import { encodeMahjongRun, replayMahjongRun } from "../src/lib/duel/mahjong";
import { encodePyramidRun, encodeTripeaksRun, replayPyramidRun, replayTripeaksRun } from "../src/lib/duel/cards";
import { decodeClayRun, encodeClayRun, replayClayRun } from "../src/lib/duel/clayShoot";
import { decodeWhackRun, encodeWhackRun, replayWhackRun } from "../src/lib/duel/whack";
import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { engineScoreLines } from "../src/lib/duel/engineBreakdown";
import { acceptIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { withSeededRandom } from "../src/lib/duel/random";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import type { PuzzleData } from "../src/lib/duel/types";
import { bot as mahjongBot } from "./arcade-skill-bands/bots/mahjong";
import { bot as tripeaksBot } from "./arcade-skill-bands/bots/tripeaks";
import { bot as pyramidBot } from "./arcade-skill-bands/bots/pyramid";
import { Human } from "./arcade-skill-bands/human";
import { KITS_ENGINE } from "./puzzle-fairness/kits-engine";
import { SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";
import { playBonk } from "./d3-speed-players";

// This check is about the Overcharge stamps; Summit tripeaksRev 8 (22 Dec 2026) has none, so its era before is pinned.
setDealPin("tripeaksPrePark", true); setDealPin("mahjongPreBridges", true);
// Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): one era further back, the Overcharge stamps themselves.
setDealPin("mahjongPreTurtle", true); // mahjongRev 4
setDealPin("tripeaksPreTable", true); // tripeaksRev 5
setDealPin("speedPreRedesign", true); // clayRev 12 and whackRev 6
/** The stamps dealt today (each has its own check); Thirteen is retired on pyramidRev 5. */
// Changed 25 Dec 2026 (Joe's standing rule): rooms deal clayRev 15 (the bigger clays and gulls, 24 Dec 2026); before: clayshoot: 14.
const LIVE_REV: Partial<Record<string, number>> = { mahjong: 6, tripeaks: 8, clayshoot: 15, whack: 8 };
let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
// This check proves clayRev 12 and whackRev 6: the Speed games' agreed stamps (22 Dec 2026) have their own checks.
pinSpeedPreAgreed(true);
const LEVELS = ["normal", "easy", "hard", "expert"] as const;
const SKILL_NAMES = ["weak", "good", "elite"] as const;

type Puzzle = Record<string, unknown> & { seed: number; level?: string; type: string };
type AnyState = { tick: number; oc?: { from: number; to: number }; ocExtra?: number; ocHigh?: number } & Record<string, unknown>;
type AnyGame = ArcadeGame<AnyState, ArcadeInputEvent | null>;
interface Case {
  type: "mahjong" | "tripeaks" | "pyramid" | "clayshoot" | "whack";
  name: string;
  field: string;
  rev: number;
  /** The stamp before at a level (Mahjong: 2 at Normal, 3 at a level). */
  before: (level: string) => number;
  pin: DealPin;
  gameFor: (puzzle: Puzzle, rev: number) => AnyGame;
  /** The game's own core count (a card game's can fall with Undo; the stamp counts its most, `ocHigh`). */
  units: (s: AnyState) => number;
  high: boolean;
  core: (s: AnyState) => [number, number];
  /** A skill run's input log on the stamp before. */
  play: (puzzle: Puzzle, game: AnyGame, skill: (typeof SKILL_NAMES)[number]) => ArcadeInputEvent[];
  checkpoint: (s: AnyState) => { tick: number; checksum: number };
  interval: number;
  replay: (puzzle: Puzzle, events: ArcadeInputEvent[], score: number, endTick: number, checkpoints: unknown[], rev: number) => Record<string, unknown> & { score: number; flagged: boolean };
  older: number[];
  /** The Undo input at a level, where the game has one. */
  undo?: (level: string) => ArcadeInputEvent | null;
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
const lvl = (p: Puzzle) => p.level ?? null;
const coreOf = (parts: { key: string; points: number; max: number }[] | null): [number, number] => {
  const p = parts?.find((x) => x.key === "core");
  return [p?.points ?? 0, p?.max ?? 0];
};
const run = (p: Puzzle, events: ArcadeInputEvent[], score: number, endTick: number, cps: unknown[]) => ({ seed: p.seed, claimedScore: score, events, endTick, checkpoints: cps as never });
const ev = (k: number, a = 0): ArcadeInputEvent => ({ t: 0, k, a, b: 0, c: 0, d: 0 }) as ArcadeInputEvent;
const SKILL_KIT = { weak: SKILLS.average, good: SKILLS.good, elite: SKILLS.near } as const;
const cardBot = (bot: unknown) => (p: Puzzle, game: AnyGame, skill: (typeof SKILL_NAMES)[number]) =>
  (quiet(() => (bot as (a: unknown) => { events?: ArcadeInputEvent[] })({ game, seed: p.seed, rev: 0, human: new Human(p.type, p.seed, skill), fixes: true })).events ?? []);
const clayKit = KITS_ENGINE.find((k) => k.type === "clayshoot")!;

const CASES: Case[] = [
  {
    type: "mahjong",
    name: "Mahjong",
    field: "mahjongRev",
    rev: MAHJONG_REV_OC,
    before: (level) => (level === "normal" ? 2 : 3),
    pin: "mahjongPreOvercharge",
    gameFor: (p, rev) => mahjongGameAt(rev, lvl(p)) as never,
    units: (s) => s.pairs as number,
    high: true,
    core: (s) => [mahjongParts(s as never).core, 150],
    play: cardBot(mahjongBot),
    checkpoint: (s) => mahjongCheckpoint(s as never),
    interval: MAHJONG_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayMahjongRun(p.seed, encodeMahjongRun(run(p, events, score, endTick, cps)), rev, lvl(p)) as never,
    older: [1, 2, 3],
    undo: () => ev(MAHJONG_INPUT_BUTTON, MAHJONG_BUTTON_UNDO),
  },
  {
    type: "tripeaks",
    name: "Summit",
    field: "tripeaksRev",
    rev: TP_REV_OC,
    before: () => 4,
    pin: "tripeaksPreOvercharge",
    gameFor: (p, rev) => tripeaksGameAt(rev, lvl(p)) as never,
    units: (s) => s.clearedCount as number,
    high: true,
    core: (s) => coreOf(tripeaksStdParts(s as never)),
    play: cardBot(tripeaksBot),
    checkpoint: (s) => tpCheckpoint(s as never),
    interval: TP_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayTripeaksRun(p.seed, encodeTripeaksRun(run(p, events, score, endTick, cps)), rev, lvl(p)) as never,
    older: [2, 3, 4],
    // Only Easy has Undo (three of them).
    undo: (level) => (level === "easy" ? ev(TP_INPUT_UNDO) : null),
  },
  {
    type: "pyramid",
    name: "Thirteen",
    field: "pyramidRev",
    rev: PY_REV_OC,
    before: () => 4,
    pin: "pyramidPreOvercharge",
    gameFor: (p, rev) => pyramidGameAt(rev, lvl(p)) as never,
    units: (s) => s.removed as number,
    high: true,
    core: (s) => coreOf(pyramidStdParts(s as never)),
    play: cardBot(pyramidBot),
    checkpoint: (s) => pyCheckpoint(s as never),
    interval: PY_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayPyramidRun(p.seed, encodePyramidRun(run(p, events, score, endTick, cps)), rev, lvl(p)) as never,
    older: [2, 3, 4],
    undo: () => ev(PY_INPUT_UNDO),
  },
  {
    type: "clayshoot",
    name: "Pull!",
    field: "clayRev",
    rev: CLAY_REV_OC,
    before: () => 11,
    pin: "clayPreOvercharge",
    gameFor: (p, rev) => clayGameFor(rev, (p.pullLevel as never) ?? null) as never,
    units: (s) => clayOcUnits(s as never),
    high: false,
    core: (s) => [clayDepthScore(s as never).base, 150],
    play: (p, _g, skill) => {
      const rng = makeRng(hashText(`o4:clay:${p.seed}:${skill}`));
      const played = quiet(() => clayKit.play(p as unknown as PuzzleData, rng, SKILL_KIT[skill], 60_000));
      const raw = played.steps[played.steps.length - 1]!.answer;
      return decodeClayRun(raw, p.clayRev as number).events;
    },
    checkpoint: (s) => clayCheckpoint(s as never),
    interval: CLAY_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayClayRun(p.seed, encodeClayRun(run(p, events, score, endTick, cps), rev), rev, (p.pullLevel as never) ?? null) as never,
    older: [9, 10, 11],
  },
  {
    type: "whack",
    name: "Bonk",
    field: "whackRev",
    rev: WHACK_REV_OC,
    before: () => 5,
    pin: "whackPreOvercharge",
    gameFor: (p, rev) => whackGameFor(rev, (p.bonkLevel as never) ?? null) as never,
    units: (s) => s.hits as number,
    high: false,
    core: (s) => [whackDepthScore(s as never).base, 150],
    play: (p, _g, skill) => {
      const rng = makeRng(hashText(`o4:whack:${p.seed}:${skill}`));
      const played = quiet(() => playBonk(p as unknown as PuzzleData, rng, SKILL_KIT[skill]));
      const raw = played.steps[played.steps.length - 1]!.answer;
      return decodeWhackRun(raw).events;
    },
    checkpoint: (s) => whackCheckpoint(s as never),
    interval: WHACK_CHECKPOINT_INTERVAL,
    replay: (p, events, score, endTick, cps, rev) => replayWhackRun(p.seed, encodeWhackRun(run(p, events, score, endTick, cps)), rev, (p.bonkLevel as never) ?? null) as never,
    older: [3, 4, 5],
  },
];

/** The state without what the new stamp adds. */
function plainOf(s: AnyState): AnyState {
  const { oc: _oc, ocExtra: _x, ocHigh: _h, ...rest } = s;
  return rest as AnyState;
}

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
      const now = quiet(() => withSeededRandom(9700 + n, () => generatePuzzle(c.type, opts as never))) as unknown as Puzzle;
      const before = quiet(() => withSeededRandom(9700 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never)))) as unknown as Puzzle;
      const { [c.field]: r1, ...restNow } = now;
      const { [c.field]: r0, ...restBefore } = before;
      if (r1 === c.rev && r0 === c.before(level) && JSON.stringify(restNow) === JSON.stringify(restBefore)) same++;
      dealt[level]!.push(now);
    }
    ok(same === 8, `${T} ${level}: 8 of 8 deals are ${c.field} ${c.rev} on ${c.field} ${c.before(level)}'s puzzle; ${c.pin} deals ${c.field} ${c.before(level)} (${same})`);
  }
  const band = (LIVE_BANDS as Record<string, { field: string; rev: number } | undefined>)[c.type];
  if (band) ok(band.field === c.field && band.rev === (LIVE_REV[c.type] ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${LIVE_REV[c.type] ?? c.rev}`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV
  ok(new RegExp(`${c.field}=${LIVE_REV[c.type] ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV

  /* 2. The window */
  {
    let inside = 0;
    let seeded = 0;
    let all = 0;
    const starts = new Set<number>();
    for (const [li, level] of LEVELS.entries()) {
      const runTicks = c.gameFor(dealt[level]![0]!, c.rev).runTicks;
      for (let k = 1; k <= 50; k++) {
        const w = ocWindow((k + 50 * li) * 7919, runTicks);
        starts.add(w.from);
        if (w.to - w.from === OC_TICKS && w.from >= runTicks / 4 && w.to <= (runTicks * 65) / 100) inside++;
      }
      for (const p of dealt[level]!) {
        all++;
        const s = c.gameFor(p, c.rev).init(p.seed);
        if (JSON.stringify(s.oc) === JSON.stringify(ocWindow(p.seed, runTicks)) && s.ocExtra === 0) seeded++;
      }
    }
    ok(inside === 200, `${T}: 200 of 200 windows are 8 s, inside 25 %–65 % of the level's run (${inside})`);
    ok(starts.size > 80, `${T}: the start moves with the seed (${starts.size} different starts)`);
    ok(seeded === all, `${T}: every dealt puzzle at every level starts with its seed's window (${seeded} of ${all})`);
  }

  /* 3. The same play */
  let played = 0;
  let withExtra = 0;
  let rowsWithOc = 0;
  for (const level of LEVELS) {
    for (const [i, skill] of SKILL_NAMES.entries()) {
      const p = dealt[level]![i]!;
      const seed = p.seed;
      const before = c.before(level);
      const g0 = c.gameFor({ ...p, [c.field]: before }, before);
      const g1 = c.gameFor(p, c.rev);
      const log = c.play({ ...p, [c.field]: before }, g0, skill);
      const byTick = new Map(log.map((e) => [e.t, e]));
      const label = `${T} ${level} ${skill} seed ${seed}`;
      let a = g0.init(seed);
      let b = g1.init(seed);
      let counted = 0;
      let high = c.units(b);
      let diverged = false;
      const cps: unknown[] = [];
      while (!g0.isOver(a) && a.tick < g0.runTicks) {
        const t = a.tick + 1;
        a = g0.step(a, byTick.get(t) ?? null);
        b = g1.step(b, byTick.get(t) ?? null);
        // The units counted: the most held so far (a card game's Undo can take some back), as many as it rose in the window.
        const u = c.units(b);
        if (u > high) {
          if (ocActive(b.oc as never, b.tick)) counted += u - high;
          high = u;
        }
        if (b.tick % c.interval === 0) cps.push(c.checkpoint(b));
        if (JSON.stringify(plainOf(b)) !== JSON.stringify(a)) {
          ok(false, `${label}: ${c.field} ${c.rev} plays ${c.field} ${before} tick for tick (differs at tick ${a.tick})`);
          diverged = true;
          break;
        }
      }
      if (diverged) continue;
      played++;
      if ((b.ocExtra ?? 0) > 0) withExtra++;
      ok(g1.isOver(b) === g0.isOver(a), `${label}: both end together`);
      ok(b.ocExtra === counted, `${label}: exactly the units won inside the window are counted again (${b.ocExtra}, ${counted})`);
      if (c.high) ok(b.ocHigh === high, `${label}: the stamp keeps the most units held (${b.ocHigh}, ${high})`);
      const [ca] = c.core(a);
      const [cb, max] = c.core(b);
      ok(cb >= ca && cb <= max, `${label}: core ${ca} → ${cb}, never above ${max}`);
      const sa = g0.score(a);
      const sb = g1.score(b);
      ok(sb >= sa && sb - sa <= cb - ca, `${label}: the score never falls and rises by no more than the core (${sa} → ${sb}, core +${cb - ca})`);
      const used = log.filter((e) => e.t <= b.tick);
      const replay = quiet(() => c.replay(p, used, sb, b.tick, cps, c.rev));
      ok(replay.score === sb && !replay.flagged, `${label}: the server's replay on ${c.field} ${c.rev} scores ${sb} (${replay.score}${replay.flagged ? ", flagged" : ""})`);
      const lines = buildArcadeReveal(c.type, replay, sb)?.lines.join(" | ") ?? "";
      if ((b.ocExtra ?? 0) > 0) ok(lines.includes("in Overcharge)"), `${label}: the reveal's lines name the units counted twice (${lines})`);
      if ((c.type === "clayshoot" || c.type === "whack") && (b.ocExtra ?? 0) > 0) {
        // The engine rows show only where they add up to the stored score (engineBreakdown.ts); the stamp before falls back
        // to its stored lines on some level and Bonk runs, so the new stamp must give rows wherever the stamp before did.
        const raw = c.type === "clayshoot" ? encodeClayRun(run(p, used, sb, b.tick, cps as never), c.rev) : encodeWhackRun(run(p, used, sb, b.tick, cps as never));
        const graded = quiet(() => gradeAnswer(p as unknown as PuzzleData, raw, 0)) as { score: number; extra?: Record<string, unknown> };
        const rows = engineScoreLines(c.type, graded.extra, [], graded.score, c.rev);
        const raw0 = c.type === "clayshoot" ? encodeClayRun(run(p, used, sa, a.tick, []), before) : encodeWhackRun(run(p, used, sa, a.tick, []));
        const graded0 = quiet(() => gradeAnswer({ ...p, [c.field]: before } as unknown as PuzzleData, raw0, 0)) as { score: number; extra?: Record<string, unknown> };
        const rows0 = engineScoreLines(c.type, graded0.extra, [], graded0.score, before);
        ok(graded.score === sb && (graded.extra?.["depth"] as { ocExtra?: number } | undefined)?.ocExtra === b.ocExtra, `${label}: the grader stores ${sb} and the window's ${b.ocExtra} (${graded.score})`);
        ok(rows0 === null || rows !== null, `${label}: the reveal's rows add up wherever ${c.field} ${before}'s did`);
        if (rows) {
          rowsWithOc++;
          ok(rows.join(" ").includes("in Overcharge)"), `${label}: the reveal's rows name the units counted twice (${rows[0]})`);
        }
      }
      const replay0 = quiet(() => c.replay({ ...p, [c.field]: before }, used, sa, a.tick, [], before));
      const lines0 = buildArcadeReveal(c.type, replay0, sa)?.lines.join(" | ") ?? "";
      ok(!lines0.includes("Overcharge"), `${label}: ${c.field} ${before}'s lines are as before`);
    }
  }
  ok(played === 12 && withExtra > 0, `${T}: ${played} skill runs replayed on both stamps, ${withExtra} of them with units in Overcharge`);
  if (c.type === "clayshoot" || c.type === "whack") ok(rowsWithOc >= 3, `${T}: ${rowsWithOc} reveals' engine rows carry the window`);

  /* 3b. Undo and Reset never count a unit twice */
  if (c.undo) {
    let tried = 0;
    for (const level of LEVELS) {
      const undo = c.undo(level);
      if (!undo) continue;
      for (const [i, skill] of SKILL_NAMES.entries()) {
        const p = dealt[level]![i]!;
        const g1 = c.gameFor(p, c.rev);
        const log = c.play({ ...p, [c.field]: c.before(level) }, c.gameFor({ ...p, [c.field]: c.before(level) }, c.before(level)), skill);
        const byTick = new Map(log.map((e) => [e.t, e]));
        let s = g1.init(p.seed);
        let since: ArcadeInputEvent[] = [];
        let found = false;
        while (!g1.isOver(s) && s.tick < g1.runTicks) {
          const t = s.tick + 1;
          const e = byTick.get(t) ?? null;
          const u0 = c.units(s);
          s = g1.step(s, e);
          if (e) since.push(e);
          if (c.units(s) > u0) {
            // A gain inside the window with room left: undo it, then take it again with the same taps.
            if (ocActive(s.oc as never, s.tick) && s.oc!.to - s.tick > since.length + 30) {
              found = true;
              break;
            }
            since = [];
          }
        }
        if (!found) continue;
        tried++;
        const label = `${T} ${level} ${skill} seed ${p.seed}`;
        const units1 = c.units(s);
        const extra1 = s.ocExtra ?? 0;
        const undone = g1.step(s, { ...undo, t: s.tick + 1 } as ArcadeInputEvent);
        ok(c.units(undone) < units1 && (undone.ocExtra ?? 0) === extra1, `${label}: Undo takes the unit back but not its extra (${units1} → ${c.units(undone)}, extra ${extra1} → ${undone.ocExtra})`);
        // Undo takes back the last action (a pair, a card, a King), so the last taps before the gain take it again: the
        // shortest run of them that does (one tap, or a select and a match).
        let u = undone;
        for (let n = 1; n <= since.length; n++) {
          u = undone;
          for (const e of since.slice(-n)) u = g1.step(u, { ...e, t: u.tick + 1 } as ArcadeInputEvent);
          if (c.units(u) >= units1) break;
        }
        ok(c.units(u) === units1, `${label}: the same taps take it again (${c.units(u)} of ${units1})`);
        ok((u.ocExtra ?? 0) === extra1 && u.ocHigh === units1, `${label}: taken again inside the window, it counts once (extra ${extra1} → ${u.ocExtra}, most held ${u.ocHigh})`);
      }
    }
    // Summit has Undo on Easy alone; Mahjong and Thirteen at every level.
    const want = c.type === "tripeaks" ? 2 : 6;
    ok(tried >= want, `${T}: ${tried} undo-and-take-again runs inside the window (at least ${want})`);
  }

  /* 4. Older stamps untouched */
  const p0 = dealt["normal"]![0]!;
  for (const rev of c.older) {
    const s = c.gameFor({ ...p0, [c.field]: rev }, rev).init(p0.seed);
    ok(s.oc === undefined && s.ocExtra === undefined && s.ocHigh === undefined, `${T} ${c.field} ${rev}: no Overcharge on its state`);
  }
  for (const level of LEVELS) {
    const p = dealt[level]![0]!;
    const s0 = c.gameFor(p, c.rev).init(p.seed);
    const b0 = c.gameFor({ ...p, [c.field]: c.before(level) }, c.before(level)).init(p.seed);
    ok(c.checkpoint(plainOf(s0)).checksum === c.checkpoint(b0).checksum, `${T} ${level}: without its window, ${c.field} ${c.rev}'s state checksums as ${c.field} ${c.before(level)}'s`);
    ok(c.checkpoint(s0).checksum !== c.checkpoint(plainOf(s0)).checksum, `${T} ${level}: ${c.field} ${c.rev}'s checksum carries the window`);
  }

  /* 5. The intro demo keeps playing */
  const demo = (rev: number): IntroDemoRow => ({ game_type: c.type, seed: 1, puzzle: { ...p0, [c.field]: rev } as never, input_log: { run: "1|0||0|" }, start_tick: 0, length_ticks: 600 });
  const demoBefore = c.type === "clayshoot" ? 10 : c.type === "whack" ? 4 : c.before("normal");
  if (c.type === "clayshoot" || c.type === "whack") ok(acceptIntroDemo(c.type, demo(demoBefore)) === null && acceptIntroDemo(c.type, demo(c.rev)) === null, `${T}: a demo recorded on ${c.field} ${demoBefore} or ${c.rev} stays stopped`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): the intro plays only today's stamp
  else ok(acceptIntroDemo(c.type, demo(demoBefore)) !== null, `${T}: a demo recorded on ${c.field} ${demoBefore} still plays`);
  ok(acceptIntroDemo(c.type, demo(LIVE_REV[c.type] ?? c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${LIVE_REV[c.type] ?? c.rev} plays`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV

  /* 6. The words */
  const help = PUZZLE_INSTRUCTIONS[c.type as keyof typeof PUZZLE_INSTRUCTIONS]!;
  ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);

  console.log(`  ${T} ${c.field} ${c.rev}: ${checks - n0} checks, ${failures.length - f0} failed (${Date.now() - t0} ms)`);
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`overcharge-o4-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`overcharge-o4-check: PASS (${checks} checks)`);
