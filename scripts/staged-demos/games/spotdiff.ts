import { PAINT_SCENES, type PaintSceneId } from "../../../src/lib/duel/doubleTakePainted";
import { panelFit } from "../../../src/puzzles/doubleTakePaintedStage";
import type { Play, Pt } from "../lib";

export default (async (d) => {
  const [first] = d.puzzle.painted as { scene: PaintSceneId; changes: string[] }[];
  const box = async (which: number) => (await d.page.locator("[data-dt-paint-panel]").nth(which).boundingBox())!;
  const [top, low] = [await box(0), await box(1)];
  const fit = panelFit(top.width, top.height * 2 + 6);
  const at = (b: typeof top, x: number, y: number): Pt => [b.x + x * fit.s, b.y + (y - fit.y0) * fit.s];
  const spot = (b: typeof top, id: string): Pt => {
    const s = PAINT_SCENES[first!.scene].diffs.find((v) => v.id === id)!;
    return at(b, s.x, s.y);
  };
  const lit = (p: Pt) => ({ box: [p[0] - 27, p[1] - 27, 54, 54] as [number, number, number, number] });
  await d.clip("Compare the two panels", async () => {
    await d.wait(500);
    await d.light("ring", [lit(spot(top, "buoy"))], 1500, { round: true });
    await d.wait(1600);
    await d.light("ring", [lit(spot(low, "buoy"))], 1500, { round: true });
    await d.wait(1700);
  });
  await d.clip("Tap what changed, in either panel", async () => {
    await d.wait(500);
    await d.tap(spot(low, "buoy"), { after: 1500 });
    await d.tap(spot(top, "window"), { after: 1500 });
  });
  await d.clip("Wrong taps cost points", async () => {
    await d.wait(600);
    await d.tap(at(low, 250, 40), { after: 2100 });
  });
  // A fresh round for the last stage: the wrong tap's cross would come back with the cut.
  await d.open();
  for (const id of first!.changes) if (id !== "fish") await d.tap(spot(low, id), { hold: 30, after: 120 });
  await d.wait(900);
  await d.clip("Find all six for the next picture", async () => {
    await d.wait(400);
    await d.light("ring", [lit(spot(low, "fish"))], 1300, { round: true });
    await d.wait(1400);
    await d.tap(spot(low, "fish"), { after: 2600 });
  });
}) satisfies Play;
