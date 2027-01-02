/**
 * curlRev 10 (Curl Champ, time to aim, 2 Jan 2027): curlRev 9's proved seeds and plans. A throw whose frost is swept as it is met leaves the
 * same sheet on both, so each plan still puts four stones on the button and nearer than every red.
 */
import { CURL10_PAUSE_MS, CURLING_REV_V10, CURLING_STD_SPEC_V10, curlingGameFor } from "../../../src/lib/arcade/curling";
import { CURLING10_TIME_MS, type PuzzleData } from "../../../src/lib/duel/types";
import type { GameplayProof } from "../../sports-gameplay/proof";
import { feelPlay, planOf, proof as feel } from "../../sports-feel/curling";
import { fromGameplay } from "../gameplay";

export const gameplay: GameplayProof = {
  ...feel,
  rev: CURLING_REV_V10,
  spec: CURLING_STD_SPEC_V10,
  game: (level) => curlingGameFor(CURLING_REV_V10, level),
  puzzle: (level, seed) => ({ type: "curling", seed, curlRev: CURLING_REV_V10, pauseMs: CURL10_PAUSE_MS, timeLimitMs: CURLING10_TIME_MS, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    const plan = planOf(level, seed);
    return plan ? feelPlay(seed, level, plan, 200, undefined, CURLING_REV_V10).events : null;
  },
};
export const proof = fromGameplay(gameplay, 9);
