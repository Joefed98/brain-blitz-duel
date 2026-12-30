/** Run the same 24-link path on either side of Easy's last full-speed millisecond.
 * Uses only valid taps, no breaks, the 60 check seeds and the server grade. */
import assert from "node:assert/strict";
import { chainMatch } from "./chain";
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { gradeAnswer } from "../../../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import { chainRules, chainTimeLimitMs, encodeChainAnswer } from "../../../src/lib/duel/chain";
import { chainFullByS } from "../../../src/lib/duel/standard/attention";

const times = [17_760, 18_999, 19_000, 19_001, 19_300, 20_000, 21_480, 24_000, 30_000];
const scores = times.map(() => new Map<number, number>());
for (let i = 0; i < 60; i++) {
  const seed = 47_000 + i * 7919;
  const p = withSeededRandom(seed, () =>
    generatePuzzle("chain", { bankSeed: seed, level: "easy" }),
  );
  if (p.type !== "chain") throw Error("Wrong game");
  const count = chainRules(p).length;
  assert.equal(count, 24);
  const path = Array.from({ length: count }, (_, k) => chainMatch(p, k));
  for (const [i, ms] of times.entries()) {
    const taps = path.map((node, k) => ({ node, t: Math.round(((k + 1) * ms) / count) }));
    const raw = encodeChainAnswer({ taps, reason: "complete" });
    const left = chainTimeLimitMs(p) - ms;
    const g = gradeAnswer(p, raw, left, undefined, left);
    assert.equal(g.errors, 0);
    assert.equal(g.isCorrect, true);
    assert.equal(g.score === 200, ms <= chainFullByS(p) * 1000);
    const results = scores[i]!;
    results.set(g.score, (results.get(g.score) ?? 0) + 1);
  }
}
for (const [i, ms] of times.entries()) console.log(ms, Object.fromEntries(scores[i]!));
