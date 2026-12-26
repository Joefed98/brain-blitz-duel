import type { FhState } from "../../../src/lib/arcade/cards/fiveHands";
import { fiveHandsTable } from "../../../src/lib/arcade/cards/fiveHandsSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { Play, Pt } from "../lib";

/** The saved demo's run on the same cards: which of the pair (0 left, 1 right) goes in which square, turn by turn. */
const RUN: [card: number, square: number][] = [
  [1, 21], [1, 1], [1, 22], [1, 23], [0, 20], [1, 19], [0, 3], [1, 13], [1, 14], [0, 15],
  [1, 10], [0, 2], [1, 9], [0, 7], [1, 4], [1, 17], [0, 11], [0, 16], [0, 5], [1, 8],
];

export default (async (d) => {
  const canvas = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
  const { k, h, u } = signedView(canvas);
  const table = fiveHandsTable(h, u);
  const mid = (b: { x: number; y: number; w: number; h: number }, fy = 0.5): Pt => [canvas.x + (b.x + b.w / 2) * k, canvas.y + (b.y + b.h * fy) * k];
  const card = (i: number) => mid(table.pair[i]!, 0.4);
  const place = async (turn: number, between: number, after: number) => {
    const [c, sq] = RUN[turn]!;
    await d.tap(card(c), { after: between });
    await d.tap(mid(table.square(sq)), { after });
  };

  await d.wait(400);
  await d.clip("Take one card, place it", async () => {
    await d.wait(1100);
    await place(0, 900, 1500);
  });
  await d.clip("Each square is in two hands", async () => {
    await d.wait(600);
    const [c, sq] = RUN[1]!;
    await d.drag([card(c), mid(table.square(11), 0.6), mid(table.square(6), 0.6), mid(table.square(sq), 0.6)], 1500, { hold: 200, end: 800, after: 1300 });
  });
  for (let t = 2; t < 14; t++) await place(t, 150, 350);
  await d.wait(1200);
  await d.clip("Only full rows score", async () => {
    await d.wait(1200);
    await place(14, 700, 2200);
  });
  for (let t = 15; t < 19; t++) await place(t, 150, 350);
  await d.wait(1200);
  await d.clip("Grid full? Pick a column", async () => {
    await d.wait(700);
    await place(19, 600, 1700);
    await d.tap(mid(table.square(14)), { after: 1900 });
  });
  const s = (await d.state()) as FhState;
  d.log({ turn: s.turn, ended: s.ended, column: (s as { column?: number }).column });
}) satisfies Play;
