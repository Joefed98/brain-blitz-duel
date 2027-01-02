/**
 * What lies ahead of the pulse on a circuitRev 3 board, worked out once a frame for the picture, the Overdrive rail and the
 * sound (docs/arcade-standard/circuit.md "circuitRev 3"). Read from the state; the sim never reads it.
 */
import { CT_CROSS, CT_P_ONE, ctIndex } from "./circuitBase";
import { c3Follow, c3Heads, c3LookLoop, c3LookTwins, c3SplitCells, type C3Cell, type C3Head, type C3Look, type C3Loop, type C3State, type C3Step } from "./circuit3";

export interface C3Ahead {
  /** For each pulse: the wire already joined ahead of it, and where that stops. */
  ways: { cells: C3Cell[]; end: (C3Head & { cause: number }) | null }[];
  /** The next crossing on the way, what a split there would do, whether a tap would take, and how many tiles off it is. */
  cross: { i: number; x: number; y: number; from: number; k: number; look: C3Look; open: boolean } | null;
  /** The halves already running. */
  twins: C3Look | null;
  /** The loop that is ready: both arms joined up at the crossing ahead, or both halves home. */
  loop: C3Loop | null;
  /** That loop can't be lost now: the crossing is tapped, or the halves are running home. */
  sure: boolean;
  /** Tiles ready ahead (the shorter half's), 8 when nothing can stop it. */
  ready: number;
}

/** How many tiles ahead the picture looks for a crossing. */
const CROSS_AHEAD = 6;

export function c3Ahead(s: C3State): C3Ahead {
  const none = s.ended !== 0 || s.closing !== null;
  const ways = none ? [] : c3Heads(s).map((h) => c3Follow(s, h, 14));
  const twins = none ? null : c3LookTwins(s);
  let cross: C3Ahead["cross"] = null;
  if (!none && !s.split && ways.length) {
    const q = s.pulse;
    const at = (c: { i: number; x: number; y: number; from: number }, k: number) => ({ i: c.i, x: c.x, y: c.y, from: c.from, k, look: c3LookLoop(s, c.x, c.y, c.from), open: c3SplitCells(s).includes(c.i) });
    if (q && q.from && q.p < CT_P_ONE / 2 && s.grid[ctIndex(q.x, q.y)] === CT_CROSS) cross = at({ i: ctIndex(q.x, q.y), x: q.x, y: q.y, from: q.from }, -1);
    else {
      const k = ways[0]!.cells.findIndex((c) => s.grid[c.i] === CT_CROSS);
      if (k >= 0 && k < CROSS_AHEAD) cross = at(ways[0]!.cells[k]!, k);
    }
  }
  const loop = twins?.loop ?? cross?.look.loop ?? null;
  const sure = Boolean(twins?.loop) || Boolean(cross && cross.look.loop && s.armed === cross.i);
  const ready = sure ? 8 : ways.length ? Math.min(8, ...ways.map((w) => (w.end ? w.cells.length : 8))) : 0;
  return { ways, cross, twins, loop, sure, ready };
}

/** The part of a trail still alight: back from its newest tile while the tiles are used and have not been replaced or turned since. */
export function c3Lit(s: C3State, trail: readonly C3Step[]): C3Step[] {
  let k = trail.length - 1;
  while (k > 0) {
    const i = ctIndex(trail[k - 1]!.x, trail[k - 1]!.y);
    if (s.spent[i]! < 0 || s.turned[i]! > s.spent[i]!) break;
    k--;
  }
  return trail.slice(Math.max(0, k));
}
