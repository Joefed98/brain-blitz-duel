/**
 * Ringer's clip player: one finger that lines the ball up with where the gold cup is going and swipes straight.
 * `--rev=4` plays the round rooms dealt before (the "before" clip); `--deal=n` picks the seed.
 */
import { AR2_VMAX, AR2_VMIN, AR_WAIT, type ArState } from "../../../src/lib/arcade/alleyroll";
import { AR_SWIPE_FAST, AR_SWIPE_SLOW, AR_SLOPE_SCALE_V2, ringer5SpeedFor } from "../../../src/lib/arcade/alleyrollSwipe";
import type { Ar3State } from "../../../src/lib/arcade/ringer3";
import { AR5_SWIPE_TICKS, ar5Lead } from "../../../src/lib/arcade/ringerAim";
import { rl5Aim } from "../../../src/lib/arcade/ringerFeel.renderer";
import { rlAt, rlFrame, rlLane } from "../../../src/lib/arcade/ringerLook.renderer";
import { ALLEYROLL_DEAL as ALLEYROLL4_DEAL } from "../../../src/lib/duel/alleyrollDealV4.server";
import type { ClipPlayer } from "../sports-controls-clip";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const LEVEL = (arg("level") ?? "normal") as "normal";
const REV = Number(arg("rev") ?? 5);
const SEED = ALLEYROLL4_DEAL[LEVEL][Number(arg("deal") ?? 0)]!;
const todo: (() => Promise<void> | void)[] = [];
const SWIPE = 11;

export const player: ClipPlayer = {
  puzzle: (level) => ({ type: "alleyroll", seed: SEED, alleyRollRev: REV, timeLimitMs: 75_000, ...(level === "normal" ? {} : { level }) }),
  over: (s: ArState) => s.ended !== 0,
  async start() {},
  async play(p, s: ArState, box) {
    if (todo.length) return void (await todo.shift()!());
    const n = s.balls.length;
    if (s.phase !== AR_WAIT || s.tick - s.phaseTick < 34) return;
    // Straight up the lane at where the gold cup will be, once it comes round to where a straight ball reaches it clear of a
    // lit speed lane; the third ball goes a little soft, to show one that isn't a gold cup.
    const lead = ar5Lead({ ...s, tick: s.tick + SWIPE - AR5_SWIPE_TICKS } as Ar3State);
    if (lead.y > 286 || Math.abs(lead.x) > 28 || lead.y < 190) return;
    const e = { a: Math.round(lead.x), b: 0, c: Math.min(REV >= 5 ? lead.c : 3456, lead.c) - (n === 2 ? 130 : 0), d: 0 };
    // The finger lands on the ball's place, climbs at the roll's speed (box px a ms, as the stage reads it) and bows for spin.
    const size = { width: box.w, height: box.h };
    const three = !process.argv.includes("--2d");
    const at0 = rlAt(REV >= 5 ? rl5Aim(size, three) : rlFrame(size), rlLane(e.a, 40));
    const k = box.w / 390;
    const ky = box.h / 792;
    const c = e.c;
    const speed = REV >= 5 ? ringer5SpeedFor(c) : AR_SWIPE_SLOW + ((c - AR2_VMIN) / (AR2_VMAX - AR2_VMIN)) * (AR_SWIPE_FAST - AR_SWIPE_SLOW);
    const len = speed * SWIPE * (1000 / 60);
    const ang = Math.atan(e.b / e.c / AR_SLOPE_SCALE_V2);
    const turn = e.d ? Math.sign(e.d) * (REV >= 5 ? 0.22 + (Math.abs(e.d) / 6) * 0.58 : 0.08 + (Math.abs(e.d) / 6) * 0.52) : 0;
    const pt = (u: number) => {
      const bow = -4 * u * (1 - u) * Math.tan(turn / 2) * len * 0.5;
      const x = Math.sin(ang) * len * u + Math.cos(ang) * bow;
      const y = -Math.cos(ang) * len * u + Math.sin(ang) * bow;
      return [box.x + at0.x + x * k, box.y + at0.y + y * ky] as const;
    };
    todo.push(...Array.from({ length: SWIPE }, (_, i) => () => p.move(...pt((i + 1) / SWIPE))), () => p.up());
    return p.down(...pt(0));
  },
};
