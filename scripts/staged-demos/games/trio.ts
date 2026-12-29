import { findTrios, trioClaim, trioStart, type TrioPuzzleData, type TrioState } from "../../../src/lib/duel/trio";
import type { Play } from "../lib";

/** The run is worked out on the game's own rules: the tables follow from the trios taken. */
export default (async (d) => {
  const deal = d.puzzle as TrioPuzzleData;
  const tile = (i: number) => `[data-trio-card="${i}"]`;
  let state: TrioState = trioStart(deal);
  const take = async (slots: readonly number[], hold: number, after: number, last: number) => {
    for (const [k, i] of slots.entries()) await d.tap(tile(i), { hold, after: k === slots.length - 1 ? last : after });
    state = trioClaim(state, slots)!;
  };
  // Three solid red tiles: three shapes, one, two and three marks.
  await d.clip("Tap three to make a trio", async () => {
    await d.wait(700);
    await take([2, 10, 0], 110, 700, 1700);
  });
  // Two solid marks on each, three shapes in three colours: lifted out of the table before it is taken.
  await d.clip("All the same or all different", async () => {
    await d.wait(200);
    await d.light("dim", [tile(2), tile(3), tile(6)], 2900);
    await d.wait(3000);
    await take([2, 3, 6], 110, 550, 1500);
  });
  await d.clip("Two and one is never a trio", async () => {
    await d.wait(400);
    for (const i of [0, 11]) await d.tap(tile(i), { hold: 110, after: 600 });
    await d.tap(tile(8), { hold: 110, after: 1700 });
  });
  for (let found = 2; found < 9; found++) await take(findTrios(state.table)[0]!, 20, 60, 750);
  await d.wait(400);
  await d.clip("Extra trios score too", async () => {
    await d.wait(500);
    await take(findTrios(state.table)[0]!, 90, 350, 1100);
    await take(findTrios(state.table)[0]!, 90, 350, 1800);
  });
}) satisfies Play;
