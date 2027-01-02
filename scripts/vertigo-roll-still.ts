/**
 * The intro card's still of the rolling race (vertigoRev 4): the opening of one dealt course's proved run, as the inputs that
 * lead to it. `bun scripts/vertigo-roll-still.ts` writes src/lib/arcade/vertigoRollStill.data.ts; vertigo-roll-check reads it back.
 */
import { writeFileSync } from "node:fs";
import { VERTIGO_V4_DEAL } from "../src/lib/duel/vertigoDealV4.server";
import { vertigoRollProof } from "./vertigo-roll-line";

const SEED = 593783, TICK = 3010;
if (!VERTIGO_V4_DEAL.normal.includes(SEED)) throw new Error(`${SEED} is not dealt at Normal`);
const events = vertigoRollProof(SEED, "normal").events.filter((e) => e.t <= TICK).map((e) => [e.t, e.a, e.b, e.c]);
writeFileSync(new URL("../src/lib/arcade/vertigoRollStill.data.ts", import.meta.url), `/** The intro's picture of the rolling race: a dealt course, a tick and the inputs up to it (tick, push, hop, spin). Built by \`bun scripts/vertigo-roll-still.ts\`; do not edit. */
export const VR_STILL: { readonly seed: number; readonly tick: number; readonly events: readonly (readonly [number, number, number, number])[] } = ${JSON.stringify({ seed: SEED, tick: TICK, events })};
`);
