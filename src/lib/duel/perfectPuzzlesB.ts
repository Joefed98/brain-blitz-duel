import { activeDealPins } from "./dealEra";

/**
 * The 30 December Attention, Pattern and Logic revisions. Older deal eras keep the previous
 * generators, including their original stamp values. As in logicDec22/live, selecting Ball
 * Tracker's marble engine only changes which game that id plays. It doesn't date other games.
 * Grades and replays never consult this switch. They read the round itself.
 */
export function perfectPuzzlesBLive(): boolean {
  return activeDealPins().every((pin) => pin === "balltrackPreLogic");
}
