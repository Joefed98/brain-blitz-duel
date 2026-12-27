/** One Bolt's pictures by real play (recipe.ts): the 200 proof's run for the win, a beginner's for each loss, the proof on the level's own deal mid-play. */
import { oneboltAdvance, oneboltInit, type ObState } from "../../../src/lib/arcade/onebolt";
import type { Level } from "../../../src/lib/levels/levels";
import { playAs, proveEvents, type Hands } from "../../onebolt-lib";
import { seedOf } from "./play";
import { played } from "./liveDeal";
import type { Recipes } from "./recipe";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";

/** The proof's run, and the tick its last hall is `share` wired. */
const mid = (share: number) => (seed: number, level: Level) => {
  const events = proveEvents(seed, level)!.events;
  const at = new Map(events.map((e) => [e.t, e]));
  const s: ObState = oneboltInit(seed, level);
  while (!s.ended && !(s.hall === s.halls.length - 1 && s.wired.length >= s.halls[s.hall]!.bots.length * share)) oneboltAdvance(s, at.get(s.tick + 1) ?? null);
  return { events, at: s.tick + 8 };
};
/** The first run of these hands that ends this way (the hands are seeded, so it is the same one every time). */
function losing(seed: number, ended: number): ArcadeInputEvent[] {
  for (const hands of ["beginner", "good"] as const satisfies readonly Hands[])
    for (let salt = 1; salt < 40; salt++) {
      const log: ArcadeInputEvent[] = [];
      const s = playAs(hands, seed, "normal", salt, log);
      if (s.ended === ended && s.wired.length > 2) return log;
    }
  throw new Error(`onebolt: no played loss ${ended}`);
}

/** The clock loss: a good hand that wasted its first bolts, so the buzzer goes with robots still unwired. */
function late(seed: number): ArcadeInputEvent[] {
  for (let off = 1800; off < 3600; off += 120) {
    const log: ArcadeInputEvent[] = [];
    const s = playAs("good", seed, "normal", 1, log, off);
    if (s.ended === 3 && s.wired.length > 2) return log;
  }
  throw new Error("onebolt: no played clock loss");
}

export default {
  easy: { level: "easy", play: played("onebolt", "easy", mid(0.7)) },
  expert: { level: "expert", play: played("onebolt", "expert", mid(0.6)) },
  win: { audit: (p) => ({ events: proveEvents(seedOf(p), "normal")!.events }) },
  "loss-clock": { audit: (p) => ({ events: late(seedOf(p)) }) },
  "loss-bolts": { audit: (p) => ({ events: losing(seedOf(p), 2) }) },
} satisfies Recipes;
