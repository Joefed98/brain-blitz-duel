/** Top Bins' clip player: one finger that flicks up through the ball, a little off the oracle's flick as a hand is. */
import { FK8_AIM, fk8MeetTick, type Fk8State } from "../../../src/lib/arcade/freekickV8";
import { FK8_W, FK10_TOUCH, fk10Direction, fk8BallPx, fk8View } from "../../../src/lib/arcade/freekickV8.view";
import { FREEKICK10_DEAL } from "../../../src/lib/duel/freekickDealV10.server";
import { fk10Plan, type Fk10Flick } from "../../sports-controls/freekick-oracle";
import type { ClipPlayer } from "../sports-controls-clip";

const LEVEL = (process.argv.find((a) => a.startsWith("--level="))?.slice(8) ?? "normal") as "normal";
const SEED = FREEKICK10_DEAL[LEVEL][Number(process.argv.find((a) => a.startsWith("--deal="))?.slice(7) ?? 0)]!;
const plan = fk10Plan(SEED, LEVEL)!;
/** Kick by kick: the oracle's flick, or one that goes wrong (a save, a block) to show it; the third is a short pass. */
const WRONG: Record<number, Partial<Fk10Flick>> = { 1: { a: 900, low: 40, b: 3000, d: 0 }, 3: { a: -300, low: -40, b: 4500, d: 0 } };
const todo: (() => Promise<void> | void)[] = [];
let planned = -1;

export const player: ClipPlayer = {
  puzzle: (level) => ({ type: "freekick", seed: SEED, freekickRev: 10, timeLimitMs: 93_000, ...(level === "normal" ? {} : { level }) }),
  over: (s: Fk8State) => s.k >= 10,
  async start() {},
  async play(p, s: Fk8State, box) {
    if (todo.length) return void (await todo.shift()!());
    if (s.phase !== FK8_AIM || planned === s.k) return;
    const f = { ...plan[s.k]!, ...WRONG[s.k] };
    const wantPass = s.k === 2 || f.mode === 1;
    if (wantPass && s.mode === 0) {
      await p.click('[data-mode="pass"]');
      return;
    }
    planned = s.k;
    const rest = (n: number) => todo.push(...Array.from({ length: n }, () => () => undefined));
    const SWIPE = 9;
    rest(wantPass ? Math.max(0, fk8MeetTick(s) - s.tick - SWIPE - 2) : 24);
    // The finger lands under the ball, meets it at the strike point and leaves along the flick, bowing as it curves.
    todo.push(() => {
      const k = box.w / FK8_W;
      fk8View.h = box.h / k;
      const ball = fk8BallPx(s);
      // The way to flick on this screen for the direction the plan logs.
      let lo = -1.3;
      let hi = 1.3;
      for (let i = 0; i < 40; i++) {
        const m = (lo + hi) / 2;
        if (fk10Direction(s, Math.sin(m), -Math.cos(m)) < f.a) lo = m;
        else hi = m;
      }
      const ang = lo;
      const len = ((f.b / 1000) * FK8_W * SWIPE) / 60;
      const from = { x: ball.x, y: ball.y + (f.low / 100) * FK10_TOUCH };
      const at = (u: number) => {
        const bow = 4 * u * (1 - u) * (f.d / 1000) * len;
        const x = from.x + Math.sin(ang) * len * u + Math.cos(ang) * bow;
        const y = from.y - Math.cos(ang) * len * u + Math.sin(ang) * bow;
        return [box.x + x * k, box.y + (y / fk8View.h) * box.h] as const;
      };
      todo.unshift(...Array.from({ length: SWIPE }, (_, i) => () => p.move(...at((i + 1) / SWIPE))), () => p.up());
      return p.down(...at(0));
    });
  },
};
