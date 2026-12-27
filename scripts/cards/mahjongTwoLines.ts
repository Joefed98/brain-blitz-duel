/**
 * Person-like lines on mahjongRev 7's boards (scripts only, never shipped; scripts/mahjong-two-deals.ts). A line looks for
 * an open pair (the fewer on view, the longer it looks: the skill-band bot's own scan, for a good player), takes the one
 * that frees most, with some seeded noise, and when no pair is open takes back its last four and picks more loosely.
 *
 *  - `forgiving`: the share of lines that clear without ever running out of pairs.
 *  - `first[b]`: the lines that lift bridge `b` first (the other's keystones left alone until then): how many of them
 *    clear inside the clock, and their mean time. `gap` is how much quicker the better first bridge is, in seconds.
 *  - `twins[b]`: of the tiles seen under bridge `b`, how many have a match outside both bridges. It is what a player can
 *    read off the board to tell the better one.
 *  - `open`: the pairs on view, on average, along the free lines.
 */
import { mahjongBridgeDown, mahjongLayoutFor, mahjongMoves, mahjongRelease, MAHJONG_REV_TWO, MAHJONG_TWO_SECONDS, MAHJONG_TWO_STACKS, mahjongTwoDig, type MahjongBridgeDeal } from "../../src/lib/arcade/mahjong";

function lcg(x: number): () => number {
  let s = x >>> 0;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return (s >>> 4) / 268435456;
  };
}

/** A good player's look for a pair with one on view, two taps, and the wait on finding none (seconds). */
const FIND = 3;
const TAPS = 0.9;
const STUCK = 2;

export interface MahjongTwoRead {
  forgiving: number;
  first: readonly { clears: number; seconds: number }[];
  quick: number;
  gap: number;
  twins: readonly number[];
  open: number;
}

export function mahjongTwoRead(deal: Pick<MahjongBridgeDeal, "face" | "bridges" | "keys" | "stack">, seed: number, lines = 24): MahjongTwoRead {
  const board = { rev: MAHJONG_REV_TWO, bridges: deal.bridges, keys: deal.keys, stack: deal.stack! };
  const lay = mahjongLayoutFor({ ...board, face: deal.face });
  const play = (u: () => number, hold: number): { seconds: number; stuck: number; open: number } => {
    let face = deal.face.slice();
    const past: number[][] = [];
    let seconds = 1;
    let stuck = 0;
    let left = face.length;
    let views = 0;
    let turns = 0;
    while (left > 0 && seconds < MAHJONG_TWO_SECONDS) {
      const held = hold >= 0 && mahjongBridgeDown(face, lay, hold);
      const moves = mahjongMoves(face, lay).filter((m) => !held || !deal.keys[1 - hold]!.includes(m[0]));
      if (!moves.length) {
        stuck++;
        if (!past.length) return { seconds: MAHJONG_TWO_SECONDS, stuck, open: views / Math.max(1, turns) };
        const back = Math.min(past.length, 2 + 2 * stuck);
        face = past[past.length - back]!;
        past.length -= back;
        left += 2 * back;
        seconds += STUCK + 0.3 * back;
        continue;
      }
      views += moves.length;
      turns++;
      let best = moves[0]!;
      let bestV = -Infinity;
      for (const m of moves) {
        const r = mahjongRelease({ ...board, face }, m[0], m[1]);
        const v = 2 * r.tiles.length + 2 * r.bridges.length + (lay.slots[m[0]]!.z + lay.slots[m[1]]!.z) / 2 + u() * (1.5 + 2.5 * stuck);
        if (v > bestV) {
          bestV = v;
          best = m;
        }
      }
      past.push(face);
      face = face.slice();
      face[best[0]] = -1;
      face[best[1]] = -1;
      left -= 2;
      seconds += (FIND * 3) / (moves.length + 2) + TAPS;
    }
    return { seconds: Math.min(MAHJONG_TWO_SECONDS, seconds), stuck, open: views / turns };
  };
  const run = (hold: number) => {
    const u = lcg(seed ^ 0x51f15e);
    return Array.from({ length: lines }, () => play(u, hold));
  };
  const free = run(-1);
  const forgiving = free.filter((r) => r.stuck === 0).length / lines;
  const dig = mahjongTwoDig(MAHJONG_TWO_STACKS[deal.stack!]!);
  const twins = deal.bridges.map((b) => b.slots.filter((s) => deal.face.some((f, i) => f === deal.face[s] && dig[i]! >= 0)).length);
  const first = [0, 1].map((b) => {
    const all = run(b);
    return { clears: all.filter((r) => r.seconds < MAHJONG_TWO_SECONDS).length / lines, seconds: all.reduce((n, r) => n + r.seconds, 0) / lines };
  });
  const quick = first[0]!.seconds <= first[1]!.seconds ? 0 : 1;
  return { forgiving, first, quick, gap: first[1 - quick]!.seconds - first[quick]!.seconds, twins, open: free.reduce((n, r) => n + r.open, 0) / lines };
}
