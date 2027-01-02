import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** GRAIN, GRIN from the I it gives, ARISING into the four words it crosses, and RAISING as the last word of the crossword. */
export default (async (d, notes) => {
  const letters = [...(d.puzzle.letters as string)];
  const words = d.puzzle.words as string[];
  const slots = d.puzzle.slots as { row: number; col: number; across: boolean; len: number }[];
  const cells = (word: string) => {
    const s = slots[words.indexOf(word)]!;
    return Array.from({ length: s.len }, (_, k) => (s.across ? s.row * d.puzzle.cols + s.col + k : (s.row + k) * d.puzzle.cols + s.col));
  };
  const cell = (at: number) => `[data-lw-cell="${at}"]`;
  const discs = (word: string) => {
    const used = new Set<number>();
    return [...word].map((letter) => {
      const at = letters.findIndex((l, i) => l === letter && !used.has(i));
      used.add(at);
      return d.page.locator("[data-game-region] .rb-disc").nth(at);
    });
  };
  const trace = (word: string, ms: number, after: number) => d.drag(discs(word), ms, { hold: 120, end: 200, after });
  await d.wait(600);
  notes.grin = await pageBox(d, cells("GRIN").map(cell));
  const gave = cells("GRIN").find((c) => cells("GRAIN").includes(c))!;
  notes.gave = await pageBox(d, [cell(gave)]);
  const long = cells("ARISING");
  const crossed = words.filter((w) => w !== "ARISING" && cells(w).some((c) => long.includes(c)));
  d.log(`ARISING crosses ${crossed.join(", ")}`);
  for (const [i, c] of long.filter((c) => words.some((w) => w !== "ARISING" && cells(w).includes(c))).entries()) notes[`cross.${i}`] = await pageBox(d, [cell(c)]);
  await d.clip("control", async () => {
    await d.wait(400);
    await trace("GRAIN", 1300, 1400);
  });
  await d.clip("crossing", async () => {
    await d.wait(350);
    await d.tap(cell(cells("GRIN")[1]!), { after: 700 });
    await trace("GRIN", 1000, 1400);
  });
  await d.clip("long", async () => {
    await d.wait(350);
    await trace("ARISING", 1500, 1700);
  });
  for (const w of ["SIGN", "AIR", "GAS", "RAIN", "GAIN", "RING", "RISING", "SING", "SANG", "IRIS"]) await trace(w, 420, 650);
  await d.wait(900);
  await d.clip("goal", async () => {
    await d.wait(350);
    await trace("RAISING", 1100, 2200);
  });
}) satisfies GuidePlay;
