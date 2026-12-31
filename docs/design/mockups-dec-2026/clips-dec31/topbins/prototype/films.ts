/** A film: one or more played-out plays, cut together with the header's time, score and lamps. */
import type { Run } from "./play";
import type { Seat } from "./camera";
import type { Snap } from "./sim";
export interface Play { snaps: Snap[]; seats: Seat[]; push: number[]; strokes: { t0: number; t1: number; struck: number; type: string; power: number; tone: number; end: number; path: [number, number, number][] }[]; hits: Run["hits"] }
export interface Frame { p: number; t: number; fade: number; left: number; score: number; bump: number; lamps: number[]; ask: boolean }
export interface Film { name: string; plays: Play[]; frames: Frame[]; lamps: boolean; phone?: boolean }
const r3 = (v: number): number => Math.round(v * 1000) / 1000;

export function toPlay(r: Run): Play {
  return { snaps: r.snaps, seats: r.seats, push: r.push, hits: r.hits, strokes: r.strokes.map((s) => {
    const shot = s.kick.type === "shot", on = Math.abs(s.kick.x) < 3.6 && s.kick.y < 2.4;
    const top = shot && on && Math.hypot(Math.abs(s.kick.x) - 2.96, s.kick.y - 1.74) < 0.6;
    const path = s.path.slice(0, shot ? s.end + 1 : s.end + 56).map((p) => [r3(p.x), r3(p.y), r3(p.z)] as [number, number, number]);
    return { t0: s.t0, t1: s.t1, struck: s.struck || 1e6, type: s.kick.type, power: s.kick.power, tone: shot ? (top ? 2 : on ? 1 : -1) : 1, end: Math.min(s.end, path.length - 1), path };
  }) };
}
export const worth = (r: Run, par = 3): { pts: number; lamp: number } => r.over === "goal" ? { pts: 25 + (r.corner ? 5 : 0) + (r.first ? 5 : 0) + (r.touches <= par ? 3 : 0), lamp: r.corner ? 2 : 1 } : { pts: 0, lamp: -1 };
const DIP = 9;
export interface Cut { left?: number; score?: number; lamps?: number[]; secs?: number; phone?: boolean; noLamps?: boolean }
export function cut(name: string, runs: Run[], o: Cut = {}): Film {
  const frames: Frame[] = [], lamps = [...(o.lamps ?? [])]; let score = o.score ?? 0, left = (o.left ?? 75) * 60, shown = -999;
  const base = lamps.length;
  runs.forEach((r, p) => {
    const n = r.snaps.length, w = worth(r); let done = false;
    for (let t = 0; t < n; t++) {
      if (!done && r.over && t >= r.overT + 6) { done = true; score += w.pts; lamps[base + p] = w.lamp; if (w.pts) shown = frames.length; }
      const s = r.snaps[t]!, busy = r.strokes.some((q) => t >= q.t0 - 2 && t <= (q.struck || 1e9) + 2);
      const fade = runs.length > 1 ? Math.max(p && t < DIP ? 1 - t / DIP : 0, p < runs.length - 1 && t > n - DIP ? 1 - (n - t) / DIP : 0) : 0;
      frames.push({ p, t, fade: r3(fade), left: Math.max(0, left / 4500), score, bump: r3(Math.max(0, 1 - (frames.length - shown) / 18)), lamps: [...lamps], ask: !r.over && !busy && s.trail.length === 0 && t > 8 || (t < r.overT && !busy && s.trail.length === 0 && t > 8) });
      left--;
    }
  });
  if (o.secs) { const n = Math.round(o.secs * 60); while (frames.length < n) frames.push({ ...frames[frames.length - 1]! }); frames.length = n; }
  return { name, plays: runs.map(toPlay), frames, lamps: !o.noLamps, phone: o.phone };
}
