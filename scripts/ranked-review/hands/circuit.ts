import type { Hand } from "../hands";
const diff = (a: any, b: any) => (a?.grid && b?.grid ? a.grid.map((v: number, i: number) => (v !== b.grid[i] ? i : -1)).filter((i: number) => i >= 0) : []);
export default async (h: Hand) => {
  const go = async (name: string, want: number | null, f: () => Promise<void>, ms = 250) => { const r = await h.try(name, want, f, ms); h.note(`   tiles turned: ${JSON.stringify(diff(r.before, r.after))} overdrive ${r.after?.od}`); };
  await go("tap a tile in the middle", 1, () => h.tap(0.4, 0.5, 50));
  await go("a very quick tap (20 ms) on it", 1, () => h.tap(0.4, 0.5, 20));
  await go("two taps on one tile, 110 ms apart", 2, async () => { await h.tap(0.55, 0.6, 30); await h.wait(110); await h.tap(0.55, 0.6, 30); });
  await go("two thumbs on two tiles at the same moment", 2, async () => {
    const a = { x: h.box.x + 100, y: h.box.y + 500, id: 1 }, b = { x: h.box.x + 250, y: h.box.y + 300, id: 2 };
    await h.fingers("touchStart", [a, b]); await h.wait(50); await h.fingers("touchEnd", []);
  });
  await go("a tap in the left column", 1, () => h.tap(0.06, 0.7, 50));
  await go("a tap that slides 30 px", 1, () => h.drag([[0.4, 0.7], [0.48, 0.7]], 90));
  await go("hold the Overdrive rail 0.5 s", 2, () => h.tap(0.95, 0.5, 500));
  await go("hold the rail and tap a tile with the other thumb", 3, async () => {
    const a = { x: h.box.x + h.box.w * 0.95, y: h.box.y + 400, id: 1 }, b = { x: h.box.x + 150, y: h.box.y + 350, id: 2 };
    await h.fingers("touchStart", [a]); await h.wait(120); await h.fingers("touchStart", [a, b]); await h.wait(50); await h.fingers("touchEnd", [b]); await h.wait(150); await h.fingers("touchEnd", []);
  }, 350);
};
