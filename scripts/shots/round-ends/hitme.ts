/** Hit Me's pictures by real play (recipe.ts): the 200 proof's run for the win, a beginner's and a slow hand's for the losses, a good hand's on the level's own deal mid-play. */
import { hitmeAdvance, hitmeInit, hmTotal } from "../../../src/lib/arcade/hitme";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { Level } from "../../../src/lib/levels/levels";
import { playAs, proveRun } from "../../hitme-lib";
import { seedOf } from "./play";
import { played } from "./liveDeal";
import type { Recipes } from "./recipe";

/** A good hand's run, at the first busy moment past half way: ships in three lanes, cards in three trays. */
const mid = (seed: number, level: Level) => {
  let best = { events: [] as ArcadeInputEvent[], at: 0, v: -1 };
  for (let salt = 1; salt < 12; salt++) {
    const events: ArcadeInputEvent[] = [];
    const end = playAs("good", seed, level, salt, events);
    const at = new Map(events.map((e) => [e.t, e]));
    const s = hitmeInit(seed, level);
    while (s.tick < end.tick) {
      hitmeAdvance(s, at.get(s.tick + 1) ?? null);
      if (s.tick < 900 || s.tick > 2700 || s.lives < s.lv.lives) continue;
      const up = s.ships.filter((h, i) => s.hp[i]! > 0 && h.at <= s.tick + s.skip && s.y[i]! / 256 > 60).length;
      const v = up + s.hands.filter((h) => hmTotal(h) >= 10).length * 1.5 + (s.ev.some((e) => s.tick - e.t < 24 && s.tick - e.t > 4) ? 2 : 0) + (s.jam.some(Boolean) ? 1 : 0);
      if (v > best.v) best = { events, at: s.tick, v };
    }
  }
  return { events: best.events, at: best.at + 2 };
};
/** A beginner's run cut off after `stop` ticks: left alone, the last ships land. */
function lives(seed: number): ArcadeInputEvent[] {
  const log: ArcadeInputEvent[] = [];
  playAs("beginner", seed, "normal", 2, log);
  return log.filter((e) => e.t < 1700);
}
/** For the game's tile: a beginner's busy sky on the intro's own deal, as a 21 clears a lane (photoSpecs.ts names the tick). */
function crowd(seed: number): ArcadeInputEvent[] {
  const log: ArcadeInputEvent[] = [];
  playAs("beginner", seed, "normal", 11, log);
  return log;
}

const pictures = {
  easy: { level: "easy", play: played("hitme", "easy", mid) },
  expert: { level: "expert", play: played("hitme", "expert", mid) },
  win: { audit: (p) => ({ events: proveRun(seedOf(p), "normal").events }) },
  "loss-lives": { audit: (p) => ({ events: lives(seedOf(p)) }) },
} satisfies Recipes;

export default { ...pictures, tile: { audit: (p: Parameters<typeof seedOf>[0]) => ({ events: crowd(seedOf(p)) }) } };
