import { MAHJONG_BUTTON_UNDO, mahjongLayoutFor, type MahjongState } from "../../../src/lib/arcade/mahjong";
import { mahjongSignedButtons, mahjongSignedHit, mahjongSignedRect, mahjongSignedTable } from "../../../src/lib/arcade/cards/mahjongSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { Play, Pt } from "../lib";

/** The saved demo's stack (its places by number): the fifth pair, 8 and 37, wears the gold caps. */
export default (async (d) => {
  const canvas = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
  const { k, h, u } = signedView(canvas);
  const table = mahjongSignedTable(h, u);
  const page = (x: number, y: number): Pt => [canvas.x + x * k, canvas.y + y * k];
  /** The middle of the part of a tile that a finger can touch. */
  const tile = async (slot: number): Promise<Pt> => {
    const s = (await d.state()) as MahjongState;
    const b = mahjongSignedRect(slot, mahjongLayoutFor(s), table);
    let [x, y, n] = [0, 0, 0];
    for (let fx = 0.05; fx < 1; fx += 0.05)
      for (let fy = 0.05; fy < 1; fy += 0.05)
        if (mahjongSignedHit(s, b.x + b.w * fx, b.y + b.h * fy, table) === slot) [x, y, n] = [x + fx, y + fy, n + 1];
    if (!n) throw new Error(`mahjong: tile ${slot} is covered`);
    return page(b.x + (b.w * x) / n, b.y + (b.h * y) / n);
  };
  const pair = async (a: number, b: number, between: number, after: number) => {
    await d.tap(await tile(a), { after: between });
    await d.tap(await tile(b), { after });
  };

  await d.wait(400);
  await d.clip("Tap two matching free tiles", async () => {
    await d.wait(900);
    await pair(31, 68, 650, 900);
    await pair(0, 60, 650, 1000);
  });
  await d.clip("One side must be open", async () => {
    await d.wait(700);
    await d.tap(await tile(38), { after: 1900 });
  });
  await pair(1, 40, 300, 700);
  await pair(2, 36, 300, 1500);
  await d.clip("Gold caps lift the bridge", async () => {
    await d.wait(1200);
    await pair(8, 37, 800, 2200);
  });
  await d.clip("Hold to see what comes free", async () => {
    await d.wait(500);
    await d.tap(await tile(56), { after: 700 });
    const twin = await tile(66);
    await d.press(twin);
    await d.wait(2000);
    await d.glide([twin[0] + 125 * k, twin[1] - 20], 400);
    await d.release();
    await d.wait(700);
  });
  await d.clip("Undo is free", async () => {
    await d.wait(500);
    const { box } = mahjongSignedButtons((await d.state()) as MahjongState, h, u).find((b) => b.button === MAHJONG_BUTTON_UNDO)!;
    await d.tap(page(box.x + box.w / 2, box.y + box.h / 2), { hold: 120, after: 2200 });
  });
  const s = (await d.state()) as MahjongState;
  d.log({ pairs: s.pairs, sel: s.sel, misses: s.misses, undos: s.undos });
}) satisfies Play;
