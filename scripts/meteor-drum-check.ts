/**
 * Meteor's drum (31 Dec 2026; off by default): the same board drawn as a tube. Proves the switch is off and nothing else
 * offers it, that a swipe on the tube moves the comet the way the thumb went, that the art stands on the sim's own squares,
 * and that drawing never writes to the run, so the log a drum player sends is graded like any other.
 *
 *   bun scripts/meteor-drum-check.ts
 */
import { readFileSync } from "node:fs";

import { METEOR_DRUM_ENABLED } from "../src/config/meteorDrumConfig";
import { drawMeteorDrum, drumTurn, eyeOf } from "../src/lib/arcade/meteorDrum.renderer";
import { meteorRushFor, meteorRushScore, type SnakeRushState } from "../src/lib/arcade/meteorRush";
import { meteorView } from "../src/lib/arcade/meteorView";
import { snakeTurnOfDirection, snakeTurnOfSwipe } from "../src/lib/arcade/snakeTurns";
import { playRush, STRONG } from "./meteor-rush-bot";
import { TEST_SWITCHES } from "./test-address/config";

let passed = 0, failed = 0;
const ok = (value: boolean, what: string) => { if (value) passed++; else { failed++; console.log(`FAIL ${what}`); } };

/** A canvas that counts: how deep its saves are, and whether every number it is given is one. */
const stats = { depth: 0, bad: 0, calls: 0 };
const paint = (width = 390, height = 776): CanvasRenderingContext2D => {
  const kept: Record<string | symbol, unknown> = { globalAlpha: 1, canvas: { width, height } };
  return new Proxy(kept, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === "getTransform") return () => ({ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 });
      if (k === "createImageData") return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (k === "getImageData") return (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (k === "measureText") return () => ({ width: 10 });
      return (...a: unknown[]) => {
        stats.calls++;
        if (k === "save") stats.depth++;
        if (k === "restore") stats.depth--;
        if (a.some((x) => typeof x === "number" && !Number.isFinite(x))) stats.bad++;
        return /^create/.test(String(k)) ? { addColorStop: () => {} } : undefined;
      };
    },
    set: (t, k, v) => { if (typeof v === "number" && !Number.isFinite(v)) stats.bad++; t[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
};
Object.defineProperty(globalThis, "OffscreenCanvas", { configurable: true, value: class { constructor(public width: number, public height: number) {} private c = paint(this.width, this.height); getContext() { return this.c; } } });

console.log("\n1. off, unless this is the test address");
ok(METEOR_DRUM_ENABLED === false && meteorView() === "flat", "the switch is off, and the view is flat");
ok(TEST_SWITCHES["src/config/meteorDrumConfig.ts"]?.join() === "METEOR_DRUM_ENABLED", "the test address turns it on");
const stage = readFileSync("src/puzzles/snake.tsx", "utf8");
ok(!/^import [^\n]*meteorDrum\.renderer/m.test(stage) && /if \(METEOR_DRUM_ENABLED && meteorView\(\) === "drum"\)/.test(stage), "the drum is loaded only where it is on and chosen");

console.log("\n2. the thumb");
const eye = eyeOf(390, 776, 17);
const DIRS = [["up", 0, -1], ["right", 1, 0], ["down", 0, 1], ["left", -1, 0]] as const;
for (const [name, dx, dy] of DIRS) {
  const turn = drumTurn(snakeTurnOfDirection(name));
  ok(turn === drumTurn(snakeTurnOfSwipe(dx * 40, dy * 40, 16)!), `${name}: a key and a swipe are the same turn`);
  const row = 17, col = 9, from = eye.put(row, col);
  const to = eye.put(row + [-1, 0, 1, 0][turn]!, col + [0, 1, 0, -1][turn]!);
  ok(Math.sign(Math.round(to.x - from.x)) === dx && Math.sign(Math.round(to.y - from.y)) === dy, `${name}: the comet goes ${name} on the tube`);
}

console.log("\n3. the tube is the board");
{
  const near = eye.put(17, 9), next = eye.put(18, 9), up = eye.put(17, 10);
  ok(Math.abs(next.x - near.x - near.s) < 1 && Math.abs(near.y - up.y - near.s) < 0.01, `at the front a square is as wide as it is tall (${near.s.toFixed(1)} px)`);
  const joined = Math.hypot(eye.put(33, 4).x - eye.put(-1, 4).x, eye.put(0, 4).x - eye.put(34, 4).x);
  ok(joined < 1e-6, "the 34 rows close the ring");
  for (const [w, h] of [[375, 599], [390, 776], [320, 500], [430, 860]] as const) {
    const e = eyeOf(w, h, 0);
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    for (let i = 0; i < 68; i++) for (const col of [-0.5, 18.5]) { const p = e.put(i / 2, col); l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.min(t, p.y); b = Math.max(b, p.y); }
    ok(l >= 0 && r <= w && t >= 0 && b <= h, `${w} x ${h}: the whole tube is in the picture (${l.toFixed(0)} to ${r.toFixed(0)}, ${t.toFixed(0)} to ${b.toFixed(0)})`);
  }
}

console.log("\n4. a whole run drawn, and none of it changed");
for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const run = playRush(level, 24118, STRONG, 3);
  const at = new Map(run.events.map((e) => [e.t, e]));
  const game = meteorRushFor(level);
  const ctx = paint();
  let s = game.init(24118) as SnakeRushState, same = true, frames = 0;
  stats.bad = 0;
  stats.depth = 0;
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null) as SnakeRushState;
    if (s.tick % 5) continue;
    const was = JSON.stringify(s);
    drawMeteorDrum(ctx, s, { width: 390, height: 776, foot: s.tick % 2 ? 16 : 0 });
    frames++;
    if (JSON.stringify(s) !== was) same = false;
  }
  drawMeteorDrum(ctx, s, { width: 390, height: 776 });
  ok(same && frames > 300 && meteorRushScore(s) === run.score, `${level}: ${frames} pictures, the run and its ${run.score} untouched`);
  ok(stats.bad === 0 && stats.depth === 0, `${level}: every number drawn is a number, every save restored (${stats.bad}, ${stats.depth})`);
}

console.log(`\n${failed ? "FAIL" : "PASS"} meteor-drum-check: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
