import type { Driver } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** After a cut the stage asks about every word on the board again: the replies it had stand first (the demo's script does the same). */
async function askedAgain(d: Driver, runs: string[]): Promise<void> {
  const heard = (d as unknown as { words: { word: string }[] }).words;
  const reply = (word: string) => heard.findLast((r) => r?.word?.toUpperCase() === word);
  for (let i = 0; runs.some((word) => !reply(word)); i++) {
    if (i > 100) throw new Error(`no reply yet for ${runs.filter((word) => !reply(word)).join(", ")}`);
    await d.page.waitForTimeout(200);
  }
  heard.push(...runs.map((word) => ({ ...reply(word)! })));
}

/** ARC and ARE are down; three more letters on the same row make ARCH and then SEARCH, which reaches the second cross. */
export default (async (d, notes) => {
  const tray = d.puzzle.tray as string[];
  const solution = d.puzzle.solution as string[];
  const loose = (tile: number) => `[data-tg-loose="${tile}"]`;
  const cell = (i: number) => `[data-tg-cell="${i}"]`;
  const tile = (letter: string, nth = 0) => tray.flatMap((l, i) => (l === letter ? [i] : []))[nth]!;
  if (solution.slice(14, 20).join("") !== "SEARCH") throw new Error("the dealt crossword has no SEARCH there");
  const put = async (letter: string, nth: number, at: number, hold: number, between: number, after: number) => {
    await d.tap(loose(tile(letter, nth)), { hold, after: between });
    await d.tap(cell(at), { hold, after });
  };
  await d.wait(600);
  for (const [letter, nth, at] of [["A", 0, 16], ["R", 0, 17], ["C", 0, 18], ["A", 1, 10], ["E", 0, 24]] as const) await put(letter, nth, at, 30, 60, 60);
  await d.wait(1200);
  notes.arc = await pageBox(d, [cell(16), cell(18)]);
  notes.search = await pageBox(d, [cell(14), cell(19)]);
  await d.clip("grow", async () => {
    await askedAgain(d, ["ARC", "ARE"]);
    await d.wait(500);
    await put("H", 0, 19, 90, 420, 900);
    await put("S", 0, 14, 90, 380, 420);
    await put("E", 1, 15, 90, 380, 1700);
  });
  const said = await d.page.locator("[data-game-region]").innerText();
  d.log(said.replace(/\s+/g, " ").slice(0, 200));
}) satisfies GuidePlay;
