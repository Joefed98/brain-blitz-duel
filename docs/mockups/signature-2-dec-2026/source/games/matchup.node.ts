/**
 * Gemstone (`matchup`): real deals at the live stamp (matchupRev 15) played by skill-band bots, for the gallery's frames.
 * Keeps only the states the page draws: mid-play, a real cascade fed by the refill queue (the board before the swap and
 * the swap's state, whose `lastAnimation` holds every step), the finishes and each level's mid-play.
 * Math.random is seeded for the whole plan (the bots draw from it), so a re-run draws the same pictures.
 */
import { botRun, seedRandom, type BotRun } from "../runs";

type Step = { cleared: number[]; created: unknown[]; detonated: number[]; moves: { fromRow: number; fromCol: number; toRow: number; toCol: number }[] };
type S = { tick: number; lastSteps: number; swaps: number; lastAnimation: Step[] };

const idx = (row: number, col: number) => row * 7 + col;

/**
 * One swap's chute gems: cells cleared by a later step of the swap that a refill of the same swap had landed on (a
 * landed refill keeps its origin as it falls further), with the deepest queue slot among them (0 = the next gem).
 */
export function chuteGems(steps: Step[]): { n: number; maxK: number } {
  const landed = new Map<number, number>();
  const used = Array<number>(7).fill(0);
  let n = 0;
  let maxK = -1;
  steps.forEach((step, si) => {
    if (si > 0)
      for (const c of step.cleared)
        if (landed.has(c)) {
          n++;
          maxK = Math.max(maxK, landed.get(c)!);
        }
    for (const c of step.cleared) landed.delete(c);
    for (const m of step.moves) {
      if (m.fromRow < 0) continue;
      const from = idx(m.fromRow, m.fromCol);
      const k = landed.get(from);
      if (k !== undefined) {
        landed.delete(from);
        landed.set(idx(m.toRow, m.toCol), k);
      }
    }
    const refills = step.moves.filter((m) => m.fromRow < 0).sort((a, b) => a.toCol - b.toCol || b.toRow - a.toRow);
    for (const m of refills) {
      landed.set(idx(m.toRow, m.toCol), used[m.toCol]!);
      used[m.toCol]! += 1;
    }
  });
  return { n, maxK };
}

/** Swaps whose later steps clear a cell a refill (a gem from the queue) landed on: a cascade the queue fed. */
function queueCascades(run: BotRun, minSteps: number): { pre: S; swap: S; fed: number }[] {
  const out: { pre: S; swap: S; fed: number }[] = [];
  let prev: S | null = null;
  for (let t = 0; t <= run.lastTick; t++) {
    const s = run.states[t] as S | undefined;
    if (!s) continue;
    if (prev && s.swaps !== prev.swaps && s.lastSteps >= minSteps) {
      const { n: fed, maxK } = chuteGems(s.lastAnimation);
      // Only cascades the chute showed (every fed gem among the three in view before the swap).
      if (fed > 0 && maxK <= 2) out.push({ pre: prev, swap: s, fed });
    }
    prev = s;
  }
  return out;
}

/**
 * The proposed Chute gems count (matchupRev 16): gems that fell in from the refill queue during a swap's resolution and
 * were cleared in a line by a later step of that same swap. Kept on each state as `__chute` (up to its tick) for the
 * page's pills and score. Needs a run kept every tick.
 */
function countChute(run: BotRun): void {
  let prev: S | null = null;
  let n = 0;
  for (let t = 0; t <= run.lastTick; t++) {
    const s = run.states[t] as (S & { __chute?: number }) | undefined;
    if (!s) continue;
    if (prev && s.swaps !== prev.swaps) n += chuteGems(s.lastAnimation).n;
    s.__chute = n;
    prev = s;
  }
}

function pick(run: BotRun, at: number): unknown {
  const ticks = Object.keys(run.states).map(Number).sort((a, b) => a - b);
  return run.states[ticks.find((x) => x >= at) ?? ticks.at(-1)!];
}

/** The proposed matchupRev 16 split on Normal (the page's newScore): goals 65 at 5, chests 65 at 2, gems 40 at 320, chute 30 at 60. */
const SEED = 4103;

function newSplit(s: { goalLeft?: number[]; treasures?: number; gemsCleared?: number; ocExtra?: number; __chute?: number }): number {
  const line = (max: number, n: number, full: number) => Math.min(max, Math.floor((max * n) / full));
  const goals = (s.goalLeft ?? []).filter((x) => x === 0).length;
  return Math.min(200, line(65, goals, 5) + line(65, s.treasures ?? 0, 2) + line(40, (s.gemsCleared ?? 0) + (s.ocExtra ?? 0), 320) + line(30, s.__chute ?? 0, 60));
}

/**
 * A deal pinned to a seed. The kit's `dealSeed` seeds Math.random, but the generator draws the arcade seed elsewhere, so
 * the same dealSeed deals a different board each run; this deals the level's real puzzle and pins its seed, so every
 * board, queue, goal and ice cell (all derived from the seed) is the same on every run.
 */
async function dealt(seed: number, level?: string): Promise<Record<string, unknown>> {
  const { generatePuzzle } = await import("../../../../../src/lib/duel/generate.server");
  const p = generatePuzzle("matchup" as never, level ? { level: level as never } : {}) as unknown as Record<string, unknown>;
  return { ...p, seed };
}

export async function plan() {
  const restore = seedRandom(2026);
  try {
    const normal = await botRun("matchup", { bot: "near", puzzle: await dealt(SEED), every: 1 });
    const strong = await botRun("matchup", { bot: "perfect", puzzle: await dealt(SEED), every: 1 });
    const weak = await botRun("matchup", { bot: "weak", puzzle: await dealt(SEED), every: 1 });
    for (const r of [normal, strong, weak]) countChute(r);
    // The win: the perfect bot's first deal that the new split takes to 200 (deal 11's perfect run keeps one chest).
    let win: { deal: number; state: unknown; score: number } | null = null;
    for (const deal of [SEED, 4104, 4105, 4106, 4107, 4108, 4109, 4110, 4111, 4112]) {
      const r = await botRun("matchup", { bot: "perfect", puzzle: await dealt(deal), every: 1 });
      countChute(r);
      const st = r.states[r.lastTick];
      const sc = newSplit(st as never);
      if (!win || sc > win.score) win = { deal, state: st, score: sc };
      if (sc >= 200) break;
    }
    const lv: Record<string, unknown> = {};
    for (const level of ["easy", "hard", "expert"] as const) {
      const r = await botRun("matchup", { bot: "near", puzzle: await dealt(SEED, level), every: 1, until: 2760 });
      countChute(r);
      lv[level] = pick(r, 2700);
    }
    const all = [...queueCascades(normal, 3), ...queueCascades(strong, 3)];
    // The signature's cascade: the deepest the queue fed after the first 20 s; today's lucky one: any deep one.
    // The new stamp has no specials, so the signature's swap is one that makes none and sets none off.
    const plain = (c: { swap: S }) => c.swap.lastAnimation.every((st) => !st.created.length && !st.detonated.length);
    const sig = [...all].filter((c) => c.swap.tick > 1200 && c.swap.tick < 4800 && plain(c)).sort((a, b) => b.fed - a.fed || b.swap.lastSteps - a.swap.lastSteps)[0] ?? all[0]!;
    const luck = [...all].sort((a, b) => b.swap.lastSteps - a.swap.lastSteps)[0]!;
    const last = (r: BotRun) => r.states[r.lastTick];
    return {
      rev: normal.rev,
      runTicks: normal.runTicks,
      scores: { normal: normal.score, strong: strong.score, weak: weak.score },
      chute: { normal: (normal.states[normal.lastTick] as { __chute: number }).__chute, strong: (strong.states[strong.lastTick] as { __chute: number }).__chute, weak: (weak.states[weak.lastTick] as { __chute: number }).__chute },
      mid: pick(normal, 2700),
      // The rival in the Rival frame: the perfect bot's own run on the same deal at the same tick (a ghost is exact).
      rival: pick(strong, 2700),
      sig,
      luck,
      win: win!.state,
      winDeal: win!.deal,
      winScore: win!.score,
      loss: last(weak),
      lv: { easy: lv.easy, normal: pick(normal, 2700), hard: lv.hard, expert: lv.expert },
    };
  } finally {
    restore();
  }
}
