import type { Play } from "../lib";
import { chainBoardIndex, chainRequiredAt } from "../../../src/lib/duel/chain";
import type { ChainPuzzleData } from "../../../src/lib/duel/types";

/** The dealt boards: row 1, a break in row 2 and the turned row (links 21 on). A link has 3 s, so the taps keep moving. */
export default (async (d) => {
  const deal = d.puzzle as unknown as ChainPuzzleData;
  let made = 0;
  const node = (test: (n: { shape: string; colour: string }) => boolean) => `[data-pointer-index="${deal.boards[chainBoardIndex(made, deal)]!.findIndex(test)}"]`;
  const link = async (after: number) => {
    const need = chainRequiredAt(deal, made)!;
    await d.tap(node((n) => n.shape === need.shape && n.colour === need.colour), { hold: 90, after });
    made++;
  };
  await d.clip("Tap the ringed charm's match", async () => {
    await d.wait(900);
    await link(1_150);
    await link(1_150);
    await link(1_000);
  });
  await d.clip("Finish the row, get a new one", async () => {
    await d.wait(100);
    await link(950);
    await link(1_500);
  });
  await link(400);
  await link(500);
  await d.clip("A miss restarts this row", async () => {
    await d.wait(700);
    const need = chainRequiredAt(deal, made)!;
    await d.tap(node((n) => n.shape === need.shape && n.colour !== need.colour), { hold: 90, after: 2_100 });
    made = 5;
    await link(900);
  });
  while (made < 19) await link(330);
  await d.clip("Arrow turned? Go backwards", async () => {
    await d.wait(500);
    await link(1_700);
    await link(1_150);
    await link(1_150);
    await link(1_100);
  });
}) satisfies Play;
