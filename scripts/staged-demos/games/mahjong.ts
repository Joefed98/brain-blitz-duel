import { MAHJONG_BUTTON_UNDO, mahjongLayoutFor, type MahjongState } from "../../../src/lib/arcade/mahjong";
import { mahjongSignedButtons, mahjongSignedHit, mahjongSignedRect, mahjongSignedTable } from "../../../src/lib/arcade/cards/mahjongSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { Play, Pt } from "../lib";

/**
 * The intro example's stack (mahjongRev 7; its places by number). The lower bridge's pair is 3 and 25, and every tile seen
 * under it has a match in the open; none under the upper one has.
 */
export default (async (d) => {
  const canvas = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
  const { k, h, u } = signedView(canvas);
  const table = mahjongSignedTable(h, u, mahjongLayoutFor((await d.state()) as MahjongState));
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
    await pair(41, 38, 650, 1000);
  });
  await d.clip("Tap under a bridge to see its pair", async () => {
    await d.wait(600);
    await d.tap(await tile(46), { after: 2100 });
  });
  await d.clip("Lift the one whose tiles match", async () => {
    await d.wait(700);
    await pair(3, 25, 650, 1600);
    await pair(47, 40, 550, 900);
    await pair(45, 7, 550, 1000);
  });
  await d.clip("Hold to see what comes free", async () => {
    await d.wait(500);
    await d.tap(await tile(13), { after: 700 });
    const twin = await tile(46);
    await d.press(twin);
    await d.wait(2000);
    await d.glide([twin[0] + 125 * k, twin[1] - 20], 400);
    await d.release();
    await d.wait(700);
  });
  await d.clip("Undo is free", async () => {
    await d.wait(500);
    const { box } = mahjongSignedButtons((await d.state()) as MahjongState, h, u).find((b) => b.button === MAHJONG_BUTTON_UNDO)!;
    await d.tap(page(box.x + box.w / 2, box.y + box.h / 2), { hold: 120, after: 2000 });
  });
  const s = (await d.state()) as MahjongState;
  d.log({ pairs: s.pairs, sel: s.sel, misses: s.misses, undos: s.undos });
}) satisfies Play;
