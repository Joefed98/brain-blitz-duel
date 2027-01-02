import type { GuidePlay } from "../record";

/** The first pair levelled, then the second: the last two weights of the round are the goal. Every place is the stored answer's. */
export default (async (d) => {
  const weight = (value: number) => d.page.locator(`[data-game-region] button[aria-label="Select weight ${value}"]`).first();
  const scales = d.page.locator("[data-game-region] [data-shared-scale]");
  const hang = async (group: number, value: number, between: number, after: number) => {
    const at = d.puzzle.solutions[group][d.puzzle.groups[group].tray.indexOf(value)] as number;
    const [scale, peg] = [Math.floor(at / 16), at % 16];
    const [side, out] = peg < 4 ? ["left", 4 - peg] : ["right", peg - 3];
    await d.tap(weight(value), { after: between });
    await d.tap(scales.nth(scale).locator(`[aria-label="Place at distance ${out} on the ${side}"]`), { after });
  };
  await d.wait(600);
  for (const w of d.puzzle.groups[0].tray as number[]) await hang(0, w, 120, 350);
  await d.wait(2600);
  for (const w of [1, 6, 8]) await hang(1, w, 200, 500);
  await d.wait(900);
  await d.clip("goal", async () => {
    await d.wait(450);
    await hang(1, 7, 450, 800);
    await hang(1, 4, 450, 2100);
  });
}) satisfies GuidePlay;
