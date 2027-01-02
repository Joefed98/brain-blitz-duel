/**
 * Mosaic's round end (the signed finish and box, Dec 2026; docs/build-dec-2026/). Display only: the finish is drawn from
 * the board as it was sent in and the numbers everyone sees, never from an answer; the box from the stored score.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { partFigure, useBoxReady } from "./boxParts";
import { easeInOut, easeOut, glow, span, spring } from "./draw";
import type { FinishFrame, FinishPainter } from "./kit";

/** The finish's lengths (ms), as signed. */
export const NONOGRAM_FINISH_MS = { win: 3_800, loss: 3_800 } as const;

type Ctx = CanvasRenderingContext2D;
/** A glaze: its lit top, body, foot, and the shadowed side. */
type Glaze = readonly [string, string, string, string];
const GREEN: Glaze = ["#41c9b4", "#18bda3", "#18b29c", "#135a56"]; /* design-lint-ignore: game art */
/** The picture's colours, from the top of the board to its foot. */
const PICTURE: readonly Glaze[] = [
  ["#f6b05c", "#f59e3a", "#df8d30", "#6a3f16"] /* design-lint-ignore: game art */,
  ["#f9c974", "#fbc159", "#efb04a", "#6f4f1c"] /* design-lint-ignore: game art */,
  ["#de7a69", "#da5d4b", "#c9523f", "#5c211c"] /* design-lint-ignore: game art */,
  ["#50b7c3", "#319fb0", "#2989a0", "#12414f"] /* design-lint-ignore: game art */,
];

/** What the finish reads of the board: the marks, the lines that match their numbers, and the last stroke's squares. */
export interface MosaicEnd {
  marks: readonly number[];
  met: ReadonlySet<string>;
  last: ReadonlySet<number>;
  w: number;
  h: number;
}

function tile(ctx: Ctx, x: number, y: number, c: number, [top, body, foot, side]: Glaze): void {
  const pad = 0.9;
  const w = c - pad * 2;
  const r = 3.6;
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, w, w + 0.4, r);
  ctx.fill();
  const g = ctx.createLinearGradient(0, y + pad, 0, y + c - pad);
  g.addColorStop(0, top);
  g.addColorStop(0.42, body);
  g.addColorStop(0.62, body);
  g.addColorStop(1, foot);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x + pad + 0.7, y + pad + 0.6, w - 1.4, w - 3.2, r - 0.6);
  ctx.fill();
  ctx.fillStyle = "rgb(255 255 255 / 0.66)"; /* design-lint-ignore: game art */
  ctx.fillRect(x + pad + 3.8, y + pad + 3.2, w - 7.6, 1.7);
  ctx.fillStyle = "rgb(255 255 255 / 0.3)"; /* design-lint-ignore: game art */
  ctx.fillRect(x + pad + 1.1, y + pad + 4, 1, c * 0.6);
}

function well(ctx: Ctx, x: number, y: number, c: number): void {
  const rim = ctx.createLinearGradient(0, y, 0, y + c);
  rim.addColorStop(0, "#e7e5e1"); /* design-lint-ignore: game art */
  rim.addColorStop(1, "#beb7af"); /* design-lint-ignore: game art */
  ctx.fillStyle = rim;
  ctx.fillRect(x + 0.6, y + 0.6, c - 1.2, c - 1.2);
  const inset = Math.max(1.8, c * 0.058);
  const clay = ctx.createLinearGradient(0, y + inset, 0, y + c - inset);
  clay.addColorStop(0, "#ebf2e6"); /* design-lint-ignore: game art */
  clay.addColorStop(0.5, "#dbe2d2"); /* design-lint-ignore: game art */
  clay.addColorStop(1, "#c5d0bc"); /* design-lint-ignore: game art */
  ctx.fillStyle = clay;
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, c - inset * 2, c - inset * 2, c * 0.12);
  ctx.fill();
}

/** Light resting on a raised tile's far edge; it spills on to the square behind. */
function lamp(ctx: Ctx, x: number, y: number, c: number, alpha: number, first: boolean): void {
  if (alpha <= 0) return;
  ctx.save();
  if (first) {
    ctx.beginPath();
    ctx.rect(x, y + 1, c, c * 1.1);
    ctx.clip();
  }
  glow(ctx, x + c / 2, y + c * 0.04, c * 0.78, "255 250 226", alpha);
  ctx.restore();
}

export function mosaicFinish(board: () => MosaicEnd): FinishPainter {
  /** How far a tile stands up out of its bed, in tile sides: the middle a little prouder than the ends. */
  const height = (row: number, col: number, w: number) => {
    const middle = 1 - Math.abs((col - (w - 1) / 2) / Math.max(1, (w - 1) / 2));
    return (row === 0 ? 0.03 : 0.11) + 0.04 * middle;
  };
  const raised = (ctx: Ctx, b: MosaicEnd, x: number, y: number, c: number, row: number, col: number, glaze: Glaze, up: number, light: number) => {
    const lift = height(row, col, b.w) * c * up;
    if (lift > 0.2) {
      // Its shadowed foot shows only where no tile stands in front of it.
      const front = b.marks[(row + 1) * b.w + col] === 1 && row + 1 < b.h;
      ctx.fillStyle = front ? glaze[3] : "#0e0f18"; /* design-lint-ignore: game art */
      ctx.fillRect(x, y + c - lift - 1, c, front ? lift * 0.3 : lift + 1);
    }
    tile(ctx, x, y - lift, c, glaze);
    lamp(ctx, x, y - lift, c, light, row === 0);
  };

  const win = (ctx: Ctx, f: FinishFrame, b: MosaicEnd) => {
    const c = f.board.w / b.w;
    const ms = f.p * NONOGRAM_FINISH_MS.win;
    const clean = easeInOut(span(ms, 0, 500));
    const up = spring(span(ms, 2_150, 3_050));
    const light = 0.36 * easeInOut(span(ms, 2_300, 3_200));
    const sheen = span(ms, 1_350, 2_150);
    for (let row = 0; row < b.h; row++) {
      for (let col = 0; col < b.w; col++) {
        const at = row * b.w + col;
        const x = f.board.x + col * c;
        const y = f.board.y + row * c;
        if (b.marks[at] !== 1) {
          // The notes go: only the picture is left.
          if (b.marks[at]) {
            ctx.globalAlpha = clean;
            well(ctx, x, y, c);
            ctx.globalAlpha = 1;
          }
          continue;
        }
        // The colour climbs from the foot of the picture to its top.
        const reach = 260 + ((b.h - 1 - row) / Math.max(1, b.h - 1)) * 950 + col * 14;
        const colour = easeInOut(span(ms, reach, reach + 300));
        const glaze = PICTURE[Math.min(3, Math.floor((row * 4) / b.h))]!;
        if (colour < 1) raised(ctx, b, x, y, c, row, col, GREEN, up, 0);
        if (colour > 0) {
          ctx.globalAlpha = colour;
          raised(ctx, b, x, y, c, row, col, glaze, up, light);
          ctx.globalAlpha = 1;
        }
        const bar = -0.35 + 1.45 * sheen + (0.34 * col) / Math.max(1, b.w - 1);
        if (sheen > 0 && sheen < 1 && bar > 0.05 && bar < 0.93) {
          ctx.fillStyle = `rgb(255 246 220 / ${0.62 * Math.min(1, sheen * 6, (1 - sheen) * 6)})`; /* design-lint-ignore: game art */
          ctx.beginPath();
          ctx.roundRect(x + c * 0.03, y + bar * c, c * 0.94, Math.max(2, c * 0.055), 2);
          ctx.fill();
        }
      }
    }
    // The last stroke burns brightest while the colour climbs away from it.
    const hot = easeOut(span(ms, 0, 320)) * (1 - easeInOut(span(ms, 1_650, 2_250)));
    if (hot > 0) {
      for (const at of b.last) {
        if (b.marks[at] !== 1) continue;
        const x = f.board.x + ((at % b.w) + 0.5) * c;
        const y = f.board.y + (Math.floor(at / b.w) + 0.42) * c;
        glow(ctx, x, y, c * 0.8, "150 244 255", 0.85 * hot);
      }
    }
  };

  const loss = (ctx: Ctx, f: FinishFrame, b: MosaicEnd) => {
    const c = f.board.w / b.w;
    const ms = f.p * NONOGRAM_FINISH_MS.loss;
    const almost = b.met.size === b.w + b.h - 2;
    const dusk = easeInOut(span(ms, 1_500, 2_700)) * (almost ? 0.62 : 1);
    const up = easeOut(span(ms, 2_050, 3_050));
    const { x: X, y: Y } = f.board;
    ctx.fillStyle = `rgb(24 16 34 / ${0.17 * dusk})`; /* design-lint-ignore: game art */
    ctx.fillRect(0, f.head, f.w, f.h - f.head);
    // The empty beds go to stone.
    ctx.fillStyle = `rgb(62 66 80 / ${0.46 * dusk})`; /* design-lint-ignore: game art */
    ctx.fillRect(X, Y, b.w * c, b.h * c);
    // A shadow rolls down each run of rows that never matched.
    for (let row = 0; row < b.h; row++) {
      if (b.met.has(`r${row}`)) continue;
      let end = row;
      while (end + 1 < b.h && !b.met.has(`r${end + 1}`)) end++;
      const rows = end - row + 1;
      const top = Y + row * c;
      const tall = rows * c;
      const roll = easeInOut(span(ms, 150, 1_250));
      const edge = top + tall * roll;
      ctx.save();
      ctx.beginPath();
      ctx.rect(X, top, b.w * c, tall);
      ctx.clip();
      const shade = ctx.createLinearGradient(0, top, 0, edge + 1);
      shade.addColorStop(0, `rgb(98 74 30 / ${0.5 * (1 - 0.25 * dusk)})`); /* design-lint-ignore: game art */
      shade.addColorStop(1, `rgb(150 120 60 / ${0.2 * (1 - dusk)})`); /* design-lint-ignore: game art */
      ctx.fillStyle = shade;
      ctx.fillRect(X, top, b.w * c, edge - top);
      ctx.fillStyle = `rgb(74 62 30 / ${0.34 * dusk})`; /* design-lint-ignore: game art */
      ctx.fillRect(X, top, b.w * c, tall * 0.56);
      ctx.restore();
      row = end;
    }
    for (let at = 0; at < b.w * b.h; at++) {
      if (b.marks[at] !== 1) continue;
      const row = Math.floor(at / b.w);
      const col = at % b.w;
      const stands = b.met.has(`r${row}`);
      // The rows that matched stand up into the light; a tile in an unfinished row stays down in the shadow.
      if (stands) raised(ctx, b, X + col * c, Y + row * c, c, row, col, GREEN, up, 0.3 * easeInOut(span(ms, 2_200, 3_100)));
      if (stands) {
        ctx.fillStyle = `rgb(14 24 44 / ${0.12 * dusk})`; /* design-lint-ignore: game art */
        ctx.fillRect(X + col * c + 1, Y + row * c + 1 - height(row, col, b.w) * c * up, c - 2, c - 2);
      }
    }
  };

  return (ctx, frame) => {
    const b = board();
    if (!(frame.board.w > 0) || b.w < 1) return;
    (frame.outcome.result === "win" ? win : loss)(ctx, frame, b);
  };
}

const SIDE = ["o", "o", "o", "o", "y", "y", "y", "r", "r", "r"] as const;

/** The performance box: four strips of glazed tiles lock round a deep teal ceramic slab. */
export function MosaicBox() {
  const box = usePerformanceBox();
  const ready = useBoxReady(box);
  return (
    <div className="mob" data-still={box.still ? "" : undefined}>
      <div className="mob-slab">
        <p className="mob-label">Round score</p>
        <strong className="mob-score" data-words={box.score.shown === null ? "" : undefined}>{box.score.text}</strong>
        <ul className="mob-parts" data-count={box.parts.length}>
          {box.parts.map((part) => (
            <li key={part.name}>
              <i aria-hidden="true" />
              <span>
                <em>{part.name}</em>
                <b>{partFigure(part)}</b>
              </span>
            </li>
          ))}
        </ul>
        <p className="mob-line">{box.line}</p>
        <button type="button" className="mob-button" data-ready={ready ? "" : undefined} onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
      {(["top", "left", "right", "foot"] as const).map((place) => (
        <span key={place} aria-hidden="true" className="mob-strip" data-place={place}>
          {SIDE.map((glaze, i) => (
            <i key={i} data-glaze={place === "top" ? "o" : place === "foot" ? "t" : glaze} />
          ))}
        </span>
      ))}
    </div>
  );
}
