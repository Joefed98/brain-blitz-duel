/**
 * Puck Rush's run summary data (Dec 2026; display only): this player's stored log stepped through the sim (the same
 * steps the server's replay takes) with each shot's path kept, from the flick to its goal, save or miss. The reveal
 * draws them on the table (puckrush.renderer.ts drawPuckRushSummary); nothing here is sent or stored.
 */
import type { ArcadeInputEvent } from "./engine";
import { PR_LIVE, PR_OUT_GOAL, PR_OUT_NONE, PR_OUT_SAVE, puckRushGameFor, type PrState } from "./puckrush";

export interface PrSummaryShot {
  /** The puck's path (sim units), the flick to the end of the shot. */
  path: { x: number; y: number }[];
  /** PR_OUT_GOAL, PR_OUT_SAVE or PR_OUT_MISS; and whether it beat the keeper's read. */
  out: number;
  beat: number;
  /** It came off a rail (a bank) or carried spin (a curl). */
  banked: boolean;
  spin: number;
  /** How far it bent off the straight line from its start to its end (sim units): the best one is drawn as such. */
  bend: number;
}

export interface PrSummary {
  state: PrState;
  shots: PrSummaryShot[];
  goals: number;
  saves: number;
  /** The index of the best read-beating goal (the biggest bend), or −1. */
  best: number;
}

function bendOf(path: { x: number; y: number }[]): number {
  if (path.length < 3) return 0;
  const a = path[0]!, b = path[path.length - 1]!;
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  let most = 0;
  for (const p of path) most = Math.max(most, Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len);
  return most;
}

/**
 * The run's shots with their paths, gathered from the states a replay steps through, in order (`observe` for each,
 * then `finish` with the final state). Fed by the server's own replay (replayPuckRushRun's observer), so the summary
 * shows exactly the run that was scored.
 */
export function prSummaryCollector(): { observe: (s: PrState) => void; finish: (s: PrState) => PrSummary } {
  const paths: { x: number; y: number }[][] = [];
  const meta: { banked: boolean; spin: number }[] = [];
  const observe = (s: PrState) => {
    const i = s.shots - 1;
    if (i < 0) return;
    const rec = s.log[i];
    const path = (paths[i] ??= []);
    meta[i] ??= { banked: false, spin: 0 };
    // Keep the path while the shot is live and until the tick its outcome is set (a goal, a save, a miss).
    const open = !!rec && (rec.out === PR_OUT_NONE || s.outTick === s.tick) && path.length < 400;
    if (open && (s.phase === PR_LIVE || s.outTick === s.tick)) {
      path.push({ x: s.x, y: s.y });
      meta[i]!.banked ||= s.rails > 0;
      if (s.spin !== 0) meta[i]!.spin = s.spin;
    }
  };
  const finish = (s: PrState): PrSummary => {
    const shots: PrSummaryShot[] = s.log.map((r, i) => {
      const path = [{ x: r.x, y: r.y }, ...(paths[i] ?? [])];
      return { path, out: r.out, beat: r.beat, banked: meta[i]?.banked ?? false, spin: meta[i]?.spin ?? 0, bend: bendOf(path) };
    });
    let best = -1;
    shots.forEach((sh, i) => {
      if (sh.out === PR_OUT_GOAL && sh.beat && (best < 0 || sh.bend > shots[best]!.bend)) best = i;
    });
    return {
      state: s,
      shots,
      goals: shots.filter((sh) => sh.out === PR_OUT_GOAL).length,
      saves: shots.filter((sh) => sh.out === PR_OUT_SAVE).length,
      best,
    };
  };
  return { observe, finish };
}

/** The summary of a whole run stepped from its events (the oracle's runs, checks): every tick to the sim's end. */
export function prSummaryOf(seed: number, level: unknown, events: readonly ArcadeInputEvent[], rev?: number | null): PrSummary {
  const game = puckRushGameFor(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  const c = prSummaryCollector();
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    c.observe(s);
  }
  return c.finish(s);
}

/** The best shot's words ("the curl past the keeper"), or null. */
export function prBestWords(sum: PrSummary): string | null {
  const b = sum.shots[sum.best];
  if (!b) return null;
  return b.banked ? "the bank past the keeper" : "the curl past the keeper";
}
