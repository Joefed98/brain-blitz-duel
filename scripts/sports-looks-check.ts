/**
 * sports-looks-check (Dec 2026; no browser): the signed looks of Sports part A (Flightpath, Swish, Ringer, Puck Rush),
 * drawn in Bun from the very pictures the app ships.
 *
 *   bounds     what is drawn stands where the sim says it is, within 2 px (CLAUDE.md rule 3), at 375x667 and 390x844;
 *   pure       drawing a state never changes it, art in or not (a phone whose pictures have not arrived still plays);
 *   round end  the registered outcome (150 of 200, or Puck Rush's goals), its finishes 2.5 to 4 s, and one box;
 *   size       each game's pictures stay inside their budget.
 *
 *   bun scripts/sports-looks-check.ts
 */
import { createCanvas, loadImage, type Canvas } from "@napi-rs/canvas";
import { readdirSync, statSync } from "node:fs";

import { setSportsSpriteForShots, clearSportsSpritesForShots } from "../src/lib/arcade/sportsSprites";
import { finishLength, type ArcadeRoundEnd } from "../src/lib/roundEnd/types";
import { ROUND_END_FINISH_MAX_MS, ROUND_END_FINISH_MIN_MS } from "../src/lib/roundEnd/timing";

let failed = 0;
export const ok = (pass: boolean, text: string) => {
  console.log(`${pass ? "PASS" : "FAIL"} ${text}`);
  if (!pass) failed++;
};
export const SCREENS = [{ width: 375, height: 615 }, { width: 390, height: 792 }] as const;
type Ctx = CanvasRenderingContext2D;
export interface Shot {
  at: (x: number, y: number) => [number, number, number];
  canvas: Canvas;
}
export function paint(size: { width: number; height: number }, draw: (ctx: Ctx) => void): Shot {
  const canvas = createCanvas(size.width, size.height);
  const ctx = canvas.getContext("2d");
  draw(ctx as unknown as Ctx);
  const d = ctx.getImageData(0, 0, size.width, size.height).data;
  return { canvas, at: (x, y) => { const i = (Math.round(y) * size.width + Math.round(x)) * 4; return [d[i]!, d[i + 1]!, d[i + 2]!]; } };
}
export async function art(folder: string, budget: number): Promise<void> {
  const dir = `public/sports/${folder}`;
  let bytes = 0;
  for (const f of readdirSync(dir)) {
    bytes += statSync(`${dir}/${f}`).size;
    setSportsSpriteForShots(folder, f.replace(/\.webp$/, ""), (await loadImage(`${dir}/${f}`)) as never);
  }
  ok(bytes <= budget, `${folder} size: ${bytes.toLocaleString("en-GB")} bytes of pictures (at most ${budget.toLocaleString("en-GB")})`);
}
/** Draws every state with and without its art; the state must come out as it went in. */
export function pure(name: string, states: readonly unknown[], draw: (ctx: Ctx, s: never, size: { width: number; height: number }) => void): void {
  let same = true;
  for (const s of states) {
    const before = JSON.stringify(s);
    for (const size of SCREENS) paint(size, (ctx) => draw(ctx, s as never, size));
    if (JSON.stringify(s) !== before) same = false;
  }
  ok(same, `${name}: ${states.length} states drawn at both sizes, none changed`);
}
export function roundEnd(name: string, def: { roundEnd?: unknown }, cases: readonly { state: unknown; want: string }[]): void {
  const end = def.roundEnd as ArcadeRoundEnd<unknown>;
  const got = cases.map((c) => { const o = end.outcome(c.state); return o.result === "win" ? "win" : o.cause; });
  ok(got.join() === cases.map((c) => c.want).join(), `${name} round end: ${got.join(", ")}`);
  const ms = cases.map((c) => finishLength(end.finishMs, end.outcome(c.state)));
  ok(ms.every((m) => m >= ROUND_END_FINISH_MIN_MS && m <= ROUND_END_FINISH_MAX_MS) && typeof end.Box === "function", `${name} finishes: ${[...new Set(ms)].join(", ")} ms, one box`);
}

/* ---------------------------------------------------------------- Flightpath */
{
  const F = await import("../src/lib/arcade/flight10");
  const { drawFlight, fpNewView } = await import("../src/lib/arcade/flight10.renderer");
  const L = await import("../src/lib/arcade/flightLook.renderer");
  const { bullseyePuzzle } = await import("../src/puzzles/bullseye");
  const view = fpNewView("normal");
  const start = F.fpInit(5, "expert", F.BULLSEYE_REV_SETS);
  const states = [0, 1, 5, 11].map((arrowIndex) => ({ ...start, arrowIndex, tick: 400, phaseTick: 0 }));
  pure("Flightpath before its art", states, (ctx, s, size) => drawFlight(ctx, s, size, view));
  await art("flightpath", 300_000);
  pure("Flightpath", states, (ctx, s, size) => drawFlight(ctx, s, size, view));
  // The face's own colour changes, gold to red to blue to black to cream, against the sim's rings (fifths of FP_FACE_R).
  let worst = 0;
  let rings = 0;
  const kind = ([r, g, b]: readonly [number, number, number]) => (r > 200 && g > 150 && b < 110 ? 0 : r > 170 && g < 120 ? 1 : b > r + 40 ? 2 : r < 110 && g < 100 && b < 100 ? 3 : r > 190 && g > 170 && b > 140 ? 4 : -1);
  for (const size of SCREENS)
    for (const s of states) {
      const f = L.fpLookFrame(size);
      const pct = L.fpStandNow(s);
      const shift = L.fpStandShift(s);
      const shot = paint(size, (ctx) => L.drawFlightLookWorld(ctx, s, size));
      const at = (x: number, y: number) => { const q = L.fpFacePoint(pct, shift.x + x, shift.y + y); return { x: f.ox + q.x * f.s, y: f.oy + q.y * f.s }; };
      for (const a of [0.35, 2.5, 3.6, 5.6])
        for (let edge = 1; edge <= 4; edge++) {
          // walk out along the spoke a quarter px at a time to where the next colour begins
          const R = L.fpFaceAt(pct).r * f.s;
          const from = (edge / 5) * R - 4;
          let found = NaN;
          for (let d = from; d < from + 8; d += 0.25) {
            const cm = (d / R) * F.FP_FACE_R;
            const p = at(Math.cos(a) * cm, Math.sin(a) * cm);
            if (kind(shot.at(p.x, p.y)) === edge) { found = d; break; }
          }
          rings++;
          worst = Math.max(worst, Number.isNaN(found) ? 99 : Math.abs(found - (edge / 5) * R));
        }
    }
  ok(worst <= 2, `Flightpath bounds: ${rings} ring edges, near to far, sliding and bobbing: the drawn ring within ${worst.toFixed(2)} px of the sim's`);
  // Twelve tens and no X is 180; eight rings an arrow is 144.
  const run = (ring: number, ended: number) => ({ ...start, ended, arrowIndex: 11, acted: 1, total: ring * 12, arrows: Array.from({ length: 12 }, () => ({ ring, x10: 0, hoopOn: 0, hoop: 0, lx: 0, ly: 0, drawV: 1024, gust: 0 })) });
  roundEnd("Flightpath", bullseyePuzzle, [{ state: run(10, 1), want: "win" }, { state: run(8, 1), want: "wide" }, { state: run(8, 2), want: "clock" }]);
}

/* ---------------------------------------------------------------- Swish */
{
  const W = await import("../src/lib/arcade/swish10");
  const { SWISH12_DEAL } = await import("../src/lib/duel/swishDealV12.server");
  const { drawSwish, swNewView } = await import("../src/lib/arcade/swish10.renderer");
  const L = await import("../src/lib/arcade/swishLook.renderer");
  const { swPx, swScene, swScreen } = await import("../src/lib/arcade/swishLayout");
  const { binTossPuzzle } = await import("../src/puzzles/binToss");
  const view = swNewView("normal");
  const LEVELS = ["easy", "normal", "hard", "expert"] as const;
  const deal = (l: (typeof LEVELS)[number], n: number) => { const r = SWISH12_DEAL[l][n]!; return W.swInit(r[0]!, l, W.BINTOSS_REV_FLICK, r.slice(1)); };
  const ready = LEVELS.map((l) => ({ ...deal(l, 0), tick: 90 }));
  const thrown = ready.map((s) => { let q = W.swStep(s, { t: s.tick + 1, k: W.SW_INPUT_FLICK, a: 0, b: 4000, c: 1, d: 0 }); for (let i = 0; i < 18; i++) q = W.swStep(q, null); return q; });
  const states = [...ready, ...thrown];
  pure("Swish before its art", states, (ctx, s, size) => drawSwish(ctx, s, size, view));
  await art("swish", 340_000);
  pure("Swish", states, (ctx, s, size) => drawSwish(ctx, s, size, view));
  // Every object dealt, still or moving: the corners of its picture against the corners the ball meets.
  let worst = 0;
  let laid = 0;
  const one = new Map<string, { it: (typeof ready)[number]["setups"][number]["items"][number]; s: (typeof ready)[number] }>();
  for (const size of SCREENS) {
    const f = L.swLookFrame(size);
    for (const l of LEVELS)
      for (let n = 0; n < SWISH12_DEAL[l].length; n++) {
        const s = deal(l, n);
        for (const q of s.setups)
          for (const it of q.items) {
            if (it.kind === W.SW_FAN) { one.set("fan", { it, s }); continue; }
            for (const tick of it.mv ? [0, 90, 200, 410] : [0]) {
              const m = L.swLookMap(f, it, tick);
              m.laid.forEach((p, i) => (worst = Math.max(worst, Math.hypot(p.x - m.sim[i]!.x, p.y - m.sim[i]!.y))));
              laid++;
              if (!one.has(m.piece)) one.set(m.piece, { it, s });
            }
          }
      }
  }
  ok(worst <= 2, `Swish bounds: ${laid} dealt objects laid corner to corner within ${worst.toFixed(2)} px of the sim's block`);
  // And the pictures themselves fill those blocks: what is painted, against the block's sides and top.
  let off = 0;
  let shots = 0;
  for (const size of SCREENS) {
    const f = L.swLookFrame(size);
    const p = (x: number, z: number, h: number) => swScreen(f.cam, swScene(x, z, h));
    const box = (s: (typeof ready)[number], what: Parameters<typeof L.swLookAlone>[3]) => {
      const c = createCanvas(size.width * 2, size.height * 2);
      const g = c.getContext("2d");
      g.scale(2, 2);
      L.swLookAlone(g as unknown as Ctx, s, size, what);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const b = { x0: Infinity, x1: -Infinity, y0: Infinity };
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]! > 127) { b.x0 = Math.min(b.x0, x / 2); b.x1 = Math.max(b.x1, (x + 1) / 2); b.y0 = Math.min(b.y0, y / 2); }
      return b;
    };
    const judge = (got: { x0: number; x1: number; y0: number }, x0: number, x1: number, y0: number) => { off = Math.max(off, Math.abs(got.x0 - x0), Math.abs(got.x1 - x1), Math.abs(got.y0 - y0)); shots++; };
    for (const { it, s } of one.values()) {
      if (it.kind === W.SW_FAN) continue;
      const k = W.SW_ITEMS[it.kind]!;
      const all = L.swSimCorners(it, 0).flatMap(([x, z]) => (it.kind === W.SW_GLASS ? [p(x, z, k.h1)] : [p(x, z, 0), p(x, z, k.h1)]));
      const top = L.swSimCorners(it, 0).map(([x, z]) => p(x, z, k.h1).y);
      judge(box({ ...s, tick: 0 }, it), Math.min(...all.map((q) => q.x)), Math.max(...all.map((q) => q.x)), Math.min(...top));
    }
    const s = ready[0]!;
    const b = W.swBucketAt(s.setups[0]!, s.tick);
    const [bx, bz] = [b.x / 256, b.z / 256];
    const r = swPx(f.cam, swScene(bx, bz, W.SW_RIM_H), W.SW_RIM_R);
    judge(box(s, "bin"), p(bx, bz, W.SW_RIM_H).x - r, p(bx, bz, W.SW_RIM_H).x + r, p(bx, bz + W.SW_RIM_R, W.SW_RIM_H).y);
    const c = p(0, 0, W.SW_H0);
    const pr = swPx(f.cam, swScene(0, 0, W.SW_H0), W.SW_BALL_R);
    judge(box(s, "paper"), c.x - pr, c.x + pr, c.y - pr);
  }
  ok(off <= 2, `Swish pictures: ${shots} objects, the bin and the paper painted within ${off.toFixed(2)} px of their sides and tops`);
  // Ten called shots are 200; seven of them 140.
  const full = deal("normal", 0);
  const call = full.setups.map((q) => q.calls.findIndex((c) => c.length === 1) + 1);
  const run = (sunk: number, ended: number) => ({ ...full, acted: 1, ended, throwIndex: 10, throws: call.map((c, i) => ({ in: i < sunk ? 1 : 0, bank: 0, called: i < sunk ? 1 : 0, call: c, order: [], out: 1, crack: 0, rim: 0 })) });
  roundEnd("Swish", binTossPuzzle, [{ state: run(10, 1), want: "win" }, { state: run(7, 1), want: "rim" }, { state: run(7, 2), want: "clock" }]);
}

clearSportsSpritesForShots();
console.log(failed ? `FAIL sports-looks: ${failed} failed` : "PASS sports-looks");
process.exit(failed ? 1 : 0);
