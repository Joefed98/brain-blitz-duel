/** Each live game for two as its screens have it, for the harness and the checks. */
import { divideSpec } from "../src/lib/live/games/divide/spec";
import { circuitSpec } from "../src/lib/live/games/circuit/spec";
import { commonSpec } from "../src/lib/live/games/common/spec";
import { trioSpec } from "../src/lib/live/games/trio/spec";
import { thiefSpec } from "../src/lib/live/games/thief/spec";
import type { VersusSpec } from "../src/lib/live/games/versus/spec";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const VERSUS_SPECS: Readonly<Record<string, VersusSpec<any>>> = {
  "dividelive@1": divideSpec,
  "circuitlive@1": circuitSpec,
  "commonlive@1": commonSpec,
  "triolive@1": trioSpec,
  "thieflive@1": thiefSpec,
};
