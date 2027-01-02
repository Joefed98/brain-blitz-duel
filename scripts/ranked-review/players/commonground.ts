/** Common Ground: time to spot the shared symbol grows with the symbols on a card (a search), plus slips. */
import { COMMON_GROUND_LOCK_MS, commonSymbol, encodeCommonGroundTaps, type CommonGroundTap } from "../../../src/lib/duel/commonGround";
import { puzzleTimeLimitMs } from "../../../src/lib/duel/registry";
import type { Players, Who } from "../lib";
const spot = (base: number, each: number, slip: number): Who => (p, rng) => {
  const taps: CommonGroundTap[] = []; const limit = puzzleTimeLimitMs(p); let t = 600, right = 0;
  for (let i = 0; i + 1 < p.cards.length; ) {
    const both = commonSymbol(p.cards[i], p.cards[i + 1])!, n = p.cards[i].length;
    t += base + each * n * rng.next() * 2;
    if (t > limit) break;
    if (rng.next() < slip) { taps.push({ s: p.cards[i].find((s: number) => s !== both), t }); t += COMMON_GROUND_LOCK_MS; continue; }
    taps.push({ s: both, t }); right++; i++;
  }
  return { answer: encodeCommonGroundTaps(taps), msLeft: 0, facts: { pairs: right } };
};
const guess = (gap: number): Who => (p, rng) => {
  const taps: CommonGroundTap[] = []; const limit = puzzleTimeLimitMs(p); let t = 600;
  for (let i = 0; i + 1 < p.cards.length && t < limit; ) {
    const both = commonSymbol(p.cards[i], p.cards[i + 1])!, s = p.cards[i][rng.int(0, p.cards[i].length - 1)];
    taps.push({ s, t });
    if (s === both) { i++; t += gap; } else t += COMMON_GROUND_LOCK_MS + gap;
  }
  return { answer: encodeCommonGroundTaps(taps), msLeft: 0 };
};
export default {
  beginner: spot(900, 420, 0.1), good: spot(700, 230, 0.04), master: spot(550, 120, 0.01),
  rules: { "tap any symbol, as fast as it allows": guess(200), "tap any symbol each second": guess(1000) },
  about: "A search model: 0.9 s plus 0.42 s a symbol on the card and 10 slips in 100 (beginner), 0.7 plus 0.23 s and 4 (good), 0.55 plus 0.12 s and 1 (master).",
} satisfies Players;
