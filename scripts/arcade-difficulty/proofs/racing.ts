import { racingCircuitOf, racingLevelOf } from "../../../src/lib/arcade/racing";
import { RACING_DEAL_V4 } from "../../../src/lib/duel/racingDealV4.server";
import { RACING_DEAL_V5_EASY } from "../../../src/lib/duel/racingDealV5Easy.server";
import { RACING_DEAL_V5_EXPERT } from "../../../src/lib/duel/racingDealV5Expert.server";
import { RACING_DEAL_V5_HARD } from "../../../src/lib/duel/racingDealV5Hard.server";
import type { Level } from "../../../src/lib/levels/levels";
import { logOf } from "../bands";
import { oracleRun } from "../../racing-oracle";
import { dealtWith, type Proof } from "../proof";

const DEALS: Readonly<Record<Level, readonly number[]>> = { easy: RACING_DEAL_V5_EASY, normal: RACING_DEAL_V4, hard: RACING_DEAL_V5_HARD, expert: RACING_DEAL_V5_EXPERT };
/** A seed only picks one of the three circuits, so one driven race a circuit and level is replayed on every seed of it. */
const driven = new Map<string, ReturnType<typeof oracleRun>>();

export const proof: Proof = {
  type: "racing",
  field: "racingRev",
  rev: 7,
  before: 6,
  count: (level) => DEALS[level].length,
  win: (level, n) => {
    const seed = DEALS[level][n]!;
    const puzzle = dealtWith("racing", level, { seed });
    const key = `${level}:${racingCircuitOf(seed)}`;
    let events = driven.get(key);
    if (!events) driven.set(key, (events = oracleRun(seed, 7, racingLevelOf((puzzle as { racingLevel?: unknown }).racingLevel))));
    return { puzzle, raw: logOf(puzzle, { events }).raw };
  },
  holds: (level, p) => DEALS[level].includes(p.seed),
};
