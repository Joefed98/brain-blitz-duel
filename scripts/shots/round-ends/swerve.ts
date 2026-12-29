import type { SwervePuzzleData } from "../../../src/lib/duel/types";
import type { AuditInput } from "../driver";
import { run } from "../action-frames/swerve.node";
import type { Recipes } from "./recipe";

/** The proof run, and the same run with the hand taken off at 20 s. */
const log = (input: string) => ({ audit: (p: unknown) => ({ events: run("normal", input, (p as SwervePuzzleData).seed).events }) as unknown as AuditInput });
export default { win: log("oracle"), "loss-shields": log("crash") } satisfies Recipes;
