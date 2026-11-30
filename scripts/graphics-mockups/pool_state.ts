/**
 * Graphics mock-ups, Cue Ball: the "today" world drawn by the app's own renderer in Node, plus the state (ball places)
 * the Blender scene reads, so the after picture shows the same moment. Mock-up tooling only; nothing in src/ changes.
 *   bun scripts/graphics-mockups/pool_state.ts <outDir> [seed]
 */
import "../retro-render-lib";
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "node:fs";
import { poolGameFor, POOL_REV, POOL_SET_STRIPES, poolShownId, POOL_CUE, POOL_W, POOL_H } from "../../src/lib/arcade/pool";
import { drawPool, drawPoolHud } from "../../src/lib/arcade/pool.renderer";

const out = process.argv[2]!;
const seed = Number(process.argv[3] ?? 7);
mkdirSync(out, { recursive: true });
const game = poolGameFor(POOL_REV, POOL_SET_STRIPES);
let s = game.init(seed);
for (let i = 0; i < 260; i++) s = game.step(s, null); // past the set banner, balls still at rest
const cue = s.balls.find((b) => b.id === POOL_CUE)!;
// A typical aiming moment: a pull and an angle towards the nearest object ball.
let best = s.balls.filter((b) => b.id !== POOL_CUE && !b.down).sort((a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y))[0]!;
const dx = (best.x - cue.x) / 256, dy = (best.y - cue.y) / 256, l = Math.hypot(dx, dy);
const aim = { dx: dx / l, dy: dy / l, power: 0.5, spinX: 0, spinY: 0 };
const K = 3;
for (const [name, turned] of [["today-world", false]] as const) {
  const c = createCanvas(POOL_W * K, POOL_H * K);
  const ctx = c.getContext("2d");
  ctx.scale(K, K);
  drawPool(ctx as never, s, aim, turned);
  writeFileSync(`${out}/${name}.png`, c.toBuffer("image/png"));
}
// HUD chip alone (transparent), for the after composite.
{
  const c = createCanvas(POOL_W * K, POOL_H * K);
  const ctx = c.getContext("2d");
  ctx.scale(K, K);
  drawPoolHud(ctx as never, s);
  writeFileSync(`${out}/hud.png`, c.toBuffer("image/png"));
}
writeFileSync(`${out}/state.json`, JSON.stringify({
  W: POOL_W, H: POOL_H, aim, cue: { x: cue.x / 256, y: cue.y / 256 },
  balls: s.balls.filter((b) => !b.down).map((b) => ({ id: b.id, shown: poolShownId(b.id, POOL_SET_STRIPES), x: b.x / 256, y: b.y / 256 })),
}, null, 1));
console.log("ok", s.balls.length);
