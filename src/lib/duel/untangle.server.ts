/**
 * Untangle's deal (Dec 2026, untangleRev 1), server only. One call builds a board from the room seed (the caller salts
 * it by type, as every generator's seed is: generate.server.ts `gameSeed`), as the signed design page's deal does:
 *
 *  1. Place n beads with a minimum spacing, then add threads shortest first, keeping one only if it crosses no thread
 *     already there, passes over no other bead and both beads have fewer than four: a connected layout with no crossing,
 *     every bead on at least two threads.
 *  2. Move the level's `moved` beads (in a seeded order, passing over a bead with no allowed spot) to seeded spots away from their homes and the other beads, no thread passing over a
 *     bead; of up to 24 such spots for each, the one leaving the crossings nearest the level's aim (`tangle`, the page's
 *     deal's start).
 *  3. Keep it only if it starts well tangled (at least 1.4 crossings a bead) and putting the beads back in the careful
 *     order never adds a crossing. (No thread passes over a bead at the start or in the shape the beads left; the page's
 *     deal also held that at every step between, which cost most of the time on Expert and is never seen, so it is not
 *     kept.)
 *  4. Pin, from Normal up, the unmoved beads whose threads cross the most at the start (never a moved bead).
 *  5. Par is proved exact: no set of fewer free beads touches every crossing (untangleLowerBound, the lower bound), and
 *     `untangleFewest` finds drags of exactly that many that untangle it, or putting the moved beads back is already that
 *     many. A deal whose bounds do not meet is not dealt. The proved drags go to the private half (secrets.ts) for the
 *     reveal.
 *
 * The board is UNTANGLE_U units square; spots are whole units.
 */
import { seededRng } from "./seededRng";
import {
  UNTANGLE_DROP_GAP,
  UNTANGLE_EDGE,
  UNTANGLE_REV_LEGAL,
  UNTANGLE_THREAD_GAP,
  UNTANGLE_U,
  untangleCrossings,
  untangleDealProblems,
  untangleDropProblem,
  untangleLowerBound,
  untangleSegCross,
  untangleShape,
  type UntanglePuzzleData,
} from "./untangle";
import { prePatternDec22Pinned } from "./patternDec22";
import { levelPaceLive } from "./levelPace";
import { UNTANGLE_PACE_LEVELS, untangleLevelOf, untangleMinPar, type UntangleLevelName } from "./untangleLevels";

type Pt = [number, number];

function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  const u = L2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
  return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy);
}

/** No thread runs over a bead it does not join (so what is drawn is never ambiguous). */
function clear(P: readonly Pt[], E: readonly Pt[], gap: number): boolean {
  return E.every(([a, b]) => P.every((p, k) => k === a || k === b || segDist(p, P[a]!, P[b]!) > gap));
}

/** The spots the solver tries: a whole-unit grid every 30 units inside the edge. */
const GRID: readonly Pt[] = (() => {
  const out: Pt[] = [];
  for (let y = UNTANGLE_EDGE; y <= UNTANGLE_U - UNTANGLE_EDGE; y += 30) for (let x = UNTANGLE_EDGE; x <= UNTANGLE_U - UNTANGLE_EDGE; x += 30) out.push([x, y]);
  return out;
})();

/** The most spots the solver weighs for a bead before it moves on (nearest its placed neighbours first). */
const SOLVE_BRANCH = 5;

/**
 * Drags of exactly `k` beads that leave no crossing, or null when the search finds none (that proves nothing: the lower
 * bound does the proving). Each set of k free beads touching every crossing is tried; its beads go one at a time onto
 * grid spots where their threads to placed beads cross nothing placed, at least `look.spacing` (never under the drop gap)
 * from every bead where it stands and every placed one (so the drags work in any order and the beads sit apart), with no
 * thread passing within `look.gap` of a bead at the end, in a search bounded by `budget` spot tests.
 */
export function untangleFewest(
  dots: readonly number[][],
  edges: readonly number[][],
  pins: readonly number[],
  n: number,
  k: number,
  look: { spacing: number; gap: number } = { spacing: UNTANGLE_DROP_GAP, gap: 0 },
  budget = 30_000,
): { beads: number[]; spots: Pt[] } | null {
  const masks = untangleCrossings(dots, edges).map(([i, j]) => (1 << edges[i]![0]!) | (1 << edges[i]![1]!) | (1 << edges[j]![0]!) | (1 << edges[j]![1]!));
  let pinMask = 0;
  for (const p of pins) pinMask |= 1 << p;
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a!]!.push(b!);
    adj[b!]!.push(a!);
  }
  const space = Math.max(UNTANGLE_DROP_GAP, look.spacing);
  const gap2 = space * space;
  let spent = 0;
  for (let m = 0; m < 1 << n; m++) {
    if (m & pinMask) continue;
    let bits = 0;
    for (let v = m; v; v &= v - 1) bits++;
    if (bits !== k || !masks.every((c) => (c & m) !== 0)) continue;
    const moving = [...Array(n).keys()].filter((v) => m & (1 << v));
    const pos: Array<Pt | null> = dots.map((q, v) => (m & (1 << v) ? null : [q[0]!, q[1]!]));
    const order = [...moving].sort((a, b) => adj[b]!.filter((w) => pos[w]).length - adj[a]!.filter((w) => pos[w]).length || a - b);
    const place = (i: number): boolean => {
      if (i === order.length) return true;
      const v = order[i]!;
      const fixedEdges = edges.filter(([a, b]) => pos[a!] && pos[b!]);
      const ties = adj[v]!.filter((w) => pos[w]);
      let sx = 0;
      let sy = 0;
      for (const w of ties) {
        sx += pos[w]![0];
        sy += pos[w]![1];
      }
      const cx = ties.length ? sx / ties.length : UNTANGLE_U / 2;
      const cy = ties.length ? sy / ties.length : UNTANGLE_U / 2;
      const scored: Array<[number, Pt]> = [];
      for (const c of GRID) {
        if (++spent > budget) return false;
        let ok = true;
        for (let w = 0; w < n && ok; w++) {
          const near = (r: readonly number[] | null) => {
            if (!r) return;
            const dx = r[0]! - c[0];
            const dy = r[1]! - c[1];
            if (dx * dx + dy * dy < gap2) ok = false;
          };
          near(pos[w] ?? null);
          if (m & (1 << w)) near(dots[w]!);
        }
        // No placed thread runs by the spot, and no new thread runs by a placed bead.
        for (const [a, b] of fixedEdges) {
          if (!ok || look.gap <= 0) break;
          if (segDist(c, pos[a!]!, pos[b!]!) <= look.gap) ok = false;
        }
        for (const w of ties) {
          if (!ok || look.gap <= 0) break;
          for (let u = 0; u < n && ok; u++) if (u !== v && u !== w && pos[u] && segDist(pos[u]!, c, pos[w]!) <= look.gap) ok = false;
        }
        for (const w of ties) {
          if (!ok) break;
          for (const [a, b] of fixedEdges) {
            if (a === w || b === w) continue;
            if (untangleSegCross(c, pos[w]!, pos[a!]!, pos[b!]!)) {
              ok = false;
              break;
            }
          }
        }
        if (ok) scored.push([(c[0] - cx) ** 2 + (c[1] - cy) ** 2, c]);
      }
      scored.sort((a, b) => a[0] - b[0] || a[1][1] - b[1][1] || a[1][0] - b[1][0]);
      for (const [, c] of scored.slice(0, SOLVE_BRANCH)) {
        pos[v] = c;
        if (place(i + 1)) return true;
        pos[v] = null;
        if (spent > budget) return false;
      }
      return false;
    };
    if (place(0)) {
      const after: Pt[] = dots.map((q, v) => pos[v] ?? [q[0]!, q[1]!]);
      if (untangleCrossings(after, edges).length === 0 && clear(after, edges as Pt[], look.gap)) return { beads: order, spots: order.map((v) => pos[v]!) };
    }
    if (spent > budget) return null;
  }
  return null;
}

/** TRIAL (Joe tunes): the beads untangleRev 2's Expert deal moves out of place, fewest and most; its par is that many. */
export const UNTANGLE_EXPERT_MOVED: readonly [number, number] = [5, 7];

/**
 * An order in which every one of the `beads`' drops home is legal (untangleRev 2: no thread through a bead on the way
 * either), trying `prefer` first at each step; null when there is none. Sets already found hopeless are never retried.
 */
export function untangleLegalOrder(dots: readonly number[][], edges: readonly number[][], pins: readonly number[], beads: readonly number[], home: readonly number[][]): number[] | null {
  const p = { n: dots.length, pins: [...pins], untangleRev: UNTANGLE_REV_LEGAL, edges };
  const at = dots.map((q) => [q[0]!, q[1]!]);
  const dead = new Set<number>();
  const order: number[] = [];
  const go = (done: number): boolean => {
    if (order.length === beads.length) return true;
    if (dead.has(done)) return false;
    for (let i = 0; i < beads.length; i++) {
      if (done & (1 << i)) continue;
      const k = beads[i]!;
      const [x, y] = home[k]!;
      if (untangleDropProblem(p, at, k, x!, y!)) continue;
      const was = at[k]!;
      at[k] = [x!, y!];
      order.push(k);
      if (go(done | (1 << i))) return true;
      order.pop();
      at[k] = was;
    }
    dead.add(done);
    return false;
  };
  return go(0) ? order : null;
}

/**
 * untangleRev 2 (22 Dec 2026) deals the same layouts, but keeps one only when the par drags are legal drops at every
 * step (untangleLegalOrder), so par is reached under the rules the player has. `rev` is the live stamp unless a check
 * pins the one before.
 */
export function generateUntangle(seed: number, levelName?: UntangleLevelName | null): UntanglePuzzleData {
  const legal = !prePatternDec22Pinned();
  const pace = legal && levelPaceLive();
  const name = untangleLevelOf(levelName).name;
  const level = pace ? UNTANGLE_PACE_LEVELS[name] : untangleLevelOf(name);
  const rng = seededRng(seed);
  const { n } = level;
  // untangleRev 2's Expert moves only as many beads as par needs, so the layout they came from proves it.
  const moved = legal && level.name === "expert" ? UNTANGLE_EXPERT_MOVED[0]! + rng.below(UNTANGLE_EXPERT_MOVED[1]! - UNTANGLE_EXPERT_MOVED[0]! + 1) : level.moved;
  const span = UNTANGLE_U - 2 * UNTANGLE_EDGE;
  const spot = (): Pt => [UNTANGLE_EDGE + rng.below(span + 1), UNTANGLE_EDGE + rng.below(span + 1)];
  const minD = (level.sp / Math.sqrt(n)) * UNTANGLE_U;
  const gap = minD * level.gp;
  const far = 0.3 * UNTANGLE_U;
  for (let attempt = 0; attempt < 3000; attempt++) {
    const P: Pt[] = [];
    for (let tries = 0; P.length < n && tries < 4000; tries++) {
      const p = spot();
      if (P.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > minD)) P.push(p);
    }
    if (P.length < n) continue;
    const pairs: Array<[number, number, number]> = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j, Math.hypot(P[i]![0] - P[j]![0], P[i]![1] - P[j]![1])]);
    pairs.sort((x, y) => x[2] - y[2] || x[0] - y[0] || x[1] - y[1]);
    const E: Pt[] = [];
    const deg = new Array<number>(n).fill(0);
    for (const [i, j] of pairs) {
      if (deg[i]! >= 4 || deg[j]! >= 4) continue;
      if (!clear(P, [[i, j]], gap)) continue;
      if (untangleCrossings(P, [...E, [i, j]]).length) continue;
      E.push([i, j]);
      deg[i]!++;
      deg[j]!++;
    }
    if (deg.some((d) => d < 2)) continue;
    const seen = new Set([0]);
    const stack = [0];
    while (stack.length) {
      const v = stack.pop()!;
      for (const [a, b] of E) {
        const o = a === v ? b : b === v ? a : -1;
        if (o >= 0 && !seen.has(o)) {
          seen.add(o);
          stack.push(o);
        }
      }
    }
    if (seen.size < n) continue;
    // Several scrambles of one layout (a layout is costly to build).
    for (let shuffle = 0; shuffle < 30; shuffle++) {
      // The beads to move, in a seeded order; a bead with no allowed spot is passed over for the next.
      const pick: number[] = [];
      const S: Pt[] = P.map((p) => [p[0], p[1]]);
      for (const k of rng.shuffle([...Array(n).keys()])) {
        if (pick.length === moved) break;
        // Up to 24 allowed spots (far from home, apart from every bead and home, no thread over a bead): the one leaving the
        // crossings nearest the level's aim so far (`tangle` shared over the moved beads).
        const aim = Math.round((level.tangle * (pick.length + 1)) / moved);
        let best: { p: Pt; c: number } | null = null;
        let found = 0;
        for (let tries = 0; tries < 200 && found < 24; tries++) {
          const p = spot();
          if (Math.hypot(p[0] - P[k]![0], p[1] - P[k]![1]) < far) continue;
          if (![...S, ...P].every((q, m) => m % n === k || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.6 * minD)) continue;
          const was = S[k]!;
          S[k] = p;
          if (clear(S, E, gap)) {
            found++;
            const c = untangleCrossings(S, E).length;
            if (!best || Math.abs(c - aim) < Math.abs(best.c - aim)) best = { p, c };
          }
          S[k] = was;
        }
        if (best) {
          S[k] = best.p;
          pick.push(k);
        }
      }
      if (pick.length < moved) continue;
      // The careful order: each step, the bead whose return removes the most crossings.
      const order: number[] = [];
      const steps: Pt[][] = [S.map((p) => [p[0], p[1]])];
      let cur: Pt[] = S.map((p) => [p[0], p[1]]);
      let left = pick.slice();
      while (left.length) {
        let best: { k: number; c: number; T: Pt[] } | null = null;
        for (const k of left) {
          const T: Pt[] = cur.map((p) => [p[0], p[1]]);
          T[k] = [P[k]![0], P[k]![1]];
          const c = untangleCrossings(T, E).length;
          if (!best || c < best.c) best = { k, c, T };
        }
        order.push(best!.k);
        left = left.filter((k) => k !== best!.k);
        cur = best!.T;
        steps.push(cur);
      }
      const counts = steps.map((T) => untangleCrossings(T, E).length);
      if (counts[0]! < n * 1.4 || counts[moved - 1] === 0 || counts.some((c, i) => i > 0 && c > counts[i - 1]!)) continue;
      const inv = new Array<number>(n).fill(0);
      for (const [i, j] of untangleCrossings(S, E)) for (const v of [...E[i]!, ...E[j]!]) inv[v]!++;
      const pins = [...Array(n).keys()]
        .filter((k) => !pick.includes(k))
        .sort((a, b) => inv[b]! - inv[a]! || a - b)
        .slice(0, level.pins)
        .sort((a, b) => a - b);
      // Par: the lower bound, once drags of that many are found (or putting the moved beads back is that many).
      const lower = untangleLowerBound(S, E, pins, n);
      // Never a deal one or two lucky drags undo: at least 2 drags, and two in five of the beads moved.
      if (lower < untangleMinPar(level)) continue;
      let home: Pt[];
      let parOrder: number[];
      if (lower === moved) {
        home = P.map((p) => [p[0], p[1]]);
        parOrder = order;
      } else {
        const fewest = untangleFewest(S, E, pins, n, lower, { spacing: 0.5 * minD, gap: legal ? UNTANGLE_THREAD_GAP : 0 });
        if (!fewest) continue;
        home = S.map((p) => [p[0], p[1]]);
        fewest.beads.forEach((v, i) => (home[v] = fewest.spots[i]!));
        parOrder = fewest.beads;
      }
      if (legal) {
        const inOrder = untangleLegalOrder(S, E, pins, parOrder, home);
        if (!inOrder) continue;
        parOrder = inOrder;
      }
      const puzzle: UntanglePuzzleData = {
        type: "untangle",
        ...untangleShape(level),
        ...(legal ? { untangleRev: UNTANGLE_REV_LEGAL } : {}),
        par: lower,
        dots: S.map((p) => [p[0], p[1]]),
        edges: E.map(([a, b]) => [a, b]),
        pins,
        start: counts[0]!,
        home: home.map((p) => [p[0], p[1]]),
        order: parOrder,
        ...(level.name !== "normal" ? { level: level.name } : {}),
      };
      if (untangleDealProblems(puzzle).length) continue;
      return puzzle;
    }
  }
  throw new Error("untangle: no deal found");
}
