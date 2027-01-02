/** The matches of runs.json replayed on the live games' own rules, turned so the player whose phone it is sits at the bottom. */
import { rallyLiveGame, rallyLiveTurn, type RallyLiveState } from "@/lib/live/games/rally/game";
import { blockzoneLiveGame, blockzoneLiveSwap, type BlockzoneLiveState } from "@/lib/live/games/blockzone/game";
import { cueBallLiveGame, type CueBallLiveState } from "@/lib/live/games/cueball/game";
import { puckRushLiveGame, type PuckRushLiveState } from "@/lib/live/games/puckrush/game";
import { curlChampLiveGame, type CurlChampLiveState } from "@/lib/live/games/curlchamp/game";
import RUNS1 from "./runs.json";
import RUNS2 from "./runs2.json";
import RUNS3 from "./runs3.json";
const RUNS = { ...RUNS1, ...RUNS2, ...RUNS3 };
export interface Run { me: number; seed: number; decider: boolean; logs: number[][][]; end: number }
/** "<run>-turned" is the same match from the other end. */
export const run = (id: string): Run => { const r = (RUNS as never as Record<string, Run>)[id.replace("-turned", "")]!; return id.endsWith("-turned") ? { ...r, me: 1 - r.me } : r; };
const GAMES = { r: rallyLiveGame, b: blockzoneLiveGame, c: cueBallLiveGame, p: puckRushLiveGame, k: curlChampLiveGame } as const;
const kept = new Map<string, { states: unknown[]; }>();
/** Every tick's state, once. */
function all(id: string): unknown[] {
  const had = kept.get(id); if (had) return had.states;
  const r = run(id), g = GAMES[id[0] as "r"] as never as { init: (s: number, o: object) => { tick: number }; step: (s: unknown, i: unknown[]) => { tick: number }; isOver: (s: unknown) => boolean };
  let s = g.init(r.seed, { level: "normal", decider: r.decider, mustWin: r.decider && id[0] === "b" }); const states: unknown[] = [s], i = [0, 0];
  while (!g.isOver(s) && s.tick < r.end + 5) {
    const inp = [0, 1].map((k) => { const e = r.logs[k]![i[k]!]; if (!e || e[0] !== s.tick + 1) return null; i[k]!++; return { t: e[0], k: e[1], a: e[2], b: e[3], c: e[4], d: e[5] }; });
    s = g.step(s, inp); states.push(s);
  }
  kept.set(id, { states }); return states;
}
const at = (id: string, t: number) => { const a = all(id); return a[Math.max(0, Math.min(a.length - 1, Math.round(t * 60)))]; };
export const rallyAt = (id: string, t: number): RallyLiveState => { const s = at(id, t) as RallyLiveState; return run(id).me ? rallyLiveTurn(s) : s; };
export const blockAt = (id: string, t: number): BlockzoneLiveState => { const s = at(id, t) as BlockzoneLiveState; return run(id).me ? blockzoneLiveSwap(s) : s; };
export const cueAt = (id: string, t: number): CueBallLiveState => at(id, t) as CueBallLiveState;
/** The shot a Cue Ball player is lining up at t: the next one in the log. */
export const nextShot = (id: string, t: number) => { for (const [seat, log] of run(id).logs.entries()) for (const e of log) if (e[0]! > t * 60 && e[1] === 1) { const other = run(id).logs[1 - seat]!.find((o) => o[0]! > t * 60 && o[1] === 1); if (!other || other[0]! > e[0]!) return { seat, at: e[0]! / 60, a: e[2]!, b: e[3]!, c: e[4]!, d: e[5]! }; } return null; };

export const puckAt = (id: string, t: number): PuckRushLiveState => at(id, t) as PuckRushLiveState;
export const curlAt = (id: string, t: number): CurlChampLiveState => at(id, t) as CurlChampLiveState;
