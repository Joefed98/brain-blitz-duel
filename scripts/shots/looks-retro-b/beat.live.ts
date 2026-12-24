import { BEAT_REV_SONG } from "../../../src/lib/arcade/beatSong";
import { playEvents } from "../../beat-song-player";
import type { LiveScene } from "../looks-retro-b-live";

const puzzle = { type: "beat", seed: 2, beatRev: BEAT_REV_SONG };
export async function live(): Promise<LiveScene[]> {
  return [
    { name: "win", puzzle, events: playEvents(2, "normal", { off: 2 }), shots: [70.5, 71.5, 72.5, 73.5, 74.5, 75.5, 76.5], clip: undefined },
    { name: "loss", puzzle, events: playEvents(2, "normal", { skip: (i) => i % 2 === 1 }), shots: [71.5, 72.5, 73.5, 74.5, 75.5, 76.5], clip: undefined },
    { name: "play", puzzle, events: playEvents(2, "normal", { off: 2, skip: (i) => i % 17 === 16 }), shots: [], clip: [14, 26] },
  ];
}
