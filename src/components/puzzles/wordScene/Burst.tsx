import type { CSSProperties } from "react";

/** A finish's burst of light: long and short rays round a hot centre (display only; its size and time are the caller's). */
const RAYS = Array.from({ length: 16 }, (_, i) => ({ a: (i * 360) / 16 + (i % 3) * 4, l: i % 4 === 0 ? 48 : i % 2 ? 26 : 37 }));
export function Burst({ style }: { style: CSSProperties }) {
  return (
    <svg data-t="" aria-hidden="true" viewBox="-50 -50 100 100" className="scene-burst" style={style}>
      <defs>
        <radialGradient id="scene-burst-glow"><stop offset="0" stopColor="#ffe9a0" stopOpacity="0.85" /><stop offset="0.4" stopColor="#ffd468" stopOpacity="0.34" /><stop offset="1" stopColor="#ffc94a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle r="50" fill="url(#scene-burst-glow)" />
      {RAYS.map(({ a, l }) => <path key={a} d={`M-1.7 0L0 ${-l}L1.7 0Z`} transform={`rotate(${a})`} fill="#ffe9a4" />)}
      <circle r="5.5" fill="#fffdf0" />
    </svg>
  );
}
