/** Chroma Lines' December 2026 marbles and tubes (docs/build-dec-2026/, signed): the art the board and its box share. */
import { memo } from "react";
import type { FlowColour } from "@/lib/duel/types";

/** A line's colour in this look. Colour is the only thing that tells the marbles apart, so the fourteen stand well clear. */
export const CHROMA_HEX: Record<FlowColour, string> = {
  RED: "#ff3148", // design-lint-ignore: game art, a line colour
  BLUE: "#3472ff", // design-lint-ignore: game art, a line colour
  GREEN: "#38df68", // design-lint-ignore: game art, a line colour
  PURPLE: "#b36bff", // design-lint-ignore: game art, a line colour
  PINK: "#ff43bf", // design-lint-ignore: game art, a line colour
  ORANGE: "#ff8c1c", // design-lint-ignore: game art, a line colour
  BROWN: "#a8683a", // design-lint-ignore: game art, a line colour
  YELLOW: "#ffee2a", // design-lint-ignore: game art, a line colour
  TEAL: "#00e0ff", // design-lint-ignore: game art, a line colour
  WHITE: "#f2f4f9", // design-lint-ignore: game art, a line colour
  LIME: "#aaf23c", // design-lint-ignore: game art, a line colour
  SILVER: "#8491ab", // design-lint-ignore: game art, a line colour
  CYAN: "#12b39a", // design-lint-ignore: game art, a line colour
  TAN: "#e6c390", // design-lint-ignore: game art, a line colour
};

/** `hex` towards black (below 0) or white (above 0). */
export function chromaMix(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16), to = amount < 0 ? 0 : 255, t = Math.abs(amount);
  return `#${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) + (to - ((n >> s) & 255)) * t).toString(16).padStart(2, "0")).join("")}`;
}

/** The marbles' and rings' paints for these colours, once per picture (`id` names them). */
export function ChromaPaints({ id, colours, glow = false }: { id: string; colours: readonly FlowColour[]; glow?: boolean }) {
  return (
    <defs>
      {[...new Set(colours)].map((c) => (
        <radialGradient key={c} id={`${id}-${c}`} cx="0.34" cy="0.3" r="0.76">
          <stop offset="0" stopColor={chromaMix(CHROMA_HEX[c], 0.2)} />
          <stop offset="0.42" stopColor={chromaMix(CHROMA_HEX[c], -0.03)} />
          <stop offset="0.66" stopColor={chromaMix(CHROMA_HEX[c], -0.24)} />
          <stop offset="0.86" stopColor={chromaMix(CHROMA_HEX[c], -0.55)} />
          <stop offset="0.96" stopColor={chromaMix(CHROMA_HEX[c], -0.4)} />
          <stop offset="1" stopColor={chromaMix(CHROMA_HEX[c], -0.12)} />
        </radialGradient>
      ))}
      {glow
        ? [...new Set(colours)].map((c) => (
            <radialGradient key={c} id={`${id}-${c}-glow`}>
              <stop offset="0.5" stopColor={CHROMA_HEX[c]} stopOpacity="0.38" />
              <stop offset="1" stopColor={CHROMA_HEX[c]} stopOpacity="0" />
            </radialGradient>
          ))
        : null}
      <radialGradient id={`${id}-shine`}>
        <stop offset="0" stopColor="#fff" />
        <stop offset="0.6" stopColor="#fff" stopOpacity="0.96" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-well`}>
        <stop offset="0.8" stopColor="#0c0f30" stopOpacity="0.9" />
        <stop offset="1" stopColor="#0c0f30" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** One glossy marble of radius `r` at (x, y). */
export const Marble = memo(function Marble({ id, colour, x, y, r }: { id: string; colour: FlowColour; x: number; y: number; r: number }) {
  const hex = CHROMA_HEX[colour];
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 20).toFixed(4)})`}>
      <circle r="20" fill={`url(#${id}-${colour})`} stroke={chromaMix(hex, -0.12)} strokeWidth="0.7" />
      <path d="M-15.500-3.500C-15-8-12-11.500-7-13.500L0-15.500-3-12.500C-6-8-10-7-13.500-6Z" fill="#fff" opacity="0.72" />
      <ellipse cx="-8.300" cy="-9.700" rx="6.400" ry="4" transform="rotate(-32 -8.300 -9.700)" fill={`url(#${id}-shine)`} />
      <ellipse cx="0.800" cy="-13" rx="1.900" ry="1.400" fill={`url(#${id}-shine)`} opacity="0.9" />
      <path d="M-4.500 16.200C3 17.800 11.500 14.800 15.800 6.500 14.200 14.500 5 20.300-4.500 16.200Z" fill={chromaMix(hex, 0.55)} opacity="0.9" />
      <path d="M2 16.600C7 16.200 11.500 13 14.200 8.800" stroke={chromaMix(hex, 0.88)} strokeWidth="1.300" strokeLinecap="round" fill="none" opacity="0.85" />
    </g>
  );
});

/** A one-way route's end: a ring of its colour round an open middle. */
export function MarbleRing({ colour, x, y, r }: { colour: FlowColour; x: number; y: number; r: number }) {
  const hex = CHROMA_HEX[colour];
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 20).toFixed(4)})`} fill="none">
      <circle r="15.800" stroke={chromaMix(hex, -0.62)} strokeWidth="9.600" />
      <circle r="15.800" stroke={hex} strokeWidth="7.800" />
      <path d="M-16-1A16 16 0 0 1 0-16.500" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.700" strokeLinecap="round" />
    </g>
  );
}

type Pt = { x: number; y: number };
/** The tube's middle line: straight runs with round bends of radius `bend`. */
export function tubePath(points: readonly Pt[], bend: number): string {
  let d = "";
  points.forEach((p, i) => {
    const a = points[i - 1], b = points[i + 1];
    if (!a) d += `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    else if (!b || (a.x === b.x) || (a.y === b.y)) d += `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    else {
      const near = (q: Pt) => `${(p.x + Math.sign(Math.round(q.x - p.x)) * bend).toFixed(1)} ${(p.y + Math.sign(Math.round(q.y - p.y)) * bend).toFixed(1)}`;
      d += `L${near(a)}Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${near(b)}`;
    }
  });
  return d;
}

/** The glass tube's strokes, bottom to top: its shadow, its round side darkening to the rim in fine steps, and the light along its upper left. */
export function tubeStrokes(hex: string, w: number): { stroke: string; width: number; opacity?: number; dx?: number; dy?: number }[] {
  return [
    { stroke: "#0b0f33", width: w * 1.16, opacity: 0.22, dy: w * 0.16 },
    { stroke: "#0b0f33", width: w * 1.08, opacity: 0.38, dy: w * 0.09 },
    { stroke: chromaMix(hex, -0.6), width: w * 1.02 },
    { stroke: chromaMix(hex, -0.36), width: w * 0.95 },
    { stroke: chromaMix(hex, -0.18), width: w * 0.88 },
    { stroke: chromaMix(hex, -0.07), width: w * 0.8 },
    { stroke: hex, width: w * 0.68 },
    { stroke: chromaMix(hex, 0.3), width: w * 0.17, opacity: 0.5, dx: -w * 0.18, dy: -w * 0.2 },
    { stroke: chromaMix(hex, 0.76), width: w * 0.075, opacity: 0.94, dx: -w * 0.18, dy: -w * 0.2 },
    { stroke: chromaMix(hex, 0.6), width: Math.max(0.6, w * 0.03), opacity: 0.45, dx: w * 0.22, dy: w * 0.3 },
  ];
}
