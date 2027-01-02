/** Trio live's intro picture: a fresh table. */
import { trioLiveGame, type TrioLiveState } from "./game";

export function trioStill(): TrioLiveState {
  let s = trioLiveGame.init(21, { level: "normal", decider: false });
  while (s.tick < 90) s = trioLiveGame.step(s, [null, null]);
  return s;
}
