import { playEvents, runOf } from "../../beat-song-player";
import { dealtWith, type Proof } from "../proof";

/** The seed only names the track: two charts a level, played by the two-thumb player with every choice Advanced. */
export const proof: Proof = {
  type: "beat",
  field: "beatRev",
  rev: 17,
  before: 16,
  count: () => 2,
  win: (level, n) => ({ puzzle: dealtWith("beat", level, { seed: 2 + n }), raw: runOf(2 + n, level, playEvents(2 + n, level, { rev: 17 }), 17).raw }),
  holds: () => true,
};
