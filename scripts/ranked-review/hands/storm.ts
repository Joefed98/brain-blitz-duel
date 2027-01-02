import type { Hand } from "../hands";
const st = (s: any) => s && `spark ${s.px >> 8},${s.py >> 8} target ${s.tx},${s.ty} hits ${s.hits} out ${s.out}`;
export default async (h: Hand) => {
  const go = async (name: string, f: () => Promise<void>, ms = 300) => { const r = await h.try(name, null, f, ms); h.note(`   ${st(r.before)} -> ${st(r.after)}`); };
  await go("drag 80 px right over 0.25 s", () => h.drag([[0.4, 0.8], [0.6, 0.8]], 250));
  await go("drag 80 px left over 0.1 s (quick)", () => h.drag([[0.6, 0.8], [0.4, 0.8]], 100));
  await go("a tap with no drag", () => h.tap(0.8, 0.3, 60));
  await go("two short pulls up, 60 ms apart", async () => { await h.drag([[0.5, 0.9], [0.5, 0.84]], 90); await h.wait(60); await h.drag([[0.5, 0.9], [0.5, 0.84]], 90); });
  await go("drag hard into the right edge and 60 px back", () => h.drag([[0.3, 0.8], [0.98, 0.8], [0.83, 0.8]], 500));
  await go("one thumb lands while the other holds", async () => {
    const a = { x: h.box.x + 100, y: h.box.y + 600, id: 1 }, b = { x: h.box.x + 300, y: h.box.y + 600, id: 2 };
    await h.fingers("touchStart", [a]); await h.wait(60); await h.fingers("touchStart", [a, b]); await h.wait(60); await h.fingers("touchMove", [{ ...a, x: a.x + 40 }, b]); await h.wait(100); await h.fingers("touchEnd", []);
  });
};
