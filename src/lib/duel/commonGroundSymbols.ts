/**
 * Common Ground's pictures (18 Dec 2026, Joe: the signed mockup's illustrated, nameable objects, not abstract shapes):
 * 91 everyday objects drawn in code (no emoji, no copied art), each one a thing anyone names at a glance (heart, rocket,
 * anchor, key, moon, bell, cherries, eye …) and told apart from every other by its outline, at Expert's ten a card.
 * Colour (the player colours, `--jz-player-N`, plus a few natural ones) is a second cue, never the only one.
 *
 * Each picture is drawn in a 100 × 100 box centred on 50, 50, as the mockup's die-cut enamel sticker: `parts` are its
 * filled pieces in drawing order (their union is the sticker's outline, cut out with a white edge), each in its own
 * colour; `details` are the lines and marks drawn over them (a fish's eye, a leaf's veins). Pure; built once and cached.
 * Display only: the deal stores picture ids (0 … 90), never these drawings.
 */

/** A colour: a player colour index (0 … 31), a natural colour ("#rrggbb"), or the part's own colour darkened or lit. */
export type GlyphColour = number | `#${string}` | "dark" | "light";

export interface GlyphPart {
  d: string;
  c: GlyphColour;
}

export interface GlyphDetail {
  d: string;
  /** Filled in this colour. */
  f?: GlyphColour;
  /** Stroked in this colour (round caps and joins), `w` units wide. */
  s?: GlyphColour;
  w?: number;
}

export interface CommonGroundGlyph {
  id: number;
  /** The object's name in plain words (the reveal, screen readers and checks): "anchor". */
  name: string;
  parts: GlyphPart[];
  details: GlyphDetail[];
  /** The main colour: the last (topmost) part's. */
  colour: GlyphColour;
}

/* ------------------------------------------------------------------ drawing helpers (100-unit box) */

const F = (v: number) => (Math.round(v * 10) / 10).toString();

/** A circle, as one closed path. */
const C = (cx: number, cy: number, r: number) =>
  `M${F(cx - r)} ${F(cy)}a${F(r)} ${F(r)} 0 1 0 ${F(2 * r)} 0a${F(r)} ${F(r)} 0 1 0 ${F(-2 * r)} 0Z`;

/** An ellipse, as one closed path. */
const E = (cx: number, cy: number, rx: number, ry: number) =>
  `M${F(cx - rx)} ${F(cy)}a${F(rx)} ${F(ry)} 0 1 0 ${F(2 * rx)} 0a${F(rx)} ${F(ry)} 0 1 0 ${F(-2 * rx)} 0Z`;

/** A rectangle with rounded corners (r 0: square). */
function R(x: number, y: number, w: number, h: number, r = 0): string {
  const q = Math.min(r, w / 2, h / 2);
  if (q <= 0) return `M${F(x)} ${F(y)}H${F(x + w)}V${F(y + h)}H${F(x)}Z`;
  return (
    `M${F(x + q)} ${F(y)}H${F(x + w - q)}A${F(q)} ${F(q)} 0 0 1 ${F(x + w)} ${F(y + q)}V${F(y + h - q)}` +
    `A${F(q)} ${F(q)} 0 0 1 ${F(x + w - q)} ${F(y + h)}H${F(x + q)}A${F(q)} ${F(q)} 0 0 1 ${F(x)} ${F(y + h - q)}` +
    `V${F(y + q)}A${F(q)} ${F(q)} 0 0 1 ${F(x + q)} ${F(y)}Z`
  );
}

/** A closed polygon. */
const P = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${F(x)} ${F(y)}`).join("") + "Z";

/** An open polyline (for strokes). */
const L = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${F(x)} ${F(y)}`).join("");

const rad = (deg: number) => (deg * Math.PI) / 180;

/** A point at radius r and angle a (degrees, 0 = right, clockwise on screen) round cx, cy. */
const at = (cx: number, cy: number, r: number, a: number): [number, number] => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];

/** An ellipse turned by `deg`, as a polygon (petals, wings, leaves). */
function ER(cx: number, cy: number, rx: number, ry: number, deg: number): string {
  const t = rad(deg);
  const pts: [number, number][] = [];
  for (let i = 0; i < 28; i++) {
    const u = (i / 28) * Math.PI * 2;
    const x = rx * Math.cos(u);
    const y = ry * Math.sin(u);
    pts.push([cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)]);
  }
  return P(pts);
}

/** A star's points: n tips at radius ro, the valleys at ri. */
function starPts(cx: number, cy: number, n: number, ro: number, ri: number, a0 = -90): [number, number][] {
  return Array.from({ length: n * 2 }, (_, i) => at(cx, cy, i % 2 ? ri : ro, a0 + (180 * i) / n));
}

/** A bar from one point to another, `w` wide, as a polygon. */
function bar(x0: number, y0: number, x1: number, y1: number, w: number): string {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  const dx = (w / 2) * Math.cos(a);
  const dy = (w / 2) * Math.sin(a);
  return P([
    [x0 + dx, y0 + dy],
    [x1 + dx, y1 + dy],
    [x1 - dx, y1 - dy],
    [x0 - dx, y0 - dy],
  ]);
}

/* ------------------------------------------------------------------ colours */

// Player colours by their look (src/design/tokens.css --jz-player-N).
const YELLOW = 0;
const ORANGE = 1;
const RED = 2;
const PINK = 3;
const VIOLET = 4;
const PERIWINKLE = 5;
const SKY = 6;
const CYAN = 7;
const MINT = 8;
const SLATE = 9;
const GREEN = 10;
const PEACH = 11;
const ORCHID = 14;
const BLUE = 16;
const CREAM = 17;
const SALMON = 18;
const AMBER = 19;
const LAVENDER = 21;
const BRIGHT_GREEN = 22;
const MAGENTA = 23;
const LEAF = 24;
const AQUA = 26;
const RUST = 27;
const KHAKI = 28;
const LIME = 29;
const WOOD = 31;
// Natural colours the wheel has no match for.
const INK = "#33333F"; // design-lint-ignore: picture art (the board's own drawing)
const SNOW = "#F3F5FA"; // design-lint-ignore: picture art (the board's own drawing)
const STEEL = "#9AA3B5"; // design-lint-ignore: picture art (the board's own drawing)
const STEM = "#4E9A34"; // design-lint-ignore: picture art (the board's own drawing)
const CHERRY = "#D8263A"; // design-lint-ignore: picture art (the board's own drawing)
const FACE = "#FBF7EF"; // design-lint-ignore: picture art (the board's own drawing)

type Draw = { name: string; parts: GlyphPart[]; details?: GlyphDetail[] };
const part = (d: string, c: GlyphColour): GlyphPart => ({ d, c });
const fill = (d: string, f: GlyphColour): GlyphDetail => ({ d, f });
const line = (d: string, s: GlyphColour, w = 3.5): GlyphDetail => ({ d, s, w });
const eyes = (x0: number, x1: number, y: number, r = 4.5): GlyphDetail[] => [fill(C(x0, y, r), INK), fill(C(x1, y, r), INK)];

/* ------------------------------------------------------------------ the 91 pictures */

const PICTURES: Draw[] = [
  // ---- sky and nature
  { name: "star", parts: [part(P(starPts(50, 54, 5, 46, 19)), YELLOW)] },
  { name: "heart", parts: [part("M50 88C20 66 8 50 12 32C16 15 38 12 50 28C62 12 84 15 88 32C92 50 80 66 50 88Z", RED)] },
  { name: "lightning bolt", parts: [part(P([[60, 4], [18, 56], [46, 56], [36, 96], [82, 40], [54, 40], [68, 4]]), AMBER)] },
  { name: "moon", parts: [part("M60 8A42 42 0 1 0 92 68A34 34 0 1 1 60 8Z", PERIWINKLE)], details: [fill(C(30, 42, 5), "dark"), fill(C(38, 70, 4), "dark")] },
  {
    name: "sun",
    parts: [part(P(starPts(50, 50, 12, 47, 32)), ORANGE), part(C(50, 50, 27), YELLOW)],
    details: [...eyes(41, 59, 45, 3.5), line("M39 56Q50 66 61 56", INK)],
  },
  { name: "cloud", parts: [part(C(32, 58, 18), SKY), part(C(54, 44, 24), SKY), part(C(74, 60, 16), SKY), part(R(16, 56, 72, 22, 11), SKY)] },
  { name: "water drop", parts: [part("M50 6C62 28 80 44 80 64A30 30 0 1 1 20 64C20 44 38 28 50 6Z", BLUE)], details: [line("M34 62Q34 76 44 80", "light", 4)] },
  {
    name: "flame",
    parts: [
      part("M52 4C60 24 86 38 84 64C82 84 66 96 50 96C32 96 16 84 16 64C16 48 28 38 32 24C38 34 42 40 46 42C48 28 50 16 52 4Z", ORANGE),
      part("M50 50C58 60 68 68 66 80C64 90 58 92 50 92C42 92 34 88 34 80C34 70 44 64 50 50Z", YELLOW),
    ],
  },
  {
    name: "snowflake",
    parts: [0, 60, 120].map((a) => part(bar(...at(50, 50, 46, a), ...at(50, 50, 46, a + 180), 9), CYAN)),
    details: [0, 60, 120, 180, 240, 300].flatMap((a) => [
      line(L([at(50, 50, 28, a), at(50, 50, 38, a - 22)]), "dark", 4),
      line(L([at(50, 50, 28, a), at(50, 50, 38, a + 22)]), "dark", 4),
    ]),
  },
  {
    name: "rainbow",
    parts: [
      part("M6 76A44 44 0 0 1 94 76H82A32 32 0 0 0 18 76Z", RED),
      part("M18 76A32 32 0 0 1 82 76H72A22 22 0 0 0 28 76Z", YELLOW),
      part("M28 76A22 22 0 0 1 72 76H62A12 12 0 0 0 38 76Z", BLUE),
    ],
  },
  {
    name: "planet",
    parts: [part(ER(50, 52, 47, 12, -18), AMBER), part(C(50, 50, 27), VIOLET)],
    details: [line("M18 66Q50 66 84 40", AMBER, 6), line("M32 40Q46 36 60 40", "light", 3)],
  },
  { name: "leaf", parts: [part("M16 86C10 42 44 12 88 12C90 56 60 90 16 86Z", GREEN)], details: [line("M20 82L82 18", "dark", 3.5), line("M38 64L36 44", "dark", 3), line("M52 50L50 30", "dark", 3), line("M38 64L58 66", "dark", 3), line("M52 50L72 52", "dark", 3)] },
  {
    name: "four-leaf clover",
    parts: [part(R(46, 50, 8, 44, 4), STEM), part(C(50, 28, 17), BRIGHT_GREEN), part(C(72, 50, 17), BRIGHT_GREEN), part(C(50, 72, 17), BRIGHT_GREEN), part(C(28, 50, 17), BRIGHT_GREEN)],
    details: [fill(C(50, 50, 6), "dark")],
  },
  {
    name: "pine tree",
    parts: [part(R(43, 76, 14, 20, 2), WOOD), part(P([[50, 4], [76, 36], [24, 36]]), LEAF), part(P([[50, 22], [82, 58], [18, 58]]), LEAF), part(P([[50, 40], [88, 80], [12, 80]]), LEAF)],
  },
  {
    name: "flower",
    parts: [...[0, 60, 120, 180, 240, 300].map((a) => part(ER(...at(50, 50, 26, a), 18, 12, a), ORCHID)), part(C(50, 50, 15), YELLOW)],
    details: [fill(C(46, 46, 3), "dark"), fill(C(54, 52, 3), "dark")],
  },
  {
    name: "tulip",
    parts: [
      part(R(47, 50, 7, 46, 3), STEM),
      part("M50 94C40 92 26 82 24 64C38 66 48 76 50 94Z", STEM),
      part("M26 16L38 28L50 10L62 28L74 16C80 42 72 60 50 60C28 60 20 42 26 16Z", MAGENTA),
    ],
  },
  {
    name: "cactus",
    parts: [
      part(R(16, 30, 16, 32, 8), LEAF),
      part(R(16, 50, 30, 12, 6), LEAF),
      part(R(68, 20, 16, 32, 8), LEAF),
      part(R(54, 42, 30, 12, 6), LEAF),
      part(R(36, 10, 28, 70, 14), LEAF),
      part(P([[30, 76], [70, 76], [64, 96], [36, 96]]), RUST),
    ],
    details: [line("M50 20V70", "dark", 3), fill(C(42, 32, 2), "light"), fill(C(58, 48, 2), "light"), fill(C(42, 60, 2), "light")],
  },
  {
    name: "mushroom",
    parts: [part(R(36, 46, 28, 46, 12), CREAM), part("M6 54C6 26 28 8 50 8C72 8 94 26 94 54C70 60 30 60 6 54Z", RED)],
    details: [fill(C(30, 32, 7), SNOW), fill(C(56, 22, 6), SNOW), fill(C(72, 40, 7), SNOW), fill(C(46, 44, 4), SNOW)],
  },
  {
    name: "acorn",
    parts: [part("M24 40H76C76 66 64 86 50 94C36 86 24 66 24 40Z", AMBER), part(R(46, 4, 8, 18, 3), WOOD), part("M16 44C16 24 32 14 50 14C68 14 84 24 84 44Z", WOOD)],
    details: [line("M28 26L72 26", "dark", 2.5), line("M20 36L80 36", "dark", 2.5)],
  },
  // ---- food
  {
    name: "cherries",
    parts: [
      part("M33 58Q42 30 60 12L65 16Q48 34 39 59Z", STEM),
      part("M64 50Q64 30 60 12L66 12Q70 30 70 50Z", STEM),
      part(ER(74, 14, 14, 6, -20), STEM),
      part(C(32, 72, 18), CHERRY),
      part(C(68, 64, 18), CHERRY),
    ],
    details: [fill(C(26, 66, 4), "light"), fill(C(62, 58, 4), "light")],
  },
  {
    name: "apple",
    parts: [part(R(46, 8, 7, 22, 3), WOOD), part(ER(66, 16, 13, 6, -30), STEM), part("M50 32C40 22 16 22 14 50C12 74 32 94 50 86C68 94 88 74 86 50C84 22 60 22 50 32Z", RED)],
    details: [line("M28 46Q28 36 36 34", "light", 4)],
  },
  { name: "pear", parts: [part(R(47, 4, 6, 16, 3), WOOD), part("M50 14C60 14 62 26 62 36C62 48 82 56 82 72C82 88 68 96 50 96C32 96 18 88 18 72C18 56 38 48 38 36C38 26 40 14 50 14Z", LIME)] },
  { name: "banana", parts: [part("M12 26C16 62 44 88 88 80C92 76 90 70 84 70C52 72 30 52 26 24C24 16 12 16 12 26Z", YELLOW)], details: [fill(C(86, 76, 4), WOOD), fill(R(14, 18, 10, 8, 3), WOOD)] },
  { name: "lemon", parts: [part("M6 50L14 43C22 30 34 22 50 22C66 22 78 30 86 43L94 50L86 57C78 70 66 78 50 78C34 78 22 70 14 57Z", YELLOW)], details: [line("M30 40Q40 32 52 32", "light", 4)] },
  {
    name: "strawberry",
    parts: [part("M50 94C28 80 14 60 16 40C18 28 32 22 50 24C68 22 82 28 84 40C86 60 72 80 50 94Z", RED), part(P(starPts(50, 24, 5, 20, 7, 90)), STEM)],
    details: [[36, 44], [50, 40], [64, 44], [40, 60], [56, 58], [48, 74], [30, 54], [70, 54]].map(([x, y]) => fill(E(x!, y!, 2, 3), YELLOW)),
  },
  {
    name: "grapes",
    parts: [
      part(ER(66, 12, 14, 6, -15), STEM),
      part(R(47, 6, 6, 16, 3), WOOD),
      ...[[34, 32], [50, 30], [66, 32], [42, 48], [58, 48], [50, 64], [36, 62], [64, 62], [50, 80]].map(([x, y]) => part(C(x!, y!, 12), VIOLET)),
    ],
    details: [fill(C(46, 26, 3), "light"), fill(C(38, 44, 3), "light")],
  },
  {
    name: "carrot",
    parts: [
      part(ER(42, 16, 14, 6, -60), STEM),
      part(ER(58, 16, 14, 6, -120), STEM),
      part(ER(50, 12, 14, 5, -90), STEM),
      part("M30 26C40 20 62 20 70 26C64 54 56 76 50 96C44 76 36 54 30 26Z", ORANGE),
    ],
    details: [line("M38 42L48 44", "dark", 3), line("M58 56L50 58", "dark", 3), line("M42 70L50 72", "dark", 3)],
  },
  {
    name: "pizza slice",
    parts: [part("M50 94L14 22C36 10 64 10 86 22Z", AMBER), part("M14 22C36 10 64 10 86 22L80 32C62 22 38 22 20 32Z", RUST)],
    details: [fill(C(42, 38, 7), CHERRY), fill(C(60, 46, 6), CHERRY), fill(C(50, 66, 6), CHERRY)],
  },
  {
    name: "ice cream cone",
    parts: [part("M30 48H70L50 96Z", KHAKI), part(C(50, 36, 24), ORCHID), part(C(66, 52, 7), ORCHID)],
    details: [line("M38 56L60 74", "dark", 2.5), line("M62 56L42 74", "dark", 2.5), fill(C(50, 10, 6), CHERRY)],
  },
  {
    name: "cupcake",
    parts: [
      part("M22 56H78L70 92H30Z", BLUE),
      part("M18 60C12 48 24 38 32 40C32 26 46 20 54 26C62 20 78 28 72 40C82 40 88 52 82 60Z", ORCHID),
      part(C(54, 18, 8), CHERRY),
    ],
    details: [line("M38 60L40 90", "dark", 3), line("M50 60V90", "dark", 3), line("M62 60L60 90", "dark", 3)],
  },
  {
    name: "cheese",
    parts: [part("M8 70L66 30L92 42V80H8Z", AMBER)],
    details: [fill(C(30, 66, 6), "dark"), fill(C(56, 56, 5), "dark"), fill(C(74, 68, 6), "dark"), fill(C(66, 44, 3), "dark")],
  },
  {
    name: "fried egg",
    parts: [part("M14 52C8 34 24 16 42 20C54 8 78 14 82 32C96 40 94 62 82 70C80 88 56 94 44 84C26 92 8 76 14 52Z", CREAM), part(C(48, 50, 17), AMBER)],
    details: [fill(C(42, 44, 5), "light")],
  },
  {
    name: "doughnut",
    parts: [part(C(50, 50, 44), RUST), part(C(50, 48, 36), ORCHID)],
    details: [
      fill(C(50, 48, 12), FACE),
      line(C(50, 48, 12), "dark", 3),
      line("M30 32L34 36", YELLOW, 4),
      line("M66 28L70 32", CYAN, 4),
      line("M72 58L68 62", YELLOW, 4),
      line("M28 62L32 58", CYAN, 4),
      line("M46 74L52 74", "#FFFFFF", 4), // design-lint-ignore: picture art (the board's own drawing)
    ],
  },
  {
    name: "lollipop",
    parts: [part(R(47, 50, 7, 46, 3), CREAM), part(C(50, 34, 30), MAGENTA)],
    details: [line("M50 34a6 6 0 0 1 6 6a12 12 0 0 1-12 12a18 18 0 0 1-18-18a24 24 0 0 1 24-24", "#FFFFFF", 4.5)], // design-lint-ignore: picture art (the board's own drawing)
  },
  {
    name: "watermelon slice",
    parts: [part("M4 34A46 46 0 0 0 96 34Z", GREEN), part("M14 34A36 36 0 0 0 86 34Z", "#F0475A")], // design-lint-ignore: picture art (the board's own drawing)
    details: [fill(E(36, 46, 2.5, 4), INK), fill(E(50, 56, 2.5, 4), INK), fill(E(64, 46, 2.5, 4), INK), fill(E(50, 40, 2.5, 4), INK)],
  },
  {
    name: "wrapped sweet",
    parts: [part(P([[34, 50], [8, 30], [8, 70]]), PINK), part(P([[66, 50], [92, 30], [92, 70]]), PINK), part(C(50, 50, 22), PINK)],
    details: [line("M40 32L56 68", "light", 5), line("M52 30L64 58", "light", 5)],
  },
  {
    name: "pineapple",
    parts: [part(P([[50, 4], [58, 24], [70, 10], [64, 32], [36, 32], [30, 10], [42, 24]]), STEM), part(E(50, 62, 26, 32), AMBER)],
    details: [line("M30 48L66 88", "dark", 2.5), line("M28 66L50 92", "dark", 2.5), line("M40 34L76 72", "dark", 2.5), line("M70 48L34 88", "dark", 2.5), line("M72 66L50 92", "dark", 2.5), line("M60 34L24 72", "dark", 2.5)],
  },
  // ---- animals
  { name: "fish", parts: [part(P([[64, 50], [94, 28], [94, 72]]), AQUA), part(E(42, 50, 32, 22), AQUA)], details: [fill(C(26, 44, 6), "#FFFFFF"), fill(C(25, 44, 3), INK), line("M44 34Q54 50 44 66", "dark", 3)] }, // design-lint-ignore: picture art (the board's own drawing)
  {
    name: "cat",
    parts: [part(P([[18, 46], [22, 8], [46, 30]]), SLATE), part(P([[82, 46], [78, 8], [54, 30]]), SLATE), part(C(50, 58, 34), SLATE)],
    details: [fill(E(37, 52, 5, 7), INK), fill(E(63, 52, 5, 7), INK), fill(P([[44, 64], [56, 64], [50, 71]]), PINK), line("M8 62L32 66", "dark", 2.5), line("M8 74L32 72", "dark", 2.5), line("M92 62L68 66", "dark", 2.5), line("M92 74L68 72", "dark", 2.5)],
  },
  {
    name: "bird",
    parts: [part(P([[18, 64], [4, 54], [6, 72]]), BLUE), part("M16 62C16 40 34 28 52 30C58 16 80 16 84 30C86 56 72 78 46 78C28 78 16 72 16 62Z", BLUE), part(P([[84, 28], [98, 34], [84, 40]]), AMBER)],
    details: [fill(C(70, 30, 4), INK), line("M30 56Q48 70 60 52", "dark", 3.5)],
  },
  {
    name: "butterfly",
    parts: [part(ER(30, 34, 22, 16, -35), VIOLET), part(ER(70, 34, 22, 16, 35), VIOLET), part(ER(32, 66, 16, 12, 30), ORCHID), part(ER(68, 66, 16, 12, -30), ORCHID), part(R(45, 22, 10, 62, 5), INK)],
    details: [line("M48 22Q42 10 36 8", INK, 3), line("M52 22Q58 10 64 8", INK, 3), fill(C(28, 32, 5), "light"), fill(C(72, 32, 5), "light")],
  },
  {
    name: "snail",
    parts: [part("M6 88V58C6 46 22 46 22 58V74H88C96 74 96 88 88 88Z", KHAKI), part(C(56, 48, 28), ORANGE)],
    details: [line("M56 48a5 5 0 0 1 5 5a10 10 0 0 1-10 10a15 15 0 0 1-15-15a20 20 0 0 1 20-20", "dark", 4), line("M10 50L6 38", "dark", 3), line("M18 50L22 38", "dark", 3)],
  },
  {
    name: "ladybird",
    parts: [part(C(50, 22, 14), INK), part(C(50, 56, 36), RED)],
    details: [line("M50 24V92", INK, 3.5), fill(C(34, 46, 7), INK), fill(C(66, 46, 7), INK), fill(C(32, 70, 6), INK), fill(C(68, 70, 6), INK), fill(C(44, 16, 3), "#FFFFFF"), fill(C(56, 16, 3), "#FFFFFF")], // design-lint-ignore: picture art (the board's own drawing)
  },
  {
    name: "turtle",
    parts: [part(C(88, 54, 10), MINT), part(E(26, 74, 8, 6), MINT), part(E(70, 74, 8, 6), MINT), part("M10 66C10 38 28 24 48 24C68 24 84 38 84 66Z", BRIGHT_GREEN)],
    details: [fill(C(91, 51, 2.5), INK), line("M34 66L40 42H56L62 66", "dark", 3), line("M40 42L48 24", "dark", 3)],
  },
  {
    name: "whale",
    parts: [part("M6 56C6 36 26 26 52 26C76 26 84 40 84 54L96 38V74L84 64C78 80 62 84 44 84C20 84 6 72 6 56Z", BLUE)],
    details: [fill(C(26, 50, 4), INK), line("M8 62Q30 70 56 64", "light", 3), line("M42 22Q38 10 32 8", CYAN, 4), line("M42 22Q46 10 52 8", CYAN, 4)],
  },
  {
    name: "octopus",
    parts: [...[20, 36, 52, 68].map((x) => part(R(x, 46, 12, 46, 6), PINK)), part(C(50, 38, 30), PINK)],
    details: [...eyes(40, 60, 38, 5), line("M42 52Q50 58 58 52", INK, 3)],
  },
  {
    name: "bee",
    parts: [part(ER(36, 26, 16, 10, -30), LAVENDER), part(ER(62, 24, 16, 10, 30), LAVENDER), part(P([[82, 58], [96, 58], [82, 66]]), INK), part(E(50, 60, 34, 24), AMBER)],
    details: [line("M40 38V82", INK, 7), line("M58 38V82", INK, 7), fill(C(24, 54, 4), INK)],
  },
  {
    name: "owl",
    parts: [part("M18 38L22 8L40 24H60L78 8L82 38V76C82 88 70 94 50 94C30 94 18 88 18 76Z", WOOD)],
    details: [fill(C(36, 42, 13), "#FFFFFF"), fill(C(64, 42, 13), "#FFFFFF"), fill(C(36, 42, 6), INK), fill(C(64, 42, 6), INK), fill(P([[44, 56], [56, 56], [50, 68]]), AMBER), line("M32 76Q50 84 68 76", "dark", 3)], // design-lint-ignore: picture art (the board's own drawing)
  },
  {
    name: "rabbit",
    parts: [part(R(30, 4, 15, 52, 7.5), PEACH), part(R(55, 4, 15, 52, 7.5), PEACH), part(C(50, 66, 28), PEACH)],
    details: [fill(R(34, 10, 7, 36, 3.5), PINK), fill(R(59, 10, 7, 36, 3.5), PINK), ...eyes(40, 60, 62, 4), fill(E(50, 74, 4, 3), PINK)],
  },
  { name: "paw print", parts: [part(E(50, 68, 24, 20), RUST), part(C(24, 42, 10), RUST), part(C(42, 26, 10), RUST), part(C(60, 26, 10), RUST), part(C(78, 42, 10), RUST)] },
  { name: "bone", parts: [part(R(22, 42, 56, 16, 3), CREAM), part(C(20, 38, 11), CREAM), part(C(20, 62, 11), CREAM), part(C(80, 38, 11), CREAM), part(C(80, 62, 11), CREAM)] },
  // ---- things
  {
    name: "key",
    parts: [part(R(42, 44, 52, 12, 3), AMBER), part(R(70, 54, 8, 16, 2), AMBER), part(R(84, 54, 8, 22, 2), AMBER), part(C(28, 50, 22), AMBER)],
    details: [fill(C(28, 50, 9), FACE), line(C(28, 50, 9), "dark", 3)],
  },
  { name: "bell", parts: [part(C(50, 84, 8), AMBER), part(C(50, 14, 6), YELLOW), part("M14 78C24 68 22 28 50 18C78 28 76 68 86 78Z", YELLOW)], details: [line("M20 70H80", "dark", 3.5), line("M38 32Q34 44 34 58", "light", 4)] },
  {
    name: "anchor",
    parts: [
      part(R(45, 24, 10, 64, 3), SLATE),
      part(R(28, 32, 44, 10, 5), SLATE),
      part("M12 56C12 78 30 92 50 92C70 92 88 78 88 56L78 60C76 74 64 82 50 82C36 82 24 74 22 60Z", SLATE),
      part(P([[6, 62], [16, 48], [24, 64]]), SLATE),
      part(P([[94, 62], [84, 48], [76, 64]]), SLATE),
      part(C(50, 16, 11), SLATE),
    ],
    details: [fill(C(50, 16, 5), FACE), line(C(50, 16, 5), "dark", 2.5)],
  },
  {
    name: "crown",
    parts: [part("M8 76L12 26L32 48L50 14L68 48L88 26L92 76Z", YELLOW), part(R(8, 74, 84, 14, 3), AMBER)],
    details: [fill(C(12, 24, 5), CHERRY), fill(C(50, 12, 6), BLUE), fill(C(88, 24, 5), BRIGHT_GREEN), fill(C(50, 81, 4), CHERRY)],
  },
  {
    name: "music note",
    parts: [part(ER(36, 76, 17, 12, -20), VIOLET), part(R(45, 12, 9, 66, 3), VIOLET), part("M52 12C66 18 82 30 76 52C72 40 64 34 52 34Z", VIOLET)],
  },
  {
    name: "eye",
    parts: [part("M4 50Q50 2 96 50Q50 98 4 50Z", SNOW)],
    details: [fill(C(50, 50, 21), BLUE), fill(C(50, 50, 10), INK), fill(C(44, 44, 4.5), "#FFFFFF"), line("M4 50Q50 2 96 50", INK, 4)], // design-lint-ignore: picture art (the board's own drawing)
  },
  {
    name: "diamond",
    parts: [part(P([[8, 36], [28, 12], [72, 12], [92, 36], [50, 92]]), CYAN)],
    details: [line("M8 36H92", "dark", 3), line("M28 12L38 36L50 92L62 36L72 12", "dark", 3), line("M38 36L50 12L62 36", "dark", 3)],
  },
  {
    name: "rocket",
    parts: [
      part(P([[30, 58], [14, 84], [34, 76]]), RED),
      part(P([[70, 58], [86, 84], [66, 76]]), RED),
      part("M42 76L50 98L58 76Z", ORANGE),
      part("M50 4C68 20 68 54 62 78H38C32 54 32 20 50 4Z", PERIWINKLE),
    ],
    details: [fill(C(50, 38, 9), "#BFE8FF"), line(C(50, 38, 9), "dark", 3), line("M40 64H60", "dark", 3)], // design-lint-ignore: picture art (the board's own drawing)
  },
  {
    name: "house",
    parts: [part(R(20, 46, 60, 46, 2), PEACH), part(R(62, 14, 10, 24, 1), RUST), part(P([[6, 52], [50, 12], [94, 52]]), RED)],
    details: [fill(R(42, 64, 16, 28, 2), WOOD), fill(R(26, 56, 12, 12, 1), SKY), fill(R(64, 56, 12, 12, 1), SKY)],
  },
  {
    name: "umbrella",
    parts: [
      part("M47 50H53V84C53 96 34 96 34 84H40C40 89 47 89 47 84Z", INK),
      part("M6 52C6 26 28 8 50 8C72 8 94 26 94 52C88 46 78 46 72 52C66 46 56 46 50 52C44 46 34 46 28 52C22 46 12 46 6 52Z", MAGENTA),
    ],
    details: [line("M50 10Q40 30 28 52", "dark", 2.5), line("M50 10Q60 30 72 52", "dark", 2.5)],
  },
  {
    name: "mug",
    parts: [part(C(72, 56, 17), BLUE), part(R(14, 28, 58, 64, 9), BLUE)],
    details: [fill(C(72, 56, 8), FACE), line("M30 20Q26 12 32 4", STEEL, 3.5), line("M46 20Q42 12 48 4", STEEL, 3.5), line("M20 40H66", "light", 3)],
  },
  { name: "top hat", parts: [part(R(26, 10, 48, 64, 4), INK), part(R(6, 70, 88, 14, 7), INK), part(R(26, 56, 48, 12, 0), RED)] },
  { name: "boot", parts: [part("M24 6H58V56L84 64C94 68 96 76 94 86H20Z", RUST), part(R(18, 82, 78, 12, 4), INK)], details: [line("M30 22H52", "dark", 3), line("M30 34H52", "dark", 3)] },
  { name: "T-shirt", parts: [part("M30 10L6 26L16 46L28 40V92H72V40L84 46L94 26L70 10C66 20 58 26 50 26C42 26 34 20 30 10Z", BRIGHT_GREEN)], details: [line("M38 12Q50 24 62 12", "dark", 3)] },
  {
    name: "glasses",
    parts: [part(bar(4, 40, 14, 50, 6), INK), part(bar(96, 40, 86, 50, 6), INK), part(R(40, 48, 20, 7, 3), INK), part(C(27, 56, 19), INK), part(C(73, 56, 19), INK)],
    details: [fill(C(27, 56, 13), SKY), fill(C(73, 56, 13), SKY), line("M20 50L26 44", "#FFFFFF", 3), line("M66 50L72 44", "#FFFFFF", 3)], // design-lint-ignore: picture art (the board's own drawing)
  },
  {
    name: "alarm clock",
    parts: [part(bar(24, 84, 16, 96, 7), INK), part(bar(76, 84, 84, 96, 7), INK), part(C(22, 18, 12), AMBER), part(C(78, 18, 12), AMBER), part(C(50, 54, 38), SALMON)],
    details: [fill(C(50, 54, 30), FACE), line("M50 54V34", INK, 4.5), line("M50 54L64 62", INK, 4.5), fill(C(50, 54, 3.5), INK)],
  },
  {
    name: "hourglass",
    parts: [part(P([[24, 16], [76, 16], [56, 50], [76, 84], [24, 84], [44, 50]]), SKY), part(R(16, 6, 68, 12, 4), WOOD), part(R(16, 82, 68, 12, 4), WOOD)],
    details: [fill(P([[34, 26], [66, 26], [50, 46]]), AMBER), fill(P([[50, 64], [68, 82], [32, 82]]), AMBER)],
  },
  {
    name: "light bulb",
    parts: [part(R(36, 72, 28, 22, 5), STEEL), part("M32 60H68L64 74H36Z", YELLOW), part(C(50, 40, 32), YELLOW)],
    details: [line("M42 66L44 44L50 52L56 44L58 66", "dark", 3), line("M38 80H62", "dark", 3), line("M30 34Q32 22 42 18", "light", 4)],
  },
  { name: "candle", parts: [part(R(32, 40, 36, 56, 4), ORCHID), part("M50 4C60 16 64 26 60 32C56 38 44 38 40 32C36 26 40 16 50 4Z", ORANGE)], details: [line("M50 34V42", INK, 3), fill("M50 16C54 22 55 27 50 31C45 27 46 22 50 16Z", YELLOW), line("M40 52V70", "light", 3)] },
  {
    name: "magnet",
    parts: [part("M12 12H36V52C36 60 42 66 50 66C58 66 64 60 64 52V12H88V52C88 74 70 90 50 90C30 90 12 74 12 52Z", RED), part(R(12, 6, 24, 16, 2), STEEL), part(R(64, 6, 24, 16, 2), STEEL)],
  },
  {
    name: "scissors",
    parts: [part(bar(40, 62, 84, 8, 10), STEEL), part(bar(60, 62, 16, 8, 10), STEEL), part(C(30, 76, 16), RED), part(C(70, 76, 16), RED)],
    details: [fill(C(30, 76, 8), FACE), fill(C(70, 76, 8), FACE), fill(C(50, 50, 3.5), INK)],
  },
  {
    name: "pencil",
    parts: [
      part(P([[20, 68], [66, 22], [80, 36], [34, 82]]), AMBER),
      part(P([[20, 68], [34, 82], [8, 94]]), CREAM),
      part(P([[14, 84], [17, 91], [8, 94]]), INK),
      part(P([[66, 22], [72, 16], [86, 30], [80, 36]]), STEEL),
      part(P([[72, 16], [78, 10], [92, 24], [86, 30]]), ORCHID),
    ],
    details: [line("M27 75L73 29", "dark", 2.5)],
  },
  { name: "hammer", parts: [part(R(42, 34, 16, 60, 6), WOOD), part("M14 14H74C82 14 88 22 88 30V36H14Z", STEEL)], details: [line("M50 44V86", "light", 3)] },
  { name: "shield", parts: [part("M50 6L88 18C88 56 74 82 50 94C26 82 12 56 12 18Z", BLUE)], details: [fill(R(44, 20, 12, 62, 2), YELLOW), fill(R(24, 40, 52, 12, 2), YELLOW)] },
  { name: "flag", parts: [part(R(12, 6, 8, 90, 4), WOOD), part("M20 10C40 2 58 20 86 12V54C58 62 40 44 20 52Z", RED)], details: [fill(C(16, 6, 5), AMBER)] },
  {
    name: "trophy",
    parts: [
      part("M28 16H14C8 16 6 44 28 48V40C16 38 16 24 18 24H28Z", AMBER),
      part("M72 16H86C92 16 94 44 72 48V40C84 38 84 24 82 24H72Z", AMBER),
      part(R(44, 58, 12, 18, 2), AMBER),
      part(R(26, 74, 48, 18, 4), WOOD),
      part("M26 8H74V36C74 54 62 64 50 64C38 64 26 54 26 36Z", AMBER),
    ],
    details: [fill(P(starPts(50, 32, 5, 12, 5)), YELLOW), line("M36 82H64", "light", 3)],
  },
  {
    name: "present",
    parts: [part(ER(36, 20, 14, 9, -25), YELLOW), part(ER(64, 20, 14, 9, 25), YELLOW), part(R(16, 42, 68, 50, 3), RED), part(R(10, 28, 80, 16, 3), RED)],
    details: [fill(R(44, 28, 12, 64, 0), YELLOW), fill(C(50, 28, 6), AMBER)],
  },
  {
    name: "balloon",
    parts: [part(P([[44, 80], [56, 80], [50, 72]]), MAGENTA), part(E(50, 40, 30, 36), MAGENTA)],
    details: [line("M50 80Q42 88 52 92Q58 96 50 99", INK, 2.5), line("M32 28Q34 16 46 12", "light", 4.5)],
  },
  {
    name: "kite",
    parts: [part(P([[50, 4], [82, 38], [50, 76], [18, 38]]), AQUA)],
    details: [fill(P([[50, 4], [82, 38], [50, 38]]), YELLOW), fill(P([[50, 38], [18, 38], [50, 76]]), YELLOW), line("M50 76Q40 86 50 90Q60 94 52 99", INK, 2.5), fill(P([[40, 84], [48, 88], [40, 92]]), RED), fill(P([[60, 90], [52, 94], [60, 98]]), RED)],
  },
  {
    name: "football",
    parts: [part(C(50, 50, 44), SNOW)],
    details: [
      fill(P(Array.from({ length: 5 }, (_, i) => at(50, 50, 14, -90 + 72 * i))), INK),
      ...[0, 1, 2, 3, 4].map((i) => line(L([at(50, 50, 14, -90 + 72 * i), at(50, 50, 30, -90 + 72 * i)]), INK, 3)),
      ...[0, 1, 2, 3, 4].map((i) => fill(P(Array.from({ length: 5 }, (_, k) => at(...at(50, 50, 40, -90 + 72 * i), 9, -90 + 72 * i + 72 * k))), INK)),
    ],
  },
  {
    name: "dice",
    parts: [part(R(10, 10, 80, 80, 16), RED)],
    details: [[30, 30], [70, 30], [50, 50], [30, 70], [70, 70]].map(([x, y]) => fill(C(x!, y!, 7.5), "#FFFFFF")), // design-lint-ignore: picture art (the board's own drawing)
  },
  { name: "jigsaw piece", parts: [part("M18 30H38C34 20 40 10 50 10C60 10 66 20 62 30H82V50C92 46 98 54 98 62C98 70 92 76 82 72V92H18V72C8 76 2 70 2 62C2 54 8 46 18 50Z", BRIGHT_GREEN)] },
  {
    name: "chess pawn",
    parts: [part(R(20, 80, 60, 14, 6), VIOLET), part("M34 82C36 62 42 48 44 42H56C58 48 64 62 66 82Z", VIOLET), part(R(32, 36, 36, 10, 5), VIOLET), part(C(50, 22, 15), VIOLET)],
    details: [line("M44 16Q42 22 44 28", "light", 3.5)],
  },
  { name: "ghost", parts: [part("M16 92V44C16 20 32 8 50 8C68 8 84 20 84 44V92L73 82L62 92L50 82L38 92L27 82Z", LAVENDER)], details: [fill(E(38, 42, 6, 9), INK), fill(E(62, 42, 6, 9), INK), fill(E(50, 64, 6, 7), INK)] },
  {
    name: "robot",
    parts: [part(R(47, 10, 6, 18, 2), STEEL), part(C(50, 10, 7), RED), part(R(6, 46, 10, 22, 3), STEEL), part(R(84, 46, 10, 22, 3), STEEL), part(R(14, 26, 72, 60, 12), STEEL)],
    details: [fill(C(34, 50, 9), CYAN), fill(C(66, 50, 9), CYAN), fill(R(30, 66, 40, 10, 3), INK), line("M40 66V76", STEEL, 2.5), line("M50 66V76", STEEL, 2.5), line("M60 66V76", STEEL, 2.5)],
  },
  {
    name: "snowman",
    parts: [part(C(50, 68, 26), SNOW), part(C(50, 30, 18), SNOW), part(R(26, 46, 48, 9, 4), RED)],
    details: [...eyes(44, 56, 26, 3), fill(P([[50, 30], [66, 34], [50, 36]]), ORANGE), fill(C(50, 64, 3.5), INK), fill(C(50, 76, 3.5), INK)],
  },
  {
    name: "car",
    parts: [part("M6 66V52C6 46 10 44 16 42L30 26C33 22 36 20 42 20H62C68 20 72 22 76 28L86 42C92 44 94 48 94 54V66Z", RED), part(C(28, 70, 12), INK), part(C(72, 70, 12), INK)],
    details: [fill("M34 40L42 28H50V40Z", SKY), fill("M56 28H64L72 40H56Z", SKY), fill(C(28, 70, 5), STEEL), fill(C(72, 70, 5), STEEL), fill(R(84, 48, 8, 6, 2), YELLOW)],
  },
  {
    name: "sailboat",
    parts: [part(R(48, 6, 4, 62, 1), WOOD), part(P([[46, 10], [46, 62], [12, 62]]), ORANGE), part(P([[56, 18], [56, 62], [86, 62]]), YELLOW), part("M6 66H94L80 90H20Z", RUST)],
    details: [line("M18 82H82", "light", 3)],
  },
  { name: "aeroplane", parts: [part("M50 4C56 4 58 12 58 20V40L94 58V68L58 56V76L72 86V94L50 88L28 94V86L42 76V56L6 68V58L42 40V20C42 12 44 4 50 4Z", SKY)], details: [line("M50 12V80", "dark", 3)] },
  { name: "envelope", parts: [part(R(6, 22, 88, 58, 6), SKY)], details: [line("M10 26L50 58L90 26", "dark", 4), line("M10 76L38 50", "dark", 3), line("M90 76L62 50", "dark", 3)] },
];

/* ------------------------------------------------------------------ the library */

let LIBRARY: CommonGroundGlyph[] | null = null;

/** The whole library, ids 0 … 90. */
export function commonGroundGlyphs(): CommonGroundGlyph[] {
  if (LIBRARY) return LIBRARY;
  LIBRARY = PICTURES.map((p, id) => ({ id, name: p.name, parts: p.parts, details: p.details ?? [], colour: p.parts[p.parts.length - 1]!.c }));
  return LIBRARY;
}

export function commonGroundGlyph(id: number): CommonGroundGlyph {
  const lib = commonGroundGlyphs();
  return lib[((id % lib.length) + lib.length) % lib.length]!;
}

/** "anchor": the picture's name in plain words (the reveal and screen readers). */
export function commonGroundGlyphName(id: number): string {
  return commonGroundGlyph(id).name;
}
