/**
 * The layout in px, from the same sums that draw the pictures (a mockup tool). ASSETS=<dir with kit/> bun …/measure.ts
 */
import { fitsTwo, layout } from "../../round-2/tools/mix";

const n = (v: number) => v.toFixed(0).padStart(5);
const NAMES = { "Moon Climb": 390 / 730, Puzzle: 760 / 1040, Outpost: 359 / 471 };
for (const [t, r] of Object.entries(NAMES))
  for (const [W, H] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    const q = layout(r, W, H);
    const face = 330 * q.k * q.u;
    console.log(
      `${t.padEnd(11)}${W}x${H}: u ${q.u.toFixed(4)} board ${n(q.bw)}x${q.bh} at ${n(q.x)},${q.y} | k ${q.k.toFixed(3)} face ${n(face)}x${n(710 * q.k * q.u)} from x ${n(q.faceR - face)} y ${n((q.drop + 197 * q.k) * q.u)} | upright ${n(62 * q.u)} | side frame ${n(face + 52 * q.k * q.u)} | world left ${n(q.faceR - face - 26 * q.k * q.u)} | gap ${n(q.gap * q.u)}`,
    );
  }
for (const [t, r] of Object.entries(NAMES)) {
  const least = (H: number, one: boolean) => {
    for (let W = 700; W < 3000; W++) {
      if (!one && fitsTwo(r, W, H)) return W;
      const q = layout(r, W, H, true);
      if (
        one &&
        (W - q.x - q.bw) / q.u - 70 >= 14 + 382 * q.k &&
        330 * q.k * q.u >= 250 &&
        q.x >= 70 * q.u
      )
        return W;
    }
    return 0;
  };
  console.log(
    t.padEnd(11),
    [600, 720, 768, 800, 900, 1080]
      .map((H) => `${H} high: two from ${least(H, false)}, one from ${least(H, true)}`)
      .join(" | "),
  );
}
