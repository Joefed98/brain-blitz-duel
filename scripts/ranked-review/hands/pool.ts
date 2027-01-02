import type { Hand } from "../hands";
/** Page px (390x844) from behind the white: the white sits at about 195,545 and the cue runs straight down from it. */
export default async (h: Hand) => {
  const at = (x: number, y: number): [number, number] => [(x - h.box.x) / h.box.w, (y - h.box.y) / h.box.h];
  const still = async () => { for (let i = 0; i < 60; i++) { const s = (await h.read()).state; if (!s || s.phase === 0) break; await h.wait(200); } await h.wait(700); };
  const nearestBall = (r: any) => {
    const e = r.events[0], s = r.before;
    if (!e || !s?.balls) return;
    const cue = s.balls.find((b: any) => b.id === 0) ?? s.balls[0], a = Math.atan2(e.b, e.a);
    const off = s.balls.filter((b: any) => b !== cue && !b.down).map((b: any) => ({ id: b.id, d: (Math.abs(Math.atan2(Math.sin(a - Math.atan2(b.y - cue.y, b.x - cue.x)), Math.cos(a - Math.atan2(b.y - cue.y, b.x - cue.x)))) * 180) / Math.PI })).sort((p: any, q: any) => p.d - q.d)[0];
    h.note(`   went ${((a * 180) / Math.PI).toFixed(1)} deg, ${off.d.toFixed(2)} deg from ball ${off.id}'s middle; power ${e.c}`);
  };
  await h.wait(600);
  // HANDS_FEW=1: only the strokes that matter, for a run slowed far enough that every touch is seen (slow-hands.ts --slow=15).
  if (process.env["HANDS_FEW"]) {
    for (const [name, x, ms] of [["pull back 70 px and push through, 0.5 s", 195, 500], ["the same in 0.18 s", 195, 180], ["the same, 25 px to the side of the cue", 220, 400]] as const) {
      nearestBall(await h.try(name, 1, () => h.drag([at(x, 600), at(x, 670), at(x, 590)], ms), 500));
      await still();
    }
    return;
  }
  nearestBall(await h.try("pull the cue back 60 px and push through", 1, () => h.drag([at(195, 600), at(195, 660), at(195, 590)], 500), 500));
  await still();
  await h.try("pull back and let go without pushing (meant: no shot, or a shot as in other pool games?)", 0, () => h.drag([at(195, 600), at(195, 680)], 350), 600);
  await h.try("drag the aim slowly 40 px on the cloth", 0, () => h.drag([at(90, 400), at(130, 400)], 500), 300);
  nearestBall(await h.try("quick pull and push, 0.18 s", 1, () => h.drag([at(195, 600), at(195, 670), at(195, 590)], 180), 600));
  await still();
  nearestBall(await h.try("crooked pull, 18 px across", 1, () => h.drag([at(195, 600), at(213, 670), at(195, 588)], 450), 600));
  await still();
  nearestBall(await h.try("starts 25 px to the side of the cue", 1, () => h.drag([at(220, 610), at(220, 680), at(220, 600)], 450), 600));
  await still();
  nearestBall(await h.try("starts 45 px to the side of the cue (the grip is 30)", null, () => h.drag([at(240, 610), at(240, 680), at(240, 600)], 450), 600));
  await still();
  await h.try("tap ahead on the cloth, then shoot", 1, async () => { await h.tap(...at(195, 300), 50); await h.wait(500); await h.drag([at(195, 600), at(195, 690), at(195, 585)], 400); }, 600).then(nearestBall);
  await still();
  await h.try("two shots in quick succession, the second while balls roll", 1, async () => { await h.drag([at(195, 600), at(195, 660), at(195, 590)], 250); await h.drag([at(195, 600), at(195, 660), at(195, 590)], 250); }, 600);
};
