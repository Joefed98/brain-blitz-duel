/**
 * Hundred Metres (Speed, Dec 2026, sprintRev 1; the first half: written, unregistered), shared rules: phone and server
 * read this file. Pure, integers only.
 *
 * A 100 m hurdles race. Tap the left and right thumbs in turn to run; a steady rhythm is faster than mashing; tapping out
 * of rhythm (the same thumb twice, a step far quicker or slower than the one before, or mashing) makes the runner
 * stumble; hurdles need a swipe up in the take-off window before each one, or the runner clatters through it. A race
 * lasts about twelve seconds.
 *
 * The answer is the raw input log, "run1:L1234,R1390,J2001" (L / R a thumb, J a jump, each at its round-clock ms); the
 * server walks it through `replaySprint` against the stored race and works out the time, the distance, every stumble
 * and every hurdle itself. The phone never sends a time or a score; it runs the same replay for its live picture.
 *
 * The runner, every SPRINT_TICK_MS (a 10 ms grid; an input acts on the grid step it falls in):
 *  - position in hundredths of a millimetre, speed in mm/s; each tick moves the runner speed ÷ 100 mm·100;
 *  - a valid step (the other thumb from the last step, not in the air) of gap g ms since the last step aims the speed
 *    at `sprintStepTarget(g)` (full in the steady band SPRINT_BAND_LO–SPRINT_BAND_HI ms, less for mashing below it,
 *    fewer strides above it) and moves the speed SPRINT_STEP_GAIN % of the way there;
 *  - a stumble keeps SPRINT_STUMBLE_KEEP % of the speed, resets the rhythm, and steps in the next SPRINT_STUMBLE_MS
 *    count for nothing (finding their feet);
 *  - with no step for SPRINT_STALL_MS the runner slows, SPRINT_STALL_DECAY % a tick;
 *  - a jump inside a hurdle's take-off window clears it (in the air SPRINT_AIR_MS, speed held, steps ignored); any
 *    other jump is mistimed (SPRINT_JUMP_MISS_KEEP % of the speed, still in the air); reaching a hurdle not cleared
 *    knocks it (SPRINT_KNOCK_KEEP % of the speed);
 *  - a dip (a swipe down, D) inside the last SPRINT_DIP_ZONE_MM takes up to SPRINT_DIP_MAX_MS off the race time:
 *    the whole of it within SPRINT_DIP_BEST_MM of the line, falling off evenly to 0 at SPRINT_DIP_ZONE_MM
 *    (`sprintDipSaving`). One dip per race: the first counts; a dip earlier than SPRINT_DIP_ZONE_MM, or any later
 *    dip, earns nothing and costs speed like a stumble (SPRINT_STUMBLE_KEEP %, the rhythm reset and
 *    SPRINT_STUMBLE_MS to find their feet; counted as a bad dip, not a stumble). The dip only counts through the
 *    race time. Like a step, a dip in the air or while finding their feet does nothing.
 */
import { SPRINT_LEVELS, SPRINT_STRIDE_LEVELS, type SprintLevel } from "./sprintLevels";

export const SPRINT_REV = 1;
/**
 * The agreed gameplay (22 Dec 2026, docs/gameplay/games/sprint.md): the same race, with
 *  - a knocked hurdle starting a fresh rhythm, so the impact is never also an off-beat step;
 *  - the clean-run points lost to rhythm stumbles and mistimed dips (a missed jump costs its hurdle's share only);
 *  - the unfinished credit counted on the distance run.
 */
export const SPRINT_REV_AGREED = 2;
export const SPRINT_STRIDE_REV = 3;
export const SPRINT_SET_MS = 850;

export function sprintStride(puzzle: Pick<SprintPuzzleData, "sprintRev">): boolean {
  return (puzzle.sprintRev ?? 1) >= SPRINT_STRIDE_REV;
}

/** The agreed rules (sprintRev 2 on). */
export function sprintAgreed(puzzle: Pick<SprintPuzzleData, "sprintRev">): boolean {
  return (puzzle.sprintRev ?? 1) >= SPRINT_REV_AGREED;
}

/** What the clean-run points are docked for: stumbles and mistimed dips (sprintRev 1: stumbles and mistimed jumps). */
export function sprintSlips(
  puzzle: Pick<SprintPuzzleData, "sprintRev">,
  r: { stumbles: number; mistimed: number; badDips: number },
): number {
  return r.stumbles + (sprintAgreed(puzzle) ? r.badDips : r.mistimed);
}

/** The race: 100 m, in millimetres. */
export const SPRINT_DISTANCE_MM = 100_000;
/** Ten hurdles: the first 13 m from the start, then every 8.5 m (the last 10.5 m before the line). */
export const SPRINT_FIRST_HURDLE_MM = 13_000;
export const SPRINT_HURDLE_GAP_MM = 8_500;

/** The round clock, and the starter's GO on it ("On your marks… Set…" before it). */
export const SPRINT_TIME_MS = 25_000;
export const SPRINT_GO_MS = 3_000;
/** The simulation grid. */
export const SPRINT_TICK_MS = 10;

/** Top speed (mm/s), reached only in the steady band. */
export const SPRINT_VMAX = 10_000;
/** The steady band: a step every 130–180 ms is the fastest. */
export const SPRINT_BAND_LO = 130;
export const SPRINT_BAND_HI = 180;
/** A step quicker than this is mashing: no stride at all, and a stumble. */
export const SPRINT_MASH_MS = 80;
/** A fresh start (the first step after GO, a landing or a stumble) has no gap to judge: it aims at this speed. */
export const SPRINT_FRESH_TARGET = 5_000;
/** How far a valid step moves the speed toward its target, per cent. */
export const SPRINT_STEP_GAIN = 30;
/** Gaps longer than this are not judged against the step before (a restart after a pause is never a stumble). */
export const SPRINT_RHYTHM_MAX_MS = 400;
export const SPRINT_STUMBLE_KEEP = 45;
/** After a stumble the runner finds their feet for this long: steps in it count for nothing. */
export const SPRINT_STUMBLE_MS = 350;
export const SPRINT_STALL_MS = 350;
export const SPRINT_STALL_DECAY = 3;
export const SPRINT_AIR_MS = 320;
/** The dip at the line: the zone it counts in, where it is worth the whole saving, and the saving (ms). */
export const SPRINT_DIP_ZONE_MM = 3_000;
export const SPRINT_DIP_BEST_MM = 1_000;
export const SPRINT_DIP_MAX_MS = 500;
export const SPRINT_JUMP_MISS_KEEP = 70;
export const SPRINT_KNOCK_KEEP = 35;
/** The most inputs the server reads. */
export const SPRINT_LOG_MAX = 1_000;

export interface SprintPuzzleData {
  type: "sprint";
  /** 1: first rules. 2: agreed gameplay. 3: faster Set, flick or plant, level and speed retune. */
  sprintRev?: number;
  timeLimitMs?: number;
  /** The round-clock ms of the starter's GO. */
  goMs: number;
  /** Each hurdle's distance from the start, mm, in order. */
  hurdles: number[];
  /** The level's numbers, copied at the deal (a later retune never changes a stored race). */
  zoneFarMm: number;
  zoneNearMm: number;
  rhythmTolPct: number;
  speedFullMs: number;
  speedZeroMs: number;
  /** Absent: Normal. */
  level?: "easy" | "hard" | "expert";
}

export function isSprintPuzzle(puzzle: unknown): puzzle is SprintPuzzleData {
  const p = puzzle as Partial<SprintPuzzleData> | null | undefined;
  return !!p && p.type === "sprint" && Array.isArray(p.hurdles) && typeof p.goMs === "number";
}

/** The stored puzzle as a race, or null (reads cleanly before Hundred Metres joins the PuzzleData union). */
export function sprintDealOf(puzzle: unknown): SprintPuzzleData | null {
  return isSprintPuzzle(puzzle) ? (puzzle as SprintPuzzleData) : null;
}

export function sprintTimeLimitMs(puzzle: Pick<SprintPuzzleData, "timeLimitMs">): number {
  return typeof puzzle.timeLimitMs === "number" && puzzle.timeLimitMs > 0
    ? puzzle.timeLimitMs
    : SPRINT_TIME_MS;
}

/** The level's row (for display text); the replay itself reads the stored copy. */
export function sprintLevelRow(puzzle: Pick<SprintPuzzleData, "level" | "sprintRev">): SprintLevel {
  return (sprintStride(puzzle) ? SPRINT_STRIDE_LEVELS : SPRINT_LEVELS)[puzzle.level ?? "normal"];
}

/* ================================ The log ================================ */

export type SprintInputKind = "L" | "R" | "J" | "D";
export interface SprintInput {
  k: SprintInputKind;
  t: number;
}

export function encodeSprintLog(inputs: readonly SprintInput[]): string {
  return `run1:${inputs.map((i) => `${i.k}${Math.max(0, Math.round(i.t))}`).join(",")}`;
}

export interface SprintLogDiag {
  received: number;
  /** Inputs moved up to the one before (out of order). */
  clamped: number;
  /** Inputs dropped: unreadable, before the round, after `latestMs`, or beyond the cap. */
  dropped: number;
  first: string | null;
}

const ITEM = /^([LRJD])(\d{1,7})$/;

/** Reads a log the way tapLog.ts reads one: repaired and every repair counted, never trusted. */
export function decodeSprintLog(
  answer: string,
  latestMs: number,
): { inputs: SprintInput[]; diag: SprintLogDiag } {
  const diag: SprintLogDiag = { received: 0, clamped: 0, dropped: 0, first: null };
  const inputs: SprintInput[] = [];
  const text = String(answer ?? "");
  if (!text.startsWith("run1:")) return { inputs, diag };
  const items = text
    .slice(5)
    .split(",")
    .filter((s) => s.length > 0);
  diag.received = items.length;
  let last = 0;
  items.forEach((item, index) => {
    const note = (why: string) => {
      if (!diag.first) diag.first = `${index}: ${why}`;
    };
    if (index >= SPRINT_LOG_MAX) {
      diag.dropped++;
      note("beyond the cap");
      return;
    }
    const m = ITEM.exec(item);
    if (!m) {
      diag.dropped++;
      note("unreadable");
      return;
    }
    let t = Number(m[2]);
    if (t > latestMs) {
      diag.dropped++;
      note("after the round");
      return;
    }
    if (t < last) {
      diag.clamped++;
      note("out of order");
      t = last;
    }
    last = t;
    inputs.push({ k: m[1] as SprintInputKind, t });
  });
  return { inputs, diag };
}

/* ================================ The race ================================ */

/** The speed a step of gap `g` ms aims at (mm/s). */
export function sprintStepTarget(g: number): number {
  if (g <= SPRINT_MASH_MS) return 0;
  if (g < SPRINT_BAND_LO)
    return Math.floor((SPRINT_VMAX * (g - SPRINT_MASH_MS)) / (SPRINT_BAND_LO - SPRINT_MASH_MS));
  if (g <= SPRINT_BAND_HI) return SPRINT_VMAX;
  return Math.floor((SPRINT_VMAX * SPRINT_BAND_HI) / g);
}

export type SprintStepOutcome =
  | "step"
  | "stumble"
  | "down"
  | "jump"
  | "mistimed"
  | "dip"
  | "badDip"
  | "air"
  | "early"
  | "ignored";

/** What a dip `remainingMm` from the line takes off the race time (ms): 0 outside the zone. */
export function sprintDipSaving(remainingMm: number): number {
  if (remainingMm > SPRINT_DIP_ZONE_MM || remainingMm < 0) return 0;
  if (remainingMm <= SPRINT_DIP_BEST_MM) return SPRINT_DIP_MAX_MS;
  return Math.floor(
    (SPRINT_DIP_MAX_MS * (SPRINT_DIP_ZONE_MM - remainingMm)) /
      (SPRINT_DIP_ZONE_MM - SPRINT_DIP_BEST_MM),
  );
}

export interface SprintFrame {
  /** Round-clock ms. */
  t: number;
  /** Distance, mm. */
  pos: number;
  /** Speed, mm/s. */
  v: number;
  /** In the air until this round-clock ms (0: on the ground). */
  airUntil: number;
  /** The last stumble's round-clock ms (display). */
  stumbleAt: number;
  /** Revision 3's next-foot indicator. Either is valid when this is null. */
  nextFoot?: "L" | "R" | null;
}

export interface SprintReplay {
  /** Race time (ms from GO to the line), or null when the runner didn't finish. */
  raceMs: number | null;
  /** Distance reached (mm, at most 100 m). */
  distanceMm: number;
  /**
   * Distance covered in rhythm (mm): what the unfinished credit counts. A stretch of running (from a fresh start, a
   * landing from a clean jump, or the last step) is held pending and counts once a step lands in rhythm (alternate
   * thumbs, its gap judged against the step before and inside the level's tolerance); a stumble drops what was
   * pending, and coasting with no step for SPRINT_RHYTHM_MAX_MS counts nothing. Mashing one pad never lands a step in
   * rhythm, so it counts nothing at all.
   */
  rhythmMm: number;
  stumbles: number;
  /** Jumps made outside every take-off window. */
  mistimed: number;
  /** Hurdles knocked (not cleared). */
  knocks: number;
  /** The race's dip: how far from the line it came (mm) and what it took off the time (ms); null with none. */
  dip: { atMm: number; savedMs: number } | null;
  /** Dips that cost speed: one before the zone, or any after the first. */
  badDips: number;
  /** Hurdles cleared, and per hurdle: true cleared, false knocked, null not yet reached. */
  cleared: number;
  hurdles: (boolean | null)[];
  /** Valid steps, and inputs before GO (ignored). */
  steps: number;
  early: number;
  /** Top speed reached, mm/s. */
  topSpeed: number;
  /** The race time at each 10 m (null: not reached). */
  splits: (number | null)[];
  /** What each input did, in log order. */
  outcomes: SprintStepOutcome[];
  /** Display only on revision 3. Hurdle index (-1 for a mistimed jump)
   * and the exact ground position in mm at which it was judged. */
  takeoffs?: [number, number][];
  /**
   * Display only (the reveal's picture; never read by the score): the race as stretches [fromMm, toMm, 1 in rhythm / 0
   * off the beat], in order, joined where the kind repeats. A stretch counts as in rhythm once the replay credits it
   * (rhythmMm), so the green adds up to rhythmMm.
   */
  trail: [number, number, 0 | 1][];
  /** Display only: where each stumble, mistimed jump and bad dip came (mm from the start), in order. */
  slipsMm: number[];
  /** The runner at the end of the walk. */
  end: SprintFrame;
}

/**
 * Walks an input log against the race up to round-clock `upTo` (the phone's live picture; the server walks to the
 * round's end). Inputs must be in time order (decodeSprintLog's output, or the phone's own log).
 */
export function replaySprint(
  puzzle: SprintPuzzleData,
  inputs: readonly SprintInput[],
  upTo = sprintTimeLimitMs(puzzle),
): SprintReplay {
  const limit = Math.min(upTo, sprintTimeLimitMs(puzzle));
  const agreed = sprintAgreed(puzzle);
  const hurdleState: (boolean | null)[] = puzzle.hurdles.map(() => null);
  const outcomes: SprintStepOutcome[] = inputs.map(() => "ignored");
  const takeoffs: SprintReplay["takeoffs"] = sprintStride(puzzle) ? [] : undefined;
  const splits: (number | null)[] = Array.from({ length: 10 }, () => null);
  let pos100 = 0;
  let v = 0;
  let lastSide: SprintInputKind | null = null;
  let lastStepT = -1;
  let prevGap = -1;
  let groundFrom = puzzle.goMs;
  let airUntil = 0;
  let stumbleAt = -1_000_000;
  let stumbles = 0;
  let mistimed = 0;
  let knocks = 0;
  let dip: { atMm: number; savedMs: number } | null = null;
  let dipped = false;
  let dipSaved = 0;
  let badDips = 0;
  let steps = 0;
  let early = 0;
  let topSpeed = 0;
  let finishT: number | null = null;
  let next = 0;
  // Rhythm distance (in 1/100 mm, as pos100): confirmed, and pending until the next step in rhythm.
  let rhythm100 = 0;
  let pending100 = 0;
  let inRhythm = false;
  let accruing = false;
  const goal = SPRINT_DISTANCE_MM * 100;
  // Display only: the trail (observes the rhythm credit above, never feeds it). A stretch the replay holds pending is
  // drawn tentatively (2) until a step in rhythm credits it (1) or a stumble drops it (0).
  const trail: [number, number, 0 | 1 | 2][] = [];
  const slipsMm: number[] = [];
  let shown = 0;
  const mark = (to: number, kind: 0 | 1 | 2) => {
    const from = shown;
    if (to <= from) return;
    const last = trail[trail.length - 1];
    if (last && last[2] === kind && last[1] === from) last[1] = to;
    else trail.push([from, to, kind]);
    shown = to;
  };
  const settle = (kind: 0 | 1) => {
    for (const seg of trail) if (seg[2] === 2) seg[2] = kind;
  };
  const posMm = () => Math.min(SPRINT_DISTANCE_MM, Math.floor(pos100 / 100));
  const dropPending = () => settle(0);

  const applyInput = (i: number, t: number) => {
    const input = inputs[i]!;
    if (t < puzzle.goMs) {
      outcomes[i] = "early";
      early++;
      return;
    }
    if (finishT !== null) return;
    if (t < airUntil) {
      outcomes[i] = "air";
      return;
    }
    if (t < stumbleAt + SPRINT_STUMBLE_MS && input.k !== "J") {
      outcomes[i] = "down";
      return;
    }
    if (input.k === "D") {
      const remaining = SPRINT_DISTANCE_MM - Math.floor(pos100 / 100);
      const first = !dipped;
      dipped = true;
      if (first && remaining <= SPRINT_DIP_ZONE_MM) {
        dipSaved = sprintDipSaving(remaining);
        dip = { atMm: remaining, savedMs: dipSaved };
        outcomes[i] = "dip";
        return;
      }
      // Too early, or a second dip: a lurch, as a stumble costs (not counted as one).
      badDips++;
      dropPending();
      slipsMm.push(posMm());
      stumbleAt = t;
      v = Math.floor((v * SPRINT_STUMBLE_KEEP) / 100);
      pending100 = 0;
      inRhythm = false;
      accruing = true;
      lastSide = null;
      lastStepT = -1;
      prevGap = -1;
      outcomes[i] = "badDip";
      return;
    }
    const pos = Math.floor(pos100 / 100);
    if (input.k === "J") {
      const k = puzzle.hurdles.findIndex(
        (h, j) =>
          hurdleState[j] === null && pos >= h - puzzle.zoneFarMm && pos <= h - puzzle.zoneNearMm,
      );
      takeoffs?.push([k, pos]);
      airUntil = t + SPRINT_AIR_MS;
      inRhythm = false;
      if (k >= 0) {
        hurdleState[k] = true;
        outcomes[i] = "jump";
        accruing = true;
      } else {
        mistimed++;
        slipsMm.push(posMm());
        accruing = true;
        v = Math.floor((v * SPRINT_JUMP_MISS_KEEP) / 100);
        outcomes[i] = "mistimed";
      }
      // Landing starts a fresh rhythm: any thumb, no gap judged.
      lastSide = null;
      prevGap = -1;
      lastStepT = -1;
      groundFrom = airUntil;
      return;
    }
    const stumble = () => {
      stumbles++;
      dropPending();
      slipsMm.push(posMm());
      stumbleAt = t;
      v = Math.floor((v * SPRINT_STUMBLE_KEEP) / 100);
      pending100 = 0;
      inRhythm = false;
      accruing = true;
      // Finding their feet: the next step may be either thumb, and its gap is not judged.
      lastSide = null;
      lastStepT = -1;
      prevGap = -1;
      outcomes[i] = "stumble";
    };
    if (lastSide === input.k) return stumble();
    const gap = lastStepT >= 0 ? t - lastStepT : -1;
    if (gap >= 0 && gap < SPRINT_MASH_MS) return stumble();
    if (
      gap >= 0 &&
      prevGap >= 0 &&
      gap <= SPRINT_RHYTHM_MAX_MS &&
      Math.abs(gap - prevGap) * 100 > puzzle.rhythmTolPct * prevGap
    )
      return stumble();
    // A valid step. A fresh start (the first after GO, a landing or a stumble) has no gap to judge: it aims at
    // SPRINT_FRESH_TARGET, or holds the speed already there.
    const target = gap >= 0 ? sprintStepTarget(gap) : Math.max(v, SPRINT_FRESH_TARGET);
    v += Math.trunc(((target - v) * SPRINT_STEP_GAIN) / 100);
    if (v < 0) v = 0;
    steps++;
    if (gap >= 0 && prevGap >= 0 && gap <= SPRINT_RHYTHM_MAX_MS) {
      // A step in rhythm: what was pending counts.
      settle(1);
      rhythm100 += pending100;
      pending100 = 0;
      inRhythm = true;
    } else {
      inRhythm = false;
      accruing = true;
    }
    lastSide = input.k;
    prevGap = gap >= 0 && gap <= SPRINT_RHYTHM_MAX_MS ? gap : -1;
    lastStepT = t;
    outcomes[i] = "step";
  };

  // Inputs before GO are only counted.
  while (next < inputs.length && inputs[next]!.t < puzzle.goMs) {
    if (inputs[next]!.t <= limit) applyInput(next, inputs[next]!.t);
    next++;
  }
  for (let t = puzzle.goMs; t < limit && finishT === null; t += SPRINT_TICK_MS) {
    while (
      next < inputs.length &&
      inputs[next]!.t < t + SPRINT_TICK_MS &&
      inputs[next]!.t <= limit
    ) {
      applyInput(next, inputs[next]!.t);
      next++;
    }
    // Slowing with no step (never in the air).
    const sinceStep = t - Math.max(lastStepT, groundFrom, stumbleAt);
    if (t >= airUntil && sinceStep > SPRINT_STALL_MS)
      v -= Math.ceil((v * SPRINT_STALL_DECAY) / 100);
    if (v > topSpeed) topSpeed = v;
    const before = pos100;
    pos100 += v;
    const moved = Math.min(pos100, goal) - Math.min(before, goal);
    const coasting =
      t >= airUntil && t - Math.max(lastStepT, groundFrom, stumbleAt) > SPRINT_RHYTHM_MAX_MS;
    if (!coasting && moved > 0) {
      if (inRhythm) rhythm100 += moved;
      else if (accruing) pending100 += moved;
    }
    // The trail: in rhythm extends green; pending waits for its verdict; anything else (coasting, not yet running in
    // rhythm) is off the beat.
    if (moved > 0) mark(posMm(), !coasting && inRhythm ? 1 : !coasting && accruing ? 2 : 0);
    // Splits and hurdles passed this tick.
    for (let s = 0; s < 10; s++) {
      const mark = (s + 1) * 10_000 * 100;
      if (splits[s] === null && before < mark && pos100 >= mark && v > 0)
        splits[s] = t - puzzle.goMs + Math.ceil(((mark - before) * SPRINT_TICK_MS) / v);
    }
    for (let k = 0; k < puzzle.hurdles.length; k++) {
      const h = puzzle.hurdles[k]! * 100;
      if (hurdleState[k] === null && before < h && pos100 >= h) {
        hurdleState[k] = false;
        knocks++;
        v = Math.floor((v * SPRINT_KNOCK_KEEP) / 100);
        if (agreed && t >= airUntil) {
          // The impact costs the hurdle and the speed; the next step may be either thumb, its gap not judged.
          inRhythm = false;
          accruing = true;
          lastSide = null;
          lastStepT = -1;
          prevGap = -1;
          groundFrom = t;
        }
      }
    }
    if (pos100 >= goal) {
      finishT = (splits[9] ?? t + SPRINT_TICK_MS - puzzle.goMs) - dipSaved;
      pos100 = goal;
    }
  }
  // Anything left in the log past the line or the clock counts for nothing (its outcome stays "ignored").
  const cleared = hurdleState.filter((h) => h === true).length;
  return {
    raceMs: finishT,
    distanceMm: Math.min(SPRINT_DISTANCE_MM, Math.floor(pos100 / 100)),
    rhythmMm: Math.min(SPRINT_DISTANCE_MM, Math.floor(rhythm100 / 100)),
    stumbles,
    mistimed,
    knocks,
    dip,
    badDips,
    cleared,
    hurdles: hurdleState,
    steps,
    early,
    topSpeed,
    splits,
    outcomes,
    ...(takeoffs ? { takeoffs } : {}),
    trail: (dropPending(), mark(posMm(), 0), joinTrail(trail)),
    slipsMm,
    end: {
      t: limit,
      pos: Math.min(SPRINT_DISTANCE_MM, Math.floor(pos100 / 100)),
      v,
      airUntil,
      stumbleAt,
      ...(sprintStride(puzzle)
        ? { nextFoot: lastSide === "L" ? ("R" as const) : lastSide === "R" ? ("L" as const) : null }
        : {}),
    },
  };
}

/** The trail with its settled stretches joined where the kind repeats. */
function joinTrail(trail: readonly [number, number, 0 | 1 | 2][]): [number, number, 0 | 1][] {
  const out: [number, number, 0 | 1][] = [];
  for (const [a, b, k] of trail) {
    const kind: 0 | 1 = k === 1 ? 1 : 0;
    const last = out[out.length - 1];
    if (last && last[2] === kind && last[1] === a) last[1] = b;
    else out.push([a, b, kind]);
  }
  return out;
}

export type SprintLegKind = "rhythm" | "off" | "stumble" | "dip";

/**
 * Display only (the reveal's 10 m bars): how each 10 m was run, from the replay: the dip's 10 m "dip", one with a
 * stumble, mistimed jump, bad dip or knocked hurdle "stumble", one with 5 m or more off the beat "off", else "rhythm";
 * null where the runner never reached its end.
 */
export function sprintLegs(
  puzzle: Pick<SprintPuzzleData, "hurdles">,
  r: Pick<SprintReplay, "trail" | "slipsMm" | "hurdles" | "dip" | "splits">,
): (SprintLegKind | null)[] {
  const knocks = puzzle.hurdles.filter((_, k) => r.hurdles[k] === false);
  const dipLeg = r.dip ? Math.min(9, Math.floor((SPRINT_DISTANCE_MM - r.dip.atMm) / 10_000)) : -1;
  return r.splits.map((split, i) => {
    if (split === null) return null;
    const lo = i * 10_000;
    const hi = lo + 10_000;
    if (i === dipLeg) return "dip";
    if (r.slipsMm.some((m) => m >= lo && m < hi) || knocks.some((m) => m >= lo && m < hi))
      return "stumble";
    const off = r.trail.reduce(
      (t, [a, b, good]) => t + (good ? 0 : Math.max(0, Math.min(b, hi) - Math.max(a, lo))),
      0,
    );
    return off >= 5_000 ? "off" : "rhythm";
  });
}

/** The structural rules a race keeps (the deal, the check and the reveal rely on them). */
export function sprintDealProblems(puzzle: SprintPuzzleData): string[] {
  const out: string[] = [];
  if (!(puzzle.goMs > 0 && puzzle.goMs < sprintTimeLimitMs(puzzle)))
    out.push("GO outside the clock");
  let last = 0;
  for (const h of puzzle.hurdles) {
    if (!(h > last + puzzle.zoneFarMm)) out.push(`hurdle at ${h} mm too close to the one before`);
    if (!(h < SPRINT_DISTANCE_MM)) out.push(`hurdle at ${h} mm past the line`);
    last = h;
  }
  if (!(puzzle.zoneFarMm > puzzle.zoneNearMm && puzzle.zoneNearMm > 0)) out.push("take-off window");
  if (!(puzzle.speedZeroMs > puzzle.speedFullMs)) out.push("speed line");
  return out;
}
