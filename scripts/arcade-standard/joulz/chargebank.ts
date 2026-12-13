/**
 * arcade-standard-check's entry for `chargebank` (Charge & Bank, bankRev 1, Dec 2026; docs/arcade-standard/chargebank.md),
 * kept in this subfolder on purpose until the second half registers the game: arcade-standard-check reads only the
 * top-level files and would fail on an entry that is not on STANDARD_ROSTER and dealt in rooms. The second half moves it
 * up a level (its imports then lose one "../") and adds the roster line. chargebank-check runs the same assertions on it
 * meanwhile (parts, perfect runs, played and idle runs, the core's straight line, the extra proofs).
 *
 * Perfect runs are the oracle's logs on deal seeds at every level through the server's replay. Banked is a straight line,
 * full at the level's `bankFull` (Normal's 27,000 here); Clutch banks 40 shared evenly over the run's surges; Biggest
 * deposit 15 on a straight line; Banked under pressure 15 on a straight line of deposits made under a lit warning
 * light, full at the level's `pressureFull` (Normal 9). Wipes cost nothing extra.
 */
import {
  CB_CLUTCH_MAX, CB_CORE_MAX, CB_DEPOSIT_MAX, CB_PRESSURE_MAX, CB_LEVELS, CHARGEBANK_STD_SPEC, cbInit, chargebankGame, chargebankStdParts,
  type CbState,
} from "../../../src/lib/arcade/chargebank";
import { CHARGEBANK_DEALS } from "../../../src/lib/duel/chargebankDeal.server";
import { LEVELS } from "../../../src/lib/levels/levels";
import { chargebankOracleRun } from "../../chargebank-oracle";
import type { StdEntry } from "../entry";

const spec = CHARGEBANK_STD_SPEC;
const rec = (s: CbState) => Object.fromEntries(chargebankStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: CbState) => Object.fromEntries(chargebankStdParts(s).map((p) => [p.key, p.max]));
const FULL = CB_LEVELS.normal.bankFull;

/** A Normal state that banked `banked` in one way that earns no feature: no clutch, no deposit recorded, none under pressure. */
function coreOnly(banked: number): CbState {
  return { ...cbInit(3), banked, clutches: 0, biggest: 0, pressured: 0, wipes: 3, acted: 1, ended: 1 };
}

export const entry: StdEntry = {
  type: "chargebank",
  field: "bankRev",
  rev: 1,
  parts: spec.parts,
  spec,
  perfect: () =>
    LEVELS.flatMap((level) => {
      const list = CHARGEBANK_DEALS[level];
      const picks = level === "normal" ? [0, 1, 150, list.length - 1] : [0, list.length - 1];
      return picks.map((i) => {
        const r = chargebankOracleRun(list[i]!, level).result;
        return { label: `${level} deal seed ${list[i]}'s oracle run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      });
    }),
  played: () => [
    { label: "one CHARGE tap and nothing banked", score: chargebankGame.score({ ...cbInit(4), taps: 1, acted: 1, ended: 1 }), want: 1 },
    { label: "a run wiped every time, nothing banked", score: chargebankGame.score({ ...cbInit(4), wipes: 6, acted: 1, ended: 1 }), want: 1 },
  ],
  idle: () => [{ label: "an untouched init(12)", score: chargebankGame.score(cbInit(12)) }],
  core: { fullAt: FULL, at: coreOnly, parts: chargebankStdParts },
  extra(ok) {
    const s = { ...cbInit(5), acted: 1, ended: 1, chances: 8 };
    const part = (st: CbState, key: string) => chargebankStdParts(st).find((p) => p.key === key)!.points;
    ok(part({ ...s, clutches: 0 }, "clutch") === 0 && part({ ...s, clutches: 4 }, "clutch") === 20 && part({ ...s, clutches: 8 }, "clutch") === CB_CLUTCH_MAX,
      "chargebank: Clutch banks share 40 evenly over the run's surges (4 of 8 → 20, 8 of 8 → 40)");
    ok(part({ ...s, chances: 7, clutches: 3 }, "clutch") === Math.floor((CB_CLUTCH_MAX * 3) / 7), "chargebank: a share floors (3 of 7 → 17)");
    const dep = CB_LEVELS.normal.depositFull;
    ok(part({ ...s, biggest: dep }, "deposit") === CB_DEPOSIT_MAX && part({ ...s, biggest: dep * 3 }, "deposit") === CB_DEPOSIT_MAX && part({ ...s, biggest: Math.floor(dep / 3) }, "deposit") === Math.floor((CB_DEPOSIT_MAX * Math.floor(dep / 3)) / dep),
      "chargebank: Biggest deposit is a straight line to 15, full at the level's depositFull");
    const pf = CB_LEVELS.normal.pressureFull;
    ok(part({ ...s, pressured: 0 }, "pressure") === 0 && part({ ...s, pressured: pf }, "pressure") === CB_PRESSURE_MAX && part({ ...s, pressured: pf * 3 }, "pressure") === CB_PRESSURE_MAX
      && part({ ...s, pressured: 4 }, "pressure") === Math.floor((CB_PRESSURE_MAX * 4) / pf),
      `chargebank: Banked under pressure is a straight line to 15, full at ${pf} deposits under a lit light at Normal`);
    ok(part({ ...s, pressured: pf, wipes: 0 }, "pressure") === part({ ...s, pressured: pf, wipes: 5 }, "pressure"), "chargebank: a wipe costs Banked under pressure nothing");
    const hardP = { ...cbInit(5, "hard"), acted: 1, ended: 1 };
    ok(part({ ...hardP, pressured: CB_LEVELS.hard.pressureFull }, "pressure") === CB_PRESSURE_MAX && part({ ...hardP, pressured: CB_LEVELS.hard.pressureFull - 1 }, "pressure") < CB_PRESSURE_MAX,
      "chargebank: Banked under pressure is full at the level's own pressureFull");
    ok(part({ ...s, banked: FULL }, "core") === CB_CORE_MAX, "chargebank: Banked full at Normal's bankFull");
    const hard = { ...cbInit(5, "hard"), acted: 1, ended: 1 };
    ok(part({ ...hard, banked: CB_LEVELS.hard.bankFull }, "core") === CB_CORE_MAX && part({ ...hard, banked: CB_LEVELS.hard.bankFull - 1 }, "core") < CB_CORE_MAX,
      "chargebank: a level's state is full at its own bankFull");
  },
};
