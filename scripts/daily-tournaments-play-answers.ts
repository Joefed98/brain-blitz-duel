/**
 * A perfect run's answer to a dealt puzzle, as the phone sends it, for
 * daily-tournaments-play-check (from the rated audit's rated-play-answers.ts, claude/rated-audit-dec24): the Word games' solver
 * (shots/word-answers.ts), the games whose answer is a log the kits don't write, else the fairness kits' own play. The
 * same sources standard-live-check answers with. Null when none can answer the game.
 */
import { BTL_BOARDS, btlDealOf, btlGroups, btlSolve, encodeBtl, type BtlAction } from "../src/lib/duel/ballTrackLogic";
import { encodeBlueprintLog, type BlueprintEvent } from "../src/lib/duel/blueprint";
import { encodeCodebreakerLog } from "../src/lib/duel/codebreaker";
import { encodeCommonGroundTaps, sharedSymbols, type CommonGroundTap } from "../src/lib/duel/commonGround";
import { encodeGradient } from "../src/lib/duel/jumbled";
import { gradientRoute } from "../src/lib/duel/jumbled.server";
import { encodeLamps } from "../src/lib/duel/lightUp";
import { rotateMask, tileOpenings } from "../src/lib/duel/logic";
import { usesPatternDec22 } from "../src/lib/duel/patternDec22";
import { encodePipesLog, quarterTurns, runPipes, type PipesEvent } from "../src/lib/duel/pipesValve";
import { decodeQueens, encodeQueens } from "../src/lib/duel/queens";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { encodeGear } from "../src/lib/duel/ringsGear";
import { encodeRoundTrip, heldKarp, roundTripCosts, type RoundTripEvent } from "../src/lib/duel/roundTrip";
import { TC_CARDS, TC_FIRST_MS, TC_FLIP_MS, TRUE_COLOURS_LEVEL_RULES, encodeTrueColours, tcAnswers } from "../src/lib/duel/trueColours";
import type { PuzzleData, SafePuzzleData } from "../src/lib/duel/types";
import { encodeSlipLog, type SafeMove } from "../src/lib/duel/logicDec22/safeRules";
import { encodeThiefLog } from "../src/lib/duel/wordThief";
import { thiefDealProof } from "../src/lib/duel/wordThief.server";
import { cupsKitLog } from "./cups-kits";
import { mazeKeysPlay } from "./d3-attention-players";
import { makeRng, type Skill } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import { wordAnswer } from "./shots/word-answers";
import { encodeBlowTaps } from "../src/lib/duel/blowFirst";
import { patientRun } from "../src/lib/duel/blowFirst.server";
import { snapKitLog, trioKitLog } from "./snap-trio-kits";
import { sprintKitLog } from "./sprint-kits";
import { sentAnswer } from "./standard-lib";

const PERFECT: Skill = { level: "near", pace: 0.3, err: 0, reactionMs: 150, reactionSd: 1 };

/** Pipeline: every turn of the solution, one each 100 ms, then the valve. */
function pipesAnswer(p: Extract<PuzzleData, { type: "pipes" }>): string {
  const log: PipesEvent[] = [];
  let t = 0;
  p.tiles.forEach((tile, cell) => {
    const from = tileOpenings(tile);
    const turns = quarterTurns(from, p.solution![cell]!);
    const dir = rotateMask(from, turns) === p.solution![cell] ? 1 : -1;
    for (let k = 0; k < turns; k++) log.push({ t: (t += 100), k: "turn", cell, dir });
  });
  log.push({ t: t + 100, k: "open" });
  return encodePipesLog(runPipes(p, log, Infinity).sides, log);
}

/** The games born after the kits: each plays its deal's own solution, a move at a time. */
function ownAnswer(p: PuzzleData): string | null {
  switch (p.type) {
    case "balltrack": {
      const deal = btlDealOf(p as Parameters<typeof btlDealOf>[0]);
      if (!deal) return null;
      const board = BTL_BOARDS[deal.level];
      const solved = btlSolve(board, deal.start, deal.colours);
      if (!solved) return null;
      const acts: BtlAction[] = btlGroups(board)
        .filter((g) => deal.start[g] !== solved.solution[g])
        .map((g, k) => ({ k: "t", i: g, t: 1_300 + 300 * k }));
      return encodeBtl([...acts, { k: "g", t: 5_000 }]);
    }
    case "blueprint": {
      const evs: BlueprintEvent[] = [];
      p.stack!.forEach((h, c) => {
        for (let k = 0; k < h; k++) evs.push({ k: "+", c, t: (evs.length + 1) * 400 });
      });
      return encodeBlueprintLog([...evs, { k: "c", t: (evs.length + 1) * 400 }]);
    }
    case "codebreaker":
      return encodeCodebreakerLog([{ pegs: p.code!, t: 4_000 }]);
    case "commonground": {
      const taps: CommonGroundTap[] = [];
      for (let i = 0; i + 1 < p.cards.length && (i + 1) * 1_200 < 55_000; i++) taps.push({ s: sharedSymbols(p.cards[i]!, p.cards[i + 1]!)[0]!, t: (i + 1) * 1_200 });
      return encodeCommonGroundTaps(taps);
    }
    case "cups":
      return cupsKitLog(p, "perfect", 1);
    case "maze": {
      const steps = mazeKeysPlay(p, makeRng(1), PERFECT).steps;
      return sentAnswer(p, steps);
    }
    case "queens": {
      const board = decodeQueens("", p.size);
      for (const c of p.solution!) board[c] = 1;
      return encodeQueens(board);
    }
    case "rings":
      return encodeGear((p.solution ?? []).map((m, k) => ({ k: m % 2 ? "r" : "l", i: m >> 1, t: 1_500 * (k + 1) })));
    case "roundtrip": {
      const order = heldKarp(roundTripCosts(p)).tour;
      const pen: RoundTripEvent[] = order.slice(1).map((town, i) => ({ k: "join", town, t: (i + 1) * 1_500 }));
      return encodeRoundTrip([...pen, { k: "join", town: 0, t: order.length * 1_500 }]);
    }
    case "safe": {
      const safe = p as SafePuzzleData;
      const first = safe.slips!.map((_, i) => i).filter((i) => safe.slips![i]!.needs === undefined);
      const opens = [...first, ...safe.slips!.map((_, i) => i).filter((i) => !first.includes(i))].map((open): SafeMove => ({ open }));
      const moves: SafeMove[] = [...opens, { code: safe.combination! }];
      return sentAnswer(p, moves.map((m, i) => ({ answer: encodeSlipLog(moves.slice(0, i + 1), "code" in m ? m.code : safe.combination!.map(() => 0)), atMs: 3_000 * (i + 1) })));
    }
    case "blowfirst":
      return encodeBlowTaps(patientRun(p).taps);
    case "snap":
      return snapKitLog(p, "perfect", 1);
    case "sprint":
      return sprintKitLog(p, "perfect", 1);
    case "trio":
      return trioKitLog(p, "perfect", 1);
    case "truecolours": {
      const sides = TRUE_COLOURS_LEVEL_RULES[p.level ?? "normal"].n;
      const taps = Array.from({ length: TC_CARDS }, (_, i) => ({ o: tcAnswers(p.cards[i]!.items, sides).set[0]!, t: TC_FIRST_MS + 300 + i * (300 + TC_FLIP_MS) }));
      return encodeTrueColours(taps);
    }
    case "wordthief":
      return encodeThiefLog(thiefDealProof(p).moves);
    default:
      return null;
  }
}

export function perfectAnswer(p: PuzzleData): string | null {
  const word = wordAnswer(p);
  if (word) return word;
  if (p.type === "tiles" && p.frame) return encodeGradient(gradientRoute(p.frame).map((n) => ({ a: Math.floor(n / 100), b: n % 100 })));
  if (p.type === "gravity" && usesPatternDec22(p, "gravity")) return (p.boardSolutions ?? []).join("");
  if (p.type === "pipes" && usesPatternDec22(p, "pipes")) return pipesAnswer(p);
  if (p.type === "lightup" && p.brackets) return encodeLamps(p.solution ?? [], []);
  const own = ownAnswer(p);
  if (own) return own;
  const kit = KITS[p.type];
  if (!kit) return null;
  const steps = kit.play(p, makeRng(1), PERFECT, puzzleTimeLimitMs(p)).steps;
  return steps.length ? sentAnswer(p, steps) : null;
}
