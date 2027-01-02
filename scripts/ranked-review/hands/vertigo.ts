import type { Hand } from "../hands";
const st = (s: any) => s && `u ${(s.u / 1048576).toFixed(2)} push ${s.st} air ${s.air} hops ${s.hops} spins ${s.spins} falls ${s.falls}`;
export default async (h: Hand) => {
  const go = async (name: string, want: number | null, f: () => Promise<void>, ms = 500) => { const r = await h.try(name, want, f, ms); h.note(`   sent ${r.events.slice(0, 8).map((e: any) => [e.t, e.a, e.b, e.c, e.d].join("/")).join(" ")}; ${st(r.before)} -> ${st(r.after)}`); };
  await go("slide right 40 px and hold 0.3 s, lift", null, async () => { await h.drag([[0.3, 0.8], [0.4, 0.8]], 100, true); await h.wait(300); await h.up(); });
  await go("slide left 40 px and hold 0.3 s, lift", null, async () => { await h.drag([[0.5, 0.8], [0.4, 0.8]], 100, true); await h.wait(300); await h.up(); });
  await go("a plain tap (hop)", 1, () => h.tap(0.5, 0.8, 60), 900);
  await go("a very quick tap (25 ms)", 1, () => h.tap(0.8, 0.8, 25), 900);
  await go("a tap with 8 px of drift", 1, () => h.drag([[0.5, 0.8], [0.52, 0.8]], 80), 900);
  await go("tap, then swipe down in the air (back spin)", null, async () => { await h.tap(0.5, 0.7, 40); await h.wait(140); await h.drag([[0.5, 0.6], [0.5, 0.72]], 90); }, 900);
  await go("tap, then a crooked swipe up in the air", null, async () => { await h.tap(0.5, 0.7, 40); await h.wait(140); await h.drag([[0.5, 0.7], [0.56, 0.58]], 90); }, 900);
  await go("steering with the left thumb, hop with the right", null, async () => {
    const a = { x: h.box.x + 90, y: h.box.y + 600, id: 1 }, b = { x: h.box.x + 320, y: h.box.y + 600, id: 2 };
    await h.fingers("touchStart", [a]); await h.wait(40); await h.fingers("touchMove", [{ ...a, x: a.x + 40 }]); await h.wait(150);
    await h.fingers("touchStart", [{ ...a, x: a.x + 40 }, b]); await h.wait(50); await h.fingers("touchEnd", [b]); await h.wait(200); await h.fingers("touchEnd", []);
  }, 700);
};
