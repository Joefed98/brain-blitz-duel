/** Swish's clip player: one finger that taps the objects of a call, then flicks the ball. */
import { SW_H0, SW_READY, type SwState } from "../../../src/lib/arcade/swish10";
import { swItemUnder, swWorldCamera } from "../../../src/lib/arcade/swish10.renderer";
import { swScene, swScreen } from "../../../src/lib/arcade/swishLayout";
import { SWISH12_DEAL } from "../../../src/lib/duel/swishDealV12.server";
import { flicksAt } from "../../sports-controls/swish-routes";
import type { ClipPlayer } from "../sports-controls-clip";

const LEVEL = (process.argv.find((a) => a.startsWith("--level="))?.slice(8) ?? "normal") as "normal";
/** How far off the found flick the hand is, throw by throw (degrees, share of the speed): a person, not a machine. */
const HAND = [[0.6, 0.03], [-1, -0.04], [1.2, 0.02], [-0.5, 0.05]] as const;
/** What the finger does next, one step a tick. */
const todo: (() => Promise<void> | void)[] = [];
let planned = -1;

export const player: ClipPlayer = {
  puzzle: (level) => {
    const [seed, ...swCalls] = SWISH12_DEAL[level as "normal"][0]!;
    return { type: "bintoss", seed, binRev: 12, timeLimitMs: 63_000, swCalls, ...(level === "normal" ? {} : { level }) };
  },
  over: (s: SwState) => s.ended !== 0,
  async start() {},
  async play(p, s: SwState, box) {
    if (todo.length) return void (await todo.shift()!());
    if (s.phase !== SW_READY || s.ended || planned === s.throwIndex) return;
    const setup = s.setups[s.throwIndex]!;
    const size = { width: box.w, height: box.h };
    const rest = (n: number) => todo.push(...Array.from({ length: n }, () => () => undefined));
    const k = Math.max(0, setup.calls.findIndex((c) => c.length > 1));
    planned = s.throwIndex;
    rest(14);
    const spot = (i: number) => {
      // A spot well inside what the game reads as this object.
      for (let y = 60; y < box.h - 100; y += 4) for (let x = 6; x < box.w; x += 4) if ([[0, 0], [0, 16], [10, 8], [-10, 8]].every(([a, b]) => swItemUnder(s, size, x + a!, y + b!) === i)) return { x: box.x + x, y: box.y + y + 8 };
      return { x: 0, y: 0 };
    };
    for (const i of setup.calls[k]!) {
      const t = spot(i);
      todo.push(() => p.down(t.x, t.y));
      rest(3);
      todo.push(() => p.up());
      rest(14);
    }
    // The flick the hand is after: the first good moment from here, as the throw would leave.
    const [deg, off] = HAND[s.throwIndex % HAND.length]!;
    let wait = 0;
    let f = null as { dir: number; speed: number } | null;
    const ready = s.tick + todo.length + 9;
    for (; wait < 240 && !f; wait += 10) f = flicksAt(setup, ready + wait, [setup.calls[k]!], LEVEL)[0]!.flick;
    if (f) rest(wait - 10);
    const dir = (f?.dir ?? 0) + Math.round((deg * 65536) / 360);
    const speed = (f?.speed ?? 4000) * (1 + off);
    const ball = swScreen(swWorldCamera(size), swScene(0, 0, SW_H0));
    const a = (dir / 65536) * Math.PI * 2;
    const step = ((speed / 1000) * box.w) / 60;
    let x = box.x + ball.x;
    let y = box.y + ball.y + 40;
    todo.push(() => p.down(x, y));
    for (const g of [0.3, 0.7, 1, 1, 1, 1, 1])
      todo.push(() => {
        x += Math.sin(a) * step * g;
        y -= Math.cos(a) * step * g;
        return p.move(x, y);
      });
    todo.push(() => p.up());
  },
};
