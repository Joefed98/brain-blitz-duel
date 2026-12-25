import type { Play } from "../lib";

const TWENTY = 0, TWO = 8, EIGHTEEN = 2, THIRTEEN = 4, FIFTEEN = 7, NINETEEN = 11, ELEVEN = 15;
const DOUBLE = 77, TREBLE = 47, SINGLE = 62;

export default (async (d) => {
  const wedges = d.puzzle.stages[0].wedges as number[];
  if (wedges[TWENTY] !== 20 || wedges[TWO] !== 2 || wedges[EIGHTEEN] !== 18 || wedges[THIRTEEN] !== 13 || wedges[FIFTEEN] !== 15 || wedges[NINETEEN] !== 19 || wedges[ELEVEN] !== 11) throw new Error("not the standard board");
  const box = (await d.page.locator("[data-game-region] .ncl-board").first().boundingBox())!;
  /** A point of the board: its wedge clockwise from the top, and how far out of 100. */
  const at = (wedge: number, out: number): [number, number] => {
    const a = ((wedge * 18 - 90) * Math.PI) / 180;
    return [box.x + ((100 + out * Math.cos(a)) / 200) * box.width, box.y + ((100 + out * Math.sin(a)) / 200) * box.height];
  };
  const bull = at(0, 0);
  /** Holds beside the bed, slides on to it and lets go. */
  const slide = (from: [number, number], to: [number, number], ms: number, after: number) => d.drag([from, to], ms, { hold: 200, end: 300, after });
  await d.wait(500);
  await d.clip("Hold, slide, let go to throw", async () => {
    await d.wait(800);
    await d.press(at(TWO, SINGLE));
    await d.wait(600);
    await d.glide(at(FIFTEEN, DOUBLE), 1200);
    await d.wait(1000);
    await d.release();
    await d.wait(450);
  });
  await d.clip("Your finishing number closes", async () => {
    await d.wait(400);
    await d.light("pulse", [at(FIFTEEN, 92)], 2000, { round: true });
    await d.wait(2600);
  });
  await d.clip("Reach zero with the darts shown", async () => {
    await d.wait(200);
    await slide(at(TWENTY, SINGLE), at(TWENTY, DOUBLE), 350, 700);
    await slide(at(THIRTEEN, SINGLE), at(THIRTEEN, TREBLE), 350, 700);
    await slide(at(THIRTEEN, 24), bull, 350, 1600);
  });
  await d.tap(at(EIGHTEEN, DOUBLE), { after: 2000 });
  await d.clip("22 needed the 11", async () => {
    await d.wait(500);
    await slide(at(NINETEEN, 28), at(NINETEEN, SINGLE), 250, 600);
    await slide(at(ELEVEN, SINGLE), at(ELEVEN, DOUBLE), 300, 1500);
    await d.press(at(ELEVEN, SINGLE));
    await d.wait(100);
    await d.glide(at(ELEVEN, DOUBLE), 300);
    await d.wait(1300);
    // Thrown all the same: nothing scored, no darts left, and the round arrow lights.
    await d.release();
    await d.wait(700);
  });
  await d.clip("Stuck? Start the board again", async () => {
    await d.wait(500);
    await d.tap('[aria-label="Reset round"]', { after: 2000 });
  });
}) satisfies Play;
