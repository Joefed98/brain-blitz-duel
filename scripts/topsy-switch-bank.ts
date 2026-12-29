/**
 * Topsy-Turvy's boards on gravityRev 10 (22 Dec 2026, docs/gameplay/games/gravity.md): `bun scripts/topsy-switch-bank.ts`
 * writes src/lib/duel/topsySwitchBank.server.ts.
 *
 * A board is grown by playing it: blocks and balls are drawn, tilts are rolled, and each ball's cup goes on a square it
 * first rolls over, its switch firing there and then. A breadth-first search with the real switches then proves the fewest
 * tilts, and the board is kept only if its switches change the plan:
 *  - no ball drops on the opening tilt;
 *  - with any one switch dead, par can't be met; with the pivoting wall already turned at the deal, par can't be met
 *    either (its first place matters as well as its second);
 *  - filling a switch before every other cup can't be done in par (the obvious first move costs a tilt).
 * Expert boards also need a route in par whose own automatic roll fills another cup.
 */
import { writeFileSync } from "node:fs";
import { TOPSY_SWITCH_LEVELS } from "../src/lib/levels/pattern/gravity.levels";
import { topsyBarCells, topsyBarPath, topsyWallsNow, type TopsyBoard } from "../src/lib/duel/topsy";
import type { GravityDir } from "../src/lib/duel/types";

export const TOPSY_BANK_LEVELS = ["easy", "normal", "hard", "expert"] as const;
const DIRS: GravityDir[] = ["U", "R", "D", "L"];
const HOME = 100;
/** The next square in a tray direction (0 up, 1 right, 2 down, 3 left), or -1 at the edge. */
const NEXT = [0, 1, 2, 3].map((d) => Array.from({ length: 100 }, (_, c) => (d === 0 ? (c >= 10 ? c - 10 : -1) : d === 1 ? (c % 10 < 9 ? c + 1 : -1) : d === 2 ? (c < 90 ? c + 10 : -1) : c % 10 ? c - 1 : -1)));

export interface FastState { balls: number[]; turns: number; bar: 0 | 1 | 2 }
export interface FastMove { state: FastState; moved: boolean; dropped: number[]; autoDropped: boolean }

/** The same rules as topsy.ts topsyMove, written for the search (topsy-switch-check holds the two together). */
export function fastSim(b: TopsyBoard) {
  const fixed = new Uint8Array(100);
  for (const w of b.walls) fixed[w] = 1;
  const bars = b.bar ? [topsyBarCells(b.bar, false), topsyBarCells(b.bar, true)] : null;
  const path = b.bar ? topsyBarPath(b.bar) : [];
  const n = b.starts.length;
  const occ = new Uint8Array(100);
  const move = (s: FastState, dir: number): FastMove => {
    const balls = s.balls.slice();
    let { turns, bar } = s;
    const dropped: number[] = [], queue: { ball: number; dir: 1 | -1 }[] = [];
    let autoDropped = false;
    const roll = (screen: number, auto: boolean): boolean => {
      const d = (((screen - turns) % 4) + 4) % 4, next = NEXT[d]!;
      occ.set(fixed);
      if (bars) for (const c of bars[bar === 2 ? 1 : 0]!) occ[c] = 1;
      for (let i = 0; i < n; i++) occ[balls[i] === HOME ? b.holes[i]! : balls[i]!] = 1;
      const order: number[] = [];
      for (let i = 0; i < n; i++) if (balls[i] !== HOME) order.push(i);
      order.sort((x, y) => (d === 0 || d === 3 ? balls[x]! - balls[y]! : balls[y]! - balls[x]!));
      let moved = false;
      const now: number[] = [];
      for (const i of order) {
        let at = balls[i]!;
        occ[at] = 0;
        for (;;) {
          const to = next[at]!;
          if (to < 0 || occ[to]) break;
          at = to;
          moved = true;
          if (at === b.holes[i]) { now.push(i); break; }
        }
        occ[at] = 1;
        balls[i] = now.includes(i) ? HOME : at;
      }
      now.sort((x, y) => x - y);
      for (const i of now) {
        dropped.push(i);
        if (auto) autoDropped = true;
        if (b.bar?.ball === i) bar = 1;
        const spin = b.spins?.find((q) => q.ball === i);
        if (spin) queue.push(spin);
      }
      if (bar === 1 && !balls.some((c) => path.includes(c))) bar = 2;
      return moved;
    };
    const moved = roll(dir, false);
    while (queue.length && balls.some((c) => c !== HOME)) {
      turns += queue.shift()!.dir;
      roll(2, true);
    }
    return { state: { balls, turns: ((turns % 4) + 4) % 4, bar }, moved, dropped, autoDropped };
  };
  return { move, start: (): FastState => ({ balls: b.starts.slice(), turns: 0, bar: 0 }) };
}

const keyOf = (s: FastState) => String.fromCharCode(...s.balls, 200 + s.turns, 210 + s.bar);
/** Fewest tilts and one route, or null if none within `max`. `allow` prunes moves; `cap` bounds the search (null then too, and `capped` set). */
export function fewestTilts(b: TopsyBoard, max: number, allow?: (before: FastState, m: FastMove) => boolean, cap = 400_000): { min: number; route: GravityDir[]; capped?: true } | null {
  const sim = fastSim(b);
  const states = [sim.start()], from = [-1], via = [-1], depth = [0];
  const seen = new Set([keyOf(states[0]!)]);
  for (let i = 0; i < states.length; i++) {
    if (depth[i]! >= max) return null;
    if (states.length > cap) return { min: -1, route: [], capped: true };
    for (let d = 0; d < 4; d++) {
      const m = sim.move(states[i]!, d);
      if (!m.moved || (allow && !allow(states[i]!, m))) continue;
      const k = keyOf(m.state);
      if (seen.has(k)) continue;
      seen.add(k);
      states.push(m.state); from.push(i); via.push(d); depth.push(depth[i]! + 1);
      if (m.state.balls.every((c) => c === HOME)) {
        const route: GravityDir[] = [];
        for (let w = states.length - 1; w > 0; w = from[w]!) route.unshift(DIRS[via[w]!]!);
        return { min: route.length, route };
      }
    }
  }
  return null;
}

/** What the switches do to the board's plan (every one true on a kept board). */
export function switchTests(b: TopsyBoard, par: number): { dead: boolean; early: boolean; order: boolean; chain: boolean } {
  const none = (x: TopsyBoard, allow?: (s: FastState, m: FastMove) => boolean) => fewestTilts(x, par, allow) === null;
  const { bar, spins, ...rest } = b;
  const switches = [...(bar ? [bar.ball] : []), ...(spins ?? []).map((s) => s.ball)];
  const deads: TopsyBoard[] = [];
  if (bar) deads.push({ ...rest, walls: [...b.walls, ...topsyBarCells(bar, false)], ...(spins ? { spins } : {}) });
  for (const s of spins ?? []) deads.push({ ...rest, ...(bar ? { bar } : {}), spins: spins!.filter((x) => x !== s) });
  const turned: TopsyBoard | null = bar ? { ...rest, walls: [...b.walls, ...topsyBarCells(bar, true)], ...(spins ? { spins } : {}) } : null;
  // The first cup filled is a switch: a first drop of anything else is barred.
  const order = none(b, (s, m) => s.balls.includes(HOME) || !m.dropped.length || switches.includes(m.dropped[0]!));
  let chain = true;
  if (bar && spins?.length) {
    const r = fewestTilts(b, par)!.route, sim = fastSim(b);
    let s = sim.start();
    chain = false;
    for (const d of r) { const m = sim.move(s, DIRS.indexOf(d)); if (m.autoDropped) chain = true; s = m.state; }
  }
  return { dead: deads.every((x) => none(x)), early: turned === null || none(turned), order, chain };
}

export function writeTopsyEntry(b: TopsyBoard, min: number, route: string): string {
  const bar = b.bar ? `${b.bar.at}${b.bar.across ? "h" : "v"}${b.bar.dir === 1 ? "+" : "-"}${b.bar.ball}` : "";
  const spins = (b.spins ?? []).map((s) => `${s.ball}${s.dir === 1 ? "+" : "-"}`).join(".");
  return [b.walls.join("."), b.starts.join("."), b.holes.join("."), min, route, bar, spins].join("|");
}

if (import.meta.main) {
  let a = 0x5eed10;
  const rand = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const mix = <T>(x: T[]) => { for (let i = x.length - 1; i > 0; i--) { const j = int(0, i); [x[i], x[j]] = [x[j]!, x[i]!]; } return x; };
  const only = process.argv[2];
  const body = TOPSY_BANK_LEVELS.filter((l) => !only || l === only).map((level) => {
    const L = TOPSY_SWITCH_LEVELS[level], list: string[] = [], mins: Record<number, number> = {}, why: Record<string, number> = {};
    const no = (k: string) => { why[k] = (why[k] ?? 0) + 1; };
    const t0 = Date.now();
    let grown = 0;
    while (list.length < L.bank && Date.now() - t0 < 900_000) {
      const used = new Set<number>();
      const board: TopsyBoard = { walls: [], starts: [], holes: Array.from({ length: L.balls }, () => -2), stars: [], homeBlocks: true };
      const kinds = mix(Array.from({ length: L.balls }, (_, i) => i));
      if (L.bar) {
        const bar = { at: int(1, 8) * 10 + int(1, 8), across: rand() < 0.5, dir: (rand() < 0.5 ? 1 : -1) as 1 | -1, ball: kinds.pop()! };
        board.bar = bar;
        for (const c of [...topsyBarCells(bar, false), ...topsyBarPath(bar)]) used.add(c);
      }
      if (L.spins) board.spins = Array.from({ length: L.spins }, () => ({ ball: kinds.pop()!, dir: (rand() < 0.5 ? 1 : -1) as 1 | -1 })).sort((x, y) => x.ball - y.ball);
      const cells = mix(Array.from({ length: 100 }, (_, c) => c).filter((c) => !used.has(c)));
      board.starts = cells.splice(0, L.balls);
      board.walls = cells.splice(0, int(...L.walls)).sort((x, y) => x - y);
      for (const c of [...board.starts, ...board.walls]) used.add(c);
      // Play it: each ball's cup goes on a square it has not rolled over before.
      const been = board.starts.map((c) => new Set([c]));
      let s = fastSim(board).start(), last = -1, planted = 0;
      // A cup the opening tilt reaches would be an immediate finish.
      const standing = topsyWallsNow(board, { balls: board.starts, starMask: 0 });
      board.starts.forEach((c, i) => NEXT.forEach((next) => { for (let at = next[c]!; at >= 0 && !standing.has(at); at = next[at]!) been[i]!.add(at); }));
      const length = int(L.minTilts[0], L.minTilts[1] + 1);
      for (let step = 0; step < length + 4 && planted < L.balls; step++) {
        const dirs = mix([0, 1, 2, 3].filter((d) => d !== last)).filter((d) => fastSim(board).move(s, d).moved);
        if (!dirs.length) break;
        const d = dirs[0]!;
        if (step > 0) {
          const left = length - step, want = Math.ceil((L.balls - planted) / Math.max(1, left));
          for (const i of mix(s.balls.flatMap((c, j) => (c === HOME ? [] : [j]))).slice(0, want)) {
            // The squares ball i rolls over on this tilt, as the board stands.
            const after = fastSim(board).move({ ...s, balls: s.balls }, d);
            if (after.state.balls[i] === HOME) continue;
            const tray = (((d - s.turns) % 4) + 4) % 4;
            const run: number[] = [];
            for (let c = NEXT[tray]![s.balls[i]!]!; c >= 0 && !board.walls.includes(c) && !s.balls.includes(c); c = NEXT[tray]![c]!) run.push(c);
            const open = run.filter((c) => !used.has(c) && !been[i]!.has(c));
            if (!open.length) continue;
            board.holes[i] = open[int(0, open.length - 1)]!;
            used.add(board.holes[i]!);
            planted++;
          }
        }
        const m = fastSim(board).move(s, d);
        for (let i = 0; i < L.balls; i++) {
          const x = Math.min(s.balls[i]!, 99), y = m.state.balls[i]!;
          if (s.balls[i] === HOME || y === HOME) continue;
          if (Math.floor(x / 10) === Math.floor(y / 10)) for (let c = Math.min(x, y); c <= Math.max(x, y); c++) been[i]!.add(c);
          else if (x % 10 === y % 10) for (let c = Math.min(x, y); c <= Math.max(x, y); c += 10) been[i]!.add(c);
          else been[i]!.add(y);
        }
        s = m.state;
        last = d;
      }
      if (planted < L.balls) continue;
      grown++;
      const sim = fastSim(board);
      if ([0, 1, 2, 3].some((d) => sim.move(sim.start(), d).dropped.length)) { no("opening drop"); continue; }
      const found = fewestTilts(board, L.minTilts[1], undefined, 150_000);
      if (!found || found.capped || found.min < L.minTilts[0]) { no(found?.capped ? "capped" : found ? "short" : "long"); continue; }
      if (L.bar || L.spins) {
        const t = switchTests(board, found.min), bad = (Object.keys(t) as (keyof typeof t)[]).find((k) => !t[k]);
        if (bad) { no(bad); continue; }
      }
      mins[found.min] = (mins[found.min] ?? 0) + 1;
      list.push(writeTopsyEntry(board, found.min, found.route.join("")));
    }
    console.log(`${level}: ${list.length} of ${grown} in ${Math.round((Date.now() - t0) / 1000)} s; pars ${JSON.stringify(mins)}; refused ${JSON.stringify(why)}`);
    if (!only && list.length < L.bank) throw new Error(`${level}: too few`);
    return `  ${level}: [\n${list.map((x) => `    ${JSON.stringify(x)},`).join("\n")}\n  ],`;
  });
  if (!only) writeFileSync("src/lib/duel/topsySwitchBank.server.ts", `/** Topsy-Turvy's boards on gravityRev 10, by scripts/topsy-switch-bank.ts: "blocks|starts|cups|par|route|wall|tray switches". */\nexport const TOPSY_SWITCH_BANK: Record<"easy" | "normal" | "hard" | "expert", readonly string[]> = {\n${body.join("\n")}\n};\n`);
}
