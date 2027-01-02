import type { Hand } from "../hands";
const st = (s: any) => s && `cell ${s.cell % 22},${Math.floor(s.cell / 22)} dir ${s.dir} wire ${s.trail?.length} lives ${s.lives}`;
export default async (h: Hand) => {
  const go = async (name: string, want: number | null, f: () => Promise<void>, ms = 350) => { const r = await h.try(name, want, f, ms); h.note(`   ${st(r.before)} -> ${st(r.after)}`); };
  await go("swipe up 60 px in 0.1 s", 1, () => h.drag([[0.5, 0.8], [0.5, 0.73]], 100));
  await go("swipe right, very short (20 px, 50 ms)", 1, () => h.drag([[0.4, 0.8], [0.455, 0.8]], 50));
  await go("one stroke round a corner: up then right", 2, () => h.drag([[0.3, 0.8], [0.3, 0.72], [0.45, 0.72]], 220));
  await go("a crooked swipe down (20 px sideways in 60)", 1, () => h.drag([[0.5, 0.6], [0.55, 0.675]], 100));
  await go("two swipes 80 ms apart: left, then down", 2, async () => { await h.drag([[0.6, 0.7], [0.45, 0.7]], 70); await h.wait(80); await h.drag([[0.5, 0.6], [0.5, 0.68]], 70); });
  await go("a tap (stop)", 1, () => h.tap(0.5, 0.8, 60));
  await go("a 45 degree swipe", null, () => h.drag([[0.5, 0.8], [0.6, 0.754]], 90));
  await go("swipe up from the bottom edge", 1, () => h.drag([[0.5, 0.995], [0.5, 0.92]], 100));
};
