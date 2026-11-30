/**
 * Graphics mock-ups, Pinball: the app's own lit inserts, targets, spinner, flippers, ball and HUD on a transparent 390 x 820
 * world at 3x (painted table and CRT effect off in a patched copy), plus the table's exact geometry for the Blender scene.
 *   python scripts/graphics-mockups/pin_prep.py && bun scripts/graphics-mockups/pin_state.ts <outDir> <seed> [ticks]
 */
import "../retro-render-lib";
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "node:fs";
import { pinball9For, P4_SEGS, P4_BUMPERS, P4_RAMPS, P4_RAMP_PATHS, P4_ARCH, P4_WORLD_W, P4_WORLD_H, P4_FLIP_PIVOTS, P4_LANE_POSTS, P4_LANE_INNER, P4_LANE_OUTER, P4_TARGET_XS, P4_TARGET_Y, P4_LOCK_X, P4_LOCK_Y, P4_LANE_X } from "../../src/lib/arcade/pinball4";
import { PIN_BUMPER_R, PIN_BALL_R } from "../../src/lib/arcade/pinball";
import { drawPinOverlay } from "./.gen/pinball.overlay.renderer";

const out = process.argv[2]!;
const seed = Number(process.argv[3]);
const extra = Number(process.argv[4] ?? 60);
mkdirSync(out, { recursive: true });
const game = pinball9For(null);
let s = game.init(seed);
for (let i = 0; i < extra; i++) s = game.step(s, null);
const K = 3;
const c = createCanvas(P4_WORLD_W * K, P4_WORLD_H * K);
const ctx = c.getContext("2d");
ctx.scale(K, K);
drawPinOverlay(ctx as never, s as never);
writeFileSync(`${out}/overlay.png`, c.toBuffer("image/png"));
writeFileSync(`${out}/state.json`, JSON.stringify({
  W: P4_WORLD_W, H: P4_WORLD_H, arch: P4_ARCH, segs: P4_SEGS.map((d) => ({ a: d.a, b: d.b, r: d.r, kind: d.kind })),
  bumpers: P4_BUMPERS, bumperR: PIN_BUMPER_R, ballR: PIN_BALL_R, ramps: P4_RAMPS, rampPaths: P4_RAMP_PATHS, pivots: P4_FLIP_PIVOTS, lanePosts: P4_LANE_POSTS,
  laneInner: P4_LANE_INNER, laneOuter: P4_LANE_OUTER, laneX: P4_LANE_X, targetXs: P4_TARGET_XS, targetY: P4_TARGET_Y, lock: [P4_LOCK_X, P4_LOCK_Y],
}, null, 1));
console.log("ok tick", (s as { tick: number }).tick);
