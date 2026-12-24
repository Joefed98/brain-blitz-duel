import { PIN_REV_PLUNGER } from "../../../src/lib/arcade/pinball4";
import type { LiveScene } from "../looks-retro-b-live";
import { dealt, run } from "./pinball";

export async function live(): Promise<LiveScene[]> {
  const { seed, events } = dealt("normal");
  const puzzle = { type: "pinball", seed, pinRev: PIN_REV_PLUNGER };
  const won = run("normal").length / 60;
  return [
    { name: "win", puzzle, events, shots: [4, ...[1, 3.1, 3.7].map((t) => Math.round((won + t) * 10) / 10)] },
    { name: "play", puzzle, events: events.filter((e) => e.t < 1500), shots: [], clip: [1, 24] },
  ];
}
