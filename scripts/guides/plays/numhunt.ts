import { ASCEND_ROW_LEVELS } from "../../../src/lib/duel/ascendRows";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/**
 * Three rounds, each clip's earlier taps made before the first slide: the stage keeps no state, so a clip started on a cut plays
 * them again at once on the board as it was dealt, and only then is it the same board.
 */
export default (async (d, notes) => {
  const order = (d.puzzle.spots as { n: number }[]).map((s) => s.n);
  const disc = (i: number) => `[aria-label="Circle ${order[i]}"]`;
  const clock = () =>
    d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return Date.now() - p.phaseStartedAt;
    });
  const until = async (ms: number) => d.wait(Math.max(0, ms - (await clock())));
  const quick = async (from: number, to: number) => {
    for (let i = from; i < to; i++) await d.tap(disc(i), { hold: 20, after: 15 });
    const at = await clock();
    d.log(`${to} gold at ${Math.round(at)} ms`);
    if (at > ASCEND_ROW_LEVELS[24].moveMs - 400) throw new Error("too slow: the first slide would land between them");
  };
  const slide = ASCEND_ROW_LEVELS[24].moveMs;

  await d.clip("control", async () => {
    await d.wait(600);
    await d.tap(disc(0), { after: 850 });
    await d.tap(disc(1), { after: 600 });
    await d.tap(disc(2), { after: 500 });
  });
  await d.clip("slide", async () => {
    await until(slide + 1000);
    await d.tap(disc(3), { after: 1100 });
  });

  await d.open();
  for (let i = 4; i < 9; i++) notes[`n.${order[i]}`] = await pageBox(d, [disc(i)]);
  // 39, 44, 47 and 48 stand in rows the first slide leaves alone: the board's clock runs on while the guide shows the score.
  if (d.puzzle.rows.shifts[0].rows.some((r: number) => [5, 6, 7, 8].some((i) => Math.floor(d.puzzle.rows.cells[i] / 4) === r))) throw new Error("the first slide moves one of them");
  await quick(0, 5);
  await d.clip("ahead", async () => {
    await d.wait(1300);
    for (let i = 5; i < 9; i++) await d.tap(disc(i), { after: i < 8 ? 560 : 900 });
  });

  await d.open();
  await quick(0, order.length - 3);
  await d.clip("goal", async () => {
    await d.wait(400);
    for (let i = order.length - 3; i < order.length; i++) await d.tap(disc(i), { after: i < order.length - 1 ? 480 : 2300 });
  });
}) satisfies GuidePlay;
