import { commonSymbol } from "../../../src/lib/duel/commonGround";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

export default (async (d, notes) => {
  const cards = d.puzzle.cards as number[][];
  const shared = (pair: number) => commonSymbol(cards[pair]!, cards[pair + 1]!);
  const on = (card: number, s: number) => `[data-card="${card}"] [data-symbol="${s}"]`;
  await d.wait(900);
  notes.top = await pageBox(d, ['[data-card="0"]']);
  notes.bottom = await pageBox(d, ['[data-card="1"]']);
  notes.both = await pageBox(d, ['[data-card="0"]', '[data-card="1"]']);
  const note = async (pair: number) => {
    notes[`a${pair}`] = await pageBox(d, [on(pair, shared(pair))], -2);
    notes[`b${pair}`] = await pageBox(d, [on(pair + 1, shared(pair))], -2);
  };
  await note(0);
  await d.clip("goal", async () => {
    await d.wait(900);
    await d.tap(on(1, shared(0)), { after: 900 });
  });
  await d.wait(700);
  await d.tap(on(1, shared(1)), { after: 1100 });
  await note(2);
  await d.clip("shape", async () => {
    await d.wait(500);
    await d.tap(on(3, shared(2)), { after: 900 });
  });
  await d.wait(500);
  await note(3);
  await d.clip("carry", async () => {
    await d.wait(500);
    await d.tap(on(4, shared(3)), { after: 750 });
    await note(4);
    await d.wait(550);
    await d.tap(on(5, shared(4)), { after: 750 });
    await note(5);
    await d.wait(350);
    await d.tap(on(6, shared(5)), { after: 900 });
  });
}) satisfies GuidePlay;
