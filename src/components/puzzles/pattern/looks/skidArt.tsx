/** Skid's December 2026 pieces, drawn in code (docs/build-dec-2026/, signed): each in its own square's box, px. */
import { memo } from "react";

import type { SlideArrow, SlideDir } from "@/lib/duel/types";

/** A square's cracks, each a chain of points in shares of the square. */
const CRACKS = [
  [[0.02, 0.1], [0.16, 0.2], [0.22, 0.36], [0.36, 0.42], [0.47, 0.5], [0.42, 0.62], [0.24, 0.7], [0.18, 0.9], [0.08, 1]],
  [[0.3, 0.02], [0.4, 0.2], [0.38, 0.34], [0.47, 0.5], [0.58, 0.62], [0.55, 0.82], [0.66, 1]],
  [[0.98, 0.02], [0.8, 0.12], [0.72, 0.28], [0.56, 0.38], [0.47, 0.5], [0.66, 0.6], [0.82, 0.76], [0.98, 0.82]],
  [[0.98, 0.34], [0.84, 0.38], [0.72, 0.28]],
  [[0.6, 0.1], [0.66, 0.22], [0.72, 0.28]],
  [[0.02, 0.56], [0.14, 0.6], [0.24, 0.7]],
  [[0.36, 0.98], [0.32, 0.84], [0.24, 0.7]],
] as const;
const crackPath = (cw: number, ch: number) => CRACKS.map((c) => c.map(([x, y], i) => `${i ? "L" : "M"}${(x * cw).toFixed(1)} ${(y * ch).toFixed(1)}`).join("")).join("");
const TURN: Partial<Record<SlideDir, number>> = { U: 180, D: 0, L: 90, R: 270 };
const WAY: Partial<Record<SlideDir, string>> = { U: "up", D: "down", L: "left", R: "right" };

export interface SkidIceProps {
  id: string;
  w: number;
  h: number;
  cols: number;
  rows: number;
  walls: readonly number[];
  holes: readonly number[];
  arrows: readonly SlideArrow[];
  portals: readonly (readonly [number, number])[];
  /** Thin ice still whole, and broken through. */
  thin: readonly number[];
  gone: readonly number[];
  start: number;
  exit: number;
}

export function SkidExit({ id, r }: { id: string; r: number }) {
  return (
    <>
      <circle r={r * 1.04} cy={r * 0.06} fill="#2c4a63" opacity="0.5" />
      <circle r={r} fill={`url(#${id}-gold)`} stroke="#8a4f0c" strokeWidth={r * 0.04} />
      <circle r={r * 0.78} fill={`url(#${id}-well)`} stroke="#fff0b0" strokeWidth={r * 0.05} />
      <path d={[-0.24, 0.02, 0.28].map((y) => `M${-r * 0.36} ${r * y}H${r * 0.36}`).join("")} stroke="#5a2a08" strokeWidth={r * 0.13} strokeLinecap="round" />
      {[-1, 1].map((k) => <rect key={k} x={k * r * 0.68 - r * 0.15} y={-r * 0.38} width={r * 0.3} height={r * 0.8} rx={r * 0.07} fill="#ffdc68" stroke="#a7620f" strokeWidth={r * 0.05} />)}
      <path d={`M${-r * 0.5} ${-r * 0.72}A${r * 0.88} ${r * 0.88} 0 0 1 ${r * 0.4} ${-r * 0.78}`} stroke="#fffbe0" strokeWidth={r * 0.1} strokeLinecap="round" fill="none" />
    </>
  );
}

function SkidPortal({ diamond, r }: { diamond: boolean; r: number }) {
  const hot = diamond ? "#ff2f96" : "#17dcae", dark = diamond ? "#5c0535" : "#04453c", pit = diamond ? "#2b0420" : "#04211f";
  const ring = (k: number, fill: string) => (diamond ? <path d={`M0 ${-r * k}L${r * k} 0 0 ${r * k} ${-r * k} 0Z`} fill={fill} strokeLinejoin="round" stroke={fill} strokeWidth={r * 0.05} /> : <circle r={r * k * 0.94} fill={fill} />);
  return (
    <>
      <g opacity="0.3">{ring(1.18, hot)}</g>
      {ring(1, dark)}
      {ring(0.92, hot)}
      {ring(0.72, "#f4fffc")}
      {ring(0.62, dark)}
      {ring(0.5, hot)}
      {ring(0.32, pit)}
    </>
  );
}

/** The rink and everything fixed in it. */
export const SkidIce = memo(function SkidIce({ id, w, h, cols, rows, walls, holes, arrows, portals, thin, gone, start, exit }: SkidIceProps) {
  const cw = w / cols, ch = h / rows, s = Math.min(cw, ch);
  const at = (c: number) => `translate(${((c % cols) * cw).toFixed(2)} ${(Math.floor(c / cols) * ch).toFixed(2)})`;
  const mid = (c: number) => `translate(${((c % cols) * cw + cw / 2).toFixed(2)} ${(Math.floor(c / cols) * ch + ch / 2).toFixed(2)})`;
  const crack = crackPath(cw, ch), skirt = Math.max(3, s * 0.1), rivet = Math.max(1.1, cw * 0.052);
  const lines = [
    ...Array.from({ length: cols - 1 }, (_, i) => `M${((i + 1) * cw).toFixed(2)} 0V${h}`),
    ...Array.from({ length: rows - 1 }, (_, i) => `M0 ${((i + 1) * ch).toFixed(2)}H${w}`),
  ].join("");
  return (
    <>
      <defs>
        <radialGradient id={`${id}-ice`} gradientUnits="userSpaceOnUse" cx={w * 0.38} cy={h * 0.27} r={Math.hypot(w, h) * 0.62}><stop offset="0" stopColor="#edfaff" /><stop offset="0.3" stopColor="#d2effa" /><stop offset="0.68" stopColor="#a9dbf0" /><stop offset="1" stopColor="#7fc5e6" /></radialGradient>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stopColor="#5a7689" /><stop offset="0.45" stopColor="#3b5069" /><stop offset="1" stopColor="#273850" /></linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#ffe474" /><stop offset="0.5" stopColor="#eda41d" /><stop offset="1" stopColor="#b56408" /></linearGradient>
        <linearGradient id={`${id}-well`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a4520c" /><stop offset="0.55" stopColor="#e58d17" /><stop offset="1" stopColor="#ffc436" /></linearGradient>
        <linearGradient id={`${id}-key`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#d7e6f2" /></linearGradient>
        <symbol id={`${id}-block`} viewBox={`0 0 ${cw} ${ch}`}>
          <path d={`M${cw * 0.03} ${ch - skirt * 1.9}H${cw * 0.97}V${ch - skirt * 0.6}L${cw * 0.86} ${ch}H${cw * 0.14}L${cw * 0.03} ${ch - skirt * 0.6}Z`} fill="#0d1b2c" />
          <path d={`M${cw * 0.2} ${ch - skirt * 0.6}V${ch - 1}M${cw * 0.8} ${ch - skirt * 0.6}V${ch - 1}`} stroke="#43607a" strokeWidth={cw * 0.07} />
          <rect x="0.9" y="0.9" width={cw - 1.8} height={ch - skirt - 0.9} rx={Math.max(1.5, s * 0.06)} fill={`url(#${id}-steel)`} stroke="#122136" strokeWidth="1.500" />
          <path d={`M2.300 ${ch - skirt - 2}V2.400H${cw - 2.3}`} stroke="#88a4b5" strokeOpacity="0.75" strokeWidth="1" fill="none" />
          {[0.19, 0.81].flatMap((x) => [Math.max(rivet * 2.4, ch * 0.12), ch - skirt - Math.max(rivet * 2.4, ch * 0.12)].map((y) => (
            <g key={`${x}${y}`}>
              <circle cx={cw * x} cy={y} r={rivet * 1.35} fill="#1b2c42" />
              <circle cx={cw * x} cy={y - rivet * 0.12} r={rivet} fill="#93a6b4" />
            </g>
          )))}
        </symbol>
        <symbol id={`${id}-hole`} viewBox={`${-cw / 2} ${-ch / 2} ${cw} ${ch}`}>
          <circle r={s * 0.435} fill="#f3fcff" />
          <circle r={s * 0.4} fill="#02060e" />
          <path d={`M${-s * 0.28} ${s * 0.2}A${s * 0.345} ${s * 0.345} 0 0 0 ${s * 0.28} ${s * 0.2}`} stroke="#3c78a4" strokeWidth={Math.max(1, s * 0.05)} fill="none" strokeLinecap="round" />
        </symbol>
      </defs>
      <rect width={w} height={h} rx="5" fill={`url(#${id}-ice)`} />
      <path d={lines} stroke="#4d95bd" strokeOpacity="0.5" strokeWidth="1" />
      {thin.map((c) => (
        <g key={`t${c}`} transform={at(c)} role="img" aria-label="Thin ice" data-skid-thin={c}>
          <path d={`M0 0H${cw * 0.4}L${cw * 0.47} ${ch * 0.5} 0 ${ch * 0.3}ZM${cw} ${ch}H${cw * 0.62}L${cw * 0.47} ${ch * 0.5} ${cw} ${ch * 0.66}Z`} fill="#fff" fillOpacity="0.35" />
          <path d={`M${cw} 0V${ch * 0.4}L${cw * 0.47} ${ch * 0.5}ZM0 ${ch}V${ch * 0.6}L${cw * 0.47} ${ch * 0.5}Z`} fill="#8fd0ee" fillOpacity="0.35" />
          <path d={crack} transform="translate(1.300 1.300)" stroke="#fff" strokeWidth={Math.max(1.5, s * 0.05)} fill="none" strokeLinejoin="round" />
          <path d={crack} stroke="#2a719f" strokeWidth={Math.max(1.1, s * 0.036)} fill="none" strokeLinejoin="round" />
        </g>
      ))}
      {gone.map((c) => (
        <g key={`g${c}`} transform={mid(c)} role="img" aria-label="Broken ice" data-skid-gone={c}>
          <path d={[[-0.42, -0.24], [0.36, -0.32], [0.44, 0.12], [-0.4, 0.28], [0.08, 0.46]].map(([x, y]) => `M${s * x!} ${s * y!}l${s * 0.09} ${s * 0.03}l${-s * 0.05} ${s * 0.05}Z`).join("")} fill="#5e9dc0" />
          <path d={`M${-s * 0.3} ${-s * 0.17}L${-s * 0.08} ${-s * 0.24} ${s * 0.03} ${-s * 0.33} ${s * 0.16} ${-s * 0.2} ${s * 0.32} ${-s * 0.14} ${s * 0.29} ${s * 0.12} ${s * 0.04} ${s * 0.31} ${-s * 0.24} ${s * 0.18}Z`} fill="#02060e" stroke="#4f8fb4" strokeWidth="1" strokeLinejoin="round" />
        </g>
      ))}
      {holes.map((c) => <use key={`h${c}`} href={`#${id}-hole`} x={(c % cols) * cw} y={Math.floor(c / cols) * ch} width={cw} height={ch} role="img" aria-label="Hole" />)}
      {arrows.map((a) => (
        <g key={`a${a.cell}`} transform={mid(a.cell)} role="img" aria-label={`Turns the ball ${WAY[a.dir] ?? ""}`}>
          <rect x={-s * 0.35} y={-s * 0.33} width={s * 0.7} height={s * 0.7} rx={s * 0.11} fill="#5b87a5" />
          <rect x={-s * 0.35} y={-s * 0.36} width={s * 0.7} height={s * 0.7} rx={s * 0.11} fill={`url(#${id}-key)`} />
          <path d={`M${-s * 0.15} ${-s * 0.08}L0 ${s * 0.09} ${s * 0.15} ${-s * 0.08}`} transform={`rotate(${TURN[a.dir] ?? 0})`} stroke="#263a55" strokeWidth={s * 0.085} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      ))}
      {portals.flatMap(([a, b], pair) => [a, b].map((c) => (
        <g key={`p${c}`} transform={mid(c)} role="img" aria-label={pair % 2 ? "Diamond portal" : "Round portal"} data-skid-portal={pair}>
          <SkidPortal diamond={pair % 2 === 1} r={s * 0.48} />
        </g>
      )))}
      <circle transform={mid(start)} r={Math.max(5, s * 0.19)} fill="none" stroke="#17334f" strokeWidth="1.300" />
      <g transform={mid(exit)} role="img" aria-label="Exit" data-skid-exit=""><SkidExit id={id} r={s * 0.485} /></g>
      {walls.map((c) => <use key={`w${c}`} href={`#${id}-block`} x={(c % cols) * cw} y={Math.floor(c / cols) * ch} width={cw} height={ch} />)}
    </>
  );
});

/** The glossy ball, `r` px to its white edge. */
export function SkidBall({ id, r }: { id: string; r: number }) {
  return (
    <svg className="skid-ball-art" width={r * 2.5} height={r * 2.5} viewBox={`${-r * 1.25} ${-r * 1.25} ${r * 2.5} ${r * 2.5}`} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-ball`} cx="0.33" cy="0.27" r="0.82"><stop offset="0" stopColor="#49d3ff" /><stop offset="0.4" stopColor="#0d86ff" /><stop offset="0.72" stopColor="#0a4dea" /><stop offset="1" stopColor="#0a23a8" /></radialGradient>
        <radialGradient id={`${id}-halo`}><stop offset="0.72" stopColor="#1fb6ff" stopOpacity="0.55" /><stop offset="1" stopColor="#1fb6ff" stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={r * 1.22} fill={`url(#${id}-halo)`} />
      <ellipse cy={r * 0.17} rx={r * 0.98} ry={r} fill="#1d4e75" opacity="0.45" />
      <circle r={r} fill="#fff" />
      <circle r={r * 0.89} fill={`url(#${id}-ball)`} stroke="#0c5bd0" strokeWidth={r * 0.03} />
      <path d={`M${-r * 0.66} ${-r * 0.2}A${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.12} ${-r * 0.68}`} stroke="#c9f6ff" strokeWidth={r * 0.14} strokeLinecap="round" />
      <path d={`M${-r * 0.42} ${r * 0.56}A${r * 0.7} ${r * 0.7} 0 0 0 ${r * 0.6} ${r * 0.36}`} stroke="#29a6ff" strokeWidth={r * 0.09} strokeLinecap="round" />
    </svg>
  );
}
