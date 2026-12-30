import { omBombs, type OneMatchState } from "../../../src/lib/arcade/onematch";
import { omTries, omWin } from "../../../src/lib/arcade/onematchDeal";
import { OM_LEAD, omProject, omSquare, oneMatchView } from "../../../src/lib/arcade/onematchView";
import { restPoint } from "../../../src/lib/arcade/onematch.renderer";
import type { Play, Pt } from "../lib";

/** The winning bombs are worked out as the results work them out (onematchDeal.ts); the thumb carries the match to them. */
export default (async (d) => {
  const now = () => d.state<OneMatchState>();
  const [left, top] = await d.world(0, 0);
  const area = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  /** Where the thumb goes for the flame to stand on a bomb: under it by the match's length. */
  const under = async (i: number): Promise<Pt> => {
    const s = await now();
    const b = s.boards[s.i]!;
    const v = oneMatchView(area.width, area.height, b.w, b.h);
    const m = omSquare(b.w, b.h, i);
    const p = omProject(v, m.x, m.y, 0.3);
    return [left + v.ox + p.x * v.k, top + v.oy + (p.y + OM_LEAD) * v.k];
  };
  /** The match at rest, held by its stick. */
  const stick = async (): Promise<Pt> => {
    const b = await board();
    const v = oneMatchView(area.width, area.height, b.w, b.h);
    const p = restPoint(v, b.h);
    return [left + v.ox + p.x * v.k, top + v.oy + (p.y + 48) * v.k];
  };
  const board = async () => {
    const s = await now();
    return s.boards[s.i]!;
  };

  const first = omWin(await board()).start;
  await d.clip("Drag the match to a bomb", async () => {
    await d.step(34);
    await d.press(await stick());
    await d.step(12);
    await d.glide(await under(first), 1000);
    await d.step(60);
  });
  await d.clip("Let go: its arms light the next", async () => {
    await d.step(6);
    await d.release();
    await d.skipTo((s: OneMatchState) => s.i === 1, 500);
  });
  // The second board: a bomb that looks good, looked at and left, then the one that clears it.
  await d.step(30);
  const second = await board();
  const win = omWin(second).start;
  const near = omTries(second)
    .filter((t) => t.start !== win)
    .sort((a, b) => b.count - a.count)[0]!.start;
  await d.clip("Not that one? Slide off it", async () => {
    await d.step(24);
    await d.press(await stick());
    await d.step(10);
    await d.glide(await under(near), 700);
    await d.step(62);
    await d.glide(await under(win), 1000);
    await d.step(48);
  });
  await d.clip("Blasts fly on over the gaps", async () => {
    await d.step(6);
    await d.release();
    await d.skipTo((s: OneMatchState) => s.i === 2, 500);
  });
  // On purpose: the third board's nearest miss.
  await d.step(30);
  const third = await board();
  const miss = omTries(third)
    .filter((t) => t.count < omBombs(third))
    .sort((a, b) => b.count - a.count)[1]!.start;
  await d.clip("One match a board: check it first", async () => {
    await d.step(20);
    await d.press(await stick());
    await d.step(8);
    await d.glide(await under(miss), 700);
    await d.step(24);
    await d.release();
    await d.skipTo((s: OneMatchState) => s.i === 3, 500);
  });
}) satisfies Play;
