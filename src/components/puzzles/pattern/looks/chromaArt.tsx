/** Chroma Lines' December 2026 marbles and tubes (docs/build-dec-2026/, signed): the art the board and its box share. */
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
export function ChromaPaints({ id, colours }: { id: string; colours: readonly FlowColour[] }) {
  return (
    <defs>
      {[...new Set(colours)].map((c) => (
        <radialGradient key={c} id={`${id}-${c}`} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor={chromaMix(CHROMA_HEX[c], 0.12)} />
          <stop offset="0.5" stopColor={chromaMix(CHROMA_HEX[c], -0.06)} />
          <stop offset="0.86" stopColor={chromaMix(CHROMA_HEX[c], -0.52)} />
          <stop offset="1" stopColor={chromaMix(CHROMA_HEX[c], -0.4)} />
        </radialGradient>
      ))}
    </defs>
  );
}

/** One glossy marble of radius `r` at (x, y). */
export function Marble({ id, colour, x, y, r }: { id: string; colour: FlowColour; x: number; y: number; r: number }) {
  const hex = CHROMA_HEX[colour];
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 20).toFixed(4)})`}>
      <circle r="20" fill={`url(#${id}-${colour})`} stroke={chromaMix(hex, -0.15)} strokeWidth="0.9" />
      <path d="M-15-5C-14-14-6-18 0-17.500-3-16-2-11-7-8.500S-13-8-15-5Z" fill="#fff" opacity="0.92" />
      <circle cx="1.300" cy="-13.300" r="1.300" fill="#fff" opacity="0.85" />
      <path d="M-2.500 16.500C5 17 12.500 13 15.500 7.500 15 13.500 7 19.500-2.500 16.500Z" fill={chromaMix(hex, 0.72)} opacity="0.85" />
    </g>
  );
}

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

/** The glass tube's strokes, bottom to top: its shadow, dark rim, body, and the light along its upper left. */
export function tubeStrokes(hex: string, w: number): { stroke: string; width: number; opacity?: number; dx?: number; dy?: number }[] {
  return [
    { stroke: "#0b0f33", width: w * 1.12, opacity: 0.55, dy: w * 0.13 },
    { stroke: chromaMix(hex, -0.62), width: w * 1.05 },
    { stroke: chromaMix(hex, -0.16), width: w * 0.94 },
    { stroke: hex, width: w * 0.66 },
    { stroke: chromaMix(hex, 0.55), width: w * 0.13, opacity: 0.85, dx: -w * 0.17, dy: -w * 0.2 },
    { stroke: chromaMix(hex, 0.7), width: Math.max(0.7, w * 0.035), opacity: 0.5, dx: w * 0.17, dy: w * 0.27 },
  ];
}
