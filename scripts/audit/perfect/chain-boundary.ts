/**
 * Live timing, contact and receipt measurements for Chain. The independent
 * chain-agreed-check retains its old full-speed constants until reviewed.
 */
import { deepStrictEqual } from "node:assert";
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { gradeAnswer } from "../../../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import {
  chainRules,
  chainBoardIndex,
  chainSnapMs,
  chainTimeLimitMs,
  chainWindowMs,
  replayChain,
  encodeChainAnswer,
  type ChainTap,
} from "../../../src/lib/duel/chain";
import { chainFullByS } from "../../../src/lib/duel/standard/attention";
import { chainField, chainHit } from "../../../src/components/puzzles/chain/chainField";
import { LEVELS } from "../../../src/lib/levels/levels";
import { chainMatch } from "./chain";

const N = Number(process.argv[2] ?? 400);
for (const level of LEVELS) {
  let proved = 0,
    late = 0,
    resets = 0,
    centres = 0,
    contacts = 0,
    edges = 0,
    wrong = 0;
  for (let i = 0; i < N; i++) {
    const seed = 47000 + i * 7919;
    const deal = () =>
      withSeededRandom(seed, () => generatePuzzle("chain", { bankSeed: seed, level }));
    const p = deal();
    if (p.type !== "chain") throw Error("No chain");
    deepStrictEqual(deal(), p, "Different deal from a room seed");
    const full = chainFullByS(p) * 1000,
      limit = chainTimeLimitMs(p),
      len = chainRules(p).length;
    const grade = (taps: ChainTap[], claim = limit - taps.at(-1)!.t, receive = claim) =>
      gradeAnswer(p, encodeChainAnswer({ taps, reason: "complete" }), claim, undefined, receive);
    const taps = Array.from({ length: len }, (_, k) => ({
      t: Math.round(((k + 1) * full) / len),
      node: chainMatch(p, k),
    }));
    const v = grade(taps);
    if (v.isCorrect && v.score === 200 && !v.errors) proved++;
    else throw Error(level + " boundary score " + v.score);
    const duplicate = [taps[0]!, { ...taps[0]!, t: taps[0]!.t + 36 }, ...taps.slice(1)];
    if (grade(duplicate).score !== 200) throw Error("Extra press on linked charm");
    const nextMs = [...taps.slice(0, -1), { node: taps.at(-1)!.node, t: full + 1 }];
    if (grade(nextMs).score !== 199) throw Error(level + " full speed one millisecond late");
    const slower = [...taps.slice(0, -1), { node: taps.at(-1)!.node, t: full + 300 }];
    if (grade(slower).score >= 200 || grade(slower, limit, limit - full - 300).score >= 200)
      throw Error("Late answer reached 200");
    late++;
    const replay = (list: ChainTap[], at: number) =>
      replayChain(p, { taps: list, reason: "timer" }, at);
    const window = taps[0]!.t + chainWindowMs(2, p);
    if (replay([taps[0]!], window).links !== 1 || replay([taps[0]!], window + 1).links !== 0)
      throw Error("Momentum boundary");
    const miss = { t: 500, node: (taps[0]!.node + 1) % p.boards[0]!.length };
    const resume = miss.t + chainSnapMs(p);
    const trial = [
      miss,
      { node: taps[0]!.node, t: resume - 1 },
      { node: taps[0]!.node, t: resume },
    ];
    deepStrictEqual(replay(trial, resume).recover?.outcomes, ["wrong", "ignored", "ok"]);
    resets++;
    const hand = [
      miss,
      ...taps.map((tap, k) => ({
        ...tap,
        t: resume + Math.round(((full - resume) * k) / (len - 1)),
      })),
    ];
    const retried = grade(hand);
    if (retried.score !== 195 || retried.errors !== 1 || !retried.isCorrect)
      throw Error("Wrong charge on retry");
    wrong++;
    for (const [w, h] of [
      [375, 503],
      [390, 648],
      [554, 622],
    ] as const) {
      const boards = p.boards.map((board) => chainField(board, w, h));
      for (let k = 0; k < len; k++) {
        const f = boards[chainBoardIndex(k, p)]!,
          id = taps[k]!.node;
        const { x, y } = f.places[id]!;
        for (const lift of [false, true]) {
          if (chainHit(f, x, y, lift) !== id) throw Error("Centre picked a neighbour");
          centres++;
        }
        // Pick both halves of an overlap. Ignore exact ties and three-way
        // crossings. Reversing the buttons must not change the chosen centre.
        const r0 = Math.round(f.size) / 2;
        for (let j = 0; j < f.places.length; j++) {
          if (j === id) continue;
          const neighbour = f.places[j]!;
          const dx = neighbour.x - x,
            dy = neighbour.y - y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) >= r0 * 1.98) continue;
          const xx = x + dx * 0.495,
            yy = y + dy * 0.495;
          if (
            f.places.some(
              (pt, n) =>
                n !== id &&
                n !== j &&
                Math.hypot(xx - pt.x, yy - pt.y) <= Math.hypot(xx - x, yy - y),
            )
          )
            continue;
          const reverse = { ...f, places: f.places.slice().reverse() };
          if (chainHit(f, xx, yy) !== id || chainHit(reverse, xx, yy) !== f.places.length - 1 - id)
            throw Error("Overlap followed paint order");
          edges++;
        }
        for (const [dx, dy] of [
          [0, 4],
          [4, 0],
          [0, -4],
          [-4, 0],
        ] as const) {
          const r = Math.round(f.size) / 2 + 4,
            xx = x + (dx * r) / 4,
            yy = y + (dy * r) / 4;
          if (
            xx >= 0 &&
            xx <= w &&
            yy >= 0 &&
            yy <= h &&
            f.places.every((c) => Math.hypot(c.x - xx, c.y - yy) >= r + 0.001 || c === f.places[id])
          ) {
            if (chainHit(f, xx, yy) !== id) throw Error("Unambiguous near miss rejected");
            contacts++;
          }
        }
      }
    }
  }
  console.log(level, JSON.stringify({ proved, late, resets, wrong, centres, contacts, edges }));
}
