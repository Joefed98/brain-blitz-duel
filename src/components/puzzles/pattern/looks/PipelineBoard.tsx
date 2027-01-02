/**
 * Pipeline's board from pipesRev 6 (the December 2026 looks build): one canvas under a grid of plain buttons. Steel pipes
 * on dark plates; the water runs from the red valve through glass, its front moving across each pipe as its layer fills.
 * It draws what the log run to this moment says (lib/duel/pipesValve.ts) and writes nothing. The loop runs only while
 * something moves.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, type MouseEvent as ReactMouseEvent } from "react";

import { arenaFrame, cancelArenaFrame, canvasRatio } from "@/lib/battery";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { pipeStep } from "@/lib/duel/pipesValve";
import { rotateMask } from "@/lib/duel/logic";
import { ARMS, DIR, drawGrilleFill, drawPlates, drawValve, PAD, pipeSprites, waterRun, type PipeSprites } from "./pipelineArt";

export interface PipelineFinish {
  kind: "win" | "loss";
  /** 0 to 1 at a moment. */
  progress: (now: number) => number;
}
export interface PipelineFlow {
  /** How far the water's front is through the pipes it is entering, 0 to 1. */
  front: number;
  /** How far a drain has run, 0 to 1; null while nothing drains. */
  drain: number | null;
  /** pipesRev 7: 0 to 1 over the last seconds before the valve opens by itself. */
  stir?: number;
}
export interface PipelineBoardProps {
  sides: readonly number[];
  source: number;
  cols: number;
  rows: number;
  wet: ReadonlySet<number>;
  front?: ReadonlySet<number> | undefined;
  spilled?: readonly number[] | undefined;
  /** Read once a frame; it must not depend on a render. */
  flow?: (() => PipelineFlow) | undefined;
  /** The water is on or draining, so the picture moves. */
  moving?: boolean | undefined;
  onTurn?: ((cell: number, dir: 1 | -1) => void) | undefined;
  finish?: PipelineFinish | null | undefined;
  /** The reveal's marks. */
  wrong?: ReadonlySet<number> | undefined;
  untouched?: ReadonlySet<number> | undefined;
  /** Per tile, its open ends (the reveal's leaks). */
  leaks?: readonly number[] | undefined;
}

const TURN_MS = 170;
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** Rises from 0 at `a` to 1 at `b`, falls back to `rest` by `c`. */
const swell = (t: number, a: number, b: number, c: number, rest = 0) => (t <= a ? 0 : t < b ? (t - a) / (b - a) : t < c ? 1 - ((1 - rest) * (t - b)) / (c - b) : rest);
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Layers from the source through joined pipes. */
function layers(sides: readonly number[], source: number, cols: number, rows: number): Map<number, number> {
  const at = new Map([[source, 0]]);
  for (const [cell, d] of at)
    for (const bit of ARMS) {
      if (!(sides[cell]! & bit)) continue;
      const to = pipeStep(cell, bit, cols, rows);
      if (to >= 0 && sides[to]! & rotateMask(bit, 2) && !at.has(to)) at.set(to, d + 1);
    }
  return at;
}
const openArms = (cell: number, sides: readonly number[], cols: number, rows: number) =>
  ARMS.filter((bit) => {
    if (!(sides[cell]! & bit)) return false;
    const to = pipeStep(cell, bit, cols, rows);
    return to < 0 || !(sides[to]! & rotateMask(bit, 2));
  });

/** Moving light for the water: a small picture that repeats, drawn once. */
let shimmer: HTMLCanvasElement | null = null;
function shimmerTile(): HTMLCanvasElement {
  if (shimmer) return shimmer;
  const n = 128, c = (shimmer = document.createElement("canvas"));
  c.width = c.height = n;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const img = ctx.createImageData(n, n);
  const lattice = (x: number, y: number, per: number) => {
    const v = Math.sin((((x % per) + per) % per) * 91.7 + (((y % per) + per) % per) * 47.3) * 9173.31;
    return v - Math.floor(v);
  };
  const soft = (x: number, y: number, per: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (lattice(xi, yi, per) * (1 - a) + lattice(xi + 1, yi, per) * a) * (1 - b) + (lattice(xi, yi + 1, per) * (1 - a) + lattice(xi + 1, yi + 1, per) * a) * b;
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const warp = soft((x / n) * 5, (y / n) * 5, 5) * 1.4;
      const v = Math.max(0, 1 - Math.abs(soft((x / n) * 6 + warp, (y / n) * 6 + warp, 6) - 0.5) * 9);
      const at = (y * n + x) * 4;
      img.data[at] = 205;
      img.data[at + 1] = 250;
      img.data[at + 2] = 255;
      img.data[at + 3] = 200 * v * v;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

interface Turning {
  from: number;
  quarter: number;
  at: number;
}

/** Everything a frame needs, kept outside React. */
class Painter {
  props!: PipelineBoardProps;
  tile = 0;
  private sprites!: PipeSprites;
  private still = document.createElement("canvas");
  // Turning a pipe changes the pipework twice. The backing plates and
  // fasteners only change when the highlighted cells or tile size change.
  private plates = document.createElement("canvas");
  private plateKey: string | null = null;
  private scratch = document.createElement("canvas");
  private wash = document.createElement("canvas");
  private stillKey = "";
  private depth = new Map<number, number>();
  turning = new Map<number, Turning>();
  /** When the valve was opened, for its turn. */
  opened = -Infinity;
  spilledAt = -Infinity;
  private washAt = 0;
  constructor(readonly canvas: HTMLCanvasElement) {}

  size(width: number): boolean {
    const ratio = canvasRatio();
    const tile = Math.max(8, Math.floor((width * ratio) / this.props.cols));
    // Whole px a cell, so the picture is never stretched: the board stands in the middle of the few px left over.
    const board = this.canvas.parentElement;
    board?.style.setProperty("--pl-w", `${(tile * this.props.cols) / ratio}px`);
    board?.style.setProperty("--pl-h", `${(tile * this.props.rows) / ratio}px`);
    if (tile === this.tile) return false;
    this.tile = tile;
    this.sprites = pipeSprites(tile);
    this.plateKey = null;
    for (const c of [this.canvas, this.still, this.plates]) {
      c.width = tile * this.props.cols;
      c.height = tile * this.props.rows;
    }
    this.scratch.width = this.scratch.height = tile;
    this.wash.width = Math.ceil((tile * this.props.cols) / 2);
    this.wash.height = Math.ceil((tile * this.props.rows) / 2);
    this.stillKey = "";
    return true;
  }

  /** The picture changes by itself after `now`. */
  busy(now: number): boolean {
    const f = this.props.finish;
    return this.turning.size > 0 || Boolean(this.props.moving) || Boolean(f && f.progress(now) < 1) || now - this.opened < 700;
  }

  private at(cell: number): [number, number] {
    return [(cell % this.props.cols) * this.tile, Math.floor(cell / this.props.cols) * this.tile];
  }
  private pipe(ctx: CanvasRenderingContext2D, body: "steel" | "glass" | "wet", cell: number, mask = this.props.sides[cell]!): void {
    const [x, y] = this.at(cell), pad = Math.round(this.tile * PAD);
    ctx.drawImage(this.sprites.whole(body, mask, cell % 3), x - pad, y - pad);
  }
  /** Draws in tiles from a cell's middle. */
  private local(ctx: CanvasRenderingContext2D, cell: number, draw: () => void): void {
    const [x, y] = this.at(cell);
    ctx.save();
    ctx.translate(x + this.tile / 2, y + this.tile / 2);
    ctx.scale(this.tile, this.tile);
    draw();
    ctx.restore();
  }

  private paintStill(draining: boolean): void {
    const { cols, rows, sides, wet, front, source, untouched } = this.props;
    const lit = [...(front ?? [])].join();
    const key = `${sides.join()}|${[...wet].join()}|${lit}|${[...this.turning.keys()].join()}|${draining}|${untouched?.size ?? 0}`;
    if (key === this.stillKey) return;
    this.stillKey = key;
    this.depth = layers(sides, source, cols, rows);
    const ctx = this.still.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, this.still.width, this.still.height);
    if (this.plateKey !== lit) {
      const plates = this.plates.getContext("2d");
      if (plates) {
        plates.clearRect(0, 0, this.plates.width, this.plates.height);
        drawPlates(plates, cols, rows, this.tile, front ?? new Set());
        this.plateKey = lit;
      }
    }
    if (this.plateKey === lit) ctx.drawImage(this.plates, 0, 0);
    else drawPlates(ctx, cols, rows, this.tile, front ?? new Set());
    sides.forEach((_, cell) => {
      if (this.turning.has(cell) || front?.has(cell) || (draining && wet.has(cell))) return;
      ctx.globalAlpha = untouched?.has(cell) ? 0.42 : 1;
      this.pipe(ctx, wet.has(cell) ? "wet" : "steel", cell);
      ctx.globalAlpha = 1;
    });
    const wash = this.wash.getContext("2d");
    if (!wash) return;
    wash.globalCompositeOperation = "source-over";
    wash.clearRect(0, 0, this.wash.width, this.wash.height);
  }

  paint(now: number): void {
    const ctx = this.canvas.getContext("2d");
    if (!ctx || !this.tile) return;
    const { sides, wet, front, source, flow, finish, wrong, leaks, spilled } = this.props;
    const T = this.tile, state = flow?.() ?? { front: 0, drain: null }, drain = state.drain;
    for (const [cell, turn] of this.turning) if (now - turn.at >= TURN_MS) this.turning.delete(cell);
    this.paintStill(drain !== null);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.still, 0, 0);

    for (const [cell, turn] of this.turning) {
      const t = clamp((now - turn.at) / TURN_MS);
      // The coupling reaches the notch just before the end and settles back.
      const eased = 1 + (t - 1) ** 2 * (1.42 * t - 1);
      const [x, y] = this.at(cell), pad = Math.round(T * PAD), side = T + pad * 2;
      ctx.save();
      ctx.translate(x + T / 2, y + T / 2);
      ctx.save();
      ctx.rotate((eased * turn.quarter * Math.PI) / 2);
      ctx.drawImage(this.sprites.whole("steel", turn.from), -side / 2, -side / 2);
      ctx.restore();
      // The light stays where it is as the pipe comes round.
      ctx.globalAlpha = clamp((t - 0.35) / 0.65);
      ctx.rotate(((eased - 1) * turn.quarter * Math.PI) / 2);
      ctx.drawImage(this.sprites.whole("steel", sides[cell]!), -side / 2, -side / 2);
      ctx.restore();
    }

    if (drain !== null)
      for (const cell of wet) {
        this.pipe(ctx, "glass", cell);
        ctx.globalAlpha = clamp(1 - drain * 1.15);
        this.pipe(ctx, "wet", cell);
        ctx.globalAlpha = clamp((drain - 0.82) / 0.18);
        if (ctx.globalAlpha > 0) this.pipe(ctx, "steel", cell);
        ctx.globalAlpha = 1;
      }

    for (const cell of front ?? []) this.paintFront(ctx, cell, state.front);
    if (wet.size && drain === null && !arcadeReducedEffects() && !reducedMotion()) {
      // Held where it is once the water stands still.
      if (this.busy(now)) this.washAt = now;
      this.paintShimmer(ctx, this.washAt);
    }

    const spin = clamp((now - this.opened) / 650), end = finish ? finish.progress(now) : 0;
    const back = finish?.kind === "win" ? clamp((end * 3700 - 1900) / 900) : 0;
    const eased = (t: number) => 1 - (1 - t) ** 3;
    if (finish?.kind === "win") this.paintWin(ctx, end * 3700);
    if (finish?.kind === "loss") this.paintLoss(ctx, end * 3200);
    // About to open by itself: the hub's light builds in quicker and quicker beats, and the wheel trembles.
    const stir = finish ? 0 : (state.stir ?? 0), calm = reducedMotion();
    const beat = stir > 0 ? (0.45 + 0.55 * stir) * (calm ? 1 : 0.55 + 0.45 * Math.sin(stir * (9 + 33 * stir))) : 0;
    if (beat > 0) this.local(ctx, source, () => this.glow(ctx, 0, 0, 1.05, "140,236,255", Math.min(1, beat * 1.15)));
    const tremble = calm ? 0 : Math.sin(now / 21) * 0.03 * stir;
    const rotation = calm ? 0 : eased(spin) * 0.5 + eased(back) + tremble;
    const brightness = Math.max(beat, this.opened > 0 ? swell(now - this.opened, 0, 120, 650) : 0, finish?.kind === "win" ? swell(end * 3700, 1850, 2100, 3200, 0.25) : 0);
    if (!brightness && (rotation === 0 || rotation === 0.5)) {
      const [x, y] = this.at(source);
      ctx.drawImage(this.sprites.valve(rotation), x, y);
    } else {
      this.local(ctx, source, () => drawValve(ctx, rotation, brightness));
    }

    if (drain !== null) this.paintSpill(ctx, spilled ?? [], now);
    leaks?.forEach((arms, cell) => {
      if (arms) this.local(ctx, cell, () => ARMS.forEach((bit) => arms & bit && this.drops(ctx, bit, 0.62, cell)));
    });
    for (const cell of wrong ?? [])
      this.local(ctx, cell, () => {
        ctx.strokeStyle = "#ff5a5f";
        ctx.lineWidth = Math.max(0.03, 3 / T);
        ctx.beginPath();
        ctx.roundRect(-0.47, -0.47, 0.94, 0.94, 0.06);
        ctx.stroke();
      });
  }

  private entries(cell: number): number[] {
    const { sides, wet, cols, rows } = this.props;
    return ARMS.filter((bit) => {
      if (!(sides[cell]! & bit)) return false;
      const to = pipeStep(cell, bit, cols, rows);
      return to >= 0 && wet.has(to) && Boolean(sides[to]! & rotateMask(bit, 2));
    });
  }

  private paintFront(ctx: CanvasRenderingContext2D, cell: number, p: number): void {
    const mask = this.props.sides[cell]!, T = this.tile, [x, y] = this.at(cell), from = this.entries(cell);
    this.pipe(ctx, "glass", cell);
    const s = this.scratch.getContext("2d");
    if (!s) return;
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = "source-over";
    s.clearRect(0, 0, T, T);
    s.save();
    s.scale(T, T);
    s.translate(0.5, 0.5);
    s.fillStyle = s.strokeStyle = "#fff";
    for (const side of from) waterRun(mask, side).fill(s, p);
    s.restore();
    s.globalCompositeOperation = "source-in";
    s.drawImage(this.sprites.body("wet", mask, cell % 3), 0, 0);
    ctx.drawImage(this.scratch, x, y);
    this.local(ctx, cell, () => {
      ctx.strokeStyle = "rgba(248,255,255,.96)";
      ctx.lineWidth = 0.04;
      ctx.lineCap = "round";
      for (const side of from) waterRun(mask, side).heads(ctx, p);
    });
    ctx.drawImage(this.sprites.fittings(mask, false), x, y);
    if (ARMS.filter((b) => mask & b).length === 1) this.local(ctx, cell, () => from.forEach((side) => drawGrilleFill(ctx, side, p)));
  }

  private paintShimmer(ctx: CanvasRenderingContext2D, now: number): void {
    const wash = this.wash.getContext("2d");
    if (!wash) return;
    const { wet, sides, source } = this.props, half = this.tile / 2, w = this.wash.width, h = this.wash.height;
    wash.setTransform(1, 0, 0, 1, 0, 0);
    wash.globalCompositeOperation = "source-over";
    wash.clearRect(0, 0, w, h);
    const inset = half * 0.012;
    for (const cell of wet) {
      if (cell === source) continue;
      const [x, y] = this.at(cell);
      wash.drawImage(this.sprites.body("wet", sides[cell]!, cell % 3), x / 2 + inset, y / 2 + inset, half - inset * 2, half - inset * 2);
    }
    wash.globalCompositeOperation = "source-in";
    const pattern = wash.createPattern(shimmerTile(), "repeat");
    if (!pattern) return;
    const scale = half / 52;
    pattern.setTransform(new DOMMatrix([scale, 0, 0, scale, (now / 46) % (128 * scale), (now / 90) % (128 * scale)]));
    wash.fillStyle = pattern;
    wash.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.15;
    ctx.drawImage(this.wash, 0, 0, w * 2, h * 2);
    ctx.restore();
  }

  /** Drops leaving an open end; `t` 0 to 1 through their fall. */
  private drops(ctx: CanvasRenderingContext2D, bit: number, t: number, seed: number): void {
    const [dx, dy] = DIR[bit]!;
    for (let k = 0; k < 9; k++) {
      const h = Math.abs(Math.sin(seed * 12.9 + k * 78.2 + bit)) % 1, side = (((k * 0.37 + h) % 1) - 0.5) * 2, out = 0.06 + t * (0.18 + 0.34 * h);
      const x = dx * (0.47 + out) + (dx ? 0 : side * (0.1 + t * 0.2)), y = dy * (0.47 + out) + (dy ? 0 : side * (0.1 + t * 0.2)) + t * t * 0.16;
      ctx.fillStyle = `rgba(${k % 3 ? "120,226,255" : "240,254,255"},${0.95 * (1 - t * 0.55)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 0.022 + 0.018 * h, 0.022 + 0.026 * h, 0, 0, 7);
      ctx.fill();
    }
  }
  private glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, inner: string, alpha: number): void {
    if (alpha <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${inner},${alpha})`);
    g.addColorStop(0.45, `rgba(${inner},${alpha * 0.42})`);
    g.addColorStop(1, `rgba(${inner},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  private ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, wide = 0.03): void {
    if (alpha <= 0) return;
    ctx.strokeStyle = `rgba(150,255,232,${alpha})`;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.stroke();
  }

  private paintSpill(ctx: CanvasRenderingContext2D, cells: readonly number[], now: number): void {
    const { sides, cols, rows } = this.props, since = now - this.spilledAt;
    for (const cell of cells)
      this.local(ctx, cell, () => {
        for (const bit of openArms(cell, sides, cols, rows)) {
          const [dx, dy] = DIR[bit]!, x = dx * 0.5, y = dy * 0.5;
          const still = reducedMotion();
          this.glow(ctx, x, y, 0.42, "170,244,255", still ? 0.5 : swell(since, 0, 120, 900, 0.3) * 0.9);
          if (still) this.drops(ctx, bit, 0.5, cell);
          else for (const lag of [0, 260, 520]) if (since > lag && since < lag + 620) this.drops(ctx, bit, (since - lag) / 620, cell + lag);
          this.ring(ctx, x, y, 0.15, 0.85);
        }
      });
  }

  /** The win (3.7 s): the last ends flash, a pulse runs back to the valve, its light ripples over the steel. */
  private paintWin(ctx: CanvasRenderingContext2D, ms: number): void {
    const { sides } = this.props, T = this.tile, deepest = Math.max(1, ...this.depth.values());
    const back = deepest * (1 - clamp((ms - 420) / 1500));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    // The pulse lights each pipe as it passes, and leaves the whole network a little brighter.
    for (const [cell, d] of this.depth) {
      const past = ms < 420 ? 0 : clamp(1 - Math.abs(d - back) / 1.3) * 0.75, kept = ms > 420 && d >= back ? 0.1 : 0;
      const alpha = Math.max(past * (ms < 1950 ? 1 : 0), kept);
      if (alpha <= 0) continue;
      const [x, y] = this.at(cell);
      ctx.globalAlpha = alpha;
      ctx.drawImage(this.sprites.body("wet", sides[cell]!, cell % 3), x, y);
    }
    ctx.globalAlpha = 1;
    // Ripples of light cast across the plates.
    const cast = swell(ms, 500, 1250, 3000);
    if (cast > 0) {
      const w = this.canvas.width, h = this.canvas.height, lanes = Math.max(4, Math.round(h / T));
      ctx.lineCap = "butt";
      for (let k = 0; k < lanes; k++) {
        const y0 = ((k + 0.5) / lanes) * h, lean = Math.sin(k * 2.1) * T * 0.18, run = (ms / 1000) * T * 0.5;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const x = (i / 24) * w, y = y0 + Math.sin(x / (T * 1.15) + k * 1.7 + run / T) * T * 0.17 + lean * (i / 12 - 1);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        for (const [wide, a] of [[0.56, 0.035], [0.34, 0.05], [0.16, 0.06], [0.04, 0.05]] as const) {
          ctx.strokeStyle = `rgba(178,255,240,${a * cast})`;
          ctx.lineWidth = T * wide;
          ctx.stroke();
        }
      }
    }
    for (const [cell, d] of this.depth) {
      const end = ARMS.filter((b) => sides[cell]! & b).length === 1, last = d === deepest;
      if (!end && !last) continue;
      this.local(ctx, cell, () => {
        if (last) {
          this.glow(ctx, 0, 0, 1.02, "214,255,246", swell(ms, 0, 200, 1100) * 0.95);
          this.glow(ctx, 0, 0, 0.86, "120,255,222", swell(ms, 100, 500, 1500, 0.75) * 0.66);
        } else this.glow(ctx, 0, 0, 0.6, "120,255,222", ms > 420 && d >= back ? 0.24 : 0);
        const met = 420 + ((deepest - d) / deepest) * 1500, t = clamp((ms - met) / 620);
        if (t > 0 && t < 1) this.ring(ctx, 0, 0, 0.27 + t * 0.16, 0.95 * (1 - t), 0.026);
      });
    }
    const home = clamp((ms - 1900) / 800);
    if (home > 0 && home < 1) this.local(ctx, this.props.source, () => {
      this.glow(ctx, 0, 0, 0.9, "150,255,236", (1 - home) * 0.6);
      this.ring(ctx, 0, 0, 0.38 + home * 0.24, 1 - home);
    });
    ctx.restore();
  }

  /** Where a loss shows the water stopped: an open end of the wet pipes, else of the joined ones, else the valve. */
  private openJoint(): { cell: number; bit: number } | null {
    const { sides, wet, spilled, source, cols, rows } = this.props;
    const joined = [...this.depth.keys()];
    for (const cells of [spilled ?? [], joined.filter((c) => wet.has(c)), joined]) for (const cell of cells) {
      const bit = openArms(cell, sides, cols, rows)[0];
      if (bit) return { cell, bit };
    }
    const next = joined.find((c) => !wet.has(c));
    const by = next === undefined ? undefined : ARMS.find((bit) => {
      const to = sides[next]! & bit ? pipeStep(next, bit, cols, rows) : -1;
      return to >= 0 && this.depth.get(to)! < this.depth.get(next)!;
    });
    return next !== undefined && by ? { cell: next, bit: by } : { cell: source, bit: ARMS.find((b) => sides[source]! & b) ?? ARMS[0] };
  }

  /** The loss (3.2 s): the supply stands in every joined pipe, the lights go down, the open joint glints, the rest stay dry. */
  private paintLoss(ctx: CanvasRenderingContext2D, ms: number): void {
    const { sides, wet } = this.props, T = this.tile, dim = clamp(ms / 700), joined = new Set(this.depth.keys());
    ctx.save();
    ctx.globalAlpha = clamp(ms / 350);
    for (const cell of joined) if (!wet.has(cell)) this.pipe(ctx, "wet", cell);
    ctx.restore();
    ctx.fillStyle = `rgba(16,25,38,${0.46 * dim})`;
    sides.forEach((_, cell) => {
      if (joined.has(cell)) return;
      const [x, y] = this.at(cell);
      ctx.fillRect(x, y, T, T);
    });
    ctx.fillStyle = `rgba(8,20,38,${0.12 * dim})`;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const joint = this.openJoint();
    if (!joint) return;
    const [dx, dy] = DIR[joint.bit]!, x = dx * 0.5, y = dy * 0.5;
    this.local(ctx, joint.cell, () => {
      ctx.globalCompositeOperation = "lighter";
      const flash = swell(ms, 450, 1000, 1900);
      this.glow(ctx, x, y, 0.66, "196,252,255", flash * 0.95);
      this.glow(ctx, x, y, 0.42, "120,240,240", swell(ms, 300, 1000, 2100, 0.28) * 0.6);
      if (flash > 0) {
        ctx.strokeStyle = `rgba(240,255,255,${flash * 0.8})`;
        ctx.lineWidth = 0.018;
        ctx.beginPath();
        for (const [ax, ay] of [[1, 0], [0, 1]] as const) {
          ctx.moveTo(x - ax * 0.4 * flash, y - ay * 0.4 * flash);
          ctx.lineTo(x + ax * 0.4 * flash, y + ay * 0.4 * flash);
        }
        ctx.stroke();
      }
      this.ring(ctx, x, y, 0.13 + 0.17 * flash, clamp(ms / 300) * 0.72, 0.024);
    });
  }
}

export function PipelineBoard(props: PipelineBoardProps) {
  const { sides, source, cols, rows, wet, front, onTurn, finish, moving, wrong, untouched, leaks } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const painter = useRef<Painter | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const before = useRef<{ sides: readonly number[]; wet: number; draining: boolean } | null>(null);
  /** Which way the last press turned each pipe (a straight pipe looks the same either way). */
  const pressed = useRef(new Map<number, 1 | -1>());
  const wake = useRef<() => void>(() => {});

  useIso(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.getContext("2d")) return;
    const p = new Painter(canvas);
    p.props = latest.current;
    painter.current = p;
    let frame = 0, on = false;
    const loop = (now: number) => {
      frame = 0;
      p.props = latest.current;
      p.paint(now);
      if (p.busy(now)) frame = arenaFrame(loop);
      else on = false;
    };
    wake.current = () => {
      if (on) return;
      on = true;
      frame = arenaFrame(loop);
    };
    const fit = () => {
      const width = canvas.parentElement?.clientWidth ?? 0;
      if (width > 0 && p.size(width)) p.paint(performance.now());
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(canvas.parentElement ?? canvas);
    return () => {
      watch.disconnect();
      cancelArenaFrame(loop, frame);
      wake.current = () => {};
      painter.current = null;
    };
  }, [cols, rows]);

  // Every change is painted before the browser shows it; what then moves runs in the loop.
  useIso(() => {
    const p = painter.current, last = before.current, now = performance.now();
    const draining = props.flow?.().drain != null;
    before.current = { sides, wet: wet.size, draining };
    if (!p) return;
    p.props = latest.current;
    if (last && onTurn && !reducedMotion())
      sides.forEach((mask, cell) => {
        const was = last.sides[cell]!;
        if (was === mask) return;
        const quarter = pressed.current.get(cell) ?? (rotateMask(was, 1) === mask ? 1 : -1);
        p.turning.set(cell, { from: was, quarter, at: now });
      });
    pressed.current.clear();
    if (last && !last.wet && wet.size) p.opened = now;
    if (last && !last.draining && draining) p.spilledAt = now;
    p.paint(now);
    if (p.busy(now)) wake.current();
  }, [sides, wet, front, finish, moving, wrong, untouched, leaks, props.spilled]);

  const tiles = useMemo(() => Array.from({ length: cols * rows }, (_, i) => i), [cols, rows]);
  return (
    <div className="pl-board" data-pipes-tall={rows !== cols ? "true" : undefined} style={{ aspectRatio: `${cols} / ${rows}`, ["--look-ar" as string]: cols / rows }}>
      <canvas ref={canvasRef} aria-hidden="true" />
      <div className="pl-tiles" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {tiles.map((cell) => (
          <button
            key={cell}
            type="button"
            className="pipe-tile"
            disabled={!onTurn}
            data-lit={wet.has(cell) ? "true" : undefined}
            data-pipe-mark={front?.has(cell) ? "next" : undefined}
            data-pipe-source={cell === source ? "" : undefined}
            data-pipe-cell={onTurn ? cell : undefined}
            data-pipe-index={cell}
            data-wrong={wrong?.has(cell) ? "true" : undefined}
            data-untouched={untouched?.has(cell) ? "true" : undefined}
            aria-label={cell === source ? "The red valve: lets the water in" : `Pipe tile ${cell + 1}`}
            onClick={
              onTurn &&
              ((e: ReactMouseEvent<HTMLButtonElement>) => {
                // A tap on the left half turns it back, on the right half on; a key press turns it clockwise.
                const box = e.currentTarget.getBoundingClientRect();
                const dir = e.detail > 0 && e.clientX < box.left + box.width / 2 ? -1 : 1;
                pressed.current.set(cell, dir);
                onTurn(cell, dir);
              })
            }
          >
            {leaks?.[cell] ? <i hidden data-pipe-leak={leaks[cell]} /> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
