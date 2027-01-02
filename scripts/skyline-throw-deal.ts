/**
 * High Rise's proved deal on skylineRev 16 (the thrown floor, 1 Jan 2027; docs/arcade-standard/skyline.md "skylineRev
 * 16"): writes src/lib/duel/skylineDealV16.server.ts. A seed is kept for a level only when a run held to a person's limits
 * (no tap sooner than SETTLE ticks after its floor comes in) reaches the level's full height and its level floors for
 * exactly 200 through the server's grade of the dealt puzzle.
 *
 *   bun scripts/skyline-throw-deal.ts [--check]
 */
import { skylineCheckpoint, skylineGameFor, skylineLevelFloors, SKYLINE_CHECKPOINT_INTERVAL, type SkylineState } from "../src/lib/arcade/skyline";
import { SKYLINE_REV_THROW, throwRoof, throwRulesOf, throwSits, throwWidth } from "../src/lib/arcade/skylineThrow";
import { encodeSkylineRun } from "../src/lib/duel/skyline";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { landings } from "./skyline-throw-players";

/** The soonest tap after a floor comes in (0.25 s). */
export const THROW_SETTLE = 15;
const PX = 256;
const SEE = { wind: 1, sway: 1 };

export const throwPuzzle = (seed: number, level: ActionLevel): PuzzleData =>
  ({ type: "skyline", seed, skylineRev: SKYLINE_REV_THROW, ...(level === "normal" ? {} : { level }) }) as PuzzleData;

interface Node { s: SkylineState; taps: readonly number[]; worth: number }

/** The throws worth trying from here: the soonest of each kind of landing. */
function tries(s: SkylineState): number[] {
  const t = s.thr!;
  const r = throwRulesOf(t);
  const w = throwWidth(t.plan, t.i);
  const L = landings(s, 110, SEE, true);
  const seen = new Map<string, number>();
  const out: number[] = [];
  for (let n = 1; n <= L.length; n++) {
    const at = L[n - 1]!.at;
    if (Number.isNaN(at) || t.hang + n <= THROW_SETTLE) continue;
    const q = throwSits(t, t.i, Math.round(at - w / 2));
    const over = Math.max(q.left, q.right) / PX;
    if (Math.abs(at - w / 2 - q.x) > 6 * PX || at <= throwRoof(t).l + 4 * PX || at >= throwRoof(t).r - 4 * PX) continue;
    let kind = "flush";
    if (over > 0) {
      const side = q.pull > 0 ? 1 : -1;
      if (!t.lean) kind = `lean${side}:${Math.floor(over / 12)}`;
      else if (side === t.lean.side) continue;
      else kind = Math.abs(t.lean.pull + q.pull) * 1000 <= r.level[1] * Math.abs(t.lean.pull) ? "answer" : "other";
      if (over > w / PX / 2.2) continue;
    }
    const had = seen.get(kind) ?? 0;
    if (had >= (kind === "answer" || kind === "flush" ? 2 : 1)) continue;
    seen.set(kind, had + 1);
    out.push(n - 1);
  }
  return out;
}

/** Floors the proof runs aim for, by the sim's level order (normal, easy, hard, expert): well past the height's full line. */
const PROOF_FLOORS = [56, 64, 52, 48];

/** What a place in the run is worth, in ticks: later is worse; a wide level roof and level floors are better. */
function worth(s: SkylineState): number {
  const t = s.thr!;
  const wide = Math.min(300, (throwRoof(t).r - throwRoof(t).l) / PX);
  const level = Math.min(0, skylineLevelFloors(t) - (s.placed * throwRulesOf(t).fullLevel) / PROOF_FLOORS[t.lv]!);
  return -s.tick + wide * 0.45 + level * 9 - (t.lean ? 22 : 0) - s.livesLost! * 200;
}

/** The proof run's taps, and the state it ends on: a beam of the best few towers at each height. */
export function throwOracle(seed: number, level: ActionLevel, width = 7): { taps: number[]; state: SkylineState } {
  const game = skylineGameFor(SKYLINE_REV_THROW, level);
  let beam: Node[] = [{ s: game.init(seed), taps: [], worth: 0 }];
  let best = beam[0]!;
  let bestScore = 0;
  for (let round = 0; round < 90 && beam.length; round++) {
    const next: Node[] = [];
    for (const node of beam) {
      const now = new Set(tries(node.s));
      let s = node.s;
      const last = Math.max(-1, ...now);
      for (let n = 0; n <= last && !game.isOver(s); n++) {
        if (now.has(n)) {
          let q = game.step(s, true);
          const taps = [...node.taps, q.tick];
          while (!game.isOver(q) && (q.thr!.mode !== 0 || q.thr!.hang < 0)) q = game.step(q, false);
          if (q.livesLost === node.s.livesLost) {
            const kid = { s: q, taps, worth: worth(q) };
            if (!game.isOver(q)) next.push(kid);
            const score = game.score(q);
            if (score > bestScore) [best, bestScore] = [kid, score];
          }
        }
        s = game.step(s, false);
      }
    }
    if (bestScore >= 200) break;
    next.sort((a, b) => b.worth - a.worth);
    beam = [];
    for (const k of next) {
      if (beam.length >= width) break;
      if (!beam.some((b) => b.s.tick === k.s.tick && b.s.blocks[b.s.blocks.length - 1]!.w === k.s.blocks[k.s.blocks.length - 1]!.w)) beam.push(k);
    }
  }
  return { taps: [...best.taps], state: best.s };
}

/** Taps as the phone sends them, and the server's grade of them. */
export function throwProof(seed: number, level: ActionLevel, taps: readonly number[]) {
  const game = skylineGameFor(SKYLINE_REV_THROW, level);
  const on = new Set(taps);
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, on.has(s.tick + 1));
    if (s.tick % SKYLINE_CHECKPOINT_INTERVAL === 0) checkpoints.push(skylineCheckpoint(s));
  }
  const raw = encodeSkylineRun({ seed, claimedScore: game.score(s), inputs: [...taps], endTick: s.tick, checkpoints });
  return { ...graded(throwPuzzle(seed, level), raw), raw, state: s };
}

/** A seed the deal keeps. */
export function throwKeep(level: ActionLevel, seed: number): boolean {
  const g = throwProof(seed, level, throwOracle(seed, level).taps);
  return g.score === 200 && !g.flagged;
}

if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/skylineDealV16.server.ts",
    doc: `High Rise's proved deal on skylineRev 16 (the thrown floor, 1 Jan 2027; built by \`bun scripts/skyline-throw-deal.ts\`,\n * do not edit): for each level, the seeds on which a run held to a person's limits reaches the full height and every level\n * floor for exactly 200 through the server's grade of the dealt puzzle.`,
    name: "SKYLINE_V16_DEAL",
    pick: "skylineDealSeedV16",
    candidates: dealCandidates(400, 0x4853),
    max: 300,
    keep: throwKeep,
  });
