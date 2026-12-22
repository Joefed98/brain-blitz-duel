/**
 * Downhill's personal best (downhillRev 2, 22 Dec 2026): the best run on this device at each level, for repeat practice.
 * Courses differ, so a best is kept against par: how far ahead of (−) or behind (+) par the adjusted time was, at each
 * split and at the finish (ticks). Display only: the HUD's split line and the reveal read it; no score does.
 */
import { DH2_SPLITS, DOWNHILL_REV, downhillLevelOf, downhillParAt, downhillTime, type DownhillState } from "./downhill";

export interface DownhillBest {
  /** The finish against par (ticks). */
  finish: number;
  /** Each split against par at that gate (ticks). */
  splits: readonly number[];
}

const keyOf = (level: string) => `duelz_downhill_best_${level}`;

/** Each split so far against par at its gate (ticks). */
export function downhillSplitGaps(s: Pick<DownhillState, "splits" | "plan">): number[] {
  return (s.splits ?? []).map((t, i) => t - downhillParAt(s.plan, s.plan.gates[DH2_SPLITS[i]! - 1]!.y));
}

export function readDownhillBest(level?: string | null): DownhillBest | null {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(keyOf(downhillLevelOf(level as never))) ?? "null") as DownhillBest | null;
    return v && Number.isInteger(v.finish) && Array.isArray(v.splits) && v.splits.every(Number.isInteger) ? v : null;
  } catch {
    return null;
  }
}

/** The best the HUD compares with: read once a level, and again after a run is kept (a frame never reads storage). */
const shown = new Map<string, DownhillBest | null>();
export function downhillBestShown(level?: string | null): DownhillBest | null {
  const key = keyOf(downhillLevelOf(level as never));
  if (!shown.has(key)) shown.set(key, readDownhillBest(level));
  return shown.get(key) ?? null;
}

/** Keeps a finished run if it beats the level's best; says whether it did. */
export function saveDownhillBest(s: DownhillState): boolean {
  if (s.rev !== DOWNHILL_REV || s.ended !== 1 || !s.acted) return false;
  const finish = downhillTime(s) - s.plan.par;
  const old = readDownhillBest(s.level);
  if (old && old.finish <= finish) return false;
  shown.delete(keyOf(downhillLevelOf(s.level)));
  try {
    globalThis.localStorage?.setItem(keyOf(downhillLevelOf(s.level)), JSON.stringify({ finish, splits: downhillSplitGaps(s) } satisfies DownhillBest));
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
