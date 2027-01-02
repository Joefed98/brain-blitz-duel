import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { landingGameFor, LL_FP, LL_H, LL_INPUT, LL_OFF, LL_W } from "../../../src/lib/arcade/landing";
import { dealLanding } from "../../../src/lib/arcade/landingDeal";
import { landingFit } from "../../../src/lib/arcade/landing.renderer";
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
  const draw = (drags: Drag[], until = 9_999) => {
    const events: ArcadeInputEvent[] = [];
    let s = game.init(seed);
    until = Math.min(until, Math.max(0, ...drags.map((v) => v[0] + v[3] + 2)));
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
    return events;
  };
  const plan = (drags: Drag[], until: number) => {
    const events = draw(drags);
    let s = game.init(seed);
    while (s.tick < until && !game.isOver(s)) s = game.step(s, events.findLast((e) => e.t === s.tick + 1) ?? null);
    d.log({ planned: s.landings.map((l) => [l.id, l.tick]), near: s.rec?.near.map((n) => [n.a, n.b, n.from, n.ticks]), crash: s.crash });
    return events;
  };
  const fly = async (drags: Drag[], until: number) => {
    const events = plan(drags, until);
    const box = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
    // Where the game itself puts the field in its play area (landing.renderer.ts), as its own touches are read.
    const { k, ox, oy } = landingFit(box.width, box.height);
    const at = (x: number, y: number): Pt => [box.x + ox + x * k, box.y + oy + y * k];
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
    for (const t of [40, 60, 80, 100, 115]) if (!does.has(t)) does.set(t, async () => {});
    return (tick: number) => d.follow(does, tick);
  };
  /** The run went as planned: the same planes down on the same ticks. */
  const asPlanned = async (...want: number[]) => {
    const s = (await d.state()) as { landings: { id: number; tick: number }[] };
    const got = s.landings.map((l) => `${l.id}@${l.tick}`);
    d.log({ landed: got });
    for (const id of want) if (!got.some((l) => l.startsWith(`${id}@`))) throw new Error(`landing: plane ${id} did not land as planned, record again`);
  };

  /** The deal's own proved flight up to `tick`, each of its drags drawn at a hand's pace. */
  const proved = (tick: number): Drag[] => {
    const drags: Drag[] = [];
    const events = dealLanding(seed, "normal", landingRev).events;
    let s = game.init(seed);
    let now: Drag | null = null;
    while (s.tick < tick) {
      const e = events.findLast((v) => v.t === s.tick + 1) ?? null;
      if (e?.c === 1 && !now) {
        // The plane it takes hold of: the nearest to where the finger goes down.
        const far = (p: { x: number; y: number }) => Math.hypot(p.x / LL_FP - e.a, p.y / LL_FP - e.b!);
        now = [e.t, [...s.planes].sort((p, q) => far(p) - far(q))[0]!.id, [], 16];
      } else if (e?.c === 1) now![2].push([e.a, e.b! - LL_OFF]);
      else if (e && now) {
        drags.push(now);
        now = null;
      }
      s = game.step(s, e);
    }
    return drags;
  };

  let to = await fly(
    [
      [130, 0, [[100, 70], [45, 110], [36, 185]], 15],
      [520, 0, [[34, 200], [50, 218], [112, 218]], 45],
    ],
    860,
  );
  await to(495);
  await d.clip("Drag it to its own colour", () => to(825));
  await asPlanned(0);

  await d.open();
  to = await fly([[684, 1, [[196, 300], [212, 240], [216, 170], [200, 110]], 50]], 900);
  await to(596);
  await d.clip("Red rings: steer one away", () => to(850));

  await d.open();
  to = await fly(
    [
      [130, 0, [[200, 90], [250, 170], [250, 240]], 15],
      [345, 0, [[190, 190], [120, 170], [50, 180], [36, 205], [60, 218], [112, 218]], 70],
    ],
    620,
  );
  await to(310);
  await d.clip("Touch it again to change course", () => to(570));

  await d.open();
  to = await fly([...proved(1820), [1862, 7, [[318, 300], [290, 262], [274, 285], [274, 345]], 50]], 2350);
  await to(1836);
  await d.clip("Amber ring: land it first", () => to(2300));
  await asPlanned(7);
}) satisfies Play;
