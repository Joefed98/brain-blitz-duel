import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** A pair from the opening look, two that differ, then a new card first and the match that has been seen; last, the last pair. */
export default (async (d, notes) => {
  const cards = d.puzzle.cards as { shape: string; colour: string }[];
  const card = (i: number) => d.page.locator("[data-game-region] [data-pair-card]").nth(i);
  const match = (i: number) => cards.findIndex((c, k) => k !== i && c.shape === cards[i]!.shape && c.colour === cards[i]!.colour);
  const clock = () =>
    d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return Date.now() - p.phaseStartedAt;
    });
  const over = d.puzzle.play.previewMs as number;
  for (let i = 0; i < cards.length; i++) notes[`card.${i}`] = await pageBox(d, [card(i)]);
  await d.wait(Math.max(0, over - 1700 - (await clock())));
  await d.clip("learn", async () => {
    await d.wait(over + 900 - (await clock()));
    await d.tap(card(12), { after: 600 });
    await d.tap(card(17), { after: 1100 });
  });
  await d.clip("differ", async () => {
    await d.wait(600);
    await d.tap(card(8), { after: 700 });
    await d.tap(card(13), { after: 2000 });
  });
  if (match(2) !== 13) throw new Error("the new card's match has not been seen");
  await d.clip("new", async () => {
    await d.wait(600);
    await d.tap(card(2), { after: 1100 });
    await d.tap(card(13), { after: 1700 });
  });
  const done = new Set([12, 17, 2, 13, 4, match(4)]);
  for (let i = 0; i < cards.length; i++)
    if (!done.has(i)) {
      done.add(i).add(match(i));
      await d.tap(card(i), { hold: 40, after: 150 });
      await d.tap(card(match(i)), { hold: 40, after: 330 });
    }
  await d.wait(900);
  await d.clip("goal", async () => {
    await d.wait(500);
    await d.tap(card(4), { after: 650 });
    await d.tap(card(match(4)), { after: 2200 });
  });
}) satisfies GuidePlay;
