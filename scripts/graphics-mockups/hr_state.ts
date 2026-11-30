/**
 * Graphics mock-ups, Home Run: the app's own players, bags, HUD and calls on a transparent 390 x 720 world at 3x
 * (stadium and turf switched off in a patched copy), plus the state for the Blender scene.
 *   python scripts/graphics-mockups/hr_prep.py && bun scripts/graphics-mockups/hr_state.ts <outDir> [seed]
 */
import "../retro-render-lib";
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "node:fs";
import { homerunGameFor, HOMERUN_WORLD_W, HOMERUN_WORLD_H } from "../../src/lib/arcade/homerun";
import { HOMERUN_REV_5 } from "../../src/lib/arcade/homerunInnings";
import { drawHomerunArt } from "./.gen/homerun.overlay.renderer";

const out = process.argv[2]!;
const seed = Number(process.argv[3] ?? 5);
mkdirSync(out, { recursive: true });
const game = homerunGameFor(HOMERUN_REV_5, null);
let s = game.init(seed);
// Play on with no input to the moment today's screenshot shows: the first pitch taken (BALL 1 / GOOD EYE).
const extra = Number(process.argv[4] ?? 18);
let guard = 0;
while ((s.inn?.hits.length ?? 0) < 1 && guard++ < 2000) s = game.step(s, null);
for (let i = 0; i < extra; i++) s = game.step(s, null);
const K = 3;
const c = createCanvas(HOMERUN_WORLD_W * K, HOMERUN_WORLD_H * K);
const ctx = c.getContext("2d");
ctx.scale(K, K);
drawHomerunArt(ctx as never, s, { width: HOMERUN_WORLD_W, height: HOMERUN_WORLD_H });
writeFileSync(`${out}/overlay.png`, c.toBuffer("image/png"));
console.log("ok", HOMERUN_WORLD_W, HOMERUN_WORLD_H, "tick", s.tick);
