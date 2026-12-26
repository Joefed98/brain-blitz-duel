/**
 * "Game changes, Puzzles A" (26 Dec 2026, the batch after gameplay-batch-dec22): five games' rules changed after the
 * roster review, each on its game's next stamp: Ascend `ascendRev` 3 (ascendRows.ts), Three Cups `cupsRev` 3
 * (attentionPlay/cupsHeats.ts), Ballpark `ballparkRev` 3 (ballparkNames.ts), Integer Pyramid `depthRev` 5
 * (pyramidPairs.ts) and Lookout `wordSearchRev` 9 (wordPlay/lookout.ts). Every older stamp deals (pinned), replays and
 * scores as before (puzzles-a-check). Pure, shared by phone and server.
 */
import { activeDealPins, setDealPin } from "./dealEra";

/** Checks written for the five games' stamps before pin new deals to them (returns the previous setting). */
export function pinPrePuzzlesA(on: boolean): boolean {
  return setDealPin("prePuzzlesA", on);
}

/** Ball Tracker's own switch: the arcade checks pin it for its old marble run, which none of these games read. */
const UNRELATED = "balltrackPreLogic";

/** True while new deals carry the change: neither its own pin nor any older era's is set (the help follows it too). */
export function puzzlesALive(): boolean {
  return activeDealPins().every((pin) => pin === UNRELATED);
}
