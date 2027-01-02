/**
 * Counterweight's signed look (December 2026; docs/build-dec-2026/puzzle-finals.md "balance"): the scales standing in a
 * sunset, real chains on every level, the plates of the holes in use lit, the tray between the first scale and the next.
 * Drawing only: src/puzzles/balanceShared.tsx keeps the log, the rules and the controls, and lays its buttons over the
 * places `balanceLayout` gives. The finish (`BalanceFinish`) and the performance box (`BalanceBox`) are drawn here too.
 */
import { memo, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { numberArt } from "@/components/puzzles/number/overhaul";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { lineLength, scoreLength } from "@/components/puzzles/number/boxText";
import { pegDistance } from "@/lib/duel/balance";
import { span, useFinishClock } from "./looks";

/** One weight on a beam: `w` is its place in the tray, absent for a fixed one. */
export interface HungWeight {
  value: number;
  w?: number;
}

export interface ScaleView {
  pegs: number;
  on: ReadonlyMap<number, HungWeight>;
  left: number;
  right: number;
  /** The two sums are not shown (Expert). */
  hide?: boolean;
}

export interface ScaleGeometry {
  cx: number;
  /** Drawn size against a 390-wide scene. */
  k: number;
  beamY: number;
  footY: number;
  /** The radius of a hung weight. */
  r: number;
  holeX: (peg: number) => number;
  /** From the hole down to the weight's middle, and up to the plate's. */
  drop: (peg: number) => number;
  rise: (peg: number) => number;
  /** Half the beam's length. */
  half: number;
}

export interface BalanceLayout {
  width: number;
  height: number;
  k: number;
  cx: number;
  bars: { y: number; h: number }[];
  scales: ScaleGeometry[];
  tray: { y: number; h: number; x: number; w: number };
  slot: (w: number) => { x: number; y: number; r: number };
  trayR: number;
}

const HOLES: Record<number, { first: number; step: number; r: number; tilt: number }> = {
  6: { first: 41, step: 58, r: 23.4, tilt: 4.7 },
  8: { first: 31, step: 46, r: 21, tilt: 7.4 },
  10: { first: 23, step: 36, r: 19, tilt: 1.9 },
};

function geometry(pegs: number, cx: number, k: number, top: number, zone: number): ScaleGeometry {
  const holes = HOLES[pegs]!;
  const half = pegs / 2;
  const far = (peg: number) => pegs === 10 && pegDistance(peg, pegs) % 2 === 0;
  const wide = pegs === 10;
  return {
    cx,
    k,
    beamY: top + (wide ? 0.604 * zone - 25 : 0.346 * zone + 2.3),
    footY: top + zone,
    r: holes.r * k,
    half: 187 * k,
    holeX: (peg) => cx + k * (peg < half ? -1 : 1) * (holes.first + (pegDistance(peg, pegs) - 1) * holes.step),
    drop: (peg) => (wide ? (far(peg) ? 0.377 * zone + 9 : 0.226 * zone + 7.2) : 0.32 * zone + 8.6),
    rise: (peg) => (wide ? (far(peg) ? 8.3 + 0.058 * zone : 0.368 * zone - 19.5) : 24),
  };
}

/** The whole scene's places for `n` scales in a box: the bars, the scales and the tray under the first. */
export function balanceLayout(width: number, height: number, n: number, pegs: readonly number[], cups: number): BalanceLayout {
  const wide = Math.min(width, Math.max(460, height * 0.5));
  const k = wide / 390;
  const cx = width / 2;
  const short = Math.max(0, Math.min(1, (height - 615) / 177));
  const three = n > 2;
  const top = three ? 42 + 2 * short : 46;
  const barH = three ? 18 + 8 * short : 26;
  const trayH = (three ? 53 : 66) + 15 * short;
  const gaps = three ? [7, 6, 5] : [7, 9];
  const zone = (height - top - trayH - gaps.reduce((a, b) => a + b, 0) - 4) / n;
  const tops: number[] = [top];
  const trayY = top + zone + gaps[0]!;
  let y = trayY + trayH + gaps[1]!;
  for (let i = 1; i < n; i++) {
    tops.push(y);
    y += zone + (gaps[i + 1] ?? 0);
  }
  const pitch = Math.min(90, 368 / cups) * k;
  const slotR = Math.min(31 * k, pitch / 2, trayH / 2 - 4);
  return {
    width,
    height,
    k,
    cx,
    // Ink only (nothing is pressed on a bar): the lower ones stand a hair further down, as painted.
    bars: tops.map((t, i) => ({ y: t + (three ? i * (0.8 + 0.8 * short) : i * 0.7), h: barH })),
    scales: tops.map((t, i) => geometry(pegs[i]!, cx, k, t, zone)),
    tray: { y: trayY, h: trayH, x: cx - 186 * k, w: 372 * k },
    slot: (w) => ({ x: cx + (w - (cups - 1) / 2) * pitch, y: trayY + trayH / 2 + 3, r: slotR }),
    trayR: Math.min(23 * k, slotR * 0.8),
  };
}

/** How far a beam tips, degrees: towards the heavier side, by how much heavier, and always enough to see. */
export function lookTilt(pegs: number, left: number, right: number): number {
  if (left === right) return 0;
  const share = (right - left) / Math.max(3, Math.max(left, right) * 0.25);
  return Math.sign(share) * Math.max(0.35, Math.min(1, Math.abs(share))) * HOLES[pegs]!.tilt;
}

const dip = (g: ScaleGeometry, tilt: number, peg: number) => Math.tan((tilt * Math.PI) / 180) * (g.holeX(peg) - g.cx);

/** The drawing's own hair's breadth: the beams and plates are painted this far under the places the buttons use. */
const INK = 0.7;
/** The sun in the sky stands this share of the way down it (`.nl-sunset`). */
const SUN = 0.391;

const FACES = {
  mine: { light: "#d3fff1", mid: "#74ecc8", dark: "#239783", rim: ["#1d7f72", "#86cfba"], edge: "#2c7466", ringEdge: "#75851f", ring: ["#e2e6b6", "#b6bd80", "#a9b071"], shine: "#f7f8df" },
  fixed: { light: "#fffdf9", mid: "#dadce4", dark: "#8f98ab", rim: ["#7d8284", "#a3a6a8"], edge: "#555d62", ringEdge: "#74777a", ring: ["#d9dbdc", "#a9abad", "#9b9da0"], shine: "#ffffff" },
} as const;

/** The scene's paints, one set to a drawing (`id` keeps two drawings on one page apart). */
const Paints = memo(function Paints({ id }: { id: string }) {
  return (
    <defs>
      {(["mine", "fixed"] as const).map((kind) => (
        <g key={kind}>
          <linearGradient id={`${id}-${kind}`} x1="0.22" y1="0" x2="0.78" y2="1">
            <stop offset="0" stopColor={FACES[kind].light} />
            <stop offset="0.46" stopColor={FACES[kind].mid} />
            <stop offset="1" stopColor={FACES[kind].dark} />
          </linearGradient>
          <linearGradient id={`${id}-${kind}-rim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.35" stopColor={FACES[kind].rim[0]} />
            <stop offset="1" stopColor={FACES[kind].rim[1]} />
          </linearGradient>
          <linearGradient id={`${id}-${kind}-lip`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.15" stopColor={FACES[kind].edge} stopOpacity="0.15" />
            <stop offset="0.7" stopColor={FACES[kind].edge} />
          </linearGradient>
          <linearGradient id={`${id}-${kind}-ring`} x1="0" y1="0.2" x2="1" y2="0.6">
            <stop offset="0" stopColor={FACES[kind].ring[0]} />
            <stop offset="0.55" stopColor={FACES[kind].ring[1]} />
            <stop offset="1" stopColor={FACES[kind].ring[2]} />
          </linearGradient>
        </g>
      ))}
      <linearGradient id={`${id}-tube`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffeda6" />
        <stop offset="0.18" stopColor="#fbd98a" />
        <stop offset="0.45" stopColor="#dd9d4c" />
        <stop offset="0.66" stopColor="#a75c26" />
        <stop offset="0.82" stopColor="#87461b" />
        <stop offset="1" stopColor="#c08a47" />
      </linearGradient>
      <linearGradient id={`${id}-lit`} x1="0.3" y1="0" x2="0.62" y2="1">
        <stop offset="0" stopColor="#fff8b4" />
        <stop offset="0.36" stopColor="#ffe063" />
        <stop offset="0.7" stopColor="#ffb22b" />
        <stop offset="1" stopColor="#ffe063" />
      </linearGradient>
      <linearGradient id={`${id}-stem`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7c541f" /><stop offset="0.24" stopColor="#8a6128" /><stop offset="0.3" stopColor="#ffe88e" />
        <stop offset="0.5" stopColor="#f3d67c" /><stop offset="0.56" stopColor="#a86c2c" /><stop offset="1" stopColor="#6f3f16" />
      </linearGradient>
      <radialGradient id={`${id}-shade`}>
        <stop offset="0.82" stopColor="#3a1614" stopOpacity="0.62" />
        <stop offset="1" stopColor="#3a1614" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-pick`}>
        <stop offset="0.5" stopColor="#ffb84a" stopOpacity="0" />
        <stop offset="0.72" stopColor="#ffb84a" stopOpacity="0.55" />
        <stop offset="0.82" stopColor="#ff9f3a" stopOpacity="0.2" />
        <stop offset="1" stopColor="#ff9f3a" stopOpacity="0" />
      </radialGradient>
      <pattern id={`${id}-links`} width="6" height="5" patternUnits="userSpaceOnUse" x="-3">
        <rect width="6" height="5" fill="#5f401f" />
        <path d="M0.4 0V5M5.6 0V5" stroke="#7b5629" strokeWidth="0.8" />
        <path d="M1.55 4.5V2a1.45 1.35 0 0 1 2.9 0V4.5" fill="none" stroke="#f3e1a2" strokeWidth="1.1" />
      </pattern>
    </defs>
  );
});

/** A soft-edged shadow or glow of a plain shape: a few thin layers, so nothing on a moving scene needs a filter. */
const Soft = memo(function Soft({ x, y, w, h, r, grow, fill, opacity }: { x: number; y: number; w: number; h: number; r: number; grow: number; fill: string; opacity: number }) {
  const layers = 5;
  const each = 1 - (1 - opacity) ** (1 / layers);
  return (
    <g fill={fill} fillOpacity={each}>
      {Array.from({ length: layers }, (_, i) => {
        const out = grow * ((i + 0.5) / layers);
        return <rect key={i} x={x - out} y={y - out} width={w + out * 2} height={h + out * 2} rx={r + out} />;
      })}
    </g>
  );
});

/** The chain from a hole down to a weight's ring: its last link closes round the ring. */
const Chain = memo(function Chain({ id, length }: { id: string; length: number }) {
  return (
    <>
      <rect x="-3" y="0" width="6" height={length} rx="1.4" fill={`url(#${id}-links)`} />
      <path d={`M-2.6 ${length - 4}V${length - 1.4}a2.6 2.4 0 0 0 5.2 0V${length - 4}`} fill="#5f401f" stroke="#4e2f10" strokeWidth="0.8" />
      <path d={`M-1.5 ${length - 4.4}V${length - 1.6}a1.5 1.5 0 0 0 3 0V${length - 4.4}`} fill="none" stroke="#e8d496" strokeWidth="1.1" />
    </>
  );
});

/** A cast weight: its ring, its rim and its number. */
export const LookWeight = memo(function LookWeight({ id, x, y, r, value, mine, marked = false }: { id: string; x: number; y: number; r: number; value: number; mine: boolean; marked?: boolean }) {
  const kind = mine ? "mine" : "fixed";
  const face = FACES[kind];
  const ringY = y - 1.09 * r;
  const band = r * 0.565;
  return (
    <g>
      <circle cx={x + 0.6} cy={ringY + r * 0.09} r={band} fill="none" stroke="#3a1614" strokeOpacity="0.28" strokeWidth={r * 0.46} />
      <circle cx={x + 0.4} cy={y + r * 0.16} r={r * 1.09} fill={`url(#${id}-shade)`} />
      <circle cx={x} cy={ringY} r={band} fill="none" stroke={face.ringEdge} strokeWidth={r * 0.37} />
      <circle cx={x} cy={ringY} r={band} fill="none" stroke={`url(#${id}-${kind}-ring)`} strokeWidth={r * 0.23} />
      <path d={`M${x - band * 0.97} ${ringY + band * 0.42}A${band * 1.06} ${band * 1.06} 0 0 1 ${x + band * 0.25} ${ringY - band * 1.02}`} fill="none" stroke={face.shine} strokeOpacity="0.85" strokeWidth={r * 0.07} strokeLinecap="round" />
      <circle cx={x} cy={y + r * 0.05} r={r} fill={`url(#${id}-${kind}-rim)`} stroke={face.edge} strokeOpacity="0.5" strokeWidth="0.5" />
      <circle cx={x} cy={y - r * 0.045} r={r * 0.93} fill={`url(#${id}-${kind})`} stroke={`url(#${id}-${kind}-lip)`} strokeWidth="1.1" />
      {marked ? <circle cx={x} cy={y} r={r * 1.12} fill="none" stroke="var(--jz-gold)" strokeWidth="3" /> : null}
      <text x={x} y={y - r * 0.01} dy="0.36em" textAnchor="middle" fontSize={r * 1.23} fontWeight="900" fill="#10232b">{value}</text>
    </g>
  );
});

function Plate({ id, x, y, w, h, lit, value }: { id: string; x: number; y: number; w: number; h: number; lit: boolean; value: number }) {
  const left = x - w / 2;
  const top = y - h / 2;
  return (
    <g>
      <Soft x={left + 0.8} y={top + 2.4} w={w - 1.2} h={h - 1.2} r={3} grow={2.6} fill="#4a1c12" opacity={0.4} />
      {lit ? (
        <>
          <Soft x={left} y={top} w={w} h={h} r={3} grow={6} fill="#ffab2e" opacity={0.42} />
          <rect x={left + 0.4} y={top + 0.3} width={w - 0.8} height={h - 0.6} rx="2.8" fill="#fff3ae" stroke="#94702a" strokeWidth="0.7" />
          <rect x={left + 2.2} y={top + 2} width={w - 4.4} height={h - 4} rx="1.4" fill={`url(#${id}-lit)`} />
          <rect x={left + 3.2} y={top + 1.9} width={w - 8} height="1.9" rx="0.9" fill="#ffffff" fillOpacity="0.85" />
        </>
      ) : (
        <image href={numberArt("balance", "tag")} x={x - w * 0.556} y={y - h * 0.567} width={w * 1.111} height={h * 1.133} preserveAspectRatio="none" />
      )}
      <text x={x} y={y} dy="0.37em" textAnchor="middle" fontSize={h * 0.7} fontWeight="900" fill="#10232b">{value}</text>
    </g>
  );
}

/** One scale: its column and foot, the beam tipped by its forces, the plates over the holes and the weights on chains. */
export const LookScale = memo(function LookScale({ id, view, g, still, dropped, marks }: { id: string; view: ScaleView; g: ScaleGeometry; still: boolean; /** The weight just hung: it swings as it lands. */ dropped?: number | null; marks?: ReadonlySet<number> }) {
  const { cx, k, footY } = g;
  const beamY = g.beamY + INK;
  const tilt = lookTilt(view.pegs, view.left, view.right);
  const move = still ? undefined : "nl-tip";
  const tube = 14 * Math.min(1, k * 1.02);
  const footW = 99 * k;
  // Ten holes: the plates stand in two level rows on brass stems, and only the beam tips under them.
  const rows = view.pegs === 10;
  const plate = (peg: number) => <Plate id={id} x={g.holeX(peg)} y={(rows ? g.beamY : beamY) - g.rise(peg)} w={32 * k} h={26 * k} lit={view.on.has(peg)} value={pegDistance(peg, view.pegs)} />;
  return (
    <g>
      <Soft x={cx - footW / 2 + 3.4} y={footY - 8} w={footW - 5.6} h={8.4} r={1} grow={3.4} fill="#3f1a14" opacity={0.6} />
      <Soft x={cx - 5.4 * k} y={beamY} w={11.6 * k} h={footY - beamY - 18} r={1} grow={2.6} fill="#4a2214" opacity={0.34} />
      <image href={numberArt("balance", "column")} x={cx - 10 * k} y={beamY - 6} width={20 * k} height={(footY - beamY) * 1.03} preserveAspectRatio="none" />
      <image href={numberArt("balance", "foot")} x={cx - footW / 2 - 2} y={footY - 21} width={footW + 4} height="23" preserveAspectRatio="none" />
      <g className={move} style={{ transform: `rotate(${tilt}deg)`, transformOrigin: `${cx}px ${beamY}px` }}>
        <Soft x={cx - g.half + 2.5} y={beamY - 4} w={g.half * 2 - 4} h={14.5} r={3} grow={4} fill="#3f1512" opacity={0.66} />
        <image href={numberArt("balance", "beam")} x={cx - g.half} y={beamY - 11.4} width={g.half * 2} height="23" preserveAspectRatio="none" />
        <rect x={cx - g.half + 7.5} y={beamY - tube / 2 - 0.6} width={g.half * 2 - 15} height={tube} rx="5" fill={`url(#${id}-tube)`} />
        {Array.from({ length: view.pegs }, (_, peg) => (
          <circle key={peg} cx={g.holeX(peg)} cy={beamY} r="3.6" fill="#3f2116" stroke="#ffe7a8" strokeWidth="1.1" />
        ))}
      </g>
      <image href={numberArt("balance", "pivot")} x={cx - 15.9 * k} y={beamY - 15.9 * k} width={31.8 * k} height={31.8 * k} />
      {Array.from({ length: view.pegs }, (_, peg) => {
        const item = view.on.get(peg);
        const x = g.holeX(peg);
        const rise = g.rise(peg);
        const weightY = g.beamY + g.drop(peg) + (rows && pegDistance(peg, view.pegs) % 2 ? 1.2 : 0);
        return (
          <g key={peg}>
            <g className={move} style={{ transform: `translateY(${dip(g, tilt, peg)}px)` }}>
              {rows ? <rect x={x - 2} y={beamY - rise} width="4" height={rise - 2.4} fill={`url(#${id}-stem)`} /> : plate(peg)}
              {item ? (
                <g className={!still && item.w !== undefined && item.w === dropped ? "nl-hang" : undefined} style={{ transformOrigin: `${x}px ${beamY}px` }}>
                  <g transform={`translate(${x} ${beamY + 2})`}><Chain id={id} length={weightY - 1.42 * g.r - beamY + 3} /></g>
                  <LookWeight id={id} x={x} y={weightY} r={rows ? g.r * 1.02 : g.r} value={item.value} mine={item.w !== undefined} marked={item.w !== undefined && !!marks?.has(item.w)} />
                </g>
              ) : null}
            </g>
            {rows ? plate(peg) : null}
          </g>
        );
      })}
    </g>
  );
});

/** The turning force of one scale: its letter, the two sums and the two bars that grow out from the post. */
function ForceBar({ letter, view, y, h, k, cx }: { letter: string; view: ScaleView; y: number; h: number; k: number; cx: number }) {
  const max = Math.max(1, view.left, view.right);
  const at = (x: number) => cx + (x - 195) * k;
  const inner = view.hide ? [55, 198, 204, 347] as const : [76, 198, 204, 326] as const;
  const full = (inner[1] - inner[0]) * k;
  const line = 7;
  const mid = y + h / 2;
  const met = view.left === view.right && view.left > 0;
  return (
    <g data-met={met ? "" : undefined}>
      <rect x={at(14)} y={y} width={362 * k} height={h} rx="6.5" fill="#2c1d27" fillOpacity="0.855" stroke="#ffd9a8" strokeOpacity="0.27" />
      <text x={at(27)} y={mid} dy="0.36em" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff0cf">{letter}</text>
      {view.hide ? null : (
        <>
          <text x={at(54)} y={mid} dy="0.36em" textAnchor="middle" fontSize="14" fontWeight="800" fill="#ffffff">{view.left}</text>
          <text x={at(348)} y={mid} dy="0.36em" textAnchor="middle" fontSize="14" fontWeight="800" fill="#ffffff">{view.right}</text>
        </>
      )}
      <rect x={at(inner[0])} y={mid - line / 2} width={full} height={line} rx={line / 2} fill="#ffffff" fillOpacity="0.15" />
      <rect x={at(inner[2])} y={mid - line / 2} width={full} height={line} rx={line / 2} fill="#ffffff" fillOpacity="0.15" />
      <rect className="nl-force" x={at(inner[1]) - (full * view.left) / max} y={mid - line / 2} width={(full * view.left) / max} height={line} rx={line / 2} fill="#66ffdd" />
      <rect className="nl-force" x={at(inner[2])} y={mid - line / 2} width={(full * view.right) / max} height={line} rx={line / 2} fill="#ffcf70" />
    </g>
  );
}

const LETTERS = ["A", "B", "C", "D"] as const;

export interface TrayWeight {
  value: number;
  /** Hung somewhere: its slot stands empty. */
  hung: boolean;
}

/** The whole play scene behind the buttons. */
export const BalanceScene = memo(function BalanceScene({ layout, views, tray, picked, dropped, still }: { layout: BalanceLayout; views: readonly ScaleView[]; tray: readonly TrayWeight[]; picked: number | null; dropped: number | null; still: boolean }) {
  const id = `bl${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { width, height, k, cx, tray: rack } = layout;
  // From the first bar down: the count stands above it, over the sky alone.
  const top = layout.bars[0]!.y;
  // The cups are painted a touch under the middle of their buttons, and a weight sits a little low in its cup.
  const low = views.length > 2 ? 0.2 : 1.4;
  const cup = (w: number) => ({ x: layout.slot(w).x, y: layout.slot(w).y + low, r: Math.min(30 * k, layout.slot(w).r - 0.3) });
  return (
    <svg className="nl-layer" style={{ top, height: height - top, overflow: "visible" }} viewBox={`0 ${top} ${width} ${height - top}`} aria-hidden="true" data-balance-scene="">
      <Paints id={id} />
      <FinishLight layout={layout} views={views} on="sky" />
      <rect x={rack.x} y={rack.y + low * 0.55} width={rack.w} height={rack.h} rx="14" fill="#4a2a32" fillOpacity="0.9" />
      {tray.map((_, w) => {
        const s = cup(w);
        return <circle key={w} cx={s.x} cy={s.y} r={s.r} fill="#22171c" fillOpacity="0.88" stroke="#9a6340" strokeOpacity="0.65" strokeWidth="1" />;
      })}
      <FinishLight layout={layout} views={views} on="scales" />
      {/* From the foot up, each bar over its own scale: a plate raised by a tipped beam never covers the bar's letter, and a hung weight still lies over the next bar. */}
      {views
        .map((view, i) => (
          <g key={i}>
            <LookScale id={id} view={view} g={layout.scales[i]!} still={still} dropped={dropped} />
            <ForceBar letter={LETTERS[i]!} view={view} y={layout.bars[i]!.y} h={layout.bars[i]!.h} k={k} cx={cx} />
          </g>
        ))
        .reverse()}
      {tray.map((t, w) => {
        if (t.hung) return null;
        const s = cup(w);
        return (
          <g key={w}>
            {picked === w ? (
              <>
                <circle cx={s.x} cy={s.y} r={(s.r - 0.5) * 1.36} fill={`url(#${id}-pick)`} />
                <circle cx={s.x} cy={s.y} r={s.r - 0.5} fill="none" stroke="#ffcf73" strokeWidth="1.9" />
              </>
            ) : null}
            <LookWeight id={id} x={s.x} y={s.y + low} r={layout.trayR} value={t.value} mine />
          </g>
        );
      })}
      {picked !== null && tray[picked]?.hung ? <PickedRing id={id} layout={layout} views={views} w={picked} /> : null}
    </svg>
  );
});

/** A hung weight picked up again: the tray's gold ring round it. */
function PickedRing({ id, layout, views, w }: { id: string; layout: BalanceLayout; views: readonly ScaleView[]; w: number }) {
  for (const [i, view] of views.entries()) {
    for (const [peg, item] of view.on) {
      if (item.w !== w) continue;
      const { x, y } = weightAt(layout.scales[i]!, view, peg);
      const r = layout.scales[i]!.r + 3.5;
      return <g><circle cx={x} cy={y} r={r * 1.36} fill={`url(#${id}-pick)`} /><circle cx={x} cy={y} r={r} fill="none" stroke="#ffcf73" strokeWidth="2.1" /></g>;
    }
  }
  return null;
}

/** Where a hole and the weight under it stand with the beam as it is. */
export function holeAt(g: ScaleGeometry, view: ScaleView, peg: number): { x: number; y: number } {
  return { x: g.holeX(peg), y: g.beamY + dip(g, lookTilt(view.pegs, view.left, view.right), peg) };
}
export function weightAt(g: ScaleGeometry, view: ScaleView, peg: number): { x: number; y: number } {
  const hole = holeAt(g, view, peg);
  return { x: hole.x, y: hole.y + g.drop(peg) };
}

/** A free hole and a weight still on the tray that would have levelled a tilted scale, from what is on the screen. */
export function levellingHang(views: readonly ScaleView[], tray: readonly TrayWeight[]): { scale: number; peg: number; w: number } | null {
  for (const [scale, view] of views.entries()) {
    const gap = view.right - view.left;
    if (gap === 0) continue;
    for (const [w, t] of tray.entries()) {
      if (t.hung || Math.abs(gap) % t.value !== 0) continue;
      const far = Math.abs(gap) / t.value;
      const half = view.pegs / 2;
      if (far > half) continue;
      const peg = gap > 0 ? half - far : half + far - 1;
      if (!view.on.has(peg)) return { scale, peg, w };
    }
  }
  return null;
}

const ringPath = (x: number, y: number, r: number, sides: number) =>
  `M${Array.from({ length: sides }, (_, i) => { const a = ((i + 0.5) * 2 * Math.PI) / sides; return `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; }).join("L")}Z`;

/** Soft rays round a point, each a wide faint wedge with a finer one inside it. */
function rayPath(x: number, y: number, count: number, from: number, to: number, turn: number, share: number): string {
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = ((i + (i % 3) * 0.16) * 2 * Math.PI) / count + turn;
    const wide = (Math.PI / count) * share * (0.55 + (i % 4) * 0.2);
    const at = (r: number, angle: number) => `${(x + Math.cos(angle) * r).toFixed(1)} ${(y + Math.sin(angle) * r).toFixed(1)}`;
    d += `M${at(from, a - wide)}L${at(to, a - wide)}L${at(to, a + wide)}L${at(from, a + wide)}Z`;
  }
  return d;
}

// The wedges do not change shape. Rotate the painted group about its radial gradient
// instead of rebuilding and parsing 64 SVG subpaths per pivot on every frame.
const PivotRays = memo(function PivotRays({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <path d={rayPath(x, y, 32, 0, r, 0, 0.44)} opacity="0.3" />
      <path d={rayPath(x, y, 32, 0, r, 0, 0.24)} opacity="0.3" />
    </>
  );
});

/** The light round a pivot, kept to the pivot's own part of the screen. */
function Rays({ id, x, y, r, clip, turn, opacity, scale }: { scale: number; id: string; x: number; y: number; r: number; clip: string; turn: number; opacity: number }) {
  return (
    <g clipPath={`url(#${clip})`} opacity={opacity}>
      <g fill={`url(#${id})`} transform={`translate(${x} ${y}) rotate(${turn * 180 / Math.PI}) scale(${scale}) translate(${-x} ${-y})`}>
        <PivotRays x={x} y={y} r={r} />
      </g>
    </g>
  );
}

/** The parts of the screen the scales stand in, foot to foot; the first has the count over it too. */
function parts(layout: BalanceLayout): { top: number; bottom: number }[] {
  return layout.scales.map((g, i) => ({ top: i === 0 ? -60 : layout.scales[i - 1]!.footY + 2, bottom: i === layout.scales.length - 1 ? layout.height + 60 : g.footY + 2 }));
}

const PivotPaint = memo(function PivotPaint({ id, layout, over }: { id: string; layout: BalanceLayout; over: boolean }) {
  const { width, height, k, cx } = layout;
  const reach = 330 * k;
  const sun = height * SUN;
  return (
    <defs>
      <radialGradient id={`${id}-sun`}>
        <stop offset="0" stopColor="#fff8e4" stopOpacity="0.56" /><stop offset="0.27" stopColor="#fff8e4" stopOpacity="0.5" /><stop offset="0.31" stopColor="#fff6de" stopOpacity="0.4" />
        <stop offset="0.62" stopColor="#fff4d8" stopOpacity="0.2" /><stop offset="1" stopColor="#fff2d0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-beam`} gradientUnits="userSpaceOnUse" cx={cx} cy={sun} r={250 * k}>
        <stop offset="0.25" stopColor="#fff6d8" stopOpacity="0.16" /><stop offset="0.6" stopColor="#fff6d8" stopOpacity="0.1" /><stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
      </radialGradient>
      {parts(layout).map((part, i) => (
        <clipPath key={i} id={`${id}-part${i}`}>
          {over ? <rect x={cx - 181 * k} y={layout.bars[i]!.y} width={362 * k} height={layout.bars[i]!.h} rx="7" /> : <rect y={part.top} width={width} height={part.bottom - part.top} />}
        </clipPath>
      ))}
      {layout.scales.map((g, i) => (
        <radialGradient key={i} id={`${id}-ray${i}`} gradientUnits="userSpaceOnUse" cx={g.cx} cy={g.beamY} r={reach}>
          <stop offset="0" stopColor="#ffeeb4" stopOpacity="0.5" /><stop offset="0.2" stopColor="#fff0c4" stopOpacity="0.4" />
          <stop offset="0.6" stopColor="#fff2cf" stopOpacity="0.25" /><stop offset="1" stopColor="#fff2cf" stopOpacity="0" />
        </radialGradient>
      ))}
      <radialGradient id={`${id}-pivot`}>
        <stop offset="0" stopColor="#fff0b4" stopOpacity="0.8" /><stop offset="0.3" stopColor="#ffe08a" stopOpacity="0.42" /><stop offset="1" stopColor="#ffd676" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
});

/** The light that stands behind the scales while the finish runs: the sun over the sky, and rays from each level pivot. */
const FinishLight = memo(function FinishLight({ layout, views, on }: { layout: BalanceLayout; views: readonly ScaleView[]; on: "sky" | "scales" | "bars" }) {
  const id = `bg${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const clock = useFinishClock("balance", "both", on === "sky" ? 0.4 : 1);
  const sunRays = useMemo(() => on === "sky" && clock?.outcome.result === "win"
    ? rayPath(layout.cx, layout.height * SUN, 26, 62 * layout.k, 250 * layout.k, 0.05, 0.4)
    : undefined, [on, clock?.outcome.result, layout.cx, layout.height, layout.k]);
  if (!clock) return null;
  const { p } = clock;
  const over = on === "bars";
  const { height, k, cx } = layout;
  const burst = span(p, 0.08, 0.4);
  const settle = span(p, 0.72, 1);
  const reach = 330 * k;
  const sun = height * SUN;
  return (
    <g>
      <PivotPaint id={id} layout={layout} over={over} />
      {on === "sky" && clock.outcome.result === "win" ? (
        <g opacity={burst}>
          <circle cx={cx} cy={sun} r={232 * k} fill={`url(#${id}-sun)`} />
          <path d={sunRays} fill={`url(#${id}-beam)`} />
        </g>
      ) : null}
      {views.map((view, i) => {
        if (on === "sky" || view.left !== view.right) return null;
        const g = layout.scales[i]!;
        return (
          <g key={i}>
            <Rays id={`${id}-ray${i}`} x={g.cx} y={g.beamY} r={reach} scale={0.35 + 0.65 * burst} clip={`${id}-part${i}`} turn={i * 0.05 + p * 0.1} opacity={burst * (over ? 0.9 : 1) * (1 - 0.62 * settle)} />
            {over ? null : <circle cx={g.cx} cy={g.beamY} r={78 * k * (0.4 + 0.6 * burst)} fill={`url(#${id}-pivot)`} opacity={burst * (1 - 0.94 * settle)} />}
          </g>
        );
      })}
    </g>
  );
});

const BeamPaint = memo(function BeamPaint({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-burst`}>
        <stop offset="0" stopColor="#fff6cf" stopOpacity="0.95" />
        <stop offset="0.25" stopColor="#ffeeb6" stopOpacity="0.72" />
        <stop offset="0.6" stopColor="#ffe08e" stopOpacity="0.34" />
        <stop offset="1" stopColor="#ffd36a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff0a8" stopOpacity="0.9" />
        <stop offset="0.5" stopColor="#fff2b4" stopOpacity="0.8" />
        <stop offset="0.56" stopColor="#fbeec2" stopOpacity="0.62" />
        <stop offset="1" stopColor="#f3e4c4" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id={`${id}-warm`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffeb94" stopOpacity="0.85" />
        <stop offset="0.5" stopColor="#ffeea0" stopOpacity="0.75" />
        <stop offset="0.6" stopColor="#dba44c" stopOpacity="0.4" />
        <stop offset="1" stopColor="#c98f42" stopOpacity="0.25" />
      </linearGradient>
      <linearGradient id={`${id}-side`}>
        <stop offset="0" stopColor="#ffd35c" stopOpacity="0" /><stop offset="0.3" stopColor="#ffd35c" stopOpacity="0.16" /><stop offset="0.5" stopColor="#ffd35c" stopOpacity="0.55" />
        <stop offset="0.7" stopColor="#ffd35c" stopOpacity="0.16" /><stop offset="1" stopColor="#ffd35c" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-mint`}>
        <stop offset="0.58" stopColor="#6ff5d2" stopOpacity="0" /><stop offset="0.6" stopColor="#6ff5d2" stopOpacity="0.62" /><stop offset="0.76" stopColor="#6ff5d2" stopOpacity="0.26" /><stop offset="1" stopColor="#6ff5d2" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-gold`}>
        <stop offset="0.61" stopColor="#ffd35c" stopOpacity="0" /><stop offset="0.63" stopColor="#ffd35c" stopOpacity="0.62" /><stop offset="0.76" stopColor="#ffd35c" stopOpacity="0.26" /><stop offset="1" stopColor="#ffd35c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-mint-in`}><stop offset="0" stopColor="#8bffe2" stopOpacity="0.14" /><stop offset="0.5" stopColor="#8bffe2" stopOpacity="0.24" /><stop offset="1" stopColor="#8bffe2" stopOpacity="0.55" /></radialGradient>
      <radialGradient id={`${id}-gold-in`}><stop offset="0" stopColor="#ffe9a0" stopOpacity="0.1" /><stop offset="0.5" stopColor="#ffe9a0" stopOpacity="0.24" /><stop offset="1" stopColor="#ffe38a" stopOpacity="0.62" /></radialGradient>
      <radialGradient id={`${id}-pale`}>
        <stop offset="0.52" stopColor="#fff6d8" stopOpacity="0" /><stop offset="0.54" stopColor="#fff6d8" stopOpacity="0.62" /><stop offset="0.7" stopColor="#fff6d8" stopOpacity="0.24" /><stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-dim`}>
        {[[0, 1], [0.18, 0.86], [0.36, 0.42], [0.45, 0.16], [0.5, 0.02], [0.55, 0.16], [0.64, 0.42], [0.82, 0.86], [1, 1]].map(([at, share]) => <stop key={at} offset={at} stopColor="#04060c" stopOpacity={share} />)}
      </linearGradient>
      <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#04060c" stopOpacity="0" />
        <stop offset="0.12" stopColor="#04060c" stopOpacity="0.62" />
        <stop offset="0.24" stopColor="#04060c" stopOpacity="1" />
        <stop offset="1" stopColor="#04060c" stopOpacity="1" />
      </linearGradient>
    </defs>
  );
});

/**
 * The finish, as one function of how far it has run. A win: every beam turns to light, rays open from behind the pivots
 * (`FinishLight`), the light runs down the chains and the weights glow, then settle rimmed in gold. A loss: the level
 * scale keeps a shaft of light, the tipped one falls into shadow, and a gold line runs from the weight left on the tray to
 * the hole it belonged in.
 */
export function BalanceFinish({ layout, views, tray }: { layout: BalanceLayout; views: readonly ScaleView[]; tray: readonly TrayWeight[] }) {
  const id = `bf${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const clock = useFinishClock("balance");
  if (!clock) return null;
  const { p } = clock;
  const won = clock.outcome.result === "win";
  const { width, height, k } = layout;
  const lock = span(p, 0.02, 0.2);
  const settle = span(p, 0.72, 1);
  // A short reflection travels out from the pivot along each chain.
  const chain = span(p, 0.22, 0.5);
  const glow = span(p, 0.4, 0.5);
  const dark = span(p, 0.1, 0.4);
  const lit = 1 - settle;
  const hang = won ? null : levellingHang(views, tray);
  const left = tray.flatMap((t, w) => (t.hung ? [] : [w]));
  const waiting = won || views.every((v) => v.left === v.right) ? [] : hang ? [hang.w] : left;
  const line = span(p, 0.3, 0.68);
  const zones = parts(layout);
  return (
    <svg className="nl-layer" style={{ zIndex: 3, overflow: "visible" }} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" data-balance-finish={clock.outcome.result}>
      <BeamPaint id={id} />
      {views.map((view, i) => {
        const zone = zones[i]!;
        if (view.left === view.right) {
          if (won) return null;
          const share = dark * (0.26 - 0.08 * settle);
          return (
            <g key={i} fill={`url(#${id}-dim)`}>
              <rect y={zone.top} width={width} height={zone.bottom - zone.top} opacity={share} />
              {/* It fades out under the foot, where the next scale's own light or shade takes over. */}
              {Array.from({ length: 14 }, (_, n) => <rect key={n} y={zone.bottom + n * 5} width={width} height="5" opacity={share * (1 - (n + 0.5) / 14)} />)}
            </g>
          );
        }
        return won ? null : <rect key={i} y={zone.top - 8} width={width} height={zone.bottom - zone.top + 8} fill={`url(#${id}-dark)`} opacity={0.47 * dark} />;
      })}
      <FinishLight layout={layout} views={views} on="bars" />
      {views.map((view, i) => {
        const g = layout.scales[i]!;
        if (view.left !== view.right) return null;
        const star = Math.max(0, lock - settle);
        const x0 = g.cx - g.half;
        const at = g.beamY + INK;
        return (
          <g key={i}>
            <rect x={x0 - 1} y={at - 12} width={g.half * 2 + 2} height="24" rx="10" fill="#ffe9a0" opacity={lock * (0.2 - 0.06 * settle)} />
            <rect x={x0 + 1} y={at - 10} width={g.half * 2 - 2} height="20" rx="8" fill="#ffe9a0" opacity={lock * (0.24 - 0.08 * settle)} />
            <rect x={x0 + 3} y={at - 6} width={g.half * 2 - 6} height="13.2" rx="3" fill={`url(#${id}-bar)`} opacity={lock * lit} />
            <rect x={x0 + 3} y={at - 6} width={g.half * 2 - 6} height="13.2" rx="3" fill={`url(#${id}-warm)`} opacity={lock * settle} />
            {Array.from({ length: view.pegs }, (_, peg) => <circle key={peg} cx={g.holeX(peg)} cy={g.beamY} r="3" fill="#5a4320" opacity={lock * 0.6} />)}
            <rect x={x0 + 4} y={at - 0.8} width={g.half * 2 - 8} height="3.8" fill="#fffaea" opacity={lock * lit} />
            <rect x={x0 + 4} y={at + 0.9} width={g.half * 2 - 8} height="1.9" fill="#ffd469" opacity={lock * settle} />
            <g opacity={star}>
                <circle cx={g.cx} cy={at + 1} r={62 * k} fill={`url(#${id}-burst)`} />
                <path d={`M${g.cx - 40 * star} ${at + 1}H${g.cx + 40 * star}M${g.cx} ${at + 1 - 15.5 * star}V${at + 1 + 15.5 * star}`} stroke="#fffdf4" strokeWidth="1.9" />
            </g>
            {[...view.on].map(([peg]) => {
              const x = g.holeX(peg);
              const y = g.beamY + g.drop(peg);
              const delay = 0.1 * Math.abs(x - g.cx) / g.half;
              const run = Math.max(0, (g.drop(peg) - 1.8 * g.r) * span(p, 0.22 + delay, 0.5 + delay));
              return (
                <g key={peg}>
                  <rect x={x - 17} y={g.beamY + 4} width="34" height={run} fill={`url(#${id}-side)`} opacity={lit} />
                  <rect x={x - 1.8} y={g.beamY + 1} width="3.6" height={run + 2} fill="#ffd56c" opacity={chain > 0 ? lit : 0} />
                  <circle cx={x} cy={y} r={g.r * 1.62} fill={`url(#${id}-mint)`} opacity={glow * lit} />
                  <circle cx={x} cy={y} r={g.r} fill={`url(#${id}-mint-in)`} opacity={glow * lit} />
                  <circle cx={x} cy={y} r={g.r - 0.4} fill="none" stroke="#66ffdf" strokeWidth="2" opacity={glow * lit} />
                  <circle cx={x} cy={y} r={g.r * 1.55} fill={`url(#${id}-gold)`} opacity={settle} />
                  <circle cx={x} cy={y} r={g.r} fill={`url(#${id}-gold-in)`} opacity={settle} />
                  <circle cx={x} cy={y} r={g.r - 0.4} fill="none" stroke="#ffdb78" strokeWidth="2" opacity={settle} />
                </g>
              );
            })}
          </g>
        );
      })}
      {hang ? <LossLine glow={`${id}-burst`} layout={layout} views={views} hang={hang} run={line} fade={span(p, 0.8, 1)} /> : null}
      {waiting.map((w) => {
        const s = layout.slot(w);
        const r = layout.trayR + 3.4 + (hang ? 5 * Math.sin(Math.PI * line) : 0);
        return (
          <g key={w} opacity={span(p, 0.18, 0.34)}>
            <circle cx={s.x} cy={s.y + 1} r={r * 1.8} fill={`url(#${id}-pale)`} />
            <circle cx={s.x} cy={s.y + 1} r={r} fill="#fff6d8" opacity="0.24" />
            <circle cx={s.x} cy={s.y + 1} r={r} fill="none" stroke="#fffbea" strokeWidth="1.5" />
            <circle cx={s.x} cy={s.y + 1} r={r} fill="none" stroke="#fffbea" strokeWidth="2.4" strokeDasharray="3 1.6" />
          </g>
        );
      })}
    </svg>
  );
}

/** The gold line from a weight left on the tray to the hole that would have levelled the scale, and the light in the hole. */
function LossLine({ glow, layout, views, hang, run, fade }: { glow: string; layout: BalanceLayout; views: readonly ScaleView[]; hang: { scale: number; peg: number; w: number }; run: number; fade: number }) {
  const from = layout.slot(hang.w);
  const to = holeAt(layout.scales[hang.scale]!, views[hang.scale]!, hang.peg);
  const up = to.y < layout.tray.y;
  const rail = up ? layout.tray.y - 8 : layout.tray.y + 16.5;
  const side = Math.sign(to.x - from.x) || 1;
  const points = [
    [from.x + side * (layout.trayR + 3.4), from.y],
    [from.x + side * (layout.trayR + 23), rail],
    [to.x, rail],
    [to.x, to.y],
  ] as const;
  const lengths = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i]![0], q[1] - points[i]![1]));
  let todo = lengths.reduce((a, b) => a + b, 0) * run;
  let d = `M${points[0][0]} ${points[0][1]}`;
  let head: readonly [number, number] = points[0];
  for (const [i, length] of lengths.entries()) {
    if (todo <= 0) break;
    const share = Math.min(1, todo / Math.max(1, length));
    const a = points[i]!;
    const b = points[i + 1]!;
    head = [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
    d += `L${head[0]} ${head[1]}`;
    todo -= length;
  }
  const there = run >= 1;
  return (
    <g>
      {run > 0 ? (
        <g opacity={1 - fade} fill="none" strokeLinejoin="round">
          {[[34, 0.03], [29, 0.035], [24, 0.04], [19, 0.05], [14, 0.07], [10, 0.09], [6, 0.13]].map(([wide, share]) => <path key={wide} d={d} stroke="#ffdc7a" strokeOpacity={share} strokeWidth={wide} />)}
          <path d={d} stroke="#ffd56c" strokeWidth="1.9" />
          {there ? null : (
            <g>
              <circle cx={head[0]} cy={head[1]} r="34" fill={`url(#${glow})`} opacity="0.75" />
              <path d={`M${head[0] - 20} ${head[1]}h40M${head[0]} ${head[1] - 9}v16`} stroke="#fffaea" strokeWidth="1.9" />
            </g>
          )}
        </g>
      ) : null}
      {there ? (
        <g>
          <circle cx={to.x} cy={to.y} r="50" fill={`url(#${glow})`} opacity="0.7" />
          <path d={ringPath(to.x, to.y + INK, 10.6, 8)} fill="#fff0c4" fillOpacity="0.3" stroke="#fffbea" strokeWidth="2.1" strokeLinejoin="round" />
        </g>
      ) : null}
    </g>
  );
}

/** The answer reveal's board: a group's scales one above the other in the same evening, nothing to press. */
export function BalanceRevealScene({ width, views, marks }: { width: number; views: readonly ScaleView[]; marks?: ReadonlySet<number> }) {
  const id = `br${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const three = views.length > 2;
  // Two scales fill the reveal answer's height at each phone width without the fit shrinking them.
  const each = three ? 134 : width >= 326 ? 167 : 155;
  const k = Math.min(width, 420) / 390;
  const cx = width / 2;
  return (
    <div className="nl-reveal-card" style={{ width, height: each * views.length + 6 }}>
      <BalanceSky />
      <svg className="nl-layer" viewBox={`0 0 ${width} ${each * views.length + 6}`} aria-hidden="true">
        <Paints id={id} />
        {views.map((view, i) => {
          const top = i * each + 6;
          const wide = view.pegs === 10;
          const far = (peg: number) => wide && pegDistance(peg, view.pegs) % 2 === 0;
          const g: ScaleGeometry = {
            ...geometry(view.pegs, cx, k, top, each),
            beamY: top + (wide ? 66 : 65),
            footY: top + each - 5,
            r: (wide ? 15.5 : 20) * k,
            drop: (peg) => (wide ? (far(peg) ? 46 : 25) : 46),
            rise: (peg) => (wide ? (far(peg) ? 17 : 36) : 22),
          };
          return (
            <g key={i}>
              <ForceBar letter={LETTERS[i]!} view={view} y={top} h={18} k={k} cx={cx} />
              <LookScale id={id} view={view} g={g} still {...(marks ? { marks } : {})} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** The sky the scales stand in, by share of the height. */
export function BalanceSky({ children }: { children?: ReactNode }) {
  return <div className="nl-sunset" aria-hidden="true">{children}</div>;
}

const FRAME = "M86 34.5H212L238 48L297 244V268L285 281H13L1 268V244L60 48Z";

/**
 * The performance box: a cast weight hung from the first scale's pivot, its score struck into the enamel and the parts on
 * small brass bells. It swings in and settles; the same weight for a win and a loss.
 */
export function BalanceBox() {
  const box = usePerformanceBox();
  const ref = useRef<HTMLDivElement | null>(null);
  const id = `bb${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [chain, setChain] = useState(70);
  useBeforePaint(() => {
    const el = ref.current;
    const pin = document.querySelector("[data-game-region] [data-balance-pivot]");
    if (!el || !pin) return;
    // The layout place, not the swinging one: the host's box is not turned.
    const host = el.offsetParent?.getBoundingClientRect() ?? el.getBoundingClientRect();
    const top = host.top + el.offsetTop;
    const gap = Math.round(top - pin.getBoundingClientRect().top);
    if (gap > 8) setChain(gap);
  }, []);
  return (
    <div ref={ref} className="blb" data-still={box.still ? "" : undefined} style={{ "--chain": `${chain}px` } as CSSProperties}>
      <svg className="blb-body" viewBox="0 0 298 282" aria-hidden="true">
        <Paints id={id} />
        <defs>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0ae" /><stop offset="0.5" stopColor="#dfa955" /><stop offset="1" stopColor="#a86a27" />
          </linearGradient>
          <linearGradient id={`${id}-frame`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d89f4b" /><stop offset="0.2" stopColor="#fff2c2" /><stop offset="0.55" stopColor="#f6d48a" /><stop offset="0.85" stopColor="#d79b48" /><stop offset="1" stopColor="#a86a27" />
          </linearGradient>
          <linearGradient id={`${id}-bell`} x1="0.2" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#f5cd6c" /><stop offset="0.32" stopColor="#f0c365" /><stop offset="0.62" stopColor="#dd9d43" /><stop offset="0.8" stopColor="#efc262" /><stop offset="1" stopColor="#d79a45" />
          </linearGradient>
          <linearGradient id={`${id}-base`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#c98f3f" /><stop offset="0.17" stopColor="#ffeeb0" /><stop offset="0.5" stopColor="#a9672a" /><stop offset="0.8" stopColor="#ffe7a2" /><stop offset="1" stopColor="#b97a33" />
          </linearGradient>
          <linearGradient id={`${id}-enamel`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor="#a9f3c4" /><stop offset="0.55" stopColor="#86d6ae" /><stop offset="1" stopColor="#46a28c" />
          </linearGradient>
          <pattern id={`${id}-brush`} width="298" height="3" patternUnits="userSpaceOnUse"><rect width="298" height="1" fill="#ffffff" fillOpacity="0.09" /></pattern>
        </defs>
        {/* Its shadow on the evening behind, soft at the edges without a filter. */}
        <g fill="none" stroke="#1c0a14" strokeLinejoin="round" transform="translate(1 4)">
          {[14, 10, 6, 3].map((wide) => <path key={wide} d={FRAME} strokeWidth={wide} strokeOpacity="0.13" />)}
        </g>
        <circle cx="149" cy="25" r="14" fill="#4a2a16" fillOpacity="0.3" />
        {/* The chain up to the screw at the pivot. */}
        <g transform="translate(149 0)"><g transform={`translate(0 ${-chain}) scale(1.35)`}><Chain id={id} length={(chain + 24) / 1.35} /></g></g>
        <g transform="translate(149 0)">
          <circle cx="0" cy={-chain} r="11.5" fill="#fff4d0" /><circle cx="0" cy={-chain} r="9" fill={`url(#${id}-gold)`} stroke="#6b3d16" strokeWidth="1.6" />
          <path d={`M-4.6 ${-chain + 3.4}L4.6 ${-chain - 3.4}`} stroke="#5a3210" strokeWidth="2" />
        </g>
        <circle cx="149" cy="27" r="20" fill="none" stroke="#5f3513" strokeWidth="12" />
        <circle cx="149" cy="27" r="20" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="9.6" />
        <circle cx="149" cy="27" r="19.4" fill="none" stroke="#a4682a" strokeWidth="2.6" />
        <circle cx="149" cy="27" r="16.4" fill="none" stroke="#fff3bf" strokeWidth="2" />
        <path d="M110 35q5 -5.4 16 -5.4h46q11 0 16 5.4z" fill={`url(#${id}-base)`} />
        <path d={FRAME} fill={`url(#${id}-frame)`} stroke="#6b3d16" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M86.4 35.6H211.6L211 41.6H87Z" fill={`url(#${id}-base)`} />
        <path d="M87 42.5H211L230 55L290 246V262H8V246L68 55Z" fill={`url(#${id}-enamel)`} stroke="#6b3d16" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M87 42.5H211L230 55L290 246V262H8V246L68 55Z" fill={`url(#${id}-brush)`} />
        <path d="M2.4 262H295.6V268L284.6 280H13.4L2.4 268Z" fill={`url(#${id}-base)`} />
        <path d="M13.4 280.4H284.6" stroke="#5f3513" strokeWidth="1.6" />
        {box.parts.map((part, i) => {
          // The bells hang on the line: the loop of each goes in behind it.
          const wide = box.parts.length === 2 ? 182 : 212;
          const x = 149 - wide / 2 + (wide * (i + 0.5)) / box.parts.length;
          return <path key={part.name} d={`M${x - 6.2} 109V106a6.2 6.2 0 0 1 12.4 0V109`} fill="#e9bd62" stroke="#7a5a1c" strokeWidth="2.2" />;
        })}
        <path d="M46 98H252" stroke="#f6dc92" strokeWidth="1.5" /><path d="M46 99.6H252" stroke="#2b5a48" strokeWidth="1.7" />
        <path d="M40 183.6H258" stroke="#2c6a56" strokeOpacity="0.85" strokeWidth="1.2" />
      </svg>
      <div className="blb-score" data-long={scoreLength(box.score)}>{box.score.text}</div>
      <ul className="blb-parts" data-count={box.parts.length}>
        {box.parts.map((part) => (
          <li key={part.name}>
            <span className="blb-bell"><svg viewBox="0 0 48 56" aria-hidden="true">
              <circle cx="24" cy="32" r="21.8" fill={`url(#${id}-bell)`} stroke="#7a5a1c" strokeWidth="2" /><path d="M8.4 21.6A18.8 18.8 0 0 1 39.6 21.6" fill="none" stroke="#fff0b4" strokeOpacity="0.55" strokeWidth="1.2" />
            </svg><b data-words={part.text.length > 11 ? "long" : part.text.length > 3 ? "" : undefined}>{part.text}</b></span>
            <em>{part.name}</em>
          </li>
        ))}
      </ul>
      <p className="blb-line" data-long={lineLength(box.line)}>{box.line}</p>
      <button type="button" className="blb-go" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}
