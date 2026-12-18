// Run with bun docs/experiments/portrait-bounds.ts. No edits to historical assertions.
import assert from "node:assert/strict";
import {
  breakerGameFor,
  brkPaddleY,
  brkCols,
  BRK_ROW_PITCH,
  BRK_WALL_Y,
  BRK_BALL_R,
  BRK_CAPSULE_H,
} from "../../src/lib/arcade/breaker";
import { breakerView, flightBox } from "../../src/lib/arcade/breaker.renderer";
import { meteorView, meteorFace, meteorTips } from "../../src/lib/arcade/snake.renderer";

const courts = (["easy", "normal", "hard", "expert"] as const).map((level) => {
  const s = breakerGameFor(15, level).init(301794028);
  return { s, foot: BRK_WALL_Y + Math.ceil(s.bricks.length / brkCols(s)) * BRK_ROW_PITCH, pad: brkPaddleY(s) };
});
let worst = 0,
  count = 0;
function check(w: number, h: number, report = false) {
  const bs = w / 420,
    ms = w / 468;
  let ball = 0,
    oldBall = 0,
    tail = 0;
  for (const { s, foot, pad } of courts) {
    const { y } = breakerView(s, h / bs);
    // The edge deltas are piecewise linear. Their only knots are a join
    // or a join shifted by one radius. Also sample the straight flight.
    for (const r of [BRK_BALL_R, BRK_CAPSULE_H / 2]) {
      for (const v of [0, foot - r, foot, foot + r, (foot + pad - 8) / 2, pad - 8 - r, pad - 8, pad - 8 + r, pad]) {
        const { centre, stretch } = flightBox(y, v, r, bs);
        assert(stretch > 0);
        for (const side of [-r, r]) {
          const error = Math.abs(centre + side * stretch - y(v + side)) * bs;
          worst = Math.max(worst, error);
          if (r === BRK_BALL_R) {
            ball = Math.max(ball, error);
            oldBall = Math.max(oldBall, Math.abs(y(v) + side - y(v + side)) * bs);
          }
        }
      }
    }
  }
  const { dy, r } = meteorView(h / ms);
  for (const radius of [r, r - 0.9, r - 1.45, r - 2]) {
    const { rx, ry } = meteorFace(radius, dy, ms);
    const err = Math.max(Math.abs(rx - 12), Math.abs(ry - dy / 2)) * ms;
    if (radius === r - 2) tail = err;
    worst = Math.max(worst, err);
  }
  for (const gold of [false, true]) {
    const { side, up, down } = meteorTips(r, gold, dy, ms);
    worst = Math.max(
      worst,
      ms * Math.abs(side * Math.cos(Math.PI / 10) + 0.5 - 12),
      ms * Math.abs(up + 0.5 - dy / 2),
      ms * Math.abs(down * Math.cos(Math.PI / 5) + 0.5 - dy / 2),
    );
  }
  assert(worst <= 2, `${w} × ${h}: ${worst}`);
  if (report) console.log(w, h, ...[oldBall, ball, (dy / 2 - r + 2) * ms, tail].map((x) => x.toFixed(3)));
}
console.log("width height | ball original corrected | tail original corrected");
for (const [w, h] of [
  [390, 858],
  [430, 930],
  [430, 946],
  [430, 645],
  [375, 599],
  [390, 776],
])
  check(w, h, true);
for (let w = 280; w <= 1280; w++) {
  // Include the two continuous endpoints, every integer height,
  // and an extra two pixels each side for canvas quantization.
  for (const h of [w * 1.5, w * 2.2, (w * 784) / 420, (w * 868) / 468]) check(w, h);
  for (let h = Math.floor(w * 1.5) - 2; h <= Math.ceil(w * 2.2) + 2; h++) {
    check(w, h);
    count++;
  }
}
console.log({ count, worst });

// Hover rounds CSS dimensions, then rounds its backing store separately.
// For each feasible integer box, minimize visible width over fractional
// slots that round to it. Allow half a backing pixel at 0.75x resolution.
let right = Infinity;
for (let w = 280; w <= 1280; w++) {
  for (let h = Math.ceil(1.5 * (w - 0.5) - 0.5); h < 2.2 * (w + 0.5) + 0.5; h++) {
    const slotMin = Math.max(w - 0.5, (h - 0.5) / 2.2);
    const fraction = Math.min(1, slotMin / w) * (1 - 2 / (3 * w));
    const zoom = Math.max(1.15, (390 * h) / w / 727);
    right = Math.min(right, 130 + ((fraction - 0.3) * 390) / zoom);
  }
}
assert(right > 359.85);
console.log({ idealRight: 130 + (0.7 * 727) / 2.2, conservativeRight: right });
