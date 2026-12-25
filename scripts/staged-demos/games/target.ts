import type { Play } from "../lib";

/** 790 from 8, 50, 1, 2, 4 and 2, in one take: 50 × 8 − 4 − 1, then × 2. */
export default (async (d) => {
  const key = (i: number) => `[data-exact-key="${i}"]`;
  /** The sign keys in their order. */
  const sign = (op: "+" | "-" | "×" | "÷") => d.page.locator('[data-game-region] [data-game-controls="operators"] .nex-sign').nth("+-×÷".indexOf(op));
  await d.wait(500);
  await d.clip("Number, sign, number", async () => {
    await d.wait(800);
    await d.tap(key(1), { after: 650 });
    await d.tap(sign("×"), { after: 650 });
    await d.tap(key(0), { after: 1500 });
  });
  await d.clip("Keep going from your answer", async () => {
    await d.wait(200);
    await d.tap(sign("-"), { after: 500 });
    await d.tap(key(4), { after: 1000 });
    await d.tap(sign("-"), { after: 500 });
    await d.tap(key(2), { after: 1100 });
  });
  await d.clip("Whole numbers only", async () => {
    await d.wait(300);
    await d.tap(sign("÷"), { after: 700 });
    await d.tap(key(3), { after: 1700 });
  });
  await d.clip("Hit the target to finish", async () => {
    await d.wait(200);
    await d.tap('[data-tile-id="1"]', { after: 650 });
    await d.tap(sign("×"), { after: 650 });
    await d.tap(key(3), { after: 250 });
    await d.light("glow", [".nex-plate"], 1700);
    await d.wait(1900);
  });
}) satisfies Play;
