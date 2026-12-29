import type { Play } from "../lib";

interface Rect { r0: number; c0: number; r1: number; c1: number }

export default (async (d) => {
  const { solution, size } = d.puzzle as { solution: Rect[]; size: number };
  const sq = (r: number, c: number) => d.page.locator("[data-game-region] .shikaku-sq").nth(r * size + c);
  const draw = (r: Rect, ms: number, after: number) => d.drag([sq(r.r0, r.c0), sq(r.r1, r.c1)], ms, ms > 200 ? { hold: 150, end: 250, after } : { after });
  const of = (r: number, c: number) => solution.findIndex((s) => r >= s.r0 && r <= s.r1 && c >= s.c0 && c <= s.c1);
  const [twelve, five, ten] = [of(1, 8), of(4, 3), of(3, 4)];
  const last = [of(8, 4), of(10, 2)];
  await d.clip("Drag corner to corner", async () => {
    await d.wait(700);
    await draw(solution[twelve]!, 1000, 1500);
  });
  await d.clip("The number is the size", async () => {
    await d.wait(500);
    // Nine squares for an 8.
    await draw({ r0: 0, c0: 0, r1: 2, c1: 2 }, 900, 1300);
  });
  await d.clip("Leave room for the next number", async () => {
    await d.wait(500);
    // Across, the 5 fits but takes a square of the 10 beside it; down, both fit.
    await draw({ r0: 4, c0: 2, r1: 4, c1: 6 }, 800, 1100);
    await d.tap(sq(4, 3), { after: 700 });
    await draw(solution[five]!, 700, 500);
    await draw(solution[ten]!, 700, 900);
  });
  for (const [i, r] of solution.entries()) {
    if ([twelve, five, ten, ...last].includes(i)) continue;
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
