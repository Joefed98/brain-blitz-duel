// Each game's shortest finish by result (ms, with a Retro game's marquee), as its module declares it: wire.py's input.
//   bun scripts/sound-finish-dec24/finishes.ts > finishes.json
import { loadGameDef } from "../../src/lib/duel/gameLoader";
import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/registry";
import { ROUND_END_MARQUEE_MS } from "../../src/lib/roundEnd/timing";
import type { RoundEndDefinition } from "../../src/lib/roundEnd/types";

// The app checks the real length again before a sting plays (lib/roundEnd/finishSounds.ts).
const UNREGISTERED = { win: 3500, loss: 3000 };
const out: Record<string, { win: number; loss: number }> = {};
for (const type of ACTIVE_PUZZLE_TYPES) {
  if (type === "reaction") continue;
  const end = ((await loadGameDef(type as never)) as { roundEnd?: RoundEndDefinition }).roundEnd;
  if (!end) console.error(`${type}: no finish registered, so a usual length is assumed`);
  const shortest = (how: "win" | "loss") => {
    const ms = end?.finishMs[how] ?? UNREGISTERED[how];
    const least = typeof ms === "number" ? ms : Math.min(...(Object.values(ms) as number[]));
    return least + (end?.marquee ? ROUND_END_MARQUEE_MS : 0);
  };
  out[type] = { win: shortest("win"), loss: shortest("loss") };
}
console.log(JSON.stringify(out));
process.exit(0);
