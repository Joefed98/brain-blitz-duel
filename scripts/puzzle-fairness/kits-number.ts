/**
 * Player kits for the Number group (scripts/puzzle-fairness/kit.ts): Exact,
 * Operator, Counterweight, Integer Pyramid, Trail, Brimful, Checkout, Ballpark.
 * Every answer is built exactly as the phone's Stage encodes its draft or
 * submit; nothing here scores (run.ts grades through gradeAnswer).
 */
import type {
  BalancePuzzleData,
  CheckoutPuzzleData,
  CheckoutStageData,
  EquationPuzzleData,
  MeasureBoardData,
  MeasurePuzzleData,
  NumberPyramidPuzzleData,
  NumlinePuzzleData,
  Operator,
  TargetNumberPuzzleData,
  TrailPuzzleData,
} from "../../src/lib/duel/types";
import { targetRoundPuzzle, targetRoundsOf, joinTargetRounds, usesTargetRounds } from "../../src/lib/duel/targetRounds";
import { exactMinTiles } from "../../src/lib/duel/standard/number.server";
import { applyOperation, LARGE_TILES, decodeSteps, replayTargetSteps, encodeSteps, TARGET_OPERATORS } from "../../src/lib/duel/target";
import { equationStageCorrect, joinStages } from "../../src/lib/duel/stagedRounds";
import { gapSlots, gapStageCorrect, joinGapSegment, splitGapSegment, usesOperatorGaps } from "../../src/lib/duel/operatorGaps";
import { balancePlaceLimits, equationTryLimit, joinCountSuffix } from "../../src/lib/duel/moveLimits";
import { balanceGroupScales, balanceSharedDealt, balanceSpotOf, replayBalanceShared, type BalanceSharedPuzzle } from "../../src/lib/duel/balanceShared";
import { balanceDeadEnds, balanceSets } from "../../src/lib/duel/balanceShared.server";
import { encodeBalance, scalePegs, scaleSolved, type Placement } from "../../src/lib/duel/balance";
import { npPairBoard, npPairFits, pyramidPairsDealt, pyramidPairsSolution, replayPyramidPairs, type PyramidPairsPuzzle } from "../../src/lib/duel/pyramidPairs";
import { npPairPerson } from "../../src/lib/duel/pyramidPairs.server";
import { NP_SET_SIZE, npCells, npComplete, npEncodeRound, type NpPlacements } from "../../src/lib/duel/numberPyramid";
import { trComplete, trEncode, trSlots, trTapPath, trUndoPlayer, TR_CELLS } from "../../src/lib/duel/trail";
import {
  encodeMeasureRound,
  measureActions,
  measureApply,
  measureSolved,
  type MeasureAction,
} from "../../src/lib/duel/measure";
import {
  CHECKOUT_BULL,
  CHECKOUT_STANDARD,
  checkoutBustFreeOrder,
  checkoutOptions,
  checkoutValid,
  decodeCheckoutDarts,
  encodeCheckoutDarts,
  joinCheckoutRound,
  type CheckoutDart,
} from "../../src/lib/duel/checkout";
import { checkoutLogDone, checkoutLookahead, checkoutPath, checkoutWedgesDealt, replayCheckoutLog } from "../../src/lib/duel/checkoutWedges";
import { checkoutBust } from "../../src/lib/duel/numberOverhaul";
import { checkoutLevelsBoard } from "../../src/lib/duel/numberLevels";
import { puzzleLevel } from "../../src/lib/levels/levels";
import { nameAt, nameSpot } from "../../src/lib/duel/ballparkNames";
import { BALLPARK_LINE_MS, encodeNumline, numlineHiddenEnd, numlineShare, numlineValue, NUMLINE_SCALE, NUMLINE_TOTAL, NUMLINE_ITEMS } from "../../src/lib/duel/numline";
import { atLevel, thinkMs, type Play, type Skill, type PuzzleKit, type Rng, type SpamPlay, type Step } from "./kit";

/** The phone's "CORRECT" hold between stages (StageCorrect.tsx STAGE_CORRECT_HOLD_MS). */
const HOLD_MS = 1000;
/** One mindless tap on a phone. */
const TAP_MS = 350;

/** A tiny step recorder: a clock and the answers after each action. */
function recorder() {
  const steps: Step[] = [];
  let t = 0;
  return {
    steps,
    get t() { return t; },
    wait(ms: number) { t += ms; },
    push(answer: string) { steps.push({ answer, atMs: t }); },
  };
}

/* ================================ Exact ================================ */

interface TStep { a: number; b: number; operator: Operator }

function targetPool(tiles: number[], steps: TStep[]): number[] {
  let pool = [...tiles];
  for (const s of steps) {
    const i = pool.indexOf(s.a);
    const rest = pool.filter((_, k) => k !== i);
    const j = rest.indexOf(s.b);
    pool = [...rest.filter((_, k) => k !== j), applyOperation(s.a, s.b, s.operator)!];
  }
  return pool;
}

function randomTargetStep(pool: number[], rng: Rng): TStep | null {
  for (let tries = 0; tries < 40; tries++) {
    const i = rng.below(pool.length);
    let j = rng.below(pool.length - 1);
    if (j >= i) j++;
    const operator = rng.pick(TARGET_OPERATORS);
    if (applyOperation(pool[i]!, pool[j]!, operator) !== null) return { a: pool[i]!, b: pool[j]!, operator };
  }
  return null;
}

/** Exact's levels: how much longer than Normal each step's search takes (Normal 1). */
const TARGET_LEVEL_SEARCH = { easy: 0.8, hard: 2.6, expert: 3.0 } as const;

const singleTargetKit: PuzzleKit = {
  type: "target",
  nothing: () => encodeSteps([]),
  spam(p, rng, limitMs) {
    const puzzle = p as TargetNumberPuzzleData;
    const out: SpamPlay[] = [];
    // Random legal steps (tile, operator, tile ≈ 1.5 s), Reset at one tile; hitting the target locks.
    {
      let steps: TStep[] = [];
      let t = 0;
      let final: string | null = null;
      while (t < limitMs) {
        const pool = targetPool(puzzle.tiles, steps);
        if (pool.length < 2) { steps = []; t += TAP_MS; continue; }
        const s = randomTargetStep(pool, rng);
        t += 3 * TAP_MS + 400;
        if (!s) { steps = []; continue; }
        if (t > limitMs) break;
        steps.push(s);
        if (applyOperation(s.a, s.b, s.operator) === puzzle.target) { final = encodeSteps(steps); break; }
      }
      out.push({ label: "random-steps", answer: final ?? encodeSteps(steps) });
    }
    // One random chain down to a single tile, left there.
    {
      const steps: TStep[] = [];
      for (;;) {
        const pool = targetPool(puzzle.tiles, steps);
        if (pool.length < 2) break;
        const s = randomTargetStep(pool, rng);
        if (!s) break;
        steps.push(s);
        if (applyOperation(s.a, s.b, s.operator) === puzzle.target) break;
      }
      out.push({ label: "one-random-chain", answer: encodeSteps(steps) });
    }
    // Multiply the two biggest tiles together (the "get big fast" mash).
    {
      const sorted = [...puzzle.tiles].sort((a, b) => b - a);
      out.push({ label: "multiply-biggest", answer: encodeSteps([{ a: sorted[0]!, b: sorted[1]!, operator: "×" }]) });
    }
    return out;
  },
  play(p, rng, skill) {
    // BASE 8 s per step: a good player finds a five-step exact chain in ~40 s.
    const puzzle = p as TargetNumberPuzzleData;
    // Exact's levels (targetLevels.server.ts): the kit knows the route, so a level's search is its think time: Hard
    // needs every number (a longer hunt for the one route), Expert has no large number to build from.
    const BASE = 8 * (TARGET_LEVEL_SEARCH[puzzleLevel(puzzle) as keyof typeof TARGET_LEVEL_SEARCH] ?? 1);
    const rec = recorder();
    const steps: TStep[] = [];
    for (const want of puzzle.solution) {
      if (rng.chance(skill.err)) {
        // A dead-end step: tried, judged worse, undone.
        const pool = targetPool(puzzle.tiles, steps);
        const wrong = randomTargetStep(pool, rng);
        if (wrong && !(wrong.a === want.a && wrong.b === want.b && wrong.operator === want.operator)) {
          rec.wait(thinkMs(rng, BASE * 0.6, skill));
          steps.push(wrong);
          rec.push(encodeSteps(steps));
          if (applyOperation(wrong.a, wrong.b, wrong.operator) === puzzle.target) return { steps: rec.steps };
          rec.wait(thinkMs(rng, BASE * 0.5, skill));
          steps.pop();
          rec.push(encodeSteps(steps));
        }
      }
      rec.wait(thinkMs(rng, BASE, skill));
      steps.push({ a: want.a, b: want.b, operator: want.operator });
      rec.push(encodeSteps(steps));
    }
    return { steps: rec.steps };
  },
};

/* ================================ Exact ================================ */

/**
 * Exact's round of targets in a row (targetRounds.ts): each target played by the kit (kits-number.ts targetKit: 8 s a
 * step for a good player, the stored route with dead ends at skill.err) at the search time its kind of board takes, the
 * kit's own level factors read by the board, not the level: a target that needs all six from one large number is the
 * kit's Hard (2.6 ×), one from small numbers only is its Expert (3 ×), one large and five or six numbers its Hard, and a
 * Normal-style target today's Normal (1 ×). Targets are played in turn, the next rack after the hit's 1.1 s hold. A
 * one-target puzzle plays the kit as it always has.
 */
const TARGET_ROUND_HOLD_MS = 1100;

function targetKind(tiles: readonly number[], target: number): "normal" | "hard" | "expert" {
  const large = tiles.filter((t) => LARGE_TILES.includes(t)).length;
  const min = exactMinTiles(tiles, target);
  if (min >= 6 && large === 0) return "expert";
  if (min >= 5 && large <= 1) return "hard";
  return "normal";
}

function targetPlayer(p: unknown, rng: Rng, skill: Skill, limitMs: number): Play {
  const puzzle = p as TargetNumberPuzzleData;
  const kit = singleTargetKit;
  if (!usesTargetRounds(puzzle)) return kit.play(puzzle, rng, skill, limitMs);
  const rounds = targetRoundsOf(puzzle);
  const steps: Step[] = [];
  const done: string[] = [];
  let t = 0;
  for (let i = 0; i < rounds.length; i++) {
    const one = targetRoundPuzzle(puzzle, i);
    const kind = targetKind(one.tiles, one.target);
    const tagged = (kind === "normal" ? one : { ...one, level: kind }) as TargetNumberPuzzleData;
    const play = kit.play(tagged, rng, skill, limitMs);
    let last = "";
    for (const st of play.steps) {
      steps.push({ answer: joinTargetRounds([...done, st.answer]), atMs: t + st.atMs });
      last = st.answer;
    }
    t += play.steps.length ? play.steps[play.steps.length - 1]!.atMs : 0;
    if (replayTargetSteps(one.tiles, one.target, decodeSteps(last)).distance !== 0) break;
    done.push(last);
    t += TARGET_ROUND_HOLD_MS;
  }
  return { steps };
}

const targetKit: PuzzleKit = { ...singleTargetKit, play: targetPlayer };

/* =============================== Operator =============================== */

function equationOps(stage: { numbers: number[]; target: number }, stored: Operator[] | undefined): Operator[] {
  if (stored && equationStageCorrect(stage.numbers, stage.target, stored.join(","))) return stored;
  // Fallback: exhaustive search (4^(n-1) ≤ 256).
  const n = stage.numbers.length - 1;
  for (let code = 0; code < 4 ** n; code++) {
    const ops = Array.from({ length: n }, (_, i) => TARGET_OPERATORS[Math.floor(code / 4 ** i) % 4]!);
    if (equationStageCorrect(stage.numbers, stage.target, ops.join(","))) return ops;
  }
  return stored ?? [];
}

/** equationRev 1: the answer ends "#" and the full tries per equation (moveLimits.ts). */
function equationEncode(puzzle: EquationPuzzleData, answers: string[], tries: number[]): string {
  const body = joinStages(answers, puzzle.stages.length);
  return equationTryLimit(puzzle) !== null ? joinCountSuffix(body, tries) : body;
}

/* Operator's gaps (gapsRev 1, operatorGaps.ts): fills per gap in reading order. */
function gapAnswer(puzzle: EquationPuzzleData, st: number): string[] {
  const stage = puzzle.stages[st]!;
  const n = gapSlots(stage).length;
  const stored = splitGapSegment(puzzle.gapAnswers?.[st] ?? "", n);
  return stored;
}

/** A wrong fill for gap k: another sign, or another tray number not used elsewhere. */
function gapSlip(stage: EquationPuzzleData["stages"][number], fills: (string | null)[], k: number, want: string, rng: Rng): string {
  const slot = gapSlots(stage)[k]!;
  if (slot.kind === "sign") return rng.pick(TARGET_OPERATORS.filter((o) => o !== want));
  const free = (stage.tray ?? []).map(String).filter((v) => v !== want);
  const usedElsewhere = fills.filter((f, i) => i !== k && f).map(String);
  const left = free.filter((v) => {
    const i = usedElsewhere.indexOf(v);
    if (i >= 0) {
      usedElsewhere.splice(i, 1);
      return false;
    }
    return true;
  });
  return left.length ? rng.pick(left) : want;
}

function gapsPlay(puzzle: EquationPuzzleData, rng: Rng, skill: Parameters<PuzzleKit["play"]>[2]) {
  // BASE 4 s per gap (a number gap means trying tray numbers in your head: 1.4× that).
  const BASE = 4;
  const total = puzzle.stages.length;
  const cap = equationTryLimit(puzzle) ?? Infinity;
  const rec = recorder();
  const answers = Array.from({ length: total }, () => "");
  const tries = puzzle.stages.map(() => 0);
  for (let st = 0; st < total; st++) {
    const stage = puzzle.stages[st]!;
    const slots = gapSlots(stage);
    const want = gapAnswer(puzzle, st);
    const fills: (string | null)[] = slots.map(() => null);
    const draft = () => equationEncode(puzzle, answers.map((a, i) => (i === st ? joinGapSegment(fills) : a)), tries);
    for (let k = 0; k < slots.length; k++) {
      rec.wait(thinkMs(rng, slots[k]!.kind === "number" ? BASE * 1.4 : BASE, skill));
      fills[k] = rng.chance(skill.err) ? gapSlip(stage, fills, k, want[k]!, rng) : want[k]!;
      if (k === slots.length - 1) tries[st]!++;
      rec.push(draft());
    }
    let guard = 0;
    while (!gapStageCorrect(stage, joinGapSegment(fills)) && tries[st]! < cap && guard++ < 10) {
      rec.wait(thinkMs(rng, BASE, skill));
      const bad = fills.findIndex((f, i) => f !== want[i]);
      if (bad < 0) break;
      fills[bad] = null;
      rec.wait(TAP_MS + 200);
      rec.push(draft());
      rec.wait(thinkMs(rng, BASE * 0.4, skill));
      fills[bad] = want[bad]!;
      tries[st]!++;
      rec.push(draft());
    }
    answers[st] = joinGapSegment(fills);
    if (st < total - 1) rec.wait(HOLD_MS);
  }
  return { steps: rec.steps };
}

function gapsSpam(puzzle: EquationPuzzleData, rng: Rng): SpamPlay[] {
  const randomFill = (stage: EquationPuzzleData["stages"][number]) => {
    const tray = rng.shuffle((stage.tray ?? []).map(String));
    return joinGapSegment(gapSlots(stage).map((s) => (s.kind === "sign" ? rng.pick(TARGET_OPERATORS) : tray.pop() ?? "")));
  };
  const out: SpamPlay[] = [];
  out.push({ label: "random-next", answer: equationEncode(puzzle, puzzle.stages.map(randomFill), puzzle.stages.map(() => 1)) });
  // Three random fills per equation (the try limit), the last one kept.
  const answers: string[] = [];
  const tries: number[] = [];
  for (const stage of puzzle.stages) {
    let fill = "";
    let n = 0;
    for (let t = 0; t < (equationTryLimit(puzzle) ?? 3); t++) {
      fill = randomFill(stage);
      n++;
      if (gapStageCorrect(stage, fill)) break;
    }
    answers.push(fill);
    tries.push(n);
  }
  out.push({ label: "random-tries", answer: equationEncode(puzzle, answers, tries) });
  out.push({ label: "all-plus", answer: equationEncode(puzzle, puzzle.stages.map((stage) => { const tray = (stage.tray ?? []).map(String); return joinGapSegment(gapSlots(stage).map((s) => (s.kind === "sign" ? "+" : tray.shift() ?? ""))); }), puzzle.stages.map(() => 1)) });
  return out;
}

const equationKit: PuzzleKit = {
  type: "equation",
  nothing: (p) => equationEncode(p as EquationPuzzleData, Array.from({ length: (p as EquationPuzzleData).stages.length }, () => ""), (p as EquationPuzzleData).stages.map(() => 0)),
  spam(p, rng, limitMs) {
    const puzzle = p as EquationPuzzleData;
    if (usesOperatorGaps(puzzle)) return gapsSpam(puzzle, rng);
    const total = puzzle.stages.length;
    const cap = equationTryLimit(puzzle) ?? Infinity;
    const out: SpamPlay[] = [];
    // Random operator in every slot, then Next, every stage (one try each).
    out.push({
      label: "random-next",
      answer: equationEncode(puzzle, puzzle.stages.map((s) => Array.from({ length: s.numbers.length - 1 }, () => rng.pick(TARGET_OPERATORS)).join(",")), puzzle.stages.map(() => 1)),
    });
    // The same operator everywhere.
    out.push({ label: "all-plus", answer: equationEncode(puzzle, puzzle.stages.map((s) => Array(s.numbers.length - 1).fill("+").join(",")), puzzle.stages.map(() => 1)) });
    // Brute force: odometer through every combination (clear + tap per changed slot); a hit auto-advances.
    // From equationRev 1 every full set is a try, and after the last try the equation locks: Next.
    {
      const answers = Array.from({ length: total }, () => "");
      const tries = puzzle.stages.map(() => 0);
      let t = 0;
      let stage = 0;
      let live = "";
      outer: while (stage < total) {
        const s = puzzle.stages[stage]!;
        const n = s.numbers.length - 1;
        let prev: Operator[] | null = null;
        for (let code = 0; code < 4 ** n && tries[stage]! < cap; code++) {
          const ops = Array.from({ length: n }, (_, i) => TARGET_OPERATORS[Math.floor(code / 4 ** (n - 1 - i)) % 4]!);
          const changed = prev ? ops.filter((o, i) => o !== prev![i]).length : n;
          t += changed * (prev ? 2 : 1) * TAP_MS;
          if (t > limitMs) break outer;
          prev = ops;
          live = ops.join(",");
          tries[stage]!++;
          if (equationStageCorrect(s.numbers, s.target, live)) {
            answers[stage] = live;
            live = "";
            t += HOLD_MS;
            stage++;
            continue outer;
          }
        }
        // Out of tries (or nothing found): Next.
        answers[stage] = live;
        live = "";
        t += TAP_MS;
        stage++;
      }
      if (stage < total) answers[stage] = live;
      out.push({ label: "brute-force", answer: equationEncode(puzzle, answers, tries) });
    }
    return out;
  },
  play(p, rng, skill) {
    // BASE 3.5 s per operator slot: a stage of 2–4 slots is read and filled in ~7–14 s.
    const BASE = 3.5;
    const puzzle = p as EquationPuzzleData;
    if (usesOperatorGaps(puzzle)) return gapsPlay(puzzle, rng, skill);
    const total = puzzle.stages.length;
    const cap = equationTryLimit(puzzle) ?? Infinity;
    const rec = recorder();
    const answers = Array.from({ length: total }, () => "");
    const tries = puzzle.stages.map(() => 0);
    for (let st = 0; st < total; st++) {
      const stage = puzzle.stages[st]!;
      const want = equationOps(stage, puzzle.operators?.[st]);
      const slots: (Operator | null)[] = Array(want.length).fill(null);
      const draft = () => equationEncode(puzzle, answers.map((a, i) => (i === st ? slots.filter(Boolean).join(",") : a)), tries);
      for (let i = 0; i < want.length; i++) {
        rec.wait(thinkMs(rng, BASE, skill));
        slots[i] = rng.chance(skill.err) ? rng.pick(TARGET_OPERATORS.filter((o) => o !== want[i])) : want[i]!;
        if (i === want.length - 1) tries[st]!++; // a full set is a try
        rec.push(draft());
      }
      // No CORRECT flash: find the slip, clear it, tap the right one (another try), while tries last.
      let guard = 0;
      while (!equationStageCorrect(stage.numbers, stage.target, slots.join(",")) && tries[st]! < cap && guard++ < 10) {
        rec.wait(thinkMs(rng, BASE, skill));
        const bad = slots.findIndex((o, i) => o !== want[i]);
        if (bad < 0) break;
        slots[bad] = null;
        rec.wait(TAP_MS + 200);
        rec.push(draft());
        rec.wait(thinkMs(rng, BASE * 0.4, skill));
        slots[bad] = want[bad]!;
        tries[st]!++;
        rec.push(draft());
      }
      answers[st] = slots.join(",");
      if (st < total - 1) rec.wait(HOLD_MS);
    }
    return { steps: rec.steps };
  },
};

/* ============================= Counterweight ============================= */

function balanceFreePegs(scale: BalancePuzzleData["scales"][number], placement: Placement, tray: number): number[] {
  return Array.from({ length: scalePegs(scale) }, (_, peg) => peg).filter(
    (peg) => !scale.fixed.some((f) => f.peg === peg) && !placement.some((q, i) => i !== tray && q === peg),
  );
}

/** balanceRev 1: the answer ends "#" and the hang count per scale (moveLimits.ts). */
function balanceEncode(puzzle: BalancePuzzleData, placements: Placement[], hangs: number[]): string {
  return balancePlaceLimits(puzzle) ? joinCountSuffix(encodeBalance(placements), hangs) : encodeBalance(placements);
}

/** balanceRev 6: seconds a weight takes to place by its notches (the older levels' 4 and 5 s below;
 * 7 s rather than their 10 on ten notches, as a beam here takes two or three weights, not five), and one dead end to see. */
const SHARED_BASE = { 6: 4, 8: 5, 10: 7 } as const;
const SHARED_DEAD_END = { 6: 2, 8: 2.5, 10: 5 } as const;
const SHARED_HIDDEN = 1.1;

/**
 * A player on balanceRev 6 (balanceShared.ts): they weigh the sharings a person meets first (balanceDeadEnds), some seen
 * through in the head and some hung before they show, then hang the right one. A slip is a weight on a wrong notch, moved
 * along its scale after. The hangs a wrong sharing costs are the ones its weights take to change scales.
 */
export function balanceSharedPlay(puzzle: BalanceSharedPuzzle, rng: Rng, skill: Skill): Play {
  const rec = recorder();
  const events: string[] = [];
  const send = (e: string) => {
    events.push(e);
    rec.push(events.join(","));
  };
  const now = () => replayBalanceShared(puzzle, events.join(","));
  puzzle.groups.forEach((group, g) => {
    const scales = balanceGroupScales(puzzle, g);
    const pegs = scalePegs(scales[0]!) as 6 | 8 | 10;
    const base = SHARED_BASE[pegs] * (puzzle.hideBalance ? SHARED_HIDDEN : 1);
    const spots = puzzle.solutions![g]!.map(balanceSpotOf);
    const sets = scales.map((s) => balanceSets(s, group.tray));
    const dead = balanceDeadEnds(scales, group.tray, sets, group.spare === true, 99) ?? 0;
    const freeOn = (scale: number) => Array.from({ length: pegs }, (_, p) => p).filter((p) => !scales[scale]!.fixed.some((f) => f.peg === p) && !now().spots[g]!.some((s) => s?.scale === scale && s.peg === p));
    for (let d = 0; d < dead; d++) {
      rec.wait(thinkMs(rng, SHARED_DEAD_END[pegs] * (puzzle.hideBalance ? SHARED_HIDDEN : 1), skill));
      // Now and then the dead end is only seen with a weight already hung on the wrong scale, and it has to change scales
      // (a modelling assumption: twice as often with three scales, as a sharing then has two others it can strand).
      if (!rng.chance(skill.err * (scales.length - 1)) || now().hangs[g]! >= group.limit - group.tray.length) continue;
      const w = rng.pick(spots.flatMap((s, i) => (s && !now().spots[g]![i] ? [i] : [])));
      if (w === undefined) continue;
      const wrong = (spots[w]!.scale + 1) % scales.length;
      const peg = rng.pick(freeOn(wrong));
      send(`${w}:${wrong}:${peg}`);
      rec.wait(thinkMs(rng, base * 0.6, skill));
      send(String(w));
    }
    const slips: number[] = [];
    for (const w of rng.shuffle(spots.flatMap((s, i) => (s ? [i] : [])))) {
      rec.wait(thinkMs(rng, base, skill));
      const s = spots[w]!;
      const other = freeOn(s.scale).filter((p) => !spots.some((x) => x?.scale === s.scale && x.peg === p));
      if (rng.chance(skill.err) && other.length) {
        slips.push(w);
        send(`${w}:${s.scale}:${rng.pick(other)}`);
      } else send(`${w}:${s.scale}:${s.peg}`);
    }
    for (const w of slips) {
      if (now().secured > g) break;
      rec.wait(thinkMs(rng, base * 0.6, skill));
      send(`${w}:${spots[w]!.scale}:${spots[w]!.peg}`);
    }
    rec.wait(HOLD_MS);
  });
  return { steps: rec.steps };
}

const balanceKit: PuzzleKit = {
  type: "balance",
  nothing: (p) => balanceSharedDealt(p as BalancePuzzleData) ? "" : balanceEncode(p as BalancePuzzleData, (p as BalancePuzzleData).scales.map((s) => s.tray.map(() => null)), (p as BalancePuzzleData).scales.map(() => 0)),
  spam(p, rng, limitMs) {
    const puzzle = p as BalancePuzzleData;
    if (balanceSharedDealt(puzzle)) {
      // balanceRev 6: weights thrown at any notches, the answer the log of it.
      const random = (n: number) =>
        Array.from({ length: n }, () => {
          const group = rng.pick(puzzle.groups);
          return `${rng.int(0, group.tray.length - 1)}:${rng.int(0, group.scales - 1)}:${rng.int(0, scalePegs(puzzle.scales[0]!) - 1)}`;
        }).join(",");
      return [{ label: "place-once", answer: random(puzzle.groups[0]!.tray.length) }, { label: "random-40", answer: random(40) }];
    }
    const limits = balancePlaceLimits(puzzle);
    const out: SpamPlay[] = [];
    const randomHang = (gapMs: number, label: string) => {
      const placements: Placement[] = puzzle.scales.map((s) => s.tray.map(() => null));
      const hangs = puzzle.scales.map(() => 0);
      let current = 0;
      let t = 0;
      while (current < puzzle.scales.length) {
        t += gapMs;
        if (t > limitMs) break;
        const scale = puzzle.scales[current]!;
        const pl = placements[current]!;
        const tray = rng.below(scale.tray.length);
        const free = balanceFreePegs(scale, pl, tray);
        pl[tray] = rng.pick(free);
        hangs[current]!++;
        if (scaleSolved(scale, pl)) { current++; t += HOLD_MS; }
        // Out of hangs (balanceRev 1): the phone ends the scale unbalanced and moves on.
        else if (limits && hangs[current]! >= limits[current]!) { current++; t += HOLD_MS; }
      }
      out.push({ label, answer: balanceEncode(puzzle, placements, hangs) });
    };
    randomHang(2 * TAP_MS + 300, "random-hang");
    randomHang(2 * TAP_MS, "random-hang-fast");
    // Every weight hung once on a random free peg, first scale only.
    {
      const placements: Placement[] = puzzle.scales.map((s) => s.tray.map(() => null));
      const scale = puzzle.scales[0]!;
      for (let i = 0; i < scale.tray.length; i++) placements[0]![i] = rng.pick(balanceFreePegs(scale, placements[0]!, i));
      out.push({ label: "place-once", answer: balanceEncode(puzzle, placements, puzzle.scales.map((_, s) => (s === 0 ? scale.tray.length : 0))) });
    }
    return out;
  },
  play(p, rng, skill) {
    // BASE 5 s per weight: work out a torque and hang the weight (two taps). balanceRev 2's 10-notch
    // scale takes 10 s a weight: five weights over seven free notches at distances to 5 is a search, not a sum.
    const BASE_8 = 5;
    const BASE_10 = 10;
    const BASE_6 = 4;
    const HIDDEN_FACTOR = 1.1;
    const puzzle = p as BalancePuzzleData;
    if (balanceSharedDealt(puzzle)) return balanceSharedPlay(puzzle, rng, skill);
    const limits = balancePlaceLimits(puzzle);
    const rec = recorder();
    const placements: Placement[] = puzzle.scales.map((s) => s.tray.map(() => null));
    const hangs = puzzle.scales.map(() => 0);
    const answer = () => balanceEncode(puzzle, placements, hangs);
    for (let s = 0; s < puzzle.scales.length; s++) {
      const scale = puzzle.scales[s]!;
      const sol = puzzle.solutions?.[s] ?? [];
      const pl = placements[s]!;
      // Counterweight's levels (balanceRev 5, balanceLevels.ts): Easy's 6-notch scales are shorter sums (4 s a
      // weight); Expert hides the readout, so every weight is a torque sum in the head (HIDDEN_FACTOR longer).
      const pegsHere = scalePegs(scale);
      const BASE = (pegsHere > 8 ? BASE_10 : pegsHere < 8 ? BASE_6 : BASE_8) * (puzzle.hideBalance ? HIDDEN_FACTOR : 1);
      // balanceRev 1: each hang counts; the phone refuses hangs past the scale's limit.
      const canHang = () => !limits || hangs[s]! < limits[s]!;
      const hang = (i: number, peg: number) => { pl[i] = peg; hangs[s]!++; rec.push(answer()); };
      const order = rng.shuffle(scale.tray.map((_, i) => i));
      const wrongs: number[] = [];
      for (const i of order) {
        if (scaleSolved(scale, pl) || !canHang()) break;
        rec.wait(thinkMs(rng, BASE, skill));
        const decoys = balanceFreePegs(scale, pl, i).filter((peg) => !sol.includes(peg));
        if (rng.chance(skill.err) && decoys.length) { wrongs.push(i); hang(i, rng.pick(decoys)); }
        else hang(i, sol[i]!);
      }
      // The beam still tips: move each misplaced weight to its peg.
      for (const i of wrongs) {
        if (scaleSolved(scale, pl) || !canHang()) break;
        rec.wait(thinkMs(rng, BASE * 0.7, skill));
        hang(i, sol[i]!);
      }
      if (!scaleSolved(scale, pl)) {
        rec.wait(thinkMs(rng, BASE, skill));
        for (let i = 0; i < pl.length && canHang(); i++) if (pl[i] !== sol[i]) hang(i, sol[i]!);
      }
      if (s < puzzle.scales.length - 1) rec.wait(HOLD_MS);
    }
    return { steps: rec.steps };
  },
};

/* ============================ Integer Pyramid ============================ */

/** Cells in an order a person would deduce them: each from a rule with the other two known. */
function pyramidOrder(rows: number, known: boolean[], rng: Rng): number[] {
  const rules: [number, number, number][] = [];
  const idx = (r: number, c: number) => (r * (r + 1)) / 2 + c;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c <= r; c++) rules.push([idx(r, c), idx(r + 1, c), idx(r + 1, c + 1)]);
  const k = [...known];
  const order: number[] = [];
  for (;;) {
    const open = k.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (!open.length) break;
    const ready = open.filter((cell) => rules.some((rule) => rule.includes(cell) && rule.filter((x) => x !== cell).every((x) => k[x])));
    const cell = ready.length ? rng.pick(ready) : rng.pick(open);
    k[cell] = true;
    order.push(cell);
  }
  return order;
}

/** depthRev 4: how often a slip is caught by adding up again before the Check finds it (a modelling assumption). */
const PAIR_SLIP_SEEN = 0.5;
const PAIR_STONE_S = 4;

/**
 * depthRev 4 (pyramidPairs.ts): the stones in the order the pair's own person settles them (pyramidPairs.server.ts
 * `npPairPerson`: one pyramid until it is stuck, then the other), each `cost` times the kit's 4 s. A slip sets a wrong
 * stone of the right tray, put right at once if it is seen; otherwise the Check fails and it is found then.
 */
export function pyramidPairsPlay(
  puzzle: PyramidPairsPuzzle,
  rng: Rng,
  skill: Skill,
  costOf: (rows: number, cell: number, value: number, why: "sum" | "only-stone", solution: readonly number[]) => number = () => 1,
): Play {
  const steps: Step[] = [];
  const events: string[] = [];
  let t = 0;
  const send = (event: string) => {
    events.push(event);
    steps.push({ answer: events.join(","), atMs: t });
  };
  puzzle.pairs.forEach((_, i) => {
    const board = npPairBoard(puzzle, i);
    const shift = npCells(board.rows[0]);
    const person = npPairPerson(board).steps;
    const right = new Map(pyramidPairsSolution(puzzle, i, person.map((s) => s.slot)).slice(0, -1).map((e) => e.split(":").map(Number) as [number, number]).map(([stone, slot]) => [slot, stone]));
    const left: { slot: number; cost: number }[] = [];
    for (const st of person) {
      const link = board.links.find((l) => board.slot(0, l.a) === st.slot);
      const cell = link ? (st.side ? link.b : link.a) : st.slot >= shift ? st.slot - shift : st.slot;
      const cost = costOf(board.rows[st.side], cell, st.value, st.why, puzzle.solutions![i * 2 + st.side]!);
      t += thinkMs(rng, PAIR_STONE_S * cost, skill);
      const stands = replayPyramidPairs(puzzle, events.join(",")).stones[i]!;
      const wrong = board.stones.flatMap((s, k) => (s.value !== st.value && npPairFits(board, k, st.slot) && !Object.values(stands).includes(k) && ![...right.values()].includes(k) ? [k] : []));
      if (rng.chance(skill.err) && wrong.length) {
        send(`${rng.pick(wrong)}:${st.slot}`);
        if (!rng.chance(PAIR_SLIP_SEEN)) {
          left.push({ slot: st.slot, cost });
          continue;
        }
        t += thinkMs(rng, PAIR_STONE_S * 0.6 * cost, skill);
      }
      send(`${right.get(st.slot)}:${st.slot}`);
    }
    t += 400;
    send("c");
    if (left.length) {
      for (const { slot, cost } of left) {
        t += thinkMs(rng, PAIR_STONE_S * 0.6 * cost, skill);
        send(`${right.get(slot)}:${slot}`);
      }
      t += 400;
      send("c");
    }
    t += HOLD_MS;
  });
  return { steps };
}

const numpyramidKit: PuzzleKit = {
  type: "numpyramid",
  nothing: (p) => (pyramidPairsDealt(p) ? "" : npEncodeRound(0, [{}, {}, {}, {}])),
  spam(p, rng, limitMs) {
    if (pyramidPairsDealt(p)) {
      // depthRev 4: stones thrown at any brick of the first pair, a Check pressed every so often.
      const board = npPairBoard(p, 0);
      const random = (n: number) => Array.from({ length: n }, (_, k) => (k % 12 === 11 ? "c" : `${rng.below(board.stones.length)}:${rng.pick(board.empty)}`)).join(",");
      return [{ label: "fill-once", answer: random(board.empty.length) }, { label: "random-drops", answer: random(Math.min(200, Math.floor(limitMs / 600))) }];
    }
    const puzzle = p as NumberPyramidPuzzleData;
    const out: SpamPlay[] = [];
    const fillRandom = (board: NumberPyramidPuzzleData["pyramids"][number]): NpPlacements => {
      const empty = board.givens.map((g, i) => (g == null ? i : -1)).filter((i) => i >= 0);
      const trays = rng.shuffle(board.tray.map((_, i) => i));
      const pl: NpPlacements = {};
      empty.forEach((cell, i) => { if (trays[i] !== undefined) pl[cell] = trays[i]!; });
      return pl;
    };
    // Phone-reachable: fill the active board with random tiles, then keep dropping random tiles on random cells.
    {
      const boards: NpPlacements[] = [{}, {}, {}, {}];
      let active = 0;
      let t = 0;
      while (active < NP_SET_SIZE && t < limitMs) {
        const board = puzzle.pyramids[active]!;
        const empty = board.givens.map((g, i) => (g == null ? i : -1)).filter((i) => i >= 0);
        const pl = boards[active]!;
        t += 2 * TAP_MS + 200;
        if (t > limitMs) break;
        const cell = rng.pick(empty);
        const tray = rng.below(board.tray.length);
        // drop(tray, from = its cell or null, cell): a tile moves; the occupant goes back to the tray.
        const from = Object.entries(pl).find(([, v]) => v === tray)?.[0];
        if (from !== undefined) delete pl[Number(from)];
        pl[cell] = tray;
        if (npComplete(board.givens, board.tray, pl, board.rows)) { active++; t += HOLD_MS; }
      }
      out.push({ label: "random-drops", answer: npEncodeRound(Math.min(active, NP_SET_SIZE), boards) });
    }
    // Phone-reachable: fill every empty cell of the first board once at random, stop.
    out.push({ label: "fill-once", answer: npEncodeRound(0, [fillRandom(puzzle.pyramids[0]!), {}, {}, {}]) });
    // Forged (not reachable on the phone, which only edits the active board): random tiles on every pyramid.
    out.push({ label: "forged-all-boards", answer: npEncodeRound(0, puzzle.pyramids.map(fillRandom)) });
    return out;
  },
  play(p, rng, skill) {
    if (pyramidPairsDealt(p)) return pyramidPairsPlay(p, rng, skill);
    // BASE 4 s per cell: a two-digit sum or difference, then find and drag the tile.
    const BASE = 4;
    const puzzle = p as NumberPyramidPuzzleData;
    const rec = recorder();
    const boards: NpPlacements[] = [{}, {}, {}, {}];
    for (let b = 0; b < puzzle.pyramids.length; b++) {
      const board = puzzle.pyramids[b]!;
      const sol = puzzle.solutions?.[b] ?? [];
      const pl = boards[b]!;
      // Reserve a tray tile for each empty cell's value; the rest are decoys.
      const used = new Set<number>();
      const want: Record<number, number> = {};
      board.givens.forEach((g, cell) => {
        if (g != null) return;
        const t = board.tray.findIndex((v, i) => v === sol[cell] && !used.has(i));
        used.add(t);
        want[cell] = t;
      });
      const decoys = board.tray.map((_, i) => i).filter((i) => !used.has(i));
      const order = pyramidOrder(board.rows, board.givens.map((g) => g != null), rng);
      const wrong: number[] = [];
      for (const cell of order) {
        rec.wait(thinkMs(rng, BASE, skill));
        const free = decoys.filter((d) => !Object.values(pl).includes(d) && board.tray[d] !== sol[cell]);
        if (rng.chance(skill.err) && free.length) { pl[cell] = rng.pick(free); wrong.push(cell); }
        else pl[cell] = want[cell]!;
        rec.push(npEncodeRound(b, boards));
      }
      // Board not done: spot each wrong tile and drop the right one over it.
      for (const cell of wrong) {
        rec.wait(thinkMs(rng, BASE * 0.6, skill));
        pl[cell] = want[cell]!;
        rec.push(npEncodeRound(b, boards));
      }
      if (b < NP_SET_SIZE - 1) {
        rec.wait(HOLD_MS);
        rec.push(npEncodeRound(b + 1, boards));
      } else rec.push(npEncodeRound(NP_SET_SIZE, boards));
    }
    return { steps: rec.steps };
  },
};

/* ================================= Trail ================================= */

function trailLegal(givens: (number | null)[], path: number[]): number[][] {
  const out: number[][] = [];
  for (let cell = 0; cell < TR_CELLS; cell++) {
    if (path.includes(cell)) continue;
    const next = trTapPath(givens, path, cell);
    if (next && next.length > path.length) out.push(next);
  }
  return out;
}

const trailKit: PuzzleKit = {
  type: "trail",
  nothing: (p) => trEncode([(p as TrailPuzzleData).givens.indexOf(1)]),
  spam(p, rng, limitMs) {
    const puzzle = p as TrailPuzzleData;
    const g = puzzle.givens;
    const start = [g.indexOf(1)];
    const out: SpamPlay[] = [];
    const walk = (withUndo: boolean, label: string) => {
      let path = start;
      let t = 0;
      while (t < limitMs) {
        const options = trailLegal(g, path);
        t += TAP_MS + 250;
        if (t > limitMs) break;
        if (options.length) {
          path = rng.pick(options);
          if (trComplete(g, trSlots(g, path))) return out.push({ label, answer: trEncode(trSlots(g, path)) });
        } else if (withUndo) {
          const undos = rng.int(1, 5);
          for (let i = 0; i < undos && path.length > 1; i++) path = trUndoPlayer(g, path);
        } else break;
      }
      out.push({ label, answer: trEncode(path) });
    };
    walk(true, "random-walk-undo");
    walk(false, "random-walk");
    return out;
  },
  play(p, rng, skill) {
    skill = atLevel(skill, p);
    // BASE 3 s per cell: a 6×6 king-move path with 10 givens, ~26 cells to draw.
    const BASE = 3;
    const puzzle = p as TrailPuzzleData;
    const g = puzzle.givens;
    const sol = puzzle.solution ?? [];
    const rec = recorder();
    let path = [g.indexOf(1)];
    let guard = 0;
    while (path.length < g.length && guard++ < 400) {
      // The next square to tap: givens on the way are followed by the phone itself.
      let k = path.length;
      while (k < sol.length && g[sol[k]!] != null) k++;
      if (k >= sol.length) break;
      const want = sol[k]!;
      if (rng.chance(skill.err)) {
        // A wrong turn: one to three legal squares off the solution, then undo back.
        const before = path;
        const off = trailLegal(g, path).filter((n) => n.some((cell, i) => cell !== sol[i]));
        if (off.length) {
          rec.wait(thinkMs(rng, BASE, skill));
          path = rng.pick(off);
          rec.push(trEncode(path));
          const extra = rng.int(0, 2);
          for (let i = 0; i < extra; i++) {
            const more = trailLegal(g, path);
            if (!more.length) break;
            rec.wait(thinkMs(rng, BASE * 0.6, skill));
            path = rng.pick(more);
            rec.push(trEncode(path));
          }
          rec.wait(thinkMs(rng, BASE * 0.7, skill));
          while (path.length > before.length) {
            const undone = trUndoPlayer(g, path);
            if (undone.length >= path.length) break;
            path = undone;
            rec.wait(500);
            rec.push(trEncode(path));
          }
          path = before;
        }
      }
      rec.wait(thinkMs(rng, BASE, skill));
      const next = trTapPath(g, path, want);
      if (!next) throw new Error(`trail: solution cell ${want} refused at step ${path.length + 1}`);
      path = next;
      const slots = trSlots(g, path);
      rec.push(trComplete(g, slots) ? trEncode(slots) : trEncode(path));
    }
    return { steps: rec.steps };
  },
};

/* ================================ Brimful ================================ */

/** Shortest action list from the given amounts (BFS, like measureShortest from a mid-board state). */
function measurePlan(board: MeasureBoardData, from: number[]): MeasureAction[] {
  if (measureSolved(board, from)) return [];
  const actions = measureActions(board);
  const key = (a: readonly number[]) => a.join(",");
  const parent = new Map<string, { prev: string; action: MeasureAction; amounts: number[] }>();
  const seen = new Set([key(from)]);
  let frontier = [from];
  while (frontier.length) {
    const next: number[][] = [];
    for (const amounts of frontier) {
      for (const action of actions) {
        const after = measureApply(board, amounts, action);
        if (!after) continue;
        const id = key(after);
        if (seen.has(id)) continue;
        seen.add(id);
        parent.set(id, { prev: key(amounts), action, amounts: after });
        if (measureSolved(board, after)) {
          const plan: MeasureAction[] = [];
          let cursor = id;
          while (cursor !== key(from)) {
            const step = parent.get(cursor)!;
            plan.unshift(step.action);
            cursor = step.prev;
          }
          return plan;
        }
        next.push(after);
      }
    }
    frontier = next;
  }
  return [];
}

function measureAmounts(board: MeasureBoardData, actions: MeasureAction[]): number[] {
  let amounts = [...board.start];
  for (const a of actions) amounts = measureApply(board, amounts, a) ?? amounts;
  return amounts;
}

const measureKit: PuzzleKit = {
  type: "measure",
  nothing: () => encodeMeasureRound([[], [], [], []]),
  spam(p, rng, limitMs) {
    const puzzle = p as MeasurePuzzleData;
    const out: SpamPlay[] = [];
    const mash = (gapMs: number, label: string, pickAction: (board: MeasureBoardData, legal: MeasureAction[], n: number) => MeasureAction) => {
      const all: MeasureAction[][] = puzzle.boards.map(() => []);
      let stage = 0;
      let t = 0;
      let n = 0;
      while (stage < puzzle.boards.length) {
        t += gapMs;
        if (t > limitMs) break;
        const board = puzzle.boards[stage]!;
        const amounts = measureAmounts(board, all[stage]!);
        const legal = measureActions(board).filter((a) => measureApply(board, amounts, a));
        if (!legal.length) break;
        const action = pickAction(board, legal, n++);
        all[stage]!.push(action);
        if (measureSolved(board, measureApply(board, amounts, action)!)) { stage++; n = 0; t += HOLD_MS; }
      }
      out.push({ label, answer: encodeMeasureRound(all) });
    };
    // Random legal fills, empties and pours (two taps each).
    mash(2 * TAP_MS + 400, "random-actions", (_, legal) => rng.pick(legal));
    mash(2 * TAP_MS, "random-actions-fast", (_, legal) => rng.pick(legal));
    // A mindless sweep: the first legal action after the last one, round and round the buttons.
    {
      let last = -1;
      mash(2 * TAP_MS + 200, "sweep", (board, legal) => {
        const every = measureActions(board).map((a) => JSON.stringify(a));
        const ids = legal.map((a) => every.indexOf(JSON.stringify(a)));
        const pickIdx = ids.find((i) => i > last) ?? ids[0]!;
        last = pickIdx;
        return legal[ids.indexOf(pickIdx)]!;
      });
    }
    return out;
  },
  play(p, rng, skill) {
    // BASE 2.5 s per action: plan the next pour, two taps, watch it settle.
    const BASE = 2.5;
    const puzzle = p as MeasurePuzzleData;
    const rec = recorder();
    const all: MeasureAction[][] = puzzle.boards.map(() => []);
    for (let b = 0; b < puzzle.boards.length; b++) {
      const board = puzzle.boards[b]!;
      let guard = 0;
      while (guard++ < 200) {
        const amounts = measureAmounts(board, all[b]!);
        if (measureSolved(board, amounts)) break;
        const plan = measurePlan(board, amounts);
        let action = plan[0]!;
        if (rng.chance(skill.err)) {
          const legal = measureActions(board).filter((a) => measureApply(board, amounts, a) && JSON.stringify(a) !== JSON.stringify(action));
          if (legal.length) action = rng.pick(legal);
          rec.wait(thinkMs(rng, BASE * 0.5, skill)); // re-planning after the slip
        }
        rec.wait(thinkMs(rng, BASE, skill));
        all[b]!.push(action);
        rec.push(encodeMeasureRound(all));
      }
      if (b < puzzle.boards.length - 1) rec.wait(HOLD_MS);
    }
    return { steps: rec.steps };
  },
};

/* ================================ Checkout ================================ */

/**
 * How much longer each dart takes on a level board (checkoutRev 4, and Hard's boards stamped `level`): any-ring boards
 * are quicker, shuffled and uneven numbers have to be found and added, and negatives are one more thing to weigh.
 */
export function checkoutBoardEffort(s: CheckoutStageData): number {
  const standard = s.wedges.every((v, i) => v === CHECKOUT_STANDARD[i]);
  const uneven = s.wedges.some((v) => Math.abs(v) > 20) || new Set(s.wedges.map(Math.abs)).size < 20;
  return (
    (s.anyRing ? EFFORT.anyRing : 1) *
    (standard ? 1 : uneven ? EFFORT.uneven : EFFORT.shuffled) *
    (s.wedges.some((v) => v < 0) ? EFFORT.negatives : 1) *
    1
  );
}
const EFFORT = { anyRing: 0.8, shuffled: 1.15, uneven: 1.25, negatives: 1.1 };

/**
 * checkoutRev 5: the share of a dart's time each later target takes to weigh before the first dart at a target (which
 * finishes it needs left open), longer when setup darts close things too.
 */
const CHECKOUT_AHEAD = { finish: 0.12, treble: 0.2, every: 0.28 } as const;
/** On numbers that aren't a dartboard's own, no out is known by heart: each dart past a target's first adds this share. */
const CHECKOUT_SUMS = 0.25;

/**
 * checkoutRev 5 (checkoutWedges.ts): a player who works along the targets, throwing a way that leaves the later ones
 * open. Before each target they look ahead (a longer look on the harder closings); a slip (skill.err a dart) throws a
 * wrong dart, which they take back unless it bust; with no way left they reset the round.
 */
export function checkoutWedgesPlay(puzzle: CheckoutPuzzleData, rng: Rng, skill: Skill): Play {
  const rec = recorder();
  const events: string[] = [];
  const send = (e: string) => {
    events.push(e);
    rec.push(events.join(","));
  };
  const board = puzzle.stages[0]!;
  const base = 5 * checkoutBoardEffort(board);
  const look = checkoutLookahead(20_000);
  const least = puzzle.minDarts ?? [];
  let guard = 0;
  for (;;) {
    const run = replayCheckoutLog(puzzle, events.join(","));
    if (run.done === puzzle.stages.length || guard++ > 60) break;
    const quick = checkoutPath(puzzle, run.done, run.closed, look, least);
    const path = quick && quick !== "none" ? quick : checkoutPath(puzzle, run.done, run.closed, look);
    if (!path || path === "none") {
      rec.wait(thinkMs(rng, base * 2, skill));
      send("R");
      continue;
    }
    rec.wait(thinkMs(rng, base * CHECKOUT_AHEAD[puzzle.closing ?? "finish"] * (board.anyRing ? 0 : puzzle.stages.length - 1 - run.done) + 0.2, skill));
    const sums = puzzle.closing === "finish" ? 1 : 1 + CHECKOUT_SUMS * (path[0]!.length - 1);
    for (const dart of path[0]!) {
      rec.wait(thinkMs(rng, base * sums, skill));
      if (!rng.chance(skill.err)) {
        send(`${dart.wedge}:${dart.ring}`);
        continue;
      }
      const before = replayCheckoutLog(puzzle, events.join(","));
      const wrong = rng.pick(checkoutOptions(board));
      send(`${wrong.wedge}:${wrong.ring}`);
      const after = replayCheckoutLog(puzzle, events.join(","));
      rec.wait(thinkMs(rng, base * 0.6, skill));
      if (after.done === before.done && after.busts === before.busts) {
        while (replayCheckoutLog(puzzle, events.join(",")).darts.length) {
          rec.wait(TAP_MS);
          send("u");
        }
      }
      break;
    }
    rec.wait(900);
  }
  return { steps: rec.steps };
}

const checkoutKit: PuzzleKit = {
  type: "checkout",
  nothing: () => joinCheckoutRound([]),
  spam(p, rng, limitMs) {
    const puzzle = p as CheckoutPuzzleData;
    const out: SpamPlay[] = [];
    if (checkoutWedgesDealt(puzzle)) {
      // checkoutRev 5: random darts until the buzzer, and the biggest finisher first (darts at finishing rings only).
      const throws = (pick: () => CheckoutDart) => {
        const events: string[] = [];
        for (let t = 900; t < limitMs; t += 900) {
          const d = pick();
          events.push(`${d.wedge}:${d.ring}`);
          if (checkoutLogDone(puzzle, events.join(","))) break;
          if (replayCheckoutLog(puzzle, events.join(",")).darts.length >= puzzle.stages[0]!.maxDarts) events.push("u");
        }
        return events.join(",");
      };
      const options = checkoutOptions(puzzle.stages[0]!);
      const doubles = options.filter((d) => d.ring === 2);
      return [
        { label: "random-darts", answer: throws(() => rng.pick(options)) },
        { label: "random-doubles", answer: throws(() => rng.pick(doubles)) },
      ];
    }
    // Random darts (wedge + ring each), the last in the finishing ring, Throw; on a refusal Undo them all and move to the next board.
    {
      const solved: string[] = puzzle.stages.map(() => "");
      let t = 0;
      let stage = 0;
      while (t < limitMs && solved.some((s) => !s)) {
        while (solved[stage]) stage = (stage + 1) % puzzle.stages.length;
        const s = puzzle.stages[stage]!;
        const options = checkoutOptions(s);
        const count = s.exactDarts ? s.maxDarts : rng.int(1, s.maxDarts);
        const darts: CheckoutDart[] = Array.from({ length: count - 1 }, () => rng.pick(options));
        darts.push(rng.pick(options.filter((d) => d.ring === s.finish)));
        t += (2 * count + 1) * TAP_MS;
        if (t > limitMs) break;
        if (checkoutValid(s, darts, checkoutBust(puzzle))) { solved[stage] = encodeCheckoutDarts(darts); t += 900; }
        else t += count * TAP_MS + TAP_MS; // Undo each dart, then tap the next board's tab
        stage = (stage + 1) % puzzle.stages.length;
      }
      out.push({ label: "random-darts", answer: joinCheckoutRound(solved) });
    }
    // Every single finishing-ring dart on every board in turn (wedge, ring, Throw, Undo).
    {
      const solved: string[] = puzzle.stages.map(() => "");
      let t = 0;
      outer: for (let i = 0; i < puzzle.stages.length; i++) {
        const s = puzzle.stages[i]!;
        const finishers = checkoutOptions(s).filter((d) => d.ring === s.finish);
        for (const d of finishers) {
          t += 4 * TAP_MS;
          if (t > limitMs) break outer;
          if (checkoutValid(s, [d], checkoutBust(puzzle))) { solved[i] = encodeCheckoutDarts([d]); t += 900; break; }
        }
        t += TAP_MS;
      }
      out.push({ label: "single-finishers", answer: joinCheckoutRound(solved) });
    }
    // Biggest dart that fits, then the finisher if one equals what is left (the greedy mash).
    {
      const solved = puzzle.stages.map((s) => {
        const options = checkoutOptions(s);
        const value = (d: CheckoutDart) => (d.wedge === CHECKOUT_BULL ? 25 : s.wedges[d.wedge]!) * d.ring;
        const darts: CheckoutDart[] = [];
        let left = s.target;
        while (darts.length < s.maxDarts - 1) {
          const fits = options.filter((d) => value(d) <= left && value(d) > 0).sort((a, b) => value(b) - value(a));
          if (!fits.length) break;
          darts.push(fits[0]!);
          left -= value(fits[0]!);
        }
        const fin = options.find((d) => d.ring === s.finish && value(d) === left);
        if (fin) darts.push(fin);
        return checkoutValid(s, darts, checkoutBust(puzzle)) ? encodeCheckoutDarts(darts) : "";
      });
      out.push({ label: "greedy", answer: joinCheckoutRound(solved) });
    }
    return out;
  },
  play(p, rng, skill) {
    // BASE 5 s per dart: find a wedge on an odd board and subtract in your head (wedge + ring taps).
    const BASE_DART = 5;
    const puzzle = p as CheckoutPuzzleData;
    if (checkoutWedgesDealt(puzzle)) return checkoutWedgesPlay(puzzle, rng, skill);
    const rec = recorder();
    const solved: string[] = puzzle.stages.map(() => "");
    // Levels (checkoutRev 4, numberLevels.ts, and Hard's boards stamped `level`): each dart takes longer on a stranger
    // board (checkoutBoardEffort). Earlier stamps dealt without a level play exactly as before.
    const levelled = checkoutLevelsBoard(puzzle) || puzzleLevel(puzzle) !== "normal";
    for (let i = 0; i < puzzle.stages.length; i++) {
      const s = puzzle.stages[i]!;
      const BASE = BASE_DART * (levelled ? checkoutBoardEffort(s) : 1);
      // checkoutRev 3 (the Number overhaul): a player throws the route in an order that never busts.
      const stored = decodeCheckoutDarts(puzzle.routes?.[i] ?? "", s.maxDarts);
      const route = checkoutBust(puzzle) ? checkoutBustFreeOrder(s, stored) : stored;
      const options = checkoutOptions(s);
      let guard = 0;
      while (!solved[i] && guard++ < 10) {
        // Enter the darts, sometimes one of them a slip (a wrong wedge or ring).
        const darts = route.map((d) => (rng.chance(skill.err) ? rng.pick(options) : d));
        for (let k = 0; k < darts.length; k++) {
          rec.wait(thinkMs(rng, BASE, skill));
          rec.push(joinCheckoutRound(solved));
        }
        rec.wait(TAP_MS); // Throw
        if (checkoutValid(s, darts, checkoutBust(puzzle))) {
          solved[i] = encodeCheckoutDarts(darts);
          rec.push(joinCheckoutRound(solved));
        } else {
          // Refused: re-check the sums, Undo every dart and try again.
          rec.wait(thinkMs(rng, BASE * 0.6, skill) + darts.length * TAP_MS);
          rec.push(joinCheckoutRound(solved));
        }
      }
      if (!solved[i]) {
        rec.wait(thinkMs(rng, BASE * route.length, skill));
        solved[i] = encodeCheckoutDarts(route);
        rec.push(joinCheckoutRound(solved));
      }
      rec.wait(900);
    }
    return { steps: rec.steps };
  },
};

/* ================================ Ballpark ================================ */

const numlineKit: PuzzleKit = {
  type: "numline",
  nothing: () => encodeNumline([]),
  spam(_p, rng) {
    const all = (v: () => number) => encodeNumline(Array.from({ length: NUMLINE_TOTAL }, v));
    return [
      { label: "random", answer: all(() => rng.int(0, NUMLINE_SCALE)) },
      { label: "all-middle", answer: all(() => NUMLINE_SCALE / 2) },
      { label: "all-left-end", answer: all(() => 0) },
      { label: "all-right-end", answer: all(() => NUMLINE_SCALE) },
    ];
  },
  play(p, rng, skill) {
    // BASE 3.5 s per number: read "√590" or "540 ÷ 12", estimate, drag the marker, Place.
    const BASE = 3.5;
    const puzzle = p as NumlinePuzzleData;
    const rec = recorder();
    // Estimation spread (share of the line): near ≈ 0.8 %, great 1.5 %, good 2.5 %, average 4.5 %.
    // Ballpark's levels (numlineLevels.server.ts, 15 Nov 2026): Easy's whole numbers and simple fractions are quicker
    // and closer, Hard's and Expert's harder items slower and wider; Expert's numbers placed before the hidden end
    // label shows are guessed against a remembered scale (twice the spread). Normal (no level) exactly as before.
    const level = puzzleLevel(puzzle);
    const LEVEL_SPREAD = { easy: 0.6, normal: 1, hard: 1.5, expert: 1.6 } as const;
    const LEVEL_TIME = { easy: 0.7, normal: 1, hard: 1.3, expert: 1.4 } as const;
    const sd = (0.005 + 0.2 * skill.err) * LEVEL_SPREAD[level];
    const placements: number[] = [];
    puzzle.stages.forEach((stage, s) => {
      if (s > 0 && puzzle.numberClockRev) rec.wait(BALLPARK_LINE_MS);
      for (let i = 0; i < NUMLINE_ITEMS; i++) {
        const value = puzzle.values?.[s]?.[i];
        const truth = value ? numlineShare(stage, numlineValue(value)) : 0.5;
        rec.wait(thinkMs(rng, BASE * LEVEL_TIME[level], skill));
        const blind = numlineHiddenEnd(stage, i) !== null ? 2 : 1;
        const miss = rng.chance(skill.err) ? rng.normal(0, 0.12) : rng.normal(0, sd * blind);
        const share = Math.max(0, Math.min(1, truth + miss));
        // ballparkRev 3: a mark to name is read as closely as a number is placed, and the nearest of the four tapped.
        const name = nameAt(stage, i);
        if (name) placements.push(name.choices.map((c) => nameSpot(stage, c)).reduce((a, b) => (Math.abs(b - share * NUMLINE_SCALE) < Math.abs(a - share * NUMLINE_SCALE) ? b : a)));
        else placements.push(Math.round(share * NUMLINE_SCALE));
        rec.push(encodeNumline(placements));
      }
    });
    return { steps: rec.steps };
  },
};

export const KITS_NUMBER: PuzzleKit[] = [
  targetKit,
  equationKit,
  balanceKit,
  numpyramidKit,
  trailKit,
  measureKit,
  checkoutKit,
  numlineKit,
];
