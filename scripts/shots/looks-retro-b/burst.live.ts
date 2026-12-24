import { BURST_REV_FUSION } from "../../../src/lib/arcade/burstFusion";
import { roomSeed } from "../../arcade-skill-bands/games";
import type { LiveScene } from "../looks-retro-b-live";

/** Real keys (the game's own hold control sends "stop" while nothing is held, so a log of moves cannot be fed to it). */
function hands(until: number): NonNullable<LiveScene["keys"]> {
  const out: NonNullable<LiveScene["keys"]> = [];
  for (let i = 0, t = 1; t < until; i++) {
    const key = i % 2 ? "ArrowLeft" : "ArrowRight";
    const hold = 0.18 + ((i * 7) % 5) * 0.09;
    out.push([t, "down", key], [t + hold, "up", key], [t + hold + 0.03, "down", " "], [t + hold + 0.09, "up", " "]);
    t += hold + 0.55;
  }
  return out;
}
export async function live(): Promise<LiveScene[]> {
  const seed = roomSeed(0);
  const puzzle = { type: "burst", seed, burstRev: BURST_REV_FUSION };
  return [{ name: "play", puzzle, events: [], keys: hands(60), shots: [3, 6], clip: [6.2, 26] }];
}
