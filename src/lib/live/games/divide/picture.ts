/** A moment of a real match for The Divide live's intro picture: both sides out on a wire. */
import { DIVIDE_LIVE_INPUT, divideLiveGame, divideLiveTurnDir, type DivideLiveState } from "./game";

/** Each side's turns, as both would swipe them from their own end. */
const TURNS: readonly (readonly (readonly [number, number])[])[] = [
  [[1, 1], [64, 2], [122, 3], [190, 4], [218, 1], [290, 4], [350, 3]],
  [[1, 1], [80, 4], [140, 3], [215, 2], [260, 1], [345, 2]],
];
export function divideStill(): DivideLiveState {
  let s = divideLiveGame.init(5, { level: "normal", decider: false });
  for (let t = 1; t <= 375; t++) {
    const inputs = TURNS.map((list, seat) => {
      const a = list.find(([at]) => at === t)?.[1];
      return a ? { t, k: DIVIDE_LIVE_INPUT, a: seat ? divideLiveTurnDir(a) : a, b: 0, c: 0, d: 0 } : null;
    });
    s = divideLiveGame.step(s, inputs);
  }
  return s;
}
