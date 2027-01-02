/** Skid's December 2026 pieces, drawn in code (docs/build-dec-2026/, signed): each in its own square's box, px. */
import { memo } from "react";

import type { SlideArrow, SlideDir } from "@/lib/duel/types";

/** A square's cracks, each a chain of points in shares of the square; a square may show them mirrored. */
const CRACKS = [
  [[0, 0.15], [0.14, 0.31], [0.36, 0.38], [0.5, 0.53]],
  [[0.22, 0.04], [0.34, 0.15], [0.36, 0.38]],
  [[0.68, 0], [0.66, 0.2], [0.53, 0.31], [0.6, 0.45], [0.5, 0.53]],
  [[1, 0.31], [0.88, 0.31], [0.72, 0.46], [0.6, 0.45]],
  [[0.5, 0.53], [0.68, 0.63], [0.79, 0.75], [1, 0.79]],
  [[0.68, 0.63], [0.62, 0.79], [0.75, 0.98]],
  [[0.5, 0.53], [0.42, 0.66], [0.46, 0.82], [0.37, 1]],
  [[0.42, 0.66], [0.18, 0.76], [0.05, 0.98]],
] as const;
/** The deep middle of the break. */
const DEEP = [[[0.4, 0.42], [0.5, 0.53], [0.66, 0.62]], [[0.58, 0.47], [0.5, 0.53], [0.4, 0.74]]] as const;
const crackPath = (chains: readonly (readonly (readonly [number, number])[])[], cw: number, ch: number, turn: number) =>
  chains.map((c) => c.map(([x, y], i) => `${i ? "L" : "M"}${((turn & 1 ? 1 - x : x) * cw).toFixed(1)} ${((turn & 2 ? 1 - y : y) * ch).toFixed(1)}`).join("")).join("");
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
      <circle r={r * 1.03} cy={r * 0.07} fill="#2c4a63" opacity="0.55" />
      <circle r={r * 0.99} fill={`url(#${id}-gold)`} stroke="#7a3f08" strokeWidth={r * 0.06} />
      <circle r={r * 0.8} fill={`url(#${id}-well)`} stroke="#8a4a08" strokeWidth={r * 0.06} />
      <path d={`M${-r * 0.7} ${r * 0.34}A${r * 0.78} ${r * 0.78} 0 0 0 ${r * 0.7} ${r * 0.34}`} stroke="#fff2b4" strokeWidth={r * 0.07} strokeLinecap="round" fill="none" />
      <path d={[-0.24, 0.02, 0.28].map((y) => `M${-r * 0.36} ${r * y}H${r * 0.36}`).join("")} stroke="#5a2404" strokeWidth={r * 0.13} strokeLinecap="round" />
      {[-1, 1].map((k) => <rect key={k} x={k * r * 0.68 - r * 0.15} y={-r * 0.38} width={r * 0.3} height={r * 0.8} rx={r * 0.07} fill="#ffd44e" stroke="#8a4a08" strokeWidth={r * 0.06} />)}
      {[-1, 1].map((k) => <path key={k} d={`M${k * r * 0.68 - r * 0.07} ${-r * 0.24}V${r * 0.2}`} stroke="#fff6c4" strokeWidth={r * 0.08} strokeLinecap="round" />)}
      <path d={`M${-r * 0.5} ${-r * 0.72}A${r * 0.88} ${r * 0.88} 0 0 1 ${r * 0.4} ${-r * 0.78}`} stroke="#fffbe0" strokeWidth={r * 0.12} strokeLinecap="round" fill="none" />
    </>
  );
}

function SkidPortal({ diamond, r }: { diamond: boolean; r: number }) {
  const hot = diamond ? "#ff2f96" : "#17dcae", dark = diamond ? "#5c0535" : "#04453c", pit = diamond ? "#2b0420" : "#04211f";
  const ring = (k: number, fill: string) => (diamond ? <path d={`M0 ${-r * k}L${r * k} 0 0 ${r * k} ${-r * k} 0Z`} fill={fill} strokeLinejoin="round" stroke={fill} strokeWidth={r * 0.05} /> : <circle r={r * k * 0.94} fill={fill} />);
  return (
    <>
      {[[1.42, 0.06], [1.31, 0.09], [1.21, 0.14], [1.11, 0.24]].map(([k, see]) => <g key={k} opacity={see}>{ring(k!, hot)}</g>)}
      {ring(1, dark)}
      {ring(0.92, hot)}
      {ring(0.7, "#fbfffe")}
      {ring(0.59, dark)}
      {ring(0.49, hot)}
      {ring(0.31, pit)}
    </>
  );
}

/** The rink and everything fixed in it. */
export const SkidIce = memo(function SkidIce({ id, w, h, cols, rows, walls, holes, arrows, portals, thin, gone, start, exit }: SkidIceProps) {
  const cw = w / cols, ch = h / rows, s = Math.min(cw, ch);
  const at = (c: number) => `translate(${((c % cols) * cw).toFixed(2)} ${(Math.floor(c / cols) * ch).toFixed(2)})`;
  const mid = (c: number) => `translate(${((c % cols) * cw + cw / 2).toFixed(2)} ${(Math.floor(c / cols) * ch + ch / 2).toFixed(2)})`;
  const skirt = Math.max(3.5, Math.min(9.5, ch * 0.16)), rivet = Math.max(1.1, cw * 0.05);
  const lines = [
    ...Array.from({ length: cols - 1 }, (_, i) => `M${((i + 1) * cw).toFixed(2)} 0V${h}`),
    ...Array.from({ length: rows - 1 }, (_, i) => `M0 ${((i + 1) * ch).toFixed(2)}H${w}`),
  ].join("");
  return (
    <>
      <defs>
        <radialGradient id={`${id}-ice`} gradientUnits="userSpaceOnUse" cx={w * 0.3} cy={h * 0.27} r={Math.hypot(w, h) * 0.66}><stop offset="0" stopColor="#ecfaff" /><stop offset="0.28" stopColor="#d2f0fa" /><stop offset="0.62" stopColor="#a6daf0" /><stop offset="1" stopColor="#7dc4e6" /></radialGradient>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0.12" y2="1"><stop offset="0" stopColor="#577388" /><stop offset="0.45" stopColor="#374c63" /><stop offset="1" stopColor="#283950" /></linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stopColor="#ffe678" /><stop offset="0.4" stopColor="#f0a51c" /><stop offset="0.72" stopColor="#c8730c" /><stop offset="1" stopColor="#f2b83a" /></linearGradient>
        <linearGradient id={`${id}-well`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a04c08" /><stop offset="0.5" stopColor="#e28a14" /><stop offset="1" stopColor="#ffd14a" /></linearGradient>
        <linearGradient id={`${id}-key`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#d7e6f2" /></linearGradient>
        <linearGradient id={`${id}-foot`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1a2f42" /><stop offset="0.5" stopColor="#071624" /><stop offset="1" stopColor="#14293b" /></linearGradient>
        <radialGradient id={`${id}-dome`} cx="0.4" cy="0.32" r="0.7"><stop offset="0" stopColor="#d4e0e6" /><stop offset="0.5" stopColor="#8fa3b0" /><stop offset="1" stopColor="#3a5064" /></radialGradient>
        <linearGradient id={`${id}-pit`} x1="0" y1="0" x2="0.2" y2="1"><stop offset="0.35" stopColor="#02060e" /><stop offset="1" stopColor="#1c4160" /></linearGradient>
        <linearGradient id={`${id}-pane`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.75" /><stop offset="0.3" stopColor="#9fd8f0" stopOpacity="0.7" /><stop offset="0.5" stopColor="#f2fcff" stopOpacity="0.8" /><stop offset="0.75" stopColor="#a9def4" stopOpacity="0.6" /><stop offset="1" stopColor="#fff" stopOpacity="0.7" /></linearGradient>
        <symbol id={`${id}-block`} viewBox={`0 0 ${cw} ${ch}`}>
          {/* The foot: a dark skirt with a claw at each end. */}
          <path d={`M${cw * 0.02} ${ch - skirt * 1.6}H${cw * 0.98}V${ch - skirt * 0.62}L${cw * 0.9} ${ch - skirt * 0.24} ${cw * 0.84} ${ch - skirt * 0.16} ${cw * 0.79} ${ch - skirt * 0.32} ${cw * 0.73} ${ch - 0.4}H${cw * 0.27}L${cw * 0.21} ${ch - skirt * 0.32} ${cw * 0.16} ${ch - skirt * 0.16} ${cw * 0.1} ${ch - skirt * 0.24} ${cw * 0.02} ${ch - skirt * 0.62}Z`} fill={`url(#${id}-foot)`} />
          <path d={`M${cw * 0.18} ${ch - skirt}V${ch - skirt * 0.36}M${cw * 0.82} ${ch - skirt}V${ch - skirt * 0.36}`} stroke="#4a657a" strokeWidth={cw * 0.09} />
          <rect x="0.8" y="0.9" width={cw - 1.6} height={ch - skirt - 0.5} rx={Math.max(1.6, s * 0.065)} fill="#102234" />
          <rect x="1.700" y="1.900" width={cw - 4.2} height={ch - skirt - 3.4} rx={Math.max(1, s * 0.04)} fill={`url(#${id}-steel)`} />
          <path d={`M${cw - 3.2} 3V${ch - skirt - 2.4}M3 ${ch - skirt - 2}H${cw - 3}`} stroke="#0c1c2c" strokeOpacity="0.55" strokeWidth="1.400" />
          <path d={`M2.200 ${ch - skirt - 3}V4`} stroke="#9fb6c4" strokeOpacity="0.85" strokeWidth="1.200" strokeLinecap="round" />
          <path d={`M2.400 2.700H${cw - 3}`} stroke="#9db4c2" strokeOpacity="0.8" strokeWidth="1.500" strokeLinecap="round" />
          {[0.19, 0.8].flatMap((x) => [Math.max(rivet * 2.8, ch * 0.13), ch - skirt - Math.max(rivet * 2.8, ch * 0.12)].map((y) => (
            <g key={`${x}${y}`}>
              <circle cx={cw * x} cy={y + rivet * 0.25} r={rivet * 1.35} fill="#14263a" />
              <circle cx={cw * x} cy={y} r={rivet * 1.05} fill={`url(#${id}-dome)`} />
            </g>
          )))}
        </symbol>
        <symbol id={`${id}-hole`} viewBox={`${-cw / 2} ${-ch / 2} ${cw} ${ch}`}>
          <circle r={s * 0.47} fill="#f3fcff" fillOpacity="0.4" />
          <circle r={s * 0.44} fill="#f7fdff" />
          <circle r={s * 0.41} fill="#16354f" />
          <circle r={s * 0.35} cy={-s * 0.02} fill="#01050c" />
          <path d={`M${-s * 0.27} ${s * 0.23}A${s * 0.355} ${s * 0.355} 0 0 0 ${s * 0.27} ${s * 0.23}`} stroke="#3c78a4" strokeWidth={Math.max(1, s * 0.05)} fill="none" strokeLinecap="round" />
        </symbol>
      </defs>
      <rect width={w} height={h} rx="5" fill={`url(#${id}-ice)`} />
      <path d={lines} stroke="#4b90b6" strokeOpacity="0.52" strokeWidth="1.500" />
      {thin.map((c) => (
        <g key={`t${c}`} transform={at(c)} role="img" aria-label="Thin ice" data-skid-thin={c}>
          <rect x="0.7" y="0.7" width={cw - 1.4} height={ch - 1.4} fill={`url(#${id}-pane)`} />
          <path d={`M${cw * 0.84} ${ch * 0.07}L${cw * 0.68} ${ch * 0.19} ${cw * 0.75} ${ch * 0.28}Z`} fill="#fff" fillOpacity="0.6" />
          <path d={crackPath(CRACKS, cw, ch, c % 4)} transform={`translate(${s * 0.04} ${-s * 0.035})`} stroke="#fff" strokeWidth={Math.max(1.6, s * 0.065)} fill="none" strokeLinejoin="round" />
          <path d={crackPath(CRACKS, cw, ch, c % 4)} stroke="#2b7aa8" strokeWidth={Math.max(1.1, s * 0.044)} fill="none" strokeLinejoin="round" />
          <path d={crackPath(DEEP, cw, ch, c % 4)} stroke="#27597f" strokeWidth={Math.max(1.5, s * 0.075)} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      ))}
      {gone.map((c) => (
        <g key={`g${c}`} transform={mid(c)} role="img" aria-label="Broken ice" data-skid-gone={c}>
          <path d={[[-0.42, -0.24], [0.36, -0.32], [0.44, 0.12], [-0.4, 0.28], [0.08, 0.46]].map(([x, y]) => `M${s * x!} ${s * y!}l${s * 0.07} ${s * 0.02}l${-s * 0.04} ${s * 0.045}Z`).join("")} fill="#6f9fbd" />
          <path d={`M${-s * 0.27} ${-s * 0.24}L${-s * 0.06} ${-s * 0.24} ${s * 0.07} ${-s * 0.32} ${s * 0.24} ${-s * 0.2} ${s * 0.3} ${s * 0.04} ${s * 0.24} ${s * 0.18} ${s * 0.02} ${s * 0.34} ${-s * 0.27} ${s * 0.15}Z`} fill={`url(#${id}-pit)`} stroke="#f3fcff" strokeOpacity="0.8" strokeWidth="0.800" strokeLinejoin="round" />
        </g>
      ))}
      {holes.map((c) => <use key={`h${c}`} href={`#${id}-hole`} x={(c % cols) * cw} y={Math.floor(c / cols) * ch} width={cw} height={ch} role="img" aria-label="Hole" />)}
      {arrows.map((a) => (
        <g key={`a${a.cell}`} transform={mid(a.cell)} role="img" aria-label={`Turns the ball ${WAY[a.dir] ?? ""}`}>
          {[[0.05, 0.16], [0.03, 0.22], [0.01, 0.3]].map(([out, see]) => <rect key={out} x={-s * (0.34 + out!)} y={-s * (0.31 + out!)} width={s * (0.68 + out! * 2)} height={s * (0.68 + out! * 2)} rx={s * (0.11 + out!)} fill="#41708f" fillOpacity={see} />)}
          <rect x={-s * 0.35} y={-s * 0.36} width={s * 0.7} height={s * 0.7} rx={s * 0.11} fill={`url(#${id}-key)`} />
          <path d={`M${-s * 0.15} ${-s * 0.08}L0 ${s * 0.09} ${s * 0.15} ${-s * 0.08}`} transform={`rotate(${TURN[a.dir] ?? 0})`} stroke="#24405f" strokeWidth={s * 0.08} strokeLinecap="round" strokeLinejoin="round" fill="none" />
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
export const SkidBall = memo(function SkidBall({ id, r, lit }: { id: string; r: number; lit?: boolean }) {
  return (
    <svg className="skid-ball-art" width={r * 2.5} height={r * 2.5} viewBox={`${-r * 1.25} ${-r * 1.25} ${r * 2.5} ${r * 2.5}`} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-ball`} cx="0.33" cy="0.27" r="0.82"><stop offset="0" stopColor="#96f2ff" /><stop offset="0.24" stopColor="#1eaaff" /><stop offset="0.5" stopColor="#0877ff" /><stop offset="0.78" stopColor="#0839c2" /><stop offset="1" stopColor="#0a20a4" /></radialGradient>
        <radialGradient id={`${id}-halo`}><stop offset="0.78" stopColor="#35cfe0" stopOpacity="0.47" /><stop offset="1" stopColor="#35cfe0" stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={r * 1.22} fill={`url(#${id}-halo)`} />
      <ellipse cx={r * 0.08} cy={r * 0.2} rx={r * 1.02} ry={r} fill="#1d5a70" opacity="0.41" />
      <circle cy={r * 0.12} r={r} fill="#1b76ae" />
      {lit ? <g data-fx="" className="skid-lit"><circle cy={r * 0.14} r={r * 1.03} fill="#f0a51c" /><circle cy={r * 0.02} r={r * 1.05} fill="#ffe58a" /></g> : null}
      <circle r={r} fill="#fff" />
      <circle r={r * 0.89} fill={`url(#${id}-ball)`} stroke="#0c5bd0" strokeWidth={r * 0.03} />
      <path d={`M${-r * 0.66} ${-r * 0.2}A${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.12} ${-r * 0.68}`} stroke="#c4fbff" strokeWidth={r * 0.15} strokeLinecap="round" />
      <path d={`M${-r * 0.42} ${r * 0.56}A${r * 0.7} ${r * 0.7} 0 0 0 ${r * 0.6} ${r * 0.36}`} stroke="#22a4ff" strokeWidth={r * 0.1} strokeLinecap="round" />
    </svg>
  );
});
