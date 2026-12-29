import { cutLayout } from "../../../src/lib/arcade/matchupCut.renderer";
import { matchupBusy, MATCHUP_SIZE, type MatchupState } from "../../../src/lib/arcade/matchup";
import type { Play, Pt } from "../lib";

/** The example's board, cells by number (row × 7 + column). Every swap and what it makes was found on the game's own sim. */
export default (async (d) => {
  const canvas = async () => (await d.page.locator("[data-game-region] [data-game-arena] canvas").first().boundingBox())!;
  let box = await canvas();
  const g = () => cutLayout({ width: box.width, height: box.height });
  const gem = (cell: number): Pt => [box.x + g().x + ((cell % MATCHUP_SIZE) + 0.5) * g().w, box.y + g().y + (Math.floor(cell / MATCHUP_SIZE) + 0.5) * g().h];
  const swap = async (a: number, b: number, ms: number, after: number) => {
    await d.drag([gem(a), gem(b)], ms, { hold: ms > 200 ? 150 : 0, end: 60, after: 0 });
    await d.skipTo((s) => !matchupBusy(s as MatchupState), 400);
    await d.wait(after);
  };

  await d.wait(300);
  await d.clip("Line up three of a colour", async () => {
    await d.wait(1200);
    await swap(22, 29, 420, 1500);
  });
  await d.clip("These gems fall in next", async () => {
    await d.wait(300);
    const { tray, w } = g();
    await d.light("ring", [{ box: [box.x + g().x + 2 * w + 3, box.y + tray.y + tray.h * 0.54, 3 * w - 6, tray.h * 0.32] }], 1900);
    await d.wait(1900);
    await swap(1, 2, 420, 1700);
  });
  await d.open();
  box = await canvas();
  await d.wait(300);
  await d.clip("Four in a line makes a bomb", async () => {
    await d.wait(900);
    await swap(4, 11, 420, 1100);
    await d.wait(300);
    await swap(11, 10, 420, 1300);
  });
  await d.open();
  box = await canvas();
  await d.wait(200);
  for (const [a, b] of [[25, 32], [18, 25], [19, 20], [25, 26], [40, 41], [54, 55], [20, 27], [31, 38], [22, 29], [1, 8], [24, 31]] as const) await swap(a, b, 60, 100);
  await d.wait(900);
  await d.clip("Clear below a chest", async () => {
    await d.wait(1300);
    await swap(52, 53, 420, 2200);
  });
  const s = (await d.state()) as MatchupState;
  d.log({ swaps: s.swaps, treasures: s.treasures, goals: s.goalLeft });
}) satisfies Play;
