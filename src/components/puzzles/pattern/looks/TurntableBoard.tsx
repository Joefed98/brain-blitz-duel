/**
 * Turntable's deck from ringsRev 6 (the December 2026 looks build): brass wheels, jewels and marks on one canvas, the two
 * turn buttons beside the picked wheel. It draws the positions the shared rules decided (lib/duel/ringsGear.ts) and
 * writes nothing; the loop runs only while a wheel turns or the round's finish plays.
 */
import { useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";

import { gearNeighbours, type GearLevel, type GearTrain } from "@/lib/duel/ringsGear";
import * as art from "./turntableArt";
import { between, easeInOut, easeOut, reducedMotion, swell, useLookCanvas, type LookPainter } from "./useLookCanvas";
import type { LookFinish } from "./useLookFinish";

export interface TurntableBoardProps {
  train: GearTrain;
  level: GearLevel;
  /** Each wheel's steps past its mark. */
  pos: readonly number[];
  picked?: number;
  /** The way the picked wheel is about to turn, or last turned: its neighbours' arrows go the other way. */
  way?: 1 | -1;
  finish?: LookFinish | null;
  onPick?: ((ring: number) => void) | undefined;
  onTurn?: ((dir: 1 | -1) => void) | undefined;
  /** ringsRev 7: a turn arrow answers a hold. `onHold` says which way is held (null: let go away from it), and a turn is taken only on letting go over the arrow. */
  onHold?: ((dir: 1 | -1 | null) => void) | undefined;
  /** Each wheel's steps past its mark if the held turn is taken; null while nothing is held. */
  ghost?: readonly number[] | null;
  /** The reveal: how the round stood, lit as its finish left it. */
  ended?: "win" | "loss" | undefined;
}
interface PainterProps extends TurntableBoardProps {
  layout: art.TurntableLayout;
}
/** A turn takes this long on screen. */
export const TURN_MS = 360;
const TAU = Math.PI * 2;
/** How far off a held arrow a finger may stray and still turn the ring, CSS px. */
const HOLD_ROOM = 14;
/** A press let go of (or followed by the next thumb) this soon is a tap, ms. */
const TAP_MS = 300;
/** The shorter way from one position to another, in steps. */
const shorter = (from: number, to: number, steps: number) => {
  const d = (((to - from) % steps) + steps) % steps;
  return d > steps / 2 ? d - steps : d;
};

/** How far the canvas runs past the board on every side (looks.css), CSS px. */
const BLEED = 16;

class Painter implements LookPainter<PainterProps> {
  props!: PainterProps;
  private ratio = 1;
  private w = 0;
  private h = 0;
  private from: number[] | null = null;
  private at = 0;
  constructor(readonly canvas: HTMLCanvasElement) {}

  size(width: number, height: number, ratio: number): boolean {
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (w === this.w && h === this.h) return false;
    this.w = this.canvas.width = w;
    this.h = this.canvas.height = h;
    this.ratio = ratio;
    return true;
  }
  busy(now: number): boolean {
    const f = this.props.finish;
    return Boolean(this.from && now - this.at < TURN_MS) || Boolean(f && f.progress(now) < 1);
  }
  changed(before: PainterProps, now: number): void {
    if (before.pos === this.props.pos || before.pos.every((p, i) => p === this.props.pos[i])) return;
    this.from = reducedMotion() ? null : before.pos.map((_, i) => this.shown(i, now, before.pos));
    this.at = now;
  }
  /** A wheel's position while it turns, in steps. */
  private shown(i: number, now: number, pos = this.props.pos): number {
    const steps = this.props.layout.wheels[i]!.steps, from = this.from?.[i];
    if (from === undefined || now - this.at >= TURN_MS) return pos[i]!;
    // Take up the slack, then ease the meshed teeth onto their stop.
    const t = (now - this.at) / TURN_MS;
    const turn = easeInOut(t);
    return from + shorter(from, pos[i]!, steps) * (turn + 0.24 * turn * (1 - turn));
  }

  paint(now: number): void {
    const ctx = this.canvas.getContext("2d"), { layout: L, pos, picked = -1, way = 1, train, finish, ended, ghost } = this.props;
    if (!ctx) return;
    ctx.setTransform(this.ratio, 0, 0, this.ratio, BLEED * this.ratio, BLEED * this.ratio);
    ctx.clearRect(-BLEED, -BLEED, L.w + BLEED * 2, L.h + BLEED * 2);
    const kind = finish?.kind ?? ended, ms = finish ? finish.progress(now) * (finish.kind === "win" ? 3600 : 3500) : 3600;
    const win = kind === "win" ? ms : null, loss = kind === "loss" ? ms : null;
    const near = picked >= 0 && !kind ? gearNeighbours(train)[picked]! : [];
    // A win turns every wheel right round once, together, and they catch a touch past their marks.
    const run = win === null ? 0 : between(win, 60, 1500), spin = run <= 0 || run >= 1 ? 0 : easeInOut(run) - 1;
    const kick = win === null ? 0 : Math.sin(between(win, 1500, 1850) * Math.PI) * 0.085;
    const blur = win === null ? 0 : swell(win, 250, 700, 1500);
    const warm = win === null ? 0 : easeInOut(between(win, 200, 2100));
    const dim = loss === null ? 0 : easeInOut(between(loss, 0, pos.filter((v) => v !== 0).length === 1 ? 1100 : 500)) * (1 - 0.45 * easeInOut(between(loss, 1900, 2900)));
    const turns = L.wheels.map((g) => {
      const way1 = this.depth(g.i) % 2 ? -1 : 1;
      return (this.shown(g.i, now) * TAU) / g.steps + (spin * TAU + kick) * way1;
    });
    // One small strain toward the mark at the buzzer, and back: it stops short.
    const strain = loss === null ? 0 : Math.sin(between(loss, 200, 900) * Math.PI);
    if (strain > 0)
      L.wheels.forEach((g) => {
        if (pos[g.i] !== 0) turns[g.i] = turns[g.i]! + shorter(pos[g.i]!, 0, g.steps) * (TAU / g.steps) * 0.16 * strain;
      });
    for (const g of L.wheels) art.drawWheelShadow(ctx, g, L.s, -g.phase + turns[g.i]!);
    for (const t of L.tags) art.drawTag(ctx, L, t, 1 - 0.4 * dim);
    for (const g of L.wheels) art.drawMark(ctx, g, L.s, win !== null ? warm : loss !== null ? 0.8 : 0);
    for (const g of L.wheels) {
      const home = pos[g.i] === 0;
      art.drawWheel(ctx, g, L.s, {
        turn: turns[g.i]!,
        quiet: picked >= 0 && !kind && g.i !== picked && !near.includes(g.i) ? 1 : 0,
        lit: win !== null ? easeOut(between(win, 0, 350)) : loss !== null && home ? easeOut(between(loss, 0, 400)) : 0,
        ring: kind || picked < 0 ? null : g.i === picked ? "gold" : near.includes(g.i) ? "blue" : null,
        locked: g.i === train.locked,
        warm,
        blur,
      });
    }
    if (blur > 0) this.streaks(ctx, blur, turns);
    if (dim > 0) {
      // Only what is drawn goes dark; the deck behind has its own light (looks.css).
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = `rgb(24 10 24 / ${0.25 * dim})`;
      ctx.fillRect(0, 0, L.w, L.h);
      ctx.globalCompositeOperation = "source-over";
    }
    for (const g of L.wheels) {
      if (near.includes(g.i)) art.drawArrow(ctx, g, L.s, way > 0 ? -1 : 1, -g.mark + turns[g.i]!);
      art.drawJewel(ctx, g, L.s, turns[g.i]!, loss !== null && pos[g.i] !== 0 ? 0.3 * dim : 0);
    }
    if (ghost && !kind)
      for (const g of L.wheels) {
        const by = shorter(pos[g.i]!, ghost[g.i]!, g.steps);
        if (by) art.drawGhost(ctx, g, L.s, (pos[g.i]! * TAU) / g.steps, (by * TAU) / g.steps, ghost[g.i] === 0);
      }
    if (win !== null) this.beams(ctx, win);
    if (loss !== null) this.short(ctx, loss);
  }

  private depth(i: number): number {
    let n = 0;
    for (let at = this.props.layout.wheels[i]!.parent; at >= 0; at = this.props.layout.wheels[at]!.parent) n++;
    return n;
  }
  private streaks(ctx: art.Ctx, a: number, turns: readonly number[]): void {
    const { layout: L } = this.props;
    ctx.save();
    ctx.lineCap = "round";
    for (const g of L.wheels) {
      const way = this.depth(g.i) % 2 ? -1 : 1;
      for (let k = 0; k < 6; k++) {
        const from = turns[g.i]! * 1.3 + k * 1.05, r = g.R * L.s * (k % 2 ? 0.9 : 1.09 + (k % 3) * 0.035);
        ctx.beginPath();
        ctx.arc(g.x, g.y, r, from, from + way * (0.5 + (k % 3) * 0.3), way < 0);
        ctx.strokeStyle = k % 2 ? `rgb(255 255 240 / ${0.8 * a})` : `rgb(255 208 120 / ${0.7 * a})`;
        ctx.lineWidth = k % 2 ? 1.6 : 1.2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  /** Beams snap from stone to stone along the train, brightest as each lands. */
  private beams(ctx: art.Ctx, ms: number): void {
    const { layout: L } = this.props, still = L.wheels.map((g) => art.jewelAt(g, L.s, 0));
    const links = L.wheels.filter((g) => g.parent >= 0), gap = Math.min(170, 640 / Math.max(1, links.length));
    ctx.save();
    ctx.lineCap = "round";
    links.forEach((g, k) => {
      const t = easeOut(between(ms, 1720 + k * gap, 1860 + k * gap));
      if (t <= 0) return;
      const [ax, ay] = still[g.parent]!, [bx, by] = still[g.i]!, hot = swell(ms, 1720 + k * gap, 1880 + k * gap, 3000, 0.12);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + (bx - ax) * t, ay + (by - ay) * t);
      ctx.save();
      ctx.shadowColor = art.JEWELS[g.i]!;
      ctx.shadowBlur = 12 + 18 * hot;
      ctx.strokeStyle = `rgb(255 186 46 / ${0.92 + 0.08 * hot})`;
      ctx.lineWidth = 4 + 3.2 * hot;
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "rgb(255 253 236)";
      ctx.lineWidth = 1.8 + 1.9 * hot;
      ctx.stroke();
    });
    L.wheels.forEach((g) => {
      const k = g.parent < 0 ? 0 : links.indexOf(g), [x, y] = still[g.i]!, a = swell(ms, 1640 + k * gap, 1880 + k * gap, 2950);
      if (ms > 1800) art.drawJewel(ctx, g, L.s, 0);
      art.drawFlare(ctx, x, y, L.s * (g.kind === "B" ? 0.95 : 0.8), art.JEWELS[g.i]!, a);
    });
    ctx.restore();
  }
  /** A loss: each lined-up jewel lights its spoke; each of the others shows how far short it stopped. */
  private short(ctx: art.Ctx, ms: number): void {
    const { layout: L, pos } = this.props;
    ctx.save();
    ctx.lineCap = "round";
    for (const g of L.wheels) {
      const p = pos[g.i]!, colour = art.JEWELS[g.i]!, turn = (p * TAU) / g.steps, [x, y] = art.jewelAt(g, L.s, turn);
      if (p === 0) {
        const t = easeOut(between(ms, 500, 1000)), d = (g.R + art.MARK_OUT) * L.s, ex = g.x + Math.cos(g.mark) * d * t, ey = g.y - Math.sin(g.mark) * d * t;
        if (t <= 0) continue;
        ctx.save();
        ctx.shadowColor = colour;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = "rgb(255 255 255 / 0.85)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const ring = swell(ms, 800, 1100, 2700);
        if (ring > 0) {
          ctx.globalAlpha = ring;
          ctx.beginPath();
          ctx.arc(x, y, L.s * (g.kind === "B" ? 0.225 : 0.15), 0, TAU);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      const a = swell(ms, 350, 950, 2300), gap = shorter(p, 0, g.steps) * (TAU / g.steps), from = -g.mark + turn, dir = Math.sign(gap) || 1;
      if (a <= 0) continue;
      // The way it still had to go, and the light where its teeth caught.
      for (const [r, reach, wide] of [[0.86, 0.94, 2.4], [0.8, 0.62, 1.8]] as const) {
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.R * L.s * r, from, from + gap * reach, dir < 0);
        ctx.strokeStyle = art.rgba(colour, 0.9 * a);
        ctx.lineWidth = wide;
        ctx.stroke();
      }
      const p0 = L.wheels[g.parent];
      if (p0 && pos[p0.i] !== 0) {
        const k = p0.R / (p0.R + g.R);
        art.drawFlare(ctx, p0.x + (g.x - p0.x) * k, p0.y + (g.y - p0.y) * k, L.s * 0.5, "#8fe0e8", 0.8 * swell(ms, 500, 800, 1700), false);
      }
    }
    ctx.restore();
  }
}

/** Turn arrows: a round arrow, as signed, left (`dir` -1) or right. */
const TurnIcon = ({ dir }: { dir: 1 | -1 }) => (
  <svg viewBox="0 0 46 46" aria-hidden="true" style={dir > 0 ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M31.5 34.500a11.8 11.8 0 1 0-19.3-9.5" />
    <path d="M8.2 21.500l3.6 7 7-3.8" />
  </svg>
);

export function TurntableBoard(props: TurntableBoardProps) {
  const { train, level, pos, picked = -1, way, finish, onPick, onTurn, onHold, ghost, ended } = props;
  const box = useRef<HTMLDivElement>(null);
  const held = useRef<{ id: number; on: boolean; dir: 1 | -1; at: number } | null>(null);
  const [size, setSize] = useState({ w: 386, h: 687 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth && el.clientHeight) setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const layout = useMemo(() => art.turntableLayout(train, level, size.w, size.h), [train, level, size.w, size.h]);
  const canvas = useLookCanvas((c) => new Painter(c), { ...props, layout }, [pos, picked, way, finish, ended, layout, ghost]);
  const buttons = useMemo(() => (picked >= 0 ? art.turnBoxAt(layout, picked) : null), [layout, picked]);
  // A held arrow: the preview lasts while the finger is on it, and only a release over it turns the ring.
  const over = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX > r.left - HOLD_ROOM && e.clientX < r.right + HOLD_ROOM && e.clientY > r.top - HOLD_ROOM && e.clientY < r.bottom + HOLD_ROOM;
  };
  const press = (dir: 1 | -1) =>
    !onHold
      ? { onClick: () => onTurn?.(dir) }
      : {
          // A key press or a screen reader's tap has no hold: it turns at once.
          onClick: (e: ReactMouseEvent) => e.detail === 0 && onTurn?.(dir),
          onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
            if (e.button > 0) return;
            // The newest press takes over; one just tapped as it lands has turned the ring, a longer one was a look.
            const was = held.current;
            if (was?.on && e.timeStamp - was.at < TAP_MS) onTurn?.(was.dir);
            e.currentTarget.setPointerCapture(e.pointerId);
            held.current = { id: e.pointerId, on: true, dir, at: e.timeStamp };
            onHold(dir);
          },
          onPointerMove: (e: ReactPointerEvent<HTMLButtonElement>) => {
            const h = held.current, on = over(e);
            if (h?.id !== e.pointerId || h.on === on) return;
            h.on = on;
            onHold(on ? dir : null);
          },
          onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
            if (held.current?.id !== e.pointerId) return;
            held.current = null;
            onHold(null);
            if (over(e)) onTurn?.(dir);
          },
          onPointerCancel: (e: ReactPointerEvent<HTMLButtonElement>) => {
            if (held.current?.id !== e.pointerId) return;
            held.current = null;
            onHold(null);
          },
          onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
        };
  const tap = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!onPick || (e.target as Element).closest("[data-tt-turn]")) return;
    const r = e.currentTarget.getBoundingClientRect(), ring = art.wheelAt(layout, e.clientX - r.left, e.clientY - r.top);
    if (ring >= 0) onPick(ring);
  };
  return (
    <div ref={box} className="tt-board" onPointerDown={tap}>
      <canvas ref={canvas} aria-hidden="true" />
      {layout.wheels.map((g) => {
        const locked = g.i === train.locked, r = Math.max(22, g.R * layout.s);
        return (
          <button
            key={g.i}
            type="button"
            className="tt-wheel"
            data-rg-ring={g.i}
            data-rg-home={pos[g.i] === 0 ? "" : undefined}
            aria-label={`${art.JEWEL_NAMES[g.i]} ring${locked ? ", locked" : ""}${pos[g.i] === 0 ? ", on its mark" : ""}`}
            aria-pressed={onPick && !locked ? picked === g.i : undefined}
            disabled={!onPick || locked}
            style={{ left: g.x - r, top: g.y - r, width: r * 2, height: r * 2 }}
            // The deck's own press picks on the way down; a key press picks here.
            onClick={(e) => e.detail === 0 && onPick?.(g.i)}
          />
        );
      })}
      {buttons && onTurn && !finish ? (
        <>
          <svg className="tt-link" aria-hidden="true">
            <path d={`M${buttons.fromX} ${buttons.fromY}L${buttons.x} ${buttons.y}`} stroke="#5a2f10" strokeWidth="7" />
            <path d={`M${buttons.fromX} ${buttons.fromY}L${buttons.x} ${buttons.y}`} stroke="#f7dc9a" strokeWidth="4" />
          </svg>
          <div className="tt-turn" data-tt-turn="" data-tt-held={ghost ? "" : undefined} style={{ left: buttons.x, top: buttons.y }}>
            <button type="button" aria-label="Turn left" {...press(-1)}>
              <TurnIcon dir={-1} />
            </button>
            <button type="button" aria-label="Turn right" {...press(1)}>
              <TurnIcon dir={1} />
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
