import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";
import { GEAR_TRAINS_ALL, gearPar, gearTurn } from "../../../src/lib/duel/ringsGear";

/** The fewest turns, red's two first: that leaves two jewels home, and the one best turn then moves both of them off. */
export default (async (d, notes) => {
  const { start, train } = d.puzzle as { start: number[]; train: number };
  const gears = GEAR_TRAINS_ALL.normal[train]!;
  const [orange, blue, red] = [0, 1, 2];
  const ring = (i: number) => `[data-rg-ring="${i}"]`;
  const arrow = (dir: 1 | -1) => `[data-tt-turn] button[aria-label="Turn ${dir > 0 ? "right" : "left"}"]`;
  const turns: [number, 1 | -1][] = [[red, -1], [red, -1], [orange, 1], [blue, 1]];
  const at = [start];
  for (const [r, dir] of turns) at.push(gearTurn(gears, at.at(-1)!, r, dir));
  d.log(at.map((p) => `${p.join()} (${gearPar(gears, p)} to go)`).join(" > "));
  if (at.some((p, i) => gearPar(gears, p) !== 4 - i)) throw new Error("not the fewest turns");
  const two = at[2]!;
  // From there every other first turn is a longer way.
  const good = two.flatMap((_, r) => ([1, -1] as const).filter((dir) => gearPar(gears, gearTurn(gears, two, r, dir)) === 1).map((dir) => `${r}:${dir}`));
  d.log(`home then: ${two.map((p, i) => (p ? "" : i)).join("")}; best turns ${good}`);
  if (two[orange] || two[blue] || at[3]![orange] === 0 || at[3]![blue] === 0) throw new Error("the two are not home, or are not moved off");
  const turn = async ([r, dir]: [number, 1 | -1], pick: number, hold: number, after: number) => {
    await d.tap(ring(r), { hold: hold > 300 ? 100 : 30, after: pick });
    await d.tap(arrow(dir), { hold, after });
  };
  await d.wait(600);
  for (const t of turns.slice(0, 3)) await turn(t, 150, 60, 900);
  await d.wait(500);
  await d.clip("goal", async () => {
    await d.wait(300);
    await turn(turns[3]!, 400, 900, 2300);
  });
  await d.open();
  await d.wait(700);
  notes.plate = await pageBox(d, [0, 1, 2, 3].map(ring), 24);
  notes.orange = await pageBox(d, [ring(orange)]);
  notes.blue = await pageBox(d, [ring(blue)]);
  await d.clip("turn", async () => {
    await d.wait(400);
    await turn(turns[0]!, 600, 1500, 1200);
  });
  await d.clip("back", async () => {
    await d.wait(300);
    await turn(turns[1]!, 300, 1300, 1300);
  });
  await d.clip("home", async () => {
    await d.wait(300);
    await turn(turns[2]!, 500, 1100, 1200);
    await turn(turns[3]!, 400, 900, 1700);
  });
}) satisfies GuidePlay;
