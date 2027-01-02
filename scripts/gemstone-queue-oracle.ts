/**
 * Gemstone's planning player for matchupRev 16 (docs/arcade-standard/matchup.md "matchupRev 16"): a beam search over the
 * real step function. Every swap is made `gap` ticks after the board has settled (HUMAN_LIMITS' reaction and move are 24),
 * so its runs are ones a hand could enter; its runs are proved by the server's own replay, never by its own count.
 * `queueSight: false` plays only on what a player sees: gems beyond the preview are hidden from its look-ahead.
 *
 *   bun scripts/gemstone-queue-oracle.ts <level> [seeds=20] [gap=30] [beam=12]     (a calibration table)
 */
import { MATCHUP_INPUT_SWAP, MATCHUP_ROWS, MATCHUP_SIZE, MATCHUP_TREASURE, matchupGoalsMet, matchupGameFor, MATCHUP_REV_REFILL, MATCHUP_V17_CORE_MAX, MATCHUP_V17_GOALS_MAX, MATCHUP_V17_MARK, MATCHUP_V17_REFILL_MAX, MATCHUP_V17_TREASURE_MAX, matchupStdScore, matchupSwapOkV16, matchupV16RulesOf, MATCHUP_V16_CHEST_ROW, MATCHUP_V16_CORE_MAX, MATCHUP_V16_GOALS_MAX, MATCHUP_V16_REFILL_MAX, MATCHUP_V16_TREASURE_MAX, type MatchupState } from "../src/lib/arcade/matchup";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

export interface GemRun {
  state: MatchupState;
  events: ArcadeInputEvent[];
  score: number;
}

/** How far along a state is, in points held exactly, with a little for work under way (goal gems, chests on their way). */
function worth(s: MatchupState): number {
  const full = matchupV16RulesOf(s).full;
  const steps = s.queue16 === MATCHUP_V17_MARK;
  const CORE = steps ? MATCHUP_V17_CORE_MAX : MATCHUP_V16_CORE_MAX;
  const CHESTS = steps ? MATCHUP_V17_TREASURE_MAX : MATCHUP_V16_TREASURE_MAX;
  const GOALS = steps ? MATCHUP_V17_GOALS_MAX : MATCHUP_V16_GOALS_MAX;
  const REFILLS = steps ? MATCHUP_V17_REFILL_MAX : MATCHUP_V16_REFILL_MAX;
  const need = s.goalNeed ?? [];
  const left = s.goalLeft ?? [];
  const goals = matchupGoalsMet(s);
  let v = (GOALS * Math.min(goals, full.goals)) / full.goals;
  v += (CHESTS * Math.min(s.treasures ?? 0, full.treasure)) / full.treasure;
  v += (CORE * Math.min(s.gemsCleared ?? 0, full.gems)) / full.gems;
  v += (REFILLS * Math.min(s.refills ?? 0, full.refills)) / full.refills;
  if (goals < full.goals) {
    // The goals nearest to done are the ones still needed.
    const open = left.map((l, i) => ({ l, n: need[i] ?? 1 })).filter((g) => g.l > 0).sort((x, y) => x.l - y.l).slice(0, full.goals - goals);
    for (const g of open) v += (0.7 * GOALS * (1 - g.l / g.n)) / full.goals;
  }
  if ((s.treasures ?? 0) < full.treasure) {
    const at = s.cells.indexOf(MATCHUP_TREASURE);
    if (at >= 0) v += (0.95 * CHESTS * Math.max(0, Math.trunc(at / MATCHUP_SIZE) - MATCHUP_V16_CHEST_ROW)) / ((MATCHUP_ROWS - 1 - MATCHUP_V16_CHEST_ROW) * full.treasure);
  }
  return v;
}

export function legalSwaps(s: MatchupState): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  const ice = s.ice ?? [];
  for (let row = 0; row < MATCHUP_ROWS; row++)
    for (let col = 0; col < MATCHUP_SIZE; col++) {
      const a = row * MATCHUP_SIZE + col;
      if (col + 1 < MATCHUP_SIZE && matchupSwapOkV16(s.cells, ice, a, a + 1)) out.push([row, col, row, col + 1]);
      if (row + 1 < MATCHUP_ROWS && matchupSwapOkV16(s.cells, ice, a, a + MATCHUP_SIZE)) out.push([row, col, row + 1, col]);
    }
  return out;
}

export function gemOracle(seed: number, level: string, opts: { gap?: number; beam?: number; rev?: number } = {}): GemRun {
  const gap = opts.gap ?? 30;
  const width = opts.beam ?? 12;
  const game = matchupGameFor(opts.rev ?? MATCHUP_REV_REFILL, level);
  const last = game.maxTicks;
  type Node = { s: MatchupState; from: Node | null; e: ArcadeInputEvent | null; v: number };
  let beam: Node[] = [{ s: game.init(seed), from: null, e: null, v: 0 }];
  let best = beam[0]!;
  // Nodes are swap counts; time is part of the value, so a long cascade pays only when it earns.
  for (let depth = 0; depth < 400 && beam.length; depth++) {
    const next: Node[] = [];
    const seen = new Set<string>();
    for (const node of beam) {
      const at = Math.max(node.s.busyUntil ?? 0, node.s.tick) + gap;
      if (at > last) continue;
      const s0 = { ...node.s, tick: at - 1 };
      for (const [a, b, c, d] of legalSwaps(node.s)) {
        const e: ArcadeInputEvent = { t: at, k: MATCHUP_INPUT_SWAP, a, b, c, d };
        const s = game.step(s0, e);
        const key = s.cells.join() + s.heads.join();
        if (seen.has(key)) continue;
        seen.add(key);
        const child: Node = { s, from: node, e, v: worth(s) - (s.busyUntil ?? 0) * (190 / last) };
        if (s.full) {
          best = child;
          next.length = 0;
          depth = 1e9;
          break;
        }
        next.push(child);
      }
      if (depth >= 1e9) break;
    }
    if (depth >= 1e9) break;
    next.sort((x, y) => y.v - x.v);
    // Half the beam is the best outright, the rest the best of each chest depth, so a slower line that brings a chest down is kept.
    const kept = new Set(next.slice(0, width >> 1));
    const depths = new Map<number, number>();
    for (const node of next) {
      if (kept.size >= width * 2) break;
      const key = (node.s.treasures ?? 0) * MATCHUP_ROWS + Math.trunc(Math.max(0, node.s.cells.indexOf(MATCHUP_TREASURE)) / MATCHUP_SIZE);
      const n = depths.get(key) ?? 0;
      if (n >= width >> 2) continue;
      depths.set(key, n + 1);
      kept.add(node);
    }
    beam = [...kept];
    for (const node of beam) if (worth(node.s) > worth(best.s)) best = node;
  }
  const events: ArcadeInputEvent[] = [];
  for (let n: Node | null = best; n?.e; n = n.from) events.push(n.e);
  events.reverse();
  return { state: best.s, events, score: matchupStdScore(best.s) };
}

if (import.meta.main) {
  const [level = "normal", seeds = "20", gap = "30", beam = "12"] = process.argv.slice(2);
  const rows = [];
  const t0 = Date.now();
  for (let i = 0; i < Number(seeds); i++) {
    const r = gemOracle(1000 + i * 7919, level, { gap: Number(gap), beam: Number(beam) });
    rows.push(r);
  }
  const med = (f: (r: GemRun) => number) => rows.map(f).sort((a, b) => a - b).map((v, i, l) => (i === 0 || i === l.length >> 1 || i === l.length - 1 ? v : null)).filter((v) => v !== null).join("/");
  console.log(`${level} gap ${gap} beam ${beam}: ${rows.filter((r) => r.score === 200).length}/${rows.length} at 200; score ${med((r) => r.score)}; swaps ${med((r) => r.state.swaps)}; end s ${med((r) => Math.round((r.state.busyUntil ?? 0) / 60))}; gems ${med((r) => r.state.gemsCleared ?? 0)}; refills ${med((r) => r.state.refills ?? 0)}; goals ${med((r) => matchupGoalsMet(r.state))}; chests ${med((r) => r.state.treasures ?? 0)}; ${Date.now() - t0} ms`);
}
