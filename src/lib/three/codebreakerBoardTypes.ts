/**
 * Codebreaker's board (Logic, Dec 2026; display only): the picture both views draw, the 2D canvas painter
 * (src/puzzles/codebreakerScene.ts) and the three.js board (src/lib/three/games/codebreaker3d.ts). Types only, no three.js
 * import. Every length is in CSS px in the board's own box (x right, y down from its top-left corner), the brass plate's
 * plane, so the DOM's row numbers, key words and tap targets sit 1:1 over either view.
 */

export type CbMarkKind = "bead" | "ring" | "dash";

export interface CbPegDraw {
  x: number;
  y: number;
  /** Diameter. */
  d: number;
  /** Colour index (0 … 7). */
  c: number;
  /** 0 … 1: a peg dropping into its hole scales in. */
  k: number;
  /** The reveal's smoky peg (not in the code). */
  smoky: boolean;
}

export interface CbMarkDraw {
  x: number;
  y: number;
  r: number;
  kind: CbMarkKind;
  /** 0 … 1: a mark landing scales in. */
  k: number;
}

export interface CbBoardSpec {
  w: number;
  h: number;
  /** The walnut case's width round the brass. */
  F: number;
  /** The brass plate [x0, y0, x1, y1]. */
  plate: [number, number, number, number];
  /** The lid over the code row, 0 shut … 1 swung up. */
  lid: { x0: number; y0: number; x1: number; y1: number; open: number };
  lock: { x: number; y: number; sz: number; open: number; red: boolean };
  /** Every peg hole [x, y, d]. */
  slots: [number, number, number][];
  pegs: CbPegDraw[];
  marks: CbMarkDraw[];
  /** Empty mark pits [x, y, r]. */
  pits: [number, number, number][];
  /** The ebony marks boxes [x0, y0, x1, y1]. */
  inlays: [number, number, number, number][];
  /** The engraved lines between rows (y). */
  rules: number[];
  /** The lit row: the current row's teal inlay or the winning row's gold. */
  hi: { y0: number; y1: number; kind: "cur" | "win" } | null;
  /** The key strip at the foot [x0, y0, x1, y1] and its three marks. */
  keyStrip: [number, number, number, number];
  key: CbMarkDraw[];
  light: "play" | "win" | "loss" | "reveal";
}

export interface CodebreakerBoardView {
  draw(spec: CbBoardSpec, ratio: number): void;
  dispose(): void;
}

export interface CodebreakerBoardModule {
  /** Builds the view on `canvas`; null (or a throw) means the 2D board draws. `onLost` fires on a lost context. */
  create(canvas: HTMLCanvasElement, onLost: () => void): CodebreakerBoardView | null;
}

/**
 * The pegs' glass colours and their etched shapes (colour is never the only signal). Game art, never page chrome. The bases
 * are the signed mockup's rendered glass (docs/mockups/new-games-dec-2026/assets/3d/codebreaker/peg-<i>.webp, Joe's review
 * of PR 773): deep, saturated glass, `hi` its lit side and `lo` its shade.
 */
export const CB_PEG_ART: readonly { base: string; hi: string; lo: string; glyph: CbGlyph; name: string }[] = [
  { base: "#a3071a", hi: "#e0485a", lo: "#5c0410", glyph: "circle", name: "red" }, // design-lint-ignore: game art (glass peg)
  { base: "#045096", hi: "#3d8ad6", lo: "#022c58", glyph: "square", name: "blue" }, // design-lint-ignore: game art (glass peg)
  { base: "#aa8400", hi: "#e8c23a", lo: "#604a00", glyph: "triangle", name: "yellow" }, // design-lint-ignore: game art (glass peg)
  { base: "#017d3e", hi: "#34b872", lo: "#00461f", glyph: "diamond", name: "green" }, // design-lint-ignore: game art (glass peg)
  { base: "#5d3d95", hi: "#9373cf", lo: "#331e58", glyph: "star", name: "purple" }, // design-lint-ignore: game art (glass peg)
  { base: "#a85101", hi: "#e8893a", lo: "#5e2c00", glyph: "plus", name: "orange" }, // design-lint-ignore: game art (glass peg)
  { base: "#078e97", hi: "#3fcad2", lo: "#034e53", glyph: "hexagon", name: "cyan" }, // design-lint-ignore: game art (glass peg)
  { base: "#b24887", hi: "#e57fbe", lo: "#66234b", glyph: "cross", name: "pink" }, // design-lint-ignore: game art (glass peg)
];

export type CbGlyph = "circle" | "square" | "triangle" | "diamond" | "star" | "plus" | "hexagon" | "cross";

/**
 * A glyph's outline in a unit box centred on 0 (radius 1): closed polygons, or for the circle a ring. Both views
 * etch these (the 2D painter strokes and fills them, the 3D view paints them on the peg's top).
 */
export function cbGlyphPath(g: CbGlyph): { ring?: [number, number]; polys: [number, number][][] } {
  const reg = (n: number, r: number, rot: number) => Array.from({ length: n }, (_, i): [number, number] => [Math.cos(rot + (i * 2 * Math.PI) / n) * r, Math.sin(rot + (i * 2 * Math.PI) / n) * r]);
  switch (g) {
    case "circle":
      return { ring: [0.62, 0.32], polys: [] };
    case "square":
      return { polys: [reg(4, 0.72, Math.PI / 4)] };
    case "triangle":
      return { polys: [reg(3, 0.78, -Math.PI / 2).map(([x, y]) => [x, y + 0.12] as [number, number])] };
    case "diamond":
      return { polys: [reg(4, 0.78, 0)] };
    case "star":
      return { polys: [Array.from({ length: 10 }, (_, i): [number, number] => { const r = i % 2 ? 0.36 : 0.8; const a = -Math.PI / 2 + (i * Math.PI) / 5; return [Math.cos(a) * r, Math.sin(a) * r]; })] };
    case "plus": {
      const a = 0.26, b = 0.74;
      return { polys: [[[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]] };
    }
    case "hexagon":
      return { polys: [reg(6, 0.74, 0)] };
    case "cross": {
      const a = 0.24, b = 0.74;
      const plus: [number, number][] = [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]];
      const c = Math.SQRT1_2;
      return { polys: [plus.map(([x, y]) => [x * c - y * c, x * c + y * c] as [number, number])] };
    }
  }
}
