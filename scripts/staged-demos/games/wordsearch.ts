import type { Play } from "../lib";

/** The gaps of the example's message: a space after its 2nd, 7th… letter. */
const gapsOf = (line: string): number[] => line.split(" ").slice(0, -1).reduce<number[]>((at, word) => [...at, (at[at.length - 1] ?? 0) + word.length], []);

export default (async (d) => {
  const places = d.puzzle.placements as { word: string; cells: number[] }[];
  const cell = (i: number) => `[data-ws-cell="${i}"]`;
  const find = async (word: string, ms: number, after: number) => {
    const { cells } = places.find((p) => p.word === word)!;
    await d.drag([cell(cells[0]!), cell(cells[cells.length - 1]!)], ms, ms > 300 ? { hold: 150, end: 150, after } : { after });
  };
  await d.wait(500);
  await d.clip("Drag along a word", async () => {
    await d.wait(900);
    await find("MAMBO", 1200, 1700);
  });
  await d.clip("Each word lights some letters", async () => {
    await d.wait(300);
    await find("JAZZ", 900, 1300);
    await find("HUSTLE", 1200, 1700);
  });
  await d.clip("Space it early, then Check", async () => {
    await d.wait(500);
    // The spaces the found words set are already there, and can't be tapped.
    const open = await d.page.locator('[data-ws-gap][aria-pressed="false"]').evaluateAll((all) => all.map((g) => Number(g.getAttribute("data-ws-gap"))));
    for (const gap of gapsOf(d.puzzle.messages[0] as string)) if (open.includes(gap)) await d.tap(`[data-ws-gap="${gap}"]`, { after: 480 });
    await d.wait(400);
    await d.tap("[data-ws-check]", { after: 2200 });
  });
  await find("BEGUINE", 200, 900);
  await d.clip("It uncovers a word. Find the rest", async () => {
    await d.wait(500);
    await find("CEILIDH", 1200, 2200);
  });
}) satisfies Play;
