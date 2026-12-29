import { WAV_REV_FLEET } from "../../../src/lib/arcade/wavefrontFleet";
import type { LiveScene } from "../looks-retro-b-live";
import { dealt, run } from "./wavefront";

export async function live(): Promise<LiveScene[]> {
  const { seed, events } = dealt("normal");
  const puzzle = { type: "wavefront", seed, wavRev: WAV_REV_FLEET };
  const won = run("normal").length / 60;
  return [
    { name: "win", puzzle, events, shots: [4, ...[1, 2.6, 4].map((t) => Math.round((won + t) * 10) / 10)] },
    { name: "play", puzzle, events: events.filter((e) => e.t < 1500), shots: [], clip: [6, 24] },
  ];
}
