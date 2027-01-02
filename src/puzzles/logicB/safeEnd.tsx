/**
 * Safe Cracker's round end (the signed finish and box, Dec 2026; docs/build-dec-2026/). Display only: drawn from the dials
 * as they stand and the clues the player has open, never from the stored code; the box from the stored score.
 */
import { useLayoutEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { partFigure, partIn, useBoxReady } from "./boxParts";
import { easeInOut, easeOut, fillStops, glow, span } from "./draw";
import type { FinishFrame, FinishPainter, ScenePainter } from "./kit";

/** The finish's lengths (ms), as signed. */
export const SAFE_FINISH_MS = { win: 4_000, loss: 3_500 } as const;

type Ctx = CanvasRenderingContext2D;

/** The vault room behind it all: dark steel blue, darker towards the floor. */
export const paintVaultRoom: ScenePainter = (ctx, { w, h, head }) => {
  fillStops(ctx, head, h, [[0, "#293b4a"], [0.12, "#25364a"], [0.52, "#182532"], [0.7, "#121e2a"], [1, "#08101a"]], w); /* design-lint-ignore: game art */
};

/** The door's own layout (px in the vault's box), as safe.css sets it. */
const INSET = 12;
const GAP = 5.3;
const DRUM_TOP = 60;
const DRUM_FOOT = 57;

export interface SafeEnd {
  dials: readonly number[];
  /** Which dials the open clues do not settle where they stand. */
  loose: readonly boolean[];
  /** The clue card's top and the vault's top and height, in the board's own px, with the board's width. */
  cardTop: number;
  top: number;
  h: number;
  w: number;
}

function star(ctx: Ctx, x: number, y: number, rx: number, ry: number, alpha: number): void {
  if (alpha <= 0 || rx <= 0) return;
  ctx.fillStyle = `rgb(255 252 226 / ${alpha})`; /* design-lint-ignore: game art */
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const q = i % 2 ? 0.13 : 1;
    ctx.lineTo(x + Math.cos(a) * (i % 2 ? Math.min(rx, ry) : rx) * q, y + Math.sin(a) * (i % 2 ? Math.min(rx, ry) : ry) * q);
  }
  ctx.closePath();
  ctx.fill();
}

const BRASS = [[0, "#7c6743"], [0.05, "#836e47"], [0.25, "#d6b26c"], [0.5, "#fdeebb"], [0.52, "#fbecb8"], [0.73, "#d4b26d"], [0.93, "#5f4a24"], [1, "#30261a"]] as const; /* design-lint-ignore: game art */
const STEEL = [[0, "#243848"], [0.05, "#506877"], [0.1, "#7c98a6"], [0.21, "#cbecf7"], [0.36, "#f1fcfd"], [0.47, "#bbd0d7"], [0.57, "#6991a3"], [0.67, "#436478"], [0.78, "#253b4f"], [0.88, "#5d7d90"], [0.97, "#8cb2c3"], [1, "#6d8ea0"]] as const; /* design-lint-ignore: game art */
const BAR = [[0, "#31495c"], [0.16, "#7e99ab"], [0.42, "#e6f2f8"], [0.62, "#8ba6b8"], [1, "#263b4d"]] as const; /* design-lint-ignore: game art */

function column(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, stops: readonly (readonly [number, string])[]): void {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** A dial's brass, with the same cut corners as the one on the board (safe.css .sf-drum). */
function drum(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  column(ctx, x, y, w, h, 5, BRASS);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "rgb(212 192 168 / 0.68)"; /* design-lint-ignore: game art */
  ctx.beginPath();
  ctx.moveTo(x + 0.6, y + h * 0.7);
  ctx.lineTo(x + 0.6, y + 6.6);
  ctx.lineTo(x + 6.6, y + 0.6);
  ctx.lineTo(x + w - 3, y + 0.6);
  ctx.stroke();
  ctx.strokeStyle = "rgb(44 30 10 / 0.42)"; /* design-lint-ignore: game art */
  ctx.beginPath();
  ctx.moveTo(x + w - 6.5, y + h - 0.6);
  ctx.lineTo(x + w - 0.6, y + h - 6.5);
  ctx.stroke();
}

let font = "";
function doorFont(): string {
  font ||= getComputedStyle(document.body).getPropertyValue("--jz-font").trim() || getComputedStyle(document.body).fontFamily;
  return font;
}

/** The door's face in its own px, for the swing. */
function paintDoor(ctx: Ctx, w: number, h: number, dials: readonly number[], turn: number, wheel: number): void {
  column(ctx, 2, 3, w - 4, h - 6, 3, [[0, "#637886"], [0.3, "#566a78"], [0.55, "#3b4c59"], [1, "#222e36"]]); /* design-lint-ignore: game art */
  const n = dials.length;
  const dw = (w - 2 * INSET - (n - 1) * GAP) / n;
  const dh = h - DRUM_TOP - DRUM_FOOT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  dials.forEach((digit, i) => {
    const x = INSET + i * (dw + GAP);
    drum(ctx, x, DRUM_TOP, dw, dh);
    // The numbers sink away behind the wheel.
    ctx.fillStyle = `rgb(14 27 51 / ${1 - wheel})`; /* design-lint-ignore: game art */
    ctx.font = `800 ${n > 4 ? 30 : 36}px ${doorFont()}`;
    ctx.fillText(String(digit), x + dw / 2, DRUM_TOP + dh / 2);
    ctx.strokeStyle = "#ffcf5e"; /* design-lint-ignore: game art */
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (const [y, d] of [[40, 1], [h - 40, -1]] as const) {
      ctx.moveTo(x + dw / 2 - 9.6, y + 4 * d);
      ctx.lineTo(x + dw / 2, y - 4 * d);
      ctx.lineTo(x + dw / 2 + 9.6, y + 4 * d);
    }
    ctx.stroke();
  });
  if (wheel <= 0) return;
  // The handle wheel, spun as the bolts let go.
  const r = h * 0.3 * (0.86 + 0.14 * wheel);
  ctx.save();
  ctx.globalAlpha = wheel;
  ctx.translate(w / 2, h / 2);
  const face = ctx.createLinearGradient(0, -r, 0, r);
  for (const [at, colour] of [[0, "#bfe6f4"], [0.3, "#f7fdfd"], [0.45, "#cfdde4"], [0.62, "#5f8da3"], [1, "#2a4c64"]] as const) face.addColorStop(at, colour); /* design-lint-ignore: game art */
  ctx.fillStyle = face;
  ctx.strokeStyle = "#e8f6fb"; /* design-lint-ignore: game art */
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(turn);
  ctx.strokeStyle = "#101c30"; /* design-lint-ignore: game art */
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.lineWidth = i ? 5 : 11;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
    ctx.stroke();
  }
  ctx.fillStyle = "#1a2536"; /* design-lint-ignore: game art */
  ctx.strokeStyle = "#e2a452"; /* design-lint-ignore: game art */
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Behind the door: five lamps over a row of gold bars. */
function paintGold(ctx: Ctx, w: number, h: number, ms: number): void {
  const [x0, y0, x1, y1] = [8, 12, w - 14, h - 14];
  // The frame's own steel first, over the numbers and arrows that swung away.
  column(ctx, 6, 5, w - 12, h - 10, 5, [[0, "#506473"], [0.28, "#32414f"], [0.49, "#1f2c36"], [0.95, "#3f505f"], [1, "#445564"]]); /* design-lint-ignore: game art */
  ctx.fillStyle = "#121317"; /* design-lint-ignore: game art */
  ctx.beginPath();
  ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 4);
  ctx.fill();
  ctx.save();
  ctx.clip();
  const barTop = y1 - 37;
  const step = (w * 53.4) / 380;
  const at = (i: number) => (w * 108.5) / 380 + i * step;
  const lit = easeOut(span(ms, 1_700, 2_700));
  for (let i = 0; i < 5; i++) {
    const on = lit * easeOut(span(ms, 1_700 + i * 110, 2_500 + i * 110));
    const cone = ctx.createLinearGradient(0, y0, 0, barTop);
    const tone = ["206 178 112", "222 188 108", "226 192 112", "216 184 114", "204 178 120"][i];
    cone.addColorStop(0, `rgb(${tone} / ${0.9 * on})`);
    cone.addColorStop(0.6, `rgb(${tone} / ${0.56 * on})`);
    cone.addColorStop(1, `rgb(${tone} / ${0.16 * on})`);
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(at(i) - 4, y0);
    ctx.lineTo(at(i) + 4, y0);
    ctx.lineTo(at(i) + 26, barTop);
    ctx.lineTo(at(i) - 26, barTop);
    ctx.fill();
  }
  glow(ctx, w * 0.5, h * 0.5, w * 0.42, "240 200 92", 0.7 * lit);
  glow(ctx, w * 0.5, h * 0.5, w * 0.27, "244 202 88", 0.6 * lit);
  for (let i = -1; i < 5; i++) {
    const x = at(i) - step / 2 + 1;
    const heat = [0.5, 0.78, 1, 0.8, 0.36, 0.02][i + 1]!;
    const g = ctx.createLinearGradient(x, barTop, x + step * 0.7, barTop + 27);
    const mix = (a: number, b: number) => Math.round(a + (b - a) * heat);
    g.addColorStop(0, `rgb(${mix(196, 255)} ${mix(118, 236)} ${mix(48, 168)})`);
    g.addColorStop(0.55, `rgb(${mix(222, 255)} ${mix(148, 246)} ${mix(72, 196)})`);
    g.addColorStop(1, `rgb(${mix(138, 236)} ${mix(68, 190)} ${mix(20, 100)})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x, barTop, step - 2, 27, 2.5);
    ctx.fill();
    ctx.strokeStyle = "rgb(120 66 20 / 0.8)"; /* design-lint-ignore: game art */
    ctx.lineWidth = 0.9;
    ctx.stroke();
    if (i < 0) continue;
    const on = easeOut(span(ms, 2_500 + i * 130, 3_050 + i * 130));
    glow(ctx, at(i), barTop + 12, 26, "255 236 160", 0.7 * on);
    star(ctx, at(i), barTop + 12, 14, 14, on);
  }
  ctx.restore();
  // The frame's two screws on this side, over its steel.
  for (const y of [10, h - 10.4]) {
    const head = ctx.createLinearGradient(w - 11, y - 3, w - 9, y + 3);
    head.addColorStop(0, "#f2f3f5"); /* design-lint-ignore: game art */
    head.addColorStop(1, "#8f929e"); /* design-lint-ignore: game art */
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.arc(w - 10, y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1b2836"; /* design-lint-ignore: game art */
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w - 11.7, y + 1.2);
    ctx.lineTo(w - 8.3, y - 1.2);
    ctx.stroke();
  }
}

export function safeFinish(safe: () => SafeEnd | null): FinishPainter {
  return (ctx, f: FinishFrame) => {
    const s = safe();
    if (!s || !(f.board.w > 0) || !(s.w > 0)) return;
    const win = f.outcome.result === "win";
    const ms = f.p * (win ? SAFE_FINISH_MS.win : SAFE_FINISH_MS.loss);
    const k = f.board.w / s.w;
    const { w, h } = s;
    // The button goes down with the light.
    const foot = f.board.y + (s.top + h) * k + 2;
    ctx.fillStyle = `rgb(2 8 33 / ${0.63 * easeOut(span(ms, 0, 500))})`; /* design-lint-ignore: game art */
    ctx.fillRect(0, foot, f.w, f.h - foot);
    ctx.save();
    ctx.translate(f.board.x, f.board.y);
    ctx.scale(k, k);
    if (!win) {
      const almost = s.loose.filter(Boolean).length === 1;
      const dim = easeInOut(span(ms, 1_500, 2_700)) * (almost ? 0.62 : 1);
      ctx.save();
      ctx.translate(0, s.top);
      const n = s.dials.length;
      const dw = (w - 2 * INSET - (n - 1) * GAP) / n;
      const dh = h - DRUM_TOP - DRUM_FOOT;
      const mid = DRUM_TOP + dh / 2;
      ctx.fillStyle = `rgb(16 25 44 / ${0.36 * dim})`; /* design-lint-ignore: game art */
      ctx.fillRect(0, 0, w, h);
      s.dials.forEach((digit, i) => {
        const x = INSET + i * (dw + GAP);
        if (!s.loose[i]) {
          // A set dial: its number sinks into the brass as its lamp fades, a little light left at its middle.
          if (dim <= 0) return;
          drum(ctx, x, DRUM_TOP, dw, dh);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `800 ${n > 4 ? 30 : 36}px ${doorFont()}`;
          ctx.fillStyle = `rgb(14 27 51 / ${1 - 0.5 * dim})`; /* design-lint-ignore: game art */
          ctx.fillText(String(digit), x + dw / 2, mid);
          const lamp = ctx.createRadialGradient(x + dw / 2, mid, 0, x + dw / 2, mid, Math.hypot(dw, dh) / 2);
          lamp.addColorStop(0, `rgb(16 25 44 / ${0.12 * dim})`); /* design-lint-ignore: game art */
          lamp.addColorStop(1, `rgb(16 25 44 / ${0.4 * dim})`); /* design-lint-ignore: game art */
          ctx.fillStyle = lamp;
          ctx.beginPath();
          ctx.roundRect(x, DRUM_TOP, dw, dh, 5);
          ctx.fill();
          return;
        }
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, DRUM_TOP, dw, dh, 5);
        ctx.clip();
        const down = easeInOut(span(ms, 60 + i * 70, 560 + i * 70));
        column(ctx, x, DRUM_TOP - dh * (1 - down), dw, dh, 0, STEEL);
        ctx.fillStyle = `rgb(16 25 44 / ${0.24 * dim})`; /* design-lint-ignore: game art */
        ctx.fillRect(x, DRUM_TOP, dw, dh);
        // Two bolts slide in from the edges and lock across it.
        const lock = easeInOut(span(ms, 560 + i * 70, 1_750 + i * 70));
        for (const y of [-16 + (dh * 0.345 + 8) * lock, dh + (dh * -0.355 - 8) * lock]) column(ctx, x + 1.5, DRUM_TOP + y, dw - 3, 16, 3, BAR);
        ctx.restore();
        // Cold light catches the steel as it shuts.
        glow(ctx, x + dw / 2, mid + dh * 0.04, dh * 0.42, "214 244 250", 0.5 * Math.sin(Math.PI * span(ms, 450 + i * 70, 1_900 + i * 70)));
      });
      ctx.restore();
      ctx.fillStyle = `rgb(46 52 66 / ${0.35 * dim})`; /* design-lint-ignore: game art */
      ctx.fillRect(0, s.cardTop, w, s.top - s.cardTop - 14);
      ctx.restore();
      return;
    }
    ctx.translate(0, s.top);
    // The bolts draw back.
    const bolts = easeOut(span(ms, 0, 420)) * (1 - easeInOut(span(ms, 1_250, 1_650)));
    // Light escapes under the door.
    const beam = easeOut(span(ms, 120, 900)) * (1 - span(ms, 1_700, 2_100));
    const swing = easeInOut(span(ms, 1_500, 3_000));
    if (swing > 0) {
      paintGold(ctx, w, h, ms);
      const doorW = w - 14;
      const recoil = Math.sin(Math.PI * span(ms, 2_690, 3_000));
      const share = 1 - swing * (1 - 58 / doorW) + 0.035 * recoil;
      ctx.save();
      ctx.translate(6, 0);
      ctx.scale(share, 1);
      paintDoor(ctx, doorW, h, s.dials, 1.2 + easeInOut(span(ms, 1_050, 2_600)) * 7.4, 1);
      ctx.restore();
      ctx.fillStyle = "rgb(190 222 234 / 0.8)"; /* design-lint-ignore: game art */
      ctx.fillRect(6 + doorW * share - 1, 4, 1.4, h - 8);
    } else {
      const wheel = easeOut(span(ms, 1_050, 1_450));
      if (wheel > 0) {
        ctx.save();
        ctx.translate(6, 0);
        ctx.globalAlpha = wheel;
        paintDoor(ctx, w - 14, h, s.dials, 1.2 + easeInOut(span(ms, 1_050, 2_600)) * 7.4, wheel);
        ctx.restore();
      }
    }
    if (bolts > 0) {
      const y = DRUM_TOP + (h - DRUM_TOP - DRUM_FOOT) / 2 - 14;
      for (const [x, d] of [[3, -1], [w - 16, 1]] as const) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, bolts * 2);
        column(ctx, x + d * 10 * (1 - bolts), y, 13, 28, 3, BAR);
        ctx.restore();
      }
    }
    if (beam > 0) {
      ctx.save();
      ctx.globalAlpha = beam;
      const y = h - 23;
      const reach = 0.25 + 0.75 * easeOut(span(ms, 120, 900));
      ctx.save();
      glow(ctx, w / 2, y, w * 0.45 * reach, "255 226 150", 0.62, h * 0.24);
      ctx.restore();
      const bar = ctx.createLinearGradient(0, y - 5, 0, y + 5);
      for (const [at, colour] of [[0, "#d98a3c"], [0.35, "#ffd58c"], [0.55, "#fffaea"], [0.8, "#ffe19a"], [1, "#d9a24c"]] as const) bar.addColorStop(at, colour); /* design-lint-ignore: game art */
      ctx.fillStyle = bar;
      const bw = (w - 18) * reach;
      ctx.beginPath();
      ctx.roundRect(w / 2 - bw / 2, y - 4.6, bw, 9.4, 2);
      ctx.fill();
      glow(ctx, w / 2, y, 32, "255 250 214", 0.95);
      star(ctx, w / 2, y, 15, 27, 1);
      ctx.restore();
    }
    ctx.restore();
  };
}

/** The performance box: the lock's own brass record, bared as the bolts draw back and the steel shutters part. */
export function LockPlateBox() {
  const box = usePerformanceBox();
  const ready = useBoxReady(box);
  const [open, setOpen] = useState(box.still);
  useLayoutEffect(() => {
    if (box.still) {
      setOpen(true);
      return;
    }
    const id = window.setTimeout(() => setOpen(true), 40);
    return () => window.clearTimeout(id);
  }, [box.still]);
  return (
    <div className="sfp" data-still={box.still ? "" : undefined} data-open={open ? "" : undefined} data-ready={ready ? "" : undefined} data-parts={box.parts.length}>
      <div className="sfp-plate">
        {(["tl", "tr", "bl", "br"] as const).map((c) => (
          <i key={c} aria-hidden="true" className="sfp-screw" data-corner={c} />
        ))}
        <p className="sfp-score" data-words={box.score.shown === null ? "" : undefined}>
          <strong>{box.score.text}</strong>
        </p>
        <ul className="sfp-dials">
          {box.parts.map((p) => (
            <li key={p.name} data-in={partIn(p) || box.still ? "" : undefined}>
              <b data-fact={p.value === null && p.text ? "" : undefined}>
                <i>{partFigure(p)}</i>
              </b>
              <span>{p.name}</span>
            </li>
          ))}
        </ul>
        <p className="sfp-line" data-in={ready ? "" : undefined}>
          {box.line}
        </p>
        <button type="button" className="sfp-button" data-in={ready ? "" : undefined} onClick={box.button.onPress}>
          {box.button.label}
        </button>
        <i aria-hidden="true" className="sfp-shutter" />
        <i aria-hidden="true" className="sfp-shutter" data-right="" />
      </div>
      {[0, 1, 2].flatMap((i) =>
        (["l", "r"] as const).map((side) => (
          <i key={`${side}${i}`} aria-hidden="true" className="sfp-bolt" data-side={side} style={{ top: 78 + i * 62 }}>
            <i />
          </i>
        )),
      )}
    </div>
  );
}
