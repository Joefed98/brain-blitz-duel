/**
 * The Reactor's performance box (the December 2026 looks build; docs/design/signed-dec-2026/reactor/box/): an instrument off
 * the control desk. The round dial carries the score in dots, six fused conduits feed it from the rack of four gauges under
 * it (one for each part), and the result line and the key hang below. Gold for a reactor held, red for a meltdown, cyan for
 * a round lost on the clock. Its words are the component's (src/components/joulz/ReactorBox.tsx).
 */
import { paintDigits, paintScrew, type JoulzBoxFrame } from "./joulzBox.renderer";
import { cutRect, easeOut, glow, linear, polygon, radial, rgba, rrect, span, TAU, trace, type Ctx, type Rgb } from "./joulzArt.renderer";

export type ReactorBoxTone = "win" | "heat" | "time";
export const REACTOR_BOX = {
  w: 294,
  h: 390,
  dial: { x: 147, y: 74.5, r: 74.5 },
  rack: { x: 0, y: 144, w: 294, h: 149 },
  /** Each gauge's window in the rack: Electricity, Systems, Emergencies, No meltdown. */
  cells: [12.5, 81, 149, 217].map((x) => ({ x, y: 149, w: 64.5, h: 132 })),
  line: { x: 26, y: 283, w: 242, h: 58 },
  button: { x: 79, y: 327, w: 136, h: 61 },
  figure: "#F6EBCB",
  label: "#BDF3F8",
} as const;

const GOLD: Rgb = [244, 205, 128];
const CYAN: Rgb = [40, 230, 250];
const RED: Rgb = [255, 58, 92];
export const reactorBoxTone = (tone: ReactorBoxTone): Rgb => (tone === "win" ? GOLD : tone === "heat" ? RED : CYAN);

/** The result line's colour. */
export const REACTOR_BOX_INK: Readonly<Record<ReactorBoxTone, string>> = { win: "#FFF1CC", heat: "#FF9AAC", time: "#FFF1CC" };

const STEEL = [[0, "#C2D8E4"], [0.08, "#7390A2"], [0.5, "#46606F"], [0.9, "#4A6678"], [1, "#89A6B6"]] as const;

/** The dot digits, five across and seven down. */
const DOTS: Readonly<Record<string, readonly number[]>> = {
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14], "2": [30, 1, 1, 14, 16, 16, 31], "3": [30, 1, 1, 14, 1, 1, 30], "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14], "6": [14, 16, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 4, 4, 4], "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 1, 14],
};

function matrix(c: Ctx, text: string, x: number, y: number, colour: string, light: Rgb): void {
  const px = 5.5;
  const py = 6.2;
  const pitch = 32.6;
  const x0 = x - ((text.length - 1) * pitch) / 2;
  // Three digits' worth of unlit dots, whatever the score.
  for (let d = -1; d <= 1; d++)
    for (let r = 0; r < 7; r++)
      for (let i = 0; i < 5; i++) {
        c.fillStyle = "rgba(150,180,180,0.13)";
        c.beginPath();
        c.arc(x + d * pitch + (i - 2) * px, y + (r - 3) * py, 2.1, 0, TAU);
        c.fill();
      }
  [...text].forEach((ch, d) => {
    const rows = DOTS[ch];
    if (!rows) return;
    glow(c, x0 + d * pitch, y, 25, light, 0.3);
    c.fillStyle = colour;
    c.beginPath();
    for (let r = 0; r < 7; r++)
      for (let i = 0; i < 5; i++)
        if (rows[r]! & (16 >> i)) {
          const cx = x0 + d * pitch + (i - 2) * px;
          const cy = y + (r - 3) * py;
          c.moveTo(cx + 2.5, cy);
          c.arc(cx, cy, 2.5, 0, TAU);
        }
    c.fill();
  });
}

/** A cut-cornered steel plate with a dark inside. */
function frame(c: Ctx, x: number, y: number, w: number, h: number, cut: number, edge: number, inside: string): void {
  cutRect(c, x, y, w, h, cut);
  c.fillStyle = linear(c, 0, y, 0, y + h, STEEL);
  c.fill();
  c.strokeStyle = "#0C141D";
  c.lineWidth = 1;
  c.stroke();
  cutRect(c, x + edge, y + edge, w - edge * 2, h - edge * 2, Math.max(1, cut - edge * 0.5));
  c.fillStyle = inside;
  c.fill();
}

export function paintReactorBox(c: Ctx, f: JoulzBoxFrame, tone: ReactorBoxTone, figures: readonly string[]): void {
  const B = REACTOR_BOX;
  const D = B.dial;
  const light = reactorBoxTone(tone);
  const on = easeOut(f.lit);
  c.save();
  c.globalAlpha = easeOut(f.t / 220);

  // The conduits: three a side, from the dial's shoulders down through their fuses to the rack.
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = D.x + side * (86 + i * 12);
      const pts: [number, number][] = [[D.x + side * 60, 71 - i * 12], [D.x + side * (64 + i * 8), 71 - i * 12], [x, 92 - i * 3], [x, B.rack.y + 4]];
      trace(c, pts);
      c.lineJoin = "round";
      c.lineCap = "butt";
      for (const [colour, w] of [["#070D14", 10.6], ["#5F7A8C", 8.8], ["#0A131C", 6.6]] as const) {
        c.strokeStyle = colour;
        c.lineWidth = w;
        c.stroke();
      }
      c.strokeStyle = linear(c, 0, 50, 0, 144, [[0, "#FFFFF4"], [0.6, "#E6EFE8"], [1, "#B9CDD2"]]);
      c.lineWidth = 2.9;
      c.stroke();
      const fy = 118;
      const fx = D.x + side * (86 + i * 12);
      rrect(c, fx - 5.6, fy - 3, 11.2, 25, 3);
      c.fillStyle = linear(c, fx - 6, 0, fx + 6, 0, [[0, "#4F697B"], [0.35, "#86A2B2"], [1, "#22364A"]]);
      c.fill();
      glow(c, fx, fy + 9.5, 11, light, 0.5);
      rrect(c, fx - 3.4, fy + 0.5, 6.8, 18, 1.6);
      c.fillStyle = "#101A24";
      c.fill();
      rrect(c, fx - 2, fy + 1.6, 4, 15.8, 1.2);
      c.fillStyle = rgba(light, 1);
      c.fill();
    }

  // The result line's plate, then the rack over its shoulders.
  frame(c, B.line.x, B.line.y, B.line.w, B.line.h, 13, 2.4, "#050A12");
  const R = B.rack;
  frame(c, R.x, R.y, R.w, R.h, 20, 2, "#22364A");
  cutRect(c, R.x + 2, R.y + 2, R.w - 4, R.h - 4, 19);
  c.fillStyle = linear(c, R.x, 0, R.x + R.w, 0, [[0, "#16283A"], [0.08, "#35546A"], [0.2, "#1E3346"], [0.5, "#182A3B"], [0.8, "#1E3346"], [0.92, "#35546A"], [1, "#16283A"]]);
  c.fill();
  B.cells.forEach((b, i) => {
    const k = easeOut(span(f.t, 240 + i * 130, 560 + i * 130));
    cutRect(c, b.x, b.y, b.w, b.h, 4);
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#A9C3D0"], [0.07, "#6C8898"], [0.5, "#33495B"], [1, "#6D8B9C"]]);
    c.fill();
    cutRect(c, b.x + 1.3, b.y + 5, b.w - 2.6, b.h - 6.4, 4);
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#1C2F40"], [0.1, "#0C1622"], [0.6, "#080F18"], [1, "#0B1521"]]);
    c.fill();
    // The gauge: ten bars and its rules.
    const x = b.x + b.w / 2;
    const top = 163;
    const part = f.parts[i] ?? 0;
    const bar = i % 2 === 0 ? GOLD : CYAN;
    const zero = f.done && part <= 0;
    const lit = Math.round(part * 10);
    c.globalAlpha = easeOut(f.t / 220) * k;
    if (lit > 0) glow(c, x, top + 50 - lit * 2.5, 26, bar, 0.22);
    for (let r = 0; r < 10; r++) {
      const up = 9 - r < lit;
      c.fillStyle = up ? (i % 2 === 0 ? "#FCD28C" : "#22F6FF") : zero ? "rgba(150,26,50,0.72)" : "rgba(52,84,104,0.55)";
      rrect(c, x - 15, top + r * 5.05, 30, 3.5, 0.8);
      c.fill();
    }
    c.strokeStyle = "rgba(120,160,176,0.6)";
    c.lineWidth = 0.9;
    c.beginPath();
    for (let r = 0; r <= 10; r++)
      for (const side of [-1, 1]) {
        c.moveTo(x + side * 18.5, top + 1.5 + r * 4.7);
        c.lineTo(x + side * (r % 3 === 1 ? 24.5 : 21.5), top + 1.5 + r * 4.7);
      }
    c.stroke();
    const text = figures[i] ?? "";
    if (text) paintDigits(c, text, x, 229.5, 16.5, zero ? RED : [120, 116, 100], zero ? "#FF5470" : B.figure, 1);
    c.globalAlpha = easeOut(f.t / 220);
    if (k < 1) {
      cutRect(c, b.x, b.y, b.w, b.h, 4);
      c.fillStyle = `rgba(3,6,10,${(0.8 * (1 - k)).toFixed(3)})`;
      c.fill();
    }
  });
  for (const [x, y] of [[15.5, 160], [278.5, 160], [15.5, 273], [278.5, 273]] as const) paintScrew(c, x, y, 4.2, 0.8);

  // The dial.
  glow(c, D.x, D.y, D.r * 1.25, light, 0.14 + 0.16 * f.k);
  c.fillStyle = linear(c, D.x - D.r, D.y - D.r, D.x + D.r, D.y + D.r, [[0, "#5E7485"], [0.16, "#A9C0CD"], [0.3, "#4C6273"], [0.5, "#2E4152"], [0.7, "#4B6274"], [0.84, "#C6D8E1"], [1, "#5D7586"]]);
  c.beginPath();
  c.arc(D.x, D.y, D.r, 0, TAU);
  c.fill();
  c.strokeStyle = "#22384C";
  c.lineWidth = 1.6;
  c.stroke();
  c.strokeStyle = "rgba(210,228,238,0.42)";
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(D.x, D.y, D.r - 2, 0, TAU);
  c.stroke();
  c.strokeStyle = "rgba(4,9,14,0.75)";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(D.x, D.y, D.r - 6.6, 0, TAU);
  c.stroke();
  c.fillStyle = "#0A0E13";
  c.beginPath();
  c.arc(D.x, D.y, D.r - 8, 0, TAU);
  c.fill();
  c.fillStyle = radial(c, D.x, D.y + 18, 0, D.r, [[0, rgba(light, 0.26)], [0.65, rgba(light, 0.12)], [1, rgba(light, 0.03)]]);
  c.beginPath();
  c.arc(D.x, D.y, D.r - 8, 0, TAU);
  c.fill();
  c.strokeStyle = rgba(light, 0.75);
  c.lineWidth = 1.1;
  for (const r of [D.r - 8.4, D.r - 19.4]) {
    c.beginPath();
    c.arc(D.x, D.y, r, 0, TAU);
    c.stroke();
  }
  const n = 60;
  c.lineWidth = 3.6;
  c.lineCap = "butt";
  const swept = f.score === null ? 0 : Math.ceil(f.k * n);
  for (const lit of [false, true]) {
    c.strokeStyle = lit ? rgba(light, 1) : "rgba(120,150,166,0.42)";
    c.beginPath();
    for (let i = 0; i < n; i++) {
      if (i < swept !== lit) continue;
      const a = -Math.PI / 2 + ((i + 0.5) / n) * TAU;
      c.moveTo(D.x + Math.cos(a) * (D.r - 17.6), D.y + Math.sin(a) * (D.r - 17.6));
      c.lineTo(D.x + Math.cos(a) * (D.r - 10), D.y + Math.sin(a) * (D.r - 10));
    }
    c.stroke();
  }
  if (f.score !== null) matrix(c, String(f.score), D.x, D.y - 5.5, tone === "win" ? "#FFF6D2" : tone === "heat" ? "#FF8CA2" : "#C9FBFF", light);
  c.fillStyle = tone === "win" ? "#F5E88A" : rgba(light, 1);
  for (let i = -3; i <= 3; i++) {
    const h = [10, 6.6, 5.4, 4.2][Math.abs(i)]!;
    c.fillRect(D.x + i * 7.1 - 2, D.y + 26.5, 4, h);
  }

  // The key, over the foot of the line's plate.
  const K = B.button;
  polygon(c, [[K.x + 9, K.y], [K.x + K.w - 9, K.y], [K.x + K.w, K.y + 9], [K.x + K.w, K.y + K.h - 11], [K.x + K.w - 11, K.y + K.h], [K.x + 11, K.y + K.h], [K.x, K.y + K.h - 11], [K.x, K.y + 9]]);
  c.fillStyle = linear(c, 0, K.y, 0, K.y + K.h, [[0, "#A9C2D0"], [0.07, "#5D788A"], [0.2, "#2E4456"], [0.74, "#30475A"], [0.86, "#6E8C9E"], [1, "#2B4054"]]);
  c.fill();
  c.strokeStyle = "#0C141D";
  c.lineWidth = 1.2;
  c.stroke();
  rrect(c, K.x + 5, K.y + 5.5, K.w - 10, K.h - 14, 4);
  c.fillStyle = linear(c, 0, K.y + 5, 0, K.y + K.h - 8, [[0, "#1B2C3B"], [0.8, "#22384A"], [1, "#8AA8B8"]]);
  c.fill();
  rrect(c, K.x + 9, K.y + 11, K.w - 18, K.h - 24, 2.5);
  c.fillStyle = "#04080E";
  c.fill();
  c.strokeStyle = "rgba(20,34,46,0.9)";
  c.stroke();
  c.fillStyle = rgba(light, 0.35 + 0.65 * on);
  for (const x of [K.x + 16, K.x + K.w - 18]) c.fillRect(x, K.y + 22, 2.2, 15);
  if (on < 1) {
    c.fillStyle = `rgba(4,8,13,${(0.6 * (1 - on)).toFixed(3)})`;
    cutRect(c, B.line.x, B.line.y + 10, B.line.w, B.line.h - 10, 12);
    c.fill();
    cutRect(c, K.x, K.y, K.w, K.h, 10);
    c.fill();
  }
  c.restore();
}
