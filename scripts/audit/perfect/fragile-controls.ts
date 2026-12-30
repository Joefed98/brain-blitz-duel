/** Short and high-rate strokes through the actual sampler and fixed-step game. */
import { deepStrictEqual, equal, ok } from "node:assert";
import { fragileControls } from "../../../src/puzzles/fragileControls";
import {
  FR_FP,
  FR_H,
  FR_INPUT,
  FR_POP,
  FR_RACK_X,
  FR_RACK_Y,
  FR_W,
  fragileInit,
  fragileStep,
} from "../../../src/lib/arcade/fragile";
import { fragileFit } from "../../../src/lib/arcade/fragile.renderer";
import { LEVELS } from "../../../src/lib/levels/levels";

let launches = 0,
  catches = 0;
for (const [width, height] of [
  [375, 599],
  [390, 776],
  [426, 768],
] as const) {
  const { ox, oy, k } = fragileFit(width, height);
  for (const level of LEVELS) {
    for (const n of [0, 1, 5, 120]) {
      const c = fragileControls({ area: { width, height }, down: false });
      let s = fragileInit(41030, level);
      const step = () => {
        const p = c.tickInput();
        if (p) equal(p.k, FR_INPUT);
        s = fragileStep(s, p ? { t: s.tick + 1, k: FR_INPUT, a: p.a, b: p.b, c: p.c, d: 0 } : null);
      };
      const touch = (kind: "down" | "move" | "up", x: number, y: number) =>
        c.pointer(kind, (FR_W * (ox + k * x)) / width, (FR_H * (oy + k * y)) / height);
      // Down, all motion and lift between two samples. The last move
      // may exist only in the lift. All three screen sizes use one fit.
      equal(c.pointer("move", 54, 67), null);
      touch("down", FR_RACK_X, FR_RACK_Y);
      equal(c.keys("down", " "), false);
      for (let i = 1; i <= n; ++i) touch("move", FR_RACK_X, FR_RACK_Y - (45 * i) / n);
      touch("up", FR_RACK_X, FR_RACK_Y - 45);
      step();
      equal(s.next, 0);
      equal(s.down, 1);
      step();
      equal(s.next, 1);
      step();
      equal(s.down, 0);
      equal(c.tickInput(), null);
      launches++;
      while (s.tick < 35) step();
      // A press and lift at the same place is a short save, not a launch.
      const e = s.up[0]!;
      touch("down", e.x / FR_FP, e.y / FR_FP);
      touch("up", e.x / FR_FP, e.y / FR_FP);
      step();
      step();
      ok(s.pops.some((p) => p.k === FR_POP.flick && p.t === s.tick && p.z === e.id));
      catches++;
      touch("down", 10, 20);
      step();
      c.cancel();
      step();
      equal(s.down, 0);
      equal(c.cursor(), null);
      // The keys provide real movement. No repeated press moves on its own.
      equal(c.keys("down", "x"), false);
      c.keys("down", "ArrowLeft");
      c.keys("down", "ArrowUp");
      for (let i = 0; i < 75; i++) step();
      deepStrictEqual(c.cursor(), { x: 0, y: 0 });
      c.keys("up", "ArrowLeft");
      c.keys("up", "ArrowUp");
      touch("down", FR_RACK_X, FR_RACK_Y);
      touch("up", FR_RACK_X, FR_RACK_Y);
      step();
      step();
      equal(c.cursor(), null);
      equal(c.keys("down", " "), true);
      equal(c.keys("down", " "), true);
      c.keys("down", "ArrowUp");
      step();
      step();
      c.keys("up", "ArrowUp");
      c.keys("up", " ");
      step();
      equal(s.next, 2);
      equal(s.down, 0);
      launches++;
    }
  }
}
console.log(launches, "launches and", catches, "tap saves with no stuck finger");
