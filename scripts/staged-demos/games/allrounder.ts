import { AR_DO, AR_DOWN, AR_EVENTS, AR_MOVE, AR_PH, AR_TRACK, arEvent, rounderAdvance, rounderInit, type ArState } from "../../../src/lib/arcade/allrounder";
import { arFit } from "../../../src/lib/arcade/allrounder.picture";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { meet, player } from "../../allrounder-players";
import type { Play, Pt } from "../lib";

/** One moment of each event, by event id: its words, and the ticks it shows (from, and how long after its payoff comes up). */
const SHOWN: readonly { caption: string; from: (s: ArState) => boolean }[] = [
  { caption: "Sprint: tap as each boot lands", from: (s) => s.dist > AR_TRACK * 0.66 },
  { caption: "Long jump: let go on the red line", from: (s) => s.no === 1 && s.k > s.deal.runs[1]! - 92 },
  { caption: "High jump: slide with the light", from: (s) => s.no === 2 && s.act === AR_DO.run && s.ak > 22 },
  { caption: "Hammer: circle, let go in the gold", from: (s) => s.no === 1 && s.turned > 65536 * 5.2 },
  { caption: "Vault: pull at the box, let go", from: (s) => s.no === 2 && s.k > s.box - 70 },
];
const AFTER = [34, 44, 40, 4, 60];

/** A master's meeting, planned on the example's own deal and then done with a real finger. */
export default (async (d) => {
  const seed = (d.puzzle as { seed: number }).seed;
  const run = meet(seed, "normal", player("master", 7));
  const box = await d.page.evaluate(() => {
    const r = document.querySelector("[data-game-region] [data-game-arena]")!.getBoundingClientRect();
    return { l: r.left, t: r.top, width: r.width, height: r.height };
  });
  const f = arFit(box);
  const pt = (x: number, y: number): Pt => [box.l + f.x + x * f.k, box.t + f.y + y * f.k];
  const at = new Map<number, () => Promise<void>>();
  for (const e of run.log) {
    // Once each: a step that moved the sim on by no tick asks for the same touch again.
    let made = false;
    at.set(e.t, async () => {
      if (made) return;
      made = true;
      await (e.k === AR_DOWN ? d.press(pt(e.a, e.b)) : e.k === AR_MOVE ? d.move(pt(e.a, e.b)) : d.release());
    });
  }

  // Where each event's moment starts and ends, read off the planned run.
  const inputs = new Map(run.log.map((e) => [e.t, e as unknown as ArcadeInputEvent]));
  const s = rounderInit(seed, "normal");
  const from: number[] = [];
  const to: number[] = [];
  while (!s.ended) {
    rounderAdvance(s, inputs.get(s.tick + 1) ?? null);
    const ev = arEvent(s);
    if (s.ph === AR_PH.play && from[ev] === undefined && SHOWN[ev]!.from(s)) from[ev] = s.tick;
    if (s.ph === AR_PH.show && from[ev] !== undefined && to[ev] === undefined) to[ev] = s.tick + AFTER[ev]!;
  }
  if (from.length !== AR_EVENTS) throw new Error("allrounder: an event is missing its moment");
  for (const ev of s.deal.order) {
    await d.follow(at, from[ev]!);
    await d.clip(SHOWN[ev]!.caption, () => d.follow(at, to[ev]!));
    d.log(`event ${ev}: ticks ${from[ev]} to ${to[ev]}`);
  }
  // A real touch may land a tick from its plan: every event is still worth nearly all its points.
  const end = await d.state<ArState>();
  for (const ev of s.deal.order.slice(0, 4)) if (end.pts[ev]! < run.s.pts[ev]! - 2) throw new Error(`off the plan: event ${ev} was worth ${end.pts[ev]}, not ${run.s.pts[ev]}`);
}) satisfies Play;
