/**
 * sports-looks-check (Dec 2026; no browser): the signed looks of Sports part A (Flightpath, Swish, Ringer, Puck Rush),
 * drawn in Bun from the very pictures the app ships.
 *
 *   bounds     what is drawn stands where the sim says it is, within 2 px (CLAUDE.md rule 3), at 375x667 and 390x844;
 *   pure       drawing a state never changes it, art in or not (a phone whose pictures have not arrived still plays);
 *   round end  the registered outcome (150 of 200, or Puck Rush's goals), its finishes 2.5 to 4 s, and one box;
 *   foot       what a player taps or watches in Flightpath, Swish and Ringer stands at least 16 px above the bottom of the
 *              screen, and of the home bar where there is one, though their scenery runs to the screen's edge (Joe, 24 Dec 2026);
 *   size       each game's pictures stay inside their budget.
 *
 *   bun scripts/sports-looks-check.ts [game ids...]
 */
import { createCanvas, loadImage, type Canvas } from "@napi-rs/canvas";
import { readdirSync, statSync } from "node:fs";

import { setSportsSpriteForShots, clearSportsSpritesForShots } from "../src/lib/arcade/sportsSprites";
import { finishLength, type ArcadeRoundEnd } from "../src/lib/roundEnd/types";
import { ROUND_END_FINISH_MAX_MS, ROUND_END_FINISH_MIN_MS } from "../src/lib/roundEnd/timing";

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const wanted = (id: string) => !only.length || only.includes(id);

let failed = 0;
export const ok = (pass: boolean, text: string) => {
  console.log(`${pass ? "PASS" : "FAIL"} ${text}`);
  if (!pass) failed++;
};
export const SCREENS = [{ width: 375, height: 615 }, { width: 390, height: 792 }] as const;
/** The play areas of the phones the layout checks use, the smallest first; `foot` is what a home bar covers. */
const FEET = [
  { width: 320, height: 516, foot: 0 }, { width: 375, height: 535, foot: 0 }, { width: 375, height: 615, foot: 0 }, { width: 390, height: 648, foot: 0 }, { width: 390, height: 792, foot: 0 },
  { width: 430, height: 880, foot: 0 }, { width: 390, height: 745, foot: 34 }, { width: 390, height: 792, foot: 34 }, { width: 414, height: 796, foot: 34 },
] as const;
const FOOT_PX = 16;
/** How much of the picture's last row nothing was painted on. */
const unpainted = ({ canvas: c }: Shot) => c.getContext("2d").getImageData(0, c.height - 1, c.width, 1).data.filter((v, i) => i % 4 === 3 && v < 255).length;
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
if (wanted("bullseye")) {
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
  // The arrows left stand out of the quiver's mouth, and the bow's draw light ends, clear of the bottom; the field goes on under both.
  let low = Infinity;
  let bare = 0;
  for (const size of FEET) {
    const f = L.fpLookFrame(size);
    const q = L.fpQuiverAt(f);
    const end = size.height - size.foot;
    low = Math.min(low, end - (q.y - 196 * q.k), end - (f.oy + 641 * f.s));
    const shot = paint(size, (ctx) => drawFlight(ctx, states[1]!, size, { ...view, foot: size.foot }));
    bare += unpainted(shot);
  }
  ok(low >= FOOT_PX && bare === 0, `Flightpath foot: the arrows left and the draw light end ${low.toFixed(1)} px or more above the bottom on ${FEET.length} screens, the field painted to the edge`);
  // Twelve tens and no X is 180; eight rings an arrow is 144.
  const run = (ring: number, ended: number) => ({ ...start, ended, arrowIndex: 11, acted: 1, total: ring * 12, arrows: Array.from({ length: 12 }, () => ({ ring, x10: 0, hoopOn: 0, hoop: 0, lx: 0, ly: 0, drawV: 1024, gust: 0 })) });
  roundEnd("Flightpath", bullseyePuzzle, [{ state: run(10, 1), want: "win" }, { state: run(8, 1), want: "wide" }, { state: run(8, 2), want: "clock" }]);
}

/* ---------------------------------------------------------------- Swish */
if (wanted("bintoss")) {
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
  // The paper in hand, the papers left and every object that can be tapped, clear of the bottom; the desk goes on under them.
  let low = Infinity;
  let bare = 0;
  let tapped = 0;
  for (const size of FEET) {
    const end = size.height - size.foot;
    for (const s of ready) {
      const at = { ...view, foot: size.foot };
      const shot = paint(size, (ctx) => drawSwish(ctx, s, size, at));
      bare += unpainted(shot);
      for (const p of L.swPapersNow(L.swLookNow(s, size, at))) if (p.on) low = Math.min(low, end - p.on.y - p.r);
      const c = swScreen(L.swLookCamera(size), swScene(0, 0, W.SW_H0));
      low = Math.min(low, end - c.y - swPx(L.swLookCamera(size), swScene(0, 0, W.SW_H0), W.SW_BALL_R));
      for (let y = end - FOOT_PX; y <= size.height; y += 2) for (let x = 0; x <= size.width; x += 5) if (L.swLookItemUnder(s, size, x, y) !== null) tapped++;
    }
  }
  ok(low >= FOOT_PX && bare === 0 && tapped === 0, `Swish foot: the paper in hand and the papers left end ${low.toFixed(1)} px or more above the bottom on ${FEET.length} screens, nothing to tap below, the desk painted to the edge`);
  // Ten called shots are 200; seven of them 140.
  const full = deal("normal", 0);
  const call = full.setups.map((q) => q.calls.findIndex((c) => c.length === 1) + 1);
  const run = (sunk: number, ended: number) => ({ ...full, acted: 1, ended, throwIndex: 10, throws: call.map((c, i) => ({ in: i < sunk ? 1 : 0, bank: 0, called: i < sunk ? 1 : 0, call: c, order: [], out: 1, crack: 0, rim: 0 })) });
  roundEnd("Swish", binTossPuzzle, [{ state: run(10, 1), want: "win" }, { state: run(7, 1), want: "rim" }, { state: run(7, 2), want: "clock" }]);
}

/* ---------------------------------------------------------------- Ringer */
if (wanted("alleyroll")) {
  const A = await import("../src/lib/arcade/alleyroll");
  const W = await import("../src/lib/arcade/ringer3");
  const { drawRinger3, r3NewView } = await import("../src/lib/arcade/ringer3.renderer");
  const L = await import("../src/lib/arcade/ringerLook.renderer");
  const { alleyRollPuzzle } = await import("../src/puzzles/alleyroll");
  type S = import("../src/lib/arcade/ringer3").Ar3State;
  const LEVELS = ["easy", "normal", "hard", "expert"] as const;
  const at = (l: (typeof LEVELS)[number], seed: number, tick: number) => ({ ...(W.arInitV3(seed, l, W.ALLEYROLL_REV_SUM) as S), acted: 1, tick }) as S;
  const waiting = LEVELS.flatMap((l, i) => [at(l, i + 1, 40), at(l, i + 11, 700)]);
  const ball = (points: number, x = 0, y = 180, f = 0) => ({ release: 0, points, x, y, f });
  const over = (n: number, ended: 1 | 2) => ({ ...waiting[2]!, ended, balls: Array.from({ length: n }, (_, i) => ball(i % 2 ? 20 : 24, i % 2 ? 114 : 0, 252, i % 2 ? W.AR3_F_BANK : W.AR3_F_CALLED)) }) as S;
  const rolling = { ...waiting[5]!, phase: A.AR_ROLL, phaseTick: 690, x: 40 * 256, y: 300 * 256, vx: 10, vy: 2000, bf: W.AR3_F_BOOST, balls: [ball(0)] } as S;
  const flying = { ...rolling, phase: A.AR_FLY, y: 150 * 256, z: 40 * 256, vz: 100 } as S;
  const states = [...waiting, rolling, flying, over(9, 1), over(5, 1), over(4, 2)];
  const view = r3NewView("normal", W.ALLEYROLL_REV_SUM);
  pure("Ringer before its art", states, (ctx, s, size) => drawRinger3(ctx, s, size, view));
  await art("ringer", 340_000);
  pure("Ringer", states, (ctx, s, size) => drawRinger3(ctx, s, size, view));
  let off = 0;
  let shots = 0;
  let kept = true;
  for (const size of SCREENS) {
    const f = L.rlFrame(size);
    const seen = (s: S, what: Parameters<typeof L.rlLookAlone>[3]) => {
      const c = createCanvas(size.width * 2, size.height * 2);
      const g = c.getContext("2d");
      g.scale(2, 2);
      L.rlLookAlone(g as unknown as Ctx, s, size, what);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]! > 127) { b.x0 = Math.min(b.x0, x / 2); b.x1 = Math.max(b.x1, (x + 1) / 2); b.y0 = Math.min(b.y0, y / 2); b.y1 = Math.max(b.y1, (y + 1) / 2); }
      return b;
    };
    const judge = (...pairs: [number, number][]) => { for (const [a, b] of pairs) off = Math.max(off, Math.abs(a - b)); shots++; };
    for (const s of waiting) {
      W.ar3Cups(s.r3, s.tick).forEach((q, i) => {
        // the sim's catch circle and the ball's own radius round it, at the rims' height on the leaning board
        const ring = Array.from({ length: 48 }, (_, k) => L.rlAt(f, L.rlBoard(q.x / 256 + (s.r3.catchR + A.AR_BALL_R) * Math.cos((k * Math.PI) / 24), q.y / 256 + (s.r3.catchR + A.AR_BALL_R) * Math.sin((k * Math.PI) / 24), W.AR3_RING_H)));
        const b = seen(s, i);
        judge([b.x0, Math.min(...ring.map((p) => p.x))], [b.x1, Math.max(...ring.map((p) => p.x))], [b.y0, Math.min(...ring.map((p) => p.y))]);
      });
      if (s.r3.pinX !== null) {
        const b = seen(s, "pin");
        judge([b.x0, L.rlAt(f, L.rlLane(s.r3.pinX - W.AR3_PIN_R, W.AR3_PIN_Y)).x], [b.x1, L.rlAt(f, L.rlLane(s.r3.pinX + W.AR3_PIN_R, W.AR3_PIN_Y)).x]);
      }
    }
    const s = waiting[2]!;
    const c = L.rlBall(f, 0, 0);
    const b = seen(s, "ball");
    const r = L.rlPx(f, L.rlLane(0, 0, A.AR_BALL_R / 132), A.AR_BALL_R / 132);
    judge([b.x0, c.x - r], [b.x1, c.x + r], [b.y0, c.y - r]);
    // Joe's note: the ball is never cut off, at rest or anywhere on its lane
    for (const x of [-A.AR_RELEASE_MAX, 0, A.AR_RELEASE_MAX]) { const q = L.rlBall(f, x, 0); if (q.y + q.r > size.height - 2 || q.x - q.r < 2 || q.x + q.r > size.width - 2) kept = false; }
    W.AR3_LANES.forEach((l, i) => {
      const got = seen(s, i ? "lane1" : "lane0");
      const [near, far] = [W.AR3_LANE_Y0, W.AR3_LANE_Y1].map((y) => [L.rlAt(f, L.rlLane(l.x0, y)), L.rlAt(f, L.rlLane(l.x1, y))]);
      judge([got.y0, far![0]!.y], [got.y1, near![0]!.y], [got.x0, Math.min(near![0]!.x, far![0]!.x)], [got.x1, Math.max(near![1]!.x, far![1]!.x)]);
    });
    // the corner pockets are painted on the cabinet: their dark mouths run to the catch radius plus the ball's
    // (read up and down the middle: the side neon's glow lies over their outer edges)
    const cab = paint(size, (ctx) => drawRinger3(ctx, at("easy", 1, 40), size, view));
    for (const p of A.AR2_POCKETS) {
      const m = L.rlAt(f, L.rlBoard(p.x, p.y));
      const dark = (y: number) => { const [r2, g2, b2] = cab.at(m.x, y); return r2 + g2 + b2 < 260; };
      let [y0, y1] = [Math.round(m.y), Math.round(m.y)];
      while (dark(y0 - 1) && m.y - y0 < 60) y0--;
      while (dark(y1 + 1) && y1 - m.y < 60) y1++;
      const R = A.AR2_POCKET_R + A.AR_BALL_R;
      judge([y0, L.rlAt(f, L.rlBoard(p.x, p.y + R)).y], [y1 + 1, L.rlAt(f, L.rlBoard(p.x, p.y - R)).y]);
    }
  }
  ok(off <= 2, `Ringer bounds: ${shots} cups, pockets, lanes, pins and balls painted within ${off.toFixed(2)} px of the sim's`);
  ok(kept, "Ringer: the waiting ball is whole on screen from one side of the lane to the other, 375x667 included");
  // a finger on the lane lines the ball up under itself
  let slip = 0;
  for (const size of SCREENS) for (const x of [-80, -30, 0, 55, 80]) { const q = L.rlBall(L.rlFrame(size), x, 40); slip = Math.max(slip, Math.abs((L.rlReleaseAt(size, q.x, q.y) ?? 999) - x)); }
  ok(slip <= 1, `Ringer touch: a finger on the lane puts the ball under it, within ${slip} of the sim's px`);
  // The ball waiting on the lane, clear of the bottom wherever it is lined up; the cabinet goes on under it.
  let low = Infinity;
  let bare = 0;
  for (const size of FEET) {
    const f = L.rlFrame(size);
    for (const x of [-A.AR_RELEASE_MAX, 0, A.AR_RELEASE_MAX]) { const b = L.rlBall(f, x, 0); low = Math.min(low, size.height - size.foot - b.y - b.r); }
    const shot = paint(size, (ctx) => drawRinger3(ctx, waiting[0]!, size, { ...view, foot: size.foot }));
    bare += unpainted(shot);
  }
  ok(low >= FOOT_PX && bare === 0, `Ringer foot: the waiting ball ends ${low.toFixed(1)} px or more above the bottom on ${FEET.length} screens, the cabinet painted to the edge`);
  // Nine balls of 24 and 20 are 200; five are 112.
  roundEnd("Ringer", alleyRollPuzzle, [{ state: over(9, 1), want: "win" }, { state: over(5, 1), want: "last-ball" }, { state: over(5, 2), want: "clock" }]);
}

/* ---------------------------------------------------------------- Puck Rush */
if (wanted("puckrush")) {
  const P = await import("../src/lib/arcade/puckrush");
  const { drawPuckRush, prNewView } = await import("../src/lib/arcade/puckrush.renderer");
  const { prAt } = await import("../src/lib/arcade/puckrushView");
  const L = await import("../src/lib/arcade/puckrushLook.renderer");
  const { puckRushPuzzle } = await import("../src/puzzles/puckrush");
  type S = import("../src/lib/arcade/puckrush").PrState;
  const LEVELS = ["easy", "normal", "hard", "expert"] as const;
  // every serve of a perfect run at each level, on puckRev 3 and at puckRev 4's signed size: at rest, just struck, going in; and the end
  const states: S[] = [];
  for (const rev of [P.PUCKRUSH_REV_STICK, P.PUCKRUSH_REV_BUILD]) for (const [i, l] of LEVELS.entries()) {
    const at = new Map(P.prOracleEvents(i + 1, l, rev).map((e) => [e.t, e]));
    let s = P.prInit(i + 1, l, rev);
    while (!s.ended) {
      const was = s;
      s = P.prStep(s, at.get(s.tick + 1) ?? null);
      if (s.phase !== was.phase || s.hits !== was.hits || s.ended) states.push(s);
    }
  }
  const won = states.filter((s) => s.ended);
  const view = prNewView();
  const few = states.filter((s, i) => s.ended || i % 9 === 0);
  pure("Puck Rush before its art", few, (ctx, s, size) => drawPuckRush(ctx, s, size, view));
  await art("puckrush", 240_000);
  pure("Puck Rush", few, (ctx, s, size) => drawPuckRush(ctx, s, size, view));
  const tu = (v: number) => v / P.PR_U;
  let off = 0;
  let shots = 0;
  for (const rev of [P.PUCKRUSH_REV_STICK, P.PUCKRUSH_REV_BUILD]) for (const [size, reveal] of [[SCREENS[0], false], [SCREENS[1], false], [{ width: 820, height: 1128 }, false], [{ width: 390, height: 730 }, true]] as const) {
    const sc = L.plScene(size, reveal, { rev });
    const body = P.prBodyOf({ rev });
    /** The piece alone in the part of the picture it should be in, with 12 px to spare all round. */
    const seen = (s: S, what: Parameters<typeof L.plLookAlone>[3], pts: { x: number; y: number }[]) => {
      const [left, top] = [Math.floor(Math.min(...pts.map((p) => p.x))) - 12, Math.floor(Math.min(...pts.map((p) => p.y))) - 90];
      const c = createCanvas((Math.ceil(Math.max(...pts.map((p) => p.x))) + 12 - left) * 2, (Math.ceil(Math.max(...pts.map((p) => p.y))) + 12 - top) * 2);
      const g = c.getContext("2d");
      g.scale(2, 2);
      g.translate(-left, -top);
      L.plLookAlone(g as unknown as Ctx, s, size, what, reveal);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]! > 127) { b.x0 = Math.min(b.x0, left + x / 2); b.x1 = Math.max(b.x1, left + (x + 1) / 2); b.y0 = Math.min(b.y0, top + y / 2); b.y1 = Math.max(b.y1, top + (y + 1) / 2); }
      return b;
    };
    // a round thing's outline: its circle on the glass, and the same circle at its rim's height
    const ring = (x: number, y: number, r: number, h: number) => Array.from({ length: 96 }, (_, i) => prAt(sc.cam, x + r * Math.cos((i * Math.PI) / 48), y + r * Math.sin((i * Math.PI) / 48), i % 2 ? 0 : h));
    const judge = (s: S, what: Parameters<typeof seen>[1], pts: { x: number; y: number }[], top = false) => {
      const b = seen(s, what, pts);
      const [x0, x1, y0, y1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
      off = Math.max(off, Math.abs(b.x0 - x0), Math.abs(b.x1 - x1), Math.abs(b.y1 - y1));
      if (top) off = Math.max(off, Math.abs(b.y0 - y0));
      shots++;
    };
    for (const s of states.filter((q) => q.rev === rev).filter((_, i) => i % 5 === 0)) {
      const rules = P.prDealOf(s).rules;
      judge(s, "puck", ring(tu(s.x), tu(s.y), tu(body.puckR), (0.029 * body.puckR) / P.PR_PR), true);
      judge(s, "stick", ring(tu(s.mx!), tu(s.my!), tu(body.stickR), (0.03 * body.stickR) / P.PR3_TRIAL.stickR));
      judge(s, "keeper", ring(tu(s.kx), tu(P.PR_KY), tu(rules.keeperR), 0.02));
      if (rules.pillars.length) judge(s, "pillars", rules.pillars.flatMap(([x, y]) => ring(tu(x), tu(y), tu(body.pillarR), 0.02)));
      if (rules.bar) {
        const x = tu(P.prBarX(P.prDealOf(s), s.tick));
        const [y, half] = [tu(rules.bar.y), tu(rules.bar.half)];
        const b = seen(s, "bar", [prAt(sc.cam, -0.9, y), prAt(sc.cam, 0.9, y - 0.05)]);
        // the bar's place is its own clock's: judge its near side's width and its foot
        const w = prAt(sc.cam, x + half, y - 0.03).x - prAt(sc.cam, x - half, y - 0.03).x;
        off = Math.max(off, Math.abs(b.x1 - b.x0 - w) / 2, Math.abs(b.y1 - prAt(sc.cam, x, y - 0.03).y));
        shots++;
      }
    }
  }
  ok(off <= 2, `Puck Rush bounds: ${shots} pucks, sticks, keepers, pillars and bars painted within ${off.toFixed(2)} px of the sim's`);
  const end = won[1]!;
  // The clock's picture is what last set the player back (setbacks.ts): a shot the keeper saved. Nothing concedes here.
  const lost = (saves: number) => ({ ...end, ended: 2, goals: 6, saves }) as S;
  roundEnd("Puck Rush", puckRushPuzzle, [{ state: end, want: "win" }, { state: lost(0), want: "clock" }, { state: lost(2), want: "save" }]);
}

clearSportsSpritesForShots();
console.log(failed ? `FAIL sports-looks: ${failed} failed` : "PASS sports-looks");
process.exit(failed ? 1 : 0);
