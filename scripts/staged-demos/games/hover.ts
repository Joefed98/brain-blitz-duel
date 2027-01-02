import { hkWrap, type HoverSkimState } from "../../../src/lib/arcade/hoverSkim";
import { hoverSkimBestRun } from "../../hoverSkim-proof";
import type { Play, Pt } from "../lib";

/** Hover hoverRev 17: the example's own proof run, both thumbs, cut to the start, the skip, the roll and the low way. */
export default (async (d) => {
  const p = d.puzzle as { seed: number; raceBest: number; hoverRev: number };
  const { events } = hoverSkimBestRun(p.seed, "normal", p.raceBest, p.hoverRev);
  const left: Pt = await d.world(82, 600);
  const right: Pt = await d.world(308, 600);
  await d.bothThumbs();
  let next = 0;
  let caught = false;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      // The very first step also catches the round up with the time the take-over took: a small one.
      await d.step(caught && tick - now > 3 ? tick - now - 2 : 0.5);
      caught = true;
    }
  };
  const to = async (until: number) => {
    for (; next < events.length && events[next]!.t <= until; next++) {
      const e = events[next]!;
      await step(e.t - 1);
      await d.thumbs(e.a & 1 ? left : null, e.a & 2 ? right : null);
    }
    await step(until);
  };
  const check = async (what: string, ok: (s: HoverSkimState) => boolean) => {
    const s = await d.state<HoverSkimState>();
    d.log(what, `tick ${s.tick} y ${s.y >> 8} lean ${hkWrap(s.a)} skips ${s.skips} rolls ${s.rolls} chain ${s.chain} crashes ${s.crashes}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };
  await step(60);
  for (const clip of PLAN) {
    await to(clip.from);
    await d.clip(clip.say, () => to(clip.to));
    await check(clip.say, (s) => s.crashes === 0 && s.skips >= clip.skips && s.rolls >= clip.rolls);
  }
}) satisfies Play;

/** Each clip: its caption, its ticks of the run, and what the run has done by its end. */
const PLAN: { say: string; from: number; to: number; skips: number; rolls: number }[] = [
  { say: "An engine under each thumb", from: 120, to: 360, skips: 0, rolls: 0 },
  { say: "Skip off ledges like a stone", from: 850, to: 1180, skips: 14, rolls: 2 },
  { say: "Hold one to roll for speed", from: 1400, to: 1580, skips: 18, rolls: 5 },
  { say: "The low way is the quick one", from: 1600, to: 1840, skips: 23, rolls: 7 },
];
