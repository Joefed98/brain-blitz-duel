import { RALLY_REV_ATTACK } from "../../../src/lib/arcade/rallyAttack";
import type { LiveScene } from "../looks-retro-b-live";
import { dealt, run } from "./rally";

export async function live(): Promise<LiveScene[]> {
  const { seed, events } = dealt("normal");
  const puzzle = { type: "rally", seed, rallyRev: RALLY_REV_ATTACK };
  const won = run("normal").length / 60;
  return [
    { name: "win", puzzle, events, shots: [4, ...[1, 2.6, 4].map((t) => Math.round((won + t) * 10) / 10)] },
    { name: "play", puzzle, events: events.filter((e) => e.t < 1100), shots: [], clip: [6, 24] },
  ];
}
