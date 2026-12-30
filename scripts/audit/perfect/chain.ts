/**
 * Chain timings, progress, scoring and board geometry on the same Practice seeds.
 * Unlike the earlier D3 players, both hands here keep going after a break.
 */
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import {
  chainBoardIndex,
  chainBlockOf,
  chainRequiredAt,
  chainReversedAt,
  chainRules,
  chainTimeLimitMs,
  chainWindowMs,
  CHAIN_SNAP_MS,
  encodeChainAnswer,
  replayChain,
  type ChainTap,
} from "../../../src/lib/duel/chain";
import type { ChainPuzzleData } from "../../../src/lib/duel/types";
import { chainField } from "../../../src/components/puzzles/chain/chainField";
import { LEVELS } from "../../../src/lib/levels/levels";
import { replayAudit } from "./replay";

export function chainMatch(p: ChainPuzzleData, k: number) {
  const index = chainBoardIndex(k, p),
    required = chainRequiredAt(p, k)!;
  const hits = p.boards[index]!.flatMap((n, i) =>
    n.shape === required.shape && n.colour === required.colour ? [i] : [],
  );
  if (hits.length !== 1) throw Error("No single valid charm");
  return hits[0]!;
}
function play(p: ChainPuzzleData, pace: number, miss: number | null = null) {
  const taps: ChainTap[] = [],
    block = chainBlockOf(p),
    length = chainRules(p).length,
    limit = chainTimeLimitMs(p);
  let k = 0,
    t = 0;
  let failed = false,
    flowing = false;
  while (k < length) {
    const gap = pace + (k % block === 0 ? 300 : 0) + (chainReversedAt(p, k) ? 120 : 0);
    if (flowing && gap > chainWindowMs(k + 1, p)) {
      t += chainWindowMs(k + 1, p) + CHAIN_SNAP_MS;
      k = Math.floor(k / block) * block;
      flowing = false;
      continue;
    }
    t += gap;
    if (t > limit) break;
    const node = chainMatch(p, k);
    if (!failed && k === miss) {
      const start = Math.floor(k / block) * block;
      const used = new Set(Array.from({ length: k - start }, (_, j) => chainMatch(p, start + j)));
      const wrong = p.boards[chainBoardIndex(k, p)]!.findIndex(
        (_, i) => !used.has(i) && i !== node,
      );
      taps.push({ node: wrong, t });
      k = start;
      failed = true;
      flowing = false;
      t += CHAIN_SNAP_MS;
    } else {
      taps.push({ node, t });
      k++;
      flowing = true;
    }
  }
  const reason = k === length ? "complete" : "timer";
  const left = k === length ? limit - t : 0;
  const raw = encodeChainAnswer({ taps, reason });
  const replay = replayChain(p, { taps, reason });
  if (replay.links !== k || replay.recover?.wrong !== Number(failed))
    throw Error("Different progress from replay");
  return { raw, left, k, t: taps.at(-1)?.t ?? 0 };
}

if (import.meta.main) {
  const audit = replayAudit();
  const N = Number(process.argv.find((a) => a.startsWith("--n="))?.slice(4) ?? 120);
  for (const level of LEVELS) {
    const stats: Record<string, number[]> = {};
    const record = (key: string, n: number) => (stats[key] ??= []).push(n);
    let smallest = 100,
      overlap = 0,
      total = 0,
      maxRepeat = 0,
      boards = 0,
      order = 0,
      solo = 0,
      perfect = 0;
    for (let i = 0; i < N; i++) {
      const seed = 41030 + 7919 * i;
      const p = withSeededRandom(seed, () =>
        generatePuzzle("chain", { level, bankSeed: seed }),
      ) as ChainPuzzleData;
      const block = chainBlockOf(p),
        links = chainRules(p).length;
      for (let b = 0; b < p.boards.length; b++) {
        const board = p.boards[b]!,
          l = b * block,
          counts = new Map<string, number>();
        const needed = new Set<number>();
        for (let j = 0; j < block; j++) needed.add(chainMatch(p, l + j));
        if (needed.size !== block) throw Error("Repeated claim");
        board.forEach((n) => {
          const key = n.colour + n.shape;
          counts.set(key, (counts.get(key) ?? 0) + 1);
        });
        maxRepeat = Math.max(maxRepeat, ...counts.values());
        if ([...counts.values()].filter((c) => c === 1).length === block) solo++;
        boards++;
        if (b && chainMatch(p, l) === chainMatch(p, l - 1)) order++;
        for (const [w, h] of [
          [375, 503],
          [390, 648],
          [554, 622],
        ] as const) {
          const { size, places } = chainField(board, w, h);
          smallest = Math.min(smallest, size);
          const hit = Math.max(44, Math.round(size));
          for (let a = 0; a < places.length; a++) {
            const at = places[a]!;
            if (at.x < hit / 2 || at.x > w - hit / 2 || at.y < hit / 2 || at.y > h - hit / 2)
              throw Error("Offscreen charm");
            if (
              places.some(
                (o, j) => j > a && Math.abs(o.x - at.x) < hit && Math.abs(o.y - at.y) < hit,
              )
            )
              overlap++;
            total++;
          }
        }
      }
      for (const [key, pace, miss] of [
        ["good", 820, null],
        ["great", 665, null],
        ["fast", 560, null],
        ["greatBreak", 665, block + 2],
        ["late", 1000, null],
        ["proof", 530, null],
      ] as const) {
        const { raw, t, left } = play(p, pace, miss);
        const g = audit.grade(p, raw, left, undefined, left);
        if (key === "proof") {
          if (g.score !== 200 || !g.isCorrect) throw Error("No 200 " + level + " " + t);
          perfect++;
        }
        record(key, g.score);
        if (i === 0) record(key + "Ms", t);
      }
    }
    const means = Object.fromEntries(
      Object.entries(stats).map(([k, v]) => [
        k,
        +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2),
      ]),
    );
    console.log(
      level,
      JSON.stringify({
        means,
        gap: means.great! - means.good!,
        perfect,
        boards,
        maxRepeat,
        solo,
        order,
        smallest,
        overlap,
        total,
      }),
    );
  }
  audit.close();
}
