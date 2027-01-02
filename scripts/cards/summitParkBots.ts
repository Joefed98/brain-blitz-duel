/**
 * Players for Summit tripeaksRev 8 (scripts only): each sees what the table shows (every peak card's rank, the discard,
 * the next stock card, the parked card) and never the stock's order. A player looks some plays ahead, takes the longest
 * run it finds, parks when that opens a run, and draws when nothing plays. Better players look further and act faster.
 */
import { readFileSync } from "node:fs";
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { TP_CARDS, TP_CHECKPOINT_INTERVAL, TP_INPUT_TAP, TP_STOCK_PILE, tpCheckpoint, tpFree, type TpState } from "../../src/lib/arcade/cards/tripeaks";
import { summitApply, summitCanPark, summitParkGame, summitParkPlays, TP_INPUT_PARK, TP_PARK_PILE, TP_REV_PLAN, type SummitLevel } from "../../src/lib/arcade/cards/tripeaks";
import { encodeTripeaksRun } from "../../src/lib/duel/cards";

export interface SummitPlayer { look: number; gap: number; parks: boolean; slip: number }
export const SUMMIT_PLAYERS: Readonly<Record<"weak" | "average" | "good" | "great", SummitPlayer>> = {
  weak: { look: 1, gap: 105, parks: false, slip: 0.15 },
  average: { look: 3, gap: 80, parks: true, slip: 0.05 },
  good: { look: 6, gap: 58, parks: true, slip: 0 },
  great: { look: 12, gap: 42, parks: true, slip: 0 },
};

/** The longest run of plays from here, up to `look`, and its first tap. */
function longest(state: TpState, look: number, budget: { n: number }, flip: () => number): { length: number; first: number } {
  let best = { length: 0, first: -1 };
  const options: number[] = [];
  for (let i = 0; i < TP_CARDS; i++) if (tpFree(state, i)) options.push(i);
  if (summitParkPlays(state)) options.push(TP_PARK_PILE);
  for (const a of options) {
    const next = summitApply(state, TP_INPUT_TAP, a);
    if (!next) continue;
    const length = 1 + (look > 1 && budget.n-- > 0 && next.clearedCount < TP_CARDS ? longest(next, look - 1, budget, flip).length : 0);
    if (length > best.length || (length === best.length && flip() < 0.5)) best = { length, first: a };
    if (best.length >= look) break;
  }
  return best;
}

/** The player's next action. */
export function summitChoice(state: TpState, player: SummitPlayer, rnd: () => number): { k: number; a: number } | null {
  const plays = longest(state, player.look, { n: 3000 }, rnd);
  const draw = state.stockPos < state.stock.length ? { k: TP_INPUT_TAP, a: TP_STOCK_PILE } : null;
  if (plays.first >= 0 && !(draw && rnd() < player.slip)) return { k: TP_INPUT_TAP, a: plays.first };
  if (player.parks && !state.parkUsed) {
    let best = { length: draw ? 2 : -1, card: -1 };
    for (let i = 0; i < TP_CARDS; i++) {
      if (!summitCanPark(state, i)) continue;
      const r = longest(summitApply(state, TP_INPUT_PARK, i)!, player.look, { n: 800 }, rnd);
      if (r.length > best.length) best = { length: r.length, card: i };
    }
    if (best.card >= 0) return { k: TP_INPUT_PARK, a: best.card };
  }
  return draw;
}

export function summitRandom(seed: number): () => number {
  let x = (Math.imul(seed + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return (x >>> 4) / 0x10000000;
  };
}

/** One run on a level's deal, an action every `gap` ticks. */
export function summitPlay(level: SummitLevel, seed: number, next: (s: TpState, k: number) => { k: number; a: number } | null, gap: number, rev?: number): { raw: string; state: TpState } {
  const game = summitParkGame(level, rev);
  let state = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof tpCheckpoint>[] = [];
  let k = 0;
  while (!game.isOver(state) && state.tick < game.runTicks) {
    const t = state.tick + 1;
    const act = t % gap === 0 ? next(state, k++) : null;
    state = game.step(state, act ? recordInput(events, { ...act, t, b: 0, c: 0, d: 0 }, game.inputRanges ?? []) : null);
    if (state.tick % TP_CHECKPOINT_INTERVAL === 0) checkpoints.push(tpCheckpoint(state));
  }
  return { raw: encodeTripeaksRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints }), state };
}

/** A stored line's actions (summitParkSolver.ts) as inputs. */
export const summitLineAct = (a: number) => (a >= 100 ? { k: TP_INPUT_PARK, a: a - 100 } : { k: TP_INPUT_TAP, a });

/**
 * The stored line of a level's bank deal that scores 200: tripeaksRev 8's (scripts/fixtures/summit-park-deals.json) is its par in
 * draws with a run of ten in it, tripeaksRev 9's (summit-plan-lines.json, scripts/summit-plan-deals.ts) fills the long runs too.
 */
export function summitParkLine(level: SummitLevel, index: number, rev?: number): number[] {
  if (rev === TP_REV_PLAN) {
    const lines = JSON.parse(readFileSync(new URL("../fixtures/summit-plan-lines.json", import.meta.url), "utf8")) as Record<SummitLevel, string[]>;
    return lines[level][index]!.split(",").map(Number);
  }
  const lines = JSON.parse(readFileSync(new URL("../fixtures/summit-park-deals.json", import.meta.url), "utf8")) as Record<SummitLevel, { line: string }[]>;
  return lines[level][index]!.line.split(",").map(Number);
}

/** The share of careful but varied runs, with no clock, that clear a deal within `draws` stock cards. */
export function summitClearShare(start: TpState, tries: number, seed: number): { share: number; draws: number } {
  let clears = 0;
  let draws = 0;
  for (let i = 0; i < tries; i++) {
    const rnd = summitRandom(seed * 131 + i);
    let s = start;
    for (let k = 0; k < 80 && s.clearedCount < TP_CARDS; k++) {
      const act = summitChoice(s, { look: 4, gap: 1, parks: true, slip: 0.03 }, rnd);
      const n = act && summitApply(s, act.k, act.a);
      if (!n) break;
      s = n;
    }
    if (s.clearedCount === TP_CARDS) {
      clears++;
      draws += s.turns;
    }
  }
  return { share: clears / tries, draws: clears ? draws / clears : 99 };
}
