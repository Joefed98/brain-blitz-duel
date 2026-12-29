import type { Play } from "../lib";

export default (async (d) => {
  const letters = [...(d.puzzle.letters as string)];
  /** The wheel's own discs for a word, each letter once. */
  const discs = (word: string) => {
    const used = new Set<number>();
    return [...word].map((letter) => {
      const at = letters.findIndex((l, i) => l === letter && !used.has(i));
      used.add(at);
      return d.page.locator("[data-game-region] .rb-disc").nth(at);
    });
  };
  const trace = (word: string, ms: number, after: number) => d.drag(discs(word), ms, { hold: 150, end: 250, after });
  await d.wait(500);
  await d.clip("Drag across letters, then let go", async () => {
    await d.wait(800);
    await trace("GRAIN", 1500, 1500);
  });
  // GRIN crosses GRAIN's I: its second square is its own.
  const grin = d.puzzle.slots[(d.puzzle.words as string[]).indexOf("GRIN")] as { row: number; col: number };
  await d.clip("Filled words give you letters", async () => {
    await d.wait(400);
    await d.tap(`[data-lw-cell="${(grin.row + 1) * d.puzzle.cols + grin.col}"]`, { after: 1300 });
    await trace("GRIN", 1300, 1500);
  });
  await d.clip("Or tap letters, then the middle", async () => {
    await d.wait(400);
    for (const disc of discs("SIGN")) await d.tap(disc, { after: 430 });
    await d.wait(300);
    await d.tap("[data-lw-submit]", { after: 1600 });
  });
  await d.clip("A word that isn’t real costs 2", async () => {
    await d.wait(400);
    await trace("SRAG", 1100, 1700);
  });
}) satisfies Play;
