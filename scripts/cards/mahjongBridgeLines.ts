/**
 * Person-like lines on mahjongRev 6's boards (scripts only, never shipped; scripts/mahjong-bridge-deals.ts): each turn a
 * line takes the open pair that frees most (a tile freed 2, a bridge lifted 2 more, half the pair's layers), with some
 * seeded noise, and never undoes. A deal's forgiveness is the share of lines that clear it.
 */
import { mahjongFree, mahjongLayoutFor, mahjongMoves, mahjongRelease, type MahjongBridgeDeal, MAHJONG_REV_BRIDGES } from "../../src/lib/arcade/mahjong";

function lcg(x: number): () => number {
  let s = x >>> 0;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return s / 4294967296;
  };
}

/** The share of `lines` noisy freeing-first lines that clear the deal without an Undo. */
export function mahjongBridgeForgiveness(deal: Pick<MahjongBridgeDeal, "face" | "bridges" | "keys">, seed: number, lines = 24): number {
  const u = lcg(seed ^ 0x51f15e);
  const board = { rev: MAHJONG_REV_BRIDGES, bridges: deal.bridges, keys: deal.keys };
  const lay = mahjongLayoutFor({ ...board, face: deal.face });
  let clears = 0;
  for (let l = 0; l < lines; l++) {
    const face = deal.face.slice();
    let left = face.length;
    while (left > 0) {
      const moves = mahjongMoves(face, lay);
      if (!moves.length) break;
      let best = moves[0]!;
      let bestV = -Infinity;
      for (const m of moves) {
        const r = mahjongRelease({ ...board, face }, m[0], m[1]);
        const v = 2 * r.tiles.length + 2 * r.bridges.length + (lay.slots[m[0]]!.z + lay.slots[m[1]]!.z) / 2 + u() * 1.5;
        if (v > bestV) {
          bestV = v;
          best = m;
        }
      }
      face[best[0]] = -1;
      face[best[1]] = -1;
      left -= 2;
    }
    if (left === 0) clears++;
  }
  return clears / lines;
}

/** Tiles open on a board (for the check's counts). */
export const mahjongOpenTiles = (deal: Pick<MahjongBridgeDeal, "face" | "bridges" | "keys">): number => {
  const lay = mahjongLayoutFor({ rev: MAHJONG_REV_BRIDGES, ...deal });
  return deal.face.filter((_, i) => mahjongFree(deal.face, i, lay)).length;
};
