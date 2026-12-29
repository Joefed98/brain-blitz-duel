import type { Play } from "../lib";

/** Flask 8 is the plain spare, flask 9 the vial. */
export default (async (d) => {
  const route = (d.puzzle as { solution: string }).solution.split(",").map((m) => m.split(">").map(Number) as [number, number]);
  // The flask's place in the rack, not the flask: that one flies about while it pours.
  const at = (i: number) => d.page.locator("[data-game-region] [data-tubes-slot]").nth(i);
  const pour = async ([from, to]: [number, number], after: number, gap = 650) => {
    await d.tap(at(from), { after: gap });
    await d.tap(at(to), { after });
  };
  await d.clip("Tap a flask, then where to pour", async () => {
    await d.wait(700);
    await pour([1, 8], 1300, 750);
    await pour([5, 8], 1500);
  });
  await d.clip("Only onto the same colour", async () => {
    await d.wait(500);
    await pour([0, 2], 1500);
    await d.tap(at(0), { after: 1000 });
  });
  await d.clip("Save the vial: it takes one pour", async () => {
    await d.wait(600);
    await pour([1, 9], 1500);
    await pour([1, 8], 1300);
  });
  await d.tap(d.text(/^Reset$/), { hold: 20, after: 150 });
  const standing = async () => ((await d.state()) as { tubeMoves: unknown[]; tubeLifted: number | null });
  const cleared = (await standing()).tubeMoves;
  if (cleared.length && cleared.at(-1) !== "reset") throw new Error("Reset was not pressed");
  const from = cleared.length;
  for (const [i, m] of route.slice(0, -2).entries()) {
    await pour(m, 450, 60);
    const now = await standing();
    if (now.tubeMoves.length !== from + i + 1 || now.tubeLifted !== null) throw new Error(`pour ${i + 1} (${m.join(" to ")}) was lost`);
  }
  await d.wait(1200);
  await d.clip("Fill every flask with one colour", async () => {
    await d.wait(700);
    await pour(route.at(-2)!, 1200, 500);
    await pour(route.at(-1)!, 3000, 500);
  });
}) satisfies Play;
