import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/**
 * The deal's one order, 6 7 2 5 1 4: "7 then 2" and "5 then 1" are pairs, 2 needs the switch left and 5 moves it right, so
 * the first pair goes first; 6 is before 7 and 4 is last. Told a cut at a time, then once more from the pairs.
 */
export default (async (d, notes) => {
  const wire = (n: number) => `[data-bomb-wire-row="${n}"]`;
  const order = (d.puzzle.sequence as string).split(",").map((w) => Number(w.slice(1)) + 1);
  d.log(`order ${order.join(" ")}`, JSON.stringify((d.puzzle.rules as { id: string }[]).map((r) => r.id)));
  const cards = d.page.locator("[data-game-region] [data-bomb-card]");
  await d.wait(600);
  for (let i = 0; i < (await cards.count()); i++) {
    const text = (await cards.nth(i).textContent())!.replace(/\s+/g, " ").trim();
    notes[`card.${i}`] = await pageBox(d, [cards.nth(i)]);
    d.log(i, await cards.nth(i).getAttribute("data-bomb-card"), text, await cards.nth(i).getAttribute("aria-label"), JSON.stringify(notes[`card.${i}`]));
  }
  for (let n = 1; n <= 7; n++) notes[`wire.${n}`] = await pageBox(d, [wire(n)]);
  await d.clip("control", async () => {
    await d.wait(400);
    await d.tap('[data-bomb-card="before"]', { after: 1300 });
    await d.tap(wire(order[0]!), { after: 750 });
    await d.tap(wire(order[1]!), { after: 900 });
  });
  await d.clip("switch", async () => {
    await d.wait(300);
    await d.tap(wire(order[2]!), { after: 900 });
    await d.tap('[data-bomb-card="move"]', { after: 900 });
    await d.tap(wire(order[3]!), { after: 1500 });
  });
  await d.open();
  await d.wait(600);
  await d.clip("pairs", async () => {
    await d.wait(700);
    for (const n of order) await d.tap(wire(n), { hold: 70, after: n === 2 ? 420 : 300 });
    await d.wait(200);
    await d.tap(d.text("DEFUSE"), { after: 1900 });
  });
}) satisfies GuidePlay;
