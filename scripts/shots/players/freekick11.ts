/** Top Bins freekickRev 11's clip player: one finger that draws each shot from the ball, bowed as planned, and lifts. */
import { FK8_AIM, fk8MeetTick, fk8StrikePoint, type Fk8State } from "../../../src/lib/arcade/freekickV8";
import { FK8_W, fk8BallPx, fk8Camera, fk8Px, fk8PxPerMetre, fk8View } from "../../../src/lib/arcade/freekickV8.view";
import { FK11_FAST, FK11_SLOW, fk11Tip } from "../../../src/lib/arcade/freekickV11.view";
import { FREEKICK11_DEAL } from "../../../src/lib/duel/freekickDealV11.server";
import { fk11Plan, type Fk11Drawn } from "../../sports-feel/freekick-oracle";
import type { ClipPlayer } from "../sports-controls-clip";

const arg = (k: string): string | undefined => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const LEVEL = (arg("level") ?? "normal") as "normal";
const SEED = FREEKICK11_DEAL[LEVEL][Number(arg("deal") ?? 0)]!;
const plan = fk11Plan(SEED, LEVEL)!;
/** The second is bent, the third goes wrong (a soft one to the keeper), the fourth is a short pass. */
const OURS: Record<number, (f: Fk11Drawn) => Fk11Drawn> = { 1: (f) => ({ ...f, c: f.a > 0 ? 60 : -60 }), 2: (f) => ({ ...f, a: 60, b: 110, d: 250 }) };
const todo: (() => Promise<void> | void)[] = [];
let planned = -1;

export const player: ClipPlayer = {
  puzzle: (level) => ({ type: "freekick", seed: SEED, freekickRev: 11, timeLimitMs: 93_000, ...(level === "normal" ? {} : { level }) }),
  over: (s: Fk8State) => s.k >= 10,
  async start() {},
  async play(p, s: Fk8State, box) {
    if (todo.length) return void (await todo.shift()!());
    if (s.phase !== FK8_AIM || planned === s.k || s.cue) return;
    const f = OURS[s.k]?.(plan[s.k]!) ?? plan[s.k]!;
    const pass = s.k === 3 || f.mode === 1;
    if (pass && s.mode === 0) return void (await p.click('[data-mode="pass"]'));
    planned = s.k;
    const k = box.w / FK8_W;
    fk8View.h = box.h / k;
    const cam = fk8Camera(s);
    const ball = fk8BallPx(s);
    const sp = fk8StrikePoint(s);
    const tip = fk11Tip(ball, fk8Px(cam, f.a * 10, f.b * 10, 0));
    const len = Math.hypot(tip.x - ball.x, tip.y - ball.y);
    const bow = ((f.c / 100) * fk8PxPerMetre(cam, sp.x / 2, 900, sp.z / 2)) / 1.25;
    // The hand's own time for this pace.
    const ticks = Math.max(6, Math.round((len / FK8_W / (FK11_SLOW + (f.d / 1000) * (FK11_FAST - FK11_SLOW))) * 60));
    const at = (u: number): readonly [number, number] => {
      const b = 4 * u * (1 - u) * bow;
      const x = ball.x + (tip.x - ball.x) * u - ((tip.y - ball.y) / len) * b;
      const y = ball.y + (tip.y - ball.y) * u + ((tip.x - ball.x) / len) * b;
      return [box.x + x * k, box.y + (y / fk8View.h) * box.h];
    };
    const rest = (n: number) => todo.push(...Array.from({ length: Math.max(0, n) }, () => () => undefined));
    const hold = 14;
    rest(pass ? fk8MeetTick(s) - s.tick - ticks - hold - 3 : s.k === 0 ? 75 : 20);
    todo.push(() => p.down(...at(0)), ...Array.from({ length: ticks }, (_, i) => () => p.move(...at((i + 1) / ticks))));
    // A beat on the goal with the sight where he wants it.
    rest(hold);
    todo.push(() => p.up());
  },
};
