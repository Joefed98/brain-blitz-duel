/**
 * Home Run's innings (homerunRev 5, 15 Nov 2026; docs/arcade-standard/homerun.md "homerunRev 5"): real batting with
 * consequences. One innings, three outs or the clock (117 s), against a seeded run of pitches (the same for everyone in
 * a room). Each at-bat:
 *
 * - read the pitch: some land outside the strike zone (a fixed count a plan, seeded order). Swinging at a ball outside
 *   the zone makes weak contact; taking a strike is a strike; four balls are a walk; three strikes an out; a foul with
 *   two strikes changes nothing;
 * - pick Contact (a wider window, shorter hits) or Power (a tight window, further) before the release (kind 2, locked
 *   at the release, carried from pitch to pitch);
 * - aim with the swipe's direction (kind 5: a = the angle, tenths of a degree, + = pulled to left field) into the gaps
 *   between the seven fielders, who shift every pitch;
 * - time it: the bat meets the plate HOMERUN_SWING_TICKS after the swipe; early pulls the ball, late pushes it, and the
 *   timing sets the carry.
 *
 * A ball in a fielder's area is caught (an out); otherwise it is a single, double or triple by distance (an outfielder
 * near its line holds it to one base less), or a home run over the fence. Runners advance by the hit's bases (a runner
 * on second scores on a single); a short single with a runner forced at second may be a fielder's choice (the lead
 * runner thrown out). Pitch types (fastball, curveball, changeup) show in the wind-up (display).
 *
 * Integer maths only; the plan comes from the seed and the level at init (homerunInningsPlan). This module imports
 * nothing from homerun.ts (it imports this), so its own copies of the shared field numbers are here.
 */
import { clampInt, rngBelow } from "./engine";

export const HOMERUN_REV_5 = 5;
/**
 * homerunRev 6 (D6, 23 Nov 2026; level deals only, Normal stays homerunRev 5): D6's levels, their settings under their
 * own keys ("easy6", "hard6", "expert6") in HR_LEVEL_SETTINGS, so every reader of a level's settings reads them as it
 * reads the levels before (a rev-5 level round keeps "easy" / "hard" / "expert" exactly). The lever is pitch speed.
 */
export const HOMERUN_REV_6 = 6;
/**
 * homerunRev 7 (comebacks build 2, 18 Dec 2026; the signed gallery in draft #754): Home Run returns. The innings stays;
 * new: the pitch kinds to read (slider and splitter join), a shift per batter (shown before his first pitch), lit gaps
 * between the fielders and a gap hit for a ball landing in one, a bigger sim ball (11 px at the plate) whose edge makes
 * the zone call, and five parts (Runs 100, Home runs 30, Gap hits 30, Good eye 20, Perfect contact 20). Every level
 * plays its own settings key ("easy7" … "expert7"), so rev 5 and 6 rounds never read them.
 */
export const HOMERUN_REV_7 = 7;
/**
 * homerunRev 8 (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/homerun.md): rev 7's innings with its
 * scoring cut to two parts, runs (15 each to 150) and hits or walks (5 each to 50), so a grand slam is worth up to 65;
 * the innings ends once both are full (after the play that filled them). Normal now has every pitch, the shifts, the low
 * arm slot and the climbing centre fielder; Hard and Expert add tunnelled pitches, take the lens away and tighten the
 * timing. Its own settings keys ("easy8" … "expert8").
 */
export const HOMERUN_REV_8 = 8;
/**
 * homerunRev 9 (23 Dec 2026, Joe: the swipe is the swing; docs/gameplay/games/homerun.md): rev 8's innings, pitches,
 * fielders and scoring with one control. No Contact or Power to pick: the bat starts on the tick the swipe starts
 * (HR9_INPUT_START) and meets the plate HOMERUN_SWING_TICKS later; the swipe's direction is the aim, its moment the
 * timing and its speed the strength (HR9_INPUT_SWING, read a moment later, before the bat arrives). Strength blends in a
 * straight line from rev 8's Contact (a smooth swipe) to its Power (a full one). Its own settings keys ("easy9" …).
 */
export const HOMERUN_REV_9 = 9;
/** homerunRev 9's figures, all for Joe's tuning (Trial). Speeds are in px a second of the 390-wide play view. */
export const HR9_TRIAL = {
  /** A swipe this fast or slower is a smooth swing: the widest window, the shortest hits. */
  smooth: 700,
  /** A swipe this fast or faster is a full swing: the tightest window, the longest hits. */
  full: 2000,
  /** The direction and speed are read this many ticks after the swipe starts (or as the finger lifts, if sooner). */
  readTicks: 3,
} as const;

/**
 * homerunRev 10 (26 Dec 2026, the outside review; docs/gameplay/games/homerun.md): three innings of exactly 25 s, the same
 * nine pitches in each on the same ticks for everyone, whatever a player does with them. At each bell the bases, the count
 * and the outs start again together, and the outs still in hand are paid. Three outs no longer end anything: the third
 * clears the bases and so does every out after it, until the bell. The swing, the pitches, the fielders and the gaps are
 * homerunRev 9's exactly. Its own settings keys ("easy10" …).
 */
export const HOMERUN_REV_10 = 10;
/** homerunRev 10's clock, in ticks (Trial): the lead-in, an innings, the break after a bell, and the hold after the last. */
export const HR10_LEAD = 30;
export const HR10_INNINGS = 3;
export const HR10_INNINGS_TICKS = 1500;
export const HR10_BREAK = 75;
export const HR10_HOLD = 120;
/** Pitches an innings (Trial), and the wind-up from an innings' start to its first release. */
export const HR10_PITCHES = 9;
export const HR10_WINDUP = 54;
export const HR10_OUTS = 3;
/** A pitch is decided this many ticks after it reaches the plate at the latest (a swing started as it was about to be taken). */
export const HR10_LATEST = 12;
/** The tick innings `k` (0 to 2) starts, and its bell. */
export const hr10Start = (k: number): number => HR10_LEAD + k * (HR10_INNINGS_TICKS + HR10_BREAK);
export const hr10Bell = (k: number): number => hr10Start(k) + HR10_INNINGS_TICKS;
export const HR10_RUN_TICKS = HR10_LEAD + HR10_INNINGS * HR10_INNINGS_TICKS + (HR10_INNINGS - 1) * HR10_BREAK + HR10_HOLD;

/* ------------------------------------------------------------------ levels */

/** The four levels (the difficulty framework's ids; Normal is the rated level). */
export type HrLevel = "easy" | "normal" | "hard" | "expert";
export const HR_LEVELS: readonly HrLevel[] = ["easy", "normal", "hard", "expert"];
/** A settings key: a level, or a D6 level on homerunRev 6 (its own settings). */
export type HrPlayLevel = HrLevel | "easy6" | "hard6" | "expert6" | "easy7" | "normal7" | "hard7" | "expert7" | "easy8" | "normal8" | "hard8" | "expert8" | "easy9" | "normal9" | "hard9" | "expert9" | "easy10" | "normal10" | "hard10" | "expert10";

/** The settings key a round plays: homerunRev 6's levels their D6 keys, anything else its level (Normal by default). */
export function hrPlayLevel(level: unknown, rev: number | null | undefined): HrPlayLevel {
  const l = hrLevelOf(level);
  if ((rev ?? 0) >= HOMERUN_REV_10) return `${l}10`;
  if ((rev ?? 0) >= HOMERUN_REV_9) return `${l}9`;
  if ((rev ?? 0) >= HOMERUN_REV_8) return `${l}8`;
  if ((rev ?? 0) >= HOMERUN_REV_7) return `${l}7`;
  return (rev ?? 0) >= HOMERUN_REV_6 && l !== "normal" ? `${l}6` : l;
}
/** The level a settings key belongs to. */
export function hrBaseLevel(level: HrPlayLevel): HrLevel {
  return level.replace(/\d+$/, "") as HrLevel;
}

export interface HrLevelSettings {
  /** Flight ticks (release to plate) per pitch kind: [lo, hi]. */
  flight: Readonly<Record<number, readonly [number, number]>>;
  /** Pitches outside the zone in the plan's first HR5_BALL_WINDOW pitches (a fixed count, seeded places). */
  balls: number;
  /** The timing window (ticks either side of the ball's arrival) for Contact and Power; past it the swing misses. */
  winContact: number;
  winPower: number;
  /** A swing within this many ticks of the arrival is PERFECT (full carry, on the aim, the streak). */
  perfect: number;
  /** Curveball and changeup movement, per mille of Normal's. */
  bend: number;
  /** Fielder catch areas, per mille of Normal's. */
  reach: number;
  /** How far outside the zone a ball finishes (px, [lo, hi]): nearer the edge is a closer call to take or swing at. */
  ballOff: readonly [number, number];
  /** D6's levels (homerunRev 6): the outs an innings lasts (unset 3) and the parts' figures (unset: rev 5's). */
  outs?: number;
  /** Runs, home runs, the longest perfect streak and good eye's count that fill each part (straight lines). */
  runsFull?: number;
  homersFull?: number;
  streakFull?: number;
  eyeFull?: number;
  /** homerunRev 7: its rules (the keys "easy7" … "expert7" set it). */
  v7?: true;
  /** homerunRev 8 (always with `v7`: the same plan and swing): its scoring counts hits and walks, and a full innings ends. */
  v8?: true;
  /** homerunRev 9 (always with `v7` and `v8`): one swipe is the swing, its speed the strength between the two windows. */
  v9?: true;
  /** homerunRev 10 (always with `v7`, `v8` and `v9`): three fixed innings, every out paid or spent at its bell. */
  v10?: true;
  /** homerunRev 7: the pitch kinds dealt (a seeded pick from this list), the shift (0 straight up every batter, 1 pull,
   * straight or oppo per batter, 2 the same deeper), pitches that tunnel (display), the arm slot changing (display),
   * the centre fielder climbing the wall (a home run within his reach and HR7_CLIMB_FT of the wall is caught), and the
   * timing ring and the named lens (display). */
  kinds?: readonly number[];
  shift?: 0 | 1 | 2;
  tunnel?: boolean;
  slot?: boolean;
  climb?: boolean;
  ring?: boolean;
  lens?: boolean;
}

export const HR_LEVEL_SETTINGS: Readonly<Record<HrPlayLevel, HrLevelSettings>> = {
  easy: { flight: { 0: [42, 47], 1: [54, 60], 3: [66, 74] }, balls: 6, winContact: 7, winPower: 5, perfect: 2, bend: 450, reach: 800, ballOff: [14, 34] },
  normal: { flight: { 0: [36, 41], 1: [48, 54], 3: [62, 70] }, balls: 7, winContact: 5, winPower: 3, perfect: 1, bend: 1000, reach: 1000, ballOff: [14, 34] },
  // Hard and Expert retuned (16 Nov 2026, Joe: a clear step up, measured on the elite bot under human limits): the
  // fastball near a person's limit (0.25 s to see it, 0.15 s to move: no swing lands before about 30 ticks), balls
  // finishing nearer the zone's edge.
  hard: { flight: { 0: [28, 31], 1: [40, 44], 3: [54, 59] }, balls: 8, winContact: 4, winPower: 3, perfect: 0, bend: 1300, reach: 1100, ballOff: [8, 24] },
  expert: { flight: { 0: [27, 29], 1: [37, 40], 3: [51, 55] }, balls: 9, winContact: 4, winPower: 2, perfect: 0, bend: 1600, reach: 1200, ballOff: [5, 17] },
  // D6's levels (homerunRev 6, 23 Nov 2026; the polish plan's difficulty spec: the lever is pitch speed): Easy's
  // slow pitches, 3 balls, wide windows, 5 outs and small catch areas; Hard's and Expert's fast ones, PERFECT within a
  // tick (was the exact tick) and wide catch areas. The parts' figures per level from 96 room deals (scripts/d6-ladder.ts,
  // the skill-band bots under HUMAN_LIMITS): the average player 122 / 65 (Normal) / 30 / 21, the elite at 200
  // 91 % / 71 % / 36 % / 27 %.
  easy6: { flight: { 0: [52, 58], 1: [64, 70], 3: [76, 84] }, balls: 3, winContact: 9, winPower: 6, perfect: 2, bend: 300, reach: 600, ballOff: [14, 34], outs: 5, runsFull: 12, homersFull: 10, streakFull: 10, eyeFull: 2 },
  hard6: { flight: { 0: [31, 34], 1: [42, 46], 3: [56, 61] }, balls: 8, winContact: 4, winPower: 3, perfect: 1, bend: 1300, reach: 1350, ballOff: [8, 24], runsFull: 18, homersFull: 10, streakFull: 16, eyeFull: 5 },
  expert6: { flight: { 0: [27, 29], 1: [37, 40], 3: [51, 55] }, balls: 9, winContact: 4, winPower: 2, perfect: 1, bend: 1600, reach: 1650, ballOff: [5, 17], runsFull: 10, homersFull: 10, streakFull: 6, eyeFull: 5 },
  // homerunRev 7 (design.md "Levels"): Easy fastballs and changeups, the lens naming each, a timing ring, a wide perfect
  // window; Normal curveballs join and the fielders shift per batter; Hard sliders join, pitches tunnel, no lens; Expert
  // a late splitter, the arm slot changing, a deeper shift and a centre fielder who climbs the wall. Each step adds a
  // thing to read; the fastball stays above a person's limit (no swing lands before about 30 ticks).
  easy7: { v7: true, kinds: [0, 0, 3, 3], flight: { 0: [48, 54], 3: [62, 70] }, balls: 6, winContact: 8, winPower: 6, perfect: 2, bend: 400, reach: 700, ballOff: [10, 30], shift: 0, ring: true, lens: true },
  normal7: { v7: true, kinds: [0, 0, 1, 3], flight: { 0: [40, 45], 1: [52, 58], 3: [62, 70] }, balls: 7, winContact: 6, winPower: 4, perfect: 1, bend: 1000, reach: 900, ballOff: [8, 26], shift: 1, lens: true },
  hard7: { v7: true, kinds: [0, 0, 1, 3, 4], flight: { 0: [34, 37], 1: [46, 50], 3: [58, 63], 4: [40, 43] }, balls: 8, winContact: 5, winPower: 3, perfect: 1, bend: 1200, reach: 1000, ballOff: [6, 20], shift: 1, tunnel: true },
  expert7: { v7: true, kinds: [0, 1, 3, 4, 5], flight: { 0: [32, 35], 1: [44, 48], 3: [56, 61], 4: [38, 41], 5: [40, 43] }, balls: 8, winContact: 5, winPower: 3, perfect: 1, bend: 1400, reach: 1050, ballOff: [5, 17], shift: 2, tunnel: true, slot: true, climb: true },
  // homerunRev 8 (every value here is a trial for Joe's tuning, all in this one place): Easy fastballs and changeups with
  // the lens and the ring; Normal every pitch, the shifts, the low arm slot and the wall catch, still with the lens; Hard
  // no lens, tunnelled pitches and tighter timing; Expert the shortest flights, the deep shift and the tightest timing.
  easy8: { v7: true, v8: true, kinds: [0, 0, 3, 3], flight: { 0: [48, 54], 3: [62, 70] }, balls: 6, winContact: 8, winPower: 6, perfect: 2, bend: 400, reach: 700, ballOff: [10, 30], shift: 0, ring: true, lens: true },
  normal8: { v7: true, v8: true, kinds: [0, 0, 1, 3, 4, 5], flight: { 0: [40, 45], 1: [52, 58], 3: [62, 70], 4: [46, 50], 5: [48, 52] }, balls: 7, winContact: 6, winPower: 4, perfect: 1, bend: 1000, reach: 900, ballOff: [8, 26], shift: 1, lens: true, slot: true, climb: true },
  hard8: { v7: true, v8: true, kinds: [0, 0, 1, 3, 4, 5], flight: { 0: [34, 37], 1: [46, 50], 3: [58, 63], 4: [40, 43], 5: [42, 46] }, balls: 8, winContact: 5, winPower: 3, perfect: 1, bend: 1200, reach: 1000, ballOff: [6, 20], shift: 1, tunnel: true, slot: true, climb: true },
  expert8: { v7: true, v8: true, kinds: [0, 1, 3, 4, 5], flight: { 0: [32, 35], 1: [44, 48], 3: [56, 61], 4: [38, 41], 5: [40, 43] }, balls: 8, winContact: 4, winPower: 2, perfect: 1, bend: 1400, reach: 1050, ballOff: [5, 17], shift: 2, tunnel: true, slot: true, climb: true },
  // homerunRev 9: rev 8's levels exactly; `winContact` is a smooth swipe's window, `winPower` a full one's.
  easy9: { v7: true, v8: true, v9: true, kinds: [0, 0, 3, 3], flight: { 0: [48, 54], 3: [62, 70] }, balls: 6, winContact: 8, winPower: 6, perfect: 2, bend: 400, reach: 700, ballOff: [10, 30], shift: 0, ring: true, lens: true },
  normal9: { v7: true, v8: true, v9: true, kinds: [0, 0, 1, 3, 4, 5], flight: { 0: [40, 45], 1: [52, 58], 3: [62, 70], 4: [46, 50], 5: [48, 52] }, balls: 7, winContact: 6, winPower: 4, perfect: 1, bend: 1000, reach: 900, ballOff: [8, 26], shift: 1, lens: true, slot: true, climb: true },
  hard9: { v7: true, v8: true, v9: true, kinds: [0, 0, 1, 3, 4, 5], flight: { 0: [34, 37], 1: [46, 50], 3: [58, 63], 4: [40, 43], 5: [42, 46] }, balls: 8, winContact: 5, winPower: 3, perfect: 1, bend: 1200, reach: 1000, ballOff: [6, 20], shift: 1, tunnel: true, slot: true, climb: true },
  expert9: { v7: true, v8: true, v9: true, kinds: [0, 1, 3, 4, 5], flight: { 0: [32, 35], 1: [44, 48], 3: [56, 61], 4: [38, 41], 5: [40, 43] }, balls: 8, winContact: 4, winPower: 2, perfect: 1, bend: 1400, reach: 1050, ballOff: [5, 17], shift: 2, tunnel: true, slot: true, climb: true },
  // homerunRev 10: rev 9's levels exactly.
  easy10: { v7: true, v8: true, v9: true, v10: true, kinds: [0, 0, 3, 3], flight: { 0: [48, 54], 3: [62, 70] }, balls: 6, winContact: 8, winPower: 6, perfect: 2, bend: 400, reach: 700, ballOff: [10, 30], shift: 0, ring: true, lens: true },
  normal10: { v7: true, v8: true, v9: true, v10: true, kinds: [0, 0, 1, 3, 4, 5], flight: { 0: [40, 45], 1: [52, 58], 3: [62, 70], 4: [46, 50], 5: [48, 52] }, balls: 7, winContact: 6, winPower: 4, perfect: 1, bend: 1000, reach: 900, ballOff: [8, 26], shift: 1, lens: true, slot: true, climb: true },
  hard10: { v7: true, v8: true, v9: true, v10: true, kinds: [0, 0, 1, 3, 4, 5], flight: { 0: [34, 37], 1: [46, 50], 3: [58, 63], 4: [40, 43], 5: [42, 46] }, balls: 8, winContact: 5, winPower: 3, perfect: 1, bend: 1200, reach: 1000, ballOff: [6, 20], shift: 1, tunnel: true, slot: true, climb: true },
  expert10: { v7: true, v8: true, v9: true, v10: true, kinds: [0, 1, 3, 4, 5], flight: { 0: [32, 35], 1: [44, 48], 3: [56, 61], 4: [38, 41], 5: [40, 43] }, balls: 8, winContact: 4, winPower: 2, perfect: 1, bend: 1400, reach: 1050, ballOff: [5, 17], shift: 2, tunnel: true, slot: true, climb: true },
};

export function hrLevelOf(value: unknown): HrLevel {
  return value === "easy" || value === "hard" || value === "expert" ? value : "normal";
}

/* ------------------------------------------------------------------- world */

/** Shared with homerun.ts (copied, not imported: homerun.ts imports this module). */
const ZONE_X0 = 212;
const ZONE_X1 = 304;
const ZONE_Y0 = 446;
const ZONE_Y1 = 566;
const FOUL_LINE = 450;
const SWING_TICKS = 6;
const TAKE_TICKS = 6;
const FIRST_RELEASE = 96;
/** homerunRev 7's first release (5 s in): the coach card ("Swing or take") is read before the first pitch. */
export const HR7_FIRST_RELEASE = 300;
/** homerunRev 7's view (display only): the world's rows HR7_CROP to the bottom, 390 × HR7_VIEW_H, so the park fills a
 * phone's play area full width down to the controls (the stands' top rows are cropped; the sim is unchanged). */
export const HR7_CROP = 64;
export const HR7_VIEW_H = 720 - HR7_CROP;
const PITCH_FASTBALL = 0;
const PITCH_CURVE = 1;
const PITCH_CHANGEUP = 3;
/** homerunRev 7's new pitches: the slider (a late sweep across, a tilted dot of spin) and the splitter (a late drop). */
export const PITCH_SLIDER = 4;
export const PITCH_SPLITTER = 5;
/** homerunRev 7's pitch names and spins (the lens; display). */
export const HR7_PITCH_NAMES: Readonly<Record<number, string>> = { 0: "Fastball", 1: "Curveball", 3: "Changeup", 4: "Slider", 5: "Splitter" };
export const HR7_PITCH_SPIN: Readonly<Record<number, string>> = { 0: "backspin", 1: "topspin", 3: "slow tumble", 4: "tilted spin", 5: "late drop" };
/** homerunRev 7's sim ball at the plate (world px): it is drawn this size, and its edge makes the zone call. */
export const HR7_BALL_R = 11;
/** At the release (world px; the ball grows from this to HR7_BALL_R on its way in). */
export const HR7_BALL_R0 = 2.2;
/** The centre fielder (Expert) catches a home run within his reach that clears the wall by at most this (ft): 50, so a
 * perfect Power swing (450 ft) hit at him over the 400 ft centre wall is robbed; aim it away from him. */
export const HR7_CLIMB_FT = 50;
/** The shift a batter faces (display names; plan.shift[b]). */
export const HR7_SHIFT_NAMES = ["Straight up", "Pull shift", "Oppo shift", "Deep pull shift", "Deep oppo shift", "Deep straight"] as const;

/** The innings' clock: 117 s (with the round's slack, 120). */
export const HR5_RUN_SECONDS = 117;
export const HR5_RUN_TICKS = HR5_RUN_SECONDS * 60;
/** Ticks from a pitch being decided to the next release (the play, the runners, the next wind-up). */
export const HR5_GAP = 200;
/** The plan's length: more pitches than any innings can see (a pitch takes at least HR5_GAP + 29 ticks). */
export const HR5_PLAN_PITCHES = 40;
/** The window the fixed ball count is spread over (the first pitches, so every innings sees them). */
export const HR5_BALL_WINDOW = 24;
/** The run holds this long after the third out (or the clock) so the last play is seen. */
export const HR5_END_HOLD = 120;
/** A swipe is a swing from this many ticks before the release until the pitch is decided. */
export const HR5_SWING_EARLY = 12;

/** Input kinds: the swing choice (rev 3's kind 2, a = 0 Contact / 1 Power) and the swing (a = the aim angle). */
export const HR5_INPUT_MODE = 2;
export const HR5_INPUT_SWING = 5;
/** homerunRev 9's inputs: the swipe starts (a = its first direction), then its direction (a) and speed (b, px a second). */
export const HR9_INPUT_START = 6;
export const HR9_INPUT_SWING = 8;
export const HR9_SPEED_MAX = 6000;
export const HR5_MODE_CONTACT = 0;
export const HR5_MODE_POWER = 1;
/** The aim's range (tenths of a degree of swipe, + = up and left = pulled to left field). */
export const HR5_AIM_MAX = 900;

/** Outcomes of a pitch. */
export const HR5_BALL = 1;
export const HR5_STRIKE_CALLED = 2;
export const HR5_WHIFF = 3;
export const HR5_FOUL = 4;
export const HR5_OUT_CAUGHT = 5;
export const HR5_SINGLE = 6;
export const HR5_DOUBLE = 7;
export const HR5_TRIPLE = 8;
export const HR5_HOMER = 9;
/** A short single where the lead runner was thrown out at second (the batter safe at first). */
export const HR5_CHOICE = 10;

export const HR5_OUTCOME_NAMES: Readonly<Record<number, string>> = {
  [HR5_BALL]: "Ball",
  [HR5_STRIKE_CALLED]: "Strike",
  [HR5_WHIFF]: "Swing and miss",
  [HR5_FOUL]: "Foul",
  [HR5_OUT_CAUGHT]: "Caught",
  [HR5_SINGLE]: "Single",
  [HR5_DOUBLE]: "Double",
  [HR5_TRIPLE]: "Triple",
  [HR5_HOMER]: "Home run",
  [HR5_CHOICE]: "Fielder's choice",
};

export interface Hr5Pitch {
  kind: number;
  /** Ticks from the release to the plate. */
  flight: number;
  plateX: number;
  plateY: number;
  breakX: number;
  breakY: number;
  mph: number;
  /** Inside the strike zone (where it crosses the plate). */
  zone: boolean;
  /** homerunRev 7: the arm slot (0 over the top, 1 low; display) and the pitch it tunnels with (-1 none; display). */
  slot?: number;
  tunnel?: number;
}

export interface Hr5Fielder {
  spray: number;
  feet: number;
  half: number;
  depth: number;
  /** 1 an outfielder. */
  out: number;
}

export interface Hr5Plan {
  pitches: Hr5Pitch[];
  /** The seven fielders' places for each pitch (they shift between pitches); homerunRev 7: for each batter. */
  fielders: Hr5Fielder[][];
  /** homerunRev 7: each batter's shift (an index into HR7_SHIFT_NAMES). */
  shift?: number[];
}

/** The base places: LF, CF, RF, then third, short, second, first (spray tenths, + left; feet). */
const FIELDERS: readonly { spray: number; feet: number; ds: number; df: number; out: number }[] = [
  { spray: 270, feet: 280, ds: 60, df: 25, out: 1 },
  { spray: 0, feet: 305, ds: 60, df: 25, out: 1 },
  { spray: -270, feet: 280, ds: 60, df: 25, out: 1 },
  { spray: 340, feet: 105, ds: 30, df: 10, out: 0 },
  { spray: 130, feet: 135, ds: 40, df: 12, out: 0 },
  { spray: -130, feet: 135, ds: 40, df: 12, out: 0 },
  { spray: -340, feet: 100, ds: 30, df: 10, out: 0 },
];
const CATCH = { outHalf: 75, outDepth: 48, inHalf: 60, inDepth: 30 } as const;
const SHIFT = { spray: 30, feet: 14 } as const;
/** Lanes across the zone's columns (world x), shared with rev 4's. */
const LANES = [232, 258, 284] as const;

const planCache = new Map<string, Hr5Plan>();

/** homerunRev 5's plan from the seed and level: the pitches (a fixed count outside the zone) and the fielders a pitch. */
export function homerunInningsPlan(seed: number, level: HrPlayLevel = "normal"): Hr5Plan {
  const key = `${seed | 0}:${level}`;
  const hit = planCache.get(key);
  if (hit) return hit;
  const L = HR_LEVEL_SETTINGS[level];
  if (L.v7) {
    const p7 = hr7Plan(seed, L);
    if (planCache.size > 32) planCache.clear();
    planCache.set(key, p7);
    return p7;
  }
  let rng = (seed ^ 0x5a17_3c05) | 0;
  const draw = (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  // Which of the first HR5_BALL_WINDOW pitches are balls (a fixed count), then 1 in 4 after that.
  const ballAt = new Array<boolean>(HR5_PLAN_PITCHES).fill(false);
  const order = Array.from({ length: HR5_BALL_WINDOW }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  for (let i = 0; i < L.balls; i++) ballAt[order[i]!] = true;
  for (let i = HR5_BALL_WINDOW; i < HR5_PLAN_PITCHES; i++) ballAt[i] = draw(4) === 0;
  // Easy leans on fastballs and changeups (straighter); the rest mix all three.
  const kindsEasy = [PITCH_FASTBALL, PITCH_FASTBALL, PITCH_CHANGEUP, PITCH_CURVE];
  const kindsMix = [PITCH_FASTBALL, PITCH_FASTBALL, PITCH_CURVE, PITCH_CHANGEUP];
  const pitches: Hr5Pitch[] = [];
  for (let i = 0; i < HR5_PLAN_PITCHES; i++) {
    const kind = (level === "easy" ? kindsEasy : kindsMix)[draw(4)]!;
    const [lo, hi] = L.flight[kind]!;
    const flight = lo + draw(hi - lo + 1);
    let plateX = LANES[draw(3)]! + draw(9) - 4;
    let plateY = ZONE_Y0 + 18 + draw(ZONE_Y1 - ZONE_Y0 - 35);
    if (ballAt[i]) {
      // Outside: off one side, or high, or low (by 14–34 px).
      const side = draw(4);
      const by = L.ballOff[0] + draw(L.ballOff[1] - L.ballOff[0] + 1);
      if (side === 0) plateX = ZONE_X0 - by;
      else if (side === 1) plateX = ZONE_X1 + by;
      else if (side === 2) plateY = ZONE_Y0 - by;
      else plateY = ZONE_Y1 + by;
    }
    const sign = draw(2) ? 1 : -1;
    const breakX = kind === PITCH_CURVE ? Math.trunc((sign * (30 + draw(15)) * L.bend) / 1000) : 0;
    const breakY = kind === PITCH_CURVE ? Math.trunc(((10 + draw(7)) * L.bend) / 1000) : kind === PITCH_CHANGEUP ? Math.trunc(((8 + draw(7)) * L.bend) / 1000) : 0;
    const base = kind === PITCH_FASTBALL ? 90 : kind === PITCH_CHANGEUP ? 75 : 78;
    const mph = base + Math.trunc((60 - flight) / 3) + draw(4);
    const zone = plateX >= ZONE_X0 && plateX <= ZONE_X1 && plateY >= ZONE_Y0 && plateY <= ZONE_Y1;
    pitches.push({ kind, flight, plateX, plateY, breakX, breakY, mph, zone });
  }
  const fielders: Hr5Fielder[][] = pitches.map(() =>
    FIELDERS.map((f) => ({
      spray: clampInt(f.spray + draw(2 * (f.ds + SHIFT.spray) + 1) - f.ds - SHIFT.spray, -430, 430),
      feet: f.feet + draw(2 * (f.df + SHIFT.feet) + 1) - f.df - SHIFT.feet,
      half: Math.trunc(((f.out ? CATCH.outHalf : CATCH.inHalf) * L.reach) / 1000),
      depth: Math.trunc(((f.out ? CATCH.outDepth : CATCH.inDepth) * L.reach) / 1000),
      out: f.out,
    })),
  );
  const plan: Hr5Plan = { pitches, fielders };
  if (planCache.size > 32) planCache.clear();
  planCache.set(key, plan);
  return plan;
}

/** homerunRev 7's zone: the ball's edge (HR7_BALL_R) touching the zone is a strike, as the drawn ball meets the drawn zone. */
export function hr7InZone(x: number, y: number): boolean {
  return x >= ZONE_X0 - HR7_BALL_R && x <= ZONE_X1 + HR7_BALL_R && y >= ZONE_Y0 - HR7_BALL_R && y <= ZONE_Y1 + HR7_BALL_R;
}

/** homerunRev 7's plan: its own stream, the level's pitch kinds, balls wholly outside the zone, a shift per batter. */
function hr7Plan(seed: number, L: HrLevelSettings): Hr5Plan {
  let rng = (seed ^ 0x7e57_0a11) | 0;
  const draw = (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const ballAt = new Array<boolean>(HR5_PLAN_PITCHES).fill(false);
  const order = Array.from({ length: HR5_BALL_WINDOW }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  for (let i = 0; i < L.balls; i++) ballAt[order[i]!] = true;
  for (let i = HR5_BALL_WINDOW; i < HR5_PLAN_PITCHES; i++) ballAt[i] = draw(4) === 0;
  const kinds = L.kinds ?? [PITCH_FASTBALL];
  const pitches: Hr5Pitch[] = [];
  for (let i = 0; i < HR5_PLAN_PITCHES; i++) {
    const kind = kinds[draw(kinds.length)]!;
    const [lo, hi] = L.flight[kind]!;
    const flight = lo + draw(hi - lo + 1);
    let plateX = LANES[draw(3)]! + draw(9) - 4;
    let plateY = ZONE_Y0 + 18 + draw(ZONE_Y1 - ZONE_Y0 - 35);
    if (ballAt[i]) {
      // Wholly outside: the ball's edge clear of the zone by the level's margin.
      const side = draw(4);
      const by = HR7_BALL_R + L.ballOff[0] + draw(L.ballOff[1] - L.ballOff[0] + 1);
      if (side === 0) plateX = ZONE_X0 - by;
      else if (side === 1) plateX = ZONE_X1 + by;
      else if (side === 2) plateY = ZONE_Y0 - by;
      else plateY = ZONE_Y1 + by;
    }
    const sign = draw(2) ? 1 : -1;
    const bx = kind === PITCH_CURVE ? 30 + draw(15) : kind === PITCH_SLIDER ? 40 + draw(16) : 0;
    const by2 = kind === PITCH_CURVE ? 10 + draw(7) : kind === PITCH_CHANGEUP ? 8 + draw(7) : kind === PITCH_SPLITTER ? 22 + draw(9) : kind === PITCH_SLIDER ? 4 + draw(4) : 0;
    const breakX = Math.trunc((sign * bx * L.bend) / 1000);
    const breakY = Math.trunc((by2 * L.bend) / 1000);
    const base = kind === PITCH_FASTBALL ? 92 : kind === PITCH_CHANGEUP ? 78 : kind === PITCH_SLIDER ? 85 : kind === PITCH_SPLITTER ? 86 : 79;
    const mph = base + Math.trunc((60 - flight) / 3) + draw(4);
    const slot = L.slot ? draw(3) === 0 ? 1 : 0 : 0;
    const tunnel = L.tunnel && i > 0 && kind !== pitches[i - 1]!.kind && draw(2) === 0 ? i - 1 : -1;
    pitches.push({ kind, flight, plateX, plateY, breakX, breakY, mph, zone: hr7InZone(plateX, plateY), slot, tunnel });
  }
  // A shift per batter: straight up (Easy), or pull, straight or oppo (Normal and Hard), deeper on Expert.
  const shift: number[] = [];
  const fielders: Hr5Fielder[][] = [];
  for (let b = 0; b < HR5_PLAN_PITCHES; b++) {
    const s = L.shift === 0 ? 0 : draw(3);
    const deep = L.shift === 2;
    shift.push(s === 0 ? (deep ? 5 : 0) : deep ? s + 2 : s);
    const lean = s === 1 ? 1 : s === 2 ? -1 : 0;
    fielders.push(
      FIELDERS.map((f) => ({
        spray: clampInt(f.spray + lean * (deep ? 110 : 80) + draw(21) - 10, -430, 430),
        feet: f.feet + (deep && f.out ? 25 : deep ? 12 : 0) + draw(9) - 4,
        half: Math.trunc(((f.out ? CATCH.outHalf : CATCH.inHalf) * L.reach) / 1000),
        depth: Math.trunc(((f.out ? CATCH.outDepth : CATCH.inDepth) * L.reach) / 1000),
        out: f.out,
      })),
    );
  }
  return { pitches, fielders, shift };
}

const scheduleCache = new WeakMap<Hr5Plan, readonly number[]>();
/**
 * homerunRev 10's release ticks: each innings' nine pitches leave the same number of ticks after the one before reached the
 * plate, spread so the last is decided at least a tick before the bell, however late the swing at it. They come from the plan alone, so nothing a player does moves
 * them: the whole room faces the same pitch on the same tick, and no pitch is ever still in the air at a bell.
 */
export function hr10Releases(plan: Hr5Plan): readonly number[] {
  const hit = scheduleCache.get(plan);
  if (hit) return hit;
  const out: number[] = [];
  for (let k = 0; k < HR10_INNINGS; k++) {
    const gap = hr10Gap(plan, k);
    let t = hr10Start(k) + HR10_WINDUP;
    for (let j = 0; j < HR10_PITCHES; j++) {
      out.push(t);
      t += plan.pitches[k * HR10_PITCHES + j]!.flight + gap;
    }
  }
  scheduleCache.set(plan, out);
  return out;
}
/** The ticks from a pitch reaching the plate to the next release in innings `k` (homerunRev 9 waited HR5_GAP from the result). */
export function hr10Gap(plan: Hr5Plan, k: number): number {
  let flights = 0;
  for (let j = 0; j < HR10_PITCHES; j++) flights += plan.pitches[k * HR10_PITCHES + j]!.flight;
  return Math.trunc((HR10_INNINGS_TICKS - HR10_WINDUP - HR10_LATEST - 1 - flights) / (HR10_PITCHES - 1));
}
/** The innings (0 to 2) under way at a tick: a break belongs to the innings before it. */
export function hr10InningsAt(tick: number): number {
  return clampInt(Math.trunc((tick - HR10_LEAD) / (HR10_INNINGS_TICKS + HR10_BREAK)), 0, HR10_INNINGS - 1);
}

/** homerunRev 7: a fair hit's line is in a lit gap when no outfielder is within HR5_CUTOFF of it (the same rule that lets
 * a ball run for its full bases), past the infield (170 ft). */
export function hr7InGap(fielders: readonly Hr5Fielder[], spray: number): boolean {
  return Math.abs(spray) <= FOUL_LINE && !fielders.some((f) => f.out && Math.abs(spray - f.spray) <= HR5_CUTOFF);
}

/* ------------------------------------------------------------------ contact */

/** The fence's depth at a spray (rev 1's park: 330 ft down the lines, 400 in centre). */
export function hr5Fence(spray: number): number {
  const a = Math.min(FOUL_LINE, Math.abs(spray));
  return 400 - Math.trunc((70 * a * a) / (FOUL_LINE * FOUL_LINE));
}

/** Carry by swing: Contact 90 + 250 × quality (at most 340 ft), Power 80 + 370 (at most 450). */
const CARRY = { contact: [90, 250], power: [80, 370] } as const;
/** Quality lost a tick past PERFECT, per swing. */
const FALL = { contact: 110, power: 180 } as const;
/** A ball outside the zone hit at all is weak contact (per mille of the quality). */
export const HR5_CHASE_Q = 520;
/** Under this quality the ball is hit on the ground (its carry cut to 40 %). */
export const HR5_GROUND_Q = 380;
/** Aim drift a tick past PERFECT (tenths of a degree; early pulls, late pushes). */
export const HR5_DRIFT = 30;
/** An outfielder within this spray of a hit's line holds it to one base less. */
export const HR5_CUTOFF = 110;

export interface Hr5Hit {
  /** The pitch's index in the plan. */
  i: number;
  out: number;
  /** The swing's tick (-1 taken), its aim and mode, and the bat's tick less the ball's arrival. */
  st: number;
  aim: number;
  m: number;
  dt: number;
  q: number;
  feet: number;
  spray: number;
  /** The tick the pitch was decided, and its release. */
  at: number;
  rel: number;
  /** The fielder who caught it or threw the runner out (-1 none). */
  c: number;
  /** Runs this pitch scored, and the bases after it (bit 0 first). */
  runs: number;
  bases: number;
  perfect: boolean;
  /** homerunRev 7: the batter's fielders (plan.fielders index), and a base hit in a lit gap. */
  fb?: number;
  gap?: boolean;
  /** homerunRev 9: the swing's strength, per mille from a smooth swipe (0) to a full one (1000). */
  sp?: number;
}

/** homerunRev 9: a swipe's strength from its speed (px a second), 0 … 1000. */
export function hr9Strength(speed: number): number {
  return clampInt(Math.trunc(((speed - HR9_TRIAL.smooth) * 1000) / (HR9_TRIAL.full - HR9_TRIAL.smooth)), 0, 1000);
}

/** A swing's result against pitch `i`, before the count and the runners. */
export function hr5Contact(plan: Hr5Plan, level: HrPlayLevel, i: number, release: number, swingTick: number, aim: number, mode: number, fb = i, strength = 0): Omit<Hr5Hit, "runs" | "bases" | "at" | "rel"> & { at: number } {
  const L = HR_LEVEL_SETTINGS[level];
  if (L.v7) return hr7Contact(plan, L, i, release, swingTick, aim, mode, fb, strength);
  const p = plan.pitches[i]!;
  const arrive = release + p.flight;
  const contact = swingTick + SWING_TICKS;
  const at = Math.max(contact, arrive);
  const dt = contact - arrive;
  const off = Math.abs(dt);
  const power = mode === HR5_MODE_POWER;
  const win = power ? L.winPower : L.winContact;
  const base = { i, st: swingTick, aim, m: mode, dt, at, c: -1 };
  if (off > win) return { ...base, out: HR5_WHIFF, q: 0, feet: 0, spray: 0, perfect: false };
  const past = Math.max(0, off - L.perfect);
  let q = 1000 - past * (power ? FALL.power : FALL.contact);
  if (!p.zone) q = Math.trunc((q * HR5_CHASE_Q) / 1000);
  const perfect = past === 0 && p.zone;
  const spray = clampInt(aim, -HR5_AIM_MAX, HR5_AIM_MAX) - Math.sign(dt) * past * HR5_DRIFT;
  const carry = power ? CARRY.power : CARRY.contact;
  let feet = carry[0] + Math.trunc((carry[1] * q) / 1000);
  if (q < HR5_GROUND_Q) feet = Math.trunc((feet * 40) / 100);
  if (Math.abs(spray) > FOUL_LINE) return { ...base, out: HR5_FOUL, q, feet: 0, spray, perfect: false };
  if (feet > hr5Fence(spray)) return { ...base, out: HR5_HOMER, q, feet, spray, perfect };
  const fielders = plan.fielders[i]!;
  const caught = fielders.findIndex((f) => Math.abs(spray - f.spray) <= f.half && Math.abs(feet - f.feet) <= f.depth);
  if (caught >= 0) return { ...base, out: HR5_OUT_CAUGHT, q, feet, spray, perfect, c: caught };
  // A single short of 170 ft; a double; a triple only off the wall (within 30 ft of it). An outfielder near the ball's
  // line holds it to one base less.
  let bases = feet < 170 ? 1 : feet < hr5Fence(spray) - 30 ? 2 : 3;
  if (feet >= 170 && fielders.some((f) => f.out && Math.abs(spray - f.spray) <= HR5_CUTOFF)) bases = Math.max(1, bases - 1);
  const out = bases === 1 ? HR5_SINGLE : bases === 2 ? HR5_DOUBLE : HR5_TRIPLE;
  return { ...base, out, q, feet, spray, perfect };
}

/** homerunRev 7's swing: rev 5's timing, carry and fielders, against the batter's shift, with the gap and the climb.
 * homerunRev 9: its window, fall-off and carry lie between Contact's and Power's by the swipe's strength (0 is exactly
 * Contact, 1000 exactly Power). */
function hr7Contact(plan: Hr5Plan, L: HrLevelSettings, i: number, release: number, swingTick: number, aim: number, mode: number, fb: number, strength: number): Omit<Hr5Hit, "runs" | "bases" | "at" | "rel"> & { at: number } {
  const p = plan.pitches[i]!;
  const arrive = release + p.flight;
  const contact = swingTick + SWING_TICKS;
  const at = Math.max(contact, arrive);
  const dt = contact - arrive;
  const off = Math.abs(dt);
  const power = L.v9 ? strength >= 500 : mode === HR5_MODE_POWER;
  /** Between a smooth swipe's figure and a full one's (homerunRev 9). */
  const mix = (smooth: number, full: number) => smooth + Math.trunc(((full - smooth) * strength) / 1000);
  const win = power ? L.winPower : L.winContact;
  const base = { i, st: swingTick, aim, m: L.v9 ? (power ? HR5_MODE_POWER : HR5_MODE_CONTACT) : mode, dt, at, c: -1, fb, gap: false, ...(L.v9 ? { sp: strength } : {}) };
  if (L.v9 ? off * 1000 > L.winContact * 1000 - (L.winContact - L.winPower) * strength : off > win) return { ...base, out: HR5_WHIFF, q: 0, feet: 0, spray: 0, perfect: false };
  const past = Math.max(0, off - L.perfect);
  let q = 1000 - past * (L.v9 ? mix(FALL.contact, FALL.power) : power ? FALL.power : FALL.contact);
  if (!p.zone) q = Math.trunc((q * HR5_CHASE_Q) / 1000);
  const perfect = past === 0 && p.zone;
  const spray = clampInt(aim, -HR5_AIM_MAX, HR5_AIM_MAX) - Math.sign(dt) * past * HR5_DRIFT;
  const carry = L.v9 ? [mix(CARRY.contact[0], CARRY.power[0]), mix(CARRY.contact[1], CARRY.power[1])] as const : power ? CARRY.power : CARRY.contact;
  let feet = carry[0] + Math.trunc((carry[1] * q) / 1000);
  if (q < HR5_GROUND_Q) feet = Math.trunc((feet * 40) / 100);
  if (Math.abs(spray) > FOUL_LINE) return { ...base, out: HR5_FOUL, q, feet: 0, spray, perfect: false };
  const fielders = plan.fielders[fb]!;
  if (L.v10 && !p.zone) {
    // homerunRev 10: a ball outside the zone, hit fair, pops up to the infielder nearest its line: chasing is an out.
    let c = -1;
    for (const [n, f] of fielders.entries()) if (!f.out && (c < 0 || Math.abs(spray - f.spray) < Math.abs(spray - fielders[c]!.spray))) c = n;
    const f = fielders[c]!;
    return { ...base, out: HR5_OUT_CAUGHT, q, feet: f.feet, spray: clampInt(spray, f.spray - f.half, f.spray + f.half), perfect, c };
  }
  const fence = hr5Fence(spray);
  if (feet > fence) {
    // Expert: the centre fielder climbs the wall for one that only just clears it within his reach.
    const cf = fielders[1]!;
    if (L.climb && feet <= fence + HR7_CLIMB_FT && Math.abs(spray - cf.spray) <= cf.half) return { ...base, out: HR5_OUT_CAUGHT, q, feet, spray, perfect, c: 1 };
    return { ...base, out: HR5_HOMER, q, feet, spray, perfect };
  }
  const caught = fielders.findIndex((f) => Math.abs(spray - f.spray) <= f.half && Math.abs(feet - f.feet) <= f.depth);
  if (caught >= 0) return { ...base, out: HR5_OUT_CAUGHT, q, feet, spray, perfect, c: caught };
  const gap = feet >= 170 && hr7InGap(fielders, spray);
  let bases = feet < 170 ? 1 : feet < fence - 30 ? 2 : 3;
  if (feet >= 170 && !gap) bases = Math.max(1, bases - 1);
  const out = bases === 1 ? HR5_SINGLE : bases === 2 ? HR5_DOUBLE : HR5_TRIPLE;
  return { ...base, out, q, feet, spray, perfect, gap };
}

/* -------------------------------------------------------------------- state */

export interface Hr5Inn {
  level: HrPlayLevel;
  /** The current pitch's index in the plan and its release tick (or the next one's). */
  i: number;
  release: number;
  /** Swing choice now, and the one locked at the release. */
  mode: number;
  pmode: number;
  /** The current pitch's swing (tick -1 none) and aim. */
  st: number;
  aim: number;
  balls: number;
  strikes: number;
  outs: number;
  /** Runners (bit 0 first, 1 second, 2 third). */
  bases: number;
  runs: number;
  /** Extra-base hits, balls taken, balls chased (swung at outside the zone), perfect swings now in a row, the best run and all of them. */
  big: number;
  eye: number;
  chased: number;
  streak: number;
  best: number;
  perfects: number;
  hits: Hr5Hit[];
  /** The tick the innings ended (third out or the clock), 0 before. */
  endAt: number;
  /** homerunRev 7: the batter (his shift's index), gap hits and perfect-contact hits. */
  b?: number;
  gaps?: number;
  phits?: number;
  /** homerunRev 8: the innings' hits and walks so far (a fielder's choice is an out, not a hit). */
  onBase?: number;
  /** homerunRev 9: the current swing's strength (per mille), and whether its swipe has been read yet. */
  sp?: number;
  rd?: number;
  /** homerunRev 10: the outs in hand paid at each bell so far (0 for an innings with no swing in it). */
  kept?: readonly number[];
}

export function hr5InitInn(level: HrPlayLevel): Hr5Inn {
  if (HR_LEVEL_SETTINGS[level].v10) return { ...hr5InitInnBase(level), release: hr10Start(0) + HR10_WINDUP, b: 0, gaps: 0, phits: 0, onBase: 0, sp: 0, rd: 0, kept: [] };
  if (HR_LEVEL_SETTINGS[level].v9) return { ...hr5InitInnBase(level), release: HR7_FIRST_RELEASE, b: 0, gaps: 0, phits: 0, onBase: 0, sp: 0, rd: 0 };
  if (HR_LEVEL_SETTINGS[level].v8) return { ...hr5InitInnBase(level), release: HR7_FIRST_RELEASE, b: 0, gaps: 0, phits: 0, onBase: 0 };
  if (HR_LEVEL_SETTINGS[level].v7) return { ...hr5InitInnBase(level), release: HR7_FIRST_RELEASE, b: 0, gaps: 0, phits: 0 };
  return hr5InitInnBase(level);
}
function hr5InitInnBase(level: HrPlayLevel): Hr5Inn {
  return { level, i: 0, release: FIRST_RELEASE, mode: HR5_MODE_CONTACT, pmode: HR5_MODE_CONTACT, st: -1, aim: 0, balls: 0, strikes: 0, outs: 0, bases: 0, runs: 0, big: 0, eye: 0, chased: 0, streak: 0, best: 0, perfects: 0, hits: [], endAt: 0 };
}

/** Advance the runners by `n` bases with the batter to base n (a runner on second scores on a single); runs and the new bases. */
export function hr5Advance(bases: number, n: number): { runs: number; bases: number } {
  let runs = 0;
  let b = 0;
  for (let base = 2; base >= 0; base--) {
    if (!(bases & (1 << base))) continue;
    const to = base + n + (n === 1 && base === 1 ? 1 : 0);
    if (to >= 3) runs += 1;
    else b |= 1 << to;
  }
  if (n >= 4) runs += 1;
  else b |= 1 << (n - 1);
  return { runs, bases: b };
}

/** A walk: the batter to first, forced runners up a base. */
function walk(bases: number): { runs: number; bases: number } {
  if (!(bases & 1)) return { runs: 0, bases: bases | 1 };
  if (!(bases & 2)) return { runs: 0, bases: bases | 3 };
  if (!(bases & 4)) return { runs: 0, bases: 7 };
  return { runs: 1, bases: 7 };
}

/** The pitch's result applied to the count, the runners and the totals. */
function settle(inn: Hr5Inn, hit: Omit<Hr5Hit, "runs" | "bases" | "rel">, tick: number, plan: Hr5Plan): Hr5Inn {
  const n: Hr5Inn = { ...inn, st: -1, aim: 0, hits: inn.hits, ...(inn.sp !== undefined ? { sp: 0, rd: 0 } : {}) };
  let runs = 0;
  let endAt = false;
  let out = hit.out;
  let c = hit.c;
  const v7 = HR_LEVEL_SETTINGS[n.level].v7 === true;
  const v8 = HR_LEVEL_SETTINGS[n.level].v8 === true;
  const v10 = HR_LEVEL_SETTINGS[n.level].v10 === true;
  /** homerunRev 10: this pitch's out was the third, or came after it. */
  let spent = false;
  const nextBatter = () => {
    n.balls = 0;
    n.strikes = 0;
    if (v7) n.b = Math.min(HR5_PLAN_PITCHES - 1, (n.b ?? 0) + 1);
  };
  const outsMax = HR_LEVEL_SETTINGS[n.level].outs ?? 3;
  const addOut = () => {
    n.outs += 1;
    nextBatter();
    if (v10 && n.outs >= HR10_OUTS) {
      n.outs = HR10_OUTS;
      spent = true;
    } else if (n.outs >= outsMax) endAt = true;
  };
  if (out === HR5_BALL) {
    n.balls += 1;
    n.eye += 1;
    if (n.balls >= 4) {
      const w = walk(n.bases);
      runs = w.runs;
      n.bases = w.bases;
      if (v8) n.onBase = (n.onBase ?? 0) + 1;
      nextBatter();
    }
  } else if (out === HR5_STRIKE_CALLED || out === HR5_WHIFF) {
    n.strikes += 1;
    if (n.strikes >= 3) addOut();
  } else if (out === HR5_FOUL) {
    if (n.strikes < 2) n.strikes += 1;
  } else if (out === HR5_OUT_CAUGHT) {
    addOut();
  } else {
    const bases = out === HR5_SINGLE ? 1 : out === HR5_DOUBLE ? 2 : out === HR5_TRIPLE ? 3 : 4;
    // A short single with a runner forced at second and an infielder near its line: the lead runner thrown out.
    if (bases === 1 && hit.feet < 120 && n.bases & 1) {
      const f = plan.fielders[hit.fb ?? hit.i]!.findIndex((x) => !x.out && Math.abs(hit.spray - x.spray) <= 2 * x.half);
      if (f >= 0) {
        out = HR5_CHOICE;
        c = f;
        // The runner from first is forced out at second; a runner on second (forced) goes to third, pushing a runner
        // on third home; a runner on third alone stays; the batter is safe at first.
        n.outs += 1;
        // A run never scores on a force for the third out.
        runs = n.outs < outsMax && n.bases & 2 && n.bases & 4 ? 1 : 0;
        n.bases = 1 | (n.bases & 2 ? 4 : n.bases & 4);
        nextBatter();
        if (v10 && n.outs >= HR10_OUTS) {
          n.outs = HR10_OUTS;
          spent = true;
        } else if (n.outs >= outsMax) endAt = true;
      }
    }
    if (out !== HR5_CHOICE) {
      const a = hr5Advance(n.bases, bases);
      runs = a.runs;
      n.bases = a.bases;
      if (bases >= 2) n.big += 1;
      if (v8) n.onBase = (n.onBase ?? 0) + 1;
      nextBatter();
    }
  }
  if (endAt || spent) n.bases = 0;
  n.runs += runs;
  // homerunRev 8: both parts full is a certain 200, so the innings ends with the play that filled them.
  // homerunRev 10 never ends early: the whole room bats to the last bell.
  if (v8 && !v10 && n.runs >= HR8_RUNS_FULL && (n.onBase ?? 0) >= HR8_ON_BASE_FULL) endAt = true;
  if (v7) {
    const based = out === HR5_SINGLE || out === HR5_DOUBLE || out === HR5_TRIPLE;
    if (based && hit.gap) n.gaps = (n.gaps ?? 0) + 1;
    if (hit.perfect && (based || out === HR5_HOMER || out === HR5_CHOICE)) n.phits = (n.phits ?? 0) + 1;
  }
  const swung = hit.st >= 0;
  if (swung && !plan.pitches[hit.i]!.zone) n.chased += 1;
  if (hit.perfect) {
    n.streak += 1;
    n.perfects += 1;
    if (n.streak > n.best) n.best = n.streak;
  } else if (swung || out === HR5_STRIKE_CALLED) n.streak = 0;
  n.hits = [...inn.hits, { ...hit, out, c, runs, bases: n.bases, at: tick, rel: inn.release }];
  n.i += 1;
  n.release = v10 ? (hr10Releases(plan)[n.i] ?? HR10_RUN_TICKS + HR5_SWING_EARLY + 1) : tick + HR5_GAP;
  if (endAt) n.endAt = tick;
  return n;
}

/** homerunRev 10's bell: the outs in hand are paid (if there was a swing), and the bases, the count and the outs start again. */
function bell(inn: Hr5Inn, tick: number): Hr5Inn {
  const kept = inn.kept ?? [];
  const swung = inn.hits.slice(kept.length * HR10_PITCHES).some((h) => h.st >= 0);
  const paid = [...kept, swung ? HR10_OUTS - inn.outs : 0];
  return { ...inn, kept: paid, balls: 0, strikes: 0, outs: 0, bases: 0, endAt: paid.length === HR10_INNINGS ? tick : 0 };
}

/** One tick of the innings (the caller has already moved `tick` on). Returns the new innings. */
export function hr5Step(inn: Hr5Inn, tick: number, seed: number, input: { k: number; a: number; b?: number } | null): { inn: Hr5Inn; acted: boolean } {
  let n = inn;
  let acted = false;
  const v10 = HR_LEVEL_SETTINGS[n.level].v10 === true;
  if (n.endAt > 0 || (!v10 && tick >= HR5_RUN_TICKS)) {
    if (n.endAt === 0) n = { ...n, endAt: tick, bases: n.bases };
    return { inn: n, acted: input !== null };
  }
  const plan = homerunInningsPlan(seed, n.level);
  // No new pitch in the clock's last HR5_END_HOLD ticks: the innings ends there (a pitch already thrown plays out), so
  // the end is always seen.
  if (!v10 && n.st < 0 && tick < n.release - HR5_SWING_EARLY && tick >= HR5_RUN_TICKS - HR5_END_HOLD) return { inn: { ...n, endAt: tick }, acted: input !== null };
  if (v10 && tick === hr10Bell(n.kept?.length ?? 0)) n = bell(n, tick);
  const v9 = HR_LEVEL_SETTINGS[n.level].v9 === true;
  const pitches = v10 ? HR10_INNINGS * HR10_PITCHES : HR5_PLAN_PITCHES;
  if (v9 && input) {
    acted = true;
    const aim = clampInt(Math.trunc(input.a), -HR5_AIM_MAX, HR5_AIM_MAX);
    if (input.k === HR9_INPUT_START && n.st < 0 && tick >= n.release - HR5_SWING_EARLY && n.i < pitches) n = { ...n, st: tick, aim, sp: 0, rd: 0 };
    // The swipe is read once, before the bat reaches the plate; anything later belongs to no swing.
    else if (input.k === HR9_INPUT_SWING && n.st >= 0 && !n.rd && tick < n.st + SWING_TICKS) n = { ...n, aim, sp: hr9Strength(Math.trunc(input.b ?? 0)), rd: 1 };
  }
  if (!v9 && input && input.k === HR5_INPUT_MODE) {
    acted = true;
    n = { ...n, mode: input.a === HR5_MODE_POWER ? HR5_MODE_POWER : HR5_MODE_CONTACT };
  }
  if (tick === n.release) n = { ...n, pmode: n.mode };
  if (!v9 && input && input.k === HR5_INPUT_SWING) {
    acted = true;
    if (n.st < 0 && tick >= n.release - HR5_SWING_EARLY && n.i < HR5_PLAN_PITCHES) n = { ...n, st: tick, aim: clampInt(Math.trunc(input.a), -HR5_AIM_MAX, HR5_AIM_MAX) };
  }
  if (n.i >= pitches) return { inn: n, acted };
  const p = plan.pitches[n.i]!;
  const arrive = n.release + p.flight;
  if (n.st >= 0) {
    const hit = hr5Contact(plan, n.level, n.i, n.release, n.st, n.aim, n.pmode, n.b ?? n.i, n.sp ?? 0);
    if (tick >= hit.at) n = settle(n, hit, tick, plan);
  } else if (tick >= arrive + TAKE_TICKS) {
    const taken = { i: n.i, st: -1, aim: 0, m: n.pmode, dt: 0, q: 0, feet: 0, spray: 0, c: -1, perfect: false, at: tick, out: p.zone ? HR5_STRIKE_CALLED : HR5_BALL, ...(n.b !== undefined ? { fb: n.b, gap: false } : {}), ...(v9 ? { sp: 0 } : {}) };
    n = settle(n, taken, tick, plan);
  }
  return { inn: n, acted };
}

/** The arrival tick of the pitch being faced (display). */
export function hr5Arrive(inn: Hr5Inn, seed: number): number {
  const p = homerunInningsPlan(seed, inn.level).pitches[inn.i];
  return p ? inn.release + p.flight : -1;
}

/* ------------------------------------------------------------------ display */

/** A runner's move on a decided pitch (display): from and to on the base path (0 home, 1 first … 4 home again), out = thrown out. */
export interface Hr5Move {
  from: number;
  to: number;
  out: boolean;
  batter: boolean;
}

/** The bases before pitch `n` of the innings (display). */
export function hr5BasesBefore(inn: Pick<Hr5Inn, "hits"> & Partial<Pick<Hr5Inn, "kept">>, n: number): number {
  // homerunRev 10: an innings starts with the bases empty.
  if (inn.kept && n % HR10_PITCHES === 0) return 0;
  for (let k = n - 1; k >= 0; k--) {
    const h = inn.hits[k]!;
    // A pitch that ended the innings clears the bases.
    return h.bases;
  }
  return 0;
}

/** How each runner (and the batter) moved on a decided pitch, from the rules above (display only; never read by the sim). */
export function hr5Moves(before: number, hit: Pick<Hr5Hit, "out">): Hr5Move[] {
  const moves: Hr5Move[] = [];
  const on = [0, 1, 2].filter((b) => before & (1 << b));
  const out = hit.out;
  const n = out === HR5_SINGLE ? 1 : out === HR5_DOUBLE ? 2 : out === HR5_TRIPLE ? 3 : out === HR5_HOMER ? 4 : 0;
  if (n > 0) {
    for (const b of on) moves.push({ from: b + 1, to: Math.min(4, b + 1 + n + (n === 1 && b === 1 ? 1 : 0)), out: false, batter: false });
    moves.push({ from: 0, to: n, out: false, batter: true });
  } else if (out === HR5_CHOICE) {
    for (const b of on) {
      if (b === 0) moves.push({ from: 1, to: 2, out: true, batter: false });
      else if (b === 1) moves.push({ from: 2, to: 3, out: false, batter: false });
      else moves.push({ from: 3, to: before & 2 ? 4 : 3, out: false, batter: false });
    }
    moves.push({ from: 0, to: 1, out: false, batter: true });
  } else {
    for (const b of on) moves.push({ from: b + 1, to: b + 1, out: false, batter: false });
  }
  return moves;
}

/* ------------------------------------------------------------------ scoring */

/** Good eye's count: balls taken less balls chased (never below 0). */
export function hr5EyeCount(inn: Pick<Hr5Inn, "eye" | "chased">): number {
  return Math.max(0, inn.eye - inn.chased);
}

/**
 * Runs 100 (a straight line, full at HR5_RUNS_FULL), home runs 40 (4 each), perfect streak 40 (4 for each swing in the
 * longest run of perfect swings) and good eye 20 (4 for each ball taken beyond the balls chased).
 */
export const HR5_RUNS_MAX = 100;
export const HR5_RUNS_FULL = 18;
export const HR5_HOMER_EACH = 4;
export const HR5_HOMERS_MAX = 40;
export const HR5_STREAK_EACH = 4;
export const HR5_STREAK_MAX = 40;
export const HR5_EYE_EACH = 4;
export const HR5_EYE_MAX = 20;

/** homerunRev 7's parts (design.md "Scoring"): Runs 100 (a straight line, full at 10), Home runs 30 (10 each, up to 3),
 * Gap hits 30 (6 each, up to 5), Good eye 20 (4 a ball taken, up to 5), Perfect contact 20 (5 a perfect-tick hit, up to 4). */
export const HR7_RUNS_MAX = 100;
export const HR7_RUNS_FULL = 10;
export const HR7_HOMER_EACH = 10;
export const HR7_HOMERS_MAX = 30;
export const HR7_GAP_EACH = 6;
export const HR7_GAPS_MAX = 30;
export const HR7_EYE_EACH = 4;
export const HR7_EYE_MAX = 20;
export const HR7_PERFECT_EACH = 5;
export const HR7_PERFECT_MAX = 20;

/** homerunRev 8's parts (docs/gameplay/games/homerun.md "Scoring"): Runs 150 (15 each, up to 10) and Hits and walks 50
 * (5 each, up to 10): a grand slam is up to 65. No home run, gap, perfect or leave bonus. */
export const HR8_RUN_EACH = 15;
export const HR8_RUNS_FULL = 10;
export const HR8_RUNS_MAX = HR8_RUN_EACH * HR8_RUNS_FULL;
export const HR8_ON_BASE_EACH = 5;
export const HR8_ON_BASE_FULL = 10;
export const HR8_ON_BASE_MAX = HR8_ON_BASE_EACH * HR8_ON_BASE_FULL;

/** homerunRev 10's parts (docs/gameplay/games/homerun.md "Scoring"), all Trial: Runs, Hits and walks, and Outs left (each out
 * still in hand at each of the three bells). */
export const HR10_RUN_EACH = 10;
export const HR10_RUNS_FULL = 11;
export const HR10_RUNS_MAX = HR10_RUN_EACH * HR10_RUNS_FULL;
export const HR10_ON_BASE_EACH = 3;
export const HR10_ON_BASE_FULL = 15;
export const HR10_ON_BASE_MAX = HR10_ON_BASE_EACH * HR10_ON_BASE_FULL;
export const HR10_OUT_EACH = 5;
export const HR10_OUTS_MAX = HR10_OUT_EACH * HR10_OUTS * HR10_INNINGS;
/** The outs in hand paid so far. */
export const hr10Kept = (inn: Pick<Hr5Inn, "kept">): number => (inn.kept ?? []).reduce((t, n) => t + n, 0);
