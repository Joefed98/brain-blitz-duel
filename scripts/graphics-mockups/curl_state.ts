/**
 * Graphics mock-ups, Curl Champ: the state (stone places) the Blender scene reads, and the app's own HUD overlay
 * (patched copy of the renderer, painted ice / stones / captain off) as a transparent PNG at the world's 390 x 640.
 *   python scripts/graphics-mockups/curl_prep.py && bun scripts/graphics-mockups/curl_state.ts <outDir> [seed]
 */
import "../retro-render-lib";
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "node:fs";
import { curlingGameFor, CURLING_REV, CU, HOG_NEAR, CURLING_W, CURLING_H_V4, CURL_AIM, curlAimPath } from "../../src/lib/arcade/curling";
import { curlCaptainPlace, curlViewFor } from "../../src/lib/arcade/curling.renderer";
import { drawCurling } from "./.gen/curling.overlay.renderer";

const out = process.argv[2]!;
const seed = Number(process.argv[3] ?? 5);
mkdirSync(out, { recursive: true });
const game = curlingGameFor(CURLING_REV);
const s = game.init(seed);
const aim = { broomX: 0, broomY: 0, startX: 0, turn: 0, swipe: null, zone: { lo: 217, hi: 410, tee: 315 }, path: curlAimPath(s, 0, 0, 0, 600, 0), lastRelease: null, keyWeight: null };
const K = 3;
const c = createCanvas(CURLING_W * K, CURLING_H_V4 * K);
const ctx = c.getContext("2d");
ctx.scale(K, K);
drawCurling(ctx as never, s, aim as never);
writeFileSync(`${out}/overlay.png`, c.toBuffer("image/png"));
const place = curlCaptainPlace(s, 0, curlViewFor(s.rev), 0);
writeFileSync(`${out}/state.json`, JSON.stringify({
  captain: place,
  W: CURLING_W, H: CURLING_H_V4, phase: s.phase === CURL_AIM, hogNear: HOG_NEAR, aim,
  stones: s.x.map((x, i) => ({ x: x / CU, y: s.y[i]! / CU, mine: s.team[i] === 1, live: !!s.live[i] })),
}, null, 1));
console.log("ok", s.x.length, "stones; phase", s.phase);
