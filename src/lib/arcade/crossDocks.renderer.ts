/**
 * Spacewalk's signed December 2026 look for crossRev 18 and 19 (docs/design/signed-dec-2026/cross): five lit cargo bays, rocket
 * traffic, container ships over open space and two steel decks on a 2 px pixel grid; the finishes' neon over it.
 *
 * Display only: everything is read from the state. A ship is drawn from its nose to its tail over exactly the span the sim
 * collides with, and the astronaut is 44 px wide against the sim's 40.
 *
 * crossRev 19 adds the timetable: a strip in each bay still waiting, its openings running left to the bright post that is
 * now, and while a bay is open its bridge, the two decks' own steel and lamps between the bay's rails, exactly as wide as
 * the sim's.
 */
import { cutSince } from "./demoFeed";
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { noteHud } from "./hudPlacement";
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";
import { crossColumnCentreFp, crossCourse, crossLivesOf, crossSurvived, CROSS_HOP_TICKS, CROSS_KIND_BUS, type CrossLane, type CrossState } from "./cross";
import { bayWindowAt, CROSS_CARGO_JOURNEYS, type BayWindow } from "./crossCargo";
import { CROSS_CARGO_TUNING } from "./crossCargoTuning";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { ditherWash, halo, inkAt, inkMix, pixelStage, wash, type PixelPass } from "./pixelStage.renderer";
import { ease, fireball, from, neon, ring, star } from "./signedNeon.renderer";
import { bankedSign, boxDim, signedEnd, type SignedEnd } from "./signedEnd.renderer";

type Ctx = CanvasRenderingContext2D;

export const CROSS_FINISH_MS: FinishLengths = { win: 3_200, loss: { clock: 3_000, gap: 3_200, traffic: 3_200 } };

/** Won when all five deliveries are docked; lost to open space (gap), a ship (traffic) or the clock. */
export function crossOutcome(s: CrossState): RoundOutcome {
  if (crossSurvived(s)) return { result: "win" };
  if (!s.dead) return { result: "loss", cause: "clock" };
  return { result: "loss", cause: crossCourse(s).lanes[s.lane - 1]?.kind === CROSS_KIND_BUS ? "gap" : "traffic" };
}

const W = 390;
const FP = 256;
const TAU = Math.PI * 2;
const ROWS = 12;
const CYAN = "#5CF6F2";
const GOLD = "#FFD84A";
const PINK = "#FF4FA0";
const VIOLET = "#B08CFF";

/** The five bays, left to right: diamond, ring, star, triangle, cross. */
const BAYS = [
  { ink: "#38E8FF", light: "#9CFBFF", deep: "#0E3A54" },
  { ink: "#FF5CC0", light: "#FFB4E8", deep: "#4A1240" },
  { ink: "#FFD83C", light: "#FFF08C", deep: "#3A3420" },
  { ink: "#A268FF", light: "#D8B8FF", deep: "#241650" },
  { ink: "#48F08C", light: "#B4FFD0", deep: "#0E3830" },
] as const;
/** The traffic rows' hulls, from the start pad up. */
const HULLS = ["#F060BC", "#EE9A34", "#7CD444", "#B07CF0", "#2EC4DC", "#4E92F0"] as const;

/* ------------------------------------------------------------------ where things stand */

interface Plan {
  h: number;
  /** The bays' top edge, and the line under them. */
  bays: number;
  bayH: number;
  line: number;
  /** Each row's middle: 0 the start pad, 13 the bays. */
  row: number[];
  traffic: number;
  ship: number;
  belt: number;
  hull: number;
  /** The two decks' top edges, and their height. */
  deckTop: [number, number];
  deck: number;
  pad: number;
  /** A phone too short for the full 72 px suit. */
  short: boolean;
}
const plans = new Map<number, Plan>();
/** The rows' heights on a view `h` units tall (390 across): the signed 792 and 640, and between them. */
function planFor(h: number): Plan {
  const id = Math.round(h * 4);
  let p = plans.get(id);
  if (p) return p;
  const k = Math.max(0, (h - 640) / 152);
  const f = Math.min(1, h / 640);
  const at = (a: number, b: number) => (a + (b - a) * k) * f;
  const bays = at(18, 21);
  const bayH = at(36, 44);
  const line = bays + bayH + at(4, 7);
  const traffic = at(37, 50.5);
  const deck = at(35, 48);
  const belt = at(62, 68);
  const upper = line + 3;
  const d2 = upper + traffic * 3;
  const b0 = d2 + deck;
  const d1 = b0 + belt * 4;
  const low = d1 + deck;
  const pad = low + traffic * 3;
  const row: number[] = [];
  row[13] = bays + bayH / 2;
  for (let i = 0; i < 3; i++) row[12 - i] = upper + traffic * (i + 0.5);
  row[9] = d2 + deck / 2;
  for (let i = 0; i < 4; i++) row[8 - i] = b0 + belt * (i + 0.5);
  row[4] = d1 + deck / 2;
  for (let i = 0; i < 3; i++) row[3 - i] = low + traffic * (i + 0.5);
  row[0] = pad + (h - pad) / 2;
  p = { h, bays, bayH, line, row, traffic, ship: at(28, 36), belt, hull: at(28, 36), deckTop: [d1, d2], deck, pad, short: h < 716 };
  if (plans.size > 24) plans.clear();
  plans.set(id, p);
  return p;
}
const bayX = (i: number) => 14 + i * 74;
const BAY_W = 66;

/* ------------------------------------------------------------------ sprites, one canvas pixel a grid square */

const sprites = new Map<string, { canvas: ArtCanvas | null; cols: number; rows: number }>();
interface Brush {
  c: Ctx;
  g: number;
}
/** Draws a sprite with its middle at x, y. `turn` and `grow` are the tumbles'. */
function sprite(b: Brush, id: string, cols: number, rows: number, x: number, y: number, paint: (c: Ctx) => void, flip = false, turn = 0, grow = 1): void {
  let s = sprites.get(id);
  if (!s) {
    const canvas = artCanvas(cols, rows);
    const c = canvas ? artContext(canvas) : null;
    if (c) paint(c as Ctx);
    s = { canvas: c ? canvas : null, cols, rows };
    if (sprites.size > 90) sprites.clear();
    sprites.set(id, s);
  }
  const { c, g } = b;
  c.save();
  const plain = !turn && grow === 1;
  // Whole grid squares where it stands straight, so its pixels stay square.
  if (plain) c.translate(Math.round(x / g - cols / 2) * g + (cols / 2) * g, Math.round(y / g - rows / 2) * g + (rows / 2) * g);
  else c.translate(x, y);
  if (turn) c.rotate(turn);
  c.scale(g * grow * (flip ? -1 : 1), g * grow);
  c.translate(-cols / 2, -rows / 2);
  if (s.canvas) {
    const smooth = c.imageSmoothingEnabled;
    // Hard-edged at every size and turn; only one shrunk to less than its own pixels is smoothed.
    c.imageSmoothingEnabled = grow < 0.7;
    c.drawImage(s.canvas as CanvasImageSource, 0, 0);
    c.imageSmoothingEnabled = smooth;
  } else paint(c);
  c.restore();
}
const dot = (c: Ctx, x: number, y: number, w: number, h: number, ink: string) => {
  c.fillStyle = ink;
  c.fillRect(x, y, w, h);
};

// The signed astronaut's own pixels (look/390x844-mid), the arms drawn in to the width the sim collides with.
const SUIT = [
  "......YTTRRRRTTY......", "....VRRWWWWYWWWTRW....", "...RTPIAAAAAAABJRUR...", "..RUIAAAAAAAAAABBMUT..", ".UUIAAAAAAAAAAAAEEJUW.",
  ".RPAAAJRVVVVVVRJEEFRT.", "YRIAAQQHHHHHHHHQSEFMTY", "TWAAJXDCCCDHDHHHQMFIWW", "TWAASKCCCCKHDKKKKSFIWT", "RYAAZKCCCHKDHKKKKZFIWT",
  "TWAAZKCCDKHHKKKKKZIIWT", "TWIASNNNNNNNNNNNNVIMWV", ".RPAJXNNNNNNNNNNXPIRR.", ".PWIEQXXNNNNNNNXSJMYR.", "UPWYJEMQYVYVYVSPJMYWPU",
  "..UIWRMFFFFFFIJMSYIS..", "..JIZPSYZZZZZZZSPZIJ..", ".PEIQZZZZZZZZZZZZSIIR.", "REAJAASZZZZZZZZSEEMFJU", "VAAPAAZGGGGZhhhZEFPFJU",
  "UAAMAAZLLLLZhhhZFFPFJU", "VAIPAAZLLLLZggggFIPJMU", "UBIPAAZLLLLZgggZFIPJMU", "VBFPAASZZZZZZZZSIIRIMU", "SFIPAAAABBEEEFFIIIRJMU",
  "SJERJJJJJMJMMMMMMMRBMU", "SJMYAAABEEEEFFIIIFYMJU", "UMMYAAAABEUUAAABBEWMMU", "RPPWIIJJJJWUJIJJJJWPPU", "..PWAABEFIUUAABEFIUP..",
  "..PUABEFIIUSABEFIIUM..", "..RFBEEEIJSRBEEEIJIR..", "..PMMMMMMMRRMMMMMMMP..", ".RUPPPPPPPUUPPPPPPPUR.", ".VRWWWWWWURRWWWWWWWRV.",
  "..YTRRRRRTYYTRRRRRTY..",
] as const;
const SUIT_INK: Record<string, string> = {
  A: "#FFFFFF", B: "#EFFAFF", C: "#FFFED8", D: "#FFE898", E: "#DFECFE", F: "#CEDDFD", G: "#9EFBFF", H: "#F4C863", I: "#B4C5EE", J: "#9FAED7", K: "#F7AA37",
  L: "#3CC4E4", M: "#8294C6", N: "#D88030", P: "#6378A6", Q: "#5E5F6F", R: "#4A6B8F", S: "#46517B", T: "#39617E", U: "#374A78", V: "#374668", W: "#2C426C",
  X: "#6A4A34", Y: "#2B3A5B", Z: "#202A53", h: "#F8686E", g: "#62E896",
};
const SHORT_SUIT = SUIT.filter((_, i) => ![10, 21, 23, 25, 30].includes(i));
function astronaut(b: Brush, x: number, y: number, short: boolean, turn = 0, grow = 1, light = 1): void {
  const rows = short ? SHORT_SUIT : SUIT;
  if (light > 0) halo(b.c, x, y, 48 * grow, "#4C8CFF", 0.3 * light);
  sprite(b, `suit-${rows.length}`, 22, rows.length, x, y, (c) => rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== "." && dot(c, i, j, 1, 1, SUIT_INK[ch]!))), false, turn, grow);
}

/** A bay's sign, `r` its half size. */
function symbol(c: Ctx, bay: number, x: number, y: number, r: number, fill: string | CanvasGradient, hole?: string): void {
  c.fillStyle = fill;
  c.beginPath();
  if (bay === 0) for (const [dx, dy] of [[0, -1.02], [1, 0], [0, 1.02], [-1, 0]] as const) c.lineTo(x + dx * r, y + dy * r);
  else if (bay === 1) c.arc(x, y, r, 0, TAU);
  else if (bay === 2) for (let i = 0; i < 10; i++) c.lineTo(x + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? 0.46 : 1.1), y + r * 0.08 - Math.cos((i * Math.PI) / 5) * r * (i % 2 ? 0.46 : 1.1));
  else if (bay === 3) for (const [dx, dy] of [[0, -1], [1.02, 0.94], [-1.02, 0.94]] as const) c.lineTo(x + dx * r, y + dy * r);
  else {
    const t = r * 0.36;
    c.rect(x - t, y - r, t * 2, r * 2);
    c.rect(x - r, y - t, r * 2, t * 2);
  }
  c.fill();
  if (bay === 1) {
    c.fillStyle = hole ?? "#16122C";
    c.beginPath();
    c.arc(x, y, r * 0.46, 0, TAU);
    c.fill();
  }
}

/** How far the hull is cut in, square by square from the tip of the nose (of a half height of 8). */
const NOSE = [7.4, 7, 6.2, 5.6, 5, 4.5, 4, 3.6, 3.2, 2.8, 2.4, 2, 1.7, 1.4, 1.1, 0.8, 0.6] as const;
/** A cargo rocket, its nose to the left, `cols` x `rows` grid squares. */
function rocket(c: Ctx, cols: number, rows: number, ink: string): void {
  const mid = (rows - 1) / 2;
  const deep = inkMix(ink, "#081038", 0.62);
  // Light falls from the top: each row's share of white (above 0) or of night (below).
  const tone = (v: number) => (v < 0.1 ? 0.55 : v < 0.2 ? 0.66 : v < 0.27 ? 0.4 : v < 0.44 ? 0.1 : v < 0.5 ? -0.02 : v < 0.56 ? -0.32 : v < 0.72 ? -0.08 : v < 0.82 ? -0.2 : -0.4);
  const top = (i: number) => {
    const nose = ((NOSE[i] ?? 0) * mid) / 8;
    const tail = cols - 1 - i;
    return Math.round(Math.max(nose, tail < 1 ? 4 : tail < 2 ? 2 : tail < 4 ? 1 : 0));
  };
  for (let i = 0; i < cols; i++) {
    const y0 = top(i);
    for (let j = y0; j < rows - y0; j++) {
      const edge = j === y0 || j === rows - 1 - y0 || i === cols - 1;
      const seam = (i > 17 && i < cols - 8 && (i - 18) % 6 === 4) || (j === Math.round(mid) && i > 15 && i < cols - 8);
      const t = tone(j / (rows - 1));
      const body = t >= 0 ? inkMix(ink, "#FFFFFF", t) : inkMix(ink, "#081038", -t);
      dot(c, i, j, 1, 1, edge ? (j < mid ? inkMix(deep, ink, 0.35) : deep) : seam ? inkMix(body, "#081038", 0.22) : body);
    }
  }
  // Fins, the grey collar, the cockpit and the light on the nose.
  for (const j of [0, rows - 1]) dot(c, cols - 8, j, 5, 1, inkMix(ink, "#081038", j ? 0.5 : 0.1));
  dot(c, cols - 7, 3, 3, rows - 6, "#4A5678");
  dot(c, cols - 6, 3, 1, rows - 6, "#7080A0");
  const wy = Math.round(rows * 0.22);
  const wh = Math.round(rows * 0.56);
  dot(c, 7, wy, 9, wh, "#1C3058");
  dot(c, 8, wy + 1, 7, Math.ceil(wh / 2) - 1, "#8CFFFF");
  dot(c, 11, wy + 1, 4, 1, "#E4FFFF");
  dot(c, 8, wy + Math.ceil(wh / 2), 7, Math.floor(wh / 2) - 1, "#122452");
  dot(c, 0, mid - 1, 2, 3, "#FFFFFF");
}

/** A container ship: striped ends, a light rim, its cargo's sign in a dark window and its row of drums. */
function freighter(c: Ctx, cols: number, rows: number, bay: number, spent: boolean): void {
  const kit = BAYS[bay]!;
  const ink = inkMix(kit.ink, "#141A48", 0.08);
  const rim = inkMix(ink, "#FFFFFF", 0.68);
  const deep = inkMix(ink, "#080A28", 0.5);
  const dark = inkMix(ink, "#080A28", 0.74);
  dot(c, 1, 0, cols - 2, rows - 1, deep);
  dot(c, 1, 0, cols - 2, 2, rim);
  dot(c, 1, rows - 4, cols - 2, 2, rim);
  dot(c, 1, 2, cols - 2, 1, inkMix(ink, "#FFFFFF", 0.25));
  dot(c, 1, rows - 5, cols - 2, 1, ink);
  // Drums between light posts.
  const y0 = 3;
  const y1 = rows - 5;
  const from = 20;
  const room = cols - 5 - from;
  const n = Math.max(1, Math.round(room / 12.5));
  for (let i = 0; i < n; i++) {
    const x0 = from + Math.round((room * i) / n);
    const x1 = from + Math.round((room * (i + 1)) / n);
    for (let j = y0; j < y1; j++) {
      const v = Math.abs((j - y0 + 0.5) / (y1 - y0) - 0.46);
      dot(c, x0, j, x1 - x0, 1, inkMix(ink, dark, Math.min(1, v * 2.3)));
    }
    dot(c, x1 - 2, y0, 1, y1 - y0, ink);
    dot(c, x1 - 1, y0, 1, y1 - y0, deep);
  }
  // The cargo's window.
  dot(c, 5, 2, 17, rows - 4, ink);
  dot(c, 6, 2, 15, rows - 5, "#161230");
  const mid = 2 + (rows - 5) / 2;
  const g = wash(c, 0, mid - 5, 0, mid + 6, [[0, inkMix(ink, "#FFFFFF", 0.55)], [0.5, ink], [1, inkMix(ink, "#2A1060", 0.2)]]);
  // A ship for a finished bay only carries: its sign is dimmed.
  c.globalAlpha = spent ? 0.42 : 1;
  symbol(c, bay, 13.5, mid, Math.min(5.6, (rows - 7) / 2), g, "#161230");
  c.globalAlpha = 1;
  // Red and white ends.
  for (const x0 of [0, cols - 5])
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < rows - 1; j++) {
        if ((i === 0 || i === 4) && (j === 0 || j === rows - 2) && (x0 ? i === 4 : i === 0)) continue;
        dot(c, x0 + i, j, 1, 1, (i + j) % 6 < 3 ? (j > rows - 4 ? "#C82848" : "#FF3050") : j > rows - 4 ? "#D8B0C8" : "#FFF0F6");
      }
}

/** Twin exhaust from x, y away along `dir`: `warm` a rocket's, else a container ship's blue. */
function exhaust(c: Ctx, x: number, y: number, dir: number, len: number, apart: number, warm: boolean): void {
  const ink = warm ? (["#FFFFFF", "#FFE9A0", "#FF9A3C"] as const) : (["#FFFFFF", "#8CF8FF", "#2CB4E8"] as const);
  for (const side of [-1, 1]) {
    const cy = y + side * apart;
    c.fillStyle = wash(c, x, 0, x + dir * len, 0, [[0, ink[0]], [0.2, ink[1]], [0.45, inkAt(ink[2], 0.85)], [1, inkAt(ink[2], 0)]]);
    c.beginPath();
    c.moveTo(x, cy - 5);
    c.lineTo(x + dir * len * 0.34, cy - 4.6);
    c.lineTo(x + dir * len, cy + side * 1.5);
    c.lineTo(x + dir * len * 0.34, cy + 4.6);
    c.lineTo(x, cy + 5);
    c.closePath();
    c.fill();
  }
}

/* ------------------------------------------------------------------ the scenery */

function nebula(c: Ctx, x: number, y: number, rx: number, ry: number, ink: string, alpha: number): void {
  if (typeof c.createRadialGradient !== "function") return;
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, inkAt(ink, alpha));
  g.addColorStop(0.5, inkAt(ink, alpha * 0.5));
  g.addColorStop(1, inkAt(ink, 0));
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}
function planet(c: Ctx, x: number, y: number, r: number, inks: readonly [string, string, string], bands: number): void {
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  if (typeof c.createRadialGradient === "function") {
    const g = c.createRadialGradient(x - r * 0.5, y - r * 0.45, 0, x - r * 0.3, y - r * 0.3, r * 1.5);
    g.addColorStop(0, inks[0]);
    g.addColorStop(0.45, inks[1]);
    g.addColorStop(1, inks[2]);
    c.fillStyle = g;
  } else c.fillStyle = inks[1];
  c.fillRect(x - r, y - r, r * 2, r * 2);
  for (let i = 0; i < bands; i++) {
    c.fillStyle = i % 2 ? "rgba(255,255,255,0.09)" : "rgba(10,10,70,0.14)";
    c.fillRect(x - r, y - r + ((i + 0.3) * 2 * r) / bands, r * 2, (r / bands) * (0.7 + ((i * 3) % 4) * 0.3));
  }
  c.restore();
}

function scenery(pass: PixelPass, p: Plan): void {
  pass.still(`docks-${p.h}`, (c) => {
    const { h } = p;
    const [d1, d2] = p.deckTop;
    // The bays' wall.
    c.fillStyle = wash(c, 0, 0, 0, p.line, [[0, "#0C1226"], [1, "#141C36"]]);
    c.fillRect(0, 0, W, p.line);
    // The upper sky, its ringed planet.
    c.fillStyle = "#120C38";
    c.fillRect(0, p.line, W, d2 - p.line);
    c.save();
    c.beginPath();
    c.rect(0, p.line, W, d2 - p.line);
    c.clip();
    nebula(c, 40, p.line + 50, 200, 120, "#5C2CB0", 0.85);
    nebula(c, 118, p.line + 2, 60, 26, "#C848C8", 0.55);
    nebula(c, 50, p.line + 2, 70, 20, "#3C78C8", 0.4);
    nebula(c, 190, p.line + 130, 120, 70, "#2A2468", 0.6);
    const px = 336;
    const py = p.line + (d2 - p.line) * 0.68;
    const pr = Math.min(78, (d2 - p.line) * 0.52);
    c.save();
    c.translate(px + 4, py + pr * 0.18);
    c.rotate(-0.24);
    c.strokeStyle = "#5C60A4";
    c.lineWidth = 6;
    c.beginPath();
    c.ellipse(0, 0, pr * 1.86, pr * 0.62, 0, 0, TAU);
    c.stroke();
    c.strokeStyle = "#A482C8";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(4, -2, pr * 1.6, pr * 0.47, 0, 0, TAU);
    c.stroke();
    c.restore();
    planet(c, px, py, pr, ["#969CF4", "#4E50C4", "#201A6C"], 7);
    c.restore();
    // Open space between the decks, a blue world far below.
    const top = d2 + p.deck;
    c.fillStyle = "#04050F";
    c.fillRect(0, top, W, d1 - top);
    c.save();
    c.beginPath();
    c.rect(0, top, W, d1 - top);
    c.clip();
    nebula(c, 40, top + p.belt * 1.1, 190, 100, "#2A2A82", 0.75);
    nebula(c, 60, top + p.belt * 2.7, 130, 80, "#0E3458", 0.6);
    planet(c, 360, top + p.belt * 3.16, 53, ["#66A4E8", "#2E5CA8", "#101E54"], 9);
    // Lamplight under the upper deck.
    for (let i = 0; i < 11; i++) {
      const x = 22 + i * 42;
      c.fillStyle = wash(c, 0, top, 0, top + 34, [[0, "rgba(60,120,90,0.42)"], [1, "rgba(40,90,70,0)"]]);
      c.beginPath();
      c.moveTo(x - 6, top);
      c.lineTo(x + 7, top);
      c.lineTo(x + 7 + (x - 195) * -0.1, top + 34);
      c.lineTo(x - 8 + (x - 195) * -0.1, top + 34);
      c.fill();
    }
    c.restore();
    // The lower sky.
    const low = d1 + p.deck;
    c.fillStyle = "#0E0C36";
    c.fillRect(0, low, W, p.pad - low);
    c.save();
    c.beginPath();
    c.rect(0, low, W, p.pad - low);
    c.clip();
    nebula(c, 205, low + 20, 110, 170, "#2468C0", 0.8);
    nebula(c, 160, p.pad - 10, 140, 90, "#3A34A4", 0.55);
    nebula(c, 380, p.pad, 60, 50, "#5A2474", 0.6);
    nebula(c, 330, low + 40, 120, 70, "#1E2478", 0.6);
    c.restore();
    for (let i = 0; i < 46; i++) {
      const y = p.line + 6 + ((i * 197 + 41) % Math.max(1, p.pad - p.line - 12));
      c.fillStyle = `rgba(190,200,255,${(0.16 + ((i * 7) % 5) * 0.09).toFixed(2)})`;
      c.fillRect((i * 151 + 17) % W, y, i % 11 ? 2 : 4, 2);
    }
    ditherWash(c, pass.grid, 0.3);
    // Lane marks between the traffic rows.
    c.fillStyle = "rgba(70,130,180,0.4)";
    for (const y0 of [p.line + 3, low])
      for (let r = 1; r < 3; r++) for (let x = 6; x < W; x += 28) c.fillRect(x, Math.round((y0 + r * p.traffic) / 2) * 2, 10, 4);
    // The bays' lit edge.
    c.fillStyle = "#2A5A78";
    c.fillRect(0, p.line, W, 4);
    c.fillStyle = "#84F8FF";
    for (let x = 2; x < W; x += 10) c.fillRect(x, p.line, 6, 2);
    p.deckTop.forEach((y) => deck(c, y, p.deck));
    // The start pad.
    c.fillStyle = wash(c, 0, p.pad, 0, h, [[0, "#22346A"], [0.5, "#141E44"], [1, "#0A0E26"]]);
    c.fillRect(0, p.pad, W, h - p.pad);
    c.strokeStyle = "rgba(90,120,190,0.36)";
    c.lineWidth = 2;
    c.beginPath();
    for (let i = -5; i <= 5; i++) {
      c.moveTo(W / 2 + i * 40, p.pad);
      c.lineTo(W / 2 + i * 48, h);
    }
    c.stroke();
    c.fillStyle = "#1C6C8C";
    c.fillRect(0, p.pad - 2, W, 8);
    c.fillStyle = "#6CF4FF";
    c.fillRect(0, p.pad, W, 4);
  });
}

function deck(c: Ctx, y: number, height: number): void {
  const at = (n: number) => Math.round(n / 2) * 2;
  const y0 = at(y);
  const y1 = at(y + height);
  c.fillStyle = "#0C1A24";
  c.fillRect(0, y0, W, y1 - y0);
  c.fillStyle = wash(c, 0, y0 + 6, 0, y1 - 6, [[0, "#6E8498"], [0.3, "#4C6278"], [1, "#283848"]]);
  c.fillRect(0, y0 + 6, W, y1 - y0 - 12);
  ditherSteel(c, y0 + 6, y1 - 6);
  for (let i = 0; i <= 12; i++) {
    const x = at(i * 32.5);
    c.fillStyle = "#16202E";
    c.fillRect(x, y0 + 4, 2, y1 - y0 - 8);
    c.fillStyle = "#8494B0";
    c.fillRect(x - 2, y0 + 4, 4, 2);
    c.fillRect(x - 2, y1 - 6, 4, 2);
    for (const line of [y0, y1 - 4]) {
      c.fillStyle = "#0E3A34";
      c.fillRect(x + 2, line, 28, 4);
      c.fillStyle = "#58F0A8";
      c.fillRect(x + 4, line, 14, 4);
      c.fillStyle = "#F4FFF0";
      c.fillRect(x + 22, line, 6, 4);
    }
  }
}
function ditherSteel(c: Ctx, y0: number, y1: number): void {
  c.fillStyle = "rgba(10,20,34,0.10)";
  for (let y = y0 + 2; y < y1; y += 4) c.fillRect(0, y, W, 2);
}

/** How far ahead a bay's strip shows, ticks: two or three journeys. */
const STRIP_TICKS = 1_800;
/** A bay's openings to come, from the post at the left, which is now, to 30 s on at the right. */
function strip(c: Ctx, p: Plan, i: number, table: readonly BayWindow[], tick: number): void {
  const { ink, light } = BAYS[i]!;
  const even = (n: number) => Math.round(n / 2) * 2;
  const x = even(bayX(i) + 5);
  const w = 56;
  const h = p.short ? 6 : 8;
  const y = even(p.bays + p.bayH - 4 - h);
  c.fillStyle = "#05070F";
  c.fillRect(x - 2, y - 2, w + 4, h + 4);
  c.fillStyle = "#1C2444";
  c.fillRect(x, y, w, h);
  // Every ten seconds.
  c.fillStyle = "#3A4674";
  for (let s = 1; s < 3; s++) c.fillRect(x + even((w * s) / 3), y, 2, h);
  for (const o of table) {
    if (o.bay !== i || o.to <= tick || o.from >= tick + STRIP_TICKS) continue;
    const a = x + even((Math.max(0, o.from - tick) * w) / STRIP_TICKS);
    const b = Math.min(x + w, Math.max(a + 2, x + even((w * (o.to - tick)) / STRIP_TICKS)));
    const open = o.from <= tick;
    c.fillStyle = open ? "#FFFFFF" : ink;
    c.fillRect(a, y, b - a, h);
    c.fillStyle = light;
    c.fillRect(a, y, b - a, 2);
  }
  c.fillStyle = "#F4FAFF";
  c.fillRect(x - 2, y - 2, 2, h + 4);
}

/** Where a bay's bridge lies in the sim: 26 px each side of the bay's middle (crossBay). */
export const bridgeX = (i: number) => 48 + i * 73.5 - 26;
export const BRIDGE_W = 52;
/** The last this many ticks of an opening warn, and the last this many before one show its outline. */
const CLOSING = 120;
const COMING = 60;
/** An open bay's bridge over the rows between the pad, the two decks and the bay: grating, so the ships pass in sight below. */
function bridge(c: Ctx, p: Plan, i: number, o: BayWindow, tick: number): void {
  const { ink, light } = BAYS[i]!;
  const at = (n: number) => Math.round(n / 2) * 2;
  const x = at(bridgeX(i));
  const coming = tick < o.from;
  const closing = !coming && o.to - tick <= CLOSING;
  // Two blinks a second at most, and none under reduced motion.
  const dim = closing && !reducedMotion() && Math.floor((o.to - tick) / 15) % 2 === 1;
  const lamp = closing ? (dim ? "#6E1630" : "#FF4C74") : "#58F0A8";
  for (const [a, b, rows] of [[p.bays + p.bayH + 2, p.deckTop[1], 3], [p.deckTop[1] + p.deck, p.deckTop[0], 4], [p.deckTop[0] + p.deck, p.pad, 3]] as const) {
    const y0 = at(a);
    const y1 = at(b);
    if (coming) {
      c.fillStyle = inkAt(ink, 0.55);
      for (let y = y0 + 2; y < y1; y += 12) for (const rx of [x, x + BRIDGE_W - 4]) c.fillRect(rx, y, 4, 4);
      continue;
    }
    c.fillStyle = "rgba(8,16,30,0.5)";
    c.fillRect(x, y0, BRIDGE_W, y1 - y0);
    for (let y = y0; y < y1; y += 6) {
      c.fillStyle = "#6E8498";
      c.fillRect(x + 6, y, BRIDGE_W - 12, 2);
      c.fillStyle = "#445A70";
      c.fillRect(x + 6, y + 2, BRIDGE_W - 12, 2);
    }
    // Rails in the bay's colour, a lamp on each at every row, and a joint between rows.
    for (const rx of [x, x + BRIDGE_W - 6]) {
      c.fillStyle = "#0C1A24";
      c.fillRect(rx, y0, 6, y1 - y0);
      c.fillStyle = ink;
      c.fillRect(rx + 2, y0, 2, y1 - y0);
    }
    const step = (y1 - y0) / rows;
    for (let r = 0; r < rows; r++) {
      const y = at(y0 + step * r);
      if (r) {
        c.fillStyle = "#16202E";
        c.fillRect(x + 6, y, BRIDGE_W - 12, 2);
      }
      for (const rx of [x, x + BRIDGE_W - 6]) {
        const ly = at(y + step / 2) - 6;
        c.fillStyle = lamp;
        c.fillRect(rx, ly, 6, 12);
        c.fillStyle = closing ? "#FFC0D0" : "#F4FFF0";
        if (!dim) c.fillRect(rx + 2, ly + 2, 2, 8);
      }
    }
    c.fillStyle = light;
    c.fillRect(x, y0, BRIDGE_W, 2);
  }
}

/** One bay: 0 waiting, 1 this journey's cargo is for it, 2 delivered. `flash` is a delivery's, 1 to 0. */
function bay(c: Ctx, p: Plan, i: number, state: 0 | 1 | 2, flash: number, tick: number, table?: readonly BayWindow[]): void {
  const { ink, light, deep } = BAYS[i]!;
  const x = bayX(i);
  const y = p.bays;
  const h = p.bayH;
  const cx = x + BAY_W / 2;
  // crossRev 19: a waiting bay's sign stands over its strip.
  const timed = table && state !== 2;
  const open = timed && bayWindowAt(table, i, tick);
  const cy = y + h / 2 - (timed ? (p.short ? 5 : 6) : 0);
  const box = (grow: number, width: number, stroke: string) => {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.beginPath();
    const [a, b, w, k] = [x - grow, y - grow, BAY_W + grow * 2, h + grow * 2];
    if (typeof c.roundRect === "function") c.roundRect(a, b, w, k, 6 + grow);
    else c.rect(a, b, w, k);
    c.stroke();
  };
  if (state === 2 || flash > 0) halo(c, cx, cy, 58, ink, 0.34 + flash * 0.5);
  if (state === 1 || open) halo(c, cx, cy + 8, 54, ink, 0.5);
  c.fillStyle = "#0A0E22";
  c.fillRect(x, y, BAY_W, h);
  c.fillStyle = state === 2 ? wash(c, 0, y, 0, y + h, [[0, inkMix(ink, "#FFFFFF", 0.12)], [0.5, inkMix(ink, "#102060", 0.06)], [1, inkMix(ink, "#102060", 0.16)]]) : open ? wash(c, 0, y, 0, y + h, [[0, inkMix(ink, "#101030", 0.2)], [1, inkMix(ink, "#101030", 0.5)]]) : state === 1 ? wash(c, 0, y, 0, y + h, [[0, inkMix(ink, "#101030", 0.38)], [1, inkMix(ink, "#101030", 0.62)]]) : inkMix(deep, "#161A34", 0.35);
  c.fillRect(x + 2, y + 2, BAY_W - 4, h - 4);
  if (flash > 0) {
    c.fillStyle = `rgba(255,255,255,${(flash * 0.7).toFixed(2)})`;
    c.fillRect(x + 2, y + 2, BAY_W - 4, h - 4);
  }
  box(-1, 3, state === 2 ? light : ink);
  if (state === 1) box(4, 2, reducedMotion() || Math.floor(tick / 20) % 2 ? light : ink);
  c.fillStyle = state === 2 ? "#E8FFFF" : inkMix(ink, "#1C2A4C", 0.7);
  for (const dx of [6, BAY_W - 10]) for (const dy of timed ? [6] : [6, h - 10]) c.fillRect(x + dx, y + dy, 4, 4);
  const r = timed ? (p.short ? 8 : 10) : Math.min(11.5, h * 0.27);
  symbol(c, i, cx, cy, r, state === 2 ? "#FFFFFF" : wash(c, 0, cy - r, 0, cy + r, [[0, light], [0.5, ink], [1, inkMix(ink, "#401880", 0.15)]]), state === 2 ? ink : state === 1 || open ? "#3A1440" : inkMix(deep, "#161A34", 0.35));
  if (timed) strip(c, p, i, table, tick);
}

const HEART = [".XX.XX.", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
/** Top left, in the 14 px kept for them between the header and the bays, clear of the called bay's ring. */
function hearts(b: Brush, lives: number, of: number, unit: number): void {
  if (!livesOnCanvas(lives)) return;
  const { c, g } = b;
  const at = (n: number) => Math.round(n / g) * g;
  for (let i = 0; i < Math.max(lives, of); i++) {
    const on = i < lives;
    const slot = livesSlot(i, { unit, size: (7 * g) / unit, gap: 4 / unit });
    const x = at(slot.x - slot.size / 2);
    HEART.forEach((row, r) => {
      for (let k = 0; k < 7; k++) {
        if (row[k] !== "X") continue;
        c.fillStyle = !on ? "#2A2C52" : r < 2 && k === 1 ? "#FFD0E4" : r > 2 ? "#E03C80" : "#FF5C9E";
        c.fillRect(x + k * g, at(2) + r * g, g + 0.05, g + 0.05);
      }
    });
  }
}

/** The parcel on its way to bay `i`. */
function parcel(b: Brush, i: number, x: number, y: number, turn = 0, grow = 1): void {
  const { ink } = BAYS[i]!;
  sprite(b, `parcel-${i}`, 13, 13, x, y, (c) => {
    dot(c, 0, 0, 13, 13, inkMix(ink, "#3A1060", 0.45));
    dot(c, 0, 0, 12, 12, inkMix(ink, "#FFFFFF", 0.12));
    dot(c, 0, 0, 12, 1, inkMix(ink, "#FFFFFF", 0.7));
    dot(c, 0, 0, 1, 12, inkMix(ink, "#FFFFFF", 0.45));
    symbol(c, i, 6.5, 6.5, 3.8, "#FFFFFF", ink);
  }, false, turn, grow);
}

/* ------------------------------------------------------------------ the rows */

const mod = (v: number, m: number) => ((v % m) + m) % m;
/** Every ship of a row in view: its left edge, and which of the cycle it is. */
function each(lane: CrossLane, rel: number, reach: number, draw: (x: number, n: number) => void): void {
  const w = lane.blockW / FP;
  const period = lane.period / FP;
  const origin = (lane.phase + lane.speed * lane.dir * rel) / FP;
  for (let n = Math.ceil((-w - reach - origin) / period); origin + n * period < W + reach; n++) draw(origin + n * period, n);
}

function trafficRow(b: Brush, p: Plan, r: number, lane: CrossLane, rel: number, tick: number): void {
  const { c, g } = b;
  const y = p.row[r]!;
  const w = lane.blockW / FP;
  const ink = HULLS[(r > 9 ? r - 6 : r) - 1]!;
  const cols = Math.round(w / g);
  const rows = Math.round(p.ship / g / 2) * 2 + 1;
  const side = lane.dir > 0 ? 0 : W;
  // The post at the edge ships come in by: lit while one is on its way in, with its beam across the row.
  const speed = Math.max(1, lane.speed) / FP;
  const period = lane.period / FP;
  const nose = lane.dir > 0 ? mod(-(lane.phase + lane.speed * rel) / FP - w, period) : mod((lane.phase - lane.speed * rel) / FP - W, period);
  const lit = nose / speed < 50 || nose > period - w;
  if (lit) {
    c.fillStyle = wash(c, side, 0, side + lane.dir * 110, 0, [[0, "rgba(255,60,150,0.62)"], [1, "rgba(200,50,190,0)"]]);
    c.beginPath();
    c.moveTo(side, y - 5);
    c.lineTo(side + lane.dir * 110, y - p.ship * 0.4);
    c.lineTo(side + lane.dir * 110, y + p.ship * 0.4);
    c.lineTo(side, y + 5);
    c.fill();
  }
  const flicker = reducedMotion() ? 0 : ((tick * 7 + r * 5) % 9) - 4;
  each(lane, rel, 60, (x) => {
    const tail = lane.dir > 0 ? x : x + w;
    exhaust(c, tail + lane.dir * 2, y, -lane.dir, 52 + flicker, p.ship * 0.23, true);
    halo(c, lane.dir > 0 ? x + w : x, y, 20, "#FF3C96", 0.75);
    sprite(b, `rocket-${ink}-${cols}-${rows}`, cols, rows, x + w / 2, y, (k) => rocket(k, cols, rows, ink), lane.dir > 0);
  });
  const post = Math.round((y - 8) / g) * g;
  c.fillStyle = lit ? "#7A1230" : "#3A0A1C";
  c.fillRect(side ? W - 10 : 0, post, 10, 18);
  c.fillStyle = lit ? "#FF4C74" : "#7E1628";
  c.fillRect(side ? W - 8 : 0, post + 2, 8, 14);
  if (lit) {
    c.fillStyle = "#FFC0D0";
    c.fillRect(side ? W - 6 : 2, post + 4, 4, 10);
  }
}

/** The still lines a fast ship leaves over open space. */
function streaks(c: Ctx, y: number, height: number, dir: number, drift: number, seed: number): void {
  for (let i = 0; i < 7; i++) {
    const len = 16 + ((i * 13 + seed * 7) % 5) * 7;
    const x = mod(i * 67 + seed * 91 + drift * (1 + (i % 3) * 0.35), W + 60) - 50;
    const ly = Math.round((y - height / 2 + 3 + ((i * 29 + seed * 11) % Math.max(1, height - 6))) / 2) * 2;
    const a = 0.3 + ((i * 3 + seed) % 4) * 0.12;
    c.fillStyle = wash(c, x, 0, x + len, 0, dir > 0 ? [[0, "rgba(210,220,250,0)"], [1, `rgba(220,228,255,${a})`]] : [[0, `rgba(220,228,255,${a})`], [1, "rgba(210,220,250,0)"]]);
    c.fillRect(x, ly, len, 2);
  }
}

function beltRow(b: Brush, p: Plan, r: number, lane: CrossLane, rel: number, bays: number, shift = 0, follow = true): void {
  const { c, g } = b;
  const y = p.row[r]!;
  const w = lane.blockW / FP;
  const cols = Math.round(w / g);
  const rows = Math.round(p.hull / g) + 1;
  each(lane, rel, 80 + (follow ? Math.abs(shift) : 0), (x0, n) => {
    const x = x0 + shift;
    const to = lane.syms?.[mod(n, CROSS_CARGO_JOURNEYS)] ?? 0;
    const spent = !!(bays & (1 << to));
    const tail = lane.dir > 0 ? x : x + w;
    halo(c, lane.dir > 0 ? x + w : x, y, 24, "#FF2C4C", 0.4);
    exhaust(c, tail, y, -lane.dir, 48, p.hull * 0.17, false);
    c.fillStyle = "rgba(2,3,12,0.6)";
    c.fillRect(x + 4, y + p.hull / 2, w - 8, 6);
    sprite(b, `ship-${to}-${cols}-${rows}-${spent ? 1 : 0}`, cols, rows, x + w / 2, y, (k) => freighter(k, cols, rows, to, spent));
  });
}

/* ------------------------------------------------------------------ the astronaut's moments */

/** What a frame remembers of the ones before it (on this canvas): where the astronaut stood when a life went. */
interface Memo {
  tick: number;
  lives: number;
  x: number;
  y: number;
  rows: number;
  carrying: number;
  lost: { tick: number; x: number; y: number; gap: boolean; carrying: number } | null;
}
const memos = new WeakMap<object, Memo>();
interface Spot {
  x: number;
  y: number;
  /** 0 to 1 through a hop. */
  hop: number;
}
function standing(s: CrossState, p: Plan): Spot {
  const x = (crossColumnCentreFp(s.col) + (s.drift ?? 0)) / FP;
  const foot = (r: number) => (r <= 0 ? p.pad + 14 : r > ROWS ? p.row[13]! + 30 : p.row[r]! - (r === 4 || r === 9 ? 8 : r > 4 && r < 9 ? 11 : 0));
  const k = s.hop > 0 ? 1 - s.hop / CROSS_HOP_TICKS : 0;
  const a = foot(s.lane);
  return { x, y: a + (foot(s.lane + s.hopDir) - a) * k - Math.sin(k * Math.PI) * 6, hop: k };
}
function remember(ctx: object, s: CrossState, p: Plan, at: Spot): Memo {
  let m = memos.get(ctx);
  if (!m || cutSince(m) || s.tick < m.tick || m.rows !== p.h) memos.set(ctx, (m = { tick: s.tick, lives: s.lives, x: at.x, y: at.y, rows: p.h, carrying: s.cargo!.carrying, lost: null }));
  if (s.lives < m.lives) {
    const middle = p.row[5]! + p.belt / 2;
    const y = s.dead ? at.y : m.y;
    m.lost = { tick: s.hitTick, x: m.x, y, gap: y < middle && y > p.row[8]! - p.belt * 0.7, carrying: s.cargo!.carrying };
  }
  Object.assign(m, { tick: s.tick, lives: s.lives, x: at.x, y: at.y });
  return m;
}

/* ------------------------------------------------------------------ the finishes (neon, over the pixels) */

/** Where the thrown astronaut and parcel are, a loss's `t` ms on. */
function thrown(p: Plan, gap: boolean, x: number, y: number, t: number): { x: number; y: number; turn: number; grow: number; px: number; py: number } {
  const land = p.row[4]!;
  const toX = gap ? x + (x < W / 2 ? 14 : -14) : x + (x < W / 2 ? 130 : -130);
  const toY = gap ? p.row[6]! + p.belt * 0.55 : p.row[7]! + p.belt * 0.65;
  const go = from(t, 380, 1700);
  const k = go * go * (3 - 2 * go);
  const px = Math.max(24, Math.min(W - 24, x + (x > W * 0.62 ? -1 : 1) * (34 + 84 * from(t, 400, 1700))));
  const above = y < land;
  const drop = from(t, 400, 1700);
  return {
    x: x + (toX - x) * k,
    y: y + (toY - y) * k,
    turn: (from(t, 340, 1850) ** 1.15) * (gap ? 4.0 : -5.6),
    grow: 1 - 0.76 * from(t, 1500, 3050) ** 1.1,
    px,
    py: above ? y + 24 + (land - y - 24) * drop ** 1.6 : y + 20 + 14 * drop,
  };
}

interface Scene {
  b: Brush;
  p: Plan;
  s: CrossState;
  rel: number;
  /** Where the run ended. */
  x: number;
  y: number;
  cargo: number;
}

/** The middle of the scene as the finish leaves it, drawn on the pixel grid in place of the ships' rows. */
function finishRows(v: Scene, e: SignedEnd): void {
  const { b, p, s, rel } = v;
  const { c } = b;
  const lanes = crossCourse(s).lanes;
  const top = p.deckTop[1] + p.deck;
  const foot = p.deckTop[0];
  const t = e.ms;
  c.save();
  c.beginPath();
  c.rect(0, top, W, foot - top);
  c.clip();
  if (e.won) {
    // The ships burn off, and the light runs on without them.
    const field = from(t, 800, 1700);
    if (field > 0) {
      c.globalAlpha = field;
      c.fillStyle = "#050A20";
      c.fillRect(0, top, W, foot - top);
      for (let i = 0; i < 140; i++) {
        const len = 18 + ((i * 17) % 7) * 9;
        const y = Math.round((top + ((i * 47 + 9) % Math.max(1, foot - top))) / 2) * 2;
        const x = mod(i * 113 + (e.still ? 0 : t * 0.05 * (1 + (i % 4) * 0.4)), W + 60) - 50;
        c.fillStyle = `rgba(96,232,250,${(0.36 + ((i * 5) % 6) * 0.12).toFixed(2)})`;
        c.fillRect(x, y, len, 2);
      }
      c.globalAlpha = 1;
    }
    // One row after another, and each ship goes out at its own side with none following it on.
    for (let r = 5; r <= 8; r++) {
      const away = from(t, 420 + ((r * 3) % 4) * 90, 1680 + ((r * 3) % 4) * 150) ** 2;
      if (away < 1) beltRow(b, p, r, lanes[r - 1]!, rel, 0, lanes[r - 1]!.dir * away * (W + 260), false);
    }
  } else if (e.cause === "gap") {
    // The rows tear apart where the astronaut stepped off, and draw back to the edges.
    const k = ease(from(t, 0, 420)) * 58 + from(t, 500, 2100) ** 2.1 * W;
    const holes: [number, number, number][] = [];
    for (let r = 5; r <= 8; r++) {
      const y = p.row[r]! - p.belt / 2;
      const lean = ((r * 37) % 5) - 2;
      const l = Math.max(4 + ((r * 7) % 4) * 5, v.x - k + lean * 3);
      const rr = Math.min(W - 8 - ((r * 5) % 4) * 4, v.x + k - lean * 3);
      for (const [x0, x1, dir] of [[0, l, -1], [rr, W, 1]] as const) {
        c.save();
        c.beginPath();
        c.rect(x0, y, x1 - x0, p.belt);
        c.clip();
        beltRow(b, p, r, lanes[r - 1]!, rel, 0, dir * (k * 0.42));
        c.restore();
      }
      holes.push([l, rr, y]);
    }
    for (const [l, rr, y] of holes) {
      c.fillStyle = "#050820";
      c.fillRect(l, y, rr - l, p.belt);
    }
    const rain = from(t, 500, 1500);
    for (let i = 0; i < 170 && rain > 0; i++) {
      const y = top + mod(i * 61 + (e.still ? 0 : t * 0.045 * (1 + (i % 3) * 0.5)), foot - top);
      const x = (i * 97 + 23 + (i % 7) * 11) % W;
      const hole = holes[Math.min(3, Math.floor((foot - y) / p.belt))];
      if (!hole || x < hole[0] || x > hole[1]) continue;
      const long = 4 + (i % 4) * 3;
      c.fillStyle = `rgba(70,215,240,${(rain * (0.6 + ((i * 5) % 5) * 0.1)).toFixed(2)})`;
      c.fillRect(x, y, 2, long);
      c.fillStyle = `rgba(190,250,255,${rain.toFixed(2)})`;
      c.fillRect(x, y + long, 2, 2);
    }
    for (const [l, rr, y] of holes) {
      c.fillStyle = "rgba(255,80,150,0.3)";
      c.fillRect(l - 4, y, 8, p.belt);
      c.fillRect(rr - 4, y, 8, p.belt);
      c.fillStyle = "#FF6AA8";
      c.fillRect(l - 2, y, 2, p.belt);
      c.fillRect(rr, y, 2, p.belt);
    }
  } else for (let r = 5; r <= 8; r++) beltRow(b, p, r, lanes[r - 1]!, rel, s.cargo!.bays);
  c.restore();
}

/** The astronaut and the parcel in a finish, still on the pixel grid. */
function finishFigures(v: Scene, e: SignedEnd): void {
  const { b, p } = v;
  const t = e.ms;
  const mid = (p.deckTop[1] + p.deck + p.deckTop[0]) / 2;
  if (e.won) {
    const k = from(t, 480, 1680);
    const glide = k * k * (3 - 2 * k);
    const x = v.x + (W / 2 - v.x) * glide;
    const y = v.y + (mid - v.y) * glide;
    if (v.cargo >= 0 && t < 620) parcel(b, v.cargo, v.x + (bayX(v.cargo) + BAY_W / 2 - v.x) * from(t, 0, 520), v.y + (p.row[13]! - v.y) * ease(from(t, 0, 560)));
    // A white flash waits where the astronaut will stand.
    const flash = Math.sin(Math.PI * from(t, 560, 1750));
    halo(b.c, W / 2, mid, 92, "#38F0C8", 0.7 * flash);
    halo(b.c, W / 2, mid, 44, "#F4FFF4", flash);
    halo(b.c, x, y, 80, "#2C9CFF", 0.5 * glide);
    astronaut(b, x, y, p.short, 0, 1 + 0.45 * glide);
    return;
  }
  if (e.cause === "clock") {
    astronaut(b, v.x, v.y, p.short);
    if (v.cargo >= 0) parcel(b, v.cargo, v.x + 34, v.y - 4);
    return;
  }
  const f = thrown(p, e.cause === "gap", v.x, v.y, t);
  if (v.cargo >= 0) parcel(b, v.cargo, f.px, f.py);
  astronaut(b, f.x, f.y, p.short, f.turn, f.grow, 1 - from(t, 2850, 3150));
}

function winNeon(c: Ctx, v: Scene, e: SignedEnd): void {
  const { p } = v;
  const t = e.ms;
  const foot = p.deckTop[0] + p.deck * 0.42;
  const head = p.deckTop[1] + p.deck * 0.5;
  const mid = (p.deckTop[1] + p.deck + p.deckTop[0]) / 2;
  c.save();
  c.globalCompositeOperation = "lighter";
  // Every bay sends its light down to the lower deck, the last one docked first.
  const order = [0, 1, 2, 3, 4].map((i) => mod(i - Math.max(0, v.s.dock ?? 0), 5));
  BAYS.forEach(({ ink, light }, i) => {
    const k = ease(from(t, 520 + order[i]! * 150, 1350 + order[i]! * 150));
    if (k <= 0) return;
    const x = bayX(i) + BAY_W / 2;
    const y0 = p.bays + p.bayH + 2;
    const y1 = y0 + (foot + 34 - y0) * k;
    for (const [w0, w1, a] of [[14, 29, 0.4], [9, 16, 0.5]] as const) {
      c.fillStyle = wash(c, 0, y0, 0, y1, [[0, inkAt(ink, a * 1.6)], [0.7, inkAt(ink, a)], [1, inkAt(ink, 0)]]);
      c.beginPath();
      c.moveTo(x - w0, y0);
      c.lineTo(x + w0, y0);
      c.lineTo(x + w1, y1);
      c.lineTo(x - w1, y1);
      c.fill();
    }
    // The bay itself burns white in its middle, and its beam has a bright core.
    halo(c, x, p.bays + p.bayH / 2, 40, light, 0.95 * k);
    halo(c, x, y0 + 6, 26, ink, 0.8 * k);
    c.globalAlpha = 0.5;
    c.fillStyle = ink;
    c.fillRect(x - 4, y0, 8, Math.min(foot, y1) - y0);
    c.globalAlpha = 1;
    c.fillStyle = light;
    c.fillRect(x - 1.8, y0, 3.6, Math.min(foot, y1) - y0);
    star(c, x, y1 - 30, 34, light, 1 - 0.65 * from(t, 1700 + order[i]! * 110, 2700));
  });
  // Rings open round the astronaut and one stays.
  c.globalCompositeOperation = "source-over";
  const stay = from(t, 900, 1600);
  for (const [i, ink] of (["#58F0C0", GOLD, "#58E8F4", PINK, VIOLET, GOLD] as const).entries()) {
    const k = from(t, 620 + i * 190, 2050 + i * 190);
    if (k > 0 && k < 1) ring(c, ink, Math.min(1, k * 7) * (1 - k) ** 0.8, 1.6, W / 2, mid, 10 + 150 * k);
  }
  ring(c, GOLD, stay, 2.8, W / 2, mid, 22 + 70 * ease(from(t, 900, 1800)));
  // The gold frame draws itself from the lower deck's middle to the upper's.
  const go = from(t, 800, 2650);
  if (go > 0) {
    const w = W / 2 - 8;
    const side = foot - head;
    const all = w * 2 + side;
    const lines = [1, -1].map((dir) => {
      const d = go * all;
      const pts: [number, number][] = [[W / 2, foot]];
      pts.push([W / 2 + dir * Math.min(w, d), foot]);
      if (d > w) pts.push([W / 2 + dir * w, foot - Math.min(side, d - w)]);
      if (d > w + side) pts.push([W / 2 + dir * (w - Math.min(w, d - w - side)), head]);
      return pts;
    });
    for (const pts of lines) {
      neon(c, "#FFDA48", 1, 3.2, () => pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))));
      const end = pts.at(-1)!;
      star(c, end[0], end[1], 30, GOLD, go < 1 ? 1 : 1 - from(t, 2650, 2950));
    }
  }
  c.restore();
}

function tethers(c: Ctx, p: Plan, x: number, y: number, alpha: number): void {
  if (alpha <= 0) return;
  const up = p.deckTop[1] - 20;
  for (const side of [-1, 1]) {
    c.strokeStyle = wash(c, 0, up, 0, y, [[0, "rgba(80,220,245,0.1)"], [1, `rgba(90,230,250,${(0.95 * alpha).toFixed(2)})`]]);
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(x + side * Math.max(30, (y - up) * 0.36), up);
    c.lineTo(x + side * 6, y);
    c.stroke();
  }
}

function gapNeon(c: Ctx, v: Scene, e: SignedEnd): void {
  const { p } = v;
  const t = e.ms;
  const mid = (p.deckTop[1] + p.deck + p.deckTop[0]) / 2;
  const f = thrown(p, true, v.x, v.y, t);
  const squash = Math.min(1, p.belt / 68);
  // Wells of light open past the decks, then fall in on themselves one behind another, evenly apart; 370 ms apart, so no spot
  // lights more than three times a second (the photosensitive limit; Joe, 25 Dec 2026).
  const open = ease(from(t, 160, 620));
  for (let i = 1; i < 6 && open > 0; i += 2) {
    const free = 20 + 28 * i - 0.15 * (t - 1300);
    const r = Math.min(190 - (5 - i) * 7, free) * open;
    if (r <= 3) continue;
    ring(c, VIOLET, open * from(r, 3, 14), 2.2, v.x + (W / 2 - v.x) * from(t, 160, 700), mid, r, r * (1 + 0.14 * from(r, 60, 190)) * squash);
  }
  tethers(c, p, f.x, f.y, from(t, 420, 800) * (1 - 0.75 * from(t, 2100, 3100)));
}

function trafficNeon(c: Ctx, v: Scene, e: SignedEnd): void {
  const { p, x, y } = v;
  const t = e.ms;
  const blow = from(t, 100, 900);
  const fade = 1 - from(t, 1150, 1800);
  if (blow > 0) {
    halo(c, x, y, 150 * ease(blow), "#FF48D0", fade);
    halo(c, x, y, 84 * ease(blow), "#FFD8F4", 0.8 * fade);
    c.globalAlpha = fade;
    const reach = 128 * ease(blow);
    if (typeof c.createRadialGradient === "function") {
      const g = c.createRadialGradient(x, y, 0, x, y, reach + 1);
      g.addColorStop(0, "rgba(255,240,255,0.95)");
      g.addColorStop(0.45, "rgba(255,140,235,0.6)");
      g.addColorStop(1, "rgba(255,70,200,0)");
      c.fillStyle = g;
    } else c.fillStyle = "rgba(255,140,235,0.4)";
    for (let i = 0; i < 38; i++) {
      const a = (i / 38) * TAU + 0.05;
      const len = reach * (0.45 + ((i * 41) % 11) * 0.055);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a - 0.035) * len, y + Math.sin(a - 0.035) * len);
      c.lineTo(x + Math.cos(a + 0.035) * len, y + Math.sin(a + 0.035) * len);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 4; i++) {
    const k = from(t, 120 + i * 210, 2500 + i * 200);
    if (k > 0 && k < 1) ring(c, "#FF5C98", (1 - k) ** 0.9, 2.1, x, y + 40 * k, 22 + 236 * k, 22 + 300 * k);
  }
  const f = thrown(p, false, x, y, t);
  tethers(c, p, f.x, f.y, from(t, 800, 1200) * (1 - 0.75 * from(t, 2100, 3100)));
}

function clockNeon(c: Ctx, v: Scene, e: SignedEnd): void {
  const { p, s } = v;
  const t = e.ms;
  // The bay still waiting is locked: two bars slide in and close round it.
  const want = v.cargo >= 0 ? v.cargo : [0, 1, 2, 3, 4].find((i) => !(s.cargo!.bays & (1 << i))) ?? 0;
  const cx = bayX(want) + BAY_W / 2;
  const { ink } = BAYS[want]!;
  const k = ease(from(t, 120, 760));
  const half = BAY_W / 2 + 3 + (1 - k) * 46;
  const y0 = p.bays - 3;
  const y1 = p.bays + p.bayH + 5;
  halo(c, cx, y1 + 14, 84, ink, 0.95 * k);
  for (const [grow, w] of [[0, 2], [3, 1.6]] as const)
    for (const side of [-1, 1])
      neon(c, inkMix(ink, "#FF3C7C", 0.35), from(t, 60, 320), w, () => {
        c.moveTo(cx + side * (1 - k) * (half + grow) * 0.7, y0 - grow);
        c.lineTo(cx + side * (half + grow), y0 - grow);
        c.lineTo(cx + side * (half + grow), y1 + grow);
        c.lineTo(cx + side * (1 - k) * (half + grow) * 0.7, y1 + grow);
      });
  // Gates of light shut across every row of ships, top to bottom.
  const top = p.deckTop[1] + p.deck;
  for (let i = 0; i < 4; i++) {
    const g = from(t, 620 + i * 190, 1700 + i * 230);
    if (g <= 0) continue;
    const y = top + p.belt * i;
    const run = (W / 2) * (g * g * (3 - 2 * g));
    for (const x0 of [0, W - run]) {
      c.fillStyle = wash(c, 0, y - 15, 0, y + 15, [[0, "rgba(40,190,240,0)"], [0.5, "rgba(70,226,250,0.85)"], [1, "rgba(40,190,240,0)"]]);
      c.fillRect(x0, y - 15, run, 30);
      c.fillStyle = "#7CF2FF";
      c.fillRect(x0, y - 3, run, 6);
      c.fillStyle = "#F0FFFF";
      c.fillRect(x0, y - 1.4, run, 2.8);
    }
    const on = 1 - from(t, 1800 + i * 230, 2150 + i * 230);
    star(c, run, y, 26, CYAN, on);
    star(c, W - run, y, 26, CYAN, on);
  }
}

/* ------------------------------------------------------------------ one frame */

export function drawCrossDocks(ctx: Ctx, s: CrossState, size: { width: number; height: number }): void {
  const scale = size.width / W;
  const h = size.height / scale;
  const p = planFor(h);
  const cargo = s.cargo!;
  const ended = s.dead || crossSurvived(s) || s.endedTick > 0;
  const lanes = crossCourse(s).lanes;
  const spot = standing(s, p);
  const memo = remember(ctx, s, p, spot);
  const end = signedEnd(ctx, "cross", ended, s.tick, () => crossOutcome(s), CROSS_FINISH_MS);
  const still = reducedMotion();
  // A finished crossing's rows stop where they stood: the last one's schedule, at its last tick.
  const docked = s.tick < s.pauseUntil && s.tick - s.hitTick >= CROSS_CARGO_TUNING.waitTicks && s.crossings > 0;
  const rel = s.tick - s.crossStart;
  const since = memo.lost ? s.tick - memo.lost.tick : 1e9;
  const shake = !end && !still && since < 14 && !memo.lost!.gap ? Math.sin(since * 1.9) * 3 * (1 - since / 14) : 0;

  noteHud({ label: "Deliveries", value: `${s.crossings} of ${CROSS_CARGO_JOURNEYS}`, main: true });
  ctx.save();
  ctx.scale(scale, scale);
  pixelStage(ctx, "cross-docks", W, h, 0.24, (pass) => {
    const { c, grid } = pass;
    const b: Brush = { c, g: grid.g };
    c.save();
    c.translate(0, shake);
    scenery(pass, p);
    const v: Scene = { b, p, s, rel, x: spot.x, y: spot.y, cargo: cargo.carrying };
    if (end) {
      v.x = memo.lost && s.dead ? memo.lost.x : end.won ? bayX(s.dock ?? 0) + BAY_W / 2 : spot.x;
      v.y = end.won ? p.row[12]! + 6 : spot.y;
      if (end.won) v.cargo = s.dock ?? 0;
      ends.set(ctx, v);
    }
    const drift = still ? 0 : s.tick * 1.6;
    if (!end || end.cause === "clock" || end.cause === "traffic")
      for (let r = 5; r <= 8; r++) streaks(c, p.row[r]!, p.belt, -lanes[r - 1]!.dir, -lanes[r - 1]!.dir * drift, r);
    if (end) finishRows(v, end);
    else for (let r = 5; r <= 8; r++) beltRow(b, p, r, lanes[r - 1]!, rel, cargo.bays);
    for (const r of [1, 2, 3, 10, 11, 12]) trafficRow(b, p, r, lanes[r - 1]!, rel, s.tick);

    // An open bay's bridge, over everything that flies and under the astronaut.
    if (!end || end.cause === "clock")
      for (const o of s.timetable ?? []) if (!(cargo.bays & (1 << o.bay)) && s.tick >= o.from - COMING && s.tick < o.to) bridge(c, p, o.bay, o, s.tick);

    const flashing = docked ? 1 - from(s.pauseUntil - s.tick, 60, 34) : 0;
    for (let i = 0; i < CROSS_CARGO_JOURNEYS; i++) {
      const done = !!(cargo.bays & (1 << i));
      const last = end?.won && i === s.dock;
      bay(c, p, i, done ? 2 : cargo.carrying === i ? 1 : 0, last ? 1 - from(end!.ms, 400, 1100) : docked && s.dock === i ? 1 - flashing : 0, s.tick, end ? undefined : s.timetable);
    }
    hearts(b, s.lives, crossLivesOf(s), 1 / scale);

    if (end) finishFigures(v, end);
    else {
      const lost = memo.lost;
      if (lost && since < 46) lostLife(b, p, lost, since);
      const left = s.pauseUntil - s.tick;
      if (docked && left > 22) astronaut(b, bayX(s.dock ?? 0) + BAY_W / 2, p.row[12]! + 4, p.short);
      else if (!(lost && since < 34)) {
        // Back on the deck after a life, or on the pad after a delivery: beamed in, then blinking while protected.
        const beam = s.tick < s.pauseUntil ? from(left, 26, 6) : 1;
        const blink = !still && s.tick <= cargo.protectUntil && s.tick >= s.pauseUntil && Math.floor(s.tick / 4) % 2 === 0;
        if (beam < 1) {
          c.fillStyle = wash(c, 0, spot.y - 60, 0, spot.y + 36, [[0, "rgba(90,230,255,0)"], [1, `rgba(120,240,255,${(0.5 * (1 - beam)).toFixed(2)})`]]);
          c.fillRect(spot.x - 22, spot.y - 60, 44, 96);
        }
        c.save();
        c.globalAlpha = (blink ? 0.45 : 1) * (0.2 + 0.8 * beam);
        if (s.hop > 0) for (const dx of [-7, 7]) exhaustDown(c, spot.x + dx, spot.y + (p.short ? 30 : 34));
        astronaut(b, spot.x, spot.y, p.short);
        c.restore();
        if (cargo.carrying >= 0) parcel(b, cargo.carrying, spot.x + (spot.x > W - 52 ? -33 : 33), spot.y - 6 + (still ? 0 : Math.sin(s.tick / 14) * 2));
      }
    }
    c.restore();
  });
  const v = end ? ends.get(ctx) : null;
  if (end && v) {
    if (end.won) {
      winNeon(ctx, v, end);
      // The astronaut stands in front of the light.
      finishFigures({ ...v, b: { c: ctx, g: v.b.g } }, end);
    }
    else if (end.cause === "gap") gapNeon(ctx, v, end);
    else if (end.cause === "traffic") trafficNeon(ctx, v, end);
    else clockNeon(ctx, v, end);
    if (end.cause === "traffic") fireball(ctx, v.x, v.y, 50 * ease(from(end.ms, 100, 900)), 1 - from(end.ms, 1100, 1700), 0.2);
    boxDim(ctx, end, W, h);
    bankedSign(ctx, end, W, h, 0.852);
  }
  ctx.restore();
}
const ends = new WeakMap<object, Scene>();

function exhaustDown(c: Ctx, x: number, y: number): void {
  c.fillStyle = wash(c, 0, y, 0, y + 20, [[0, "#FFFFFF"], [0.3, "#8CF8FF"], [1, "rgba(44,180,232,0)"]]);
  c.beginPath();
  c.moveTo(x - 4, y);
  c.lineTo(x + 4, y);
  c.lineTo(x, y + 20);
  c.fill();
}

/** A life lost in play: a ship throws the astronaut up out of the picture; open space draws them down and away. */
function lostLife(b: Brush, p: Plan, lost: NonNullable<Memo["lost"]>, since: number): void {
  const { c } = b;
  const k = since / 46;
  const side = lost.x < W / 2 ? 1 : -1;
  if (lost.gap) {
    const x = lost.x + side * 60 * ease(k);
    const y = lost.y + 78 * ease(k);
    c.fillStyle = "rgba(90,150,240,0.22)";
    c.beginPath();
    c.moveTo(lost.x - 9, lost.y);
    c.lineTo(lost.x + 9, lost.y);
    c.lineTo(x, y);
    c.fill();
    astronaut(b, x, y, p.short, side * k * 5, 1 - 0.8 * k, 1 - k);
    return;
  }
  const x = lost.x + side * 120 * k;
  const y = lost.y - 170 * ease(k) * (lost.y > p.h / 2 ? 1 : -1);
  c.fillStyle = "rgba(120,170,255,0.2)";
  c.beginPath();
  c.moveTo(lost.x - 4, lost.y);
  c.lineTo(lost.x + 4, lost.y);
  c.lineTo(x + 12, y);
  c.lineTo(x - 12, y);
  c.fill();
  c.strokeStyle = `rgba(255,200,190,${(0.6 * (1 - k)).toFixed(2)})`;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(lost.x, lost.y, 20 + 84 * ease(k * 1.4), 0, TAU);
  c.stroke();
  fireball(c, lost.x, lost.y, 38 * ease(since / 8), 1 - from(since, 14, 30), 0.3);
  c.save();
  c.globalAlpha = 1 - from(since, 34, 46);
  astronaut(b, x, y, p.short, side * k * 4.4, 1 + 0.75 * k, 1 - k);
  c.restore();
}
