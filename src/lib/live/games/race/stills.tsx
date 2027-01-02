/** Each race's picture before a round: the solo game's own. */
import { GameIntroExample } from "@/components/duel/GameParts";
import type { PuzzleType } from "@/lib/duel/types";

export const raceStill = (type: PuzzleType) => ({ default: () => <GameIntroExample type={type} /> });
