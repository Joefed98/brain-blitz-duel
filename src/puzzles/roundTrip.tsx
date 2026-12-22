/**
 * Round Trip (Logic, Dec 2026): the stage, the reveal and the intro example, built to round 3 of the new-games gallery
 * Joe signed off on 18 Dec 2026 (docs/mockups/new-games-dec-2026/roundtrip.html, games/roundtrip.md on #752).
 *
 * A luxe night map: an engraved ink sheet in a silver frame (graticule every 20 km, contour hills, a compass rose in
 * the emptiest corner, a double rule with corner diamonds). Towns are silver medallions with an enamel face: ink-dark
 * while waiting, teal once joined, white-hot as the light passes on a win. The loop is a line of light (a shadow, a
 * teal bloom, a teal core and a white thread). Expert's river has banks and ripples; its free ferry is a dotted sea
 * lane with a boat, and every paid crossing carries a "+20" badge.
 *
 * One thumb: touch anywhere and drag. The pen (a bright spark) lifts off the fingertip to ride 46 px above it (easing
 * up over the first 24 px of the drag, so it never jumps), and a town joins when the pen comes within 22 px of it (a
 * 44 px target). The rubber band runs from the loop's open end to the pen, with the leg so far ("+26 km") above the
 * pen. Every town joined, the pen back on Start closes the loop and the round. Undo leg and Clear sit in the dock.
 *
 * The phone records every join, undo and clear on the round clock and sends the whole log as the answer; it walks the
 * same log as the server (replayRoundTrip) only to draw the loop and the figure. It never sends a length or a score.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { useBoardFinish, useFrameFigure } from "@/components/frame/PuzzleFrame";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { LOGIC_DOCK_CLASS, ResetIcon, UndoIcon } from "@/components/puzzles/LogicDock";
import { serverNow } from "@/lib/duel/clock";
import { penLegCostKm, roundTripEventsOf, roundTripReplayOf, usesRoundTripAgreed } from "@/lib/duel/agreed/roundTrip";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  ROUND_TRIP_INTRO_SEED,
  ROUND_TRIP_LOG_PREFIX,
  RT_MAP_H,
  RT_MAP_W,
  RT_UNIT,
  dealRoundTrip,
  encodeRoundTrip,
  formatOver,
  legCrossings,
  legDistanceKm,
  loopLengthKm,
  pathLengthKm,
  riverCrossings,
  riverYAt,
  roundTripCosts,
  roundTripLevelOf,
  type RoundTripEvent,
  type RoundTripPuzzleData,
} from "@/lib/duel/roundTrip";
import { useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { soundCue } from "@/lib/fx/soundCues";
import { BOARD_FINISH_REDUCED_MS, BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./roundTrip.css";

/* -------------------------------------------------------------------------- */
/*  The look (the gallery's round 3)                                           */
/* -------------------------------------------------------------------------- */

const LOOP = "#7fefff";
const LOOP_GLOW = "#22e4ff";
const DETOUR = "#ff9a52";
const RED = "#ff5a6e";
const ENGRAVE = "rgb(200 236 228 / 0.10)";
/** The pen rides this many px above the fingertip, so the thumb never hides the town ahead. */
export const PEN_LIFT = 46;
/** The lift eases in over the first px of a drag, so the pen never jumps off Start. */
const LIFT_EASE = 24;
/** A town joins when the pen comes within this many px (a 44 px target round every town). */
export const REACH = 22;
/** The board's padding inside the silver frame (px). */
const PAD = 16;
/** The map's km. */
const MAP_KM_W = RT_MAP_W / RT_UNIT;
const MAP_KM_H = RT_MAP_H / RT_UNIT;

/** The win's length on the board (s): the light runs round the loop, towns lighting in turn. */
const WIN_SECONDS = 1.3;
const LOSS_SECONDS = 0.7;

const km = (v: number) => String(Math.round(v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A small deterministic generator for the look only (the hills), never the deal. */
function lookRng(seed: number): () => number {
  let x = (seed * 2654435761) >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 0x100000000;
  };
}

export interface MapLayout {
  sc: number;
  bw: number;
  bh: number;
  /** Map units to board px. */
  P: (p: { x: number; y: number }) => { x: number; y: number };
}

/** The map's box (the silver frame) in w × h px: as big as fits, the map's 3:4 kept. */
export function roundTripLayout(w: number, h: number): MapLayout {
  const sc = Math.max(0.5, Math.min((w - 2 * PAD) / MAP_KM_W, (h - 2 * PAD) / MAP_KM_H));
  const bw = Math.round(MAP_KM_W * sc + 2 * PAD);
  const bh = Math.round(MAP_KM_H * sc + 2 * PAD);
  return { sc, bw, bh, P: (p) => ({ x: PAD + (p.x / RT_UNIT) * sc, y: PAD + (p.y / RT_UNIT) * sc }) };
}

/** The emptiest of the four corners (for the compass rose). */
function emptiestCorner(p: RoundTripPuzzleData): { x: number; y: number } {
  const corners = [
    [0.16, 0.12],
    [0.84, 0.12],
    [0.16, 0.9],
    [0.84, 0.9],
  ].map(([u, v]) => ({ x: u! * RT_MAP_W, y: v! * RT_MAP_H }));
  let best = corners[0]!;
  let bestD = -1;
  for (const c of corners) {
    const d = Math.min(...p.towns.map((t) => Math.hypot(t.x - c.x, t.y - c.y)));
    if (d > bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

function pathD(X: MapLayout, p: RoundTripPuzzleData, order: readonly number[], closed: boolean): string {
  let d = "";
  order.forEach((t, i) => {
    const q = X.P(p.towns[t]!);
    d += `${i ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  });
  return closed && order.length > 1 ? `${d}Z` : d;
}

const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

function Defs({ id, win }: { id: string; win: boolean }) {
  return (
    <defs>
      <radialGradient id={`${id}v`} cx="42%" cy="34%" r="85%">
        <stop offset="0" stopColor={win ? "#17465a" : "#12324a"} />
        <stop offset="0.6" stopColor="#0a1d2e" />
        <stop offset="1" stopColor="#040a13" />
      </radialGradient>
      <filter id={`${id}grain`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves={3} seed={11} result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.8  0 0 0 0 0.95  0 0 0 0 1  0 0 0 0.5 -0.14" />
      </filter>
      <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e8f6f4" />
        <stop offset="0.35" stopColor="#5f7f86" />
        <stop offset="0.65" stopColor="#c9e4e2" />
        <stop offset="1" stopColor="#2f4a55" />
      </linearGradient>
      <radialGradient id={`${id}silver`} cx="35%" cy="30%" r="80%">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.45" stopColor="#c9d4dc" />
        <stop offset="1" stopColor="#4b5966" />
      </radialGradient>
      <radialGradient id={`${id}enamel`} cx="40%" cy="35%" r="75%">
        <stop offset="0" stopColor="#e6fdff" />
        <stop offset="0.45" stopColor="#5fe0ef" />
        <stop offset="1" stopColor="#0d6b7d" />
      </radialGradient>
      <radialGradient id={`${id}ink`} cx="40%" cy="35%" r="75%">
        <stop offset="0" stopColor="#1f3a4e" />
        <stop offset="1" stopColor="#08131e" />
      </radialGradient>
      <radialGradient id={`${id}halo`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#7fefff" stopOpacity="0.6" />
        <stop offset="1" stopColor="#7fefff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}vig`} cx="50%" cy="50%" r="70%">
        <stop offset="0.62" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.5" />
      </radialGradient>
      <filter id={`${id}soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="2.4" />
      </filter>
      <filter id={`${id}bloom`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4.5" />
      </filter>
    </defs>
  );
}

/** The engraved sheet: ground, grain, lamp, graticule, hills, rose, river and ferry, vignette, double rule. */
function Sheet({ id, X, puzzle }: { id: string; X: MapLayout; puzzle: RoundTripPuzzleData }) {
  const ref = (k: string) => `url(#${id}${k})`;
  const hills = useMemo(() => {
    const r = lookRng((puzzle.towns[0]?.x ?? 1) * 31 + (puzzle.towns[0]?.y ?? 3) * 7 + puzzle.towns.length);
    return Array.from({ length: 5 }, () => {
      const c = { x: (10 + r() * 100) * RT_UNIT, y: (10 + r() * 140) * RT_UNIT };
      const rx = 10 + r() * 14;
      return { c, rx, ry: rx * (0.55 + r() * 0.35), rot: r() * 180 };
    });
  }, [puzzle]);
  const rose = useMemo(() => emptiestCorner(puzzle), [puzzle]);
  const cc = X.P(rose);
  const R1 = 15;
  const lines: ReactNode[] = [];
  for (let x = 20; x < MAP_KM_W; x += 20) {
    const a = X.P({ x: x * RT_UNIT, y: 0 });
    const b = X.P({ x: x * RT_UNIT, y: RT_MAP_H });
    lines.push(<line key={`gx${x}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ENGRAVE} strokeWidth={0.8} />);
  }
  for (let y = 20; y < MAP_KM_H; y += 20) {
    const a = X.P({ x: 0, y: y * RT_UNIT });
    const b = X.P({ x: RT_MAP_W, y: y * RT_UNIT });
    lines.push(<line key={`gy${y}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ENGRAVE} strokeWidth={0.8} />);
  }
  let riverD = "";
  if (puzzle.river) for (const [x, y] of puzzle.river) {
    const q = X.P({ x, y });
    riverD += `${riverD ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  }
  const ferry = puzzle.ferry;
  return (
    <>
      <rect x={0.5} y={0.5} width={X.bw - 1} height={X.bh - 1} rx={15} fill="#040a13" stroke={ref("rim")} strokeWidth={1.6} />
      <rect x={0} y={0} width={X.bw} height={X.bh} rx={12} fill={ref("v")} />
      <rect x={3} y={3} width={X.bw - 6} height={X.bh - 6} rx={12} filter={ref("grain")} opacity={0.45} />
      <ellipse cx={X.bw * 0.28} cy={X.bh * 0.02} rx={X.bw * 0.8} ry={X.bh * 0.3} fill="rgb(160 240 230 / 0.06)" />
      {lines}
      {hills.map((h, k) => {
        const c = X.P(h.c);
        const rx = h.rx * X.sc;
        const ry = h.ry * X.sc;
        return (
          <g key={k} transform={`rotate(${h.rot.toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)})`}>
            {[1, 2, 3, 4, 5].map((q) => (
              <ellipse key={q} cx={c.x} cy={c.y} rx={(rx * q) / 5 + q * 0.6} ry={(ry * q) / 5} fill="none" stroke="rgb(190 235 225 / 0.09)" strokeWidth={q === 5 ? 1.1 : 0.7} />
            ))}
          </g>
        );
      })}
      <g opacity={0.55}>
        <circle cx={cc.x} cy={cc.y} r={R1 + 4} fill="none" stroke="rgb(210 240 235 / 0.35)" strokeWidth={0.8} />
        <circle cx={cc.x} cy={cc.y} r={R1 + 7} fill="none" stroke="rgb(210 240 235 / 0.2)" strokeWidth={0.6} strokeDasharray="1 3" />
        {Array.from({ length: 8 }, (_, k) => {
          const a = (k * Math.PI) / 4;
          const L = k % 2 ? R1 * 0.55 : R1;
          const w = k % 2 ? 2.2 : 3.4;
          const tip = [cc.x + Math.sin(a) * L, cc.y - Math.cos(a) * L];
          const l = [cc.x + Math.sin(a - Math.PI / 2) * w, cc.y - Math.cos(a - Math.PI / 2) * w];
          const r = [cc.x + Math.sin(a + Math.PI / 2) * w, cc.y - Math.cos(a + Math.PI / 2) * w];
          return (
            <path
              key={k}
              d={`M${l[0]!.toFixed(1)} ${l[1]!.toFixed(1)}L${tip[0]!.toFixed(1)} ${tip[1]!.toFixed(1)}L${r[0]!.toFixed(1)} ${r[1]!.toFixed(1)}Z`}
              fill={k === 0 ? "rgb(220 245 240 / 0.7)" : "rgb(220 245 240 / 0.25)"}
              stroke="rgb(220 245 240 / 0.5)"
              strokeWidth={0.6}
            />
          );
        })}
        <text x={cc.x} y={cc.y - R1 - 9} textAnchor="middle" fontSize={10} fontWeight={800} fill="rgb(220 245 240 / 0.85)" letterSpacing={1}>
          N
        </text>
      </g>
      {riverD ? (
        <g data-rt-river="">
          <path d={riverD} fill="none" stroke="#0b2a4a" strokeWidth={6.4 * X.sc} strokeLinecap="round" />
          <path d={riverD} fill="none" stroke="#1f5f9e" strokeWidth={4.2 * X.sc} strokeLinecap="round" opacity={0.95} />
          <path d={riverD} fill="none" stroke="#8cc8ff" strokeWidth={0.9} strokeLinecap="round" opacity={0.55} transform={`translate(0 ${(-1.2 * X.sc).toFixed(1)})`} />
          <path d={riverD} fill="none" stroke="#cfe6ff" strokeWidth={0.8 * X.sc} strokeLinecap="round" opacity={0.35} strokeDasharray="3 11" />
        </g>
      ) : null}
      {ferry ? <Ferry X={X} a={puzzle.towns[ferry[0]]!} b={puzzle.towns[ferry[1]]!} /> : null}
      <rect x={0} y={0} width={X.bw} height={X.bh} rx={12} fill={ref("vig")} />
      <rect x={7} y={7} width={X.bw - 14} height={X.bh - 14} rx={8} fill="none" stroke="rgb(210 240 235 / 0.22)" strokeWidth={0.8} />
      {[
        [7, 7],
        [X.bw - 7, 7],
        [7, X.bh - 7],
        [X.bw - 7, X.bh - 7],
      ].map(([cx, cy], i) => (
        <path key={i} d={`M${cx} ${cy! - 3.5}l3.5 3.5-3.5 3.5-3.5-3.5z`} fill="rgb(220 245 240 / 0.5)" />
      ))}
    </>
  );
}

/** The ferry route: a dotted sea lane and a small boat half way. */
function Ferry({ X, a, b }: { X: MapLayout; a: { x: number; y: number }; b: { x: number; y: number } }) {
  const p = X.P(a);
  const q = X.P(b);
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2;
  const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
  const turn = ang > 90 || ang < -90 ? ang + 180 : ang;
  return (
    <g data-rt-ferry="">
      <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#9fd2ff" strokeWidth={2} strokeDasharray="1 6" strokeLinecap="round" opacity={0.9} />
      <g transform={`translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${turn.toFixed(1)})`}>
        <path d="M-10 -1 L10 -1 L6 5 L-7 5Z" fill="#e8f4ff" stroke="#0b2a4a" strokeWidth={1} />
        <rect x={-4} y={-7} width={7} height={6} rx={1.2} fill="#9fd2ff" stroke="#0b2a4a" strokeWidth={0.8} />
      </g>
    </g>
  );
}

/** Toll badges where the drawn legs cross the river ("Ferry" on the free route). */
function Tolls({ X, puzzle, order, closed }: { X: MapLayout; puzzle: RoundTripPuzzleData; order: readonly number[]; closed: boolean }) {
  const river = puzzle.river;
  if (!river) return null;
  const pts = closed ? [...order, order[0]!] : order;
  const out: ReactNode[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const ia = pts[i]!;
    const ib = pts[i + 1]!;
    const a = puzzle.towns[ia]!;
    const b = puzzle.towns[ib]!;
    if (!riverCrossings(river, a, b)) continue;
    const f = puzzle.ferry;
    const free = Boolean(f && ((f[0] === ia && f[1] === ib) || (f[0] === ib && f[1] === ia)));
    // The crossing point: halve the leg until the side changes.
    const side = (u: number) => Math.sign(a.y + (b.y - a.y) * u - riverYAt(river, a.x + (b.x - a.x) * u));
    const s0 = side(0);
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      if (side(mid) === s0) lo = mid;
      else hi = mid;
    }
    const p = X.P({ x: a.x + (b.x - a.x) * lo, y: a.y + (b.y - a.y) * lo });
    const w = free ? 52 : 40;
    out.push(
      <g key={i} data-rt-toll={free ? "ferry" : "paid"}>
        <rect x={p.x - w / 2} y={p.y - 11} width={w} height={22} rx={11} fill={free ? "#0d3a3e" : "#0b2c4d"} stroke={free ? "#7fefff" : "#4fa3ff"} strokeWidth={1.6} />
        <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={12} fontWeight={800} fill={free ? "#dffbff" : "#cfe6ff"}>
          {free ? "Ferry" : `+${puzzle.tollKm ?? 20}`}
        </text>
      </g>,
    );
  }
  return <>{out}</>;
}

/** The leg home from the open end, dashed (its cost, tolls in, is the figure slot's "Way home"). */
function WayHome({ X, from, to }: { X: MapLayout; from: { x: number; y: number }; to: { x: number; y: number } }) {
  const p = X.P(from);
  const q = X.P(to);
  return (
    <g data-rt-way-home="" pointerEvents="none">
      <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#cfe6ff" strokeWidth={1.8} strokeDasharray="2 6" strokeLinecap="round" opacity={0.75} />
    </g>
  );
}

interface TownMarks {
  joined: (i: number) => boolean;
  lit?: ((i: number) => boolean) | null;
  missed?: ((i: number) => boolean) | null;
  startRing?: boolean;
  next?: number | null;
}

/** One town: a silver medallion with an enamel face; Start carries a flag. */
function Town({ id, X, p, i, st }: { id: string; X: MapLayout; p: { x: number; y: number }; i: number; st: TownMarks }) {
  const ref = (k: string) => `url(#${id}${k})`;
  const c = X.P(p);
  const lit = st.lit?.(i) ?? false;
  const joined = st.joined(i);
  const missed = st.missed?.(i) ?? false;
  const next = st.next === i;
  const up = c.y > 40;
  const fy = up ? c.y - 11 : c.y + 11;
  const lx = c.x + 16;
  const ly = fy + (up ? -6 : 13);
  const right = lx + 34 < X.bw - 4;
  return (
    <g data-town={i} data-joined={joined ? "" : undefined}>
      {lit ? <circle cx={c.x} cy={c.y} r={24} fill={ref("halo")} /> : null}
      {next ? <circle cx={c.x} cy={c.y} r={REACH} fill="rgb(127 239 255 / 0.1)" stroke="rgb(127 239 255 / 0.75)" strokeWidth={1.4} strokeDasharray="4 3" data-rt-reach="" /> : null}
      <ellipse cx={c.x + 1} cy={c.y + 3} rx={9.5} ry={6} fill="#000" opacity={0.6} filter={ref("soft")} />
      {missed ? (
        <circle cx={c.x} cy={c.y} r={9.5} fill="#2a1018" stroke={RED} strokeWidth={2.2} strokeDasharray="3.5 2.5" data-rt-missed="" />
      ) : (
        <>
          <circle cx={c.x} cy={c.y} r={10} fill={ref("silver")} />
          <circle cx={c.x} cy={c.y} r={7} fill={lit ? "#f6feff" : joined ? ref("enamel") : ref("ink")} stroke="rgb(20 40 50 / 0.8)" strokeWidth={0.8} />
          {!joined && !lit ? (
            <>
              <circle cx={c.x} cy={c.y} r={4.3} fill="none" stroke="rgb(210 235 245 / 0.55)" strokeWidth={0.8} />
              <circle cx={c.x} cy={c.y} r={1.4} fill="rgb(220 240 250 / 0.8)" />
            </>
          ) : null}
          <circle cx={c.x - 3.2} cy={c.y - 3.6} r={1.6} fill="#fff" opacity={0.9} />
        </>
      )}
      {i === 0 ? (
        <>
          <path d={`M${c.x} ${c.y + (up ? -9 : 9)}V${fy + (up ? -15 : 15)}`} stroke="#eef2ff" strokeWidth={2} strokeLinecap="round" />
          <path d={`M${c.x} ${fy + (up ? -15 : 15)}l13 4.5l-13 4.5z`} fill="var(--category-logic)" stroke="#073c36" strokeWidth={0.8} />
          {st.startRing ? (
            <>
              <circle cx={c.x} cy={c.y} r={15} fill="none" stroke="var(--category-logic)" strokeWidth={2.2} opacity={0.9} />
              <circle cx={c.x} cy={c.y} r={21} fill="none" stroke="var(--category-logic)" strokeWidth={1.4} opacity={0.45} />
            </>
          ) : null}
          <text
            x={right ? lx : c.x - 8}
            y={ly}
            textAnchor={right ? "start" : "end"}
            fontSize={12}
            fontWeight={800}
            fill="#eef2ff"
            stroke="#06121d"
            strokeWidth={3}
            paintOrder="stroke"
            letterSpacing={0.4}
          >
            Start
          </text>
        </>
      ) : null}
    </g>
  );
}

export interface MapView {
  order: readonly number[];
  closed: boolean;
  finish?: "win" | "loss" | null;
  /** On a win: how many towns the light has reached, in loop order. */
  lit?: number;
  /** The pen (board px) and the town it heads for; null while not drawing. */
  pen?: { x: number; y: number; finger?: { x: number; y: number } | null } | null;
  next?: number | null;
  cross?: boolean;
  /** The reveal: the best loop as a gold ghost and your detour legs in orange. */
  best?: readonly number[] | null;
  tag?: { at: { x: number; y: number }; text: string } | null;
  /** roundTripRev 2: the leg the pen is drawing, priced with its tolls (km); else its plain length. */
  penKm?: number | null;
  /** roundTripRev 2: draw the leg straight home from the open end. */
  wayHome?: boolean;
  /** The river's note in the corner (live and level pictures). */
  riverNote?: boolean;
}

/** The map with a loop on it, drawn into a w × h board (the silver frame centred in it). */
export function RoundTripMap({
  puzzle,
  view,
  w,
  h,
  uid,
  label,
  svgRef,
  handlers,
  legend,
}: {
  puzzle: RoundTripPuzzleData;
  view: MapView;
  w: number;
  h: number;
  uid: string;
  label: string;
  svgRef?: React.Ref<SVGSVGElement>;
  handlers?: React.SVGProps<SVGSVGElement>;
  legend?: boolean;
}) {
  const legendH = legend ? 26 : 0;
  const X = roundTripLayout(w, h - legendH);
  const ox = (w - X.bw) / 2;
  const oy = (h - legendH - X.bh) / 2;
  const id = `rt${uid}`;
  const ref = (k: string) => `url(#${id}${k})`;
  const { towns } = puzzle;
  const n = towns.length;
  const order = view.order;
  const legs = view.closed ? n : order.length - 1;
  const vis = new Set(order);
  const finish = view.finish ?? null;
  const dim = finish === "loss";
  const win = finish === "win";
  const d = pathD(X, puzzle, order, view.closed);
  const bestEdges = view.best ? new Set(view.best.map((a, i) => edgeKey(a, view.best![(i + 1) % view.best!.length]!))) : null;
  const litSet = new Set(win ? [...order, 0].slice(0, (view.lit ?? n + 1) + 1) : []);
  const crosses = view.cross ? legCrossings(towns, order, view.closed) : [];
  const open = order[order.length - 1]!;
  const openPt = X.P(towns[open]!);
  const pen = view.pen ?? null;
  const penLegKm = pen ? Math.hypot(pen.x - ox - openPt.x, pen.y - oy - openPt.y) / X.sc : 0;
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      role="img"
      aria-label={label}
      className="rt-svg"
      data-rt-map=""
      data-legs={legs}
      data-closed={view.closed ? "" : undefined}
      data-minpx={minTownPx(puzzle, X).toFixed(1)}
      {...handlers}
    >
      <Defs id={id} win={win} />
      <g transform={`translate(${ox.toFixed(1)} ${oy.toFixed(1)})`} data-rt-board="">
        <Sheet id={id} X={X} puzzle={puzzle} />
        {view.best ? (
          <g data-rt-best="">
            <path d={pathD(X, puzzle, view.best, true)} fill="none" stroke="var(--jz-gold)" strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" opacity={0.4} />
            <path d={pathD(X, puzzle, view.best, true)} fill="none" stroke="var(--jz-gold)" strokeWidth={2.4} strokeLinejoin="round" strokeDasharray="2 5" strokeLinecap="round" opacity={0.95} />
          </g>
        ) : null}
        {legs > 0 ? (
          <g data-rt-loop="">
            <path d={d} fill="none" stroke="#000" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" opacity={0.5} filter={ref("soft")} transform="translate(1.5 3)" />
            {!dim ? <path d={d} fill="none" stroke={LOOP_GLOW} strokeWidth={win ? 14 : 10} strokeLinejoin="round" strokeLinecap="round" opacity={win ? 0.6 : 0.42} filter={ref("bloom")} /> : null}
            <path d={d} fill="none" stroke={dim ? "#5d828c" : LOOP} strokeWidth={view.best ? 3.2 : 3.8} strokeLinejoin="round" strokeLinecap="round" />
            {!dim ? <path d={d} fill="none" stroke="#ffffff" strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round" opacity={0.75} /> : null}
            {win && view.lit !== undefined && view.lit < n + 1 ? (
              <>
                <path d={pathD(X, puzzle, [...order, 0].slice(0, Math.max(0, view.lit) + 1), false)} fill="none" stroke="#ffffff" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" opacity={0.55} filter={ref("bloom")} />
                <path d={pathD(X, puzzle, [...order, 0].slice(0, Math.max(0, view.lit) + 1), false)} fill="none" stroke="#ffffff" strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" opacity={0.95} />
              </>
            ) : null}
            {bestEdges
              ? order.map((a, i) => {
                  const b = order[(i + 1) % order.length]!;
                  if (!view.closed && i + 1 >= order.length) return null;
                  if (bestEdges.has(edgeKey(a, b))) return null;
                  const p = X.P(towns[a]!);
                  const q = X.P(towns[b]!);
                  return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={DETOUR} strokeWidth={4.2} strokeLinecap="round" data-rt-detour="" />;
                })
              : null}
          </g>
        ) : null}
        {pen ? (
          <line x1={openPt.x} y1={openPt.y} x2={pen.x - ox} y2={pen.y - oy} stroke={LOOP} strokeWidth={3} strokeDasharray="6 5" strokeLinecap="round" opacity={0.9} data-rt-band="" />
        ) : null}
        {dim && !view.closed ? (
          <line x1={openPt.x} y1={openPt.y} x2={X.P(towns[0]!).x} y2={X.P(towns[0]!).y} stroke={RED} strokeWidth={2.2} strokeDasharray="3 6" strokeLinecap="round" opacity={0.8} data-rt-home="" />
        ) : null}
        {view.wayHome ? <WayHome X={X} from={towns[open]!} to={towns[0]!} /> : null}
        <Tolls X={X} puzzle={puzzle} order={order} closed={view.closed} />
        {crosses.map((c, i) => {
          const p = X.P(c);
          return (
            <g key={i} data-rt-cross="">
              <circle cx={p.x} cy={p.y} r={13} fill="rgb(255 90 110 / 0.22)" stroke={RED} strokeWidth={2.6} />
              <path d={`M${p.x - 5} ${p.y - 5}l10 10M${p.x + 5} ${p.y - 5}l-10 10`} stroke="#ffd0d6" strokeWidth={2.6} strokeLinecap="round" />
            </g>
          );
        })}
        {towns.map((t, i) => (
          <Town
            key={i}
            id={id}
            X={X}
            p={t}
            i={i}
            st={{
              joined: (k) => vis.has(k) || (view.closed && k === 0),
              lit: win ? (k) => litSet.has(k) : null,
              missed: dim ? (k) => !vis.has(k) : null,
              startRing: order.length === 1 && !view.best && !finish,
              next: view.next ?? null,
            }}
          />
        ))}
        {dim && !view.closed ? (
          <g data-rt-open-end="">
            <circle cx={openPt.x} cy={openPt.y} r={14} fill="none" stroke={RED} strokeWidth={3} />
            <circle cx={openPt.x} cy={openPt.y} r={20} fill="none" stroke={RED} strokeWidth={1.6} opacity={0.5} />
          </g>
        ) : null}
        {dim ? <rect x={0} y={0} width={X.bw} height={X.bh} rx={12} fill="rgb(2 6 12 / 0.25)" /> : null}
        {win ? <rect x={0} y={0} width={X.bw} height={X.bh} rx={12} fill="rgb(127 239 255 / 0.05)" /> : null}
        {view.riverNote && puzzle.river ? (
          <g data-rt-river-note="">
            <rect x={10} y={X.bh - 32} width={puzzle.ferry ? 214 : 150} height={22} rx={11} fill="rgb(4 12 22 / 0.86)" stroke="#4fa3ff" strokeWidth={1.2} />
            <text x={10 + (puzzle.ferry ? 214 : 150) / 2} y={X.bh - 16.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#cfe6ff">
              {puzzle.ferry ? `River +${puzzle.tollKm ?? 20} km a crossing, ferry free` : `River: +${puzzle.tollKm ?? 20} km a crossing`}
            </text>
          </g>
        ) : null}
        {view.tag ? (
          <g data-rt-tag="">
            <rect x={X.P(view.tag.at).x - 27} y={X.P(view.tag.at).y - 26} width={54} height={22} rx={11} fill="#2a1606" stroke={DETOUR} strokeWidth={1.6} />
            <text x={X.P(view.tag.at).x} y={X.P(view.tag.at).y - 10.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffd2b0">
              {view.tag.text}
            </text>
          </g>
        ) : null}
      </g>
      {pen ? (
        <g data-rt-pen="" pointerEvents="none">
          <circle cx={pen.x} cy={pen.y} r={12} fill={ref("halo")} />
          <circle cx={pen.x} cy={pen.y} r={4.2} fill="#ffffff" />
          <circle cx={pen.x} cy={pen.y} r={7.5} fill="none" stroke="#bff8ff" strokeWidth={1.4} />
          {pen.finger ? (
            <>
              <line x1={pen.x} y1={pen.y + 10} x2={pen.finger.x} y2={pen.finger.y - 20} stroke="rgb(220 250 255 / 0.55)" strokeWidth={1.3} strokeDasharray="2 3" />
              <circle cx={pen.finger.x} cy={pen.finger.y} r={20} fill="rgb(255 255 255 / 0.08)" stroke="rgb(255 255 255 / 0.55)" strokeWidth={1.5} />
            </>
          ) : null}
          <rect x={pen.x - 31} y={Math.max(14, pen.y - 26) - 12} width={62} height={24} rx={12} fill="rgb(4 14 22 / 0.9)" stroke="rgb(127 239 255 / 0.7)" strokeWidth={1.2} />
          <text x={pen.x} y={Math.max(14, pen.y - 26) + 4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#dffbff" data-rt-leg="">
            {`+${Math.round(view.penKm ?? penLegKm)} km`}
          </text>
        </g>
      ) : null}
      {legend ? <Legend w={w} y={h - 8} /> : null}
    </svg>
  );
}

function Legend({ w, y }: { w: number; y: number }) {
  const items: [string, string, string][] = [
    ["Best loop", "var(--jz-gold)", "2 4"],
    ["Your loop", LOOP, ""],
    ["Your detour", DETOUR, ""],
  ];
  const step = Math.min(118, (w - 16) / 3);
  const x0 = (w - step * 3) / 2 + 6;
  return (
    <g data-rt-legend="">
      {items.map(([t, col, dash], i) => {
        const x = x0 + i * step;
        return (
          <g key={t}>
            <line x1={x} y1={y - 4} x2={x + 18} y2={y - 4} stroke={col} strokeWidth={4} strokeDasharray={dash || undefined} strokeLinecap="round" />
            <text x={x + 24} y={y} fontSize={12} fontWeight={700} fill="#d9e4f5">
              {t}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The closest two towns on the board (px), for the drawing checks. */
function minTownPx(p: RoundTripPuzzleData, X: MapLayout): number {
  let mn = Infinity;
  for (let i = 0; i < p.towns.length; i++)
    for (let j = i + 1; j < p.towns.length; j++) mn = Math.min(mn, legDistanceKm(p.towns[i]!, p.towns[j]!) * X.sc);
  return mn;
}

/* -------------------------------------------------------------------------- */
/*  The stage                                                                  */
/* -------------------------------------------------------------------------- */

type Finish = { kind: "win" | "loss"; t: number } | null;

/** Decodes a stored log for display (the stored score is the server's). */
function replayFor(puzzle: RoundTripPuzzleData, answer: string | null) {
  return roundTripReplayOf(puzzle, roundTripEventsOf(puzzle, answer ?? ""));
}

/** The column's rule between the arena and the dock (styles.css: 12 px), and a spare px. */
const ARENA_TO_DOCK = 12;
const SLACK = 2;

function Stage({ puzzle, stateKey, phaseStartedAt, roundNow, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: RoundTripPuzzleData | null = puzzle.type === "roundtrip" ? puzzle : null;
  const [events, setEvents] = useStageState<RoundTripEvent[]>(stateKey ?? "roundtrip", "roundTripLog", () => []);
  const sent = useRef(false);
  // The log as last written (pointer moves can arrive before React re-renders with it).
  const logRef = useRef(events);
  logRef.current = events;
  const live = useInFrame();
  const clock = () => Math.max(0, Math.round((roundNow ? roundNow() : serverNow()) - phaseStartedAt));
  const replay = useMemo(() => (data ? roundTripReplayOf(data, events) : null), [data, events]);
  const costs = useMemo(() => (data ? roundTripCosts(data) : null), [data]);

  // The board's free space: the column less the dock, the tray pad and the figure slot (as Common Ground measures it).
  const columnRef = useRef<HTMLDivElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const column = columnRef.current;
    if (!live || !column) return;
    const measure = () => {
      const w = column.clientWidth;
      const dock = dockRef.current?.offsetHeight ?? 50;
      const h = Math.floor(column.clientHeight - dock - ARENA_TO_DOCK - 2 * BOARD_TRAY_PAD - (FIGURE_SLOT_H + 2 * FIGURE_GAP) - SLACK);
      if (w <= 0 || h <= 0) return;
      setSpace((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(column);
    return () => ro.disconnect();
  }, [live]);

  const send = (log: RoundTripEvent[]) => {
    if (sent.current) return;
    sent.current = true;
    onSubmit(encodeRoundTrip(log));
  };
  useEffect(() => {
    if (locked) send(logRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);

  // The finish on the board: its clock in seconds, held at its end.
  const [finish, setFinish] = useState<Finish>(null);
  const run = (kind: "win" | "loss", reduced: boolean, seconds: number) => {
    if (reduced || typeof requestAnimationFrame === "undefined") {
      setFinish({ kind, t: 99 });
      return;
    }
    const start = performance.now();
    const step = () => {
      const t = (performance.now() - start) / 1000;
      setFinish({ kind, t: t >= seconds ? 99 : t });
      if (t < seconds) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  useBoardFinish({
    replacesTally: true,
    win: (ctx) => {
      lightBoardFinish(ctx);
      soundCue("roundtrip.win");
      run("win", ctx.reduced, WIN_SECONDS);
      return ctx.reduced ? BOARD_FINISH_REDUCED_MS : Math.round(WIN_SECONDS * 1000);
    },
    loss: (ctx) => {
      lightBoardFinish(ctx);
      soundCue("roundtrip.loss");
      run("loss", ctx.reduced, LOSS_SECONDS);
      return ctx.reduced ? BOARD_FINISH_REDUCED_MS : Math.round(LOSS_SECONDS * 1000);
    },
  });

  // The drag: the pen in board px (null while no finger is down).
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drag = useRef<{ x0: number; y0: number; moved: number } | null>(null);
  const [pen, setPen] = useState<{ x: number; y: number; finger: { x: number; y: number } } | null>(null);

  const n = data?.towns.length ?? 0;
  const order = replay?.order ?? [0];
  const closed = replay?.closed ?? false;
  const kind = finish?.kind ?? null;
  const agreed = usesRoundTripAgreed(data);
  /** The leg home, tolls in, once there is a way out to compare it with. */
  const homeKm = agreed && costs && !closed && order.length > 2 ? costs[order[order.length - 1]!]![0]! : null;
  // roundTripRev 2: Undo or Clear on a closed loop warns first and acts on the second press.
  const [armed, setArmed] = useState<"undo" | "clear" | null>(null);
  const lenKm = costs ? (closed ? loopLengthKm(costs, order) : pathLengthKm(costs, order)) : 0;
  const bestKm = data?.bestKm ?? 0;
  const townsJoined = closed ? n : order.length;
  const figureShown = useFrameFigure(
    data
      ? kind === "win" || closed
        ? { value: km(lenKm), unit: "km", cols: [{ label: "Best", value: `${km(bestKm)} km` }, { label: "Over", value: formatOver(lenKm / bestKm - 1) }], ...(agreed && kind !== "win" ? {} : { tone: "gold" as const }) }
        : {
            value: km(lenKm),
            unit: "km",
            cols: [
              { label: "Best", value: `${km(bestKm)} km` },
              // roundTripRev 2: the way home takes the towns' place once there is one to weigh (the map shows the towns).
              homeKm !== null && !kind ? { label: "Way home", value: `+${km(homeKm)} km` } : { label: "Towns", value: `${townsJoined} / ${n}` },
            ],
            ...(kind === "loss" ? { tone: "warn" as const } : {}),
          }
      : null,
  );

  // Z / Backspace undo a leg, R clears, F finishes a closed loop (desktop); the handlers are set below once the map is known.
  const keysRef = useRef<{ undo: () => void; clear: () => void; finish: () => void } | null>(null);
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r" || (key === "f" && agreed);
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "f") keysRef.current?.finish();
    else if (key === "r") keysRef.current?.clear();
    else keysRef.current?.undo();
    return true;
  });
  if (!data || !replay || !costs) return null;

  const w = live && space ? space.w : 340;
  const h = live && space ? space.h : 440;
  const X = roundTripLayout(w, h);
  const ox = (w - X.bw) / 2;
  const oy = (h - X.bh) / 2;
  /** Input is open; the pen also needs an open loop. */
  const playing = !locked && !sent.current && !finish;
  const active = playing && !closed;

  const toBoard = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: ((clientX - r.left) / r.width) * w, y: ((clientY - r.top) / r.height) * h };
  };
  const townPx = (i: number) => {
    const q = X.P(data.towns[i]!);
    return { x: q.x + ox, y: q.y + oy };
  };
  /** The town the pen is in reach of that the loop can take next: an unjoined town, or Start when all are joined. */
  const reachable = (p: { x: number; y: number }, within: number, current: readonly number[]): number | null => {
    let best: number | null = null;
    let bestD = within;
    const all = current.length === n;
    for (let i = 0; i < n; i++) {
      if (i === 0 ? !all : current.includes(i)) continue;
      const q = townPx(i);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  const append = (e: RoundTripEvent) => {
    const next = [...logRef.current, e];
    logRef.current = next;
    setEvents(next);
    onDraftAnswer?.(encodeRoundTrip(next));
    return next;
  };

  const track = (finger: { x: number; y: number }, current: RoundTripEvent[]): RoundTripEvent[] => {
    const d = drag.current;
    if (!d) return current;
    d.moved = Math.max(d.moved, Math.hypot(finger.x - d.x0, finger.y - d.y0));
    const lift = PEN_LIFT * Math.min(1, d.moved / LIFT_EASE);
    const p = { x: finger.x, y: finger.y - lift };
    setPen({ ...p, finger });
    let log = current;
    // Join every town the pen is in reach of (passing over a town joins it, as the design says).
    for (let guard = 0; guard < n + 1; guard++) {
      const r = roundTripReplayOf(data, log);
      if (r.closed) break;
      const town = reachable(p, REACH, r.order);
      if (town === null) break;
      const t = Math.max(clock(), log[log.length - 1]?.t ?? 0);
      log = [...log, { k: "join", town, t }];
      if (town === 0) {
        logRef.current = log;
        setEvents(log);
        soundCue("roundtrip.close");
        drag.current = null;
        setPen(null);
        // roundTripRev 2: the round waits for Finish (or the clock), so the draft holds the closed loop meanwhile.
        if (agreed) onDraftAnswer?.(encodeRoundTrip(log));
        else send(log);
        return log;
      }
      soundCue("roundtrip.join");
    }
    if (log !== current) {
      logRef.current = log;
      setEvents(log);
      onDraftAnswer?.(encodeRoundTrip(log));
    }
    return log;
  };

  const handlers: React.SVGProps<SVGSVGElement> = active
    ? {
        style: { touchAction: "none", overscrollBehavior: "none" },
        onPointerDown: (event) => {
          const at = toBoard(event.clientX, event.clientY);
          if (!at) return;
          event.preventDefault();
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // Capture is a nicety; moves still arrive without it.
          }
          drag.current = { x0: at.x, y0: at.y, moved: 0 };
          setPen({ x: at.x, y: at.y, finger: at });
        },
        onPointerMove: (event) => {
          if (!drag.current) return;
          const at = toBoard(event.clientX, event.clientY);
          if (at) track(at, logRef.current);
        },
        onPointerUp: () => {
          drag.current = null;
          setPen(null);
        },
        onPointerCancel: () => {
          drag.current = null;
          setPen(null);
        },
      }
    : {};

  const canUndo = (agreed ? playing : active) && order.length > 1;
  const canClear = canUndo;
  /** On a closed loop the first press only warns: a new close takes a new speed time. */
  const warned = (what: "undo" | "clear") => {
    if (!closed || armed === what) {
      setArmed(null);
      return true;
    }
    setArmed(what);
    return false;
  };
  const undo = () => {
    if (!canUndo || !warned("undo")) return;
    soundCue("roundtrip.undo");
    append({ k: "undo", t: Math.max(clock(), logRef.current[logRef.current.length - 1]?.t ?? 0) });
  };
  const clear = () => {
    if (!canClear || !warned("clear")) return;
    soundCue("roundtrip.clear");
    append({ k: "clear", t: Math.max(clock(), logRef.current[logRef.current.length - 1]?.t ?? 0) });
  };
  const canFinish = agreed && playing && closed;
  const finishRound = () => {
    if (!canFinish) return;
    const last = logRef.current[logRef.current.length - 1]?.t ?? 0;
    const log: RoundTripEvent[] = [...logRef.current, { k: "finish", t: Math.max(clock(), last) }];
    logRef.current = log;
    setEvents(log);
    send(log);
  };
  keysRef.current = { undo, clear, finish: finishRound };

  const ft = finish?.t ?? 0;
  const lit = kind === "win" ? Math.floor(lerp(0, n + 1, Math.min(1, ft / (WIN_SECONDS * 0.85)))) : undefined;
  // Crossed legs are never in the best loop on a flat map; with the Expert tolls they can be, so no hint there.
  // roundTripRev 2 rings them at every level, as something to look at again and never as a promise of a saving.
  const crosses = data.river && !agreed ? [] : legCrossings(data.towns, order, closed);
  const next = pen ? reachable(pen, REACH * 2.2, order) : null;
  /** The live leg's price: the real leg once the pen is near a town, else as the pen draws it; tolls in both. */
  const penKmOf = (at: { x: number; y: number }): number => {
    const from = order[order.length - 1]!;
    if (next !== null) return costs[from]![next]!;
    return penLegCostKm(data, from, { x: ((at.x - ox - PAD) / X.sc) * RT_UNIT, y: ((at.y - oy - PAD) / X.sc) * RT_UNIT });
  };
  const crossHint = !agreed ? "Legs cross: a crossing is never in the best loop" : data.river ? "Legs cross here. Compare the cost, tolls included" : "Legs cross here. Look for another order";
  const hint = kind
    ? null
    : order.length === 1
      ? "Drag from Start through every town and home"
      : armed && closed && playing
        ? `${armed === "undo" ? "Undo opens the loop" : "Clear drops the loop"}: your speed time is lost. Press again to go on`
        : crosses.length
          ? crossHint
          : closed && playing
            ? "Loop closed. Finish, or undo to shorten it"
            : null;
  const hintTone = order.length === 1 || (!armed && !crosses.length) ? "start" : "cross";
  const twin = live && !figureShown ? <span data-figure-twin="" className="rt-twin">{`${km(lenKm)} km, best ${km(bestKm)} km`}</span> : null;
  const view: MapView = {
    order,
    closed,
    finish: kind,
    ...(lit !== undefined ? { lit } : {}),
    pen: pen && !kind ? pen : null,
    ...(agreed && pen ? { penKm: penKmOf(pen) } : {}),
    wayHome: !kind && homeKm !== null,
    next,
    cross: !kind && (agreed || !data.river),
    riverNote: true,
  };
  return (
    <div ref={columnRef} data-round-trip-stage="" data-stage-column="2" data-result={kind ?? undefined} className="rt-stage">
      <div data-game-arena="fixed" data-live={live ? "" : undefined} className="rt-arena" style={live && space ? { height: space.h } : undefined}>
        {twin}
        <RoundTripMap puzzle={data} view={view} w={w} h={h} uid="live" label={`Map of ${n} towns`} svgRef={svgRef} handlers={handlers} />
        {hint ? (
          <div className="rt-toast" data-tone={hintTone} aria-live="polite">
            <span className="rt-toast-dot" aria-hidden="true" />
            <span>{hint}</span>
          </div>
        ) : null}
      </div>
      <div ref={dockRef} data-game-controls="actions" data-logic-dock="roundtrip" className={LOGIC_DOCK_CLASS}>
        <button type="button" className="ldock-btn rt-dock-btn" disabled={!canUndo} onClick={undo}>
          <UndoIcon />
          {agreed ? (
            <span className="ldock-two">
              <span>Undo leg</span>
              <span className="ldock-cost" data-undo-cost="">
                {closed ? "resets speed" : "free"}
              </span>
            </span>
          ) : (
            "Undo leg"
          )}
        </button>
        <button type="button" className="ldock-btn rt-dock-btn" disabled={!canClear} onClick={clear}>
          <ResetIcon />
          Clear
        </button>
        {agreed ? (
          <button type="button" className="ldock-btn rt-dock-btn" disabled={!canFinish} onClick={finishRound}>
            Finish
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Reveal, intro, finish                                                      */
/* -------------------------------------------------------------------------- */

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "roundtrip") return null;
  const r = replayFor(puzzle, myAnswer);
  const C = roundTripCosts(puzzle);
  const n = puzzle.towns.length;
  const best = puzzle.solution && puzzle.solution.length === n ? puzzle.solution : null;
  const len = r.closed ? loopLengthKm(C, r.order) : pathLengthKm(C, r.order);
  // The detour tag: the first leg of yours not in the best loop, "+N km" (your loop less the best).
  let tag: MapView["tag"] = null;
  if (best && r.closed && len > puzzle.bestKm + 1e-6) {
    const edges = new Set(best.map((a, i) => edgeKey(a, best[(i + 1) % n]!)));
    for (let i = 0; i < n; i++) {
      const a = r.order[i]!;
      const b = r.order[(i + 1) % n]!;
      if (!edges.has(edgeKey(a, b))) {
        const ta = puzzle.towns[a]!;
        const tb = puzzle.towns[b]!;
        tag = { at: { x: (ta.x + tb.x) / 2, y: (ta.y + tb.y) / 2 }, text: `+${km(len - puzzle.bestKm)} km` };
        break;
      }
    }
  }
  return (
    <div data-round-trip-reveal="" className="rt-reveal">
      <p className="rt-reveal-line">
        <span>{r.closed ? `Yours ${km(len)} km` : `${r.order.length} of ${n} towns, loop open`}</span>
        <span className="rt-reveal-best">{`Best ${km(puzzle.bestKm)} km`}</span>
      </p>
      <RoundTripMap
        puzzle={puzzle}
        view={{ order: r.order, closed: r.closed, best, tag, finish: r.closed ? null : "loss" }}
        w={320}
        h={420}
        uid="reveal"
        label={r.closed ? "Your loop over the best loop" : "Your open loop and the best loop"}
        legend
      />
    </div>
  );
}

const INTRO = dealRoundTrip(ROUND_TRIP_INTRO_SEED, "normal");

/** The intro's still: the example map with its best loop drawn as a line of light. */
export function RoundTripIntroExample() {
  return (
    <div className="rt-intro" data-round-trip-intro="">
      <RoundTripMap puzzle={INTRO} view={{ order: INTRO.solution ?? [0], closed: true }} w={170} h={220} uid="intro" label="Example: one loop through every town" />
    </div>
  );
}

/** Stage 12's puzzle finish: towns joined, from the stage's draft or the stored log (display only). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "roundtrip") return null;
  const r = replayFor(puzzle, answer);
  const n = puzzle.towns.length;
  return count(r.closed ? n : r.order.length, n, "towns joined", { one: "town joined" });
}

export const roundTripPuzzle: PuzzleDefinition = {
  key: "roundtrip",
  name: gameDisplayName("roundtrip"),
  category: "logic",
  timeLimitMs: 75_000,
  revealMs: 8000,
  // The room's deal is the server's (generate.server.ts); this one is the intro's fixed example.
  generate: () => ({ ...INTRO, type: "roundtrip" }) satisfies RoundTripPuzzleData,
  check: (answer, puzzle) => puzzle.type === "roundtrip" && answer.startsWith(ROUND_TRIP_LOG_PREFIX) && replayFor(puzzle, answer).closed,
  revealHeading: "The best loop",
  introLine: (puzzle) => (puzzle.type === "roundtrip" ? `${puzzle.towns.length} towns${roundTripLevelOf(puzzle) === "expert" ? ", a river and a free ferry" : ""}` : null),
  IntroExample: RoundTripIntroExample,
  Stage,
  Reveal,
  achieved,
};
