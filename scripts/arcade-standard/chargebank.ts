/**
 * arcade-standard-check's entry for `chargebank` (Charge & Bank, bankRev 1, Dec 2026; docs/arcade-standard/chargebank.md),
 * moved up from the joulz/ subfolder with its STANDARD_ROSTER line when the game was registered (the second half,
 * 18 Dec 2026). chargebank-check also runs these assertions (parts, perfect runs, played and idle runs, the core's
 * straight line, the extra proofs).
 *
 * Perfect runs are the oracle's logs on deal seeds at every level through the server's replay. Banked is a straight line,
 * full at the level's `bankFull` (Normal's 27,000 here); Clutch banks 40 shared evenly over the run's surges; Biggest
 * deposit 15 on a straight line; Banked under pressure 15 on a straight line of deposits made under a lit warning
 * light, full at the level's `pressureFull` (Normal 9). Wipes cost nothing extra.
 *
 * bankRev 2 (22 Dec 2026) is the dealt entry (`entry`): one part, energy secured, on a straight line to 200 at each
 * deal's own target; nothing without a deposit. bankRev 1's entry stays below as `entryV1`. bankRev 4 (1 Jan 2027) is the dealt
 * entry on the same one line; bankRev 3's is `entryV3`, run by chargebank4-legacy-check.
 */
import { CHARGEBANK_STD_SPEC_V3 } from "../../src/lib/arcade/chargebank2";
import { BANK_REV_BEAT } from "../../src/lib/arcade/chargebank2";
import { BANK_REV_CATCH, CB4_TARGET_TYPICAL, cb4Init, CHARGEBANK_STD_SPEC_V4, chargebank4StdParts, type Cb4State } from "../../src/lib/arcade/chargebank4";
import { feelPerfect } from "../feel-standard";
import {
  CB_CLUTCH_MAX, CB_CORE_MAX, CB_DEPOSIT_MAX, CB_PRESSURE_MAX, CB_INPUT_BANK, CB_LEVELS, CHARGEBANK_STD_SPEC, cbInit, chargebankGame, chargebankStdParts,
  type CbState,
} from "../../src/lib/arcade/chargebank";
import { CHARGEBANK_DEALS } from "../../src/lib/duel/chargebankDeal.server";
import { BANK_REV_PULSE, CB2_TARGET_TYPICAL, CHARGEBANK_STD_SPEC_V2, cb2Init, chargebank2StdParts, chargebankGameOf, type Cb2State } from "../../src/lib/arcade/chargebank2";
import { LEVELS } from "../../src/lib/levels/levels";
import { phoneRun2, STRATEGIES, steadyRun } from "../chargebank2-lib";
import { chargebankOracleRun } from "../chargebank-oracle";
import { bestRun4, phoneRun4 } from "../chargebank4-lib";
import type { StdEntry } from "./entry";

const spec = CHARGEBANK_STD_SPEC;
const rec = (s: CbState) => Object.fromEntries(chargebankStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: CbState) => Object.fromEntries(chargebankStdParts(s).map((p) => [p.key, p.max]));
const FULL = CB_LEVELS.normal.bankFull;

/** A Normal state that banked `banked` in one way that earns no feature: no clutch, no deposit recorded, none under pressure. */
function coreOnly(banked: number): CbState {
  return { ...cbInit(3), banked, clutches: 0, biggest: 0, pressured: 0, wipes: 3, acted: 1, ended: 1 };
}

/** bankRev 1 (stored rounds): its entry as it was, run by chargebank-check. */
export const entryV1: StdEntry = {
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

const spec2 = CHARGEBANK_STD_SPEC_V2;
const game2 = chargebankGameOf("normal", BANK_REV_PULSE);
const rec2 = (s: CbState) => Object.fromEntries(chargebank2StdParts(s as Cb2State).map((p) => [p.key, p.points]));
const maxes2 = (s: CbState) => Object.fromEntries(chargebank2StdParts(s as Cb2State).map((p) => [p.key, p.max]));

/** bankRev 3 (30 Dec 2026) on bankRev 2's figures, run by chargebank4-legacy-check since bankRev 4: the steady player's runs (a human's timing) on deal seeds at every level. */
export const entryV3: StdEntry = {
  type: "chargebank",
  field: "bankRev",
  rev: BANK_REV_BEAT,
  parts: CHARGEBANK_STD_SPEC_V3.parts,
  spec: CHARGEBANK_STD_SPEC_V3,
  perfect: () => feelPerfect("chargebank", BANK_REV_BEAT, "chargebank3"),
  played: () => [
    { label: "one small deposit", score: game2.score({ ...cb2Init(4), banked: 1, deposits: 1, acted: 1, ended: 1 }), want: 1 },
    { label: "every pulse met and nothing banked (no points without a deposit)", score: phoneRun2(4, "normal", STRATEGIES.neverBanks!(4, "normal")).result.score, want: 0 },
  ],
  idle: () => [{ label: "an untouched init(12)", score: game2.score(cb2Init(12)) }],
  core: {
    fullAt: CB2_TARGET_TYPICAL,
    at: (banked) => ({ ...cb2Init(3), target: CB2_TARGET_TYPICAL, banked, deposits: 1, acted: 1, ended: 1 }),
    parts: (s: Cb2State) => chargebank2StdParts(s),
  },
  help: { terms: ["target", "deposit"] },
  extra(ok) {
    const s = { ...cb2Init(5), acted: 1, ended: 1, deposits: 1 };
    const pts = (st: Cb2State) => chargebank2StdParts(st)[0]!.points;
    ok(chargebank2StdParts(s).length === 1, "chargebank rev 2: one part only");
    ok(pts({ ...s, banked: s.target }) === 200 && pts({ ...s, banked: s.target - 1 }) === 199 && pts({ ...s, banked: s.target * 3 }) === 200, "chargebank rev 2: 200 only from the deal's own target, rounded down, capped");
    ok(pts({ ...s, banked: 9000, clutches: 9, biggest: 7500, pressured: 9, wipes: 0 }) === pts({ ...s, banked: 9000, clutches: 0, biggest: 0, pressured: 0, wipes: 5 }), "chargebank rev 2: clutches, the biggest deposit, deposits under a light and wipes pay and cost nothing themselves");
  },
};

const spec4 = CHARGEBANK_STD_SPEC_V4;
const game4 = chargebankGameOf("normal", BANK_REV_CATCH);

/** bankRev 4, dealt from 1 Jan 2027 (the beat and the catch): the deals' best lines through the server at every level. */
export const entry: StdEntry = {
  type: "chargebank",
  field: "bankRev",
  rev: BANK_REV_CATCH,
  parts: spec4.parts,
  spec: spec4,
  perfect: () => feelPerfect("chargebank", BANK_REV_CATCH, "chargebank4"),
  played: () => [
    { label: "one small deposit", score: game4.score({ ...cb4Init(4), banked: 1, deposits: 1, acted: 1, ended: 1 }), want: 1 },
    { label: "the best run with every deposit left out (no points without one)", score: phoneRun4(4, "normal", bestRun4(4).events.filter((e) => e.k !== CB_INPUT_BANK)).result.score, want: 0 },
  ],
  idle: () => [{ label: "an untouched init(12)", score: game4.score(cb4Init(12)) }],
  core: {
    fullAt: CB4_TARGET_TYPICAL,
    at: (banked) => ({ ...cb4Init(3), target: CB4_TARGET_TYPICAL, banked, deposits: 1, acted: 1, ended: 1 }),
    parts: (s: Cb4State) => chargebank4StdParts(s),
  },
  help: { terms: ["target", "deposit"] },
  extra(ok) {
    const s = { ...cb4Init(5), acted: 1, ended: 1, deposits: 1 };
    const pts = (st: Cb4State) => chargebank4StdParts(st)[0]!.points;
    ok(chargebank4StdParts(s).length === 1, "chargebank rev 4: one part only");
    ok(pts({ ...s, banked: s.target }) === 200 && pts({ ...s, banked: s.target - 1 }) === 199 && pts({ ...s, banked: s.target * 3 }) === 200, "chargebank rev 4: 200 only from the deal's own target, rounded down, capped");
    ok(pts({ ...s, banked: 9000, catches: 6, perfects: 90, topMult: 6, biggest: 7500 }) === pts({ ...s, banked: 9000, catches: 0, perfects: 0, topMult: 1, biggest: 0, wipes: 5 }), "chargebank rev 4: catches, perfect beats, the multiplier and wipes pay and cost nothing themselves");
  },
};
