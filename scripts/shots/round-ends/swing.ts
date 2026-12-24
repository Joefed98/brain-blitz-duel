import type { SwingPuzzleData } from "../../../src/lib/duel/types";
import type { AuditInput } from "../driver";
import { run } from "../action-frames/swing.node";
import type { Recipes } from "./recipe";

/** The proof run; one that lets go near the end with nothing to catch; one the clock runs out on near the end with no fall. */
const inputs = (input: string) => ({ audit: (p: unknown) => ({ events: run("normal", input, (p as SwingPuzzleData).seed).events }) as unknown as AuditInput });
export default { win: inputs("oracle"), "loss-grip": inputs("fell95"), "loss-clock": inputs("late97") } satisfies Recipes;
