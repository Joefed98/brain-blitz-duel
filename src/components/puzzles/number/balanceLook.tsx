/**
 * Counterweight's signed look (December 2026; docs/build-dec-2026/puzzle-finals.md "balance"): the scales standing in a
 * sunset, real chains on every level, the plates of the holes in use lit, the tray between the first scale and the next.
 * Drawing only: src/puzzles/balanceShared.tsx keeps the log, the rules and the controls, and lays its buttons over the
 * places `balanceLayout` gives. The finish (`BalanceFinish`) and the performance box (`BalanceBox`) are drawn here too.
 */
import { memo, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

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
    bars: tops.map((t) => ({ y: t, h: barH })),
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

const FACES = {
  mine: { light: "#d9fff0", mid: "#7fefcf", dark: "#2fa58c", rim: "#69bfab", edge: "#1f6f60", ring: "#7f8f35", band: "#aebb66", shine: "#e4ebb4" },
  fixed: { light: "#ffffff", mid: "#e3e5ea", dark: "#9aa2b2", rim: "#a7abad", edge: "#6d7377", ring: "#85898c", band: "#b7babc", shine: "#f1f2f3" },
} as const;

/** The scene's paints, one set to a drawing (`id` keeps two drawings on one page apart). */
function Paints({ id }: { id: string }) {
  return (
    <defs>
      {(["mine", "fixed"] as const).map((kind) => (
        <linearGradient key={kind} id={`${id}-${kind}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={FACES[kind].light} />
          <stop offset="0.45" stopColor={FACES[kind].mid} />
          <stop offset="1" stopColor={FACES[kind].dark} />
        </linearGradient>
      ))}
      <linearGradient id={`${id}-tube`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffeaa0" />
        <stop offset="0.28" stopColor="#f2c56b" />
        <stop offset="0.62" stopColor="#c57d35" />
        <stop offset="0.86" stopColor="#8a4a1d" />
        <stop offset="1" stopColor="#b9803f" />
      </linearGradient>
      <linearGradient id={`${id}-lit`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff39a" />
        <stop offset="0.45" stopColor="#ffd04a" />
        <stop offset="0.72" stopColor="#ffb224" />
        <stop offset="1" stopColor="#ffdf62" />
      </linearGradient>
      <linearGradient id={`${id}-under`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a2018" stopOpacity="0.5" />
        <stop offset="1" stopColor="#4a2018" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-shade`}>
        <stop offset="0.7" stopColor="#3a1a18" stopOpacity="0.55" />
        <stop offset="1" stopColor="#3a1a18" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-halo`}>
        <stop offset="0.45" stopColor="#ffd45e" stopOpacity="0.75" />
        <stop offset="1" stopColor="#ffc53a" stopOpacity="0" />
      </radialGradient>
      <pattern id={`${id}-links`} width="8" height="5.4" patternUnits="userSpaceOnUse" x="-4">
        {[-5.4, 0, 5.4].map((y) => (
          <g key={y}>
            <path d={`M1.7 ${y + 6.4}V${y + 3.2}a2.3 2.5 0 0 1 4.6 0V${y + 6.4}`} fill="none" stroke="#4e2f10" strokeWidth="3" />
            <path d={`M1.7 ${y + 6.4}V${y + 3.2}a2.3 2.5 0 0 1 4.6 0V${y + 6.4}`} fill="none" stroke="#f3d98b" strokeWidth="1.35" />
          </g>
        ))}
      </pattern>
    </defs>
  );
}

/** A cast weight: its ring, its rim and its number. */
export function LookWeight({ id, x, y, r, value, mine, marked = false }: { id: string; x: number; y: number; r: number; value: number; mine: boolean; marked?: boolean }) {
  const face = FACES[mine ? "mine" : "fixed"];
  const ringY = y - 1.06 * r;
  return (
    <g>
      <circle cx={x} cy={y + r * 0.2} r={r * 1.18} fill={`url(#${id}-shade)`} />
      <circle cx={x} cy={ringY} r={r * 0.6} fill="none" stroke={face.edge} strokeWidth={r * 0.36} />
      <circle cx={x} cy={ringY} r={r * 0.6} fill="none" stroke={face.ring} strokeWidth={r * 0.31} />
      <circle cx={x} cy={ringY} r={r * 0.6} fill="none" stroke={face.band} strokeWidth={r * 0.2} />
      <circle cx={x - r * 0.05} cy={ringY - r * 0.05} r={r * 0.6} fill="none" stroke={face.shine} strokeWidth={r * 0.07} strokeOpacity="0.85" />
      <circle cx={x} cy={y + r * 0.07} r={r} fill={face.rim} stroke={face.edge} strokeOpacity="0.55" strokeWidth="0.6" />
      <circle cx={x} cy={y - r * 0.03} r={r * 0.94} fill={`url(#${id}-${mine ? "mine" : "fixed"})`} stroke={face.edge} strokeWidth="0.7" />
      <circle cx={x} cy={y - r * 0.03} r={r * 0.9} fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.7" />
      {marked ? <circle cx={x} cy={y} r={r * 1.12} fill="none" stroke="var(--jz-gold)" strokeWidth="3" /> : null}
      <text x={x} y={y - r * 0.03} dy="0.36em" textAnchor="middle" fontSize={r * 1.2} fontWeight="900" fill="#10232b">{value}</text>
    </g>
  );
}

function Plate({ id, x, y, w, h, lit, value }: { id: string; x: number; y: number; w: number; h: number; lit: boolean; value: number }) {
  return (
    <g>
      {lit ? (
        <>
          <ellipse cx={x} cy={y} rx={w * 0.78} ry={h * 0.86} fill={`url(#${id}-halo)`} />
          <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="3" fill="#fff7c4" stroke="#8a6222" strokeWidth="0.7" />
          <rect x={x - w / 2 + 2.2} y={y - h / 2 + 2.2} width={w - 4.4} height={h - 4.4} rx="1.6" fill={`url(#${id}-lit)`} />
        </>
      ) : (
        <image href={numberArt("balance", "tag")} x={x - w * 0.556} y={y - h * 0.567} width={w * 1.111} height={h * 1.133} preserveAspectRatio="none" />
      )}
      <text x={x} y={y} dy="0.36em" textAnchor="middle" fontSize={h * 0.68} fontWeight="900" fill="#10232b">{value}</text>
    </g>
  );
}

/** One scale: its column and foot, the beam tipped by its forces, the plates over the holes and the weights on chains. */
export const LookScale = memo(function LookScale({ id, view, g, still, dropped, marks }: { id: string; view: ScaleView; g: ScaleGeometry; still: boolean; /** The weight just hung: it swings as it lands. */ dropped?: number | null; marks?: ReadonlySet<number> }) {
  const { cx, k, beamY, footY } = g;
  const tilt = lookTilt(view.pegs, view.left, view.right);
  const move = still ? undefined : "nl-tip";
  const tube = 14 * Math.min(1, k * 1.02);
  const footW = 96 * k;
  return (
    <g>
      <ellipse cx={cx} cy={footY - 1} rx={footW * 0.56} ry="4" fill="#2a1016" opacity="0.4" />
      <image href={numberArt("balance", "column")} x={cx - 8.1 * k} y={beamY - 6} width={16.2 * k} height={(footY - beamY) * 1.03} preserveAspectRatio="none" />
      <image href={numberArt("balance", "foot")} x={cx - footW / 2 - 2} y={footY - 21} width={footW + 4} height="23" preserveAspectRatio="none" />
      <g className={move} style={{ transform: `rotate(${tilt}deg)`, transformOrigin: `${cx}px ${beamY}px` }}>
        <rect x={cx - g.half + 5} y={beamY + 6} width={g.half * 2 - 10} height="9" fill={`url(#${id}-under)`} />
        <image href={numberArt("balance", "beam")} x={cx - g.half} y={beamY - 11.4} width={g.half * 2} height="23" preserveAspectRatio="none" />
        <rect x={cx - g.half + 7.5} y={beamY - tube / 2 - 0.6} width={g.half * 2 - 15} height={tube} rx="5" fill={`url(#${id}-tube)`} />
        {Array.from({ length: view.pegs }, (_, peg) => (
          <circle key={peg} cx={g.holeX(peg)} cy={beamY} r="3.7" fill="#3b2118" stroke="#f5dca0" strokeWidth="1.1" />
        ))}
      </g>
      <image href={numberArt("balance", "pivot")} x={cx - 15.9 * k} y={beamY - 15.9 * k} width={31.8 * k} height={31.8 * k} />
      {Array.from({ length: view.pegs }, (_, peg) => {
        const item = view.on.get(peg);
        const x = g.holeX(peg);
        const rise = g.rise(peg);
        const drop = g.drop(peg);
        const ring = beamY + drop - 1.06 * g.r;
        return (
          <g key={peg} className={move} style={{ transform: `translateY(${dip(g, tilt, peg)}px)` }}>
            {rise > 26 ? <rect x={x - 0.9} y={beamY - rise + 10} width="1.8" height={rise - 14} fill="#5a3a18" stroke="#c99a50" strokeWidth="0.5" /> : null}
            <Plate id={id} x={x} y={beamY - rise} w={32 * k} h={26 * k} lit={!!item} value={pegDistance(peg, view.pegs)} />
            {item ? (
              <g className={!still && item.w !== undefined && item.w === dropped ? "nl-hang" : undefined} style={{ transformOrigin: `${x}px ${beamY}px` }}>
                <g transform={`translate(${x} ${beamY - 1})`}><rect x="-4" y="0" width="8" height={ring - beamY + g.r * 0.2} fill={`url(#${id}-links)`} /></g>
                <LookWeight id={id} x={x} y={beamY + drop} r={g.r} value={item.value} mine={item.w !== undefined} marked={item.w !== undefined && !!marks?.has(item.w)} />
              </g>
            ) : null}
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
      <rect x={at(14)} y={y} width={362 * k} height={h} rx="6.5" fill="#3f2830" fillOpacity="0.92" stroke="#ffd9a8" strokeOpacity="0.16" />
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
  return (
    <svg className="nl-layer" style={{ top, height: height - top }} viewBox={`0 ${top} ${width} ${height - top}`} aria-hidden="true" data-balance-scene="">
      <Paints id={id} />
      <rect x={rack.x} y={rack.y} width={rack.w} height={rack.h} rx="14" fill="#4a2a32" fillOpacity="0.9" />
      {tray.map((_, w) => {
        const s = layout.slot(w);
        return <circle key={w} cx={s.x} cy={s.y} r={s.r - 1} fill="#22101c" fillOpacity="0.88" stroke="#9a6340" strokeOpacity="0.65" strokeWidth="1" />;
      })}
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
        const s = layout.slot(w);
        return (
          <g key={w}>
            {picked === w ? (
              <>
                <circle cx={s.x} cy={s.y} r={s.r - 2} fill="none" stroke="#ffc65a" strokeOpacity="0.28" strokeWidth="8" />
                <circle cx={s.x} cy={s.y} r={s.r - 2} fill="none" stroke="#ffd98c" strokeWidth="2.4" />
              </>
            ) : null}
            <LookWeight id={id} x={s.x} y={s.y} r={layout.trayR} value={t.value} mine />
          </g>
        );
      })}
      {picked !== null && tray[picked]?.hung ? <PickedRing layout={layout} views={views} w={picked} /> : null}
    </svg>
  );
});

/** A hung weight picked up again: the tray's gold ring round it. */
function PickedRing({ layout, views, w }: { layout: BalanceLayout; views: readonly ScaleView[]; w: number }) {
  for (const [i, view] of views.entries()) {
    for (const [peg, item] of view.on) {
      if (item.w !== w) continue;
      const { x, y } = weightAt(layout.scales[i]!, view, peg);
      const r = layout.scales[i]!.r + 3.5;
      return <g><circle cx={x} cy={y} r={r} fill="none" stroke="#ffc65a" strokeOpacity="0.35" strokeWidth="8" /><circle cx={x} cy={y} r={r} fill="none" stroke="#ffd98c" strokeWidth="2.6" /></g>;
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

/** Light from behind a pivot: thin rays that open out as the finish runs. */
function Rays({ id, x, y, reach, turn, opacity }: { id: string; x: number; y: number; reach: number; turn: number; opacity: number }) {
  if (opacity <= 0) return null;
  const rays: string[] = [];
  for (let i = 0; i < 26; i++) {
    const a = ((i * 360) / 26 + (i % 3) * 4 + turn) * (Math.PI / 180);
    const wide = (0.35 + (i % 4) * 0.22) * (Math.PI / 180);
    rays.push(`M${x} ${y}L${x + Math.cos(a - wide) * reach} ${y + Math.sin(a - wide) * reach}L${x + Math.cos(a + wide) * reach} ${y + Math.sin(a + wide) * reach}Z`);
  }
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y + reach * 0.24} rx={reach * 0.42} ry={reach * 0.5} fill={`url(#${id}-burst)`} />
      <path d={rays.join("")} fill={`url(#${id}-ray)`} />
    </g>
  );
}

/**
 * The finish, as one function of how far it has run. A win: every beam turns to light, rays open from the pivots, the
 * light runs down the chains and the weights glow, then settle rimmed in gold. A loss: the level beams light, the tipped
 * scale falls into shadow, and a gold line runs from the weight left on the tray to the hole it belonged in.
 */
export function BalanceFinish({ layout, views, tray }: { layout: BalanceLayout; views: readonly ScaleView[]; tray: readonly TrayWeight[] }) {
  const id = `bf${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const clock = useFinishClock("balance");
  if (!clock) return null;
  const { p } = clock;
  const won = clock.outcome.result === "win";
  const { width, height, k } = layout;
  const lock = span(p, 0.02, 0.2);
  const burst = span(p, 0.08, 0.4);
  const settle = span(p, 0.72, 1);
  const chain = span(p, 0.22, 0.5);
  const glow = span(p, 0.4, 0.56);
  const hang = won ? null : levellingHang(views, tray);
  const left = tray.flatMap((t, w) => (t.hung ? [] : [w]));
  const waiting = won || views.every((v) => v.left === v.right) ? [] : hang ? [hang.w] : left;
  const line = span(p, 0.3, 0.68);
  return (
    <svg className="nl-layer" style={{ zIndex: 3 }} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" data-balance-finish={clock.outcome.result}>
      <defs>
        <radialGradient id={`${id}-burst`}>
          <stop offset="0" stopColor="#fff6cf" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#ffe28a" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffd36a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-ray`} gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="#fff3bd" stopOpacity="0.8" /><stop offset="0.6" stopColor="#ffe9a8" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9a0" />
          <stop offset="0.45" stopColor="#fffdf0" />
          <stop offset="1" stopColor="#ffd569" />
        </linearGradient>
        <radialGradient id={`${id}-mint`}>
          <stop offset="0.6" stopColor="#5dffdc" stopOpacity="0.2" />
          <stop offset="0.67" stopColor="#5dffdc" stopOpacity="0.7" />
          <stop offset="1" stopColor="#5dffdc" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#140a1c" stopOpacity="0" />
          <stop offset="0.12" stopColor="#140a1c" stopOpacity="1" />
          <stop offset="1" stopColor="#140a1c" stopOpacity="1" />
        </linearGradient>
      </defs>
      {won ? null : <rect width={width} height={height} fill="#140a1c" opacity={0.16 * lock} />}
      {views.map((view, i) => {
        const g = layout.scales[i]!;
        const level = view.left === view.right;
        if (!level) {
          return won ? null : <rect key={i} x="0" y={layout.bars[i]!.y - 8} width={width} height={g.footY - layout.bars[i]!.y + (i === views.length - 1 ? height : 12)} fill={`url(#${id}-dark)`} opacity={0.46 * span(p, 0.1, 0.4)} />;
        }
        return (
          <g key={i}>
            <circle cx={g.cx} cy={g.beamY} r={190 * k * (0.4 + 0.6 * burst)} fill={`url(#${id}-burst)`} opacity={burst * (0.72 - 0.2 * settle)} />
            <Rays id={id} x={g.cx} y={g.beamY} reach={420 * k * (0.35 + 0.65 * burst)} turn={i * 7 + p * 9} opacity={burst * (0.44 - 0.2 * settle)} />
          </g>
        );
      })}
      {views.map((view, i) => {
        const g = layout.scales[i]!;
        if (view.left !== view.right) return null;
        const star = Math.max(0, lock - settle);
        return (
          <g key={i}>
            <rect x={g.cx - g.half} y={g.beamY - 13} width={g.half * 2} height="26" rx="13" fill="#ffdf85" opacity={0.3 * lock * (1 - 0.6 * settle)} />
            <rect x={g.cx - g.half + 5} y={g.beamY - 7.5} width={g.half * 2 - 10} height="15" rx="5" fill={`url(#${id}-bar)`} opacity={lock * (0.95 - 0.35 * settle)} />
            {Array.from({ length: view.pegs }, (_, peg) => <circle key={peg} cx={g.holeX(peg)} cy={g.beamY} r="3.4" fill="#7a6a3c" opacity={lock * 0.8} />)}
            {star > 0 ? <path d={`M${g.cx - 40 * star} ${g.beamY}H${g.cx + 40 * star}M${g.cx} ${g.beamY - 16 * star}V${g.beamY + 16 * star}`} stroke="#ffffff" strokeWidth="2" opacity={star} /> : null}
            {[...view.on].map(([peg]) => {
              const x = g.holeX(peg);
              const y = g.beamY + g.drop(peg);
              const run = (g.drop(peg) - 1.6 * g.r) * chain;
              return (
                <g key={peg}>
                  <rect x={x - 6} y={g.beamY + 4} width="12" height={Math.max(0, run)} rx="6" fill="#ffd35c" opacity={0.3 * (1 - settle)} />
                  <rect x={x - 2.6} y={g.beamY + 4} width="5.2" height={Math.max(0, run)} rx="2" fill="#ffe071" opacity={0.85 * (1 - settle)} />
                  <circle cx={x} cy={y} r={g.r * 1.5} fill={`url(#${id}-mint)`} opacity={glow * (1 - settle)} />
                  <circle cx={x} cy={y} r={g.r} fill="none" stroke="#5dffdc" strokeWidth="2.4" opacity={glow * (1 - settle)} />
                  <circle cx={x} cy={y} r={g.r - 1} fill="#fff0b4" opacity={0.36 * settle} />
                  <circle cx={x} cy={y} r={g.r + 4} fill="none" stroke="#ffd35c" strokeWidth="8" opacity={0.26 * settle} />
                  <circle cx={x} cy={y} r={g.r} fill="none" stroke="#ffdc73" strokeWidth="2.8" opacity={settle} />
                </g>
              );
            })}
          </g>
        );
      })}
      {waiting.map((w) => {
        const s = layout.slot(w);
        const on = span(p, 0.18, 0.34);
        return (
          <g key={w} opacity={on}>
            <circle cx={s.x} cy={s.y} r={layout.trayR + 7} fill="none" stroke="#fff3c9" strokeOpacity="0.32" strokeWidth="10" />
            <circle cx={s.x} cy={s.y} r={layout.trayR + 3} fill="none" stroke="#fffdf2" strokeWidth="2.2" strokeDasharray="3.6 1.6" />
          </g>
        );
      })}
      {hang ? <LossLine glow={`${id}-burst`} layout={layout} views={views} hang={hang} run={line} fade={span(p, 0.8, 1)} /> : null}
    </svg>
  );
}

function LossLine({ glow, layout, views, hang, run, fade }: { glow: string; layout: BalanceLayout; views: readonly ScaleView[]; hang: { scale: number; peg: number; w: number }; run: number; fade: number }) {
  const from = layout.slot(hang.w);
  const to = holeAt(layout.scales[hang.scale]!, views[hang.scale]!, hang.peg);
  const up = to.y < layout.tray.y;
  const rail = up ? layout.tray.y - 8 : layout.tray.y + 14;
  const side = Math.sign(to.x - from.x) || 1;
  const points = [
    [from.x + side * (layout.trayR + 3), from.y],
    [from.x + side * (layout.trayR + 16), rail],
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
        <g opacity={1 - fade}>
          <path d={d} fill="none" stroke="#ffd35c" strokeOpacity="0.35" strokeWidth="9" strokeLinejoin="round" />
          <path d={d} fill="none" stroke="#ffe694" strokeWidth="2.2" strokeLinejoin="round" />
          {there ? null : <path d={`M${head[0] - 18} ${head[1]}h36M${head[0]} ${head[1] - 8}v16`} stroke="#ffffff" strokeWidth="1.8" />}
        </g>
      ) : null}
      {there ? (
        <g>
          <circle cx={to.x} cy={to.y} r="34" fill={`url(#${glow})`} opacity="0.8" />
          <circle cx={to.x} cy={to.y} r="10" fill="#ffe9ad" fillOpacity="0.3" stroke="#fffdf2" strokeWidth="2.2" />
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
          <linearGradient id={`${id}-base`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#c98f3f" /><stop offset="0.17" stopColor="#ffeeb0" /><stop offset="0.5" stopColor="#a9672a" /><stop offset="0.8" stopColor="#ffe7a2" /><stop offset="1" stopColor="#b97a33" />
          </linearGradient>
          <linearGradient id={`${id}-enamel`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor="#a9f3c4" /><stop offset="0.55" stopColor="#86d6ae" /><stop offset="1" stopColor="#46a28c" />
          </linearGradient>
          <pattern id={`${id}-brush`} width="298" height="3" patternUnits="userSpaceOnUse"><rect width="298" height="1" fill="#ffffff" fillOpacity="0.13" /></pattern>
        </defs>
        {/* The chain up to the screw at the pivot. */}
        <g transform="translate(149 0)">
          <rect x="-4" y={-chain} width="8" height={chain + 26} fill={`url(#${id}-links)`} />
          <circle cx="0" cy={-chain} r="11.5" fill="#fff4d0" /><circle cx="0" cy={-chain} r="9" fill={`url(#${id}-gold)`} stroke="#6b3d16" strokeWidth="1.6" />
          <path d={`M-4.6 ${-chain + 3.4}L4.6 ${-chain - 3.4}`} stroke="#5a3210" strokeWidth="2" />
        </g>
        <path d="M20 282H278L298 268V244L240 48L213 34H85L58 48L0 244V268Z" fill="#1c0a14" opacity="0.32" transform="translate(0 6)" />
        <circle cx="149" cy="25" r="20" fill="none" stroke="#6b3d16" strokeWidth="13" />
        <circle cx="149" cy="25" r="20" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="10.5" />
        <circle cx="149" cy="25" r="17.4" fill="none" stroke="#fff3bf" strokeWidth="2" />
        <path d="M112 34q4 -5 14 -5h46q10 0 14 5z" fill={`url(#${id}-base)`} />
        <path d="M86 34.5H212L238 48L297 244V268L285 281H13L1 268V244L60 48Z" fill={`url(#${id}-gold)`} stroke="#6b3d16" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M87 42.5H211L230 55L290 246V262H8V246L68 55Z" fill={`url(#${id}-enamel)`} stroke="#6b3d16" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M87 42.5H211L230 55L290 246V262H8V246L68 55Z" fill={`url(#${id}-brush)`} />
        <path d="M2.4 261H295.6V268L284.6 280H13.4L2.4 268Z" fill={`url(#${id}-base)`} />
        <path d="M48 96.4H250" stroke="#fff0b0" strokeWidth="1.6" /><path d="M48 98H250" stroke="#2f7a5f" strokeWidth="1.2" />
        <path d="M41 181H257" stroke="#2c6a56" strokeOpacity="0.75" strokeWidth="1.2" />
      </svg>
      <div className="blb-score" data-long={scoreLength(box.score)}>{box.score.text}</div>
      <ul className="blb-parts" data-count={box.parts.length}>
        {box.parts.map((part) => (
          <li key={part.name}>
            <span className="blb-bell"><svg viewBox="0 0 48 56" aria-hidden="true">
              <circle cx="24" cy="6.5" r="5" fill="none" stroke="#7a4b1c" strokeWidth="4.6" /><circle cx="24" cy="6.5" r="5" fill="none" stroke="#f3cd72" strokeWidth="2.6" />
              <circle cx="24" cy="32.6" r="22.6" fill="#7a4b1c" /><circle cx="24" cy="31.4" r="21.4" fill={`url(#${id}-gold)`} /><circle cx="24" cy="31.4" r="20.6" fill="none" stroke="#fff3bf" strokeOpacity="0.75" strokeWidth="1.1" />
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
