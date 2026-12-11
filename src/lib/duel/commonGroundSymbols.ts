/**
 * Common Ground's symbols (working name; 11 Dec 2026): 91 glyphs of our own, drawn in code (no emoji, no copied art).
 * Thirteen families of seven, each glyph told apart by its shape alone (a count of points, sides, petals, teeth, dots,
 * spokes or rays); its colour, one of the 32 player colours (`--jz-player-N`), is a second cue, never the only one.
 *
 * Each glyph is one SVG path in a 100 × 100 box centred on 50, 50, filled with the even-odd rule (rings and holes are
 * sub-paths). Pure; the paths are built once and cached.
 */

export interface CommonGroundGlyph {
  id: number;
  /** The family and its count, for names in checks and the reveal ("star of 5"). */
  family: string;
  count: number;
  path: string;
  /** A player colour token index (0 … 31). */
  colour: number;
}

const F = (v: number) => (Math.round(v * 10) / 10).toString();

function pt(r: number, angleDeg: number): [number, number] {
  const a = (angleDeg * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
}

function poly(points: readonly [number, number][]): string {
  return points.map(([x, y], i) => `${i ? "L" : "M"}${F(x)} ${F(y)}`).join("") + "Z";
}

function regular(sides: number, r: number, offset = -90): [number, number][] {
  return Array.from({ length: sides }, (_, i) => pt(r, offset + (360 * i) / sides));
}

function star(points: number, outer: number, inner: number): [number, number][] {
  return Array.from({ length: points * 2 }, (_, i) => pt(i % 2 ? inner : outer, -90 + (180 * i) / points));
}

/** A circle as a sub-path (two arcs). */
function circle(cx: number, cy: number, r: number): string {
  return `M${F(cx - r)} ${F(cy)}a${F(r)} ${F(r)} 0 1 0 ${F(2 * r)} 0a${F(r)} ${F(r)} 0 1 0 ${F(-2 * r)} 0Z`;
}

/** A thin bar from the centre outwards at an angle, as a quad. */
function ray(angleDeg: number, r0: number, r1: number, half: number): string {
  const [x0, y0] = pt(r0, angleDeg);
  const [x1, y1] = pt(r1, angleDeg);
  const a = ((angleDeg + 90) * Math.PI) / 180;
  const dx = half * Math.cos(a);
  const dy = half * Math.sin(a);
  return poly([
    [x0 + dx, y0 + dy],
    [x1 + dx, y1 + dy],
    [x1 - dx, y1 - dy],
    [x0 - dx, y0 - dy],
  ]);
}

/** The thirteen families; each takes counts start … start + 6. */
const FAMILIES: { name: string; start: number; draw: (n: number) => string }[] = [
  { name: "shape", start: 3, draw: (n) => poly(regular(n, 44)) },
  { name: "frame", start: 3, draw: (n) => poly(regular(n, 46)) + poly(regular(n, 26)) },
  { name: "star", start: 4, draw: (n) => poly(star(n, 47, 20)) },
  { name: "ring star", start: 4, draw: (n) => poly(star(n, 47, 24)) + circle(50, 50, 10) },
  {
    name: "flower",
    start: 3,
    draw: (n) => Array.from({ length: n }, (_, i) => circle(...pt(26, -90 + (360 * i) / n), 16)).join("") + circle(50, 50, 9),
  },
  {
    name: "gear",
    start: 5,
    draw: (n) => {
      const pts: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const a = (360 * i) / n - 90;
        const w = 360 / n / 4;
        pts.push(pt(36, a - 2 * w), pt(47, a - w), pt(47, a + w), pt(36, a + 2 * w));
      }
      return poly(pts) + circle(50, 50, 13);
    },
  },
  { name: "dots", start: 3, draw: (n) => Array.from({ length: n }, (_, i) => circle(...pt(32, -90 + (360 * i) / n), 11)).join("") },
  {
    name: "wheel",
    start: 3,
    draw: (n) => circle(50, 50, 47) + circle(50, 50, 38) + Array.from({ length: n }, (_, i) => ray(-90 + (360 * i) / n, 0, 39, 4)).join(""),
  },
  { name: "burst", start: 3, draw: (n) => circle(50, 50, 12) + Array.from({ length: n }, (_, i) => ray(-90 + (360 * i) / n, 16, 48, 5)).join("") },
  {
    name: "bars",
    start: 1,
    draw: (n) => {
      const h = 84 / (2 * n - 1);
      return Array.from({ length: n }, (_, i) => poly([[12, 8 + 2 * i * h], [88, 8 + 2 * i * h], [88, 8 + (2 * i + 1) * h], [12, 8 + (2 * i + 1) * h]])).join("");
    },
  },
  {
    name: "chevrons",
    start: 1,
    draw: (n) => {
      const step = 70 / n;
      return Array.from({ length: n }, (_, i) => {
        const y = 15 + i * step;
        const t = Math.min(12, step * 0.6);
        return poly([[10, y + 22], [50, y], [90, y + 22], [90, y + 22 + t], [50, y + t], [10, y + 22 + t]]);
      }).join("");
    },
  },
  {
    name: "moon",
    start: 1,
    draw: (n) => {
      // A crescent (a disc less an offset disc, even-odd) and n small dots in its hollow.
      const dots = Array.from({ length: n }, (_, i) => circle(...pt(26, -60 + (120 * (i + 0.5)) / n - 0), 4.5)).join("");
      return circle(44, 50, 40) + circle(60, 50, 32) + dots;
    },
  },
  {
    name: "pips",
    start: 1,
    draw: (n) => {
      // A rounded square tile with n pips in a grid.
      const tile = poly([[10, 10], [90, 10], [90, 90], [10, 90]]);
      const cols = n <= 3 ? n : Math.ceil(n / 2);
      const rows = n <= 3 ? 1 : 2;
      const pips: string[] = [];
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols);
        const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
        const c = i % cols;
        const x = 50 + (c - (inRow - 1) / 2) * (66 / Math.max(cols, 2));
        const y = rows === 1 ? 50 : 32 + r * 36;
        pips.push(circle(x, y, 7));
      }
      return tile + pips.join("");
    },
  },
];

const PER_FAMILY = 7;
let LIBRARY: CommonGroundGlyph[] | null = null;

/** The whole library, ids 0 … 90 (family × 7 + variant). */
export function commonGroundGlyphs(): CommonGroundGlyph[] {
  if (LIBRARY) return LIBRARY;
  LIBRARY = FAMILIES.flatMap((f, fi) =>
    Array.from({ length: PER_FAMILY }, (_, v) => {
      const id = fi * PER_FAMILY + v;
      const count = f.start + v;
      // Spread colours so neighbours in a family differ and each colour serves about three glyphs.
      return { id, family: f.name, count, path: f.draw(count), colour: (id * 11) % 32 };
    }),
  );
  return LIBRARY;
}

export function commonGroundGlyph(id: number): CommonGroundGlyph {
  const lib = commonGroundGlyphs();
  return lib[((id % lib.length) + lib.length) % lib.length]!;
}

/** "star of 5": the glyph's name in plain words (the reveal and screen readers). */
export function commonGroundGlyphName(id: number): string {
  const g = commonGroundGlyph(id);
  return `${g.family} of ${g.count}`;
}
