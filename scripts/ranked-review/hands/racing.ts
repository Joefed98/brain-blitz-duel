import type { Hand } from "../hands";
export default async (h: Hand) => {
  const say = (r: any) => h.note(`   stick (steer, pedal): ${r.events.filter((e: any) => e.k === 7).map((e: any) => `${e.a},${e.b}`).slice(-4).join(" | ") || "none"}; speed ${r.before?.v ?? "?"} to ${r.after?.v ?? "?"}`);
  say(await h.try("thumb down and up 60 px before the lights go out", null, () => h.drag([[0.5, 0.75], [0.5, 0.68]], 250, true), 300));
  await h.up();
  for (let i = 0; i < 40; i++) { const s = (await h.read()).state; if ((s?.tick ?? 0) > 330) break; await h.wait(200); }
  say(await h.try("thumb up 70 px and hold 0.8 s: go", null, async () => { await h.drag([[0.5, 0.8], [0.5, 0.715]], 120, true); await h.wait(800); }, 200));
  await h.up();
  say(await h.try("up and 30 px right: a gentle right-hander", null, () => h.drag([[0.5, 0.8], [0.577, 0.72], [0.577, 0.72]], 500), 200));
  say(await h.try("a flick left and right", null, () => h.drag([[0.5, 0.8], [0.35, 0.74], [0.65, 0.74]], 300), 200));
  say(await h.try("down 60 px: brake", null, () => h.drag([[0.5, 0.75], [0.5, 0.82], [0.5, 0.82]], 400), 200));
  say(await h.try("starts in the far bottom left corner", null, () => h.drag([[0.06, 0.95], [0.06, 0.87], [0.06, 0.87]], 400), 200));
  say(await h.try("starts high on the screen", null, () => h.drag([[0.5, 0.3], [0.5, 0.22], [0.5, 0.22]], 400), 200));
};
