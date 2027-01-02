import { grapplerRaceGame, GR_ROPE, GR_RUN_TICKS, grShare, type GrState } from "../../../src/lib/arcade/grapplerRace";
import { grLevelOf } from "../../../src/lib/arcade/grapplerLevels";
import { SWING24_DEAL } from "../../../src/lib/duel/swingDeal24.server";
import { play, thinker } from "../../grappler/players";
import { proofRun } from "../../grappler/proofs";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { ActionFrameRun } from "./types";

/**
 * The race through the forest (swingRev 24). `oracle` the proved best run; `idle` no input; `late<n>` and `fell<n>` a slower player whom the
 * clock catches at about n per cent of the way: with no fall, or with one (`fell`: in the river as the clock runs out).
 */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const l = grLevelOf(level), s0 = seed ?? SWING24_DEAL[l][0]![0], best = SWING24_DEAL[l].find((c) => c[0] === s0)?.[1] ?? GR_RUN_TICKS - 1;
  const out = (events: ArcadeInputEvent[]): ActionFrameRun => ({ seed: s0, level: l, events, data: { best } });
  if (input === "oracle") return out(proofRun(l, s0));
  if (input === "idle") return out([]);
  const m = /^(late|fell)(\d+)$/.exec(input);
  if (!m) throw new Error(`swing: no input ${input}`);
  const want = Number(m[2]), fell = m[1] === "fell";
  // The same player hangs on his first vine until the clock will catch him there: a few goes, from when he would have been that far.
  let near: { events: ArcadeInputEvent[]; off: number; say: string } | null = null;
  for (let go = 0; go < 8 && (near?.off ?? 99) > 3; go++) {
    let there = 0, falls = 0;
    const s1 = play(s0, l, thinker("master", 100 + go), { each: (q) => void (!there && grShare(q) >= want && ((there = q.tick), (falls = q.falls))) });
    if (!s1.done || (!fell && falls)) continue;
    for (const more of [0, 60]) {
      const think = thinker("master", 100 + go), wait = GR_RUN_TICKS - there + more, events: ArcadeInputEvent[] = [];
      let hung = 0;
      // `fell`: near the end he lets go over the water and catches nothing more.
      const s = play(s0, l, (q: GrState) => (q.mode === GR_ROPE && hung < wait && ++hung ? { down: true, pull: 0 } : fell && q.tick > GR_RUN_TICKS - 110 ? { down: false, pull: 0 } : think(q)), { log: events });
      const off = Math.abs(grShare(s) - want);
      if (s.done || (fell ? s.falls < 1 : s.falls > 0)) continue;
      if (!near || off < near.off) near = { events, off, say: `swing ${l} ${input}: ${grShare(s)} %, falls ${s.falls}, score ${grapplerRaceGame(l, best).score(s)}, tick ${s.tick}` };
    }
  }
  if (!near) throw new Error(`swing: no ${input} run on ${s0}`);
  console.log(near.say);
  return out(near.events);
}
