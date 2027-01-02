import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";
import { slideFinger } from "../../staged-demos/games/unblock";

type Clip = { pre?: [number, number, number][] };
interface Car { id: number; axis: "h" | "v"; row: number; col: number; len: number }

/** What blocks the blocker: each link of the chain is checked on the board as it stands. */
export default (async (d, notes) => {
  const cars = d.puzzle.vehicles as Car[];
  const box = (await d.page.locator("[data-game-region] [data-unblock-grid]").boundingBox())!;
  const [cw, ch] = [box.width / 7, box.height / 7];
  const at = new Map(cars.map((c) => [c.id, c.axis === "h" ? c.col : c.row]));
  const car = (id: number) => `[data-unblock-car="${id}"]`;
  const of = (id: number) => cars.find((c) => c.id === id)!;
  const cells = (id: number, place = at.get(id)!) => Array.from({ length: of(id).len }, (_, i) => (of(id).axis === "h" ? [of(id).row, place + i] : [place + i, of(id).col]).join());
  const taken = (not: number) => new Map(cars.filter((c) => c.id !== not).flatMap((c) => cells(c.id).map((k) => [k, c.id] as const)));
  const slide = async (id: number, to: number, ms: number, after: number) => {
    const way = taken(id);
    const from = at.get(id)!;
    for (let p = from; p !== to; p += Math.sign(to - from)) for (const k of cells(id, p + Math.sign(to - from))) if (way.has(k)) throw new Error(`${id} meets ${way.get(k)}`);
    const by = to - from;
    const pt = await d.pt(car(id));
    await slideFinger(d, pt, of(id).axis === "h" ? [pt[0] + by * cw, pt[1]] : [pt[0], pt[1] + by * ch], ms, { hold: ms > 200 ? 60 : 0, end: ms > 200 ? 40 : 20, after });
    at.set(id, to);
  };
  await d.wait(500);
  const [gold, red, long, sky] = [0, 4, 5, 9];
  for (const [id, to] of [[2, 0], [0, 0], [3, 0], [6, 3], [8, 0], [7, 3]] as const) await slide(id, to, 140, 260);
  await d.wait(500);
  const row = of(gold).row;
  const all = (id: number) => Array.from({ length: 8 - of(id).len }, (_, p) => p);
  const met = (id: number, places: number[]) => [...new Set(places.map((p) => [...new Set(cells(id, p).map((k) => taken(id).get(k)).filter((x) => x !== undefined))].join()))].join(" / ");
  const is = (what: string, got: string, want: number) => {
    d.log(`${what}: ${got}`);
    if (got !== String(want)) throw new Error(`${what}: ${got}`);
  };
  // Nothing but red stands in gold's row; wherever red is clear of it, the long truck is in the way; and the sky truck in its.
  is("gold is blocked by", [...new Set(Array.from({ length: 7 }, (_, c) => taken(gold).get([row, c].join())).filter((x) => x !== undefined))].join(), red);
  const clear = all(red).filter((p) => !cells(red, p).includes([row, of(red).col].join()));
  is("red by", met(red, clear), long);
  // (It can only go left, and its first step is on to the sky truck.)
  if (at.get(long) !== 7 - of(long).len || met(long, [at.get(long)! - 1]) !== String(sky)) throw new Error("the long truck is not held by the sky one");
  if (taken(sky).has([2, of(sky).col].join())) throw new Error("the sky truck cannot move up");
  for (const [name, id] of Object.entries({ gold, red, long, sky })) notes[name] = await pageBox(d, [car(id)], 3);
  await d.clip("chain", async () => {
    await d.wait(250);
    for (const [id, to] of [[sky, 2], [long, 0], [sky, 3], [red, clear[0]!]] as const) await slide(id, to, 320, 80);
    await slide(gold, 5, 420, 700);
  });
  await d.wait(400);
  await slide(gold, 2, 140, 600);
  // Gold goes home first and stands across purple's line: purple is stopped against it until gold backs off.
  const purple = 1;
  await d.clip("home", async () => {
    await d.wait(400);
    await slide(gold, 5, 700, 400);
    const pt = await d.pt(car(purple));
    await slideFinger(d, pt, [pt[0], pt[1] + 2 * ch], 700, { hold: 60, end: 200, after: 450 });
    await slide(gold, 2, 600, 400);
    await slide(purple, 5, 700, 700);
  });
  await d.wait(400);
  await slide(purple, 0, 140, 600);
  await d.clip("finish", async () => {
    await d.wait(500);
    await slide(purple, 5, 750, 350);
    await slide(gold, 5, 700, 1900);
  });
  // The stage keeps no board, so a clip's earlier slides are played again as it opens. A slide needs only its
  // press, its last place and its lift, and the fewer there are the sooner the picture is up.
  return (log) => {
    const [chain, home, finish] = log.clips as [Clip, Clip, Clip];
    for (const clip of [chain, home]) clip.pre = clip.pre!.filter(([kind], i, all) => kind !== 1 || all[i + 1]?.[0] !== 1);
    // Gold's last two slides before "home" are one.
    home.pre!.splice(-5, 3);
    // "finish" opens on the board "home" opened on: gold two along, purple back at the top.
    finish.pre = home.pre;
  };
}) satisfies GuidePlay;
