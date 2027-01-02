/**
 * The five skiers Downhill's race is run against (downhillRev 5, 31 Dec 2026; docs/build-dec-2026/races-final-dec31.md). Display only: they
 * are worked out from the deal alone (its seed, its course and the proved best run's splits), so every player in a room races the same five,
 * and nothing they do reaches the sim or a score. They finish from about two and a half to twenty seconds after the best run, each quicker
 * in some parts and slower in others, down one of the two ways, on the line through the gates' inner poles.
 */
import { DH_START_X, downhillTime, type DownhillPlan, type DownhillState } from "./downhill";
import { DR_BEAT, type DownhillRacePlan } from "./downhillRace";
import { hashInts } from "./cards/cards";

const PX = 20;
/** Who they are, the colour of each one's cape, and how long after the best run each finishes (s). */
export const DOWNHILL_FIVE = [
  { name: "Ana", cape: "#d9413a", after: 2.6 }, // design-lint-ignore: game art (a rival's cape)
  { name: "Rui", cape: "#3aa0d9", after: 6 }, // design-lint-ignore: game art (a rival's cape)
  { name: "Tess", cape: "#46b04a", after: 10 }, // design-lint-ignore: game art (a rival's cape)
  { name: "Ole", cape: "#e0569c", after: 14.5 }, // design-lint-ignore: game art (a rival's cape)
  { name: "Mika", cape: "#9a59d0", after: 19.5 }, // design-lint-ignore: game art (a rival's cape)
] as const;
/** Their places on the start line (m across from the player's). */
const LANES = [-2.6, 2.6, -1.3, 1.3, 3.9] as const;

export interface RivalNow {
  /** Metres across from the centre line and down the hill, m/s, radians off the fall line, and the lean (−1 … 1). */
  x: number;
  s: number;
  v: number;
  th: number;
  lean: number;
  tuck: boolean;
  /** Seconds since he last drove his poles (a big number when he is not pushing). */
  push: number;
}
export interface DownhillRival {
  name: string;
  cape: string;
  /** His clock at the end of each part, the finish last (ticks). */
  splits: readonly number[];
  at(tick: number): RivalNow;
}

/** Each skier's line down the hill: where it turns, x and s in metres. */
function lineOf(p: DownhillRacePlan, way: 1 | 2, over: boolean, lane: number): { x: number; s: number }[] {
  const X = (px: number) => (px - DH_START_X) / PX, all = p.gates;
  const mine = all.filter((g, i) => (g.twin ? over : all[i - 1]?.twin ? !over : !g.way || g.way === way));
  const pts: { x: number; s: number }[] = [{ x: lane, s: 0 }];
  mine.forEach((g, i) => {
    const a = mine[i - 1]?.x ?? g.x, b = mine[i + 1]?.x ?? g.x, mid = (a + b) / 2, side = Math.sign(mid - g.x);
    // Inside the pole he turns round, a shoulder off it.
    const open = Math.min(Math.abs(mid - g.x), g.hw - 16);
    pts.push({ x: X(g.x + side * open), s: g.y / PX });
  });
  const is = p.island, e = way === 1 ? is.chute : -is.chute;
  for (const y of [is.y0, is.y1]) pts.push({ x: X(is.x + e * (is.w + 46)), s: y / PX });
  pts.sort((a, b) => a.s - b.s);
  // Two turns on top of each other are one: the trees' edge gives way to a gate beside it.
  const out = pts.filter((q, i) => i === 0 || q.s - pts[i - 1]!.s > 6);
  out.push({ x: out[out.length - 1]!.x * 0.5, s: p.finish / PX + 40 });
  return out;
}

const kept = new WeakMap<DownhillPlan, readonly DownhillRival[]>();
/** The five for a dealt course (none on an older stamp). */
export function downhillRivals(plan: DownhillPlan): readonly DownhillRival[] {
  const race = plan.race;
  if (!race) return [];
  const had = kept.get(plan);
  if (had) return had;
  const seed = hashInts([plan.finish, plan.par, ...race.gates.slice(0, 12).map((g) => g.x)]);
  const roll = (i: number, k: number) => ((hashInts([seed, i * 31 + k]) >>> 0) % 1000) / 1000;
  const best = [...(plan.parSplits ?? []), plan.par], ends = race.parts.map((q) => q.y1 / PX);
  const five = DOWNHILL_FIVE.map(({ name, cape, after }, i): DownhillRival => {
    const home = plan.par + Math.round((after + (roll(i, 0) - 0.5) * 2) * 60);
    // His own share of each part, so the order changes on the way down.
    const own = best.map((t, k) => (t - (best[k - 1] ?? 0)) * (1 + (roll(i, 10 + k) - 0.5) * 0.07)), sum = own.reduce((a, b) => a + b, 0);
    let t = 0;
    const splits = own.map((d) => Math.round((t += (d * home) / sum)));
    splits[splits.length - 1] = home;
    // Distance against time: through his splits, never backwards, from a standstill (Fritsch and Carlson's slopes).
    const T = [0, splits[0]! * 0.5, ...splits, home + 240], S = [0, ends[0]! * 0.27, ...ends, ends[ends.length - 1]! + 60];
    const d = T.slice(1).map((v, k) => (S[k + 1]! - S[k]!) / (v - T[k]!)), m = T.map((_, k) => (k === 0 ? 0 : k === T.length - 1 ? 0 : (2 * d[k - 1]! * d[k]!) / (d[k - 1]! + d[k]!)));
    const line = lineOf(race, roll(i, 1) < 0.6 ? 1 : 2, roll(i, 2) < 0.6, LANES[i]!);
    const run = (tick: number): { s: number; v: number } => {
      const at = Math.max(0, Math.min(T[T.length - 1]!, tick));
      let k = 0;
      while (k < T.length - 2 && at > T[k + 1]!) k++;
      const w = T[k + 1]! - T[k]!, u = (at - T[k]!) / w, u2 = u * u, u3 = u2 * u;
      return {
        s: (2 * u3 - 3 * u2 + 1) * S[k]! + (u3 - 2 * u2 + u) * w * m[k]! + (3 * u2 - 2 * u3) * S[k + 1]! + (u3 - u2) * w * m[k + 1]!,
        v: 60 * (((6 * u2 - 6 * u) * S[k]! + (6 * u - 6 * u2) * S[k + 1]!) / w + (3 * u2 - 4 * u + 1) * m[k]! + (3 * u2 - 2 * u) * m[k + 1]!),
      };
    };
    const beat = DR_BEAT + 4 + i * 2;
    return {
      name,
      cape,
      splits,
      at(tick) {
        const { s, v } = run(tick);
        let k = 0;
        while (k < line.length - 2 && s > line[k + 1]!.s) k++;
        const a = line[k]!, b = line[k + 1]!, L = Math.max(1, b.s - a.s), u = Math.max(0, Math.min(1, (s - a.s) / L)), D = b.x - a.x;
        const x = a.x + (D * (1 - Math.cos(Math.PI * u))) / 2, dx = (D * Math.PI * Math.sin(Math.PI * u)) / (2 * L), bend = (D * Math.PI * Math.PI * Math.cos(Math.PI * u)) / (2 * L * L);
        const slow = v < 9.5 && tick < splits[0]! * 1.3;
        return { x, s, v, th: Math.atan(dx), lean: slow ? 0 : Math.max(-1, Math.min(1, (v * v * bend) / 13)), tuck: !slow && Math.abs(v * v * bend) < 2 && v > 17, push: slow && tick > 0 ? (tick % beat) / 60 : 9 };
      },
    };
  });
  kept.set(plan, five);
  return five;
}

export interface DownhillStanding {
  /** The part whose end this is (0 …; the last is the finish), his adjusted time there (ticks), how far off the quickest of the other five he is, and his place. */
  part: number;
  time: number;
  gap: number;
  place: number;
  of: number;
}
/** How he stands at the end of part `i`, or null before it. */
export function downhillStanding(s: Pick<DownhillState, "plan" | "splits" | "ended" | "rev" | "missed" | "endTick" | "tick">, i: number): DownhillStanding | null {
  const five = downhillRivals(s.plan), last = (s.plan.parSplits?.length ?? 0) === i;
  const time = last ? (s.ended === 1 ? downhillTime(s as DownhillState) : undefined) : s.splits?.[i];
  if (!five.length || time === undefined) return null;
  const all = five.map((r) => r.splits[i]!);
  return { part: i, time, gap: time - Math.min(...all), place: 1 + all.filter((t) => t < time).length, of: five.length + 1 };
}
