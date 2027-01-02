/**
 * Minefield's round end (the signed finish and box, Dec 2026; docs/build-dec-2026/). Display only: the finish is drawn over
 * the board as the run left it, the box from the stored score.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { MINES_BOOM, MINES_FLAG, MINES_HIDDEN, MINES_OPEN, minesSafeFor, type MinesState } from "@/lib/arcade/minesweeper";
import { paintMinesCover, paintMinesFlag, paintMinesMine, paintMinesNumber } from "@/lib/arcade/minesweeper.renderer";
import { minesViewCellRect, type MinesViewGeo } from "@/lib/arcade/minesweeperView";

import { partFigure, useBoxReady } from "./boxParts";
import { easeInOut, easeOut, glow, span } from "./draw";
import type { FinishFrame, FinishPainter } from "./kit";

/** The finish's lengths (ms), as signed. */
export const MINEFIELD_FINISH_MS = { win: 3_800, loss: 3_200 } as const;

type Ctx = CanvasRenderingContext2D;
const RING = 1.23;

function sparkle(ctx: Ctx, x: number, y: number, r: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.fillStyle = `rgb(255 250 226 / ${alpha})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const q = i % 2 ? r * 0.16 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fill();
}

/** A found mine's glint: a fine gold ring round its flag, and a star on the cloth. */
function glint(ctx: Ctx, r: { x: number; y: number; w: number; h: number }, ring: number, star: number, size = 0.41): void {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const u = Math.min(r.w, r.h * 1.12);
  if (ring > 0) {
    ctx.strokeStyle = `rgb(250 214 106 / ${ring})`;
    ctx.lineWidth = u * 0.036;
    ctx.beginPath();
    ctx.arc(cx, cy, u * size, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (star > 0) {
    // The light falls across the cloth from the star and is gone before its far edge, so the flag stays red.
    glow(ctx, cx - u * 0.17, cy - u * 0.13, u * 0.44, "255 232 180", star * 0.75);
    sparkle(ctx, cx - u * 0.17, cy - u * 0.13, u * 0.21, star);
  }
}

/** The finish for the run on screen: the stage hands over its ended state and the board's place in the world. */
export function minesFinish(state: () => MinesState | null, geo: () => MinesViewGeo): FinishPainter {
  const middle = (cell: number, v: MinesViewGeo) => {
    const r = minesViewCellRect(cell, v);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  };
  /** Every mine not already hit, nearest the last square opened first. */
  const found = (s: MinesState, v: MinesViewGeo) => {
    const from = middle(s.lastOpen >= 0 ? s.lastOpen : 0, v);
    return Array.from({ length: v.cells }, (_, cell) => cell)
      .filter((cell) => s.mines[cell] && s.open[cell] !== MINES_BOOM)
      .map((cell) => ({ cell, d: Math.hypot(middle(cell, v).x - from.x, middle(cell, v).y - from.y) }))
      .sort((a, b) => a.d - b.d || a.cell - b.cell);
  };

  const win = (ctx: Ctx, f: FinishFrame, s: MinesState, v: MinesViewGeo) => {
    const ms = f.p * MINEFIELD_FINISH_MS.win;
    const w = v.cellW;
    const lift = easeInOut(span(ms, 1_500, 2_300));
    // The ground and the field brighten a little as the radar comes up.
    ctx.fillStyle = `rgb(150 170 190 / ${0.13 * lift})`;
    ctx.fillRect(0, 0, v.worldW, v.boardY + v.boardH + 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(v.boardX, v.boardY, v.boardW, v.boardH);
    ctx.clip();
    // The last cover's lift: a pulse and its rings out from the square.
    const last = middle(s.lastOpen >= 0 ? s.lastOpen : 0, v);
    const pulse = easeOut(span(ms, 80, 420)) * (1 - easeInOut(span(ms, 1_500, 2_050)));
    glow(ctx, last.x, last.y, w * (0.65 + 0.8 * pulse), "64 214 190", 0.62 * pulse);
    // The radar: its rings from the field's left edge, then the beam round once, its last quarter over the top right.
    const base = middle(Math.floor(v.rows * 0.64) * v.cols, v);
    const rings = easeInOut(span(ms, 1_350, 2_050));
    ctx.lineWidth = w * 0.028;
    for (let i = 1; i <= Math.ceil(v.rows / RING) + 1; i++) {
      const shown = easeOut(span(ms, 1_350 + i * 40, 1_800 + i * 40));
      if (shown <= 0) continue;
      ctx.strokeStyle = `rgb(136 206 200 / ${0.5 * rings * shown})`;
      ctx.beginPath();
      ctx.arc(base.x, base.y, w * RING * i, 0, Math.PI * 2);
      ctx.stroke();
    }
    const beamOn = easeInOut(span(ms, 1_500, 1_900));
    const lead = (-30 - 300 * (1 - easeOut(span(ms, 1_500, 3_300)))) * (Math.PI / 180);
    if (beamOn > 0) {
      const reach = Math.hypot(v.worldW, v.worldH);
      const beam = ctx.createConicGradient(lead - Math.PI / 2, base.x, base.y);
      beam.addColorStop(0, "rgb(52 196 160 / 0)");
      beam.addColorStop(0.06, `rgb(52 196 160 / ${0.06 * beamOn})`);
      beam.addColorStop(0.25, `rgb(52 196 160 / ${0.74 * beamOn})`);
      beam.addColorStop(0.2502, "rgb(52 196 160 / 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.arc(base.x, base.y, reach, lead - Math.PI / 2, lead);
      ctx.closePath();
      ctx.fill();
    }
    // The numbers stay as bright under the beam as beside it.
    if (beamOn > 0) {
      for (let cell = 0; cell < v.cells; cell++) {
        const r = minesViewCellRect(cell, v);
        if (s.open[cell] === MINES_OPEN) paintMinesNumber(ctx, s.nums[cell]!, r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h * 1.2));
      }
    }
    const mines = found(s, v);
    const step = Math.min(95, 850 / Math.max(1, mines.length));
    mines.forEach(({ cell }, i) => {
      const r = minesViewCellRect(cell, v);
      const at = 260 + i * step;
      const shown = easeOut(span(ms, at, at + 260));
      const flagged = s.open[cell] === MINES_FLAG;
      // A mine left unflagged takes its flag as the sweep finds it.
      if (flagged || shown > 0 || lift > 0) {
        paintMinesCover(ctx, r.x, r.y, r.w, r.h);
        paintMinesFlag(ctx, r.x, r.y, r.w, flagged ? 1 : shown, r.h, false, flagged ? 0 : -r.h * 0.25 * (1 - shown));
      }
      const gone = easeInOut(span(ms, 1_550, 2_100));
      const angle = Math.atan2(r.y + r.h / 2 - base.y, r.x + r.w / 2 - base.x);
      const behind = (((lead - angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const passed = beamOn * Math.max(0, 1 - behind / 0.9) * (1 - easeInOut(span(ms, 3_100, 3_600)));
      if (passed > 0) {
        ctx.fillStyle = `rgb(255 255 255 / ${0.26 * passed})`;
        ctx.fillRect(r.x + r.w * 0.05, r.y + r.w * 0.05, r.w * 0.9, r.h - r.w * 0.1);
      }
      // Found: the flags keep a soft light of their own as the radar comes up.
      glow(ctx, r.x + r.w / 2, r.y + r.h / 2, r.w * 0.42, "255 236 232", 0.4 * lift);
      glint(ctx, r, Math.max(shown * (1 - gone), passed * 0.9), Math.max(shown * (1 - gone), passed));
    });
    // The pulse's rings run out over everything beside it.
    for (let i = 0; i < 3; i++) {
      const r = w * (0.49 + 0.74 * easeOut(span(ms, 80 + i * 150, 1_050 + i * 260)) * i);
      ctx.strokeStyle = `rgb(120 232 218 / ${0.85 * pulse * easeOut(span(ms, 80 + i * 150, 420 + i * 150))})`;
      ctx.lineWidth = w * 0.036;
      ctx.beginPath();
      ctx.arc(last.x, last.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  const loss = (ctx: Ctx, f: FinishFrame, s: MinesState, v: MinesViewGeo) => {
    const ms = f.p * MINEFIELD_FINISH_MS.loss;
    const w = v.cellW;
    const cool = easeInOut(span(ms, 150, 900));
    const almost = minesSafeFor(s.rev) === s.revealed + 1;
    const dim = easeInOut(span(ms, almost ? 2_250 : 1_500, 2_700));
    for (let cell = 0; cell < v.cells; cell++) {
      const at = s.open[cell];
      const safe = !s.mines[cell];
      if (!safe || (at !== MINES_HIDDEN && at !== MINES_FLAG)) continue;
      // A safe square never opened settles into shadow, a wrong flag fading with it.
      const r = minesViewCellRect(cell, v);
      ctx.fillStyle = `rgb(${124 - 32 * dim} ${132 - 22 * dim} ${148 - 14 * dim} / ${0.86 * cool})`;
      ctx.beginPath();
      ctx.roundRect(r.x + w * 0.03, r.y + w * 0.03, r.w - w * 0.06, r.h - w * 0.06, w * 0.1);
      ctx.fill();
      ctx.fillStyle = `rgb(232 238 246 / ${0.85 * cool})`;
      ctx.fillRect(r.x + w * 0.14, r.y + w * 0.09, r.w - w * 0.28, w * 0.032);
    }
    const mines = found(s, v);
    const step = Math.min(80, 700 / Math.max(1, mines.length));
    mines.forEach(({ cell }, i) => {
      const r = minesViewCellRect(cell, v);
      const at = 200 + i * step;
      const shown = easeOut(span(ms, at, at + 260));
      if (shown <= 0) return;
      if (s.open[cell] !== MINES_FLAG) {
        // A mine nobody marked: the iron shows through its cover.
        ctx.save();
        ctx.globalAlpha = shown;
        paintMinesMine(ctx, r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) * (0.75 + 0.2 * shown));
        ctx.restore();
      }
      glint(ctx, r, shown * (0.95 - 0.15 * dim), shown * (1 - dim), 0.41 - 0.075 * dim);
    });
    ctx.fillStyle = `rgb(24 16 34 / ${0.15 * dim})`;
    ctx.fillRect(-v.worldW, 0, v.worldW * 3, v.worldH * 2);
  };

  return (ctx, frame) => {
    const s = state();
    const v = geo();
    if (!s || !(frame.board.w > 0)) return;
    ctx.save();
    ctx.translate(frame.board.x, frame.board.y);
    ctx.scale(frame.board.w / v.worldW, frame.board.h / v.worldH);
    (frame.outcome.result === "win" ? win : loss)(ctx, frame, s, v);
    ctx.restore();
  };
}

/** The performance box: the sweep detector, its beam picking out each part of the score as it comes round. */
export function DetectorBox() {
  const box = usePerformanceBox();
  const ready = useBoxReady(box);
  return (
    <div className="msb" data-still={box.still ? "" : undefined}>
      <i className="msb-steel" aria-hidden="true" />
      <i className="msb-ticks" aria-hidden="true" />
      <div className="msb-glass">
        <i className="msb-grid" aria-hidden="true" />
        <i className="msb-beam" aria-hidden="true" />
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className="msb-blip" data-n={i} aria-hidden="true" />
        ))}
        <div className="msb-words">
          <p className="msb-label">Round score</p>
          <strong className="msb-score" data-words={box.score.shown === null ? "" : undefined}>{box.score.text}</strong>
          <ul className="msb-parts" data-count={box.parts.length}>
            {box.parts.map((part) => (
              <li key={part.name}>
                <i aria-hidden="true" />
                <span>{part.name}</span>
                <b>{partFigure(part)}</b>
              </li>
            ))}
          </ul>
          <p className="msb-line">{box.line}</p>
        </div>
      </div>
      <button type="button" className="msb-button" data-ready={ready ? "" : undefined} onClick={box.button.onPress}>
        {box.button.label}
      </button>
    </div>
  );
}
