import type { Driver, Play } from "../lib";

/**
 * After a cut the stage asks about every row again: the replies it had in play stand first in the clip's list, so its
 * own come in their turn.
 */
async function askedAgain(d: Driver, rows: string[]): Promise<void> {
  const heard = (d as unknown as { words: { word: string }[] }).words;
  const reply = (word: string) => heard.findLast((r) => r?.word?.toUpperCase() === word);
  // The server's own replies: a busy machine may still be waiting for the last of them.
  for (let i = 0; rows.some((word) => !reply(word)); i++) {
    if (i > 100) throw new Error(`no reply yet for ${rows.filter((word) => !reply(word)).join(", ")}`);
    await d.page.waitForTimeout(200);
  }
  heard.push(...rows.map((word) => ({ ...reply(word)! })));
}

export default (async (d) => {
  const cell = (row: number, col: number) => `[data-cell="${row * 5 + col}"]`;
  /** Slides a line one place: "r2-" is row 2 (0 first) to the left, "c1+" column 1 down. */
  const slide = async (move: string, ms: number, after: number) => {
    const line = Number(move[1]);
    const ends = move[0] === "r" ? [cell(line, 1), cell(line, 3)] : [cell(1, line), cell(3, line)];
    if (move[2] === "-") ends.reverse();
    await d.drag(ends, ms, { hold: ms > 200 ? 120 : 0, end: ms > 200 ? 80 : 0, after });
  };
  const quick = async (moves: string) => {
    for (const move of moves.split(" ")) await slide(move, 60, 260);
    await d.wait(900);
  };
  await d.wait(900);
  await quick("c0- c3- r2+");
  await d.clip("Swipe a row to make a word", async () => {
    await askedAgain(d, ["TEVYR", "EMNMM", "TADEP", "SCRNT", "FUEUY"]);
    await d.wait(1000);
    await slide("r2-", 600, 2200);
  });
  await d.clip("Columns can break a word", async () => {
    await d.wait(400);
    await slide("c1-", 600, 1600);
    await slide("c1+", 600, 1500);
  });
  await d.clip("Lock it and columns slide past", async () => {
    await d.wait(400);
    await d.tap('[data-slide-lock="2"]', { after: 1300 });
    await slide("c1-", 600, 1900);
  });
  await d.open();
  await d.wait(900);
  await quick("c0- c1+ r1+ c1- r0- c3- c2+");
  await d.clip("One row left? Swap two letters", async () => {
    await askedAgain(d, ["EVENT", "MMUMY", "ADEPT", "SCENT", "FURRY"]);
    await d.wait(1100);
    await d.tap(cell(1, 1), { after: 900 });
    await d.tap(cell(1, 2), { after: 2700 });
  });
}) satisfies Play;
