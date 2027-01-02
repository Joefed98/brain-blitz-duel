import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";
import { slideFinger } from "../../staged-demos/games/unblock";

type Clip = { pre?: [number, number, number][] };
interface Car { id: number; axis: "h" | "v"; row: number; col: number; len: number }

/** What blocks the blocker: each link of the chain is checked on the board as it stands. */
export default (async (d, notes) => {
  const cars = d.puzzle.vehicles as Car[];
  const box = (await d.page.locator("[data-game-region] [data-unblock-grid]").boundingBox())!;
  const [cw, ch] = [box.width / 7, box.height / 7];
  const at = new Map(cars.map((c) => [c.id, c.axis === "h" ? c.col : c.row]));
  const car = (id: number) => `[data-unblock-car="${id}"]`;
  const of = (id: number) => cars.find((c) => c.id === id)!;
  const cells = (id: number, place = at.get(id)!) => Array.from({ length: of(id).len }, (_, i) => (of(id).axis === "h" ? [of(id).row, place + i] : [place + i, of(id).col]).join());
  const taken = (not: number) => new Map(cars.filter((c) => c.id !== not).flatMap((c) => cells(c.id).map((k) => [k, c.id] as const)));
  const slide = async (id: number, to: number, ms: number, after: number) => {
    const way = taken(id);
    const from = at.get(id)!;
    for (let p = from; p !== to; p += Math.sign(to - from)) for (const k of cells(id, p + Math.sign(to - from))) if (way.has(k)) throw new Error(`${id} meets ${way.get(k)}`);
    const by = to - from;
    const pt = await d.pt(car(id));
    await slideFinger(d, pt, of(id).axis === "h" ? [pt[0] + by * cw, pt[1]] : [pt[0], pt[1] + by * ch], ms, { hold: ms > 200 ? 60 : 0, end: ms > 200 ? 40 : 20, after });
    at.set(id, to);
  };
  const place = (id: number) => at.get(id)!;
  const all = (id: number) => Array.from({ length: 8 - of(id).len }, (_, p) => p);
  const say = (what: string, got: string, ok: boolean) => {
    d.log(`${what}: ${got}`);
    if (!ok) throw new Error(`${what}: ${got}`);
  };
  /** The cars this one would meet on its slide to each place that is clear of a square. */
  const clearOf = (id: number, square: string) => all(id).filter((p) => !cells(id, p).includes(square)).map((p) => [p, [...new Set(all(id).filter((q) => q >= Math.min(p, place(id)) && q <= Math.max(p, place(id))).flatMap((q) => cells(id, q).flatMap((k) => taken(id).get(k) ?? [])))]] as const);
  /** `by` stands on the way to every one of those places, and alone on the way to the nearest: move it and the car can go. */
  const heldBy = (what: string, id: number, square: string, by: number) => {
    const places = clearOf(id, square);
    const nearest = [...places].sort((a, b) => Math.abs(a[0] - place(id)) - Math.abs(b[0] - place(id)))[0]!;
    say(what, places.map(([p, who]) => `${p}: ${who.join()}`).join(" / "), places.length > 0 && places.every(([, who]) => who.includes(by)) && nearest[1].join() === String(by));
    return nearest[0];
  };
  await d.wait(500);
  const [gold, purple, long, short, low, tall] = [0, 1, 4, 3, 6, 2];
  const deal = [...at].join(" ");
  const ready = [[10, 0], [tall, 1], [11, 4], [9, 5]] as const;
  for (const [id, to] of ready) await slide(id, to, 140, 260);
  await d.wait(500);
  // Nothing but the long one stands in purple's column; wherever that is clear of it, the short one is in the way; and
  // wherever the short one is clear of the long one's row, the low one is in its. The low one can move.
  const column = of(purple).col;
  const met = [...new Set(Array.from({ length: 7 }, (_, r) => taken(purple).get([r, column].join())).filter((x) => x !== undefined))].join();
  say("purple is blocked by", met, met === String(long));
  const longTo = heldBy("the long one by", long, [0, column].join(), short);
  const shortTo = heldBy("the short one by", short, [0, of(short).col].join(), low);
  const free = clearOf(low, [shortTo + 1, of(low).col].join());
  const lowTo = 3;
  say("the low one can go to", free.map(([p, who]) => `${p}: ${who.join() || "free"}`).join(" / "), free.some(([p, who]) => p === lowTo && !who.length));
  for (const [name, id] of Object.entries({ gold, purple, long, short, low })) notes[name] = await pageBox(d, [car(id)], 3);
  const chain = [[low, lowTo], [short, shortTo], [long, longTo]] as const;
  await d.clip("chain", async () => {
    await d.wait(250);
    for (const [id, to] of chain) await slide(id, to, 320, 80);
    await slide(purple, 0, 420, 700);
  });
  await d.wait(400);
  // Back to the deal: what follows is played from there.
  for (const [id, to] of [[purple, 5], [long, 3], [short, 0], [low, 2], [9, 3], [11, 2], [tall, 2], [10, 1]] as const) await slide(id, to, 140, 200);
  if ([...at].join(" ") !== deal) throw new Error("the board is not as it was dealt");
  const back = ready.length + chain.length + 1 + 8;
  const toHome = [[10, 0], [low, 3], [gold, 3], [11, 4], [short, 1], [long, 1], [tall, 3]] as const;
  for (const [id, to] of toHome) await slide(id, to, 140, 200);
  await d.wait(400);
  // Gold goes home first and stands across the tall one's line: that is stopped against it until gold backs off.
  await d.clip("home", async () => {
    await d.wait(400);
    await slide(gold, 5, 700, 400);
    const stop = taken(tall).get([place(tall) - 1, of(tall).col].join());
    say("the tall one is stopped by", String(stop), stop === gold);
    const pt = await d.pt(car(tall));
    await slideFinger(d, pt, [pt[0], pt[1] - 2 * ch], 700, { hold: 60, end: 200, after: 450 });
    await slide(gold, 3, 600, 400);
    await slide(tall, 0, 700, 700);
  });
  await d.wait(400);
  await slide(9, 5, 140, 600);
  await d.clip("finish", async () => {
    await d.wait(500);
    await slide(gold, 5, 700, 350);
    await slide(purple, 0, 750, 1900);
  });
  // The stage keeps no board, so a clip's earlier slides are played again as it opens. A slide needs only its
  // press, its last place and its lift, and the fewer there are the sooner the picture is up.
  return (log) => {
    const [chain, home, finish] = log.clips as [Clip, Clip, Clip];
    const slides = (clip: Clip) => {
      const out: [number, number, number][][] = [];
      for (const [i, touch] of clip.pre!.entries()) {
        if (touch[0] === 0) out.push([]);
        if (touch[0] !== 1 || clip.pre![i + 1]?.[0] !== 1) out.at(-1)!.push(touch);
      }
      return out;
    };
    const [a, b, c] = [slides(chain), slides(home), slides(finish)];
    if (a.length !== ready.length || b.length !== back + toHome.length || c.length !== b.length + 5) throw new Error(`slides before the clips: ${a.length}, ${b.length}, ${c.length}`);
    chain.pre = a.flat();
    home.pre = b.slice(back).flat();
    // Gold's trip home and back, and the slide that was stopped, change nothing; the tall one's way down and up is one slide.
    const [down, up] = [c[b.length - 1]!, c[b.length + 3]!];
    finish.pre = [...c.slice(back, b.length - 1), [down[0]!, ...up.slice(1)], ...c.slice(b.length + 4)].flat();
  };
}) satisfies GuidePlay;
