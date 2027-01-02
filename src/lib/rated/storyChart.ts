/** The season page's climb (30 Dec 2026; docs/rated/story.md): the stored ratings against the season's own weeks. Pure. */
import { bestOf, weekOf, type SeasonNow } from "./story";
import { TIER_DEFS } from "./tiers";

const WEEK = 7 * 86_400_000;
export interface ClimbChart {
  path: string;
  area: string;
  steps: { y: number; label: string }[];
  weeks: { n: number; x: number; now: boolean }[];
  placed: { x: number; y: number; rating: number };
  best: { x: number; y: number; rating: number };
  end: { x: number; y: number; rating: number };
}

/** Null with no stored rating this season. The weeks run to the one it is now, so the line fills its width as it goes. */
export function climbChart(season: Pick<SeasonNow, "points" | "startMs" | "endMs">, nowMs: number, w: number, h: number): ClimbChart | null {
  const { points, startMs } = season;
  const last = points[points.length - 1];
  if (!last) return null;
  const upTo = Math.max(1, weekOf(Math.max(last.atMs, Math.min(nowMs, (season.endMs ?? Infinity) - 1)), startMs));
  const wk = (w - 12) / upTo;
  const ratings = points.map((p) => Math.round(p.rating));
  const min = Math.min(...ratings);
  const max = Math.max(...ratings);
  // Room for the labels under the lowest and over the highest; never so close in that one match looks like a cliff.
  const spare = Math.max(28, (200 - (max - min)) / 2);
  const lo = min - spare;
  const hi = max + Math.max(36, spare);
  const y = (r: number) => h - 26 - ((r - lo) / (hi - lo)) * (h - 30);
  const x = (at: number) => Math.min(w - 10, Math.max(10, 8 + ((at - startMs) / WEEK) * wk));
  const at = points.map((p) => ({ x: x(p.atMs), y: y(Math.round(p.rating)), rating: Math.round(p.rating) }));
  const path = at.length > 1 ? at.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("") : "";
  const steps: ClimbChart["steps"] = [];
  for (const def of TIER_DEFS) def.at.forEach((r, i) => r > lo + 6 && r < hi - 6 && steps.push({ y: y(r), label: `${def.name} ${["III", "II", "I"][i]!}` }));
  // Two or three at most, the ones nearest where the player is now.
  const end = at[at.length - 1]!;
  const best = bestOf(season)!;
  const every = upTo > 24 ? 4 : upTo > 10 ? 2 : 1;
  return {
    path,
    area: path ? `${path}V${h - 26}H${at[0]!.x.toFixed(1)}Z` : "",
    steps: steps.sort((a, b) => Math.abs(a.y - end.y) - Math.abs(b.y - end.y)).slice(0, 2),
    weeks: Array.from({ length: upTo }, (_, i) => ({ n: i + 1, x: 8 + (i + 0.5) * wk, now: i === upTo - 1 })).filter((k) => k.n === 1 || k.n === upTo || (k.n % every === 0 && k.n > every / 2 + 1 && upTo - k.n >= every / 2 + (every > 1 ? 0.5 : 0))),
    placed: at[0]!,
    best: at[points.indexOf(best)]!,
    end,
  };
}
