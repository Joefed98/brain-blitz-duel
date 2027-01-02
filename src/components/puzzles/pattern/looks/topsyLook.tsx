/**
 * Topsy-Turvy as signed (December 2026, docs/build-dec-2026/): the gravity dial, the square tray on its canvas and the
 * marbles' home cups under it. All of it shows what the stage's replay decided and decides nothing itself.
 */
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties } from "react";

import { ColourMark } from "@/components/puzzles/ColourMark";
import { usePrefersReducedMotion } from "@/components/puzzles/GridDrag";
import { canvasRatio } from "@/lib/battery";
import { TOPSY_HOME, TOPSY_SIZE, type TopsyBoard, type TopsyState } from "@/lib/duel/topsy";
import type { GravityDir } from "@/lib/duel/types";
import { useMoreContrast } from "@/lib/motion";
import { TOPSY_BAR_MS, TOPSY_SPIN_MS } from "@/lib/levels/pattern/gravity.levels";

import type { FinishClock } from "./lookKit";
import { TOPSY_HUES, TOPSY_MARKS, paintTopsy, squareAt, topsyGeo, topsyPoint, topsyTall } from "./topsyPaint";
import "./topsy.css";

export const TOPSY_LOOK_FINISH_MS = { win: 3800, loss: 3500 } as const;

/** The roll the board has always drawn: the same time for every square. */
const ROLL_MS = 45;
const ROLL_LEAST_MS = 90;
const SINK_MS = 150;
/** A marble's middle over the floor: rolling, and down in its cup. */
const UP = 0.46;
const IN_CUP = 0.36;

/** The win: the marbles hop in their cups along the row, the second row just behind the first, so two or three are up at once. */
const HOP_FROM = 320;
const hopAt = (i: number) => (i % 4) * 230 + Math.floor(i / 4) * 150;
const HOP_MS = 640;
/** The loss: the room goes down, and each empty cup rings once. */
const DUSK = [350, 2300] as const;
const RING = [650, 1950] as const;

/** Each square's one resting place for marble `i`. */
const restOf = (board: TopsyBoard, cell: number, i: number) => (cell === TOPSY_HOME ? board.holes[i]! : cell);
const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const smooth = (k: number) => k * k * (3 - 2 * k);

interface Move {
  from: number;
  to: number;
  start: number;
  ms: number;
}
interface Roll extends Move {
  /** It drops into its cup as it arrives. */
  sinks: boolean;
  /** It comes back out of its cup (an undo). */
  rises: boolean;
}

export interface TopsyTrayProps {
  board: TopsyBoard;
  state: TopsyState;
  /** The tray's width, px. */
  width: number;
  clock?: FinishClock | null;
  /** The reveal: what never got home is ringed. */
  missed?: boolean;
}

/** The tray, drawn again only while something on it moves. */
export function TopsyTray({ board, state, width, clock = null, missed = false }: TopsyTrayProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const calm = usePrefersReducedMotion();
  const g = topsyGeo(width);
  const turns = state.turns ?? 0, turned = state.bar === "turned" ? 1 : 0;
  const seen = useRef<{ balls: readonly number[]; rolls: (Roll | null)[]; angle: Move; bar: Move } | null>(null);
  const quarter = Math.PI / 2;

  useLayoutEffect(() => {
    const now = performance.now(), still = (v: number): Move => ({ from: v, to: v, start: 0, ms: 1 });
    const was = seen.current;
    if (!was || calm) {
      seen.current = { balls: state.balls, rolls: state.balls.map(() => null), angle: still(turns * quarter), bar: still(turned) };
      return;
    }
    const ease = (m: Move, to: number, ms: number): Move => (m.to === to ? m : { from: m.to, to, start: now, ms });
    was.angle = ease(was.angle, turns * quarter, TOPSY_SPIN_MS);
    was.bar = ease(was.bar, turned, TOPSY_BAR_MS);
    was.rolls = state.balls.map((cell, i) => {
      const from = restOf(board, was.balls[i]!, i), to = restOf(board, cell, i);
      if (cell === was.balls[i]) return was.rolls[i] ?? null;
      const squares = Math.abs((from % TOPSY_SIZE) - (to % TOPSY_SIZE)) + Math.abs(Math.floor(from / TOPSY_SIZE) - Math.floor(to / TOPSY_SIZE));
      return { from, to, start: now, ms: Math.max(ROLL_LEAST_MS, squares * ROLL_MS), sinks: cell === TOPSY_HOME, rises: was.balls[i] === TOPSY_HOME };
    });
    was.balls = state.balls;
  }, [board, state.balls, turns, turned, calm, quarter]);

  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const ratio = canvasRatio();
    c.width = Math.round(g.w * ratio);
    c.height = Math.round(g.h * ratio);
    const won = clock?.outcome.result === "win", lost = clock?.outcome.result === "loss";
    const length = won ? TOPSY_LOOK_FINISH_MS.win : TOPSY_LOOK_FINISH_MS.loss;
    const opened = performance.now(), held = clock ? clock.still || (clock.style as Record<string, unknown>)["--look-play"] === "paused" : false;
    let raf = 0;
    const draw = () => {
      const now = performance.now(), was = seen.current;
      if (!was) return;
      const t = clock ? (held ? clock.at * length : Math.min(length, clock.at * length + now - opened)) : 0;
      let busy = Boolean(clock) && !held && t < length;
      const run = (m: Move) => {
        const k = Math.min(1, (now - m.start) / m.ms);
        if (k < 1) busy = true;
        return m.from + (m.to - m.from) * smooth(k);
      };
      const angle = run(was.angle), bar = run(was.bar);
      const waits = state.bar === "waits" && !clock;
      if (waits && !calm) busy = true;
      const flashes: { x: number; y: number; z: number; r: number; a: number; ink: string }[] = [];
      const balls = was.balls.map((cell, i) => {
        const home = cell === TOPSY_HOME, roll = was.rolls[i];
        const [tx, ty] = squareAt(restOf(board, cell, i));
        let x = tx, y = ty, z = home ? IN_CUP : UP, glow = 0, down = home;
        if (roll) {
          const k = Math.min(1, (now - roll.start) / roll.ms), [fx, fy] = squareAt(roll.from);
          x = fx + (tx - fx) * k;
          y = fy + (ty - fy) * k;
          if (roll.rises && k < 1) z = IN_CUP + (UP - IN_CUP) * Math.min(1, k * 4);
          if (roll.sinks) {
            const sink = Math.min(1, Math.max(0, now - roll.start - roll.ms) / SINK_MS), after = Math.max(0, now - roll.start - roll.ms) / 620;
            z = UP + (IN_CUP - UP) * sink * sink;
            down = k === 1;
            if (k === 1 && after < 1) glow = 0.9 * (1 - after) ** 2;
            if (after < 1) busy = true;
          }
          if (k < 1) busy = true;
        }
        if (won) {
          const from = HOP_FROM + hopAt(i), hop = part(t, from, from + HOP_MS), land = part(t, from + HOP_MS, from + HOP_MS + 520);
          z += 1.5 * Math.sin(Math.PI * hop) * (hop < 1 ? 1 : 0) + 0.14 * Math.sin(Math.PI * land);
          down = hop <= 0 || hop >= 1;
          glow = Math.max(glow * (1 - part(t, 0, 200)), part(t, from, from + 200) * (0.7 + 0.6 * (1 - land)) - 0.25 * part(t, 3000, 3700));
          if (land > 0 && land < 1) flashes.push({ x: tx, y: ty, z: 0.05, r: 0.5 + land * (2 - land) * 0.55, a: 1 - land, ink: TOPSY_HUES[i]! });
        }
        if (lost && !home) {
          const k = part(t, ...RING), [hx, hy] = squareAt(board.holes[i]!);
          if (k > 0 && k < 1) for (const lag of [0, 0.22]) if (k > lag) flashes.push({ x: hx, y: hy, z: 0.05, r: 0.46 + (k - lag) * 0.7, a: Math.sin(Math.PI * Math.min(1, k)) * (lag ? 0.6 : 0.95), ink: "#ffffff" });
        }
        return { x, y, z, glow: Math.max(0, glow), home: down };
      });
      // While the tray turns the view stands back, so its corners stay whole.
      const back = 1 / (Math.abs(Math.sin(angle)) + Math.abs(Math.cos(angle)));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.setTransform(ratio * back, 0, 0, ratio * back, (g.w * ratio * (1 - back)) / 2, (g.h * ratio * (1 - back)) / 2);
      paintTopsy(ctx, g, { board, angle, bar, barLit: waits ? (calm ? 0.6 : 0.5 + 0.5 * Math.sin(now / 160)) : 0, balls, dusk: lost ? smooth(part(t, ...DUSK)) * (was.balls.filter((cell) => cell !== TOPSY_HOME).length === 1 ? 0.72 : 1) : 0, missed, lit: won }, ratio);
      for (const f of flashes) {
        const [px, py] = topsyPoint(g, f.x, f.y, f.z, angle);
        ctx.globalAlpha = Math.max(0, f.a);
        ctx.beginPath();
        ctx.arc(px, py, f.r * g.cell, 0, 7);
        ctx.lineWidth = 3;
        ctx.strokeStyle = f.ink;
        ctx.shadowColor = f.ink;
        ctx.shadowBlur = 9 * ratio;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#fffdf2";
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (busy) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [board, state, width, clock, missed, calm]); // eslint-disable-line react-hooks/exhaustive-deps

  const home = state.balls.filter((b) => b === TOPSY_HOME).length;
  return (
    <canvas
      ref={canvas}
      className="topsy-canvas"
      data-topsy-board=""
      data-topsy-canvas=""
      data-topsy-turns={turns}
      data-topsy-wall={board.bar ? (state.bar ?? "waiting") : undefined}
      role="img"
      aria-label={`Tray: ${home} of ${state.balls.length} marbles home`}
      style={{ width: g.w, height: g.h }}
    />
  );
}

/* ------------------------------------------------------------------ the dial */

const POINTS: Record<string, number> = { D: 0, L: 90, U: 180, R: 270 };

/** The gravity dial: its arrow points the way the tray was last tipped. */
export function TopsyDial({ dir, size, clock }: { dir: GravityDir; size: number; clock: FinishClock | null }) {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  // The arrow always goes the short way round.
  const shown = useRef(POINTS[dir] ?? 0);
  shown.current += ((((POINTS[dir] ?? 0) - shown.current) % 360) + 540) % 360 - 180;
  const won = clock?.outcome.result === "win";
  return (
    <div className="topsy-dial" data-topsy-dial={dir} data-ending={clock?.outcome.result} role="img" aria-label={`Gravity points ${{ U: "up", D: "down", L: "left", R: "right" }[dir as "U"] ?? "down"}`} style={{ width: size, height: size, ...clock?.style }}>
      {won ? <i data-fx="" className="topsy-dial-gold" /> : null}
      <svg viewBox="0 0 142 142" width={size} height={size}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe488" /><stop offset="0.3" stopColor="#c58230" /><stop offset="0.5" stopColor="#ffe792" /><stop offset="0.72" stopColor="#b8651f" /><stop offset="1" stopColor="#ffe08a" /></linearGradient>
          <radialGradient id={`${id}f`} cx="0.3" cy="0.24" r="0.82"><stop offset="0" stopColor="#ab4f70" /><stop offset="0.42" stopColor="#6d2b62" /><stop offset="1" stopColor="#371a4a" /></radialGradient>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffefad" /><stop offset="0.5" stopColor="#ffb938" /><stop offset="1" stopColor="#ffd56a" /></linearGradient>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4d592" /><stop offset="0.5" stopColor="#f1a02e" /><stop offset="1" stopColor="#f7bf58" /></linearGradient>
        </defs>
        <circle cx="71" cy="71" r="67.500" fill="#3b1240" stroke={`url(#${id}g)`} strokeWidth="3.400" />
        <circle cx="71" cy="71" r="61.500" fill={`url(#${id}f)`} stroke="#d887a4" strokeWidth="1.100" />
        <g strokeLinecap="round">
          {Array.from({ length: 32 }, (_, i) => (
            <path key={i} d={i % 8 ? "M71 14.500V18.500" : "M71 14.500V22.500"} transform={`rotate(${i * 11.25} 71 71)`} stroke={i % 8 ? "#e8b59f" : "#ffeab0"} strokeWidth={i % 8 ? 1.3 : 3.2} />
          ))}
        </g>
        {won ? (
          <g data-fx="" className="topsy-dial-arcs" fill="none" strokeLinecap="round">
            <path d="M22 45A56 56 0 0 1 90 18" stroke="#fff6d0" strokeWidth="2.600" />
            <path d="M13 78A58 58 0 0 1 34 26" stroke="#ffd25a" strokeWidth="2.200" />
          </g>
        ) : null}
        <g data-fx={won ? "" : undefined} className={won ? "topsy-arrow-spin" : undefined}>
          <g className="topsy-arrow" style={{ transform: `rotate(${shown.current}deg)` }}>
            <path d="M59.500 34H82.500V79H105L71 116.500 37 79H59.500Z" fill="#6b2a22" transform="translate(0 2.400)" />
            <path d="M59.500 34H71V115L37 79H59.500Z" fill={`url(#${id}a)`} />
            <path d="M71 34H82.500V79H105L71 115Z" fill={`url(#${id}b)`} />
            <path d="M59.500 34H82.500V79H105L71 115 37 79H59.500Z" fill="none" stroke="#fff0b4" strokeWidth="1.700" />
          </g>
        </g>
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ the home cups */

/** One cup a marble, in its colour; the marble lies in it once it is home on the tray. */
export function TopsyCups({ state, size, gap, rows, clock }: { state: TopsyState; size: number; gap: number; rows: number; clock: FinishClock | null }) {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const n = state.balls.length, home = state.balls.filter((b) => b === TOPSY_HOME).length;
  const won = clock?.outcome.result === "win", lost = clock?.outcome.result === "loss";
  const marks = useMoreContrast();
  return (
    <div className="topsy-cups" data-topsy-rings="" role="img" aria-label={`${home} of ${n} marbles home`} data-ending={clock?.outcome.result} style={{ gridTemplateColumns: `repeat(${Math.ceil(n / rows)}, ${size}px)`, gap: `${rows > 1 ? 13 : 0}px ${gap}px`, ...clock?.style } as CSSProperties}>
      {state.balls.map((cell, i) => {
        const full = cell === TOPSY_HOME, hue = TOPSY_HUES[i]!;
        return (
          <span key={i} data-topsy-ring={i} data-home={full ? "" : undefined} data-fx={clock ? "" : undefined} className="topsy-cup" style={{ "--ball": hue, "--fx-at": won ? `${HOP_FROM + 60 + hopAt(i)}ms` : "350ms", width: size, height: size } as CSSProperties}>
            <svg viewBox="0 0 48 48" width={size} height={size}>
              <defs>
                <linearGradient id={`${id}r${i}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9a6" /><stop offset="0.35" stopColor="#c58a3e" /><stop offset="0.6" stopColor="#ffdf8e" /><stop offset="1" stopColor="#a8622c" /></linearGradient>
                <linearGradient id={`${id}w${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c1840" /><stop offset="0.55" stopColor="#6d5a78" /><stop offset="1" stopColor={hue} /></linearGradient>
                <linearGradient id={`${id}d${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={hue} stopOpacity="0.42" /><stop offset="1" stopColor={hue} /></linearGradient>
                <linearGradient id={`${id}l${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="0.36" /></linearGradient>
                <radialGradient id={`${id}m${i}`} cx="0.3" cy="0.22" r="0.92"><stop offset="0" stopColor="#fff" stopOpacity="0.9" /><stop offset="0.14" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.36" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#3a2a22" stopOpacity="0" /><stop offset="0.74" stopColor="#3a2a22" stopOpacity="0.34" /><stop offset="0.9" stopColor="#6f5f68" stopOpacity="0.62" /><stop offset="1" stopColor="#8d7f88" stopOpacity="0.62" /></radialGradient>
              </defs>
              <circle cx="24" cy="24" r="22.800" fill="#4a1636" stroke={`url(#${id}r${i})`} strokeWidth="1.700" />
              <circle cx="24" cy="24" r="18" fill={`url(#${id}w${i})`} stroke={hue} strokeWidth="4" />
              <circle cx="24" cy="26.500" r="13" fill={`url(#${id}d${i})`} />
              <circle cx="24" cy="26.500" r="13" fill={`url(#${id}l${i})`} />
              <path d="M12 34.500A17 17 0 0 0 36 34.500" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.700" strokeLinecap="round" />
              {full ? (
                <>
                  <circle cx="24" cy="24" r="21.600" fill="none" stroke={`url(#${id}r${i})`} strokeWidth="4" />
                  <g data-fx={won ? "" : undefined} className="topsy-cup-marble">
                    <circle cx="24" cy="24" r="19.200" fill={hue} stroke="#4a1f3c" strokeWidth="1" />
                    <circle cx="24" cy="24" r="19" fill={`url(#${id}m${i})`} />
                    <circle cx="17" cy="15" r="2.900" fill="#fff" />
                    <circle cx="22" cy="12" r="1.300" fill="#fff" />
                    <path d="M29 39.500A16.500 16.500 0 0 0 39.300 30" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.600" strokeLinecap="round" />
                  </g>
                </>
              ) : null}
              {marks ? <ColourMark of={TOPSY_MARKS[i]!} x={24} y={24} size={20} /> : null}
            </svg>
            {won || (lost && !full) ? <i data-fx="" className="topsy-cup-ring" /> : null}
          </span>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ where it all goes */

export interface TopsyLayout {
  tray: number;
  dial: number;
  cup: number;
  gap: number;
  rows: number;
}

/** The dial, the tray and the cups in the room there is: the tray as wide as it can be, the cups in one row or two. */
export function topsyLayout(w: number, h: number, marbles: number): TopsyLayout {
  const rows = marbles > 4 && h >= 610 ? 2 : 1;
  const across = Math.ceil(marbles / rows);
  const cup = Math.min(47, Math.floor((Math.min(w, 520) - 16) / across - 5));
  const cups = rows * cup + (rows - 1) * 13;
  const tray = Math.max(120, Math.min(w, 560, (h - cups - 79 - 24) / topsyTall(400)));
  const dial = Math.max(64, Math.min(119, h - tray * topsyTall(400) - cups - 23));
  const gap = Math.min(18, (Math.min(w, 520) - 16 - across * cup) / Math.max(1, across - 1));
  return { tray: Math.floor(tray), dial: Math.floor(dial), cup, gap: Math.floor(gap), rows };
}
