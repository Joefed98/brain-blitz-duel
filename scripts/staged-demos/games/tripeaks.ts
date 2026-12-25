import { TP_PARK_PILE, type TpState } from "../../../src/lib/arcade/cards/tripeaks";
import { summitCardBox, summitParkBox, summitSignedHit, summitTable } from "../../../src/lib/arcade/cards/tripeaksSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { Play, Pt } from "../lib";

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

/** The example deal in one take: 4♠ is up, then 5♥ 4♦ 3♣ 2♣, 2♦ parked, A♥, the parked 2♦, a stock card and Q♠. */
export default (async (d) => {
  const canvas = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
  const { k, h } = signedView(canvas);
  const table = summitTable(h);
  const page = (x: number, y: number): Pt => [canvas.x + x * k, canvas.y + y * k];
  /** The middle of the part of a peak card that a finger can touch. */
  const card = async (name: string): Promise<Pt> => {
    const s = (await d.state()) as TpState;
    const i = s.tab.indexOf("♠♥♦♣".indexOf(name.slice(-1)) * 13 + RANKS.indexOf(name.slice(0, -1)));
    const b = summitCardBox(i, table);
    let [x, y, n] = [0, 0, 0];
    for (let fx = 0.04; fx < 1; fx += 0.04)
      for (let fy = 0.04; fy < 1; fy += 0.04)
        if (summitSignedHit(s, b.x + b.w * fx, b.y + b.h * fy, table) === i) [x, y, n] = [x + fx, y + fy, n + 1];
    if (!n) throw new Error(`tripeaks: ${name} is covered`);
    return page(b.x + (b.w * x) / n, b.y + (b.h * y) / n);
  };
  const park = async (): Promise<Pt> => {
    const b = summitParkBox((await d.state()) as TpState, table);
    return page(b.x + b.w / 2, b.y + b.h / 2);
  };

  await d.wait(400);
  await d.clip("One higher or lower", async () => {
    await d.wait(1100);
    for (const c of ["5♥", "4♦", "3♣", "2♣"]) await d.tap(await card(c), { after: 860 });
  });
  await d.clip("Park one card, keep the run", async () => {
    await d.wait(600);
    await d.tap(await park(), { after: 900 });
    await d.tap(await card("2♦"), { after: 1200 });
    await d.tap(await card("A♥"), { after: 1100 });
  });
  await d.clip("Ace joins king and two", async () => {
    await d.wait(700);
    await d.tap(await park(), { after: 1900 });
  });
  await d.clip("A stock card ends the run", async () => {
    await d.wait(600);
    const { stock } = table;
    await d.tap(page(stock.x + stock.w / 2, stock.y + stock.h / 2), { after: 1600 });
    await d.tap(await card("Q♠"), { after: 1300 });
  });
  const s = (await d.state()) as TpState;
  d.log({ run: s.run, best: s.bestRun, turns: s.turns, parkUsed: s.parkUsed, parked: s.parked, rejects: s.rejects, pile: TP_PARK_PILE });
}) satisfies Play;
