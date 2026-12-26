/** Matchmaker pairRev 6 (docs/gameplay/games/pairmatch.md): the deal, the preview, memory mistakes and 200 on every deal. */
import { PAIR_PLAY_LEVELS, PAIR_REV_PLAY } from "../../src/lib/duel/attentionPlay/matchmaker";
import { pairsOf } from "../../src/lib/duel/attentionLevels";
import { pairPreviewMs } from "../../src/lib/duel/attentionRedesign";
import { encodePairFlips, sameCard } from "../../src/lib/duel/pairmatch";
import { PAIR_SWEEP_FLIP_MS, pairSweep } from "../../src/lib/duel/pairSweep";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import type { PairPuzzleData } from "../../src/lib/duel/types";
import { LEVELS, dealAt, dealsPerLevel, extraOf, gradeAnswer, norm, type Fail } from "./lib";

const WANT = { easy: [16, 4], normal: [30, 6], hard: [42, 8], expert: [56, 10] } as const;

export function checkPair(fail: Fail): string {
  let deals = 0;
  const slowest: string[] = [];
  for (const level of LEVELS) {
    const [count, look] = WANT[level];
    const fullBy = PAIR_PLAY_LEVELS[level].fullByS * 1000;
    let most = 0;
    for (let i = 0; i < dealsPerLevel(150, 1500); i++) {
      const seed = 9_101 + i * 41;
      const p = dealAt("pairmatch", level, seed) as PairPuzzleData;
      const tag = `pairmatch ${level} seed ${seed}`;
      deals++;
      const limit = puzzleTimeLimitMs(p);
      if (p.pairRev !== PAIR_REV_PLAY || p.gold) { fail(`${tag}: pairRev ${p.pairRev}, gold ${norm(p.gold)}`); continue; }
      if (p.cards.length !== count || pairsOf(p) !== count / 2) fail(`${tag}: ${p.cards.length} cards`);
      if (pairPreviewMs(p) !== look * 1000 || limit !== look * 1000 + 90_000) fail(`${tag}: a ${pairPreviewMs(p)} ms look in a ${limit} ms round`);
      const faces = new Map<string, number>();
      for (const c of p.cards) faces.set(`${c.shape}|${c.colour}`, (faces.get(`${c.shape}|${c.colour}`) ?? 0) + 1);
      if (faces.size !== count / 2 || [...faces.values()].some((n) => n !== 2)) fail(`${tag}: the faces are not pairs`);

      // A perfect memory that never uses the opening look, turning a card each 0.4 s (pairSweep.ts), beats the full-speed time.
      const { flips } = pairSweep(p.cards, undefined);
      most = Math.max(most, flips.length);
      if (flips.length * PAIR_SWEEP_FLIP_MS > fullBy) fail(`${tag}: ${flips.length} flips don't fit the full-speed time`);
      const perfect = gradeAnswer(p, encodePairFlips(flips), 90_000 - fullBy);
      if (perfect.score !== 200 || !perfect.isCorrect || extraOf(perfect)["memoryMisses"] !== 0) fail(`${tag}: a perfect memory scores ${perfect.score} ${norm(perfect.extra)}`);
      if (gradeAnswer(p, encodePairFlips(flips), 0).score !== 170) fail(`${tag}: a finish on the bell isn't 150 + 20`);
      // The look is never part of the speed: anything left beyond the play clock is worth no more than the whole of it.
      if (gradeAnswer(p, encodePairFlips(flips), limit).score !== 200) fail(`${tag}: over 200 inside the look`);

      if (i >= 12) continue;
      // The page's example: a card and a different one, then its partner with a wrong card: one mistake; an unseen partner: none.
      const a = 0;
      const partner = p.cards.findIndex((c, k) => k !== a && sameCard(c, p.cards[a]));
      const others = p.cards.map((_, k) => k).filter((k) => k !== a && k !== partner);
      const x = others[0]!;
      const y = others.find((k) => k !== x && !sameCard(p.cards[k], p.cards[x]))!;
      const slip = [a, x, partner, y];
      // Then every pair straight off, each a match (so no further mistake).
      const pairsLeft = p.cards.flatMap((c, k) => { const t = p.cards.findIndex((d, j) => j > k && sameCard(c, d)); return t < 0 ? [] : [k, t]; });
      const oneSlip = gradeAnswer(p, encodePairFlips([...slip, ...pairsLeft]), 90_000 - fullBy);
      if (extraOf(oneSlip)["memoryMisses"] !== 1 || oneSlip.score !== 198) fail(`${tag}: one forgotten partner scores ${oneSlip.score} ${norm(oneSlip.extra)}`);
      const first = gradeAnswer(p, encodePairFlips([a, x]), 0);
      if (extraOf(first)["memoryMisses"] !== 0 || extraOf(first)["mismatches"] !== 1 || extraOf(first)["flips"] !== 2) fail(`${tag}: a first look reads ${norm(first.extra)}`);
      const many = gradeAnswer(p, encodePairFlips([...Array.from({ length: 14 }, () => slip).flat(), ...pairsLeft]), 90_000 - fullBy);
      if (many.score !== 180) fail(`${tag}: the memory points don't stop at none (${many.score})`);
      // A second tap on the same first card and taps on matched cards change nothing.
      const pair = [a, a, a, partner, a, partner];
      const kept = gradeAnswer(p, encodePairFlips(pair), 0);
      if (kept.score !== Math.round((130 * 2) / count) || extraOf(kept)["flips"] !== 2) fail(`${tag}: one pair scores ${kept.score}, flips ${norm(extraOf(kept)["flips"])}`);
      const short = gradeAnswer(p, encodePairFlips(flips.slice(0, -2)), 0);
      if (short.isCorrect || short.score > 130 || short.score !== Math.round((130 * (count / 2 - 1)) / (count / 2))) fail(`${tag}: one pair short scores ${short.score}`);
      if (gradeAnswer(p, "", 0).score !== 0) fail(`${tag}: an untouched run scores`);
    }
    slowest.push(`${level} ${most} flips, ${(fullBy / most / 1000).toFixed(2)} s each`);
  }
  return `pairmatch: ${deals} deals reach 200 (most flips a perfect memory needs, and the time full speed leaves: ${slowest.join("; ")})`;
}
