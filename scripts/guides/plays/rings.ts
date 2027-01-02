import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";
import { GEAR_TRAINS_ALL, gearPar, gearTurn } from "../../../src/lib/duel/ringsGear";

/** The fewest turns, red's first two together: that brings orange home, and every best turn from there moves it off until the last. */
export default (async (d, notes) => {
  const { start, train } = d.puzzle as { start: number[]; train: number };
  const gears = GEAR_TRAINS_ALL.normal[train]!;
  const [orange, blue, red] = [0, 1, 2];
  const ring = (i: number) => `[data-rg-ring="${i}"]`;
  const arrow = (dir: 1 | -1) => `[data-tt-turn] button[aria-label="Turn ${dir > 0 ? "right" : "left"}"]`;
  const turns: [number, 1 | -1][] = [[red, 1], [red, 1], [orange, -1], [orange, -1], [blue, 1], [red, 1]];
  const at = [start];
  for (const [r, dir] of turns) at.push(gearTurn(gears, at.at(-1)!, r, dir));
  d.log(at.map((p) => `${p.join()} (${gearPar(gears, p)} to go)`).join(" > "));
  if (at.some((p, i) => gearPar(gears, p) !== turns.length - i)) throw new Error("not the fewest turns");
  const two = at[2]!;
  // From there every one of the shortest ways moves orange off its mark.
  const good = two.flatMap((_, r) => ([1, -1] as const).map((dir) => ({ r, dir, to: gearTurn(gears, two, r, dir) }))).filter((t) => gearPar(gears, t.to) === 3);
  d.log(`home then: ${two.flatMap((p, i) => (p ? [] : [i]))}; best turns ${good.map((t) => `${t.r}:${t.dir} to ${t.to.join()}`).join("; ")}`);
  if (two.some((p, i) => (p === 0) !== (i === orange)) || !good.length || good.some((t) => t.to[orange] === 0)) throw new Error("orange is not the one home, or need not move");
  if (at.slice(3, 6).some((p) => p[orange] === 0) || at[6]!.some(Boolean)) throw new Error("it does not come home at the end");
  const turn = async ([r, dir]: [number, 1 | -1], pick: number, hold: number, after: number) => {
    await d.tap(ring(r), { hold: hold > 300 ? 100 : 30, after: pick });
    await d.tap(arrow(dir), { hold, after });
  };
  await d.wait(600);
  for (const t of turns.slice(0, 5)) await turn(t, 150, 60, 900);
  await d.wait(500);
  await d.clip("goal", async () => {
    await d.wait(300);
    await turn(turns[5]!, 400, 900, 2300);
  });
  await d.open();
  await d.wait(700);
  notes.plate = await pageBox(d, [0, 1, 2, 3].map(ring), 24);
  notes.orange = await pageBox(d, [ring(orange)]);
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
    await turn(turns[2]!, 450, 900, 650);
    await d.tap(arrow(turns[3]![1]), { hold: 60, after: 750 });
    await turn(turns[4]!, 300, 60, 750);
    await turn(turns[5]!, 300, 500, 1600);
  });
}) satisfies GuidePlay;
