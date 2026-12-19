/**
 * Tilt tiltRev 8: the oracle, a player that knows the whole maze and plays it through the real sim (and so
 * through the server's replay): for every maze it walks the par tour's waypoints in order (the two quick stars,
 * then the gold star and key as the tour meets them, then the blue cup, then in maze 3 the amber cup), and
 * reaches each one by a beam search over held tilts turned at a finger's speed (`ORACLE_FINGER` px a tick,
 * re-gripping at the screen's edges as a hand does). It never lets the marble it is steering fall in.
 *
 *   bun scripts/tilt-oracle.ts [--from=0] [--seeds=260] [--rev=8|10|11|12] [--write=<file>]   # per seed: the oracle's score
 *
 * tilt-expand-check replays stored oracle runs; this script proves every seed can be played to 200.
 */
import { appendFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { tiltLeanGame, tiltLeanLevelGame, tiltLeanEvent, TILT_LEAN_R, TILT_REV_LEAN, tiltThreeGame, tiltLevelGameV13, TILT_REV_THREE, tiltCellCentre, tiltCheckpoint, tiltBigGame, tiltExpandGame, tiltLevelGame, type TiltLevel, tiltFieldX, tiltParGame, tiltParWalksX, tiltStdGame, tiltWalkTurnsX, TILT_CHECKPOINT_INTERVAL, TILT_INPUT_DRAG, TILT_REV_BIG, TILT_REV_EXPAND, TILT_REV_PAR, TILT_REV_STD, type Maze, type TiltState } from "../src/lib/arcade/tilt";
import { decodeTiltRun, encodeTiltRun, replayTiltRun } from "../src/lib/duel/tilt";
import { GAME_BY_TYPE } from "./arcade-skill-bands/games";

/**
 * The game the oracle plays: tiltRev 8's (the bank's proofs), tiltRev 10's (`oracleRun(seed, TILT_REV_STD)`: four
 * mazes, no quick stars) or tiltRev 11's (`oracleRun(seed, TILT_REV_PAR)`: tiltRev 10's mazes with no gold stars, so
 * its waypoints are the keys and cups; a perfect run is every maze within par and no fall).
 */
let game = tiltExpandGame;
const TURN = 65536;
const ANG_PER_PX = 91;
/** Finger speed (world px a tick, ≈ 12 phone px: a quick, controlled spin). */
export const ORACLE_FINGER = 12;
/** Search sizes: a quick one first, then a wider, deeper one for a leg the first cannot solve. */
const SEARCHES = [
  { angles: 16, holds: [2, 8, 16, 28], beam: 10, depth: 60 },
  { angles: 24, holds: [1, 4, 8, 14, 22, 34], beam: 30, depth: 120 },
];
/** What a tick is worth against distance in the beam (FP; a cell is 7,680). */
/** The time weights tried for each leg (the quickest plan found is kept). */
const ORACLE_TICKS = (process.env.OT ?? "150,400,900").split(",").map(Number);

type Ev = ArcadeInputEvent;
const wrap = (d: number) => ((((d + TURN / 2) % TURN) + TURN) % TURN) - TURN / 2;

/** The drag that turns the disc toward `target` this tick (a re-grip at the edges), or null when there. */
function dragToward(s: TiltState, target: number): Omit<Ev, "t"> | null {
  const need = wrap(target - s.angle);
  const px = Math.round(need / ANG_PER_PX);
  if (px === 0) return null;
  const step = Math.max(-ORACLE_FINGER, Math.min(ORACLE_FINGER, px));
  const gripped = s.lastC >= 0;
  const next = s.lastA + step;
  if (!gripped || next < 8 || next > 432) return { k: TILT_INPUT_DRAG, a: step > 0 ? 40 : 400, b: 0, c: (s.lastC + 1 + 256) % 256, d: 0 };
  return { k: TILT_INPUT_DRAG, a: next, b: 0, c: s.lastC, d: 0 };
}

/**
 * tiltRev 14 (the pad leans the disc): the thumb's top speed on the pad, lean units a tick on each axis (the pad's
 * radius is TILT_LEAN_R = 64 units, 40 phone px at 390 × 844, so 16 units ≈ 10 px a tick: a full reversal across the
 * pad takes 8 ticks). The oracle leans fully toward each direction it tries.
 */
export const ORACLE_PAD = 16;

/** The full lean toward an angle (65536 a turn; the sim's own pull: x = sin, y = cos, as the turning disc's). */
export function leanFor(target: number): { lx: number; ly: number } {
  const a = (target / TURN) * Math.PI * 2;
  return { lx: Math.round(Math.sin(a) * TILT_LEAN_R), ly: Math.round(Math.cos(a) * TILT_LEAN_R) };
}

/** The pad event that moves the thumb toward the lean for `target` this tick, or null when it is there. */
function leanToward(s: TiltState, target: number, t: number): Ev | null {
  const want = leanFor(target);
  const x = s.lx ?? 0;
  const y = s.ly ?? 0;
  if (x === want.lx && y === want.ly) return null;
  const nx = x + Math.max(-ORACLE_PAD, Math.min(ORACLE_PAD, want.lx - x));
  const ny = y + Math.max(-ORACLE_PAD, Math.min(ORACLE_PAD, want.ly - y));
  return tiltLeanEvent(nx, ny, t);
}

interface Node {
  s: TiltState;
  log: Ev[];
}

type Goal = { kind: "quick" | "star" | "key" | "cup"; cell: number; which: 0 | 1 };

function body(s: TiltState, which: 0 | 1) {
  if (which === 0) return s.aHome ? null : { x: s.x, y: s.y };
  return s.b && !s.bHome ? { x: s.b.x, y: s.b.y } : null;
}

function reached(s: TiltState, s0: TiltState, g: Goal): boolean {
  if (s.level !== s0.level || s.mazes > s0.mazes) return g.kind === "cup";
  if (g.kind === "quick") return (s.quickTaken ?? 0) > (s0.quickTaken ?? 0);
  if (g.kind === "star") return (s.stars ?? 0) > (s0.stars ?? 0);
  if (g.kind === "key") return (s.keysTaken ?? 0) > (s0.keysTaken ?? 0);
  return g.which === 0 ? !!s.aHome : !!s.bHome;
}

/** How far the steered marble is from the goal (FP): cells along the maze times a cell, and its place in the cell. */
function distance(m: Maze, s: TiltState, g: Goal, field: number[]): number {
  const b = body(s, g.which);
  if (!b) return 0;
  const i = Math.floor(b.x / m.cs);
  const j = Math.floor(b.y / m.cs);
  const c = i >= 0 && j >= 0 && i < m.n && j < m.n ? j * m.n + i : -1;
  const d = c >= 0 ? field[c]! : -1;
  if (d < 0) return 1e9;
  const t = tiltCellCentre(m, g.cell);
  if (d === 0) return Math.abs(b.x - t.x) + Math.abs(b.y - t.y);
  return d * m.cs + Math.abs(b.x - ((c % m.n) * m.cs + m.cs / 2)) / 2 + Math.abs(b.y - (Math.trunc(c / m.n) * m.cs + m.cs / 2)) / 2;
}

/**
 * Human limits (D6, 22 Nov 2026; HUMAN_LIMITS: about 0.15 s to move once decided): with `limitTicks` set, every held
 * tilt lasts at least that many ticks from its first drag to the next decision (a new decision no more often than
 * every 0.15 s; Tilt's world is known and deterministic, so there is nothing to react to late). 0: as before.
 */
let limitTicks = 0;

/** The tick the log's last gesture (a run of events on consecutive ticks) began. */
function gestureStart(log: readonly Ev[]): number {
  let i = log.length - 1;
  while (i > 0 && log[i - 1].t === log[i].t - 1) i--;
  return log[i].t;
}

/** Steps a node by one held tilt (turn there, then hold), stopping early once the goal is reached. */
function macro(n: Node, target: number, hold: number, g: Goal): { node: Node; done: boolean; fell: boolean } {
  let s = n.s;
  const log = n.log.slice();
  const s0 = n.s;
  let held = 0;
  for (let k = 0; k < 400 && !game.isOver(s); k++) {
    const t = s.tick + 1;
    // tiltRev 14: the thumb slides on the pad toward the lean (the sim clamps it inside the pad's circle).
    let drag = s.lean ? leanToward(s, target, t) : dragToward(s, target);
    // tiltRev 14: a new slide on the pad (not the tick after the last event) waits until limitTicks after the last
    // slide began, so a quick goal never lets the next decision come sooner than the human limit.
    const wait = !!drag && !!s.lean && limitTicks > 0 && log.length > 0 && log[log.length - 1].t !== t - 1 && t - gestureStart(log) < limitTicks;
    if (wait) drag = null;
    else if (!drag && held++ >= hold && k >= limitTicks) break;
    let ev: Ev | null = null;
    if (drag) {
      ev = { ...drag, t };
      log.push(ev);
    }
    const next = game.step(s, ev);
    // tiltRev 11 (a clean run pays): a fall of either marble is a dead branch; older stamps watch the steered one only.
    const fell = s.parClean ? (next.falls ?? 0) > (s.falls ?? 0) : g.which === 0 ? (next.holdA ?? 0) !== (s.holdA ?? 0) : (next.holdB ?? 0) !== (s.holdB ?? 0);
    s = next;
    if (fell && s.level === s0.level) return { node: { s, log }, done: false, fell: true };
    if (reached(s, s0, g)) return { node: { s, log }, done: true, fell: false };
  }
  return { node: { s, log }, done: false, fell: false };
}

/** Beam search from `start` to the goal; null when no plan is found in the depth. */
function solveLeg(start: Node, g: Goal, search = SEARCHES[0]!, tickWeight = ORACLE_TICKS[0]!): Node | null {
  const { angles: ANGLES, holds: HOLDS, beam: BEAM, depth: DEPTH } = search;
  const m = start.s.list[start.s.level]!;
  const field = tiltFieldX(m, g.kind === "cup" ? (g.which === 0 ? m.exit : m.exit2!) : g.cell, start.s.keysGot ?? 0);
  let beam: Node[] = [start];
  const seen = new Set<string>();
  for (let depth = 0; depth < DEPTH && beam.length; depth++) {
    const next: { node: Node; v: number }[] = [];
    for (const n of beam) {
      for (let a = 0; a < ANGLES; a++) {
        const target = Math.round((a * TURN) / ANGLES);
        for (const hold of HOLDS) {
          const r = macro(n, target, hold, g);
          if (r.fell || game.isOver(r.node.s) && !r.done) continue;
          if (r.done) return r.node;
          const s = r.node.s;
          const b = body(s, g.which);
          // The steered marble went home, or the maze ended, before the goal: a dead branch.
          if (!b || s.level !== start.s.level) continue;
          const key = `${Math.floor(b.x / 640)},${Math.floor(b.y / 640)},${Math.sign(s.vx)}${Math.sign(s.vy)},${s.lean ? `${s.lx},${s.ly}` : (s.angle >> 12) & 15}`;
          if (seen.has(key)) continue;
          seen.add(key);
          next.push({ node: r.node, v: distance(m, s, g, field) + tickWeight * (s.tick - start.s.tick) });
        }
      }
    }
    next.sort((x, y) => x.v - y.v);
    beam = next.slice(0, BEAM).map((x) => x.node);
  }
  return null;
}

/** The waypoints of the maze being played, in the par tour's order. */
function waypoints(m: Maze): Goal[] {
  const walks = tiltParWalksX(m);
  const out: Goal[] = walks.quick.map((q) => ({ kind: "quick" as const, cell: q.star, which: 0 as const }));
  const seen = new Set<number>();
  for (const c of walks.tour) {
    if (seen.has(c)) continue;
    seen.add(c);
    if ((m.stars ?? []).includes(c)) out.push({ kind: "star", cell: c, which: 0 });
    if ((m.keys ?? []).includes(c)) out.push({ kind: "key", cell: c, which: 0 });
  }
  out.push({ kind: "cup", cell: m.exit, which: 0 });
  if ((m.start2 ?? -1) >= 0) out.push({ kind: "cup", cell: m.exit2!, which: 1 });
  return out;
}

/** Plays a seed; returns the log and the server's score for it. */
/** Plays the goals in order from `node`; null when a leg finds no plan. */
function playGoals(node: Node, m: Maze, level: number, goals: Goal[]): Node | null {
  for (const g of goals) {
    if (game.isOver(node.s)) return node;
    // Already taken on the way (either marble may take an item), or the marble is home.
    if (g.kind === "quick" && node.s.quickGot?.[(m.quick ?? []).indexOf(g.cell)]) continue;
    if (g.kind === "star" && node.s.starGot?.[(m.stars ?? []).indexOf(g.cell)]) continue;
    if (g.kind === "key" && (node.s.keysGot ?? 0) & (1 << (m.keys ?? []).indexOf(g.cell))) continue;
    if (g.kind === "cup" && (node.s.level !== level || (g.which === 0 ? node.s.aHome : node.s.bHome))) continue;
    let r: Node | null = null;
    for (const w of ORACLE_TICKS) {
      const x = solveLeg(node, g, SEARCHES[0], w);
      if (x && (!r || x.s.tick < r.s.tick)) r = x;
    }
    r ??= solveLeg(node, g, SEARCHES[1]);
    if (!r) {
      if (process.env.ODBG) console.error(`level ${level}: no plan to ${g.kind} ${g.cell} at tick ${node.s.tick}`);
      return null;
    }
    node = r;
  }
  return node;
}

/** Plays a seed; returns the log and the server's score for it. */
export function oracleRun(seed: number, rev: number = TILT_REV_EXPAND, level?: TiltLevel, opts: { limitTicks?: number } = {}): { raw: string; score: number; state: TiltState } {
  limitTicks = opts.limitTicks ?? 0;
  // Levels (stage 3, tiltRev 12 only): the level's game (its own mazes, pars and speed line). tiltRev 13's Normal: its three mazes.
  // D6: a level on tiltRev 13 plays TILT_LEVELS_V13. Changed with Joe's approval, 27 Nov 2026.
  game = rev === TILT_REV_LEAN && level ? tiltLeanLevelGame(level) : rev === TILT_REV_LEAN ? tiltLeanGame : rev === TILT_REV_THREE && level ? tiltLevelGameV13(level) : rev === TILT_REV_THREE && !level ? tiltThreeGame : rev === TILT_REV_BIG && level ? tiltLevelGame(level) : rev === TILT_REV_BIG ? tiltBigGame : rev === TILT_REV_PAR ? tiltParGame : rev === TILT_REV_STD ? tiltStdGame : tiltExpandGame;
  let node: Node = { s: game.init(seed), log: [] };
  for (let level = 0; level < node.s.list.length && !game.isOver(node.s); level++) {
    const m = node.s.list[level]!;
    const goals = waypoints(m);
    const cups = goals.filter((g) => g.kind === "cup");
    const taken = playGoals(node, m, level, goals.filter((g) => g.kind !== "cup"));
    if (!taken) break;
    // The cups in the quicker order (in maze 3 either marble may go home first).
    let best: Node | null = null;
    for (const order of cups.length === 2 ? [cups, [cups[1]!, cups[0]!]] : [cups]) {
      const r = playGoals(taken, m, level, order);
      if (r && (r.s.level !== level || game.isOver(r.s)) && (!best || r.s.tick < best.s.tick)) best = r;
    }
    if (!best) break;
    node = best;
  }
  // Replay the log from the start exactly as the phone records it, then through the server.
  const checkpoints: unknown[] = [];
  const byTick = new Map(node.log.map((e) => [e.t, e]));
  let s = game.init(seed);
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    if (s.tick % TILT_CHECKPOINT_INTERVAL === 0) checkpoints.push(tiltCheckpoint(s));
  }
  const raw = encodeTiltRun({ seed, claimedScore: game.score(s), events: node.log, endTick: s.tick, checkpoints: checkpoints as never });
  const r = replayTiltRun(seed, raw, rev, level);
  game = tiltExpandGame;
  limitTicks = 0;
  return { raw, score: r.flagged ? -1 : r.score, state: r.state };
}

/** Per maze: its par walks (cells, turns) and when the run took each quick star and finished (ticks into the maze). */
function mazeStats(seed: number, raw: string) {
  const events = (JSON.parse(JSON.stringify(decodeTiltRun(raw)!.events)) as Ev[]);
  const byTick = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const out: Record<string, unknown>[] = s.list.map((m) => {
    const w = tiltParWalksX(m);
    let joined: number[] = [];
    for (const leg of w.quick) joined = joined.length ? [...joined, ...leg.walk.slice(1)] : leg.walk;
    const quickLegs = w.quick.map((leg, i) => {
      const upTo = w.quick.slice(0, i + 1).reduce<number[]>((a, l) => (a.length ? [...a, ...l.walk.slice(1)] : l.walk), []);
      return { star: leg.star, cells: upTo.length - 1, turns: tiltWalkTurnsX(m, upTo) };
    });
    const all = joined.length ? [...joined, ...w.tour.slice(1)] : w.tour;
    return { quickLegs, cells: all.length - 1, turns: tiltWalkTurnsX(m, all), amberCells: Math.max(0, w.amber.length - 1), amberTurns: tiltWalkTurnsX(m, w.amber), par: m.par, quickAt: m.quickAt, taken: {} as Record<number, number>, t: -1 };
  });
  let at = 0;
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const prev = s;
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    const m = prev.list[prev.level]!;
    (m.quick ?? []).forEach((c, k) => {
      if (s.quickGot?.[k] && !prev.quickGot?.[k] && s.level === prev.level) (out[prev.level]!.taken as Record<number, number>)[c] = s.tick - at;
    });
    if (s.mazes > prev.mazes) {
      out[prev.level]!.t = s.tick - at;
      at = s.tick;
    }
  }
  return out;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const from = Number(opt("from") ?? 0);
  const seeds = Number(opt("seeds") ?? 260);
  const spec = GAME_BY_TYPE.get("tilt" as never)!;
  const out = opt("out");
  const keep: { seed: number; raw: string; score: number }[] = [];
  for (let n = from; n < from + seeds; n++) {
    const seed = spec.seedFor(n);
    const t0 = performance.now();
    const r = oracleRun(seed, Number(opt("rev") ?? TILT_REV_EXPAND));
    const s = r.state;
    const line: Record<string, unknown> = { n, seed, score: r.score, mazes: s.mazes, stars: s.stars, ...(s.parClean ? { pars: s.parsMet, falls: s.falls, mazeTicks: s.mazeTicks, par: s.list.map((m) => m.par) } : {}), quick: s.quickTaken, quickPts: s.quickPts, pace: s.pace, end: s.endedTick, ms: Math.round(performance.now() - t0) };
    if (opt("stats")) line.mazeStats = mazeStats(seed, r.raw);
    console.log(JSON.stringify(line));
    if (out) appendFileSync(out, JSON.stringify(line) + "\n");
    if (r.score === 200 && keep.length < 3) keep.push({ seed, raw: r.raw, score: r.score });
  }
  const w = opt("write");
  if (w && keep.length) writeFileSync(w, gzipSync(JSON.stringify({ runs: keep })));
}
