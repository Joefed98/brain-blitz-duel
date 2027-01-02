import type { Hand } from "../hands";
const a = (e: any) => e && `${((Math.atan2(-e.b, e.a) * 180) / Math.PI).toFixed(1)} degrees, speed step ${e.c}`;
export default async (h: Hand) => {
  const go = async (name: string, want: number | null, f: () => Promise<void>, ms = 1500) => { const r = await h.try(name, want, f, ms); if (r.events.length) h.note(`   ${r.events.map(a).join(" | ")}`); };
  await go("drag straight up 150 px and let go (wanted 90.0)", 1, () => h.drag([[0.5, 0.85], [0.5, 0.672]], 300));
  await go("drag up and right at 45 degrees from off the gun", 1, () => h.drag([[0.2, 0.85], [0.47, 0.724]], 300));
  await go("a quick flick up (60 ms)", 1, () => h.drag([[0.5, 0.85], [0.5, 0.7]], 60));
  await go("a tap on the gun (swap)", 1, () => h.tap(0.5, 0.88, 50), 500);
  await go("a tap on the reef (means nothing)", 0, () => h.tap(0.5, 0.3, 50), 500);
  await go("two shots 200 ms apart", 2, async () => { await h.drag([[0.5, 0.85], [0.45, 0.67]], 120); await h.wait(200); await h.drag([[0.5, 0.85], [0.55, 0.67]], 120); });
  await go("aim, then change your mind: drag back to the start and lift", 0, () => h.drag([[0.5, 0.85], [0.5, 0.7], [0.5, 0.85]], 500));
};
