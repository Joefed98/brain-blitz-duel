/**
 * The race strip's crowd layout (Hybrid A, signed Dec 2026; docs/mockups/game-header-dec-2026/round-3/README.md "Six racers"):
 * display only. Racers keep their true progress, rank and shared places; only where their dots are drawn moves. Dots that would
 * overlap are spread round their group's true centre, in rank order (ties in stable id order), and the group is kept inside the
 * track. Exact ties (equal progress, never a rounded screen position) are marked so the strip can join them with "=". Privacy is
 * the caller's: filter the racers first (the final round passes your own dot alone).
 */
export interface SpreadIn {
  id: string;
  progress: number;
  me?: boolean | undefined;
}
export interface SpreadOut {
  id: string;
  /** Where to draw the dot's centre, px from the track's start. */
  x: number;
  /** This racer exactly ties the next one along the track (an "=" is drawn between them). */
  tieNext: boolean;
}

/** Dot widths: rivals 12 px, yours 16 px (the signed header). */
export const RACE_DOT = 12;
export const RACE_ME = 16;
/** The air between two dots, and the room an "=" takes between tied dots. */
const GAP = 3;
const TIE_GAP = 12;

export function spreadRacers(racers: readonly SpreadIn[], width: number): SpreadOut[] {
  const sorted = [...racers].sort((a, b) => a.progress - b.progress || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const n = sorted.length;
  if (!n || !(width > 0)) return sorted.map((r) => ({ id: r.id, x: 0, tieNext: false }));
  const size = (r: SpreadIn) => (r.me ? RACE_ME : RACE_DOT);
  const tie = sorted.map((r, i) => i < n - 1 && sorted[i + 1]!.progress === r.progress);
  // The centre-to-centre distance each pair needs.
  const need = sorted.map((r, i) => (i < n - 1 ? size(r) / 2 + size(sorted[i + 1]!) / 2 + (tie[i] ? TIE_GAP : GAP) : 0));
  const lo = (i: number) => size(sorted[i]!) / 2;
  const hi = (i: number) => width - size(sorted[i]!) / 2;
  const truth = sorted.map((r) => Math.min(1, Math.max(0, r.progress)) * width);
  // Groups of consecutive racers, merged until none overlaps the next.
  let groups: { from: number; to: number }[] = sorted.map((_, i) => ({ from: i, to: i }));
  const place = (g: { from: number; to: number }) => {
    const offs: number[] = [0];
    for (let i = g.from; i < g.to; i++) offs.push(offs[offs.length - 1]! + need[i]!);
    const span = offs[offs.length - 1]!;
    let mean = 0;
    for (let i = g.from; i <= g.to; i++) mean += truth[i]! - offs[i - g.from]!;
    let start = mean / (g.to - g.from + 1);
    start = Math.max(lo(g.from), Math.min(start, hi(g.to) - span));
    return offs.map((o) => start + o);
  };
  for (let guard = 0; guard < n; guard++) {
    let merged = false;
    const xs = groups.map(place);
    const next: { from: number; to: number }[] = [];
    for (let k = 0; k < groups.length; k++) {
      const g = groups[k]!;
      const last = next[next.length - 1];
      if (last) {
        const prevXs = place(last);
        const lastX = prevXs[prevXs.length - 1]!;
        if (xs[k]![0]! - lastX < need[last.to]! - 1e-9) {
          last.to = g.to;
          merged = true;
          continue;
        }
      }
      next.push({ ...g });
    }
    groups = next;
    if (!merged) break;
  }
  const out: SpreadOut[] = [];
  for (const g of groups) {
    const xs = place(g);
    for (let i = g.from; i <= g.to; i++) out.push({ id: sorted[i]!.id, x: xs[i - g.from]!, tieNext: tie[i]! });
  }
  return out;
}
