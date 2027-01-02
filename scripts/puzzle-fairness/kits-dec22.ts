/**
 * Pipeline's and Safe Cracker's players on the rules dealt since 22 Dec 2026 (pipesRev 6 and up: a valve to open and a timed log
 * of turns; safeRev 1: sealed slips to open and as many tries as you like). Added 2 Jan 2027: the kits' older players sent the
 * old rules' answers and scored 0 on every deal (docs/ranked-review-jan2). kits-pattern.ts and kits-logic.ts call these for a
 * new deal and keep their own for the older ones; scripts/difficulty/ measures with the same two.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { rotateMask } from "../../src/lib/duel/logic";
import { clueFact, countCodes, encodeSlipLog, slipFact, slipValue, type SafeMove, type SafeSlip } from "../../src/lib/duel/logicDec22/safeRules";
import { PIPES_REV_VALVE, encodePipesLog, pipeStep, quarterTurns, runPipes, type PipesEvent } from "../../src/lib/duel/pipesValve";
import type { SafeClue } from "../../src/lib/duel/safe";
import { thinkMs, type Play, type Rng, type Skill, type SpamPlay, type Step } from "./kit";

type P = any;
export const pipesHasValve = (p: P): boolean => (p.pipesRev ?? 0) >= PIPES_REV_VALVE;
const sidesOf = (p: P): number[] => (p.tiles as { sides: number }[]).map((t) => t.sides);

/**
 * Pipeline: works outward from the source, 1.6 s to see and turn a pipe that is wrong (the kit's rate) and 0.15 s for each
 * further quarter turn, checking a pipe already right in 0.4 s. A slip turns a pipe the wrong way and is put right on the next
 * look. A good player opens the valve when what is left takes less time than the water needs to reach it; a master cuts that
 * finer; a beginner waits for the water to come by itself.
 */
export function pipesValvePlay(p: P, rng: Rng, skill: Skill, limit: number): Play {
  const goal = p.solution as number[];
  const cols = p.cols as number;
  const rows = p.rows as number;
  const depth = new Map<number, number>([[p.source, 0]]);
  const order = [p.source as number];
  for (let i = 0; i < order.length; i++) for (const bit of [1, 2, 4, 8]) if (goal[order[i]!]! & bit) {
    const to = pipeStep(order[i]!, bit, cols, rows);
    if (to >= 0 && !depth.has(to)) {
      depth.set(to, depth.get(order[i]!)! + 1);
      order.push(to);
    }
  }
  const sides = (p.tiles as { sides: number }[]).map((t) => t.sides);
  const log: PipesEvent[] = [];
  const jobs: { cell: number; done: number }[] = [];
  let t = 0;
  const turnTo = (cell: number, want: number) => {
    const n = quarterTurns(sides[cell]!, want);
    const dir = rotateMask(sides[cell]!, 1) === want || n === 2 ? 1 : -1;
    for (let i = 0; i < n; i++) log.push({ t: Math.round(t + i * 150), k: "turn", cell, dir });
    t += Math.max(0, n - 1) * 150;
    sides[cell] = want;
  };
  for (const cell of order) {
    if (sides[cell] === goal[cell]) {
      t += thinkMs(rng, 0.4, skill) * 0.5;
      continue;
    }
    t += thinkMs(rng, 1.6, skill);
    if (rng.chance(skill.err)) {
      turnTo(cell, rotateMask(sides[cell]!, 1) === goal[cell] ? rotateMask(sides[cell]!, 2) : rotateMask(sides[cell]!, 1));
      t += thinkMs(rng, 1, skill);
    }
    turnTo(cell, goal[cell]!);
    jobs.push({ cell, done: t });
  }
  // The earliest the water can start and never catch a pipe still wrong, plus the player's own margin.
  const layer = (p.layerMs ?? 1_500) as number;
  let open = 0;
  for (const j of jobs) open = Math.max(open, j.done - depth.get(j.cell)! * layer);
  open = Math.max(500, open + (skill.pace <= 0.6 ? 1_000 : skill.pace <= 1.2 ? 4_000 : 60_000));
  if (open < 34_000) log.push({ t: Math.round(open), k: "open" });
  log.sort((a, b) => a.t - b.t);
  const run = runPipes(p, log, limit);
  const end = run.filledAt ?? limit;
  return { steps: [{ answer: encodePipesLog(run.sides, log), atMs: end }], timed: true };
}

/** Nobody touches it: the valve opens by itself and the water runs out of the first wrong pipe. */
export const pipesValveNothing = (p: P): string => encodePipesLog(sidesOf(p), []);

/** Tapping pipes at random twice a second, and the valve thrown at once over the board as dealt or turned at random. */
export function pipesValveSpam(p: P, rng: Rng, limit: number): SpamPlay[] {
  const end = (log: PipesEvent[]) => encodePipesLog(runPipes(p, log, limit).sides, log);
  const taps = Array.from({ length: Math.min(200, Math.floor(limit / 500)) }, (_, i): PipesEvent => ({ t: (i + 1) * 500, k: "turn", cell: rng.below(p.tiles.length), dir: 1 }));
  return [
    { label: "random-taps-2/s", answer: end(taps) },
    { label: "valve-at-once", answer: end([{ t: 500, k: "open" }]) },
    { label: "random-turns-then-valve", answer: end([...taps.slice(0, 20), { t: 10_400, k: "open" }]) },
  ];
}

/**
 * Safe Cracker's slips: opens the keys' best choice of slips (the dealt answer's own), 1.5 s to choose each and 1 s to read it,
 * then 5 s of working out a dial and 0.25 s a click (the repo's rates: 7 s a clue when every clue is a sum to be solved).
 * Choosing badly (the slip rate, twice over) opens one more slip; a slip in the sums is a wrong Try.
 */
export function safeSlipsPlay(p: P, rng: Rng, skill: Skill): Play {
  const moves: SafeMove[] = [];
  const steps: Step[] = [];
  const combo = p.combination as number[];
  const slips = p.slips as SafeSlip[];
  const shown = (p.clues as SafeClue[]).map(clueFact);
  const keys = (p.keys ?? 3) as number;
  const dials = combo.map(() => 0);
  // The set of `keys` slips (any prerequisites first) that leaves one code.
  let best: number[] | null = null;
  const pick = (from: number, chosen: number[]) => {
    if (best) return;
    if (chosen.length === keys) {
      if (chosen.some((i) => slips[i]!.needs !== undefined && !chosen.includes(slips[i]!.needs!))) return;
      if (countCodes(combo.length, p.dialMax, [...shown, ...chosen.map((i) => slipFact(slips[i]!, slipValue(slips[i]!, combo)))], 2) === 1) best = chosen;
      return;
    }
    for (let i = from; i < slips.length; i++) pick(i + 1, [...chosen, i]);
  };
  pick(0, []);
  const open = (best ?? slips.map((_, i) => i)) as number[];
  const extra = slips.map((_, i) => i).filter((i) => !open.includes(i) && slips[i]!.needs === undefined);
  const list = rng.chance(Math.min(0.9, skill.err * 3)) && extra.length ? [rng.pick(extra), ...open] : [...open];
  list.sort((a, b) => Number(slips[a]!.needs !== undefined) - Number(slips[b]!.needs !== undefined));
  let t = thinkMs(rng, 2 + 0.25 * slips.length, skill);
  const push = () => steps.push({ answer: encodeSlipLog(moves, dials), atMs: t });
  for (const i of list) {
    t += thinkMs(rng, 1.2, skill) + 400;
    moves.push({ open: i });
    push();
  }
  const clicks = (d: number, v: number) => Math.min(Math.abs(v - dials[d]!), p.dialMax + 1 - Math.abs(v - dials[d]!));
  for (const d of rng.shuffle(combo.map((_, i) => i))) {
    t += thinkMs(rng, 4.2 * (1 + 0.15 * (combo.length - 4)) * (p.dialMax > 9 ? 1.2 : 1), skill);
    const v = combo[d]!;
    t += clicks(d, v) * 180;
    dials[d] = v;
    push();
  }
  if (rng.chance(skill.err)) {
    const d = rng.below(combo.length);
    const wrong = [...combo];
    wrong[d] = wrong[d]! > 0 ? wrong[d]! - 1 : 1;
    t += 500;
    moves.push({ code: wrong });
    push();
    t += thinkMs(rng, 8, skill);
  }
  t += 500;
  moves.push({ code: [...combo] });
  push();
  return { steps };
}

export const safeSlipsNothing = (p: P): string => encodeSlipLog([], (p.combination as number[] | undefined ?? []).map(() => 0));

/** Codes guessed at random, and every slip opened at once with codes guessed after it. */
export function safeSlipsSpam(p: P, rng: Rng): SpamPlay[] {
  const size = (p.dialCount ?? p.combination?.length ?? 4) as number;
  const code = () => Array.from({ length: size }, () => rng.below((p.dialMax ?? 9) + 1));
  const guess = (n: number): SafeMove[] => Array.from({ length: n }, () => ({ code: code() }));
  const all = (p.slips as SafeSlip[]).map((s, i) => ({ i, late: s.needs !== undefined })).sort((a, b) => Number(a.late) - Number(b.late)).map(({ i }): SafeMove => ({ open: i }));
  const zero = Array<number>(size).fill(0);
  return [
    { label: "random-codes", answer: encodeSlipLog(guess(12), zero) },
    { label: "code-0000", answer: encodeSlipLog([{ code: zero }], zero) },
    { label: "open-all-then-guess", answer: encodeSlipLog([...all, ...guess(8)], zero) },
  ];
}
