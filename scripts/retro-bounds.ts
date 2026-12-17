// CSS-pixel comparison of the projected collision envelopes with the painted
// silhouettes. These measurements exclude particles, shadows and glow.
import assert from "node:assert/strict";
import { hoverGameFor, hoverWorldH, HOVER_STAR_R, HOVER_PILLAR_W } from "../src/lib/arcade/hover";
import {
  breakerGameFor,
  brkPaddleWOf,
  brkPaddleY,
  BRK_BALL_R,
  BRK_CAPSULE_H,
} from "../src/lib/arcade/breaker";
import { breakerView } from "../src/lib/arcade/breaker.renderer";
import { tableView } from "../src/lib/arcade/pinball4.renderer";
import { PIN_BUMPER_R, PIN_BALL_R, PIN_FLIP_R } from "../src/lib/arcade/pinball";
import {
  pinFlipLenOf,
  pinballGameForAny,
  P4_SEGS,
  type Pin4State,
} from "../src/lib/arcade/pinball4";
import { blockfallGameFor, bfPreviewsOf } from "../src/lib/arcade/blockfall";
import { snakeGameFor, snakeRowsOf, snakeColsOf } from "../src/lib/arcade/snake";
import { meteorView } from "../src/lib/arcade/snake.renderer";

console.log(
  "width level saucer ± gate ± star ± paddle ± ball ± pinball ± bumper ± flipperLength ± railError cell ± previews comet ± gold ±",
);
for (const [width, height, wellWidth] of [
  [390, 776, 383],
  [375, 599, 296],
] as const) {
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const seed = 301794028;
    const values: number[] = [];
    function record(size: number, error: number) {
      assert(error <= 2, level + " " + width + " edge error " + error);
      values.push(size, error);
    }
    const h = hoverGameFor(14, level).init(seed);
    const hs = (width / 390) * Math.max(1.15, (height * 390) / width / hoverWorldH(h));
    record(((2 * h.discR!) / 256) * hs, 0); // canopy rim at r - .5 with 1 unit stroke
    record((HOVER_PILLAR_W / 256) * hs, 0);
    record((HOVER_STAR_R / 256) * 2.4 * hs, (HOVER_STAR_R / 256) * 0.2 * hs);
    const b = breakerGameFor(15, level).init(seed);
    const bs = width / 420;
    const court = breakerView(b, height / bs);
    assert.equal(court.pad, court.y(brkPaddleY(b)));
    record(brkPaddleWOf(b) * bs, Math.abs(12 - 14) * bs);
    // Check both sides of each sprite as it crosses both projection joins.
    let worst = 0;
    for (let y = 0; y <= brkPaddleY(b); y += 0.25)
      for (const delta of [BRK_BALL_R, -BRK_BALL_R, BRK_CAPSULE_H / 2, -BRK_CAPSULE_H / 2])
        worst = Math.max(worst, Math.abs(court.y(y + delta) - court.y(y) - delta));
    record(BRK_BALL_R * 2 * bs, worst * bs);
    const p = pinballGameForAny(10, level).init(seed) as unknown as Pin4State;
    const ps = width / 390;
    const view = tableView(height / ps);
    function edge(radius: number, paint: number, min: number, max: number) {
      let worst = Math.abs(paint - radius);
      for (let y = min; y <= max; y += 0.25)
        for (const d of [-1, 1])
          worst = Math.max(worst, Math.abs(view.y(y + d * radius) - view.y(y) - d * paint));
      return ps * worst;
    }
    record(view.ball * 2 * ps, edge(PIN_BALL_R, view.ball, 0, 820));
    record(view.radius * 2 * ps, edge(PIN_BUMPER_R, view.radius, 320, 382));
    record(pinFlipLenOf(p) * ps, edge(PIN_FLIP_R, 6, 640, 819));
    const radii = new Set(P4_SEGS.map((seg) => seg.r));
    const railError = Math.max(...[...radii].map((r) => edge(r, r, 0, 820)));
    assert(railError <= 2);
    values.push(railError);
    const bf = blockfallGameFor(5, level).init(seed);
    const ws = wellWidth / 390;
    record(37 * ws, 2 * ws);
    values.push(bfPreviewsOf(bf));
    const s = snakeGameFor(17, level).init(seed);
    const ms = width / 468;
    assert.equal(snakeRowsOf(s), 34);
    assert.equal(snakeColsOf(s), 19);
    const { r, dy } = meteorView(height / ms);
    const half = [12, dy / 2];
    record(2 * r * ms, Math.max(...half.map((d) => Math.abs(r - d))) * ms);
    record((2 * r + 1.4) * ms, Math.max(...half.map((d) => Math.abs(r + 0.7 - d))) * ms);
    // Check the narrow end of the tail and the projected wormhole ring.
    for (const radius of [r - 2, r - 1.5])
      assert(half.every((d) => Math.abs(d - radius) * ms <= 2));
    console.log(width, level, ...values.map((v) => v.toFixed(2)));
  }
}
