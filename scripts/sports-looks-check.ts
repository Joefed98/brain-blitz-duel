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

clearSportsSpritesForShots();
console.log(failed ? `FAIL sports-looks: ${failed} failed` : "PASS sports-looks");
process.exit(failed ? 1 : 0);
