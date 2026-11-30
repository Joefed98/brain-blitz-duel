/**
 * Graphics mock-ups, Top Bins: the app's own goal, wall, keeper, Captain, ball and HUD on a transparent 390 x 720 world at
 * 3x (stadium and pitch layer off in a patched copy), plus the kick's camera data for the Blender scene.
 *   python scripts/graphics-mockups/fk_prep.py && bun scripts/graphics-mockups/fk_state.ts <outDir> <seed>
 */
import "../retro-render-lib";
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "node:fs";
import { freekickGameFor, fkSeedPlan, fkCamera, FREEKICK_WORLD_W, FREEKICK_WORLD_H, FREEKICK_FOCAL, FREEKICK_HORIZON, FREEKICK_CAM_H, FREEKICK_CAM_BACK, FK_GOAL_HALF_W, FK_GOAL_H, FK_M, FREEKICK_REV_DEALT } from "../../src/lib/arcade/freekick";
import { drawFreekickArt } from "./.gen/freekick.overlay.renderer";

const out = process.argv[2]!;
const seed = Number(process.argv[3]);
mkdirSync(out, { recursive: true });
const game = freekickGameFor(6, null);
let s = game.init(seed);
const extra = Number(process.argv[4] ?? 0);
for (let i = 0; i < extra; i++) s = game.step(s, null);
const plan = fkSeedPlan(seed, 6, null);
const k = plan.kicks[Math.min(s.k, plan.kicks.length - 1)]!;
const cam = fkCamera(k);
const K = 3;
const c = createCanvas(FREEKICK_WORLD_W * K, FREEKICK_WORLD_H * K);
const ctx = c.getContext("2d");
ctx.scale(K, K);
drawFreekickArt(ctx as never, s, { width: FREEKICK_WORLD_W, height: FREEKICK_WORLD_H });
writeFileSync(`${out}/overlay.png`, c.toBuffer("image/png"));
writeFileSync(`${out}/state.json`, JSON.stringify({
  W: FREEKICK_WORLD_W, H: FREEKICK_WORLD_H, focal: FREEKICK_FOCAL, horizon: FREEKICK_HORIZON, camH: FREEKICK_CAM_H, camBack: FREEKICK_CAM_BACK, rev: FREEKICK_REV_DEALT,
  goalHalfW: FK_GOAL_HALF_W / FK_M, goalH: FK_GOAL_H / FK_M, kick: { bx: k.bx / FK_M, bz: k.bz / FK_M, fx: k.fx / 4096, fz: k.fz / 4096, yards: k.yards, wallN: k.wallN }, cam,
}, null, 1));
console.log("ok tick", s.tick, "k", s.k, JSON.stringify(cam));
