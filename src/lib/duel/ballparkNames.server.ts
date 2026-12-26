/** Deals Ballpark's `ballparkRev 3` (ballparkNames.ts): the level's own lines, every second step a mark to name. Server only. */
import type { Level } from "../levels/levels";
import { BALLPARK_NAME_APART, BALLPARK_NAME_CHOICES, BALLPARK_NAME_CLEAR, BALLPARK_NAME_END, BALLPARK_NAME_GAP, ballparkNames, ballparkNamesLevel, nameSpot, nameStep } from "./ballparkNames";
import { numlineShare, numlineTicks, numlineValue, NUMLINE_SCALE } from "./numline";
import { generateNumlineLevel } from "./numlineLevels.server";
import { seededRng, type SeededRng } from "./seededRng";
import type { NumlineName, NumlinePuzzleData, NumlineStageData, NumlineValue } from "./types";

/** One mark to name, clear of the shares in `taken`: its value on the line's own step and four choices in order. */
function dealName(rng: SeededRng, stage: NumlineStageData, gap: number, taken: readonly number[]): { name: NumlineName; value: NumlineValue; share: number } {
  const step = nameStep(stage), per = Math.round(1 / Math.min(1, step));
  const steps = Math.round((stage.hi - stage.lo) / step);
  const dashes = [...numlineTicks(stage), ...Array.from({ length: Math.max(0, (stage.marks ?? 1) - 1) }, (_, i) => (i + 1) / stage.marks!)];
  const valueAt = (k: number) => Math.round((stage.lo + k * step) * per) / per;
  for (let attempt = 0; attempt < 2000; attempt++) {
    const k = rng.int(Math.ceil(BALLPARK_NAME_END * steps), Math.floor((1 - BALLPARK_NAME_END) * steps));
    const share = k / steps;
    // The first tries keep well clear of the line's other marks; a crowded line then takes the nearest that fits.
    const apart = attempt < 1000 ? BALLPARK_NAME_APART : BALLPARK_NAME_APART / 2;
    if (dashes.some((d) => Math.abs(d - share) < BALLPARK_NAME_CLEAR - 1e-9) || taken.some((t) => Math.abs(t - share) < apart)) continue;
    const rank = rng.below(BALLPARK_NAME_CHOICES);
    const picks = Array.from({ length: BALLPARK_NAME_CHOICES }, (_, i) => k + (i - rank) * Math.ceil(gap * steps - 1e-9));
    if (picks[0]! <= 0 || picks[picks.length - 1]! >= steps) continue;
    const value = valueAt(k);
    return { share, name: { at: nameSpot(stage, value), choices: picks.map(valueAt) }, value: { num: Math.round(value * per), den: per, rootCoef: 0, root: 0 } };
  }
  throw new Error("Ballpark: no mark to name fits the line");
}

export function generateBallparkNames(seed: number, level: Level): NumlinePuzzleData {
  const p = generateNumlineLevel(seed, ballparkNamesLevel(level));
  const rng = seededRng((seed ^ 0x3b9aca07) >>> 0);
  const values: NumlineValue[][] = [];
  const stages = p.stages.map((stage, s): NumlineStageData => {
    const row = [...p.values![s]!], items = [...stage.items];
    const names: (NumlineName | null)[] = items.map(() => null);
    const taken = row.flatMap((v, i) => (ballparkNames(s, i) ? [] : [numlineShare(stage, numlineValue(v))]));
    for (let i = 0; i < items.length; i++) {
      if (!ballparkNames(s, i)) continue;
      const dealt = dealName(rng, stage, BALLPARK_NAME_GAP[level], taken);
      taken.push(dealt.share);
      names[i] = dealt.name;
      row[i] = dealt.value;
      items[i] = "";
    }
    values.push(row);
    return { ...stage, items, names };
  });
  if (stages.some((stage) => stage.names!.some((n) => n && (n.at <= 0 || n.at >= NUMLINE_SCALE)))) throw new Error("Ballpark: a mark to name off its line");
  return { ...p, stages, values };
}
