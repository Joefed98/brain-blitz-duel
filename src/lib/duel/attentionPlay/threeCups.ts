/**
 * Three Cups `cupsRev 2` (docs/gameplay/games/cups.md): all twelve shuffles are always played, a wrong or missed pick
 * costs only its own shuffle, and speed is the time taken to decide after the cups stop, never the animation. A fake
 * now moves exactly as a real swap does until it turns, then both cups go back in plain sight, and no cup crosses more
 * of the table than an eye (or a 30 fps phone) can follow. The pacing, the log and the replay are cups.ts's own.
 * Shared by phone and server, pure.
 */
import type { Level } from "@/lib/levels/levels";
import { puzzlesALive } from "../puzzlesA";
import { CUPS_HEAT, CUPS_HEAT_NEED, CUPS_HEATS, cupsHeatLine, type CupsHeat } from "./cupsHeats";
import { CUPS_PICK_MS, type CupsPuzzleData, type CupsReplay, type CupsRound } from "../cups";
import { CUPS_LEVELS } from "../cupsLevels";
import { puzzleScoreList } from "../scoreList";
import { cleanPoints, speedPoints, standardFinish, standardUnfinished, type StandardScore } from "../standard/shape";

export const CUPS_REV_PLAY = 2;

/** What a stored round is graded on (the misses a finish allows are the puzzle's own `allowedErrors`). */
export interface CupsPlayRules {
  /** Speed is full when the picks take this long on average after the cups stop. */
  fullPickMs: number;
  /**
   * 1 (24 Dec 2026): the misses are counted up to the moment the phone sent the answer (cupsSettledTo), the same moment
   * in a room and in Practice. Absent: up to the last time a pick may carry, which only a room holds to its receipt.
   * It moves no score, so it sits here and not in `cupsRev`: a practice best keeps its place.
   */
  closeRev?: number;
  /** cupsRev 3 (cupsHeats.ts): the run's fixed beat. */
  heat?: CupsHeat;
}

export const CUPS_CLOSE_REV = 1;

/** All Trial. The shuffles, cups, swaps, swap times, fakes, clocks and allowed misses stay in cupsLevels.ts. */
export const CUPS_PLAY_STD = {
  speed: 30,
  fullPickMs: 800,
  accuracy: 20,
  /** Off the accuracy points for each wrong or expired pick. */
  perMiss: 8,
  /** Unfinished: this many points times (right − wrong) ÷ shuffles. */
  share: 130,
} as const;

/** Trial: the furthest a cup may move in one frame of a 30 fps phone, in slots. Faster rounds deal nearer swaps. */
export const CUPS_MAX_STEP = 0.75;
/** A fake follows a real swap's motion for this share of its time, turns at the second share having gone this far. */
const FAKE_SAME = 0.35;
const FAKE_TURN = 0.55;
const FAKE_FAR = 0.42;
/** The replay of the hardest miss runs this many times slower. */
export const CUPS_SLOW = 3;

/** The stored rules of a cupsRev 2 round, or null for the older stamp. */
export function cupsPlay(p: unknown): CupsPlayRules | null {
  const s = p as Partial<CupsPuzzleData> | null | undefined;
  return s && s.type === "cups" && (s.cupsRev ?? 0) >= CUPS_REV_PLAY && s.play ? s.play : null;
}

/**
 * How far into the round the server walks a log: a pick window closed by then is a miss, one still open is neither.
 * With `closeRev` that is when the phone sent the answer (its trusted time left, with the allowance every claim gets),
 * never past `latestMs` and never before a pick it accepted; without, `latestMs` itself.
 */
export function cupsSettledTo(p: unknown, at: { limitMs: number; msRemaining: number; graceMs: number; latestMs: number; lastPickMs: number }): number {
  if ((cupsPlay(p)?.closeRev ?? 0) < CUPS_CLOSE_REV) return at.latestMs;
  return Math.min(at.latestMs, Math.max(at.lastPickMs, at.limitMs - at.msRemaining + at.graceMs));
}

/** How many slots apart two cups may swap at this swap time (the swap's top speed is twice its average). */
export function cupsReach(swapMs: number): number {
  return Math.max(1, Math.floor((CUPS_MAX_STEP * swapMs) / (2 * (1000 / 30))));
}

/** A cubic from (0, a) to (1, b) with end slopes da and db. */
const curve = (u: number, a: number, b: number, da: number, db: number) => {
  const v = 1 - u;
  return a * v * v * (1 + 2 * u) + b * u * u * (3 - 2 * u) + da * u * v * v - db * u * u * v;
};

/** How far a fake has gone, 0 … FAKE_FAR, at share `p` of its time: the real swap's own ease, then a turn and back. */
export function cupsFakeReach(p: number): number {
  if (p <= FAKE_SAME) return 2 * p * p;
  const at = 2 * FAKE_SAME * FAKE_SAME;
  const w = FAKE_TURN - FAKE_SAME;
  if (p <= FAKE_TURN) return curve((p - FAKE_SAME) / w, at, FAKE_FAR, 4 * FAKE_SAME * w, 0);
  return curve(Math.min(1, (p - FAKE_TURN) / (1 - FAKE_TURN)), FAKE_FAR, 0, 0, 0);
}

/** The grade of a replayed run. */
export function scoreCupsPlay(puzzle: CupsPuzzleData, rules: CupsPlayRules, r: CupsReplay): { finished: boolean } & StandardScore {
  const std = CUPS_PLAY_STD;
  const errors = r.wrong + r.missed;
  const n = puzzle.rounds.length;
  if (!r.complete || errors > puzzle.allowedErrors) return { finished: false, ...standardUnfinished((std.share * Math.max(0, r.correct - r.wrong)) / Math.max(1, n)) };
  const deciding = cupsDecidingMs(r);
  const window = rules.heat?.pickMs ?? CUPS_PICK_MS;
  return {
    finished: true,
    ...standardFinish({
      speed: speedPoints(std.speed, n * window - deciding, n * window, n * rules.fullPickMs),
      bonus: cleanPoints(std.accuracy, std.perMiss, errors),
      measure: "accuracy",
    }),
  };
}

/** Time spent deciding over the shuffles settled: each pick from the cups' stop, a missed one its whole window. */
export function cupsDecidingMs(r: Pick<CupsReplay, "rounds">): number {
  return r.rounds.reduce((ms, x) => ms + ((x.pickMs ?? x.closeMs) - x.openMs), 0);
}

/** The hardest shuffle missed (the last one: each is faster, with more swaps, than the one before), or null. */
export function cupsHardestMiss(picks: readonly { pick: number | null; answer: number }[]): number | null {
  for (let i = picks.length - 1; i >= 0; i--) if (picks[i]!.pick !== picks[i]!.answer) return i;
  return null;
}

/** A shuffle slowed for the reveal's replay. */
export const cupsSlowed = (round: CupsRound): CupsRound => ({ ...round, swapMs: round.swapMs * CUPS_SLOW });

const lv = (l: Level) => {
  const { swaps0, swaps1, fakes, fourthFrom, fifthFrom } = CUPS_LEVELS[l];
  const extra = [fourthFrom === null ? "" : `a 4th cup from shuffle ${fourthFrom + 1}`, fifthFrom === null ? "" : `a 5th from ${fifthFrom + 1}`].filter(Boolean).join(" and ");
  return `${swaps0} to ${swaps1} swaps, ${extra}, ${fakes === 1 ? "one fake" : `${fakes} fakes`}`;
};

/** The help at a level; `total` is the caller's (the shared texts fill their own mark in). */
export function cupsPlayHelp(level: Level, total: number, levelsLine: boolean) {
  const row = CUPS_LEVELS[level];
  const std = CUPS_PLAY_STD;
  if (puzzlesALive()) return cupsHeatsHelp(level, total, levelsLine);
  const need = row.rounds - row.allowedErrors;
  return {
    goal: `Follow the charge. Get ${need} of ${row.rounds} shuffles right.`,
    how: [
      { action: "Watch the charge,", detail: "then tap its cup." },
      { action: "Keep your eyes on the cup", detail: "the charge went under as the cups swap.", helpOnly: true },
      { action: "Tap the cup", detail: `when they stop. You have ${CUPS_PICK_MS / 1000} seconds.` },
      { action: "A miss costs that shuffle only.", detail: "You see where the charge was, then the next one starts." },
      { action: "Each shuffle is faster,", detail: "with more swaps, and more cups join.", helpOnly: true },
      { action: "Fake swaps:", detail: "two cups start to swap, then both go back. Don’t be fooled.", helpOnly: true },
      { action: "Taps before the cups stop", detail: "do nothing. No tap in time is a miss.", helpOnly: true },
      { action: "On a computer,", detail: "keys 1 to 5 pick the cups from the left.", helpOnly: true },
      { action: "This level:", detail: `${lv(level)}.`, helpOnly: true },
      ...(levelsLine ? [{ action: "Levels:", detail: `Easy ${lv("easy")}; Hard ${lv("hard")}; Expert ${lv("expert")}, and ${CUPS_LEVELS.expert.rounds - CUPS_LEVELS.expert.allowedErrors} right to finish.`, helpOnly: true }] : []),
    ],
    score: puzzleScoreList({
      finish: `get ${need} or more of the ${row.rounds} right`,
      bonuses: [
        { label: "Speed", how: `pick within ${std.fullPickMs / 1000} s of the cups stopping on average for all of it (the swaps never count)`, max: std.speed },
        { label: "Accuracy", how: `less ${std.perMiss} for each wrong or late pick`, max: std.accuracy },
      ],
      unfinished: `right picks less wrong ones, as a share of ${row.rounds}`,
      total,
    }),
  };
}

/** cupsRev 3's help. */
function cupsHeatsHelp(level: Level, total: number, levelsLine: boolean) {
  const std = CUPS_PLAY_STD;
  return {
    goal: `Follow the charge. Get ${CUPS_HEAT_NEED} of ${CUPS_HEATS} heats right.`,
    how: [
      { action: "Watch the charge,", detail: "then tap its cup." },
      { action: "Keep your eyes on the cup", detail: "the charge went under as the cups swap.", helpOnly: true },
      { action: "Tap the cup", detail: `when they stop. You have ${CUPS_HEAT.pickMs / 1000} seconds.` },
      { action: `Every heat lasts ${CUPS_HEAT.heatMs / 1000} seconds,`, detail: "however soon you pick. A miss costs that heat only." },
      { action: "The heats build:", detail: "more swaps, more cups and, from Normal up, faster swaps.", helpOnly: true },
      ...(level === "easy" ? [] : [{ action: "Two pairs at once:", detail: "later on, four cups can swap together. Stay with yours.", helpOnly: true }]),
      { action: "Fake swaps:", detail: "two cups start to swap, then both go back. Don’t be fooled.", helpOnly: true },
      { action: "Taps before the cups stop", detail: "do nothing. No tap in time is a miss.", helpOnly: true },
      { action: "On a computer,", detail: "keys 1 to 5 pick the cups from the left.", helpOnly: true },
      { action: "This level:", detail: `${cupsHeatLine(level)}.`, helpOnly: true },
      ...(levelsLine ? [{ action: "Levels:", detail: `Easy ${cupsHeatLine("easy")}; Hard ${cupsHeatLine("hard")}; Expert ${cupsHeatLine("expert")}.`, helpOnly: true }] : []),
    ],
    score: puzzleScoreList({
      finish: `get ${CUPS_HEAT_NEED} or more of the ${CUPS_HEATS} right`,
      bonuses: [
        { label: "Speed", how: `pick within ${std.fullPickMs / 1000} s of the cups stopping on average for all of it (the swaps never count)`, max: std.speed },
        { label: "Accuracy", how: `less ${std.perMiss} for each wrong or late pick`, max: std.accuracy },
      ],
      unfinished: `right picks less wrong ones, as a share of ${CUPS_HEATS}`,
      total,
    }),
  };
}

export const cupsPlayIntro = (): string => (puzzlesALive() ? "Track the charge for eight heats; bonuses for quick picks and no misses. Up to {max}." : CUPS_PLAY_INTRO);
export const CUPS_PLAY_INTRO = "Track the charge for twelve shuffles; bonuses for quick picks and no misses. Up to {max}.";
