import { shikakuShownCell } from "../../../src/puzzles/shikaku";
import type { Play } from "../lib";

interface Rect { r0: number; c0: number; r1: number; c1: number }

export default (async (d) => {
  const { solution, size, height: rows = size } = d.puzzle as { solution: Rect[]; size: number; height?: number };
  // A phone stands a wide board upright.
  const sq = (r: number, c: number) => d.page.locator("[data-game-region] .shikaku-sq").nth(shikakuShownCell(r * size + c, size, rows, size > rows));
  const draw = (r: Rect, ms: number, after: number) => d.drag([sq(r.r0, r.c0), sq(r.r1, r.c1)], ms, ms > 200 ? { hold: 150, end: 250, after } : { after });
  const of = (r: number, c: number) => solution.findIndex((s) => r >= s.r0 && r <= s.r1 && c >= s.c0 && c <= s.c1);
  const [first, two, four] = [of(4, 6), of(0, 2), of(0, 0)];
  const last = [of(7, 5), of(6, 9)];
  await d.clip("Drag corner to corner", async () => {
    await d.wait(700);
    await draw(solution[first]!, 1000, 1500);
  });
  await d.clip("The number is the size", async () => {
    await d.wait(500);
    // Six squares for a 9.
    await draw({ r0: 7, c0: 2, r1: 8, c1: 4 }, 900, 1300);
  });
  await d.clip("Leave room for the next number", async () => {
    await d.wait(500);
    // Across, the 2 fits but takes a square of the 4 beside it; down, both fit.
    await draw({ r0: 1, c0: 1, r1: 1, c1: 2 }, 800, 1100);
    await d.tap(sq(1, 2), { after: 700 });
    await draw(solution[two]!, 700, 500);
    await draw(solution[four]!, 700, 900);
  });
  for (const [i, r] of solution.entries()) {
    if ([first, two, four, ...last].includes(i)) continue;
    // A one-square rectangle is a tap.
    if (r.r0 === r.r1 && r.c0 === r.c1) await d.tap(sq(r.r0, r.c0), { hold: 40, after: 60 });
    else await draw(r, 100, 60);
  }
  await d.wait(800);
  await d.clip("Cover every square", async () => {
    await d.wait(700);
    await draw(solution[last[0]!]!, 650, 450);
    await draw(solution[last[1]!]!, 650, 2700);
  });
}) satisfies Play;
