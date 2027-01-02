/** Common Ground live's intro picture: three cards out over a fresh ground. */
import { commonLiveGame, type CommonLiveState } from "./game";

export function commonStill(): CommonLiveState {
  let s = commonLiveGame.init(12, { level: "normal", decider: false });
  while (s.tick < 90) s = commonLiveGame.step(s, [null, null]);
  return s;
}
