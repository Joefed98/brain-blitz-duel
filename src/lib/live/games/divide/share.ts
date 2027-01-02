/** The Divide live's points are squares; they are said as a whole percent of the field, beacons and all. */
import { DIVIDE_LIVE_FIELD } from "./game";
import { DIVIDE_LIVE_TUNING } from "./tuning";

export const DIVIDE_LIVE_ALL = DIVIDE_LIVE_FIELD + 3 * DIVIDE_LIVE_TUNING.beacon;
export const divideShare = (squares: number): number => Math.floor((squares * 100) / DIVIDE_LIVE_ALL);
