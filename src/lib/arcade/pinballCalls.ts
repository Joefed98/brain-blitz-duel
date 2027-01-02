/**
 * Pinball pinRev 11 (22 Dec 2026, docs/gameplay/games/pinball.md): light every table objective through controlled
 * launches, calls and combinations. The table, the ball, the flippers, the plunger, the ramps, the locks and multiball are
 * pinRev 10's (pinball4.ts, which calls the functions here); the calls and the scoring are this file's.
 *
 *  - The call. The flipper that launches the ball names its ramp: left the left one, right the right one. That ramp
 *    lights. Both flippers together (or no press at all) launch uncalled, with no ramp lit.
 *  - After any ramp the other one lights. Making the lit ramp is a called ramp. Making it within the level's time after
 *    the ramp before is a combination, left then right or right then left, each paid once.
 *  - A lock keeps the sequence: the lit ramp and its time wait while the ball is held, relaunched or riding, and that
 *    launch names nothing. A drained ball ends the sequence. Multiball rests it: ramps then neither light nor score.
 *  - No table points, no multiplier and no Overcharge. The bumpers, slingshots, spinner and locks each fill at most
 *    PIN_CALL_TUNING.tableEach of the general table, so no toy can be farmed. Every objective, once made, stays made.
 *  - The run ends on 200, the last ball or 90 seconds.
 *
 * Integers only, nothing random. State: `call`, folded into the checkpoint checksum last.
 */
import { bandCurve, type BandParts } from "./scoreBands";
import { stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import type { Level } from "@/lib/levels/levels";
import { PIN_REV_BUILD, PIN_REV_CALLS, PIN_REV_PLUNGER, PIN_REV_TALL } from "./pinball";
import { PIN_BUILD_KEPT, PIN_BUILD_LEVELS, PIN_BUILD_MAX, PIN_BUILD_TUNING as B, PIN_CALL_LEVELS, PIN_CALL_MAX, PIN_CALL_TUNING as T, type PinCallLv } from "./pinballCallTuning";

export { PIN_REV_BUILD, PIN_REV_CALLS, PIN_REV_PLUNGER, PIN_REV_TALL };

/** A ramp: 0 none, 1 the left, 2 the right. */
export type PinRamp = 0 | 1 | 2;

export interface PinCall {
  /** The lit ramp, the last ramp made (this ball, outside multiball) and the ticks left to follow it. */
  lit: number;
  last: number;
  clock: number;
  /** The launch whose press named the lit ramp (its tick), while the other flipper can still cancel it; else 0. */
  named: number;
  /** Lit ramps made, and combinations left to right and right to left. */
  called: number;
  lr: number;
  rl: number;
  /** Drop targets ever knocked down (bits 0 to 3) and the tick of the last called ramp and combination (drawing). */
  drops: number;
  calledAt: number;
  comboAt: number;
  /** 1 on pinRev 14, which scores on its own points (PIN_BUILD_TUNING). */
  build?: 1;
}

/** The part of Pinball's state the rules here read and write (Pin4State has it all). */
interface CallState {
  tick: number;
  live: number;
  ride: number;
  bumps: number;
  slings: number;
  spins: number;
  locksMade: number;
  laneSets: number;
  joulz: number;
  skills: number;
  multiballs: number;
  jackpots: number;
  acted?: number | undefined;
  /** Balls lost, and the tick the run ended (0 while it runs). */
  lost?: number;
  endedTick?: number;
  call?: PinCall | undefined;
}

export function pinCallInit(): PinCall {
  return { lit: 0, last: 0, clock: 0, named: 0, called: 0, lr: 0, rl: 0, drops: 0, calledAt: -999, comboAt: -999 };
}

export function pinCallLv(level?: Level | null): PinCallLv {
  return PIN_CALL_LEVELS[level ?? "normal"] ?? PIN_CALL_LEVELS.normal;
}

export function pinBuildLv(level?: Level | null): PinCallLv {
  return PIN_BUILD_LEVELS[level ?? "normal"] ?? PIN_BUILD_LEVELS.normal;
}

/** What each objective pays at most, on the stamp a state was dealt on. */
export function pinCallMaxOf(s: { call?: PinCall | undefined }): Readonly<Record<keyof typeof PIN_CALL_MAX, number>> {
  return s.call?.build ? PIN_BUILD_MAX : PIN_CALL_MAX;
}

/** The ball leaves the plunger with `held` flippers down (0 when it launched itself). */
export function pinCallLaunch(s: CallState, held: number): void {
  const c = s.call!;
  // A sequence kept across a lock (or a ball save) goes on: this launch names nothing.
  if (c.lit || c.last) return;
  c.lit = held === 1 ? 1 : held === 2 ? 2 : 0;
  c.named = c.lit ? s.tick : 0;
}

/** pinRev 13's plunger is let go: the half the thumb landed on names the ramp, settled at once (both halves name none). */
export function pinCallPlunge(s: CallState, sides: number): void {
  pinCallLaunch(s, sides);
  s.call!.named = 0;
}

/** The other flipper pressed just after the launch, with the first still down: both together, so uncalled. */
export function pinCallPress(s: CallState, pressed: number, held: number): void {
  const c = s.call!;
  if (!c.named) return;
  if (s.tick - c.named > T.bothTicks || held === 0) c.named = 0;
  else if (pressed && held === 3) {
    c.lit = 0;
    c.named = 0;
  }
}

/** One tick of the sequence's time: only while the one ball is loose on the table. */
export function pinCallTick(s: CallState, multiball: boolean): void {
  const c = s.call!;
  if (c.clock > 0 && s.live && !s.ride && !multiball) c.clock -= 1;
}

/** A clean ramp outside multiball. Returns whether it made a combination. */
export function pinCallRamp(s: CallState, side: number, comboTicks: number): boolean {
  const c = s.call!;
  if (c.lit === side) {
    c.called += 1;
    c.calledAt = s.tick;
  }
  const combo = c.last === 3 - side && c.clock > 0;
  if (combo) {
    if (side === 2) c.lr += 1;
    else c.rl += 1;
    c.comboAt = s.tick;
  }
  c.last = side;
  c.clock = comboTicks;
  c.lit = 3 - side;
  c.named = 0;
  return combo;
}

/** The ball drained: the sequence is over, and the next launch names a ramp. */
export function pinCallDrain(s: CallState): void {
  const c = s.call!;
  c.lit = 0;
  c.last = 0;
  c.clock = 0;
  c.named = 0;
}

/** The checkpoint's fields, folded in last. */
export function pinCallFold(c: PinCall): number[] {
  return [c.lit, c.last, c.clock, c.named, c.called, c.lr, c.rl, c.drops];
}

/* ============================== Scoring ============================== */

const bits = (mask: number): number => {
  let n = 0;
  for (let m = mask; m; m >>= 1) n += m & 1;
  return n;
};

/** Letters lit: all five once the set has been completed. */
export function pinCallLetters(s: CallState): number {
  return s.laneSets > 0 ? 5 : bits(s.joulz);
}

/** The general table, rounded down once: each toy up to its own cap. */
function tablePoints(s: CallState): number {
  // In units that divide every rate exactly.
  const unit = T.bumpsAPoint * T.slingsAPoint * T.spinsAPoint;
  const cap = (s.call!.build ? B : T).tableEach * unit;
  const got =
    Math.min(cap, s.bumps * T.slingsAPoint * T.spinsAPoint) +
    Math.min(cap, s.slings * T.bumpsAPoint * T.spinsAPoint) +
    Math.min(cap, s.spins * T.bumpsAPoint * T.slingsAPoint) +
    Math.min(cap, s.locksMade * T.lockPoints * unit);
  return Math.min(pinCallMaxOf(s).table, Math.trunc(got / unit));
}

export interface PinCallPoints {
  table: number;
  letters: number;
  drops: number;
  skills: number;
  called: number;
  combinations: number;
  multiball: number;
  jackpots: number;
}

export function pinCallPoints(s: CallState): PinCallPoints {
  const c = s.call!;
  if (c.build) {
    return {
      table: tablePoints(s),
      letters: pinCallLetters(s) * B.letter,
      drops: bits(c.drops) * B.drop,
      skills: Math.min(PIN_BUILD_MAX.skills, s.skills * B.skill),
      called: Math.min(PIN_BUILD_MAX.called, c.called * B.calledRamp),
      combinations: (c.lr + c.rl ? B.combinations[0] : 0) + (c.lr && c.rl ? B.combinations[1] : 0),
      multiball: s.multiballs > 0 ? B.multiball : 0,
      jackpots: B.jackpots.reduce((n: number, each, i) => n + (s.jackpots > i ? each : 0), 0),
    };
  }
  return {
    table: tablePoints(s),
    letters: Math.min(PIN_CALL_MAX.letters, pinCallLetters(s) * T.letter),
    drops: Math.min(PIN_CALL_MAX.drops, bits(c.drops) * T.drop),
    skills: Math.min(PIN_CALL_MAX.skills, s.skills * T.skill),
    called: Math.min(PIN_CALL_MAX.called, c.called * T.calledRamp),
    combinations: Math.min(PIN_CALL_MAX.combinations, (Math.min(1, c.lr) + Math.min(1, c.rl)) * T.combination),
    multiball: s.multiballs > 0 ? T.multiball : 0,
    jackpots: s.jackpots > 0 ? Math.min(PIN_CALL_MAX.jackpots, T.jackpotFirst + (s.jackpots - 1) * T.jackpotNext) : 0,
  };
}

export const PIN_CALL_STD: StdSpec = {
  field: "pinRev",
  rev: PIN_REV_CALLS,
  parts: [
    { key: "core", label: "General table", max: PIN_CALL_MAX.table, how: `bumpers, slingshots and the spinner (${T.bumpsAPoint} hits, ${T.slingsAPoint} hits and ${T.spinsAPoint} spins a point) and locks (${T.lockPoints} each), up to ${T.tableEach} from any one of them` },
    { key: "joulz", label: "Letters", max: PIN_CALL_MAX.letters, how: `${T.letter} for each of J-O-U-L-Z lit` },
    { key: "drops", label: "Drop targets", max: PIN_CALL_MAX.drops, how: `${T.drop} for each of the four knocked down` },
    { key: "skills", label: "Skill shots", max: PIN_CALL_MAX.skills, how: `${T.skill} for each launch into the flashing lane` },
    { key: "called", label: "Called ramps", max: PIN_CALL_MAX.called, how: `${T.calledRamp} each time you make the lit ramp` },
    { key: "combos", label: "Combinations", max: PIN_CALL_MAX.combinations, how: `${T.combination} for left then right, ${T.combination} for right then left` },
    { key: "multiball", label: "Multiball", max: PIN_CALL_MAX.multiball, how: "start it" },
    { key: "jackpots", label: "Jackpots", max: PIN_CALL_MAX.jackpots, how: `${T.jackpotFirst} for the first, ${T.jackpotNext} for each one after` },
  ],
};

/** pinRev 12 (the taller table): pinRev 11's parts and words exactly. */
export const PIN_CALL_STD_V12: StdSpec = { ...PIN_CALL_STD, rev: PIN_REV_TALL };
/** pinRev 13 (the plunger): the same parts and words again. */
export const PIN_CALL_STD_V13: StdSpec = { ...PIN_CALL_STD, rev: PIN_REV_PLUNGER };

/** pinRev 14: the same eight parts on its own points. */
export const PIN_BUILD_STD: StdSpec = {
  field: "pinRev",
  rev: PIN_REV_BUILD,
  parts: [
    { key: "core", label: "General table", max: PIN_BUILD_MAX.table, how: `bumpers, slingshots and the spinner (${B.bumpsAPoint} hits, ${B.slingsAPoint} hits and ${B.spinsAPoint} spins a point) and locks (${B.lockPoints} each), up to ${B.tableEach} from any one` },
    { key: "joulz", label: "Letters", max: PIN_BUILD_MAX.letters, how: `${B.letter} for each of J-O-U-L-Z lit` },
    { key: "drops", label: "Drop targets", max: PIN_BUILD_MAX.drops, how: `${B.drop} for each of the four knocked down` },
    { key: "skills", label: "Skill shots", max: PIN_BUILD_MAX.skills, how: `${B.skill} for each launch into the flashing lane` },
    { key: "called", label: "Called ramps", max: PIN_BUILD_MAX.called, how: `${B.calledRamp} each time you make the lit ramp` },
    { key: "combos", label: "Combinations", max: PIN_BUILD_MAX.combinations, how: `${B.combinations[0]} for one ramp then the other, ${B.combinations[1]} more for the other way round` },
    { key: "multiball", label: "Multiball", max: PIN_BUILD_MAX.multiball, how: "start it" },
    { key: "jackpots", label: "Jackpots", max: PIN_BUILD_MAX.jackpots, how: "hit one" },
    { key: "kept", label: "Ball bonus", max: PIN_BUILD_KEPT[0], how: `paid when the run ends: ${PIN_BUILD_KEPT[0]} if you lost no ball, ${PIN_BUILD_KEPT[1]} if you lost one, ${PIN_BUILD_KEPT[2]} if you lost two` },
  ],
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function pinCallParts(s: CallState): StdPart[] {
  const p = pinCallPoints(s);
  const c = s.call!;
  const spec = c.build ? PIN_BUILD_STD : PIN_CALL_STD;
  const made = [c.lr ? "left–right" : "", c.rl ? "right–left" : ""].filter(Boolean);
  return [
    stdPart(spec, "core", p.table, `${plural(s.bumps, "bumper hit")}, ${plural(s.slings, "slingshot hit")}, ${plural(s.spins, "spin")}, ${plural(s.locksMade, "lock")}`),
    stdPart(spec, "joulz", p.letters, `${pinCallLetters(s)} of 5`),
    stdPart(spec, "drops", p.drops, `${bits(c.drops)} of 4`),
    stdPart(spec, "skills", p.skills, `${s.skills}`),
    stdPart(spec, "called", p.called, `${c.called}`),
    stdPart(spec, "combos", p.combinations, made.join(" and ") || "none"),
    stdPart(spec, "multiball", p.multiball, s.multiballs > 0 ? "started" : "not started"),
    stdPart(spec, "jackpots", p.jackpots, `${s.jackpots}`),
    ...(c.build ? [stdPart(spec, "kept", pinKeptPoints(s), s.lost ? `${plural(s.lost, "ball")} lost` : "no ball lost")] : []),
  ];
}

/** pinRev 14's ball bonus, paid when the run ends. Never one of the goals that light the table. */
export const pinKeptPoints = (s: CallState): number => (s.endedTick ? (PIN_BUILD_KEPT[s.lost ?? 0] ?? 0) : 0);

export function pinCallScore(s: CallState): number {
  return stdScore(pinCallParts(s), Boolean(s.acted));
}

/** The run's calls for the results: called ramps, combinations made, letters, drop targets and whether the table is lit. */
export function pinCallTally(s: CallState): { called: number; combinations: number; letters: number; dropTargets: number; done: boolean } {
  const c = s.call!;
  return { called: c.called, combinations: c.lr + c.rl, letters: pinCallLetters(s), dropTargets: bits(c.drops), done: pinCallDone(s) };
}

/** Every objective is made: 200, whatever happens next. */
export function pinCallDone(s: CallState): boolean {
  const p = pinCallPoints(s);
  const max = pinCallMaxOf(s);
  return (Object.keys(PIN_CALL_MAX) as (keyof PinCallPoints)[]).every((k) => p[k] >= max[k]);
}

/** The general table's straight line over its own points (the help and arcade-help-bands-check read it). */
export const PIN_V11_BAND_CURVE = bandCurve([0, PIN_CALL_MAX.table], [0, PIN_CALL_MAX.table]);

/** pinRev 14's general table, the same straight line over its own points. */
export const PIN_V14_BAND_CURVE = bandCurve([0, PIN_BUILD_MAX.table], [0, PIN_BUILD_MAX.table]);

export function pinCallBandParts(s: CallState): BandParts {
  const parts = pinCallParts(s);
  const core = parts[0]!.points;
  return { units: core, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: pinCallDone(s), text: `${core} table points` };
}
