/** Polypotions' deal and grade on tubesRev 4 (agreed/potions.ts), server only. */
import type { Graded } from "../grade";
import { seededRng } from "../seededRng";
import { parPoints, speedPoints } from "../standard/shape";
import { decodeTubeLog, encodeTubeMoves } from "../tubes";
import type { TubesPuzzleData } from "../types";
import { POTIONS_AGREED, TUBES_REV_AGREED, vialRulesOf, type PotionsLevel } from "./potions";
import { POTIONS_BANK } from "./potionsBank.data";
import { agreedFinish, agreedUnfinished, type AgreedRun } from "./shell.server";
import { replayVials, unlikeBoundaries } from "./vials";

/** A rack of the level's bank with its colours and its full flasks' places dealt afresh, all from the seed. */
export function dealPotionsAgreed(seed: number, level: PotionsLevel = "normal"): TubesPuzzleData {
  const rng = seededRng(seed);
  const L = POTIONS_AGREED.levels[level];
  const [rack = "", onlyText = "", route = ""] = rng.pick(POTIONS_BANK[level]).split("|");
  const banked = rack.split(".").map((t) => [...t].map(Number));
  const places = rng.shuffle(Array.from({ length: L.colours }, (_, i) => i));
  const colours = rng.shuffle(Array.from({ length: L.colours }, (_, i) => i));
  const at = (flask: number) => places[flask] ?? flask;
  const tubes: number[][] = Array.from({ length: L.flasks }, () => []);
  banked.forEach((t, i) => (tubes[at(i)] = t.map((c) => colours[c]!)));
  const moves = (route.match(/../g) ?? []).map((m) => ({ from: at(parseInt(m[0]!, 36)), to: at(parseInt(m[1]!, 36)) }));
  return {
    type: "tubes",
    tubes,
    minMoves: moves.length,
    solution: encodeTubeMoves(moves),
    tubesRev: TUBES_REV_AGREED,
    pourLimit: moves.length + POTIONS_AGREED.spare,
    // Its own par line and bonus, as the depth stamp's (logicDepth.ts), so no layer above it stamps it again.
    depthRev: 3,
    par: moves.length,
    vial: { flask: L.flasks - 1, uses: L.uses },
    ...(L.only ? { only: { flask: L.flasks - 2, colour: colours[Number(onlyText)]! } } : {}),
    timeLimitMs: L.timeLimitMs,
    levelFullByS: L.fullByS,
  };
}

export function gradePotionsAgreed(run: AgreedRun<TubesPuzzleData>): Graded {
  const { puzzle: p, body } = run;
  const rules = vialRulesOf(p)!;
  const par = p.par ?? p.minMoves ?? 0;
  const r = replayVials(p.tubes, rules, decodeTubeLog(body, p.tubes.length), p.pourLimit ?? null);
  const flasks = new Set(p.tubes.flat()).size;
  const boundaries = unlikeBoundaries(p.tubes);
  const left = unlikeBoundaries(r.tubes);
  const counts = { correctCount: r.sorted, errors: null, facts: { solved: r.solved, moves: r.moves, minMoves: par, sorted: r.sorted, flasks, parted: Math.max(0, boundaries - left), boundaries, vialLeft: r.uses, ...(p.pourLimit ? { pourLimit: p.pourLimit } : {}), outOfPours: r.outOfPours } };
  if (r.solved) {
    return agreedFinish(run, {
      speed: speedPoints(POTIONS_AGREED.speed, run.msLeft, run.limitMs, (p.levelFullByS ?? POTIONS_AGREED.levels.normal.fullByS) * 1000),
      bonus: parPoints(POTIONS_AGREED.pours, r.moves, par, par + POTIONS_AGREED.spare),
      measure: "par",
      ...counts,
    });
  }
  const share = (r.sorted / flasks + Math.max(0, boundaries - left) / Math.max(1, boundaries)) / 2;
  return agreedUnfinished(run, { credit: POTIONS_AGREED.unfinished * share, ...counts });
}
