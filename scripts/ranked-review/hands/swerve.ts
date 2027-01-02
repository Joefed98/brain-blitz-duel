import type { Hand } from "../hands";
const st = (s: any) => s && `stick ${s.sa},${s.sb} engine ${s.engine} flicks ${s.count} roll ${s.rollT} flip ${s.flipT} charge ${s.charge} hits ${s.crashes}`;
export default async (h: Hand) => {
  const go = async (name: string, want: number | null, f: () => Promise<void>, ms = 400) => { const r = await h.try(name, want, f, ms); h.note(`   sent ${r.events.slice(0, 8).map((e: any) => [e.t, e.a, e.b, e.c, e.d].join("/")).join(" ")}; ${st(r.before)} -> ${st(r.after)}`); };
  await go("right thumb down and held 0.6 s", null, () => h.tap(0.78, 0.85, 600));
  await go("left thumb slides 40 px right, held, lifted", null, async () => { await h.drag([[0.2, 0.85], [0.3, 0.85]], 120, true); await h.wait(200); await h.up(); });
  await go("flick left on the right half (roll), 60 px in 80 ms", null, () => h.drag([[0.85, 0.85], [0.7, 0.85]], 80), 1100);
  await go("flick up (flip)", null, () => h.drag([[0.8, 0.88], [0.8, 0.8]], 80), 1300);
  await go("a slow slide up (160 ms), a beginner's flick", null, () => h.drag([[0.8, 0.88], [0.8, 0.8]], 220), 1300);
  await go("a flick at 40 degrees (crooked)", null, () => h.drag([[0.8, 0.88], [0.72, 0.84]], 80), 1300);
  await go("flick down with the boost not ready", null, () => h.drag([[0.8, 0.8], [0.8, 0.88]], 80), 900);
  await go("two thumbs: stick held right, engine on, then flick up", null, async () => {
    const a = { x: h.box.x + 80, y: h.box.y + 650, id: 1 }, b = { x: h.box.x + 310, y: h.box.y + 680, id: 2 }, a2 = { ...a, x: a.x + 30 };
    await h.fingers("touchStart", [a]); await h.fingers("touchMove", [a2]); await h.fingers("touchStart", [a2, b]); await h.wait(500);
    for (let i = 1; i <= 5; i++) { await h.fingers("touchMove", [a2, { ...b, y: b.y - i * 14 }]); await h.wait(14); }
    await h.wait(200); await h.fingers("touchEnd", []);
  }, 900);
};
