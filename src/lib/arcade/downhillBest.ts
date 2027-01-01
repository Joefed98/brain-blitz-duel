/**
 * Downhill's personal best (downhillRev 2, 22 Dec 2026): the best run on this device at each level, for repeat practice.
 * Courses differ, so a best is kept against par: how far ahead of (−) or behind (+) par the adjusted time was, at each
 * split and at the finish (ticks). Display only: the HUD's split line and the reveal read it; no score does.
 */
import { DOWNHILL_REV, DOWNHILL_REV_V3, downhillLevelOf, downhillSplitPar, downhillTime, type DownhillState } from "./downhill";
import { downhillStanding } from "./downhillRivals";

export interface DownhillBest {
  /** The finish against par (ticks). */
  finish: number;
  /** Each split against par at that gate (ticks). */
  splits: readonly number[];
}

/** Each stamp's bests from the long mountain on are kept apart (their pars are of other hills). */
const keyOf = (level: string, rev: number) => `duelz_downhill_best_${rev >= DOWNHILL_REV_V3 ? `${rev}_` : ""}${level}`;

/** Each split so far against par at its gate (ticks). */
export function downhillSplitGaps(s: Pick<DownhillState, "splits" | "plan">): number[] {
  return (s.splits ?? []).map((t, i) => t - downhillSplitPar(s.plan, i));
}

export function readDownhillBest(level?: string | null, rev: number = DOWNHILL_REV): DownhillBest | null {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(keyOf(downhillLevelOf(level as never), rev)) ?? "null") as DownhillBest | null;
    return v && Number.isInteger(v.finish) && Array.isArray(v.splits) && v.splits.every(Number.isInteger) ? v : null;
  } catch {
    return null;
  }
}

/** The best the HUD compares with: read once a level, and again after a run is kept (a frame never reads storage). */
const shown = new Map<string, DownhillBest | null>();
export function downhillBestShown(level?: string | null, rev: number = DOWNHILL_REV): DownhillBest | null {
  const key = keyOf(downhillLevelOf(level as never), rev);
  if (!shown.has(key)) shown.set(key, readDownhillBest(level, rev));
  return shown.get(key) ?? null;
}

/** Keeps a finished run if it beats the level's best; says whether it did. */
export function saveDownhillBest(s: DownhillState): boolean {
  if (s.rev !== DOWNHILL_REV || s.ended !== 1 || !s.acted) return false;
  const finish = downhillTime(s) - s.plan.par;
  const old = readDownhillBest(s.level, s.rev);
  if (old && old.finish <= finish) return false;
  shown.delete(keyOf(downhillLevelOf(s.level), s.rev));
  try {
    globalThis.localStorage?.setItem(keyOf(downhillLevelOf(s.level), s.rev), JSON.stringify({ finish, splits: downhillSplitGaps(s) } satisfies DownhillBest));
    return true;
  } catch {
    return false;
  }
}

/** A gap in ticks as "−0.4 s" or "+1.2 s" (a true minus sign). */
export function downhillGap(ticks: number): string {
  const tenths = Math.trunc(Math.abs(ticks) / 6);
  return `${ticks < 0 && tenths > 0 ? "−" : "+"}${Math.trunc(tenths / 10)}.${tenths % 10} s`;
}

/**
 * What split `i`'s timing arch says once its gate is behind him (downhillRev 3's signed look): the adjusted time there, and
 * how it stands against this device's best at the level, or against par with none kept. Null before that.
 */
export function downhillSplitShown(s: Pick<DownhillState, "splits" | "plan" | "level" | "rev">, i: number): { time: string; gap: string; good: boolean } | null {
  const t = s.splits?.[i];
  if (t === undefined) return null;
  // The race's arches say what its board does: how he stands to the quickest of the other five.
  const gap = downhillStanding(s as DownhillState, i)?.gap ?? downhillSplitGaps(s)[i]! - (downhillBestShown(s.level, s.rev)?.splits[i] ?? 0);
  const cs = (ticks: number) => Math.trunc((Math.abs(ticks) * 100) / 60), two = (n: number) => String(n % 100).padStart(2, "0"), c = cs(t), g = cs(gap);
  const whole = Math.trunc(c / 100), time = whole < 60 ? `${whole}.${two(c)}` : `${Math.trunc(whole / 60)}:${String(whole % 60).padStart(2, "0")}.${two(c)}`;
  return { time, gap: `${gap < 0 && g > 0 ? "−" : "+"}${Math.trunc(g / 100)}.${two(g)}`, good: gap <= 0 };
}
