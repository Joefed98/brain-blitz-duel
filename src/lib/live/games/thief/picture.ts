/** Word Thief live's intro picture: a few words in both vaults, and the letters to change them with. */
import { thiefLiveGame, type ThiefLiveState, type ThiefWordOn } from "./game";

export function thiefStill(): ThiefLiveState {
  const s = thiefLiveGame.init(4, { level: "normal", decider: false });
  const words = (["CAT", "LIGHT", "SONG", "TRACE", "BIN", "FLOWER"] as const).map((w, i): ThiefWordOn => ({ id: i + 1, w, by: i < 3 ? 2 : 1, t: 0 }));
  const pool = [..."RAENDIMSOT"].map((c, i) => ({ id: i + 1, c, t: 0 }));
  return { ...s, tick: 60, words, pool, letters: 10, made: words.map((w) => w.w), points: [11, 7] };
}
