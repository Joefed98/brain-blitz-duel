import { GR_ROPE } from "../../../src/lib/arcade/grapplerRace";
import { SWING24_DEAL } from "../../../src/lib/duel/swingDeal24.server";
import type { SwingPuzzleData } from "../../../src/lib/duel/types";
import { proofRun } from "../../grappler/proofs";
import type { AuditInput } from "../driver";
import { run } from "../action-frames/swing.node";
import { runAnswer } from "../../grappler/log";
import { played } from "./liveDeal";
import type { Recipes } from "./recipe";

/**
 * The forest race (swingRev 24): mid-swing on Easy and Expert, each on its course's proved best run; the best run home; one the clock runs out
 * on near the end after a fall in the river; the same with no fall.
 */
const inputs = (input: string) => ({ audit: (p: unknown) => ({ events: run("normal", input, (p as SwingPuzzleData).seed).events }) as unknown as AuditInput });
/** The best run until he is well into a swing, low on a taut vine, some seconds on. */
const swinging = (level: "easy" | "expert", from: number) => ({
  level,
  play: played("swing", level, (seed) => {
    const events = proofRun(level, seed), best = SWING24_DEAL[level].find((c) => c[0] === seed)![1];
    let at = 0;
    runAnswer(seed, level, best, events, (s) => void (!at && s.tick > from && s.mode === GR_ROPE && !s.turns && s.since > 8 && s.x > s.ax - s.len / 4 && (at = s.tick)));
    return { events, at };
  }),
});
export default { easy: swinging("easy", 420), expert: swinging("expert", 560), win: inputs("oracle"), "loss-grip": inputs("fell95"), "loss-clock": inputs("late97") } satisfies Recipes;
