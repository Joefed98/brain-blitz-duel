/**
 * The Divide's script helpers for divideRev 2 (22 Dec 2026; docs/arcade-standard/divide.md): the player that proves its
 * deals, and the bots' runs, through the server's own encode + replay path. The prover is the oracle on divideRev 2's
 * chain rule, its swipes never closer than SWIPE_GAP ticks (two cells apart, 200 ms).
 *
 *   bun scripts/divide2-lib.ts [--level=hard] [--part=1/4] [--count=120]     # the player on the level's deal
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { DIVIDE_REV_DEEP, divideScore } from "../src/lib/arcade/divide";
import { replayDivideRun, type DivideResult } from "../src/lib/duel/divide";
import { DIVIDE_DEALS } from "../src/lib/duel/divideDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { divideAnswerFor, dividePlay, type DividePolicy } from "./divide-oracle";

/** The least ticks between two of the prover's inputs. */
export const SWIPE_GAP = 9;

export interface DivideRun2 {
  raw: string;
  events: ArcadeInputEvent[];
  liveScore: number;
  result: DivideResult;
}

/** Plays a policy on divideRev 2, encodes its run as the phone does and replays it as the server does. */
export function divideRun2(seed: number, level: Level, policy: DividePolicy): DivideRun2 {
  const play = dividePlay(seed, level, { ...policy, rev: DIVIDE_REV_DEEP });
  const raw = divideAnswerFor(seed, level, play.events, DIVIDE_REV_DEEP);
  return { raw, events: play.events, liveScore: divideScore(play.state), result: replayDivideRun(seed, raw, level, undefined, DIVIDE_REV_DEEP) };
}

export const swipeGap = (events: readonly ArcadeInputEvent[]) => events.reduce((least, e, i) => (i ? Math.min(least, e.t - events[i - 1]!.t) : least), 9_999);

/** How the prover looks for a route, in turn, until one scores 200. */
const TRIES: readonly DividePolicy[] = [{ room: 40 }, { room: 60 }, { room: 80 }, { room: 60, maxDepth: 8 }, { room: 50, maxDepth: 5 }, { room: 80, top: 24 }, { room: 100, top: 40, maxWait: 480 }];

/** The proving run on a seed: the first try that scores 200 with swipes a hand can make, else the best of them. */
export function deepRun(seed: number, level: Level): DivideRun2 {
  let best: DivideRun2 | null = null;
  for (const t of TRIES) {
    const r = divideRun2(seed, level, { ...t, chainAware: true, paced: true });
    if (r.result.flagged || swipeGap(r.events) < SWIPE_GAP) continue;
    if (!best || r.result.score > best.result.score) best = r;
    if (best.result.score === 200) break;
  }
  return best ?? divideRun2(seed, level, { top: 1, paced: true });
}

if (import.meta.main) {
  const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const [k, n] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
  for (const level of (arg("level")?.split(",") ?? LEVELS) as Level[]) {
    const t0 = Date.now();
    const seeds = DIVIDE_DEALS[level].slice(0, Number(arg("count") ?? 120)).filter((_, i) => i % n === k - 1);
    const rows = seeds.map((seed) => ({ seed, ...deepRun(seed, level) }));
    const short = rows.filter((r) => r.result.score !== 200);
    console.log(`${level} ${k}/${n}: ${rows.length - short.length} of ${rows.length} at 200, closest swipes ${Math.min(...rows.map((r) => swipeGap(r.events)))} ticks, ${Date.now() - t0} ms${short.map((r) => `\n   ${r.seed}: ${r.result.score} (${r.result.parts.map((p) => p.points).join("/")})`).join("")}`);
  }
}
