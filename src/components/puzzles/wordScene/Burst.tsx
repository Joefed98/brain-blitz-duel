import type { CSSProperties } from "react";

/** A finish's burst of light: long and short rays round a white-hot core, in a soft halo (display only; its size and time are the caller's). */
const RAYS = Array.from({ length: 16 }, (_, i) => ({ a: (i * 360) / 16 + (i % 3) * 4 + 6, l: i % 4 === 0 ? 43 : i % 2 ? 25 : 35, w: i % 2 ? 1.6 : 2.3 }));
export function Burst({ style }: { style: CSSProperties }) {
  return (
    <svg data-t="" aria-hidden="true" viewBox="-50 -50 100 100" className="scene-burst" style={style}>
      <defs>
        <radialGradient id="scene-burst-glow"><stop offset="0" stopColor="#fff0bd" stopOpacity="0.9" /><stop offset="0.24" stopColor="#ffdd8c" stopOpacity="0.5" /><stop offset="0.6" stopColor="#ffd07a" stopOpacity="0.2" /><stop offset="1" stopColor="#ffc94a" stopOpacity="0" /></radialGradient>
        <radialGradient id="scene-burst-core"><stop offset="0.55" stopColor="#fffdf4" /><stop offset="1" stopColor="#fff3c8" stopOpacity="0" /></radialGradient>
      </defs>
      <circle r="50" fill="url(#scene-burst-glow)" />
      {RAYS.map(({ a, l, w }) => <path key={a} d={`M${-w} 0L0 ${-l}L${w} 0Z`} transform={`rotate(${a})`} fill={l > 30 ? "#ffe9a8" : "#fff6da"} />)}
      <path d="M-38 0L0 -1.3L38 0L0 1.3ZM0 -30L1.2 0L0 30L-1.2 0Z" fill="#fffdf2" />
      <circle r="11.5" fill="url(#scene-burst-core)" />
    </svg>
  );
}
