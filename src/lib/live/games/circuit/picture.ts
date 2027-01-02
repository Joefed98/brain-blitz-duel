/** A moment of a real match for Circuit Duel live's intro picture: a loop about to close, the other spark on its way. */
import { CIRCUIT_LIVE_TAP, circuitLiveGame, type CircuitLiveState } from "./game";

/** Both players' taps: the tick, the seat and the tile. */
const TAPS: readonly (readonly [number, number, number])[] = [
  [1, 0, 60], [1, 1, 2], [17, 1, 23], [19, 0, 39], [34, 0, 39], [37, 1, 23], [47, 0, 37], [55, 1, 25], [62, 0, 30], [70, 1, 32], [80, 0, 30], [87, 1, 32], [100, 0, 16], [102, 1, 46], [158, 1, 39], [164, 0, 39], [181, 0, 39], [197, 0, 39], [252, 1, 20], [268, 1, 19], [277, 0, 42], [284, 1, 19], [293, 0, 43], [301, 1, 12], [312, 0, 43], [320, 1, 12], [331, 0, 50], [335, 1, 4], [348, 1, 4], [350, 0, 50], [361, 1, 42], [365, 0, 42], [378, 0, 42], [391, 0, 42], [408, 0, 58], [418, 1, 43], [426, 0, 43], [445, 0, 43], [458, 0, 43], [478, 0, 58],
];
export function circuitStill(): CircuitLiveState {
  let s = circuitLiveGame.init(35, { level: "normal", decider: false });
  for (let t = 1; t <= 478; t++) {
    const inputs = [0, 1].map((seat) => {
      const a = TAPS.find(([at, who]) => at === t && who === seat)?.[2];
      return a === undefined ? null : { t, k: CIRCUIT_LIVE_TAP, a, b: 0, c: 0, d: 0 };
    });
    s = circuitLiveGame.step(s, inputs);
  }
  return s;
}
