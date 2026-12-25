import { FC_INPUT_UNDO, type FcState } from "../../../src/lib/arcade/cards/freecell";
import { fcCardBox } from "../../../src/lib/arcade/cards/freecell.renderer";
import { fcSignedButtons, fcSignedLayout } from "../../../src/lib/arcade/cards/freecellSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { Play, Pt } from "../lib";

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10"];

/** The example deal. A card is named as printed ("4♦") and touched near its top, where a covered one still shows. */
export default (async (d) => {
  const canvas = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
  const { k, h, u } = signedView(canvas);
  const page = (x: number, y: number): Pt => [canvas.x + x * k, canvas.y + y * k];
  const card = async (name: string): Promise<Pt> => {
    const s = (await d.state()) as FcState;
    const id = "♠♥♦♣".indexOf(name.slice(-1)) * 13 + RANKS.indexOf(name.slice(0, -1));
    const col = s.cols.findIndex((c) => c.includes(id));
    if (col < 0) throw new Error(`freecell: ${name} is in no column`);
    const index = s.cols[col]!.indexOf(id);
    const b = fcCardBox(s, col, index, fcSignedLayout(s, h, u));
    return page(b.x + b.w / 2, b.y + (index === s.cols[col]!.length - 1 ? 40 : 24));
  };
  const tap = async (name: string, after: number) => d.tap(await card(name), { after });

  await d.wait(500);
  await d.clip("Tap a card to move it", async () => {
    await d.wait(1300);
    await tap("4♦", 2300);
  });
  await d.clip("Free the low cards first", async () => {
    await d.wait(500);
    await tap("6♠", 1900);
    await tap("3♠", 1300);
  });
  await d.clip("Red on black, black on red", async () => {
    await d.wait(500);
    await tap("6♥", 1500);
    await tap("7♦", 1500);
  });
  await tap("3♥", 900);
  await tap("5♦", 2200);
  await d.clip("A run needs empty cells", async () => {
    await d.wait(900);
    const from = await card("6♣");
    const to = await card("7♦");
    await d.drag([from, [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 46], [to[0], to[1] + 46]], 1500, { hold: 250, end: 700, after: 1700 });
  });
  await d.clip("Undo costs a move", async () => {
    await d.wait(500);
    const { box } = fcSignedButtons(h, u).buttons.find((b) => b.kind === FC_INPUT_UNDO)!;
    await d.tap(page(box.x + box.w / 2, box.y + box.h / 2), { hold: 120, after: 2200 });
  });
  const s = (await d.state()) as FcState;
  d.log({ moves: s.moves, home: s.home, cells: s.cells, undos: s.undos });
}) satisfies Play;
