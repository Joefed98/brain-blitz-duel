import type { Pt } from "../../staged-demos/lib";
import { slideFinger } from "../../staged-demos/games/unblock";
import { UT_LIFT, utToPx } from "../../../src/puzzles/untangleScene";
import type { GuidePlay } from "../record";

type Spot = readonly number[];
const turn = (p: Spot, q: Spot, r: Spot) => Math.sign((q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!));

/** The deal's own five moves, in an order its rules allow. When the last is left, every crossing is on that bead's own threads. */
export default (async (d, notes) => {
  const at = `[data-game-region] [data-ut-board]`;
  const board = (await d.page.locator(at).boundingBox())!;
  const region = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const [bw, bh, pad] = (await d.page.locator(at).getAttribute("data-ut-layout"))!.split(",").map(Number) as [number, number, number];
  const spot = (q: Spot, lift = 0): Pt => {
    const [x, y] = utToPx({ bw, bh, pad }, q);
    return [board.x + x, board.y + y + lift];
  };
  const { home, edges, dots: start } = d.puzzle as { home: number[][]; edges: number[][]; dots: number[][] };
  const dots = start.map((q) => q.slice());
  const ring = (k: number, half = 20) => {
    const [x, y] = spot(dots[k]!);
    return [x - region.x - half, y - region.y - half, half * 2, half * 2].map(Math.round);
  };
  const crossings = () =>
    edges.flatMap((e, i) =>
      edges.slice(i + 1).flatMap((f) => {
        if (e.some((v) => f.includes(v))) return [];
        const [a, b, c, g] = [dots[e[0]!]!, dots[e[1]!]!, dots[f[0]!]!, dots[f[1]!]!];
        return turn(a, b, c) !== turn(a, b, g) && turn(c, g, a) !== turn(c, g, b) ? [[...e, ...f]] : [];
      }),
    );
  const solve = async (k: number, ms: number, after: number) => {
    await slideFinger(d, spot(dots[k]!), spot(home[k]!, UT_LIFT), ms, { hold: 180, end: 200, after });
    dots[k] = home[k]!;
    // (A drop the rules refuse goes back: what the screen counts must be what is worked out here.)
    const said = (await d.page.locator("[data-game-region]").innerText()).replace(/\s+/g, " ");
    if (!said.includes(`${crossings().length} crossing`) && crossings().length) throw new Error(`the board says ${said.slice(0, 80)}, not ${crossings().length} crossings`);
  };
  await d.wait(600);
  await d.clip("control", async () => {
    await d.wait(500);
    await solve(1, 1100, 1100);
  });
  notes.across = ring(2);
  const before = crossings().length;
  await d.clip("outside", async () => {
    await d.wait(500);
    await solve(2, 1200, 1100);
  });
  if (crossings().length > before - 5) throw new Error("taking it outside clears too little");
  for (const k of [7, 3]) await solve(k, 140, 300);
  const left = crossings();
  const onAll = dots.map((_, k) => k).filter((k) => left.every((c) => c.includes(k)));
  if (left.length < 3 || onAll.join() !== "6") throw new Error(`the crossings left are on beads ${onAll.join() || "none"}, not on bead 6 alone`);
  notes.shared = ring(6);
  const way = (a: Pt, b: Pt) => Array.from({ length: 25 }, (_, k) => [0, 1].map((j) => Math.round(a[j]! + ((b[j]! - a[j]!) * k) / 24 - (j ? region.y : region.x))));
  const mine = edges.filter((e) => e.includes(6)).map((e) => (e[0] === 6 ? e[1]! : e[0]!));
  if (mine.length !== 2) throw new Error("bead 6 has not two threads");
  [notes.threadA, notes.threadB] = mine.map((k) => way(spot(dots[6]!), spot(dots[k]!)));
  notes.left = left.length;
  await d.clip("shared", async () => {
    await d.wait(500);
    await solve(6, 1100, 2300);
  });
  if (crossings().length) throw new Error("it is not untangled");
}) satisfies GuidePlay;
