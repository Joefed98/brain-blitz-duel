/** Every ranked race's reading by its game, for the server (ghostTrack.server.ts) and the check; a phone's screen takes its own. */
import type { RivalRead } from "./rules";
import * as reads from "./reads";
import { vertigo } from "./readVertigo";

const ALL: Readonly<Record<string, RivalRead>> = { ...reads, vertigo };
export const rivalReadOf = (type: string): RivalRead | null => ALL[type] ?? null;
