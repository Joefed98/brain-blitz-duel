/**
 * Crowns' round end (the signed finish and box, Dec 2026; docs/build-dec-2026/). Display only: drawn from the crowns on
 * the board and the regions everyone sees, never from an answer; the box from the stored score.
 */
import { useLayoutEffect, useRef, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { useRoundEnd } from "@/lib/roundEnd/moment";

import { partFigure, useBoxReady } from "./boxParts";
import { CROWN_BODY, CROWN_PEARLS, drawCrown } from "./crownArt";
import { artRandom, easeInOut, easeOut, glow, span, spring } from "./draw";
import type { FinishFrame, FinishPainter } from "./kit";

/** The finish's lengths (ms), as signed. */
export const QUEENS_FINISH_MS = { win: 3_800, loss: 3_400 } as const;

type Ctx = CanvasRenderingContext2D;

export interface CrownsEnd {
  n: number;
  perLine: number;
  regions: readonly number[];
  crowns: readonly number[];
  clashes: ReadonlySet<number>;
  /** The crown placed last: the win starts from it. */
  last: number | null;
}

/** How wide a crown stands in its square, and how far its middle sits under the square's. */
export const crownWidth = (cell: number): number => cell * 0.686 + 3.4;
export const CROWN_DROP = 0.005;

function star(ctx: Ctx, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0 || r <= 0) return;
  ctx.fillStyle = `rgb(255 252 226 / ${alpha})`; /* design-lint-ignore: game art */
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const q = i % 2 ? r * 0.17 : i % 4 === 0 ? r : r * 0.8;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fill();
}

/** A beam of gold thread between two points on a line of the board. `hot` 1: just fired, 0: at rest in the lattice. */
function beam(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, c: number, hot: number, alpha: number): void {
  if (alpha <= 0) return;
  const across = y0 === y1;
  const wide = c * (0.13 + 0.09 * hot);
  const light = across ? ctx.createLinearGradient(0, y0 - wide, 0, y0 + wide) : ctx.createLinearGradient(x0 - wide, 0, x0 + wide, 0);
  light.addColorStop(0, "rgb(255 196 44 / 0)"); /* design-lint-ignore: game art */
  light.addColorStop(0.5, `rgb(255 196 44 / ${(0.42 + 0.3 * hot) * alpha})`); /* design-lint-ignore: game art */
  light.addColorStop(1, "rgb(255 196 44 / 0)"); /* design-lint-ignore: game art */
  ctx.fillStyle = light;
  if (across) ctx.fillRect(x0, y0 - wide, x1 - x0, wide * 2);
  else ctx.fillRect(x0 - wide, y0, wide * 2, y1 - y0);
  ctx.lineCap = "round";
  const thick = Math.max(1.6, Math.min(3.6, c * 0.05)) * (1 + 0.75 * hot);
  for (const [colour, width] of [["250 186 40", thick * 1.35], ["255 252 214", thick * 0.62]] as const) {
    ctx.strokeStyle = `rgb(${colour} / ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

export function crownsFinish(board: () => CrownsEnd | null): FinishPainter {
  const at = (f: FinishFrame, b: CrownsEnd, q: number) => {
    const c = f.board.w / b.n;
    return { c, x: f.board.x + ((q % b.n) + 0.5) * c, y: f.board.y + (Math.floor(q / b.n) + 0.5) * c };
  };

  const win = (ctx: Ctx, f: FinishFrame, b: CrownsEnd) => {
    const ms = f.p * QUEENS_FINISH_MS.win;
    const first = b.last !== null && b.crowns.includes(b.last) ? b.last : (b.crowns[b.crowns.length - 1] ?? 0);
    const from = at(f, b, first);
    const order = b.crowns
      .map((q) => ({ q, d: Math.hypot(at(f, b, q).x - from.x, at(f, b, q).y - from.y) }))
      .sort((l, r) => l.d - r.d || l.q - r.q);
    const step = Math.min(210, 1_050 / Math.max(1, order.length - 1));
    const rest = easeInOut(span(ms, 2_350, 3_100));
    const { x: X, y: Y, w: W, h: H } = f.board;
    const c = W / b.n;
    ctx.save();
    ctx.beginPath();
    ctx.rect(X, Y, W, H);
    ctx.clip();
    ctx.fillStyle = `rgb(255 250 240 / ${0.15 * easeInOut(span(ms, 300, 1_600))})`; /* design-lint-ignore: game art */
    ctx.fillRect(X, Y, W, H);
    const lines = new Set<string>();
    order.forEach(({ q }, i) => {
      const p = at(f, b, q);
      const fired = easeOut(span(ms, 180 + i * step, 800 + i * step));
      if (fired <= 0) return;
      const hot = 1 - rest;
      // Two crowns on one line (Expert) share its thread.
      const row = `r${Math.floor(q / b.n)}`;
      const col = `c${q % b.n}`;
      if (!lines.has(row)) beam(ctx, p.x + (X - p.x) * fired, p.y, p.x + (X + W - p.x) * fired, p.y, c, hot, 1);
      if (!lines.has(col)) beam(ctx, p.x, p.y + (Y - p.y) * fired, p.x, p.y + (Y + H - p.y) * fired, c, hot, 1);
      if (fired >= 1) {
        lines.add(row);
        lines.add(col);
      }
    });
    // Where two threads cross the lattice is brightest.
    const knots = easeInOut(span(ms, 1_500, 2_500));
    if (knots > 0) {
      for (let q = 0; q < b.n * b.n; q++) {
        const p = at(f, b, q);
        glow(ctx, p.x, p.y, c * 0.17, "255 246 190", 0.75 * knots);
      }
    }
    ctx.restore();
    order.forEach(({ q }, i) => {
      const p = at(f, b, q);
      const t = span(ms, 60 + i * step, 1_360 + i * step);
      const up = t >= 1 ? 0 : Math.sin(Math.PI * easeOut(t) ** 1.15);
      const lean = (i % 2 ? -1 : 1) * 0.27 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (t < 1 ? 1 : 0);
      const land = Math.sin(Math.PI * span(t, 0.72, 0.92));
      const size = crownWidth(c) * (1 + 0.24 * up - 0.065 * land);
      const y = p.y + c * CROWN_DROP - up * c * 0.52;
      const lit = easeOut(span(ms, 60 + i * step, 330 + i * step));
      if (up > 0.05) {
        ctx.fillStyle = `rgb(120 74 10 / ${0.34 * up})`; /* design-lint-ignore: game art */
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + c * 0.5, c * 0.32, c * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();
        glow(ctx, p.x, y, c * 1.05, "255 226 120", 0.6 * up);
        ctx.strokeStyle = `rgb(255 240 160 / ${0.95 * up})`; /* design-lint-ignore: game art */
        ctx.lineWidth = Math.max(0.9, c * 0.02);
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + 0.2 + lean;
          const inner = size * 0.62;
          const outer = size * (0.72 + 0.16 * (k % 3 === 0 ? 1 : 0.4));
          ctx.moveTo(p.x + Math.cos(a) * inner, y + Math.sin(a) * inner);
          ctx.lineTo(p.x + Math.cos(a) * outer, y + Math.sin(a) * outer);
        }
        ctx.stroke();
      }
      ctx.save();
      ctx.shadowColor = "rgb(40 24 20 / 0.5)"; /* design-lint-ignore: game art */
      ctx.shadowBlur = 3;
      ctx.shadowOffsetX = c * 0.03;
      ctx.shadowOffsetY = c * 0.07 * (1 + up);
      drawCrown(ctx, { x: p.x, y, size, turn: lean, fine: lit, ruby: spring(span(ms, 40 + i * step * 0.5, 360 + i * step * 0.5)) });
      ctx.restore();
      const sx = p.x + Math.sin(lean) * size * 0.44;
      const sy = y - Math.cos(lean) * size * 0.44;
      glow(ctx, sx, sy, c * 0.24, "255 246 200", 0.8 * lit);
      star(ctx, sx, sy, c * (0.15 + 0.17 * up), 0.96 * lit);
      star(ctx, sx, sy + c * 0.17, c * 0.09, 0.6 * lit * (1 - up));
    });
  };

  const loss = (ctx: Ctx, f: FinishFrame, b: CrownsEnd) => {
    const ms = f.p * QUEENS_FINISH_MS.loss;
    const { x: X, y: Y, w: W, h: H } = f.board;
    const c = W / b.n;
    const dusk = easeInOut(span(ms, 100, 750));
    const almost = b.crowns.length === b.n - 1 && b.clashes.size === 0;
    const night = easeInOut(span(ms, 1_550, 2_600)) * (almost ? 0.68 : 1);
    ctx.fillStyle = `rgb(20 18 48 / ${0.16 * dusk + 0.36 * night})`; /* design-lint-ignore: game art */
    ctx.fillRect(X, Y, W, H);
    // The buttons go with the light; the wall only a little.
    ctx.fillStyle = `rgb(14 14 36 / ${0.12 * dusk + 0.16 * night})`; /* design-lint-ignore: game art */
    ctx.fillRect(0, f.head, f.w, Y - f.head);
    ctx.fillStyle = `rgb(14 14 36 / ${0.34 * dusk + 0.2 * night})`; /* design-lint-ignore: game art */
    ctx.fillRect(0, Y + H, f.w, f.h - Y - H);
    // A pale light looks over the first row and column still short of a crown, and finds nobody.
    const short = (line: (q: number) => number) => {
      const held = new Array<number>(b.n).fill(0);
      for (const q of b.crowns) held[line(q)]! += 1;
      return held.map((v, i) => (v < b.perLine ? i : -1)).filter((i) => i >= 0);
    };
    const row = short((q) => Math.floor(q / b.n)).at(-1);
    const col = short((q) => q % b.n)[0];
    const seek = easeInOut(span(ms, 350, 950)) * (1 - easeInOut(span(ms, 1_500, 2_050)));
    if (seek > 0 && row !== undefined && col !== undefined) {
      ctx.fillStyle = `rgb(170 226 232 / ${0.44 * seek})`; /* design-lint-ignore: game art */
      ctx.fillRect(X, Y + row * c, W, c);
      ctx.fillRect(X + col * c, Y, c, H);
      ctx.save();
      ctx.beginPath();
      ctx.rect(X, Y, W, H);
      ctx.clip();
      glow(ctx, X + (col + 0.5) * c, Y + (row + 0.5) * c, c * 0.85, "206 250 255", 0.9 * seek);
      ctx.restore();
    }
    const random = artRandom(7);
    const kept = b.crowns.filter((q) => !b.clashes.has(q));
    ctx.save();
    ctx.beginPath();
    ctx.rect(X, Y, W, H);
    ctx.clip();
    for (const q of kept) {
      const p = at(f, b, q);
      const shown = easeInOut(span(ms, 1_800 + random() * 250, 2_800));
      if (shown <= 0) continue;
      const lean = (p.x > X + W / 2 ? -1 : 1) * c * (0.5 + 0.5 * random());
      const top = Math.max(X + c * 0.2, Math.min(X + W - c * 0.2, p.x + lean));
      const cone = ctx.createLinearGradient(0, Y, 0, p.y + c * 0.55);
      cone.addColorStop(0, `rgb(176 232 232 / ${(b.crowns.length > 9 ? 0.3 : 0.5) * shown})`); /* design-lint-ignore: game art */
      cone.addColorStop(1, "rgb(176 232 232 / 0)"); /* design-lint-ignore: game art */
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(top - c * 0.1, Y);
      ctx.lineTo(top + c * 0.1, Y);
      ctx.lineTo(p.x + c * 0.78, p.y + c * 0.55);
      ctx.lineTo(p.x - c * 0.78, p.y + c * 0.55);
      ctx.fill();
    }
    ctx.restore();
    for (const q of b.crowns) {
      const p = at(f, b, q);
      const clash = b.clashes.has(q);
      const shown = clash ? 0 : easeInOut(span(ms, 2_000, 2_900));
      glow(ctx, p.x, p.y, c * 0.98, "255 232 178", 0.62 * shown);
      ctx.save();
      if (clash) ctx.globalAlpha = 1 - 0.45 * night;
      drawCrown(ctx, { x: p.x, y: p.y + c * CROWN_DROP, size: crownWidth(c), fine: dusk, rim: shown });
      ctx.restore();
      star(ctx, p.x + c * 0.32, p.y - c * 0.21, c * 0.17, 0.95 * shown);
    }
  };

  return (ctx, frame) => {
    const b = board();
    if (!b || !(frame.board.w > 0) || b.n < 1) return;
    (frame.outcome.result === "win" ? win : loss)(ctx, frame, b);
  };
}

/** Whether the finish has taken the board over (its crowns are then the finish's own). */
export const useCrownsEnd = (): string | undefined => useRoundEnd("queens")?.outcome.result;

/** The velvet's flecks: short threads at uneven places, the same on every banner. */
const FLECKS = (() => {
  const random = artRandom(19);
  return Array.from({ length: 190 }, () => `M${(14 + random() * 224).toFixed(1)} ${(8 + random() * 284).toFixed(1)}h${(2 + random() * 5).toFixed(1)}`).join("");
})();

function BannerCrown() {
  return (
    <svg viewBox="-60 -56 120 112" preserveAspectRatio="none" className="cbn-crown" aria-hidden="true">
      <path d={CROWN_BODY} />
      <path d="M-42 28H42V48H-42Z" />
      {CROWN_PEARLS.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={9} />
      ))}
      <circle cx={0} cy={8} r={13} className="cbn-ruby" />
    </svg>
  );
}

/** The performance box: the court standard unrolls from its jewelled rail, the score in gold thread. */
export function CrownsBox() {
  const box = usePerformanceBox();
  const ready = useBoxReady(box);
  const root = useRef<HTMLDivElement | null>(null);
  const [drop, setDrop] = useState<"rolled" | "score" | "parts">(box.still ? "parts" : "rolled");
  const [cord, setCord] = useState(190);
  useLayoutEffect(() => {
    const el = root.current;
    const head = document.querySelector("[data-game-frame-header]");
    if (!el || !head) return;
    // The cords hang from the header's foot, however tall the screen.
    const scale = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
    const room = (el.getBoundingClientRect().top - head.getBoundingClientRect().bottom) / (scale || 1);
    if (room > 0) setCord(Math.min(420, Math.round(room)));
  }, []);
  useLayoutEffect(() => {
    if (box.still) {
      setDrop("parts");
      return;
    }
    const steps = [window.setTimeout(() => setDrop("score"), 40), window.setTimeout(() => setDrop("parts"), 620)];
    return () => steps.forEach((id) => window.clearTimeout(id));
  }, [box.still]);
  return (
    <div ref={root} className="cbn" data-still={box.still ? "" : undefined} data-drop={ready && drop === "parts" ? "full" : drop} style={{ "--cbn-cord": `${cord}px` } as React.CSSProperties}>
      <i aria-hidden="true" className="cbn-cord" />
      <i aria-hidden="true" className="cbn-cord" />
      <div className="cbn-cloth">
        {(["edge", "gold", "weave", "thread", "field"] as const).map((layer) => (
          <i key={layer} aria-hidden="true" data-layer={layer} />
        ))}
        <svg className="cbn-flecks" width="256" height="307" aria-hidden="true">
          <path d={FLECKS} />
        </svg>
        <div className="cbn-words">
          <p className="cbn-score" data-words={box.score.shown === null ? "" : undefined}>
            <BannerCrown />
            <strong>{box.score.text}</strong>
            <BannerCrown />
          </p>
          <i aria-hidden="true" className="cbn-rule" />
          <ul className="cbn-parts" data-count={box.parts.length}>
            {box.parts.map((part) => (
              <li key={part.name}>
                <span>{part.name}</span>
                <b>{partFigure(part)}</b>
              </li>
            ))}
          </ul>
          <p className="cbn-line">{box.line}</p>
          <button type="button" className="cbn-button" data-ready={ready ? "" : undefined} onClick={box.button.onPress}>
            <span>{box.button.label}</span>
          </button>
        </div>
      </div>
      <i aria-hidden="true" className="cbn-tip" />
      <i aria-hidden="true" className="cbn-rail" />
    </div>
  );
}
