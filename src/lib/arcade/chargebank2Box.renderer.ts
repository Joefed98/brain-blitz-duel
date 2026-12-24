/**
 * Charge & Bank's performance box (the December 2026 looks build; docs/design/signed-dec-2026/chargebank/box/): the vault's
 * own door. A round of steel and brass with twelve bolts, the score on the dial at its top, a plate for each part, the
 * result line under them and the brass handle the button sits in. The same door for a win and a loss. Its words are the
 * component's (src/components/joulz/ChargebankBox.tsx), which reads its sizes from here.
 */
import { paintScrew, type JoulzBoxFrame } from "./joulzBox.renderer";
import { clamp01, cutRect, easeInOut, easeOut, glow, lerp, linear, radial, rrect, span, TAU, type Ctx, type Stops } from "./joulzArt.renderer";

const R = 165;
export const CHARGEBANK_BOX = {
  w: 334,
  h: 334,
  score: { x: 167, y: 110, size: 41, w: 90 },
  /** The two part plates' centres and size. */
  plates: [[112, 185], [222, 185]] as readonly (readonly [number, number])[],
  plate: { w: 103, h: 56 },
  line: { x: 167, y: 228, w: 184 },
  button: { x: 104, y: 243, w: 126, h: 34 },
  figure: "#FFF0C8",
  label: "#CDEFF6",
} as const;

const X = 167;
const Y = 167;
const BRASS: Stops = [[0, "#FFF0C4"], [0.22, "#E9BC72"], [0.5, "#A8682C"], [0.74, "#E2B066"], [1, "#8A4E1E"]];

function ring(c: Ctx, r: number, w: number, style: string | CanvasGradient): void {
  c.strokeStyle = style;
  c.lineWidth = w;
  c.beginPath();
  c.arc(X, Y, r, 0, TAU);
  c.stroke();
}

export function paintChargebankBox(c: Ctx, f: JoulzBoxFrame): void {
  c.save();
  const arrive = easeOut(f.t / 280);
  c.globalAlpha = arrive;
  c.translate(X, Y);
  c.scale(lerp(0.95, 1, arrive), lerp(0.95, 1, arrive));
  c.translate(-X, -Y);
  const brass = linear(c, X + 90, Y - 140, X - 90, Y + 140, BRASS);

  // The door: steel rim, brass, the bolted channel, brass, steel.
  c.fillStyle = "#05070D";
  c.beginPath();
  c.arc(X, Y, R, 0, TAU);
  c.fill();
  ring(c, R - 3, 6, linear(c, X - 100, Y - 130, X + 100, Y + 130, [[0, "#3E6C8C"], [0.3, "#A9C0D2"], [0.55, "#5E7386"], [0.8, "#7F94A6"], [1, "#C6D8E4"]]));
  ring(c, R - 9.5, 5.4, brass);
  ring(c, R - 12.8, 1.2, "#070A10");
  ring(c, R - 21, 15, "#0B1420");
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TAU;
    const major = i % 10 === 0;
    c.strokeStyle = major ? "#F0C67E" : "rgba(112,142,166,0.62)";
    c.lineWidth = major ? 2.4 : 1;
    const r0 = major ? R - 27 : R - 20;
    c.beginPath();
    c.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0);
    c.lineTo(X + Math.cos(a) * (R - 15.4), Y + Math.sin(a) * (R - 15.4));
    c.stroke();
  }
  ring(c, R - 31, 4.6, brass);
  ring(c, R - 35.6, 4.4, linear(c, 0, Y - 130, 0, Y + 130, [[0, "#4A6076"], [0.5, "#22303F"], [1, "#50667C"]]));
  c.fillStyle = radial(c, X, Y, 10, R - 38, [[0, "#1B2B3B"], [0.55, "#0C131E"], [1, "#070A12"]]);
  c.beginPath();
  c.arc(X, Y, R - 38, 0, TAU);
  c.fill();
  for (let i = 0; i < 9; i++) ring(c, 92 + i * 3.8, 0.8, "rgba(78,104,130,0.36)");
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    const px = X + Math.cos(a) * (R - 20.6);
    const py = Y + Math.sin(a) * (R - 20.6);
    c.fillStyle = "#05070C";
    c.beginPath();
    c.arc(px, py, 7.6, 0, TAU);
    c.fill();
    c.strokeStyle = "#E7C48C";
    c.lineWidth = 1.2;
    c.stroke();
    paintScrew(c, px, py, 5, 0.8);
  }
  // The two hinges.
  for (const side of [-1, 1]) {
    const x = X + side * (R - 34.5) - 7.5;
    c.fillStyle = linear(c, x, 0, x + 15, 0, [[0, "#3E566C"], [0.5, "#5E7A92"], [1, "#2A3C4E"]]);
    rrect(c, x, Y - 35, 15, 70, 2.5);
    c.fill();
    for (let j = 0; j < 5; j++) {
      c.fillStyle = linear(c, 0, Y - 25 + j * 11, 0, Y - 19 + j * 11, [[0, "#FFEBB8"], [0.5, "#E0AC5C"], [1, "#94602A"]]);
      c.fillRect(x + 1.6, Y - 24.6 + j * 11, 11.8, 5.6);
    }
  }

  // The brass arc over the dial fills as the score counts.
  const from = -Math.PI + 0.505;
  const to = -0.505;
  for (let i = 0; i < 26; i++) {
    const a = lerp(from, to, i / 26);
    const on = f.score !== null && (i + 0.5) / 26 <= clamp01((f.score ?? 0) / 200);
    c.strokeStyle = on ? "#F0C67E" : "rgba(122,82,38,0.55)";
    c.lineWidth = 5.6;
    c.beginPath();
    c.arc(X, Y, 121, a, a + (to - from) / 26 - 0.016);
    c.stroke();
  }

  // The score's dial.
  const { x: sx, y: sy } = CHARGEBANK_BOX.score;
  c.fillStyle = "#05070C";
  c.beginPath();
  c.arc(sx, sy + 1, 58, 0, TAU);
  c.fill();
  c.strokeStyle = "#EBC27C";
  c.lineWidth = 1.6;
  c.stroke();
  c.strokeStyle = linear(c, sx + 40, sy - 44, sx - 40, sy + 44, [[0, "#C98C46"], [0.3, "#FFF2CE"], [0.55, "#9A5E28"], [0.8, "#F2CC88"], [1, "#B0722F"]]);
  c.lineWidth = 7;
  c.beginPath();
  c.arc(sx, sy, 52.4, 0, TAU);
  c.stroke();
  c.fillStyle = radial(c, sx, sy + 8, 3, 50, [[0, "#1A2230"], [0.7, "#080C14"], [1, "#05070C"]]);
  c.beginPath();
  c.arc(sx, sy, 48.6, 0, TAU);
  c.fill();
  c.strokeStyle = "#48607A";
  c.lineWidth = 1;
  c.stroke();
  c.strokeStyle = "rgba(240,204,140,0.9)";
  c.lineWidth = 1.2;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU;
    c.beginPath();
    c.moveTo(sx + Math.cos(a) * 43.4, sy + Math.sin(a) * 43.4);
    c.lineTo(sx + Math.cos(a) * 46.6, sy + Math.sin(a) * 46.6);
    c.stroke();
  }
  c.fillStyle = "#EDC480";
  c.beginPath();
  c.moveTo(sx - 6, sy - 40);
  c.lineTo(sx + 6, sy - 40);
  c.lineTo(sx, sy - 31.6);
  c.closePath();
  c.fill();

  // The part plates.
  const { w, h } = CHARGEBANK_BOX.plate;
  for (const [px, py] of CHARGEBANK_BOX.plates) {
    cutRect(c, px - w / 2, py - h / 2, w, h, 10);
    c.fillStyle = "#3C536A";
    c.fill();
    cutRect(c, px - w / 2 + 1.8, py - h / 2 + 1.8, w - 3.6, h - 3.6, 9);
    c.fillStyle = "#070A12";
    c.fill();
    cutRect(c, px - w / 2 + 3, py - h / 2 + 3, w - 6, h - 6, 8.4);
    c.fillStyle = linear(c, 0, py - h / 2, 0, py + h / 2, [[0, "#04050A"], [1, "#0A0E17"]]);
    c.fill();
    c.strokeStyle = "rgba(166,100,46,0.9)";
    c.lineWidth = 1;
    c.stroke();
  }

  // The handle: two turned brass ends and the bar the button sits in.
  const b = CHARGEBANK_BOX.button;
  const by = b.y + b.h / 2;
  for (const side of [-1, 1]) {
    const ex = X + side * (b.w / 2 + 0.5);
    c.fillStyle = "#1C3440";
    c.beginPath();
    c.arc(ex, by, 12.6, 0, TAU);
    c.fill();
    c.strokeStyle = brass;
    c.lineWidth = 3;
    c.stroke();
    for (const a of [0, 2.1, 4.2]) {
      c.beginPath();
      c.moveTo(ex, by);
      c.lineTo(ex + side * Math.cos(a + 0.5) * 12, by + Math.sin(a + 0.5) * 12);
      c.lineWidth = 1.8;
      c.stroke();
    }
  }
  rrect(c, b.x, b.y, b.w, b.h, 13);
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#7E4718"], [0.12, "#F2C98A"], [0.5, "#D79A4C"], [0.9, "#F4D29A"], [1, "#6E3C14"]]);
  c.fill();
  rrect(c, b.x + 7, b.y + 3.6, b.w - 14, b.h - 7.2, 10);
  c.fillStyle = "#04050A";
  c.fill();
  c.strokeStyle = "#5C3312";
  c.lineWidth = 1;
  c.stroke();
  // The scale under it wakes last.
  for (let i = 0; i < 9; i++) {
    const a = Math.PI / 2 + (4 - i) * 0.09;
    const on = f.t > 700 + i * 40;
    c.strokeStyle = on ? "#2FE6F6" : "rgba(40,110,122,0.5)";
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(X + Math.cos(a) * 118, Y + Math.sin(a) * 118);
    c.lineTo(X + Math.cos(a) * 123.4, Y + Math.sin(a) * 123.4);
    c.stroke();
  }

  // It is dark but for one lamp's circle; the light opens out from there.
  const open = easeInOut(span(f.t, 340, 1000));
  if (open < 1) {
    c.save();
    c.beginPath();
    c.arc(X, Y, R + 1, 0, TAU);
    c.clip();
    const rr = lerp(68, R + 60, open);
    c.fillStyle = radial(c, X, Y + 18 * (1 - open), rr * 0.94, rr, [[0, "rgba(2,3,7,0)"], [1, `rgba(2,3,7,${(0.74 * (1 - open * 0.4)).toFixed(3)})`]]);
    c.fillRect(X - R - 2, Y - R - 2, 2 * R + 4, 2 * R + 4);
    c.restore();
  }
  const lit = easeOut(f.lit);
  if (lit > 0) glow(c, X, by, 60, [255, 206, 112], 0.16 * lit);
  c.restore();
}
