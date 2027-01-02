/**
 * The Divide's performance box (the December 2026 looks build; docs/design/signed-dec-2026/divide/box/): a survey of the
 * ground, cut into gold plates. The big plate is the score, one plate stands for each part, the pale one holds the result
 * line and the dark key hangs under them. The same plates for a win and a loss. Its words are the component's
 * (src/components/joulz/DivideBox.tsx), which reads its sizes from here.
 */
import type { JoulzBoxFrame } from "./joulzBox.renderer";
import { cutRect, dash, easeOut, linear, radial, span, TAU, type Ctx, type Stops } from "./joulzArt.renderer";

export const DIVIDE_BOX = {
  w: 310,
  h: 324,
  main: { x: 100, y: 0, w: 170, h: 121 },
  /** The five parts in the order they are stored in (divideRev 3: Cuts, Cages, Gold beacons, Time, Lives left). */
  parts: [
    { x: 0, y: 39, w: 98, h: 82 },
    { x: 0, y: 122, w: 110, h: 72 },
    { x: 112, y: 122, w: 118, h: 72 },
    { x: 0, y: 195, w: 106, h: 75 },
    { x: 232, y: 122, w: 77, h: 72 },
  ],
  line: { x: 108, y: 195, w: 201, h: 75 },
  button: { x: 52, y: 271, w: 202, h: 51 },
  ink: "#21170F",
  light: "#FFF1CC",
} as const;

/** The plates for this many parts: five as signed; with fewer, the middle row's two share its width. */
export function divideBoxPlates(count: number): readonly { x: number; y: number; w: number; h: number }[] {
  if (count >= 5) return DIVIDE_BOX.parts;
  const [a, b, c, d] = DIVIDE_BOX.parts;
  return [a, { ...b, w: 153 }, { ...c, x: 155, w: 154 }, d];
}

interface Rect { x: number; y: number; w: number; h: number }

const GOLD: readonly Stops[] = [
  [[0, "#DDBB74"], [0.5, "#EACB88"], [1, "#F3DCA0"]],
  [[0, "#CDA65C"], [0.5, "#B98C42"], [1, "#D3AA5E"]],
  [[0, "#D9AE66"], [0.5, "#E2BA74"], [1, "#F0D08E"]],
  [[0, "#D9B06A"], [0.5, "#E4BE7A"], [1, "#EFCF90"]],
  [[0, "#CE9540"], [0.5, "#D09A46"], [1, "#DEAC5C"]],
];

/** One plate: its thick foot, bright rim, engraved line and the survey's ticks along its top and left. */
function plate(c: Ctx, b: Rect, face: Stops, pitch: number): void {
  const cut = 6;
  cutRect(c, b.x, b.y + 3, b.w, b.h, cut);
  c.fillStyle = linear(c, 0, b.y + b.h - 4, 0, b.y + b.h + 3, [[0, "#A06A2A"], [1, "#6A4014"]]);
  c.fill();
  cutRect(c, b.x, b.y, b.w, b.h - 1, cut);
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#FFF2C8"], [0.5, "#EFCB84"], [1, "#C08A42"]]);
  c.fill();
  cutRect(c, b.x + 1.6, b.y + 1.6, b.w - 3.2, b.h - 5, cut - 0.8);
  c.fillStyle = linear(c, b.x, b.y, b.x + b.w * 0.25, b.y + b.h, face);
  c.fill();
  cutRect(c, b.x + 4.4, b.y + 4.4, b.w - 8.8, b.h - 10.4, cut - 1);
  c.strokeStyle = "rgba(122,78,28,0.62)";
  c.lineWidth = 0.9;
  c.stroke();
  c.strokeStyle = "rgba(255,246,212,0.45)";
  cutRect(c, b.x + 5.4, b.y + 5.4, b.w - 10.8, b.h - 12.4, cut - 1);
  c.stroke();
  // The cut corners at the foot, each scored twice.
  c.strokeStyle = "#FFF0C2";
  c.lineWidth = 1;
  c.beginPath();
  for (const d of [0, 2.4]) {
    c.moveTo(b.x + 1.2 + d, b.y + b.h - 7 + d * 0.2);
    c.lineTo(b.x + 7 + d, b.y + b.h - 2.2);
    c.moveTo(b.x + b.w - 1.2 - d, b.y + b.h - 7 + d * 0.2);
    c.lineTo(b.x + b.w - 7 - d, b.y + b.h - 2.2);
  }
  c.stroke();
  c.strokeStyle = "rgba(112,70,24,0.66)";
  c.lineWidth = 0.8;
  c.beginPath();
  for (let x = b.x + 11; x < b.x + b.w - 8; x += pitch) {
    c.moveTo(x, b.y + 5);
    c.lineTo(x, b.y + 9);
  }
  for (let y = b.y + 17; y < b.y + b.h - 9; y += pitch) {
    c.moveTo(b.x + 5, y);
    c.lineTo(b.x + 8.4, y);
  }
  c.stroke();
}

/** A surveyor's sight. */
function sight(c: Ctx, x: number, y: number): void {
  c.strokeStyle = "#8A5A22";
  c.lineWidth = 1.1;
  c.beginPath();
  c.arc(x, y, 6.8, 0, TAU);
  c.moveTo(x - 10, y);
  c.lineTo(x + 10, y);
  c.moveTo(x, y - 10);
  c.lineTo(x, y + 10);
  c.stroke();
}

/** A plate waiting for its light. */
function shade(c: Ctx, b: Rect, a: number): void {
  if (a <= 0.004) return;
  cutRect(c, b.x - 0.5, b.y - 0.5, b.w + 1, b.h + 4, 6);
  c.fillStyle = `rgba(20,15,10,${(0.84 * a).toFixed(3)})`;
  c.fill();
}

export function paintDivideBox(c: Ctx, f: JoulzBoxFrame): void {
  const B = DIVIDE_BOX;
  const plates = divideBoxPlates(f.parts.length);
  c.save();
  c.globalAlpha = easeOut(f.t / 220);
  // The plates' shadow on the board behind them.
  c.save();
  c.shadowColor = "rgba(0,0,0,0.6)";
  c.shadowBlur = 14;
  c.shadowOffsetY = 5;
  c.fillStyle = "#1A120A";
  for (const b of [B.main, ...plates, B.line, B.button]) {
    cutRect(c, b.x + 1, b.y + 1, b.w - 2, b.h - 1, 6);
    c.fill();
  }
  c.restore();

  // The big plate slides home first; the parts light in the order they are read.
  const lit = (i: number) => easeOut(span(f.t, 260 + i * 120, 520 + i * 120));
  plates.forEach((b, i) => {
    plate(c, b, GOLD[i]!, 10.4);
    const warm = i === 4 ? "rgba(206,92,52," : i === 1 ? "rgba(110,122,70," : null;
    if (warm) {
      cutRect(c, b.x + 1.6, b.y + 1.6, b.w - 3.2, b.h - 5, 5);
      c.fillStyle = radial(c, i === 4 ? b.x + b.w : b.x, b.y, 2, b.w, [[0, `${warm}${i === 4 ? (f.win ? 0 : 0.34) : 0.22})`], [1, `${warm}0)`]]);
      c.fill();
    }
    shade(c, b, 1 - lit(i));
  });

  const M = B.main;
  plate(c, M, [[0, "#D9B873"], [0.5, "#EBCF8E"], [1, "#F6DFA4"]], 9.6);
  c.strokeStyle = "rgba(255,248,220,0.32)";
  c.lineWidth = 0.7;
  c.beginPath();
  for (let x = M.x + 15; x < M.x + M.w - 8; x += 9.6) {
    c.moveTo(x, M.y + 10);
    c.lineTo(x, M.y + M.h - 12);
  }
  for (let y = M.y + 17; y < M.y + M.h - 10; y += 9.6) {
    c.moveTo(M.x + 10, y);
    c.lineTo(M.x + M.w - 9, y);
  }
  c.stroke();
  sight(c, M.x + 14, M.y + 14);
  sight(c, M.x + M.w - 15, M.y + M.h - 17);

  // The result line's plate, riveted at its corners.
  const P = B.line;
  plate(c, P, [[0, "#DCC69A"], [0.5, "#F0E0B8"], [1, "#FBEFCB"]], 10.4);
  c.strokeStyle = "rgba(122,78,28,0.8)";
  c.lineWidth = 1.2;
  dash(c, [4, 3]);
  c.beginPath();
  c.moveTo(P.x + 35, P.y + 16);
  c.lineTo(P.x + P.w - 30, P.y + 16);
  c.moveTo(P.x + 35, P.y + P.h - 20);
  c.lineTo(P.x + P.w - 30, P.y + P.h - 20);
  c.stroke();
  dash(c, []);
  for (const [x, y] of [[17, 14], [P.w - 18, 14], [17, P.h - 18], [P.w - 18, P.h - 18]] as const) {
    c.fillStyle = "#8A5A22";
    c.beginPath();
    c.arc(P.x + x, P.y + y, 3.4, 0, TAU);
    c.fill();
    c.fillStyle = "#FFF6DA";
    c.beginPath();
    c.arc(P.x + x, P.y + y - 0.7, 2.3, 0, TAU);
    c.fill();
  }
  const on = easeOut(f.lit);
  shade(c, P, 0.74 * (1 - on));

  // The key.
  const K = B.button;
  plate(c, K, [[0, "#E9C67E"], [0.5, "#DDB468"], [1, "#C8984A"]], 200);
  cutRect(c, K.x + 10, K.y + 6, K.w - 20, K.h - 15, 8);
  c.fillStyle = "#8A5A22";
  c.fill();
  cutRect(c, K.x + 11, K.y + 7, K.w - 22, K.h - 17, 7.4);
  c.fillStyle = linear(c, 0, K.y + 7, 0, K.y + K.h - 10, [[0, "#1C130C"], [1, "#2A1D12"]]);
  c.fill();
  for (const x of [K.x + 23, K.x + K.w - 24]) {
    c.fillStyle = "#EBCB86";
    c.beginPath();
    c.arc(x, K.y + K.h / 2 - 2, 3.1, 0, TAU);
    c.fill();
  }
  shade(c, K, 0.7 * (1 - on));
  c.restore();
}
