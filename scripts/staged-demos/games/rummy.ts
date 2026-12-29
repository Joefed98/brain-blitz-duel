import type { RummyState } from "../../../src/lib/arcade/cards/rummy";
import { rummySignedLayout } from "../../../src/lib/arcade/cards/rummySigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { Play, Pt } from "../lib";

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

/** The example deal: A♠ J♠ K♠ 8♥ 2♣ 6♣ K♣, 6♥ on the discard pile; out on turn 11 with four kings and 5♣ 6♣ 7♣. */
export default (async (d) => {
  const canvas = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
  const { k, h } = signedView(canvas);
  const now = async () => (await d.state()) as RummyState;
  const mid = (b: { x: number; y: number; w: number; h: number }, fx = 0.5): Pt => [canvas.x + (b.x + b.w * fx) * k, canvas.y + (b.y + b.h / 2) * k];
  const take = async (from: "stock" | "pile", after: number) => d.tap(mid(rummySignedLayout(await now(), h)[from]), { after });
  const bin = async (name: string, after: number) => {
    const id = "♠♥♦♣".indexOf(name.slice(-1)) * 13 + RANKS.indexOf(name.slice(0, -1));
    const spot = rummySignedLayout(await now(), h).spots.find((s) => s.card === id);
    if (!spot) throw new Error(`rummy: ${name} is not in the hand`);
    await d.tap(mid(spot, 0.42), { after });
  };

  await d.wait(400);
  await d.clip("Take a card, throw a card", async () => {
    await d.wait(1100);
    await take("pile", 1300);
    await bin("A♠", 1500);
  });
  await d.clip("Or take one from the stock", async () => {
    await d.wait(500);
    await take("stock", 1700);
    await bin("J♠", 1200);
  });
  for (const thrown of ["9♠", "2♣", "9♦", "3♦", "7♠", "4♣"]) {
    await take("stock", 500);
    await bin(thrown, 500);
  }
  await d.wait(1200);
  await d.clip("Each card in a group scores", async () => {
    await d.wait(800);
    await take("stock", 1700);
    await bin("8♥", 1000);
  });
  await take("stock", 500);
  await bin("9♥", 1700);
  await d.clip("Three in a row, one suit", async () => {
    await d.wait(900);
    await take("stock", 2300);
  });
  await d.clip("All seven grouped: you're out", async () => {
    await d.wait(500);
    await bin("6♥", 2700);
  });
  const s = await now();
  d.log({ ended: s.ended, turns: s.turns, hand: s.hand, rejects: s.rejects });
}) satisfies Play;
