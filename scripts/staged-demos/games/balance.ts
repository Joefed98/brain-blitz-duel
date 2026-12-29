import type { Play } from "../lib";

/** The first pair in one take: 6, 9 and 3 try the top scale, then every weight stands where both are level. */
export default (async (d) => {
  const weight = (value: number) => d.page.locator(`[data-game-region] button[aria-label="Select weight ${value}"]`).first();
  const hole = (scale: number, side: "left" | "right", out: number) => `[data-shared-scale="${scale}"] [aria-label="Place at distance ${out} on the ${side}"]`;
  const hang = async (value: number, to: string, between: number, after: number) => {
    await d.tap(weight(value), { after: between });
    await d.tap(to, { after });
  };
  await d.wait(500);
  await d.clip("Tap a weight, then a hole", async () => {
    await d.wait(800);
    await hang(6, hole(0, "right", 2), 700, 1700);
  });
  await d.clip("Further out pulls harder", async () => {
    await d.wait(300);
    await hang(6, hole(0, "right", 3), 700, 1800);
  });
  await d.clip("Changing scale costs a hang", async () => {
    await d.wait(200);
    await hang(9, hole(0, "right", 1), 550, 1300);
    await hang(9, hole(1, "left", 3), 600, 1500);
  });
  await d.clip("Use every weight, all level", async () => {
    await d.wait(200);
    await hang(1, hole(1, "left", 4), 450, 850);
    await hang(3, hole(0, "right", 4), 450, 850);
    await hang(7, hole(1, "left", 1), 450, 2300);
  });
}) satisfies Play;
