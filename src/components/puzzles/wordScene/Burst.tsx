import type { CSSProperties } from "react";

/** A finish's burst of light: long and short rays round a hot centre (display only; its size and time are the caller's). */
const RAYS = Array.from({ length: 16 }, (_, i) => ({ a: (i * 360) / 16 + (i % 3) * 4, l: i % 4 === 0 ? 48 : i % 2 ? 26 : 37 }));
export function Burst({ style }: { style: CSSProperties }) {
  return (
    <svg data-t="" aria-hidden="true" viewBox="-50 -50 100 100" className="scene-burst" style={style}>
      <circle r="44" fill="rgb(255 206 92 / 0.2)" />
      <circle r="24" fill="rgb(255 222 130 / 0.4)" />
      {RAYS.map(({ a, l }) => <path key={a} d={`M-2.2 0L0 ${-l}L2.2 0Z`} transform={`rotate(${a})`} fill="#ffe9a4" />)}
      <circle r="8" fill="#fffdf0" />
    </svg>
  );
}
