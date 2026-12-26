/** The event ticker's hardest room, for its checks and its sheets: 16 players with 16-character names in any game's live round. */
import { room } from "./theme-screens";
import { isArcadeScreenType } from "../src/components/duel/PhoneShell";
import type { PuzzleType } from "../src/lib/duel/types";

/** 16 characters each, the widest letters first. */
const NAMES = Array.from({ length: 16 }, (_, i) => `${["WWMMWWMMWW", "Wilhelmina", "Maximilian", "Bartholome"][i % 4]!} ${String.fromCharCode(65 + i)}wmmw`);

export const sixteen = (type: PuzzleType) => () => {
  const r = room("in_progress", "puzzle", isArcadeScreenType(type) ? { players: 16, arcade: true, arcadeType: type } : { players: 16, puzzleType: type })();
  r.players.forEach((p, i) => (p.display_name = NAMES[i]!));
  return r;
};
