import type { Pt } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";

/** The pen rides this far above the thumb (PEN_LIFT in src/puzzles/roundTrip.tsx). */
const LIFT = 46;
type Town = { x: number; y: number };
const turn = (o: Town, a: Town, b: Town) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
/** The towns on the edge, in the order they come round it. */
const edge = (t: Town[]): number[] => {
  const all = t.map((_, i) => i).sort((a, b) => t[a]!.x - t[b]!.x || t[a]!.y - t[b]!.y);
  const half = (list: number[]) => {
    const out: number[] = [];
    for (const i of list) {
      while (out.length > 1 && turn(t[out.at(-2)!]!, t[out.at(-1)!]!, t[i]!) <= 0) out.pop();
      out.push(i);
    }
    return out.slice(0, -1);
  };
  return [...half(all), ...half([...all].reverse())];
};

/** The best loop in one go: it meets the towns on the edge in the order they come round it, with the rest in between. */
export default (async (d, notes) => {
  const { solution, towns } = d.puzzle as { solution: number[]; towns: Town[] };
  const outer = edge(towns);
  const met = solution.filter((i) => outer.includes(i));
  const from = outer.indexOf(met[0]!);
  const round = [...outer.slice(from), ...outer.slice(0, from)];
  const back = [round[0]!, ...round.slice(1).reverse()];
  if (met.join() !== round.join() && met.join() !== back.join()) throw new Error("the best loop does not follow the edge");
  const o = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const town = async (i: number): Promise<Pt> => (await d.pt(d.page.locator(`[data-game-region] [data-town="${i}"] circle`).first())) as Pt;
  const under = async (i: number): Promise<Pt> => {
    const [x, y] = await town(i);
    return [x, y + LIFT];
  };
  for (const [n, i] of met.entries()) {
    const [x, y] = await town(i);
    notes[`edge${n}`] = [x - o.x - 24, y - o.y - 24, 48, 48].map(Math.round);
  }
  notes.met = met;
  await d.wait(600);
  await d.clip("edge", async () => {
    await d.wait(500);
    const way = await Promise.all([...solution.slice(1), 0].map(under));
    await d.drag([await under(0), ...way], 290 * way.length, { hold: 200, end: 150, after: 1000 });
  });
  const said = await d.page.locator("[data-game-region]").innerText();
  d.log(said.slice(0, 80));
}) satisfies GuidePlay;
