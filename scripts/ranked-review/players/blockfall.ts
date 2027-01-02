/** Blockzone blockfallRev 6: a stacker with human hands (a pause to look, a gap between gestures, a share of bad picks), written for this review over the sim's own landings. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_TURN, BF_ROWS, BF_W, bf6Resolve, bfApply, type BfState } from "../../../src/lib/arcade/blockfall";
import { arcade, type Players, type Rng, type Who } from "../lib";

interface Skill { look: number; gap: number; slip: number; fours: boolean; hold: boolean; deep: number; /** Sees what a cascade would clear. */ chains: boolean; tidy: number }
interface Press { k: number; a: number }
interface Land { presses: Press[]; after: BfState; v: number }
function shape(s: BfState, k: Skill): number {
  if (s.ended === 2) return -1e5;
  const b = s.board, h = new Array<number>(BF_W).fill(0);
  let holes = 0;
  for (let x = 0; x < BF_W; x++) for (let y = 0; y < BF_ROWS; y++) { if (b[y * BF_W + x]) h[x] ||= BF_ROWS - y; else if (h[x]) holes++; }
  const top = Math.max(...h), open = k.fours && top < 12, end = open ? BF_W - 1 : BF_W;
  let bump = 0, pits = 0;
  for (let x = 0; x < end; x++) {
    if (x + 1 < end) bump += Math.abs(h[x]! - h[x + 1]!);
    const pit = Math.min(x ? h[x - 1]! : 99, x + 1 < end ? h[x + 1]! : 99) - h[x]!;
    if (pit > 2) pits += pit - 2;
  }
  return k.tidy * (-9 * holes - 1.4 * bump - 5 * pits - (top > 10 ? 7 * (top - 10) : 0) - 0.25 * h.reduce((a, c) => a + c, 0) - (open ? 7 * h[BF_W - 1]! : 0));
}
const points = (rows: number) => [0, 9, 20, 32, 46][Math.min(4, rows)]!;
function landings(s: BfState, k: Skill): Land[] {
  const out: Land[] = [], starts: { st: BfState; pre: Press[] }[] = [{ st: s, pre: [] }];
  if (k.hold && !s.held) { const h = bfApply(s, { k: BF_INPUT_HOLD, a: 0 }); if (!h.ended) starts.push({ st: h, pre: [{ k: BF_INPUT_HOLD, a: 0 }] }); }
  for (const { st, pre } of starts) for (const turns of [[], [1], [1, 1], [-1]]) {
    const t = turns.reduce((q, a) => bfApply(q, { k: BF_INPUT_TURN, a }), st);
    if (t.rejects !== st.rejects) continue;
    for (let dx = 1 - BF_W; dx < BF_W; dx++) {
      const m = dx ? bfApply(t, { k: BF_INPUT_MOVE, a: dx }) : t;
      if (m.piece.x - t.piece.x !== dx) continue;
      const after = bf6Resolve(bfApply(m, { k: BF_INPUT_DROP, a: 0 }));
      const rows = after.lines - s.lines, gain = (after.pts ?? 0) - (s.pts ?? 0);
      const v = shape(after, k) + (k.fours ? 6 * (gain - 4.5 * rows) + 3 * rows + gain : k.chains ? 5 * gain - 4.5 * rows + points(rows) * 0.5 : points(rows));
      out.push({ presses: [...pre, ...turns.map((a) => ({ k: BF_INPUT_TURN, a })), ...(dx ? [{ k: BF_INPUT_MOVE, a: dx }] : []), { k: BF_INPUT_DROP, a: 0 }], after, v });
    }
  }
  return out.sort((a, b) => b.v - a.v);
}
function choose(s: BfState, k: Skill, rng: Rng): Press[] {
  const all = landings(s, k);
  if (!all.length) return [{ k: BF_INPUT_DROP, a: 0 }];
  if (rng.next() < k.slip) return all[Math.min(all.length - 1, 1 + rng.below(6))]!.presses;
  if (k.deep < 2) return all[0]!.presses;
  let best = all[0]!, top = -Infinity;
  for (const l of all.slice(0, 7)) { if (l.after.ended) continue; const n = landings(l.after, { ...k, hold: false })[0]; const v = l.v - shape(l.after, k) + (n?.v ?? -1e5); if (v > top) { top = v; best = l; } }
  return best.presses;
}
const stacker = (k: Skill): Who => async (p, rng, level) => {
  let last: any = null;
  const run = await arcade(() => {
    let piece = -1, next = 0, todo: Press[] = [];
    return (t, s: any) => {
      last = s;
      if (s.chain) return null;
      if (s.pieces !== piece) { piece = s.pieces; todo = choose(s, k, rng); next = t + Math.round(k.look * (0.75 + 0.5 * rng.next())); }
      if (t < next || !todo.length) return null;
      next = t + k.gap;
      const d = todo.shift()!;
      return { t, k: d.k, a: d.a, b: 0, c: 0, d: 0 };
    };
  })(p, rng, level);
  return { ...run, facts: { ends: last.tick / 60, toppedOut: last.ended === 2 ? 1 : 0, rows: last.lines, pieces: last.pieces, cascadeRows: last.chained ?? 0, fours: last.quads } };
};
const plain = (press: (s: any, t: number) => Press | null, every: number): Who => arcade(() => (t, s: any) => { if (s.chain || t % every) return null; const q = press(s, t); return q ? { t, k: q.k, a: q.a, b: 0, c: 0, d: 0 } : null; });
export default {
  about: "Beginner: looks 0.9 s at each piece, 0.25 s a gesture, a worse spot one time in four, never uses Hold, takes any row. Good: 0.45 s, 0.15 s, 1 in 14, uses Hold, looks for what a cascade clears. Master: 0.33 s, 0.13 s, 1 in 100, two pieces ahead, keeps the edge open for fours.",
  beginner: stacker({ look: 54, gap: 15, slip: 0.25, fours: false, hold: false, deep: 1, chains: false, tidy: 0.8 }),
  good: stacker({ look: 27, gap: 9, slip: 0.07, fours: false, hold: true, deep: 1, chains: true, tidy: 1 }),
  master: stacker({ look: 20, gap: 8, slip: 0.01, fours: true, hold: true, deep: 2, chains: true, tidy: 1 }),
  rules: {
    "drop every piece where it is": plain(() => ({ k: BF_INPUT_DROP, a: 0 }), 40),
    "left, middle, right in turn, no turning": plain((s) => { const to = [0, 3, 7][s.pieces % 3]!; return s.piece.x === to || s.tick % 80 === 0 ? { k: BF_INPUT_DROP, a: 0 } : { k: BF_INPUT_MOVE, a: to - s.piece.x }; }, 20),
    "good hands, never looks for a cascade": stacker({ look: 27, gap: 9, slip: 0.07, fours: false, hold: true, deep: 1, chains: false, tidy: 1 }),
    "good hands, goes for fours": stacker({ look: 27, gap: 9, slip: 0.07, fours: true, hold: true, deep: 1, chains: true, tidy: 1 }),
  },
} satisfies Players;
