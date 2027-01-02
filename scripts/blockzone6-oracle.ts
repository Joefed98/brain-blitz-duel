/**
 * Blockzone's oracle on blockfallRev 6 (22 Dec 2026; docs/arcade-standard/blockfall.md "blockfallRev 6"): play that reaches
 * 200 on a seed inside Joe's human limits (scripts/blockfall-limited-oracle.ts): the first gesture REACT_TICKS (0.25 s)
 * after a piece can move, and every gesture (hold, turn, drag, flick) GAP_TICKS (0.15 s) after the one before.
 *
 * It knows what the screen shows (the piece, the reserve, the next three) and searches a few pieces ahead with a beam,
 * playing every landing's whole cascade through the sim (`bf6Resolve`), keeping a well at the right edge for fours. Each
 * choice is then played through the level's own sim at the ticks its gestures land, so the log is a phone's.
 *
 *   bun scripts/blockzone6-oracle.ts [n] [level,…]
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  BF6_CORE_MAX, BF_CHECKPOINT_INTERVAL, BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_TURN, BF_ROWS, BF_W, bf6Resolve, bfApply, bfCells, bfCheckpoint, bfGhostY,
  blockfallGameFor, BLOCKFALL_REV_CASCADE, type BfState,
} from "../src/lib/arcade/blockfall";
import { encodeBlockfallRun, replayBlockfallRun, type BlockfallResult } from "../src/lib/duel/blockfall";
import type { Level } from "../src/lib/levels/levels";
import { GAP_TICKS, REACT_TICKS } from "./blockfall-limited-oracle";

interface Move {
  k: number;
  a: number;
}
interface Land {
  moves: Move[];
  after: BfState;
}
const TURNS: readonly Move[][] = [[], [{ k: BF_INPUT_TURN, a: 1 }], [{ k: BF_INPUT_TURN, a: 1 }, { k: BF_INPUT_TURN, a: 1 }], [{ k: BF_INPUT_TURN, a: -1 }]];
/** The turns of each shape that differ. */
const DISTINCT = [2, 1, 4, 2, 2, 4, 4];

/** Every distinct landing from `s`, each played through to the next piece. */
function landings(s: BfState): Land[] {
  const out: Land[] = [];
  const seen = new Set<string>();
  const starts: { st: BfState; pre: Move[] }[] = [{ st: s, pre: [] }];
  if (!s.held) {
    const h = bfApply(s, { k: BF_INPUT_HOLD, a: 0 });
    if (!h.ended && h.piece.shape !== s.piece.shape) starts.push({ st: h, pre: [{ k: BF_INPUT_HOLD, a: 0 }] });
  }
  for (const { st, pre } of starts)
    for (const turns of DISTINCT[st.piece.shape] === 1 ? [TURNS[0]!] : DISTINCT[st.piece.shape] === 2 ? [TURNS[0]!, TURNS[1]!] : TURNS) {
      let t = st;
      for (const m of turns) t = bfApply(t, m);
      if (t.rejects !== st.rejects) continue;
      for (let dx = -BF_W + 1; dx < BF_W; dx++) {
        const m = dx === 0 ? t : bfApply(t, { k: BF_INPUT_MOVE, a: dx });
        if (m.piece.x - t.piece.x !== dx) continue;
        const y = bfGhostY(m.board, m.piece);
        const key = `${pre.length}:${bfCells(m.piece.shape, m.piece.turn).map(([cx, cy]) => (y + cy) * BF_W + m.piece.x + cx).sort((p, q) => p - q)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const after = bf6Resolve(bfApply(m, { k: BF_INPUT_DROP, a: 0 }));
        out.push({ moves: [...pre, ...turns, ...(dx ? [{ k: BF_INPUT_MOVE, a: dx }] : []), { k: BF_INPUT_DROP, a: 0 }], after });
      }
    }
  return out;
}

const WELL = BF_W - 1;
/** A state's worth: its points, then a low, flat, solid stack with the right column open for fours. */
function worth(s: BfState): number {
  if (s.ended === 1) return 1e6 - s.pieces;
  if (s.ended === 2) return -1e6;
  const b = s.board;
  const h = new Array<number>(BF_W).fill(0);
  let holes = 0;
  let deep = 0;
  for (let x = 0; x < BF_W; x++) {
    for (let y = 0; y < BF_ROWS; y++) {
      if (b[y * BF_W + x]) {
        if (!h[x]) h[x] = BF_ROWS - y;
      } else if (h[x]) {
        holes++;
        deep += Math.min(4, h[x]! - (BF_ROWS - y));
      }
    }
  }
  let bump = 0;
  let max = 0;
  let pits = 0;
  for (let x = 0; x < WELL; x++) {
    max = Math.max(max, h[x]!);
    if (x + 1 < WELL) bump += Math.abs(h[x]! - h[x + 1]!);
    const left = x > 0 ? h[x - 1]! : 99;
    const right = x + 1 < WELL ? h[x + 1]! : 99;
    const pit = Math.min(left, right) - h[x]!;
    if (pit >= 3) pits += pit - 2;
  }
  let ready = 0;
  for (let y = BF_ROWS - 1; y >= 0; y--) {
    let full = !b[y * BF_W + WELL];
    for (let x = 0; x < WELL && full; x++) if (!b[y * BF_W + x]) full = false;
    if (!full) break;
    ready++;
  }
  const bar = s.hold === 0 ? 1 : 0;
  return 6 * ((s.pts ?? 0) - 4.5 * s.lines) + 3 * s.lines + (s.pts ?? 0) - 9 * holes - 1.5 * deep - 1.2 * bump - 6 * pits + 4 * Math.min(8, ready) + 5 * bar - 7 * h[WELL]! - (max > 11 ? 8 * (max - 11) : 0) - 0.4 * max;
}

/** The best next landing: a beam `width` wide over the pieces the screen shows. */
function plan(s: BfState, width: number, depth: number): Land | null {
  let beam = landings(s).map((l) => ({ first: l, s: l.after, v: worth(l.after) }));
  if (!beam.length) return null;
  for (let d = 1; d < depth; d++) {
    beam.sort((a, b) => b.v - a.v);
    beam = beam.slice(0, width);
    if (beam[0]!.s.ended === 1) break;
    const next: typeof beam = [];
    for (const b of beam) {
      if (b.s.ended) {
        next.push(b);
        continue;
      }
      for (const l of landings(b.s)) next.push({ first: b.first, s: l.after, v: worth(l.after) });
    }
    if (!next.length) break;
    beam = next;
  }
  let best = beam[0]!;
  for (const b of beam) if (b.v > best.v) best = b;
  return best.first;
}

export interface Blockzone6Oracle {
  events: ArcadeInputEvent[];
  raw: string;
  result: BlockfallResult;
}

export function blockzone6OracleRun(seed: number, level: Level, width = 4, depth = 2, rev: number = BLOCKFALL_REV_CASCADE): Blockzone6Oracle {
  const game = blockfallGameFor(rev, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  let queue: { t: number; k: number; a: number }[] = [];
  let planned = -1;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    if (!s.chain && planned !== s.pieces) {
      planned = s.pieces;
      const best = plan(s, width, depth);
      const last = events[events.length - 1]?.t ?? -99;
      const from = Math.max(t - 1 + REACT_TICKS, last + GAP_TICKS);
      queue = best ? best.moves.map((m, i) => ({ t: from + i * GAP_TICKS, ...m })) : [];
    }
    let ev: ArcadeInputEvent | null = null;
    if (queue.length && queue[0]!.t === t) {
      const m = queue.shift()!;
      ev = { t, k: m.k, a: m.a, b: 0, c: 0, d: 0 };
      recordInput(events, ev, game.inputRanges);
    }
    s = game.step(s, ev);
    if (s.tick % BF_CHECKPOINT_INTERVAL === 0) checkpoints.push(bfCheckpoint(s));
  }
  const raw = encodeBlockfallRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { events, raw, result: replayBlockfallRun(seed, raw, rev, level) };
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 6);
  const [width, depth] = [Number(process.argv[4] ?? 4), Number(process.argv[5] ?? 2)];
  for (const level of (process.argv[3]?.split(",") ?? ["easy", "normal", "hard", "expert"]) as Level[]) {
    const t0 = performance.now();
    const rows = Array.from({ length: n }, (_, i) => blockzone6OracleRun(4000 + i * 7919, level, width, depth).result);
    const full = rows.filter((r) => r.score === BF6_CORE_MAX);
    console.log(`${level}: ${full.length}/${n} at 200 (${rows.map((r) => `${r.score}${r.flagged ? "!" : ""}${r.score === 200 ? `@${Math.round(r.state.endTick / 60)}s` : r.toppedOut ? "x" : ""}/${r.pieces}p/${r.quads}q/${r.state.chained}c`).join(" ")}), ${Math.round((performance.now() - t0) / n)} ms a run`);
  }
}
