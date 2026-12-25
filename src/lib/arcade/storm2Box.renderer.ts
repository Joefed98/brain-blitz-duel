/**
 * The Storm's performance box (the December 2026 looks build; docs/design/signed-dec-2026/storm/box/): the storm watch's own
 * gauge, a fan of radar glass under a steel rim with a dial for each part, the score lit on the plate at its hub, the
 * result line on the plate under it and one gold key held by two bolts. The same object for a win and a loss: the rim's
 * right end is gold when the storm was outlasted and red when it was not. The words are the component's
 * (src/components/joulz/StormBox.tsx); the size and places below are shared with it.
 */
import { paintDigits, paintGoldButton, paintScan, paintScrew, type JoulzBoxFrame } from "./joulzBox.renderer";
import { clamp01, cutRect, easeInOut, easeOut, glow, lerp, linear, radial, rgba, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";

export const STORM_BOX = {
  w: 346,
  h: 272,
  /** The three dials, left to right as the parts are stored: survived, gold, untouched. */
  dials: [[76, 100], [173, 56], [270, 100]] as readonly (readonly [number, number])[],
  dialR: 35.5,
  score: { x: 173, y: 139 },
  line: { x: 173, y: 197, w: 206 },
  button: { x: 109, y: 223, w: 128, h: 44 },
  figure: "#FFF1C4",
  label: "#D9F4F8",
  readout: "#8FF2FF",
  ink: "#0B0906",
} as const;

const CX = 173;
const CY = 186;
const RIM = 182;
const GLASS = 169;
/** The fan's ends, up from the level. */
const END = 0.3075;
const FROM = -Math.PI + END;
const TO = -END;
const CYAN: Rgb = [38, 222, 250];

function fan(c: Ctx, r0: number, r1: number, from = FROM, to = TO): void {
  c.beginPath();
  c.arc(CX, CY, r1, from, to);
  c.arc(CX, CY, r0, to, from, true);
  c.closePath();
}

export function paintStormBox(c: Ctx, f: JoulzBoxFrame): void {
  c.save();
  const arrive = easeOut(f.t / 260);
  c.globalAlpha = arrive;
  c.translate(CX, 150);
  c.scale(lerp(0.94, 1, arrive), lerp(0.94, 1, arrive));
  c.translate(-CX, -150);
  // The light opens from the middle of the fan to its ends.
  const open = lerp(0.43, (TO - FROM) / 2 + 0.05, easeInOut(span(f.t, 320, 980)));

  // The rim and the dark glass.
  fan(c, 40, RIM);
  c.fillStyle = "#04080E";
  c.fill();
  fan(c, GLASS, RIM);
  c.fillStyle = linear(c, 0, CY - RIM, 0, CY - 50, [[0, "#1E3344"], [1, "#1A2C3D"]]);
  c.fill();
  c.lineWidth = 1.6;
  c.strokeStyle = linear(c, 0, 0, STORM_BOX.w, 0, [[0, "#6F93AC"], [0.5, "#B9D0DC"], [1, f.win ? "#C9C4B0" : "#C08E98"]]);
  c.beginPath();
  c.arc(CX, CY, RIM - 0.8, FROM, TO);
  c.stroke();
  c.strokeStyle = "rgba(128,158,184,0.75)";
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(CX, CY, RIM - 6, FROM, TO);
  c.stroke();
  // Its right end: gold for a storm outlasted, red for one that was not.
  c.fillStyle = linear(c, 262, 60, 344, 128, [[0, f.win ? "rgba(196,142,60,0)" : "rgba(214,40,66,0)"], [1, f.win ? "rgba(196,142,60,0.3)" : "rgba(214,40,66,0.55)"]]);
  fan(c, GLASS, RIM, -1.0, TO);
  c.fill();

  // The glass and its grid.
  const glass = (a: number) => {
    fan(c, 30, GLASS);
    c.fillStyle = radial(c, CX, CY, 30, GLASS, [[0, "#0D4B5E"], [0.45, "#0A3342"], [1, "#07222E"]]);
    c.globalAlpha = arrive * a;
    c.fill();
    c.strokeStyle = "rgba(92,170,190,0.42)";
    c.lineWidth = 0.9;
    for (const r of [78, 106, 133, 156]) {
      c.beginPath();
      c.arc(CX, CY, r, FROM, TO);
      c.stroke();
    }
    for (let j = 1; j < 14; j++) {
      const ang = lerp(FROM, TO, j / 14);
      c.beginPath();
      c.moveTo(CX + Math.cos(ang) * 60, CY + Math.sin(ang) * 60);
      c.lineTo(CX + Math.cos(ang) * 158, CY + Math.sin(ang) * 158);
      c.stroke();
    }
    for (let j = 0; j <= 84; j++) {
      const ang = lerp(FROM, TO, j / 84);
      const long = j % 7 === 0;
      const hot = j > 72;
      c.strokeStyle = hot ? (f.win ? "rgba(232,186,104,0.95)" : "rgba(240,140,120,0.95)") : long ? "#E6FBFF" : "rgba(170,226,236,0.9)";
      c.lineWidth = long ? 1.4 : 1.1;
      const inner = GLASS - (long ? 15 : 10);
      c.beginPath();
      c.moveTo(CX + Math.cos(ang) * inner, CY + Math.sin(ang) * inner);
      c.lineTo(CX + Math.cos(ang) * (GLASS - 2), CY + Math.sin(ang) * (GLASS - 2));
      c.stroke();
    }
    c.strokeStyle = rgba(CYAN, 0.95);
    c.lineWidth = 2.2;
    fan(c, 66, GLASS);
    c.beginPath();
    c.moveTo(CX + Math.cos(FROM) * 58, CY + Math.sin(FROM) * 58);
    c.lineTo(CX + Math.cos(FROM) * GLASS, CY + Math.sin(FROM) * GLASS);
    c.arc(CX, CY, GLASS, FROM, TO);
    c.lineTo(CX + Math.cos(TO) * 58, CY + Math.sin(TO) * 58);
    c.stroke();
    c.globalAlpha = arrive;
  };
  glass(0.26);
  c.save();
  c.beginPath();
  c.moveTo(CX, CY);
  c.arc(CX, CY, RIM + 4, -Math.PI / 2 - open, -Math.PI / 2 + open);
  c.closePath();
  c.clip();
  glass(1);
  // The sweep: its needle runs the fan as the score counts and rests at the end it reached.
  const at = lerp(FROM + 0.12, TO - 0.09, easeInOut(f.k));
  if (f.score !== null && f.t > 500) {
    for (let j = 0; j < 12; j++) {
      c.fillStyle = rgba(CYAN, 0.05);
      c.beginPath();
      c.moveTo(CX, CY);
      c.arc(CX, CY, GLASS - 14, Math.max(FROM, at - 0.035 * (j + 1)), at);
      c.closePath();
      c.fill();
    }
    c.strokeStyle = "#7CF1FF";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(CX, CY);
    c.lineTo(CX + Math.cos(at) * (GLASS - 14), CY + Math.sin(at) * (GLASS - 14));
    c.stroke();
  }
  for (const [x, y] of [[132, 102], [235, 64]] as const) {
    glow(c, x, y, 11, CYAN, 0.75);
    c.fillStyle = "#62F0FF";
    c.beginPath();
    c.arc(x, y, 2.3, 0, TAU);
    c.fill();
  }
  c.restore();

  // The dials.
  STORM_BOX.dials.forEach(([x, y], i) => {
    const on = i === 1 ? 1 : span(open, 0.7, 1.05);
    c.fillStyle = "#020306";
    c.beginPath();
    c.arc(x, y, STORM_BOX.dialR + 1.5, 0, TAU);
    c.fill();
    c.fillStyle = radial(c, x, y, 4, STORM_BOX.dialR, [[0, "#090B12"], [1, "#04050A"]]);
    c.beginPath();
    c.arc(x, y, STORM_BOX.dialR, 0, TAU);
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "rgba(110,130,146,0.7)";
    c.beginPath();
    c.arc(x, y, STORM_BOX.dialR - 1, 0, TAU);
    c.stroke();
    // Its rim fills with the part's share.
    const gold = i === 1;
    c.strokeStyle = gold ? `rgba(240,204,140,${0.3 + 0.7 * on})` : rgba(CYAN, 0.25 + 0.75 * on);
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(x, y, STORM_BOX.dialR - 1, Math.PI * 0.72, Math.PI * 0.72 + Math.PI * 1.56);
    c.stroke();
    if ((f.parts[i] ?? 0) >= 1) glow(c, x, y - 6, 34, gold ? [255, 206, 112] : CYAN, 0.16);
  });

  // The score's plate.
  const { x: px, y: py } = STORM_BOX.score;
  cutRect(c, px - 67, py - 35, 134, 70, 21);
  c.fillStyle = "#061321";
  c.fill();
  c.strokeStyle = "rgba(108,164,188,0.8)";
  c.lineWidth = 1.4;
  c.stroke();
  c.save();
  cutRect(c, px - 66, py - 34, 132, 68, 20.5);
  c.clip();
  c.fillStyle = radial(c, px, py + 6, 4, 74, [[0, "rgba(16,108,142,0.95)"], [0.6, "rgba(9,56,84,0.8)"], [1, "rgba(6,24,40,0.5)"]]);
  c.fillRect(px - 67, py - 35, 134, 70);
  paintScan(c, px - 57, py - 27, 114, 55, 0.42);
  if (f.score !== null) {
    paintDigits(c, String(f.score), px, py, 46, [48, 214, 250], STORM_BOX.readout, 1, 0.5);
    paintScan(c, px - 57, py - 27, 114, 55, 0.13);
  }
  c.restore();

  // The line's plate.
  const lit = easeOut(f.lit);
  const { x: lx, y: ly } = STORM_BOX.line;
  cutRect(c, lx - 121, ly - 22, 242, 44, 17);
  c.fillStyle = linear(c, 0, ly - 22, 0, ly + 22, [[0, "#22384B"], [0.5, "#14263A"], [1, "#22384B"]]);
  c.fill();
  c.strokeStyle = "#5C7C98";
  c.lineWidth = 1.5;
  c.stroke();
  cutRect(c, lx - 114.5, ly - 17, 229, 34, 13.5);
  c.fillStyle = "#03050B";
  c.fill();
  c.strokeStyle = "rgba(78,150,158,0.75)";
  c.lineWidth = 1.2;
  c.stroke();
  // The bracket and the two bolts that hold the key.
  c.fillStyle = "#7F97A6";
  c.beginPath();
  c.moveTo(CX - 24, 224);
  c.lineTo(CX - 24, 220);
  c.quadraticCurveTo(CX - 24, 217, CX - 20, 217);
  c.lineTo(CX + 20, 217);
  c.quadraticCurveTo(CX + 24, 217, CX + 24, 220);
  c.lineTo(CX + 24, 224);
  c.fill();
  for (const x of [107.5, 238.5]) {
    c.fillStyle = "#030409";
    c.beginPath();
    c.arc(x, 245, 22.5, 0, TAU);
    c.fill();
    c.strokeStyle = "#56738C";
    c.lineWidth = 1.7;
    c.stroke();
    paintScrew(c, x, 245, 8, x < CX ? -0.8 : -0.8);
  }
  if (lit < 1) {
    // Dark until the count lands.
    c.fillStyle = `rgba(2,3,6,${(0.68 * (1 - lit)).toFixed(3)})`;
    cutRect(c, lx - 122, ly - 23, 244, 46, 17.5);
    c.fill();
    for (const x of [107.5, 238.5]) {
      c.beginPath();
      c.arc(x, 245, 23.5, 0, TAU);
      c.fill();
    }
  }
  const b = STORM_BOX.button;
  paintGoldButton(c, b.x, b.y, b.w, b.h, 17, clamp01(0.12 + lit));
  c.restore();
}
