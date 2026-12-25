/**
 * Apex's round ends by real play on racingRev 6: the oracle's own drive as the input log. The win is its whole race; the
 * losses lift off the throttle early in lap two and let the clock run out, once clean (the clock) and once after running
 * wide into the tyres (overtaken). Mid-play is the way up to the other road's fork on lap one, held still for the picture.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { racingAltOf, racingGameFor, racingLevelOf, racingTrackOf, RACING_INPUT_STICK, RACING_LAP_SEGS, RACING_SEG, type RacingState } from "../../../src/lib/arcade/racing";
import { ORACLE_TUNING, racingDriverInput, racingSpeedProfile, racingV2StickFor, racingV6Drive, racingV6Line } from "../../racing-oracle";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";
import type { Recipes } from "./recipe";

type Deal = { seed: number; racingRev: number; racingLevel?: Parameters<typeof racingLevelOf>[0] };
const FULL = 100;

/** The oracle's race to `quit` segments, then no throttle; `wide` first holds the wheel over until the car has gone off. */
export function racingLoss(p: Deal, quit: number, wide: boolean): { events: ArcadeInputEvent[]; state: RacingState } {
  const lv = racingLevelOf(p.racingLevel), g = racingGameFor(p.racingRev, lv), log = new Map(racingV6Drive(p.seed, { lane: false, pushFrom: null }, lv).events.map((e) => [e.t, e]));
  const events: ArcadeInputEvent[] = [];
  let s = g.init(p.seed) as RacingState, last = "";
  while (!g.isOver(s)) {
    const t = s.tick + 1;
    let e = log.get(t) ?? null;
    if (s.s > quit * RACING_SEG) {
      const a = wide && !s.contacts ? FULL : s.v > 0 && s.off ? -FULL / 2 : 0, b = wide && !s.contacts ? FULL : 0, key = `${a},${b}`;
      e = key === last ? null : { t, k: RACING_INPUT_STICK, a, b, c: 0, d: 0 };
      last = key;
    }
    if (e) events.push(e);
    s = g.step(s, e) as RacingState;
  }
  return { events, state: s };
}

/** From a state on, the oracle's line up to `stop` segments. */
function onTo(from: RacingState, p: Deal, stop: number): { events: ArcadeInputEvent[]; tick: number } {
  const g = racingGameFor(from.rev, from.lv ?? racingLevelOf(p.racingLevel)), profile = racingSpeedProfile(racingTrackOf(from), ORACLE_TUNING.share, ORACLE_TUNING.brakeShare), events: ArcadeInputEvent[] = [];
  let s = from, last = "";
  while (!g.isOver(s) && s.s < stop * RACING_SEG) {
    const t = s.tick + 1, ctl = racingDriverInput(s, profile, { ...ORACLE_TUNING, line: racingV6Line(s, { lane: false, pushFrom: null }) }), a = racingV2StickFor(ctl.steer), key = `${a},${ctl.pedal}`;
    const e: ArcadeInputEvent | null = key === last ? null : { t, k: RACING_INPUT_STICK, a, b: ctl.pedal, c: 0, d: 0 };
    if (e) (last = key), events.push(e);
    s = g.step(s, e) as RacingState;
  }
  return { events, tick: s.tick };
}

async function toFork({ page }: DriverCtx): Promise<void> {
  const live = () => page.evaluate(() => (window as unknown as { __DUELZ_RACING_STATE__?: RacingState }).__DUELZ_RACING_STATE__ ?? null);
  let from = await live();
  for (let i = 0; i < 400 && !from; i++) {
    await page.waitForTimeout(40);
    from = await live();
  }
  if (!from) throw new Error("the race never started");
  // The log starts four seconds on: the page plays while it is worked out, and an input behind its tick is never applied.
  const g = racingGameFor(from.rev, from.lv ?? null);
  for (let i = 0; i < 240; i++) from = g.step(from, null) as RacingState;
  const run = onTo(from, { seed: from.seed, racingRev: from.rev }, racingAltOf(from)!.from - 22);
  await page.evaluate((log) => void ((window as unknown as { __DUELZ_AUDIT_INPUT__: AuditInput }).__DUELZ_AUDIT_INPUT__ = { events: log }), run.events);
  await page.evaluate(
    (tick) =>
      new Promise<void>((done) => {
        const w = window as unknown as { __DUELZ_RACING_STATE__?: { tick: number } }, raf = window.requestAnimationFrame.bind(window);
        const look = () => {
          if ((w.__DUELZ_RACING_STATE__?.tick ?? 0) < tick) return void raf(look);
          window.requestAnimationFrame = () => 0;
          done();
        };
        raf(look);
      }),
    run.tick,
  );
}

const deal = (p: FullPuzzle) => p as unknown as Deal;
const loss = (wide: boolean) => (p: FullPuzzle): AuditInput => ({ events: racingLoss(deal(p), RACING_LAP_SEGS + 420, wide).events });
export default {
  easy: { level: "easy", play: toFork },
  expert: { level: "expert", play: toFork },
  win: { audit: (p) => ({ events: racingV6Drive(deal(p).seed, { lane: true, pushFrom: 1240 }, racingLevelOf(deal(p).racingLevel)).events }) },
  "loss-clock": { audit: loss(false) },
  "loss-overtaken": { audit: loss(true) },
} satisfies Recipes;
