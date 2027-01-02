import { racingGameFor, racingGoTick, racingPushReady, racingTrackOf, RACING_INPUT_PUSH, RACING_INPUT_STICK, RACING_LAP_SEGS, RACING_SEG, type RacingState } from "../../../src/lib/arcade/racing";
import { RACING_STICK_R, RACING_V2_STEER_R } from "../../../src/lib/arcade/racing.renderer";
import { ORACLE_TUNING, racingDriverInput, racingSpeedProfile, racingV2StickFor, racingV6Line } from "../../racing-oracle";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** Where the thumb rests, px of the page (the stick's middle), and the push button's middle. */
const REST = [195, 706] as const;
const BUTTON = [352, 801] as const;
type Stick = readonly [number, number];

/** The demo's own drive (scripts/staged-demos/games/racing.ts) played on to the flag in the sim alone: the lane on both laps, the push on the pit straight. */
export default (async (d) => {
  const game = racingGameFor(6, null);
  const { seed } = d.puzzle as { seed: number };
  const h = 776;
  await d.clip("start", () => d.step(2));
  return (log) => {
    log.clips.splice(0);
    log.runs!.splice(0, log.runs!.length, "");
    const run = new SimRun<RacingState>(game.init(seed), [], game as never, 0);
    const profile = racingSpeedProfile(racingTrackOf(run.s), 0.96, 0.88);
    const frac = ([x, y]: readonly [number, number]) => [x / 390, (y - 52) / h] as const;
    const thumb = ([a, b]: Stick) => frac([REST[0] + (a * RACING_V2_STEER_R) / 100, REST[1] - (b * RACING_STICK_R) / 100]);
    const near = (from: number, to: number, by: number) => from + Math.max(-by, Math.min(by, to - from));
    let held: Stick | null = null;
    let pushed = 0;
    /** How long the button has been lit: it is left blue for a moment, so a player sees it before the tap. */
    let lit = 0;
    const drive = (until: (s: RacingState) => boolean) => {
      while (!game.isOver(run.s) && !until(run.s)) {
        const t = run.s.tick + 1;
        const ev = (k: number, a: number, b: number) => ({ t, k, a, b, c: 0, d: 0 });
        let e: ReturnType<typeof ev> | null = null;
        let touch: (() => void) | null = null;
        if (!held && t === racingGoTick(6) + 2) {
          held = [0, 0];
          e = ev(RACING_INPUT_STICK, 0, 0);
          touch = () => run.touch(0, ...frac(REST));
        } else if (!pushed && racingPushReady(run.s) && run.s.pedal >= 0 && ++lit > 24 && t % 3) {
          // The other thumb taps the button; this one keeps the stick.
          pushed = t;
          e = ev(RACING_INPUT_PUSH, 1, 0);
          touch = () => run.touch(0, ...frac(BUTTON), "second");
        } else if (pushed && t === pushed + 9) touch = () => run.touch(2, ...frac(BUTTON), "second");
        else if (held && t % 3 === 0) {
          const c = racingDriverInput(run.s, profile, { ...ORACLE_TUNING, gain: 0.06, look: 2, line: racingV6Line(run.s, { lane: true, pushFrom: null }) });
          // Nothing is lifted while the push lasts: braking would end it.
          const want: Stick = [racingV2StickFor(c.steer), c.pedal > 20 || (pushed && t < pushed + 124) ? 100 : c.pedal < -20 ? -100 : 0];
          const next: Stick = [Math.round(near(held[0], want[0], 30) / 5) * 5, Math.round(near(held[1], want[1], 50) / 5) * 5];
          if (next[0] !== held[0] || next[1] !== held[1]) {
            held = next;
            e = ev(RACING_INPUT_STICK, ...next);
            touch = () => run.touch(1, ...thumb(next));
          }
        }
        run.step(e);
        touch?.();
      }
    };
    const clip = (name: string, until: (s: RacingState) => boolean, hang = 0) => {
      run.start(name);
      if (held) run.touch(0, ...thumb(held));
      drive(until);
      run.end(hang);
      d.log(`${name}: to tick ${run.s.tick}, place ${(run.s.s / RACING_SEG).toFixed(0)}, off ${run.s.offTicks}`);
    };
    const place = (lap: number, seg: number) => (s: RacingState) => s.s >= (lap * RACING_LAP_SEGS + seg) * RACING_SEG;
    drive((s) => s.tick >= racingGoTick(6) - 66);
    clip("go", place(0, 160));
    drive(place(0, RACING_LAP_SEGS - 130));
    clip("push", place(1, 160));
    drive(place(1, 400));
    clip("lane", place(1, 700));
    drive(place(1, RACING_LAP_SEGS - 90));
    clip("home", () => false, 2500);
    if (run.s.s < 2 * RACING_LAP_SEGS * RACING_SEG) throw new Error(`the race was not finished: tick ${run.s.tick}`);
    run.into(log, seed);
  };
}) satisfies GuidePlay;
