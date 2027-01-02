/**
 * Charge & Bank's run, as the reveal draws it (display only; docs/arcade-standard/chargebank.md "The reveal"): the stored
 * log replayed through the real sim on the phone (`replayChargebankRun`'s observe), tick by tick, into what the picture
 * needs: the banked total stepping up at each deposit, the value held sampled along the minute, each wipe and its tick,
 * each deposit (clutch, under pressure), and the dealt warnings as bands. No score is worked out here: the score and the
 * parts are the replay's own.
 */
import { BANK_REV, CB_RUN_TICKS, cbValue, type CbState } from "@/lib/arcade/chargebank";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import type { Level } from "@/lib/levels/levels";
import { isCb4 } from "@/lib/arcade/chargebank4";
import { replayChargebankRun } from "./chargebank";

export interface CbDeposit {
  tick: number;
  value: number;
  clutch: boolean;
  /** Made while a warning light was lit. */
  pressured: boolean;
  /** The banked total after it. */
  total: number;
}

export interface CbWarning {
  /** The first light's tick and the tick it ends (its surge hits, or it fizzles). */
  from: number;
  to: number;
  surge: boolean;
}

export interface ChargebankTimeline {
  runTicks: number;
  endTick: number;
  /** The value held (charge × multiplier), sampled every SAMPLE ticks from tick 0. */
  held: number[];
  sample: number;
  deposits: CbDeposit[];
  wipes: { tick: number; value: number }[];
  warnings: CbWarning[];
  /** bankRev 4: each surge caught, what it added, and the catches tried. */
  catches?: { tick: number; value: number }[];
  tries?: number;
  banked: number;
  clutches: number;
  chances: number;
  pressured: number;
  pressureFull: number;
  biggest: number;
  bankFull: number;
  /** The round’s stamp. */
  rev: number;
  wiped: number;
  lostEnd: number;
  score: number;
  parts: StdPart[];
}

const SAMPLE = 6;

/** The reveal's timeline of a stored run (an empty or broken log gives an untouched minute). */
export function chargebankTimeline(seed: number, raw: string, level?: Level | null, rev: number = BANK_REV): ChargebankTimeline {
  const held: number[] = [0];
  const deposits: CbDeposit[] = [];
  const wipes: { tick: number; value: number }[] = [];
  const catches: { tick: number; value: number }[] = [];
  let prev: CbState | null = null;
  const result = replayChargebankRun(seed, raw, level, (s) => {
    if (s.tick % SAMPLE === 0) held.push(cbValue(s.charge, s.held, s.lv.multTicks));
    if (prev) {
      if (s.deposits > prev.deposits) {
        deposits.push({ tick: s.tick, value: s.lastBankValue, clutch: s.clutches > prev.clutches, pressured: s.pressured > prev.pressured, total: s.banked });
      }
      if (s.wipes > prev.wipes) wipes.push({ tick: s.tick, value: s.lastWipeValue });
      if (isCb4(s) && isCb4(prev) && s.catches > prev.catches) catches.push({ tick: s.tick, value: s.sayGain });
    }
    prev = s;
  }, rev);
  const s = result.state;
  const warnings: CbWarning[] = s.cycles
    .filter((c) => c.lights[0]! <= CB_RUN_TICKS)
    .map((c) => ({ from: c.lights[0]!, to: Math.min(CB_RUN_TICKS, c.end), surge: c.surge }));
  return {
    runTicks: CB_RUN_TICKS,
    endTick: s.tick,
    held,
    sample: SAMPLE,
    deposits,
    wipes,
    warnings,
    ...(isCb4(s) ? { catches, tries: s.tries } : {}),
    banked: s.banked,
    clutches: s.clutches,
    chances: s.chances,
    pressured: s.pressured,
    pressureFull: s.lv.pressureFull,
    biggest: s.biggest,
    bankFull: s.lv.bankFull,
    rev: s.rev,
    wiped: s.lostWiped,
    lostEnd: s.lostEnd,
    score: result.score,
    parts: result.parts,
  };
}
