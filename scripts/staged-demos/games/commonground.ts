import { commonSymbol } from "../../../src/lib/duel/commonGround";
import type { Play } from "../lib";

/** Played straight through: the stage keeps no taps, and counts no pair found sooner than 150 ms after it comes up. */
export default (async (d) => {
  const cards = d.puzzle.cards as number[][];
  const shared = (pair: number) => commonSymbol(cards[pair]!, cards[pair + 1]!);
  const on = (card: number, s: number) => `[data-card="${card}"] [data-symbol="${s}"]`;
  await d.clip("Tap the picture on both cards", async () => {
    await d.wait(1500);
    await d.tap(on(1, shared(0)), { after: 1200 });
  });
  await d.clip("A new card comes each time", async () => {
    await d.wait(900);
    await d.tap(on(1, shared(1)), { after: 1600 });
    await d.tap(on(3, shared(2)), { after: 1300 });
  });
  await d.clip("It may be turned or resized", async () => {
    await d.wait(400);
    await d.light("ring", [on(3, shared(3)), on(4, shared(3))], 2000, { round: true, pad: -4 });
    await d.wait(2300);
    await d.tap(on(4, shared(3)), { after: 1200 });
  });
  await d.clip("A wrong tap locks the cards", async () => {
    await d.wait(700);
    const only = cards[5]!.find((s) => !cards[4]!.includes(s) && s !== shared(5))!;
    await d.tap(on(5, only), { after: 2100 });
  });
}) satisfies Play;
