import { chainBoardIndex, chainRequiredAt } from "../../../src/lib/duel/chain";
import type { ChainPuzzleData } from "../../../src/lib/duel/types";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** The first row at an even beat (nothing runs out before the first tap, so it may wait under the score), and the last links. */
export default (async (d, notes) => {
  const deal = d.puzzle as unknown as ChainPuzzleData;
  const node = (i: number) => {
    const need = chainRequiredAt(deal, i)!;
    return `[data-pointer-index="${deal.boards[chainBoardIndex(i, deal)]!.findIndex((n) => n.shape === need.shape && n.colour === need.colour)}"]`;
  };
  await d.wait(600);
  for (let i = 0; i < 5; i++) notes[`charm.${i}`] = await pageBox(d, [node(i)]);
  await d.clip("ahead", async () => {
    await d.wait(1900);
    for (let i = 0; i < 5; i++) await d.tap(node(i), { hold: 80, after: i < 4 ? 720 : 900 });
  });
  for (let i = 5; i < 37; i++) await d.tap(node(i), { hold: 50, after: i % 5 === 4 ? 420 : 190 });
  await d.clip("goal", async () => {
    await d.wait(250);
    for (let i = 37; i < 40; i++) await d.tap(node(i), { hold: 80, after: i < 39 ? 560 : 2200 });
  });
}) satisfies GuidePlay;
