/**
 * The planning player that proves Tilt's tiltRev 15 deals (docs/arcade-standard/tilt.md "tiltRev 15"): it knows the maze
 * and plays it through the real sim with a thumb on the pad. Each step slides the thumb to a lean (full, or gentle enough
 * for a marble to stay in its dish) at ORACLE_PAD units a tick and holds it, and no new lean begins within `limit` ticks
 * of the last (HUMAN_LIMITS: 0.15 s to move once decided). A beam search takes one goal at a time: a key, one marble in
 * the dish, the other through the gate, each marble home; which marble does what is tried both ways and the quicker kept.
 * It never lets a marble fall and never lets go of a dish before its gate has locked.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { TILT_LEAN_R, tiltCellCentre, tiltFieldX, tiltLeanEvent, type Maze, type TiltLevel, type TiltState } from "../src/lib/arcade/tilt";
import { TILT_PLATE, tiltPlatesGame } from "../src/lib/arcade/tiltPlates";
import { ORACLE_PAD } from "./tilt-oracle";

type Ev = ArcadeInputEvent;
type Which = 0 | 1;
type Goal = { kind: "key" | "seat" | "pass" | "cup"; cell: number; which: Which; k: number };
interface Node {
  s: TiltState;
  log: Ev[];
  /** The tick the last slide began. */
  slid: number;
}

const SEARCHES = [
  { angles: 16, holds: [2, 8, 16, 28], beam: 10, depth: 60 },
  { angles: 24, holds: [1, 5, 10, 18, 30], beam: 28, depth: 90 },
];
/** The strongest lean the player trusts a dish against. */
const GENTLE = TILT_PLATE.hold - 6;
const WEIGHTS = [150, 500];

const body = (s: TiltState, which: Which) => (which === 0 ? (s.aHome ? null : { x: s.x, y: s.y, vx: s.vx, vy: s.vy }) : s.b && !s.bHome ? s.b : null);

function reached(s: TiltState, from: TiltState, g: Goal): boolean {
  if (s.level !== from.level || s.mazes > from.mazes) return g.kind === "cup";
  if (g.kind === "key") return Boolean((s.keysGot ?? 0) & (1 << g.k));
  if (g.kind === "seat") {
    // Settled in the dish, not only passing its rim.
    const b = body(s, g.which);
    const p = tiltCellCentre(s.list[s.level]!, g.cell);
    return Boolean((s.plateDown ?? 0) & (1 << g.k)) && !!b && Math.abs(b.x - p.x) + Math.abs(b.y - p.y) < 6 * 256 && Math.abs(b.vx) + Math.abs(b.vy) < 128;
  }
  if (g.kind === "pass") return Boolean((s.plateLock ?? 0) & (1 << g.k));
  return g.which === 0 ? !!s.aHome : !!s.bHome;
}

function distance(m: Maze, s: TiltState, g: Goal, field: readonly number[]): number {
  const b = body(s, g.which);
  if (!b) return 0;
  const i = Math.floor(b.x / m.cs);
  const j = Math.floor(b.y / m.cs);
  const c = i >= 0 && j >= 0 && i < m.n && j < m.n ? j * m.n + i : -1;
  const d = c >= 0 ? field[c]! : -1;
  if (d < 0) return 1e9;
  const t = tiltCellCentre(m, d === 0 ? g.cell : c);
  const off = Math.abs(b.x - t.x) + Math.abs(b.y - t.y);
  return d === 0 ? off : d * m.cs + off / 2;
}

function solver(game: ReturnType<typeof tiltPlatesGame>, limit: number) {
  /** One slide of the thumb to a lean, held. */
  const macro = (n: Node, lx: number, ly: number, hold: number, g: Goal): { node: Node; done: boolean } | null => {
    let s = n.s;
    const log = n.log.slice();
    let slid = n.slid;
    let started = false;
    let held = 0;
    for (let k = 0; k < 400; k++) {
      const t = s.tick + 1;
      const x = s.lx ?? 0;
      const y = s.ly ?? 0;
      let ev: Ev | null = null;
      if (x !== lx || y !== ly) {
        if (started || t - slid >= limit) {
          if (!started) slid = t;
          started = true;
          const nx = x + Math.max(-ORACLE_PAD, Math.min(ORACLE_PAD, lx - x));
          const ny = y + Math.max(-ORACLE_PAD, Math.min(ORACLE_PAD, ly - y));
          ev = tiltLeanEvent(nx, ny, t);
          log.push(ev);
        }
      } else if (held++ >= hold && t - slid >= limit) break;
      const next = game.step(s, ev) as TiltState;
      const fell = (next.falls ?? 0) > (s.falls ?? 0);
      s = next;
      if (fell) return null;
      if (reached(s, n.s, g)) return { node: { s, log, slid }, done: true };
      // The dish let go before the gate locked.
      if (g.kind === "pass" && !((s.plateDown ?? 0) & (1 << g.k))) return null;
      if (game.isOver(s) || s.level !== n.s.level) return null;
    }
    return { node: { s, log, slid }, done: false };
  };

  const leg = (start: Node, g: Goal, search: (typeof SEARCHES)[number], weight: number): Node | null => {
    if (reached(start.s, start.s, g)) return start;
    const m = start.s.list[start.s.level]!;
    const field = tiltFieldX(m, g.cell, g.kind === "pass" ? (start.s.keysGot ?? 0) | (1 << ((m.keys?.length ?? 0) + g.k)) : (start.s.keysGot ?? 0));
    // While a dish is held, gentle leans; otherwise full ones, and gentle ones to settle into the dish.
    const sizes = g.kind === "pass" ? [GENTLE, TILT_LEAN_R] : g.kind === "seat" ? [TILT_LEAN_R, 24] : [TILT_LEAN_R];
    let beam: Node[] = [start];
    const seen = new Set<string>();
    for (let depth = 0; depth < search.depth && beam.length; depth++) {
      const next: { node: Node; v: number }[] = [];
      let done: Node | null = null;
      for (const n of beam)
        for (let a = 0; a < search.angles; a++)
          for (const size of sizes) {
            const th = (a / search.angles) * Math.PI * 2;
            const lx = Math.round(Math.sin(th) * size);
            const ly = Math.round(Math.cos(th) * size);
            for (const hold of search.holds) {
              const r = macro(n, lx, ly, hold, g);
              if (!r) continue;
              if (r.done) {
                if (!done || r.node.s.tick < done.s.tick) done = r.node;
                continue;
              }
              const s = r.node.s;
              const b = body(s, g.which);
              if (!b) continue;
              const key = `${b.x >> 9},${b.y >> 9},${Math.sign(b.vx)}${Math.sign(b.vy)},${s.lx},${s.ly}`;
              if (seen.has(key)) continue;
              seen.add(key);
              next.push({ node: r.node, v: distance(m, s, g, field) + weight * (s.tick - start.s.tick) });
            }
          }
      if (done) return done;
      next.sort((p, q) => p.v - q.v);
      beam = next.slice(0, search.beam).map((e) => e.node);
    }
    return null;
  };

  const quicker = (a: Node | null, b: Node | null) => (a && b ? (b.s.tick < a.s.tick ? b : a) : (a ?? b));
  const play = (start: Node, goals: readonly Goal[]): Node | null => {
    let n: Node | null = start;
    for (const g of goals) {
      if (!n) return null;
      if (g.kind === "cup" && (n.s.level !== start.s.level || game.isOver(n.s))) continue;
      let best: Node | null = null;
      for (const w of WEIGHTS) best = quicker(best, leg(n, g, SEARCHES[0]!, w));
      n = best ?? leg(n, g, SEARCHES[1]!, WEIGHTS[0]!);
    }
    return n;
  };

  /** One maze from its first tick to its last, or null. */
  return (start: Node): Node | null => {
    const m = start.s.list[start.s.level]!;
    const two = (m.start2 ?? -1) >= 0;
    const who: Which[] = two ? [0, 1] : [0];
    const best = (n: Node | null, plans: Goal[][]): Node | null => (n ? plans.reduce<Node | null>((b, p) => quicker(b, play(n, p)), null) : null);
    const keys = (m.keys ?? []).map((cell, k) => who.map((which): Goal[] => [{ kind: "key", cell, which, k }]));
    const plates = (m.plates ?? []).map((cell, k) => {
      const g = 2 * ((m.keys?.length ?? 0) + k);
      const c = m.gates![g]!;
      const beyond = c + [1, m.n, -1, -m.n][m.gates![g + 1]!]!;
      return who.map((which): Goal[] => [{ kind: "seat", cell, which, k }, { kind: "pass", cell: beyond, which: (1 - which) as Which, k }]);
    });
    // The key first where the marbles can reach it before the plate's gate opens.
    const before = !m.plates || m.keys?.some((c) => tiltFieldX(m, c, 0)[m.start]! >= 0);
    let n: Node | null = start;
    for (const step of before ? [...keys, ...plates] : [...plates, ...keys]) n = best(n, step);
    const cup = (which: Which): Goal => ({ kind: "cup", cell: which ? m.exit2! : m.exit, which, k: 0 });
    return best(n, two ? [[cup(0), cup(1)], [cup(1), cup(0)]] : [[cup(0)]]);
  };
}

/** The oracle's run of a seed: its inputs, and the state where it stopped. */
export function tiltPlatesRun(seed: number, level: TiltLevel | undefined, limit: number): { events: Ev[]; state: TiltState } {
  const game = tiltPlatesGame(level);
  const solve = solver(game, limit);
  let n: Node = { s: game.init(seed) as TiltState, log: [], slid: -1000 };
  while (!game.isOver(n.s)) {
    const next = solve(n);
    if (!next) break;
    n = next;
  }
  return { events: n.log, state: n.s };
}
