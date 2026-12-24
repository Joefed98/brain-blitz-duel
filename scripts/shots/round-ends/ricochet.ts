import type { RicoPuzzleData } from "../../../src/lib/duel/types";
import type { AuditInput } from "../driver";
import { run } from "../action-frames/ricochet.node";
import type { Recipes } from "./recipe";

/** The proof run; one that sets off late and is caught by a blade near the top; one as late that nothing touches, the clock running out just short. */
const inputs = (input: string) => ({ audit: (p: unknown) => ({ events: run("normal", input, (p as RicoPuzzleData).seed).events }) as unknown as AuditInput });
export default { win: inputs("oracle"), "loss-blade": inputs("struck93"), "loss-clock": inputs("late95") } satisfies Recipes;
