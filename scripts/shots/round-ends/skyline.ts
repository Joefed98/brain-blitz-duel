import type { SkylinePuzzleData } from "../../../src/lib/duel/types";
import { run } from "../action-frames/skyline16.node";
import type { Recipes } from "./recipe";

/** skylineRev 16: a master's run, a hand that misses for good after 26 floors, and one that stops dropping after 26. */
const taps = (input: string) => ({
  audit: (p: unknown) => ({ taps: (run("normal", input, (p as SkylinePuzzleData).seed).events as readonly { t: number }[]).map((e) => e.t) }),
});
export default { win: taps("oracle"), "loss-lives": taps("miss26"), "loss-clock": taps("stop26") } satisfies Recipes;
