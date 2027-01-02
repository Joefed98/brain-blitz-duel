/**
 * Lamplighter's round end (the signed finish and box, Dec 2026; docs/build-dec-2026/). Display only: the finish is drawn
 * from the marks on the board, the box from the stored score.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { lampCell, lampFacing, lampRays, lightUpStatus, type LightUpBoard } from "@/lib/duel/lightUp";

import { partFigure, useBoxReady } from "./boxParts";
import { easeInOut, easeOut, glow, span, spring } from "./draw";
import type { FinishFrame, FinishPainter } from "./kit";

/** The finish's lengths (ms), as signed. */
export const LIGHTUP_FINISH_MS = { win: 3_900, loss: 3_800 } as const;

type Ctx = CanvasRenderingContext2D;
const STEP = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

function star(ctx: Ctx, x: number, y: number, r: number, alpha: number, colour = "255 255 214"): void {
  ctx.fillStyle = `rgb(${colour} / ${alpha})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const q = i % 2 ? r * 0.13 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fill();
}

/** A lamp's beam from its middle to (x1, y1): an amber halo, a gold body, a cream core, read off the signed picture. */
function beam(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, c: number, heat: number, alpha: number): void {
  ctx.lineCap = "round";
  for (const [w, colour, a] of [
    [0.34 + 0.12 * heat, "230 160 40", 0.14 + 0.08 * heat],
    [0.24 + 0.07 * heat, "228 164 44", 0.38 + 0.2 * heat],
    [0.155 + 0.105 * heat, "228 168 48", 0.85 + 0.15 * heat],
    [0.11 + 0.055 * heat, "248 200 78", 1],
    [0.055 + 0.025 * heat, "255 253 212", 1],
  ] as const) {
    ctx.strokeStyle = `rgb(${colour} / ${a * alpha})`;
    ctx.lineWidth = w * c;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

/** The sprung reflector: a gold disc on two coils under the bulb. */
function mount(ctx: Ctx, x: number, y: number, c: number, up: number): void {
  if (up <= 0.02) return;
  const disc = ctx.createLinearGradient(x - 0.3 * c, 0, x + 0.3 * c, 0);
  disc.addColorStop(0, "#d99420"); /* design-lint-ignore: game art */
  disc.addColorStop(0.45, "#ffe98a"); /* design-lint-ignore: game art */
  disc.addColorStop(1, "#c07c17"); /* design-lint-ignore: game art */
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(x, y, 0.3 * c, 0.1 * c, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f6c64f"; /* design-lint-ignore: game art */
  ctx.lineWidth = 0.055 * c;
  for (let i = 0; i < 3; i++) {
    const cy = y - up * c * (0.12 + i * 0.13);
    ctx.beginPath();
    ctx.ellipse(x, cy, 0.17 * c, 0.05 * c, -0.16, 0.1, Math.PI * 1.1);
    ctx.stroke();
  }
}

function petals(ctx: Ctx, x: number, y: number, c: number, r: number, open: number): void {
  if (open <= 0.02) return;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2 + 0.2;
    ctx.save();
    ctx.translate(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
    ctx.rotate(a);
    ctx.scale(open, 0.55 + 0.45 * open);
    const g = ctx.createLinearGradient(0, 0, 0.19 * c, 0);
    g.addColorStop(0, "#f3c04c"); /* design-lint-ignore: game art */
    g.addColorStop(0.4, "#ffe69a"); /* design-lint-ignore: game art */
    g.addColorStop(1, "#fff8d2"); /* design-lint-ignore: game art */
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -0.07 * c);
    ctx.quadraticCurveTo(0.1 * c, -0.115 * c, 0.19 * c, -0.035 * c);
    ctx.quadraticCurveTo(0.16 * c, 0.07 * c, 0, 0.07 * c);
    ctx.fill();
    ctx.strokeStyle = "rgb(176 118 22 / 0.55)"; /* design-lint-ignore: game art */
    ctx.lineWidth = 0.012 * c;
    ctx.stroke();
    ctx.restore();
  }
}

function bulb(ctx: Ctx, x: number, y: number, c: number, r: number, hot: number, settle: number): void {
  const g = ctx.createRadialGradient(x - r * 0.2 * (1 - settle), y - r * 0.28 * (1 - settle), 0, x, y, r);
  g.addColorStop(0, hot > 0.5 ? "#fffee7" : "#fff8da"); /* design-lint-ignore: game art */
  g.addColorStop(0.6, hot > 0.5 ? "#fffdd2" : "#fad988"); /* design-lint-ignore: game art */
  g.addColorStop(1, hot > 0.5 ? "#fff6a8" : "#e9b04a"); /* design-lint-ignore: game art */
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgb(238 184 54 / ${0.55 + 0.45 * hot})`;
  ctx.lineWidth = (0.05 - 0.02 * settle) * c;
  ctx.stroke();
}

/** The light round a lit lamp on a win: bright to its rim, then gone inside a square. */
function lampLight(ctx: Ctx, x: number, y: number, r: number, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, a] of [[0, 0.95], [0.3, 0.92], [0.43, 0.8], [0.51, 0.66], [0.64, 0.43], [0.77, 0.21], [0.9, 0.06], [1, 0]] as const) g.addColorStop(at, `rgb(255 226 98 / ${a * alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** How a settled lamp's light falls off on a loss: read off the signed picture, from the lamp to `LOSS_REACH` squares away. */
const LOSS_FALL = [[0, 0.95], [0.27, 0.62], [0.35, 0.48], [0.46, 0.3], [0.6, 0.2], [0.7, 0.14], [0.81, 0.08], [0.89, 0.04], [1, 0]] as const;
const LOSS_REACH = 1.28;
function lossLight(ctx: Ctx, x: number, y: number, r: number, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, a] of LOSS_FALL) g.addColorStop(at, `rgb(235 189 96 / ${a * alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A corner lamp's bracket and arrows, as the board draws them (lightUp.tsx's Bracket, a 40 unit square). */
function bracket(ctx: Ctx, x: number, y: number, s: number, facing: number, colour: string, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((s * 0.96) / 40, (s * 0.96) / 40);
  ctx.strokeStyle = `rgb(${colour} / ${alpha})`;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-16.1, -7);
    ctx.lineTo(-16.1, -16.1);
    ctx.lineTo(-7, -16.1);
    ctx.stroke();
    ctx.rotate(Math.PI / 2);
  }
  ctx.rotate((facing * Math.PI) / 2);
  ctx.beginPath();
  for (const [i, [px, py]] of ([[-4.2, -9.6], [0, -16.3], [4.2, -9.6], [-9.6, -4.2], [-16.3, 0], [-9.6, 4.2]] as const).entries()) (i % 3 ? ctx.lineTo : ctx.moveTo).call(ctx, px, py);
  ctx.stroke();
  ctx.restore();
}

/** How far a lamp springs up (squares): inside its own square, so no number is covered. */
const LIFT = 0.3;

/** The finish for the board as it stands. `last`: the square of the last lamp placed, where the win begins. */
export function lampFinish(board: LightUpBoard, lamps: readonly number[], last: number): FinishPainter {
  const n = board.size;
  const status = lightUpStatus(board, lamps);
  const walls = new Set(board.walls);
  const rays = lampRays(board, lamps);
  const at = lamps.map((lamp) => ({ lamp, r: Math.floor(lampCell(lamp) / n), c: lampCell(lamp) % n }));
  const from = at.find((l) => lampCell(l.lamp) === last) ?? at[at.length - 1] ?? { r: 0, c: 0 };
  const far = Math.max(1, ...at.map((l) => Math.hypot(l.r - from.r, l.c - from.c)));
  const cells = (board.height ?? n) * n;
  // The empty squares two beams cross in: a faint glint each, until their light arrives.
  const along = (vertical: boolean) => new Set(rays.filter((ray) => STEP[ray.dir]![0] !== 0 === vertical).flatMap((ray) => ray.cells.slice(1)));
  const rowLit = along(false);
  const crossings = [...along(true)].filter((cell) => rowLit.has(cell) && !at.some((l) => lampCell(l.lamp) === cell));

  const win = (ctx: Ctx, f: FinishFrame) => {
    const s = f.board.w / n;
    const { x: X, y: Y } = f.board;
    const ms = f.p * LIGHTUP_FINISH_MS.win;
    const heat = easeInOut(span(ms, 1_500, 2_100)) * (1 - easeInOut(span(ms, 2_750, 3_600)));
    const settle = easeInOut(span(ms, 2_700, 3_500));
    // The floor warms as the light reaches it.
    const warm = 0.1 * span(ms, 0, 700) + 0.34 * heat;
    for (let cell = 0; cell < cells; cell++) {
      if (walls.has(cell)) continue;
      const x = X + (cell % n) * s;
      const y = Y + Math.floor(cell / n) * s;
      ctx.fillStyle = `rgb(214 150 44 / ${warm})`;
      ctx.beginPath();
      ctx.roundRect(x + s * 0.02, y + s * 0.02, s * 0.96, s * 0.96, s * 0.09);
      ctx.fill();
    }
    const delay = (l: { r: number; c: number }) => (Math.hypot(l.r - from.r, l.c - from.c) / far) * 620;
    // The light first, so every lamp stands on its own beams.
    const tips: [number, number, number][] = [];
    // The light stops with the squares: nothing but a soft glow passes the board's edge.
    const edge = () => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(X, Y, f.board.w, f.board.h);
      ctx.clip();
    };
    edge();
    for (const ray of rays) {
      const l = at.find((a) => a.lamp === ray.lamp)!;
      const [dr, dc] = STEP[ray.dir]!;
      const x0 = X + (l.c + 0.5) * s;
      const y0 = Y + (l.r + 0.5) * s;
      const full = ray.cells.length - 0.5;
      // Inside the board a beam's round end stops at its last square's edge; at the board's edge it is cut straight.
      const long = Math.min(full - 0.06, (Math.max(0, ms - delay(l) - 80) / 1_000) * 5.6);
      ctx.strokeStyle = "rgb(236 200 130 / 0.6)";
      ctx.lineCap = "butt";
      ctx.lineWidth = s * 0.1;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + dc * full * s, y0 + dr * full * s);
      ctx.stroke();
      if (long <= 0.05) continue;
      const x1 = x0 + dc * long * s;
      const y1 = y0 + dr * long * s;
      beam(ctx, x0, y0, x1, y1, s, heat, 1);
      if (settle < 1) tips.push([x1, y1, 1 - settle]);
    }
    ctx.restore();
    const glint = 0.6 * span(ms, 0, 160) * (1 - easeInOut(span(ms, 1_500, 2_300)));
    if (glint > 0)
      for (const cell of crossings) {
        const x = X + ((cell % n) + 0.5) * s;
        const y = Y + (Math.floor(cell / n) + 0.5) * s;
        glow(ctx, x, y, s * 0.24, "255 240 200", 0.5 * glint);
        star(ctx, x, y, s * 0.18, glint, "255 246 220");
      }
    const lampAt = (l: { r: number; c: number }) => {
      const t = ms - delay(l);
      const up = (l.r === from.r && l.c === from.c ? 1.28 : 1) * spring(span(t, 0, 620)) * (1 - easeInOut(span(ms, 1_350, 2_050)) * 0.8) * (1 - settle);
      const on = easeOut(span(t, -40, 220));
      return { t, up, on, x: X + (l.c + 0.5) * s, y0: Y + (l.r + 0.5) * s, y: Y + (l.r + 0.5 - up * LIFT) * s };
    };
    for (const l of at) {
      const { x, y, on } = lampAt(l);
      lampLight(ctx, x, y, s * (0.62 + (0.38 - 0.22 * settle) * on), 0.4 + 0.55 * on);
    }
    // The walls keep their numbers: most of the light that falls on them is taken off again.
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgb(0 0 0 / 0.72)";
    for (const wall of walls) ctx.fillRect(X + (wall % n) * s, Y + Math.floor(wall / n) * s, s, s);
    ctx.restore();
    edge();
    for (const [x, y, a] of tips) {
      glow(ctx, x, y, s * 0.42, "255 226 100", 0.75 * a);
      star(ctx, x, y, s * 0.25, a);
    }
    ctx.restore();
    for (const l of at) {
      const { t, up, on, x, y0, y } = lampAt(l);
      const open = spring(span(t, 420, 980)) * (1 - easeInOut(span(ms, 2_600, 3_250)));
      // Largest as it springs, smaller while its light runs, a small bright point once all is lit.
      const calm = easeInOut(span(ms, 1_350, 2_050));
      const r = s * (0.245 + 0.075 * on * (1 - 0.8 * calm) * (1 - settle) - 0.045 * settle);
      if (lampFacing(l.lamp) >= 0) bracket(ctx, x, y0, s, lampFacing(l.lamp), "255 246 216", 1);
      if (up > 0.25) mount(ctx, x, y0, s, up * LIFT);
      petals(ctx, x, y, s, r, open);
      bulb(ctx, x, y, s, r, on, settle);
      if (on > 0.2) {
        ctx.fillStyle = `rgb(255 255 255 / ${0.85 * on})`;
        const long = s * (0.62 * (1 - settle) + 0.24 * settle);
        ctx.fillRect(x - long, y - 0.5, long * 2, 1);
        ctx.fillRect(x - 0.5, y - long * 0.8, 1, long * 1.6);
      }
    }
  };

  const loss = (ctx: Ctx, f: FinishFrame) => {
    const s = f.board.w / n;
    const { x: X, y: Y } = f.board;
    const ms = f.p * LIGHTUP_FINISH_MS.loss;
    const dim = easeInOut(span(ms, 1_300, 3_000));
    const open = easeOut(span(ms, 250, 1_150));
    const lastDark = cells - walls.size - status.lit.size === 1;
    const fade = easeInOut(span(ms, lastDark ? 2_400 : 1_700, 3_200));
    for (let cell = 0; cell < cells; cell++) {
      const x = X + (cell % n) * s;
      const y = Y + Math.floor(cell / n) * s;
      ctx.beginPath();
      ctx.roundRect(x + s * 0.012, y + s * 0.012, s * 0.976, s * 0.976, s * 0.095);
      if (walls.has(cell)) continue;
      if (status.lit.has(cell)) {
        ctx.fillStyle = `rgb(10 11 16 / ${0.6 * dim})`;
        ctx.fill();
        continue;
      }
      // A square no lamp reached: a cool well with its light falling away.
      const well = ctx.createLinearGradient(0, y, 0, y + s);
      well.addColorStop(0, `rgb(${22 - 10 * fade} ${46 - 20 * fade} ${76 - 30 * fade} / ${open})`);
      well.addColorStop(1, `rgb(${15 - 5 * fade} ${32 - 10 * fade} ${58 - 18 * fade} / ${open})`);
      ctx.fillStyle = well;
      ctx.fill();
      ctx.strokeStyle = `rgb(74 104 140 / ${0.6 * open})`;
      ctx.lineWidth = s * 0.025;
      ctx.stroke();
      const long = s * (0.72 * open - (lastDark ? 0.14 : 0.4) * fade);
      const top = y + s * 0.09;
      const cone = ctx.createLinearGradient(0, top, 0, top + long);
      cone.addColorStop(0, `rgb(126 214 226 / ${(0.95 - 0.5 * fade) * open})`);
      cone.addColorStop(1, "rgb(70 140 170 / 0)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.4, top);
      ctx.lineTo(x + s * 0.6, top);
      ctx.lineTo(x + s * (0.6 + 0.3 * open), top + long);
      ctx.lineTo(x + s * (0.4 - 0.3 * open), top + long);
      ctx.fill();
      ctx.fillStyle = `rgb(132 232 244 / ${(1 - 0.38 * fade) * open})`;
      ctx.fillRect(x + s * 0.14, y + s * 0.07, s * 0.72, s * 0.04);
    }
    if (dim <= 0) return;
    // The beams hold as the squares under them darken.
    ctx.strokeStyle = `rgb(131 113 81 / ${dim})`;
    ctx.lineCap = "butt";
    ctx.lineWidth = s * 0.1;
    for (const ray of rays) {
      // Two lamps that see each other keep the board's own red beam.
      if (ray.cells.some((cell, k) => k > 0 && at.some((a) => lampCell(a.lamp) === cell))) continue;
      const l = at.find((a) => a.lamp === ray.lamp)!;
      const [dr, dc] = STEP[ray.dir]!;
      const full = ray.cells.length - 0.512;
      ctx.beginPath();
      ctx.moveTo(X + (l.c + 0.5) * s, Y + (l.r + 0.5) * s);
      ctx.lineTo(X + (l.c + 0.5 + dc * full) * s, Y + (l.r + 0.5 + dr * full) * s);
      ctx.stroke();
    }
    // The light, much of it taken off the walls again so their numbers stay white.
    ctx.save();
    ctx.beginPath();
    for (let cell = 0; cell < cells; cell++) if (!walls.has(cell)) ctx.rect(X + (cell % n) * s, Y + Math.floor(cell / n) * s, s, s);
    ctx.clip();
    for (const l of at) lossLight(ctx, X + (l.c + 0.5) * s, Y + (l.r + 0.5) * s, s * LOSS_REACH, dim);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    for (const wall of walls) ctx.rect(X + (wall % n) * s, Y + Math.floor(wall / n) * s, s, s);
    ctx.clip();
    for (const l of at) lossLight(ctx, X + (l.c + 0.5) * s, Y + (l.r + 0.5) * s, s * LOSS_REACH, dim * 0.3);
    ctx.restore();
    for (const l of at) {
      const x = X + (l.c + 0.5) * s;
      const y = Y + (l.r + 0.5) * s;
      const r = s * (0.25 + 0.115 * dim);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      for (const [stop, colour, a] of [[0, "255 254 224", 1], [0.28, "249 240 178", 1], [0.55, "236 217 140", 0.96], [0.8, "208 180 104", 0.75], [1, "178 146 78", 0.4]] as const) g.addColorStop(stop, `rgb(${colour} / ${a * dim})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgb(222 194 118 / ${0.75 * dim})`;
      ctx.lineWidth = Math.max(0.8, s * 0.022);
      ctx.stroke();
      if (lampFacing(l.lamp) >= 0) bracket(ctx, x, y, s, lampFacing(l.lamp), "222 210 176", 0.8 * dim);
      star(ctx, x, y, s * 0.3, dim);
    }
  };
  return (ctx, frame) => (frame.outcome.result === "win" ? win : loss)(ctx, frame);
}

/** The performance box: a brass lantern that opens round its flame, the figures etched in its glass. */
export function LampBox() {
  const box = usePerformanceBox();
  const ready = useBoxReady(box);
  return (
    <div className="lub" data-still={box.still ? "" : undefined}>
      <i className="lub-ring" aria-hidden="true" />
      <i className="lub-dome" aria-hidden="true" />
      <i className="lub-collar" aria-hidden="true" />
      <i className="lub-rim" aria-hidden="true" />
      <div className="lub-body">
        <i className="lub-flame" aria-hidden="true" />
        <i className="lub-ray" data-side="left" aria-hidden="true" />
        <i className="lub-ray" data-side="right" aria-hidden="true" />
        <div className="lub-words">
          <p className="lub-label">Round score</p>
          <strong className="lub-score" data-words={box.score.shown === null ? "" : undefined}>{box.score.text}</strong>
          <ul className="lub-parts" data-count={box.parts.length}>
            {box.parts.map((part) => (
              <li key={part.name}>
                <span>{part.name}</span>
                <i aria-hidden="true">·</i>
                <b>{partFigure(part)}</b>
              </li>
            ))}
          </ul>
          <p className="lub-line">{box.line}</p>
          <button type="button" className="lub-button" data-ready={ready ? "" : undefined} onClick={box.button.onPress}>
            {box.button.label}
          </button>
        </div>
      </div>
      <i className="lub-base" aria-hidden="true" />
      <i className="lub-plate" aria-hidden="true" />
    </div>
  );
}
