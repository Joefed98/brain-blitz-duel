/**
 * Tilt's deals on tiltRev 16 (2 Jan 2027): tiltRev 15's proved lists, less the seeds whose stored winning run
 * (scripts/fixtures/tilt-plates-witness.json.gz) misses one of tiltRev 16's tighter maze times. Every seed left is replayed
 * to exactly 200 through the server on tiltRev 16 (tilt-timed-check, arcade-difficulty-check tilt).
 */
import { TILT_DEAL_PLATES } from "./tiltDealPlates.server";

const SLOW: readonly number[] = [1483452407, 1579793825];
const quick = (list: readonly number[]): readonly number[] => list.filter((seed) => !SLOW.includes(seed));

const lists = {
  easy: TILT_DEAL_PLATES.easy,
  normal: quick(TILT_DEAL_PLATES.normal),
  hard: TILT_DEAL_PLATES.hard,
  expert: TILT_DEAL_PLATES.expert,
} as const;

/** The seeds a level's rooms are dealt from. */
export const tiltTimedDeals = (level: keyof typeof lists): readonly number[] => lists[level];
