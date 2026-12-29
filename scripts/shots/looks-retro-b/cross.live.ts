import { CROSS_REV_CARGO } from "../../../src/lib/arcade/crossCargo";
import { roomSeed } from "../../arcade-skill-bands/games";
import type { LiveScene } from "../looks-retro-b-live";
import { inputs, run } from "./cross";

export async function live(): Promise<LiveScene[]> {
  const seed = roomSeed(0);
  const puzzle = { type: "cross", seed, crossRev: CROSS_REV_CARGO };
  const events = inputs("normal", seed);
  const won = run("normal", seed).length / 60;
  return [
    { name: "win", puzzle, events, shots: [4, ...[1, 2.6, 4].map((t) => Math.round((won + t) * 10) / 10)] },
    { name: "play", puzzle, events: events.filter((e) => e.t < 900), shots: [], clip: [6, 18] },
  ];
}
