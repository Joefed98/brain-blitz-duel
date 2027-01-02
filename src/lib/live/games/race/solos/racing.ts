/** Apex (racingRev 6): two laps of the dealt circuit. The level's settings travel in the deal: Normal has none. */
import { RACING_INPUT_STICK, RACING_REV_DEALT, RACING_TOTAL, RACING_V2_RUN_TICKS, RACING_V6_INPUT_RANGES, racingGameFor, racingGoTick, racingLevelOf, type RacingLevelSettings, type RacingState } from "@/lib/arcade/racing";
import { same } from "../same";
import type { RaceSolo } from "../solo";

const PLAIN = ["keep", "road", "kerb", "wall", "tight", "aids", "spread", "cleanFull", "mouth"] as const;
const LISTS = ["tightBy", "pace", "time"] as const;
/** Each figure in turn, 0 for one the level hasn't; then each list, its length first. */
const pack = (lv: RacingLevelSettings): number[] => [...PLAIN.map((k) => lv[k] ?? 0), ...LISTS.flatMap((k) => [lv[k]?.length ?? 0, ...(lv[k] ?? [])])];
function unpack(deal: readonly number[]): RacingLevelSettings | null {
  if (!deal.length) return null;
  const out: Record<string, number | number[]> = Object.fromEntries(PLAIN.map((k, i) => [k, deal[i]!]));
  let at: number = PLAIN.length;
  for (const k of LISTS) {
    const n = deal[at++]!;
    if (n) out[k] = deal.slice(at, (at += n));
  }
  return racingLevelOf(out);
}

export const racingLive: RaceSolo<RacingState> = {
  id: "apexlive",
  rev: 1,
  type: "racing",
  runTicks: RACING_V2_RUN_TICKS,
  go: racingGoTick(RACING_REV_DEALT),
  inputRanges: RACING_V6_INPUT_RANGES,
  late: "latest",
  deal: (p) => {
    if (p.type !== "racing" || p.racingRev !== RACING_REV_DEALT) return null;
    const lv = racingLevelOf(p.racingLevel);
    const deal = lv ? pack(lv) : [];
    return same(unpack(deal), lv) ? { seed: p.seed, deal } : null;
  },
  course: (seed, _level, deal) => {
    const game = racingGameFor(RACING_REV_DEALT, unpack(deal));
    const start = game.init(seed);
    return {
      init: () => start,
      step: game.step,
      over: game.isOver,
      home: (s) => s.finishTick > 0,
      length: RACING_TOTAL,
      far: (s) => s.s,
      pace: (s) => s.v,
      letGo: () => ({ k: RACING_INPUT_STICK, a: 0, b: 0, c: 0, d: 0 }),
      shared: ["rev", "seed", "lv"],
    };
  },
};
