import type { Hand } from "../hands";
export default async (h: Hand) => {
  const U = 16384, pos = (r: any) => h.note(`   the thumb asked for ${r.events.slice(-1).map((e: any) => `${(e.a / U).toFixed(2)},${(e.b / U).toFixed(2)}`)}; the stick is at ${((r.after?.mx ?? 0) / U).toFixed(2)},${((r.after?.my ?? 0) / U).toFixed(2)}; hits ${r.before?.hits ?? 0} to ${r.after?.hits ?? 0}, shots ${r.before?.shots ?? 0} to ${r.after?.shots ?? 0}`);
  await h.wait(700);
  pos(await h.try("put the thumb down away from the stick, lower right", null, () => h.tap(0.75, 0.85, 300), 200));
  pos(await h.try("drag slowly left to right, 0.5 s", null, () => h.drag([[0.3, 0.85], [0.7, 0.85]], 500), 200));
  pos(await h.try("a flick up through the middle, 0.1 s", null, () => h.drag([[0.5, 0.9], [0.5, 0.55]], 100), 300));
  await h.wait(1500);
  pos(await h.try("a slow push up through the middle, 0.6 s", null, () => h.drag([[0.5, 0.9], [0.5, 0.6]], 600), 300));
  await h.wait(1500);
  pos(await h.try("drag up past halfway (the stick must stay in its half)", null, () => h.drag([[0.5, 0.9], [0.5, 0.2]], 400), 200));
  pos(await h.try("two quick dabs", null, async () => { await h.tap(0.3, 0.8, 40); await h.tap(0.7, 0.8, 40); }, 200));
};
