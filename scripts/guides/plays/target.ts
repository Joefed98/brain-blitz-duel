import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** 790 two ways, each in par: 50 × 2 − 1, × 8, − 2 for the goal and the basics; then 395 first and × 2 for the master. */
export default (async (d, notes) => {
  const tiles = [...(d.puzzle.tiles as number[])];
  let used = new Set<number>();
  const key = (n: number) => {
    const at = tiles.findIndex((t, i) => t === n && !used.has(i));
    used.add(at);
    return `[data-exact-key="${at}"]`;
  };
  const sign = (op: "+" | "-" | "×" | "÷") => d.page.locator('[data-game-region] [data-game-controls="operators"] .nex-sign').nth("+-×÷".indexOf(op));
  const on = async (op: "+" | "-" | "×" | "÷", n: number, between: number, after: number) => {
    await d.tap(sign(op), { after: between });
    await d.tap(key(n), { after });
  };
  await d.wait(600);
  notes.plate = await pageBox(d, [".nex-plate"]);
  await d.clip("control", async () => {
    await d.wait(500);
    await d.tap(key(50), { after: 550 });
    await on("×", 2, 550, 1300);
  });
  await d.clip("carry", async () => {
    await d.wait(500);
    await on("-", 1, 700, 1500);
  });
  await on("×", 8, 200, 900);
  await d.clip("goal", async () => {
    await d.wait(600);
    await on("-", 2, 650, 2300);
  });
  await d.open();
  used = new Set();
  await d.wait(600);
  await d.tap(key(50), { after: 200 });
  await on("×", 8, 200, 900);
  await d.clip("back", async () => {
    await d.wait(400);
    await on("-", 4, 380, 650);
    await on("-", 1, 380, 900);
    await on("×", 2, 500, 2000);
  });
}) satisfies GuidePlay;
