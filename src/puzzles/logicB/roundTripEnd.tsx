/**
 * Round Trip's round end (the signed finish and box, Dec 2026; docs/build-dec-2026/). Display only: drawn from the towns
 * and the loop on the map, never from the shortest route; the box from the stored score.
 */
import { useLayoutEffect, useState, type CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { partFigure, partIn, useBoxReady } from "./boxParts";
import { easeInOut, easeOut, glow, span } from "./draw";
import type { FinishFrame, FinishPainter } from "./kit";
import { BADGE_DROP, MAP_LABEL_PX, badgeRadius, mapArtScale, type SignSpot } from "./roundTripArt";

/** The finish's lengths (ms), as signed. */
export const ROUND_TRIP_FINISH_MS = { win: 3_900, loss: 3_700 } as const;

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };

export interface TripEnd {
  /** Every town in the map's own px, and the map's size. */
  towns: readonly Point[];
  w: number;
  h: number;
  order: readonly number[];
  closed: boolean;
  /** Each drawn leg's cost, in loop order. */
  signs: readonly SignSpot[];
  river: boolean;
}

function star(ctx: Ctx, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0 || r <= 0) return;
  ctx.fillStyle = `rgb(255 253 232 / ${alpha})`; /* design-lint-ignore: game art */
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const q = i % 2 ? r * 0.14 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fill();
}

function rays(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void {
  if (alpha <= 0) return;
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, `rgb(${rgb} / ${alpha})`);
  light.addColorStop(0.45, `rgb(${rgb} / ${alpha * 0.45})`);
  light.addColorStop(1, `rgb(${rgb} / 0)`);
  ctx.fillStyle = light;
  ctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.08;
    const half = i % 2 ? 0.055 : 0.085;
    const far = i % 2 ? r * 0.82 : r;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a - half) * far, y + Math.sin(a - half) * far);
    ctx.lineTo(x + Math.cos(a + half) * far, y + Math.sin(a + half) * far);
    ctx.closePath();
  }
  ctx.fill();
}

/** A lit stretch of the route: a warm bloom, an orange edge and a white-gold heart. It draws in finer as the night comes (`night` 0 to 1). */
function lit(ctx: Ctx, line: readonly Point[], night: number): void {
  if (line.length < 2) return;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const path = new Path2D();
  line.forEach((p, i) => (i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y)));
  if (night > 0) {
    ctx.save();
    ctx.translate(1.8, 1.4);
    ctx.strokeStyle = `rgb(70 24 10 / ${0.55 * night})`; /* design-lint-ignore: game art */
    ctx.lineWidth = 4;
    ctx.stroke(path);
    ctx.restore();
  }
  for (const [colour, width] of [
    ["rgb(255 200 90 / 0.07)", 18 - 6 * night],
    ["rgb(255 196 84 / 0.08)", 14 - 5 * night],
    ["rgb(255 190 80 / 0.1)", 10.5 - 3.5 * night],
    ["rgb(236 150 60 / 0.2)", 7.4 - 2.4 * night],
    ["#dd8a33", 5.6 - 2 * night],
    ["#ffc866", 4.2 - 1.4 * night],
    ["#fff3cf", 2.3 - 0.6 * night],
  ] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  ctx.restore();
}

/** The first `share` of a line of points. */
function part(line: readonly Point[], share: number): Point[] {
  if (share >= 1) return [...line];
  const legs = line.slice(1).map((p, i) => Math.hypot(p.x - line[i]!.x, p.y - line[i]!.y));
  let left = legs.reduce((a, b) => a + b, 0) * Math.max(0, share);
  const out: Point[] = line.length ? [line[0]!] : [];
  for (let i = 0; i < legs.length && left > 0; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const u = Math.min(1, left / (legs[i]! || 1));
    out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
    left -= legs[i]!;
  }
  return out;
}

let font = "";
function mapFont(): string {
  font ||= getComputedStyle(document.body).getPropertyValue("--jz-font").trim() || getComputedStyle(document.body).fontFamily;
  return font;
}

export function roundTripFinish(map: () => TripEnd | null): FinishPainter {
  return (ctx, f: FinishFrame) => {
    const m = map();
    if (!m || !(f.board.w > 0) || !(m.w > 0)) return;
    const k = f.board.w / m.w;
    const town = m.towns.map((p) => ({ x: f.board.x + p.x * k, y: f.board.y + p.y * k }));
    const { x: X, y: Y, w: W, h: H } = f.board;
    const win = f.outcome.result === "win";
    const ms = f.p * (win ? ROUND_TRIP_FINISH_MS.win : ROUND_TRIP_FINISH_MS.loss);
    const loop = (m.closed ? [...m.order, m.order[0]!] : m.order).map((i) => town[i]!);
    // The light starts at Start, on the leg the player came home by, and runs back round.
    const run = win ? [...loop].reverse() : loop;
    const dusk = easeInOut(span(ms, 150, 1_100));
    const night = easeInOut(span(ms, win ? 1_900 : 1_850, win ? 3_000 : 2_800));
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(X, Y, W, H, 5);
    ctx.clip();
    ctx.fillStyle = win ? `rgb(${4 + 13 * night} ${10 + 13 * night} ${36 + 3 * night} / ${0.25 * dusk + 0.264 * night})` : `rgb(${4 + 9 * night} ${10 + 11 * night} 36 / ${0.25 * dusk + 0.36 * night})`; /* design-lint-ignore: game art */
    ctx.fillRect(X, Y, W, H);
    // The last of the day in one corner: gold on a win, cold on a loss.
    const corner = win ? X + W : X;
    const sky = ctx.createRadialGradient(corner, Y, 0, corner, Y, W * (win ? 0.59 : 0.75));
    const tone = win ? "255 242 186" : "180 242 255";
    sky.addColorStop(0, `rgb(${tone} / ${0.53 * night})`);
    sky.addColorStop(1, `rgb(${tone} / 0)`);
    ctx.fillStyle = sky;
    ctx.fillRect(X, Y, W, H);

    const open = town[m.order[m.order.length - 1] ?? 0]!;
    const rest = town.map((_, i) => i).filter((i) => !m.order.includes(i));
    if (!win) {
      // The legs never drawn, flickering in broken light: on from the open end by the nearest town each time, then home.
      const on = span(ms, 700, 1_050) * (1 - span(ms, 2_100, 2_600));
      const flicker = on * (f.p >= 1 ? 0 : 0.62 + 0.38 * Math.sign(Math.sin(ms / 61) + Math.sin(ms / 37)));
      const left = [...rest];
      const missing = [open];
      while (left.length) {
        const from = missing[missing.length - 1]!;
        left.sort((a, b) => Math.hypot(town[a]!.x - from.x, town[a]!.y - from.y) - Math.hypot(town[b]!.x - from.x, town[b]!.y - from.y));
        missing.push(town[left.shift()!]!);
      }
      missing.push(town[0]!);
      if (flicker > 0) {
        for (const i of rest) glow(ctx, town[i]!.x, town[i]!.y - 4 * k, 34 * k, "214 246 255", 0.62 * on);
        ctx.strokeStyle = `rgb(240 252 255 / ${0.95 * flicker})`; /* design-lint-ignore: game art */
        ctx.lineWidth = 1.9 * k;
        ctx.setLineDash([5 * k, 5 * k]);
        ctx.beginPath();
        missing.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const burst = Math.sin(Math.PI * span(ms, 850, 2_350));
      rays(ctx, open.x, open.y, 78 * k, "150 226 226", 0.85 * burst);
      star(ctx, open.x + 8 * k, open.y - 10 * k, 17 * k, burst);
    }
    // The visited towns glow at dusk, under their route.
    m.order.forEach((i, at) => {
      const p = town[i]!;
      const on = easeOut(span(ms, 2_150 + at * 45, 2_750 + at * 45));
      glow(ctx, p.x - k, p.y - 7 * k, 58 * k, "255 240 190", on, 26 * k);
    });
    const share = win ? easeInOut(span(ms, 200, 1_750)) : easeInOut(span(ms, 150, 1_000));
    const lightLine = part(run, share);
    lit(ctx, lightLine, night);
    const head = lightLine[lightLine.length - 1];
    if (head && share > 0 && share < 1) {
      glow(ctx, head.x, head.y, 22 * k, "255 244 200", 1);
      star(ctx, head.x, head.y, 13 * k, 0.95);
    }
    if (win) {
      const burst = Math.sin(Math.PI * span(ms, 1_450, 2_750));
      const home = town[0]!;
      rays(ctx, home.x, home.y, 80 * k, "255 238 150", 0.85 * burst);
      star(ctx, home.x + 9 * k, home.y - 11 * k, 18 * k, burst);
    }
    m.order.forEach((i, at) => {
      const p = town[i]!;
      const on = easeOut(span(ms, 2_150 + at * 45, 2_750 + at * 45));
      glow(ctx, p.x - 4 * k, p.y - 6 * k, 19 * k, "255 252 226", on);
      star(ctx, p.x - 4 * k, p.y - 6 * k, 13.5 * k, on);
    });
    // The signs and badges stay readable over the dusk.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${MAP_LABEL_PX * k}px ${mapFont()}`;
    ctx.strokeStyle = "#9a5a36"; /* design-lint-ignore: game art */
    ctx.lineWidth = 1.6 * k;
    for (const { x, y, post } of m.signs) {
      if (!post) continue;
      ctx.beginPath();
      ctx.moveTo(X + post.x * k, Y + post.y * k);
      ctx.lineTo(X + x * k, Y + y * k);
      ctx.stroke();
    }
    m.signs.forEach((sign) => {
      const { text } = sign;
      const w = sign.width * k;
      const x = X + sign.x * k;
      const y = Y + sign.y * k;
      ctx.fillStyle = "#fdf6df"; /* design-lint-ignore: game art */
      ctx.lineWidth = k;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 9 * k, w, 18 * k, 2.6 * k);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#14213a"; /* design-lint-ignore: game art */
      ctx.fillText(text, x, y + 0.6 * k);
    });
    const drop = BADGE_DROP * mapArtScale(m.w) * k;
    m.order.forEach((i, at) => {
      const p = town[i]!;
      const y = p.y + drop;
      const text = at === 0 ? "S" : String(at);
      ctx.fillStyle = "#8b3419"; /* design-lint-ignore: game art */
      ctx.strokeStyle = "#fff2d2"; /* design-lint-ignore: game art */
      ctx.lineWidth = 1.9 * k;
      ctx.beginPath();
      ctx.arc(p.x, y, badgeRadius(text) * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff8ea"; /* design-lint-ignore: game art */
      ctx.fillText(text, p.x, y + 0.6 * k);
    });
    ctx.restore();
    // The buttons go down with the light.
    ctx.fillStyle = `rgb(2 8 33 / ${0.54 * dusk})`; /* design-lint-ignore: game art */
    ctx.fillRect(0, Y + H + 2, f.w, f.h - Y - H);
  };
}

/** The performance box: the start marker on its post, each part a road sign that swings onto it. */
export function SignpostBox() {
  const box = usePerformanceBox();
  const ready = useBoxReady(box);
  const [up, setUp] = useState(box.still);
  useLayoutEffect(() => {
    if (box.still) {
      setUp(true);
      return;
    }
    const id = window.setTimeout(() => setUp(true), 30);
    return () => window.clearTimeout(id);
  }, [box.still]);
  return (
    <div className="rtp" data-still={box.still ? "" : undefined} data-up={up ? "" : undefined} data-parts={box.parts.length}>
      <i aria-hidden="true" className="rtp-post" />
      <i aria-hidden="true" className="rtp-foot" />
      <p className="rtp-head" data-words={box.score.shown === null ? "" : undefined} data-full={(box.score.shown ?? 0) >= 200 ? "" : undefined}>
        <span aria-hidden="true" className="rtp-start">
          S
        </span>
        <strong>{box.score.text}</strong>
      </p>
      <ul className="rtp-signs">
        {box.parts.map((p, i) => (
          <li key={p.name} data-in={partIn(p) || box.still ? "" : undefined} data-back={i % 2 ? "" : undefined} style={{ "--rtp-i": i } as CSSProperties}>
            <svg viewBox="0 0 282 41" preserveAspectRatio="none" aria-hidden="true">
              <path d="M1 1H246L280.5 20.5L246 40H1Z" className="rtp-board" />
              <path d="M7 4.4H243" className="rtp-shine" />
            </svg>
            <i aria-hidden="true" className="rtp-nail" />
            <span>{p.name}</span>
            <b>{partFigure(p)}</b>
          </li>
        ))}
      </ul>
      <p className="rtp-line" data-in={ready ? "" : undefined}>
        {box.line}
      </p>
      <button type="button" className="rtp-button" data-in={ready ? "" : undefined} onClick={box.button.onPress}>
        <span>{box.button.label}</span>
      </button>
      <svg width="0" height="0" aria-hidden="true">
        <defs>
          <linearGradient id="rtp-green" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#71894a" />
            <stop offset="0.35" stopColor="#4b6f3e" />
            <stop offset="1" stopColor="#234a30" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
