import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { landingGameFor, LL_FP, LL_H, LL_INPUT, LL_OFF, LL_W } from "../../../src/lib/arcade/landing";
import type { Play, Pt } from "../lib";

/** A drag: the tick the finger lands on a plane, the plane, the points its line goes through, and the ticks it takes. */
type Drag = [tick: number, plane: number, line: Pt[], ticks: number];

/**
 * Each run is planned on the game's own sim: the planes' lines are given as places on the field, the finger 42 px under
 * them as in play, and the clips' ticks are read off the plan.
 */
export default (async (d) => {
  const { arrivals, landingRev, seed } = d.puzzle;
  const game = landingGameFor("normal", arrivals, landingRev);
  const plan = (drags: Drag[], until: number) => {
    const events: ArcadeInputEvent[] = [];
    let s = game.init(seed);
    while (s.tick < until && !game.isOver(s)) {
      const t = s.tick + 1;
      const drag = drags.find((v) => v[0] === t);
      if (drag) {
        const [, id, line, ticks] = drag;
        const p = s.planes.find((q) => q.id === id)!;
        const from: Pt = [Math.round(p.x / LL_FP), Math.round(p.y / LL_FP)];
        // A plane still off the field can't be touched.
        if (from[0] < 4 || from[1] < 4 || from[0] > LL_W - 4 || from[1] > LL_H - 4) throw new Error(`landing: plane ${id} is off the field on tick ${t}`);
        const pts: Pt[] = [from, ...line.map(([x, y]): Pt => [x, y + LL_OFF])];
        const legs = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i]![0], b[1] - pts[i]![1]));
        const all = legs.reduce((a, b) => a + b, 0);
        for (let i = 0; i <= ticks; i++) {
          let l = (all * i) / ticks;
          let k = 0;
          while (k < legs.length - 1 && l > legs[k]!) l -= legs[k++]!;
          const f = Math.min(1, l / legs[k]!);
          const [a, b] = [pts[k]!, pts[k + 1]!];
          events.push({ t: t + i, k: LL_INPUT, a: Math.round(a[0] + (b[0] - a[0]) * f), b: Math.round(a[1] + (b[1] - a[1]) * f), c: 1, d: 0 });
        }
        const end = pts[pts.length - 1]!;
        events.push({ t: t + ticks + 1, k: LL_INPUT, a: end[0], b: end[1], c: 0, d: 0 });
      }
      s = game.step(s, events.findLast((e) => e.t === t) ?? null);
    }
    d.log({ planned: s.landings.map((l) => [l.id, l.tick]), near: s.rec?.near.map((n) => [n.a, n.b, n.from, n.ticks]), crash: s.crash });
    return events;
  };
  const fly = async (drags: Drag[], until: number) => {
    const events = plan(drags, until);
    const box = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
    const k = Math.min(box.width / LL_W, box.height / LL_H);
    const at = (x: number, y: number): Pt => [box.x + (box.width - LL_W * k) / 2 + x * k, box.y + (box.height - LL_H * k) / 2 + y * k];
    let down = false;
    const does = new Map(
      events.map((e) => [
        e.t,
        async () => {
          if (e.c === 0) await d.release();
          else if (down) await d.move(at(e.a, e.b));
          else await d.press(at(e.a, e.b));
          down = e.c === 1;
        },
      ]),
    );
    // The first long step can run over: short ones up to the first touch, so that it is made on its own tick.
    for (const t of [40, 60, 80, 100, 115]) does.set(t, async () => {});
    return (tick: number) => d.follow(does, tick);
  };
  /** The run went as planned: the same planes down on the same ticks. */
  const asPlanned = async (...want: number[]) => {
    const s = (await d.state()) as { landings: { id: number; tick: number }[] };
    const got = s.landings.map((l) => `${l.id}@${l.tick}`);
    d.log({ landed: got });
    for (const id of want) if (!got.some((l) => l.startsWith(`${id}@`))) throw new Error(`landing: plane ${id} did not land as planned, record again`);
  };

  let to = await fly(
    [
      [130, 0, [[240, 375], [240, 340]], 15],
      [262, 1, [[120, 60], [50, 120], [50, 200], [70, 218], [100, 218]], 15],
      [425, 2, [[330, 190], [200, 140], [60, 150], [60, 218], [100, 218]], 20],
      [470, 0, [[240, 330], [254, 298], [274, 304], [274, 375]], 55],
      [755, 3, [[80, 520], [60, 545], [108, 552], [150, 550]], 15],
      [900, 4, [[180, 60], [110, 30], [40, 60]], 15],
      [920, 5, [[300, 262], [276, 285], [274, 370]], 15],
      [1228, 7, [[312, 290], [284, 284], [274, 304], [274, 372]], 50],
    ],
    1500,
  );
  await to(436);
  await d.clip("Drag it to its own colour", () => to(748));
  await asPlanned(0);
  await to(1190);
  await d.clip("Amber ring: land it first", () => to(1496), { place: 4 });

  await d.open();
  to = await fly(
    [
      [581, 3, [[108, 560], [112, 550], [150, 550]], 12],
      [684, 1, [[190, 170], [160, 145], [100, 150], [58, 185], [62, 218], [110, 218]], 66],
    ],
    900,
  );
  await to(596);
  await d.clip("Red rings: steer one away", () => to(850), { place: 2 });

  await d.open();
  to = await fly(
    [
      [130, 0, [[250, 480], [330, 440], [330, 380], [290, 400]], 20],
      [262, 1, [[120, 60], [50, 120], [50, 200], [70, 218], [100, 218]], 20],
      [425, 2, [[250, 270], [120, 250], [60, 222], [100, 218]], 20],
      [581, 3, [[108, 560], [112, 550], [150, 550]], 12],
      [690, 2, [[240, 240], [258, 250], [258, 285], [225, 318], [150, 325], [80, 310], [45, 265], [55, 222], [105, 218]], 90],
    ],
    930,
  );
  await to(646);
  await d.clip("Touch it again to change course", () => to(905), { place: 3 });
}) satisfies Play;
