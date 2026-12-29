import type { NightshiftPuzzleData } from "../../../src/lib/duel/nightshift";
import type { AuditInput } from "../driver";
import { run } from "../action-frames/nightshift.node";
import type { Recipes } from "./recipe";

/** The proof run; one caught on the last floor and then out of time; one unseen that stands still on the second floor. */
const inputs = (input: string) => ({ audit: (p: unknown) => ({ events: run("normal", input, (p as NightshiftPuzzleData).seed).events }) as unknown as AuditInput });
export default { win: inputs("oracle"), "loss-beam": inputs("seen2"), "loss-clock": inputs("floor1g") } satisfies Recipes;
