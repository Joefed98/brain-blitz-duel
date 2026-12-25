import {
  vertigoGameFor, vgColCentre, vgDealOf, vgRowAt, vgSpeedAt, VG_FALL, VG_GAP, VG_INPUT, VG_MOVER, VG_RUN, VG_STEER_MAX, VG_TILES, type VgState,
} from "../../../src/lib/arcade/vertigo";
import { VgThumbs, vgDragRate, type VgAsked } from "../../../src/lib/arcade/vertigoDrag";
import type { Play } from "../lib";

type Touch = { k: "down" | "move" | "up"; x: number; y: number };
/** Where the thumb slides, px down the play area, and the fastest it goes, px a tick. */
const Y = 600;
/** Lower, until the flick up has been made: it needs the room. */
const LOW = 690;
const PACE = 9;
const EDGE = 44;
const TICK_MS = 1000 / 60;
/** The strip whose light the flick spends, the sliding platform hopped, and the bend where the thumb comes off. */
const STRIP = 3;
const PLATFORM = 17;
const BEND = 24;
const END = 1580;

/** One thumb's touches through the example from tick `start` on, read by the stage's own reader (VgThumbs), and the run they make. */
export function vertigoPlan(seed: number, width: number, start = 130, end = END): { touches: Map<number, Touch[]>; trace: VgState[]; hop: number; boost: number } {
  const rate = vgDragRate(width);
  const game = vertigoGameFor("normal", 3);
  const course = vgDealOf(game.init(seed));
  const pieceAt = (i: number) => course.pieces[i]!;
  /** The line to hold in piece `i` at `s`, and where the way on goes. */
  const nextOf = (i: number) => {
    const nx = pieceAt(i).nx ?? [];
    return nx.length > 1 ? nx.find((j) => course.routes![pieceAt(j).route! - 1]!.kind === (pieceAt(i).s1 < 60 * 1024 ? "narrow" : "wide"))! : nx[0];
  };
  const lineOf = (i: number, s: number, ahead: number): number => {
    const p = pieceAt(i);
    const n = nextOf(i);
    if ((p.nx?.length ?? 0) > 1) return course.routes![pieceAt(n!).route! - 1]!.c;
    if (p.kind === VG_GAP || p.kind === VG_MOVER) return 0;
    if (p.kind === VG_TILES) return vgColCentre(p, p.safe[Math.max(0, Math.min(p.rows.length - 1, vgRowAt(p, Math.min(p.s2 - 1, s + ahead))))]!);
    if (p.strip) return Math.trunc((p.strip * p.hw * 78) / 100);
    return p.turn ? Math.trunc((p.turn * p.hw * 35) / 100) : 0;
  };
  const play = (hop: number, boost: number, until: number) => {
    const touches = new Map<number, Touch[]>();
    const asked: VgAsked = { a: 0, hop: false, boost: false };
    const live = new VgThumbs(asked);
    let [down, x, y, id, away] = [false, Math.round(width / 2), Y, 0, 0];
    const put = (t: number, k: Touch["k"]) => {
      touches.set(t, [...(touches.get(t) ?? []), { k, x, y }]);
      if (k === "down") live.down(++id, x, y, t * TICK_MS);
      else if (k === "move") live.move(id, x, y, t * TICK_MS, width);
      else live.up(id, t * TICK_MS);
      down = k !== "up";
    };
    let s = game.init(seed);
    const trace: VgState[] = [s];
    while (s.tick < until) {
      const t = s.tick + 1;
      const p = pieceAt(s.pi);
      const v = vgSpeedAt(course, s.s);
      const n = nextOf(s.pi);
      let want = lineOf(s.pi, s.s, 8 * v);
      if (n !== undefined && (p.nx?.length ?? 0) < 2 && !p.strip && p.s2 - s.s < (p.kind === VG_TILES ? 5 : 16) * v && !pieceAt(n).route === !p.route) {
        const room = Math.trunc((p.hw * 55) / 100);
        want = Math.max(-room, Math.min(room, lineOf(n, pieceAt(n).s1, 2 * v)));
      }
      const owed = Math.round((want - s.tu - asked.a) / rate);
      if (hop > 0 && t >= hop - 14 && t <= hop + 8) {
        if (t === hop - 14 && down) put(t, "up");
        if (t === hop - 6) {
          [x, y] = [Math.round(width * 0.62), Y];
          put(t, "down");
        }
        if (t === hop) put(t, "up");
      } else if (t < start || (s.falls ?? 0) > 0 || s.phase === VG_FALL || s.pi >= BEND) {
        if (down) put(t, "up");
      } else if (!down) {
        if (away > 0) away--;
        else {
          [x, y] = [Math.round(width * (owed > 0 ? 0.3 : 0.7)), t < boost ? LOW : Y];
          put(t, "down");
        }
      } else if (t > boost - 4 && t <= boost + 4) {
        y -= 15;
        put(t, "move");
      } else if (t > boost + 4 && t < boost + 9) {
        if (t === boost + 7) put(t, "up");
      } else {
        const to = Math.max(EDGE, Math.min(width - EDGE, x + Math.max(-PACE, Math.min(PACE, owed))));
        if (to !== x) {
          x = to;
          put(t, "move");
        } else if (Math.abs(owed) > 6) {
          put(t, "up");
          away = 5;
        }
      }
      const a = Math.round(Math.max(-VG_STEER_MAX, Math.min(VG_STEER_MAX, asked.a)));
      const [b, c] = [asked.hop ? 1 : 0, asked.boost ? 1 : 0];
      asked.a -= a;
      asked.hop = asked.boost = false;
      s = game.step(s, a || b || c ? { t, k: VG_INPUT, a, b, c, d: 0 } : null);
      trace.push(s);
    }
    return { touches, trace };
  };
  // The flick: a little after the strip's light has filled.
  const first = play(-1, -1, 1200).trace;
  const lit = first.find((s, i) => i > 0 && s.pi === STRIP && s.cells > first[i - 1]!.cells);
  const boost = lit ? lit.tick + 12 : -1;
  const second = play(-1, boost, 1300).trace;
  const edge = second.find((s) => s.pi === PLATFORM)?.tick ?? -1;
  const good: number[] = [];
  if (edge > 0)
    for (let h = edge - 26; h < edge; h++) {
      const past = play(h, boost, edge + 70).trace;
      if (!past[past.length - 1]!.falls && past[past.length - 1]!.phase === VG_RUN) good.push(h);
    }
  const hop = good.length ? good[good.length >> 1]! : -1;
  return { ...play(hop, boost, end), hop, boost };
}

export default (async (d) => {
  const box = (await d.page.locator("[data-vertigo-drag]").first().boundingBox())!;
  const { x: left, y: top, width } = box;
  // The round first makes up the time its loading took, a dozen ticks a step; the thumb is planned from where that leaves it.
  let from = await d.tick();
  const settle = async (enough: () => boolean) => {
    for (let even = 0; even < 6 && !enough(); ) {
      await d.step(1);
      const now = await d.tick();
      even = now - from > 2 ? 0 : even + 1;
      from = now;
    }
  };
  let plan!: ReturnType<typeof vertigoPlan>;
  let trace: VgState[] = [];
  const at = (test: (s: VgState) => boolean) => trace.findIndex(test);
  let acts: number[] = [];
  let next = 0;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
    }
  };
  const to = async (until: number) => {
    for (; next < acts.length && acts[next]! <= until; next++) {
      const t = acts[next]!;
      await step(t - 1);
      for (const { k, x, y } of plan.touches.get(t)!) {
        if (k === "down") await d.press([left + x, top + y]);
        else if (k === "move") await d.move([left + x, top + y]);
        else await d.release();
      }
      await step(t);
    }
    await step(until);
  };
  const check = async (what: string) => {
    const s = await d.state<VgState>();
    const want = trace[s.tick]!;
    d.log(what, `tick ${s.tick} piece ${s.pi} u ${s.u} of ${want.u} s ${s.s} of ${want.s} cells ${s.cells} boosts ${s.boosts} hops ${s.hops} falls ${s.falls}`);
    if (Math.abs(s.s - want.s) > 512 || Math.abs(s.u - want.u) > 90 || s.boosts !== want.boosts || s.hops !== want.hops || s.falls !== want.falls) throw new Error(`off the plan: ${what}`);
  };

  await settle(() => from > 76);
  while ((await d.tick()) < 84) await d.step(1);
  await d.clip("Drag anywhere to steer", async () => {
    await settle(() => false);
    plan = vertigoPlan(d.puzzle.seed as number, width, from + 8);
    trace = plan.trace;
    acts = [...plan.touches.keys()].sort((a, b) => a - b);
    d.log({ from, hop: plan.hop, boost: plan.boost, bend: at((s) => s.pi === BEND), fell: at((s) => (s.falls ?? 0) > 0), box });
    await to(at((s) => s.pi === STRIP) - 6);
  });
  await check("round the bend");
  await to(at((s) => s.pi === STRIP) - 3);
  await d.clip("Ride amber, then flick up", () => to(plan.boost + 124), { place: 3 });
  await check("boosted");
  const apron = at((s) => s.pi === 6);
  await to(apron - 10);
  await d.clip("Narrow side: short but it falls", () => to(apron + 250), { place: 4 });
  await check("on the narrow side");
  await to(plan.hop - 88);
  await d.clip("Tap to hop", () => to(plan.hop + 66), { place: 2 });
  await check("over");
  await to(at((s) => s.pi === BEND) - 40);
  await d.clip("A fall costs two seconds", () => to(END - 6), { place: 5 });
  await check("back at the checkpoint");
}) satisfies Play;
