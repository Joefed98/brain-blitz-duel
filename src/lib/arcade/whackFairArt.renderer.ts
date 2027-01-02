/**
 * Bonk's fairground art (whackRev 8's signed look, December 2026): the hats, the gopher, the hedgehog, the burrow and the
 * dusk lawn, drawn in code. Every figure is drawn in "hole units": the origin is the burrow's centre and 130 units is one
 * column of the three-column lawn, so one drawing serves every level. Display only: no sim reads any of it.
 *
 * The heavy drawings (fur, spines, wood grain, grass) are painted once per size into cached sprites (whackFair.renderer.ts).
 */
export type FairCtx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** One column of the three-column lawn, in hole units. */
export const FAIR_UNIT = 130;
/** The burrow's rim and its mouth, in hole units. */
export const FAIR_RIM = { rx: 60, ry: 28.3 } as const;
export const FAIR_MOUTH = { rx: 55, ry: 22.9 } as const;

export type FairHat = "gold" | "red";

/** A small fixed-seed stream for the texture strokes: the same drawing on every phone. */
export function fairNoise(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Stop = readonly [number, string];
function linear(c: FairCtx, x0: number, y0: number, x1: number, y1: number, stops: readonly Stop[]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
function radial(c: FairCtx, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, stops: readonly Stop[]): CanvasGradient {
  const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
function oval(c: FairCtx, x: number, y: number, rx: number, ry: number): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

/* ---------------- the hats ---------------- */

/** The hard hat, sitting where it sits on a risen gopher (its brim's underside at y -45.5). */
function paintHardHat(c: FairCtx): void {
  const dome = () => {
    c.beginPath();
    c.moveTo(-45, -59.5);
    c.bezierCurveTo(-42, -79, -25, -93.5, 0, -93.5);
    c.bezierCurveTo(25, -93.5, 42, -79, 45.5, -59.5);
    c.closePath();
  };
  dome();
  c.fillStyle = radial(c, -20, -78, 2, -14, -72, 66, [[0, "#ffec84"], [0.3, "#ffd43c"], [0.52, "#ffb906"], [0.76, "#e88f00"], [0.94, "#a95900"], [1, "#8a4604"]]);
  c.fill();
  c.strokeStyle = "rgba(104,58,4,0.85)";
  c.lineWidth = 0.9;
  c.stroke();
  c.save();
  dome();
  c.clip();
  // The two pressed seams: the shaded one on the lit side, the lit one on the shaded side.
  c.lineCap = "round";
  const seam = (from: number, bend: number, to: number, colour: string, width: number) => {
    c.beginPath();
    c.moveTo(from, -89.5);
    c.quadraticCurveTo(bend, -79, to, -61.5);
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  };
  seam(-19, -27, -28.5, "rgba(142,96,14,0.5)", 2.6);
  seam(-17.2, -25, -26.4, "rgba(255,243,170,0.35)", 0.9);
  seam(18, 26, 27.6, "rgba(150,82,0,0.42)", 2.6);
  seam(16, 23.6, 25.2, "rgba(255,240,164,0.92)", 1.5);
  c.restore();
  // The raised ridge over the crown.
  c.beginPath();
  c.roundRect(-7.6, -96.6, 15.2, 37, [4, 4, 0, 0]);
  c.fillStyle = linear(c, -7.6, 0, 7.6, 0, [[0, "#dd9d08"], [0.12, "#eebc36"], [0.36, "#ffef8d"], [0.56, "#ffd545"], [0.78, "#f8b106"], [0.92, "#d58600"], [1, "#a95a00"]]);
  c.fill();
  c.strokeStyle = "rgba(130,76,4,0.55)";
  c.lineWidth = 0.6;
  c.stroke();
  // The brim.
  c.beginPath();
  c.moveTo(-47.5, -61.4);
  c.lineTo(47.5, -61.4);
  c.bezierCurveTo(54.4, -61.2, 54.6, -55.6, 48.6, -52.2);
  c.bezierCurveTo(36, -46.4, 17, -45.4, 0, -45.4);
  c.bezierCurveTo(-17, -45.4, -36, -46.4, -48.6, -52.2);
  c.bezierCurveTo(-54.6, -55.6, -54.4, -61.2, -47.5, -61.4);
  c.closePath();
  c.fillStyle = linear(c, 0, -61.6, 0, -45.2, [[0, "#ffe98e"], [0.1, "#ffd848"], [0.3, "#ffc820"], [0.52, "#f5ae0c"], [0.74, "#e59000"], [0.9, "#bd6d04"], [1, "#9c5208"]]);
  c.fill();
  c.strokeStyle = "rgba(112,60,4,0.8)";
  c.lineWidth = 0.8;
  c.stroke();
  c.beginPath();
  c.moveTo(-47, -59.6);
  c.lineTo(20.5, -59.6);
  c.strokeStyle = "#fffbc0";
  c.lineWidth = 1.7;
  c.lineCap = "round";
  c.stroke();
}

/** The red felt hat: a pinched crown, a dark band with a brass buckle and a curled brim (its underside at y -38). */
function paintFeltHat(c: FairCtx): void {
  c.save();
  c.translate(3.4, 0);
  const crown = () => {
    c.beginPath();
    c.moveTo(-39, -50);
    c.lineTo(-33.4, -80);
    c.bezierCurveTo(-32, -87.6, -25, -88.6, -18, -87);
    c.bezierCurveTo(-8, -84.6, 8, -84.6, 18, -87.6);
    c.bezierCurveTo(26, -89.6, 32, -87.8, 33.4, -80);
    c.lineTo(39, -50);
    c.closePath();
  };
  crown();
  c.fillStyle = linear(c, -39, 0, 39, 0, [[0, "#ad1b2a"], [0.2, "#dc2c36"], [0.42, "#ff4b48"], [0.6, "#ea333c"], [0.82, "#c01829"], [1, "#8a0b22"]]);
  c.fill();
  c.strokeStyle = "rgba(92,6,24,0.9)";
  c.lineWidth = 1.1;
  c.stroke();
  // The pinch in the crown.
  c.beginPath();
  c.moveTo(-29.6, -84.4);
  c.bezierCurveTo(-27, -87, -21, -85.8, -16, -84.8);
  c.bezierCurveTo(-6, -82.8, 7, -82.8, 17, -85.4);
  c.bezierCurveTo(23, -87, 28.4, -86.6, 29.4, -84);
  c.bezierCurveTo(26, -80.6, 12, -78, 0, -78);
  c.bezierCurveTo(-12, -78, -26, -80.4, -29.6, -84.4);
  c.closePath();
  c.fillStyle = linear(c, 0, -87, 0, -78, [[0, "#8d0f24"], [1, "#c41c2e"]]);
  c.fill();
  c.strokeStyle = "rgba(255,142,138,0.85)";
  c.lineWidth = 0.9;
  c.stroke();
  // The band and its buckle.
  c.save();
  crown();
  c.clip();
  c.beginPath();
  c.moveTo(-42, -61);
  c.quadraticCurveTo(0, -56.4, 42, -61);
  c.lineTo(42, -46);
  c.lineTo(-42, -46);
  c.closePath();
  c.fillStyle = linear(c, -38, 0, 38, 0, [[0, "#3a1c26"], [0.4, "#2a1622"], [1, "#331322"]]);
  c.fill();
  c.restore();
  c.beginPath();
  c.roundRect(-21.6, -58.6, 9.6, 8.4, 1);
  c.strokeStyle = "#dca75c";
  c.lineWidth = 1.7;
  c.stroke();
  // The curled brim.
  c.beginPath();
  c.moveTo(-57.6, -55.6);
  c.bezierCurveTo(-58, -57.6, -55.6, -58, -53, -56.8);
  c.bezierCurveTo(-36, -50.2, 36, -50.2, 53, -56.8);
  c.bezierCurveTo(55.6, -58, 58, -57.6, 57.6, -55.6);
  c.bezierCurveTo(56, -47.4, 50, -42.4, 42, -40.6);
  c.bezierCurveTo(16, -37.8, -16, -37.8, -42, -40.6);
  c.bezierCurveTo(-50, -42.4, -56, -47.4, -57.6, -55.6);
  c.closePath();
  c.fillStyle = linear(c, 0, -57, 0, -38, [[0, "#f2454c"], [0.3, "#ee3a44"], [0.5, "#d9182f"], [0.78, "#b41129"], [1, "#80091f"]]);
  c.fill();
  c.strokeStyle = "rgba(88,6,22,0.9)";
  c.lineWidth = 1.1;
  c.stroke();
  c.beginPath();
  c.moveTo(-54.6, -55.6);
  c.bezierCurveTo(-36, -49, 36, -49, 54.6, -55.6);
  c.strokeStyle = "rgba(255,146,132,0.85)";
  c.lineWidth = 1.1;
  c.stroke();
  c.restore();
}

export function paintFairHat(c: FairCtx, hat: FairHat): void {
  c.save();
  c.translate(0, 0.8);
  if (hat === "red") paintFeltHat(c);
  else paintHardHat(c);
  c.restore();
}
/** Each hat's drawn box in hole units (x, y, width, height), for a banner or a sprite. */
export const FAIR_HAT_BOX: Readonly<Record<FairHat, readonly [number, number, number, number]>> = {
  gold: [-54, -98, 108, 54],
  red: [-56, -90, 119, 54],
};

/* ---------------- the characters ---------------- */

function fur(c: FairCtx, seed: number, count: number, box: readonly [number, number, number, number], light: string, dark: string): void {
  const next = fairNoise(seed);
  const [x, y, w, h] = box;
  for (const colour of [light, dark]) {
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const px = x + next() * w, py = y + next() * h;
      const lean = ((px - (x + w / 2)) / w) * 1.5 + (next() - 0.5) * 0.35, len = 1.8 + next() * 2.2;
      c.moveTo(px, py);
      c.lineTo(px + Math.sin(lean) * len, py + Math.cos(lean) * len);
    }
    c.strokeStyle = colour;
    c.lineWidth = 0.6;
    c.stroke();
  }
}

function eye(c: FairCtx, x: number, y: number, r: number): void {
  oval(c, x, y, r, r * 1.13);
  c.fillStyle = radial(c, x - r * 0.2, y - r * 0.3, 0, x, y, r * 1.15, [[0, "#2c201c"], [0.6, "#100a09"], [1, "#060303"]]);
  c.fill();
  // The bulb above and a much dimmer reflection from the lawn below.
  oval(c, x + r * 0.44, y + r * 0.48, r * 0.21, r * 0.14);
  c.fillStyle = "#86b8a1";
  c.fill();
  oval(c, x - r * 0.36, y - r * 0.44, r * 0.36, r * 0.36);
  c.fillStyle = "#fffdf2";
  c.fill();
}
function nose(c: FairCtx, x: number, y: number, rx: number, ry: number): void {
  oval(c, x, y, rx, ry);
  c.fillStyle = radial(c, x - rx * 0.3, y - ry * 0.5, 0, x, y, rx, [[0, "#5a3e38"], [0.4, "#2c1613"], [1, "#150908"]]);
  c.fill();
  oval(c, x - rx * 0.24, y - ry * 0.32, rx * 0.26, ry * 0.1);
  c.fillStyle = "rgba(255,226,206,0.62)";
  c.fill();
}

/** The gopher's body and face, hatless; it runs on below the burrow's mouth, so a rising one is only clipped, never cut. */
export function paintFairGopher(c: FairCtx): void {
  const body = () => {
    c.beginPath();
    c.moveTo(-44, 60);
    c.lineTo(-44, -30);
    c.bezierCurveTo(-44, -44, -41, -51, -32, -51.5);
    c.lineTo(32, -51.5);
    c.bezierCurveTo(41, -51, 44, -44, 44, -30);
    c.lineTo(44, 60);
    c.closePath();
  };
  body();
  c.fillStyle = radial(c, -16, -20, 4, -8, -16, 74, [[0, "#bd8650"], [0.36, "#a46f43"], [0.6, "#8f5b36"], [0.82, "#73421f"], [1, "#582c16"]]);
  c.fill();
  c.save();
  body();
  c.clip();
  fur(c, 11, 620, [-46, -62, 92, 104], "rgba(233,186,138,0.26)", "rgba(66,28,8,0.27)");
  c.fillStyle = linear(c, 0, -2, 0, 28, [[0, "rgba(140,66,28,0)"], [1, "rgba(126,58,26,0.72)"]]);
  c.fillRect(-46, -2, 92, 70);
  c.restore();
  // The muzzle, the nose and the two front teeth.
  oval(c, 0, -7, 23, 17.2);
  c.fillStyle = radial(c, -7, -14, 1, 0, -6, 25, [[0, "#f3dcb8"], [0.5, "#e5c293"], [0.85, "#cf9f6a"], [1, "#b98552"]]);
  c.fill();
  eye(c, -18, -29.6, 6.2);
  eye(c, 17.8, -29.6, 6.2);
  nose(c, 0, -16.4, 9, 6.1);
  c.beginPath();
  c.roundRect(-7.3, -6, 14.6, 12, 2.4);
  c.fillStyle = "#6b3a2a";
  c.fill();
  for (const side of [-1, 1]) {
    c.beginPath();
    c.roundRect(side < 0 ? -6.5 : 0.5, -6.6, 6, 11, [1, 1, 2, 2]);
    c.fillStyle = linear(c, 0, -6.6, 0, 4.4, [[0, "#c9b9a6"], [0.35, "#f6eee2"], [1, "#d6c7b6"]]);
    c.fill();
  }
}

/** The shade a hat throws on the brow under it. */
export function paintFairHatShade(c: FairCtx, hat: FairHat): void {
  const y = hat === "red" ? -39 : -46;
  c.beginPath();
  c.moveTo(-44, y + 12);
  c.lineTo(-44, -30);
  c.bezierCurveTo(-44, -44, -41, -51, -32, -51.5);
  c.lineTo(32, -51.5);
  c.bezierCurveTo(41, -51, 44, -44, 44, -30);
  c.lineTo(44, y + 12);
  c.closePath();
  c.fillStyle = linear(c, 0, y, 0, y + 12, [[0, "rgba(38,18,6,0.62)"], [1, "rgba(38,18,6,0)"]]);
  c.fill();
}

/** The two paws holding the rim, drawn once a character is up. */
export function paintFairPaws(c: FairCtx): void {
  for (const side of [-1, 1]) {
    const x = side * 34;
    oval(c, x + 4, 17.5, 10.5, 7);
    c.fillStyle = "rgba(32,14,6,0.42)";
    c.fill();
    const finger = (dx: number, dy: number, rx: number, ry: number) => {
      oval(c, x + dx, 15.4 + dy, rx, ry);
      c.fillStyle = radial(c, x + dx - 1.4, 11 + dy, 0.4, x + dx, 15.4 + dy, 9.4, [[0, "#e8b27a"], [0.45, "#d0935a"], [0.75, "#b0703e"], [1, "#7e4522"]]);
      c.fill();
    };
    finger(-6.6, 0, 4.3, 6.8);
    finger(6.6, 0, 4.3, 6.8);
    finger(0, 0.6, 4.3, 8.6);
  }
}

/** The hedgehog: three rows of quills behind a dark, round-topped body. */
export function paintFairHedgehog(c: FairCtx): void {
  const cx = 0, cy = -20;
  const quills = (count: number, inner: number, outer: number, half: number, from: number, to: number, shift: number, light: string, dark: string) => {
    for (let i = 0; i < count; i++) {
      const a = from + ((i + shift) / (count - 1)) * (to - from);
      const ca = Math.cos(a), sa = Math.sin(a), reach = outer - ((i * 5) % 3) * 1.6;
      const bx = cx + ca * inner, by = cy + sa * inner, tx = cx + ca * reach, ty = cy + sa * reach;
      c.beginPath();
      c.moveTo(bx - sa * half, by + ca * half);
      c.lineTo(tx, ty);
      c.lineTo(bx + sa * half, by - ca * half);
      c.closePath();
      c.fillStyle = linear(c, bx, by, tx, ty, [[0, dark], [0.24, dark], [0.6, light], [1, "#e6b27e"]]);
      c.fill();
      c.strokeStyle = "rgba(44,20,16,0.95)";
      c.lineWidth = 0.7;
      c.stroke();
    }
  };
  const FROM = Math.PI * 0.95, TO = Math.PI * 2.05;
  quills(23, 42, 63, 6.1, FROM, TO, 0, "#d39a6a", "#7d4c39");
  quills(23, 37, 57, 5.9, FROM, TO, 0.5, "#d39a6a", "#75453a");
  quills(22, 32, 51, 5.6, FROM, TO, 0, "#cf9665", "#6a3c34");
  quills(22, 28, 45, 5.2, FROM, TO, 0.5, "#c78e60", "#56322e");
  const body = () => {
    c.beginPath();
    c.moveTo(-38, 60);
    c.lineTo(-38, -20);
    c.bezierCurveTo(-38, -43, -22, -55, 0, -55);
    c.bezierCurveTo(22, -55, 38, -43, 38, -20);
    c.lineTo(38, 60);
    c.closePath();
  };
  body();
  c.fillStyle = radial(c, -27, -21, 2, -20, -18, 72, [[0, "#b08250"], [0.2, "#9d7049"], [0.4, "#7f563c"], [0.6, "#624133"], [0.78, "#46302c"], [1, "#372628"]]);
  c.fill();
  c.save();
  body();
  c.clip();
  c.fillStyle = linear(c, 0, -56, 0, -36, [[0, "rgba(58,36,34,0.7)"], [1, "rgba(92,56,40,0)"]]);
  c.fillRect(-40, -56, 80, 20);
  fur(c, 23, 520, [-40, -34, 80, 76], "rgba(236,190,140,0.24)", "rgba(28,12,10,0.24)");
  c.restore();
  for (const side of [-1, 1]) {
    oval(c, side * 25.8, -35.6, 7.6, 8.8);
    c.fillStyle = "#5d3524";
    c.fill();
    oval(c, side * 25.8, -35.8, 5.2, 6.1);
    c.fillStyle = linear(c, 0, -42, 0, -30, [[0, "#d99069"], [1, "#d08a64"]]);
    c.fill();
  }
  eye(c, -15.8, -20.6, 5.6);
  eye(c, 15.2, -20.6, 5.6);
  oval(c, 0, 0.2, 20, 12.6);
  c.fillStyle = radial(c, -5, -4, 1, 0, 1, 21, [[0, "#ffe9c6"], [0.5, "#efcb9b"], [0.86, "#d8a873"], [1, "#bf8a58"]]);
  c.fill();
  nose(c, 0, -8.8, 10.2, 8.3);
}

/** The crown the last gopher wears, on the same head line as a hat. */
export function paintFairCrown(c: FairCtx): void {
  c.beginPath();
  c.moveTo(-40.5, -67);
  c.lineTo(-45.2, -98.6);
  c.lineTo(-22.2, -80.6);
  c.lineTo(0, -108.4);
  c.lineTo(22.2, -80.6);
  c.lineTo(45.2, -98.6);
  c.lineTo(40.5, -67);
  c.closePath();
  c.fillStyle = linear(c, -45, 0, 45, 0, [[0, "#c4852f"], [0.1, "#cf9238"], [0.27, "#ffe57e"], [0.5, "#ffab1c"], [0.73, "#fff3a4"], [0.92, "#c8913a"], [1, "#b67a2a"]]);
  c.fill();
  c.strokeStyle = "#ffd986";
  c.lineWidth = 2;
  c.lineJoin = "round";
  c.stroke();
  oval(c, 0, -76, 6, 8);
  c.fillStyle = radial(c, -2, -79, 0.5, 0, -76, 8.4, [[0, "#d8324a"], [0.5, "#b8142a"], [1, "#8d0a1e"]]);
  c.fill();
  c.beginPath();
  c.roundRect(-42.2, -67, 84.4, 14, 3);
  c.fillStyle = linear(c, 0, -67, 0, -53, [[0, "#fff3a2"], [0.3, "#ffd348"], [0.62, "#f3ab20"], [1, "#b06a22"]]);
  c.fill();
}
/** Where a crown sits on the gopher's head: the hat line's own 7 units lower. */
export const FAIR_CROWN_DROP = 5;

/* ---------------- the burrow ---------------- */

/** The burrow's shadow on the grass, its wooden rim and its dark mouth. `seed` varies the grain and the tufts. */
export function paintFairBurrow(c: FairCtx, seed: number): void {
  const { rx, ry } = FAIR_RIM, m = FAIR_MOUTH;
  c.save();
  c.translate(4, 8);
  c.scale(1, 38.5 / 65);
  c.fillStyle = radial(c, 0, 0, 0, 0, 0, 65, [[0, "rgba(4,22,16,0.96)"], [0.8, "rgba(4,22,16,0.92)"], [0.9, "rgba(4,22,16,0.62)"], [0.98, "rgba(4,22,16,0.22)"], [1, "rgba(4,22,16,0)"]]);
  oval(c, 0, 0, 65, 65);
  c.fill();
  c.restore();
  // The rim's underside, then the rim.
  oval(c, 0, 2.6, rx, ry);
  c.fillStyle = "#2b1a13";
  c.fill();
  oval(c, 0, 0, rx, ry);
  c.fillStyle = linear(c, 0, -ry, 0, ry, [[0, "#b98a58"], [0.25, "#a0703f"], [0.55, "#8a5a35"], [0.8, "#9a663b"], [1, "#a87845"]]);
  c.fill();
  const next = fairNoise(seed * 97 + 5);
  for (const [colour, count] of [["rgba(74,38,16,0.5)", 74], ["rgba(236,188,128,0.34)", 46]] as const) {
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const a = next() * Math.PI * 2, p = next() * 0.55, q = p + 0.2 + next() * 0.45, lean = (next() - 0.5) * 0.05;
      const at = (k: number, angle: number) => [Math.cos(angle) * (m.rx + (rx - m.rx) * k), Math.sin(angle) * (m.ry + (ry - m.ry) * k)] as const;
      const [x0, y0] = at(p, a), [x1, y1] = at(Math.min(1, q), a + lean);
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
    }
    c.strokeStyle = colour;
    c.lineWidth = 0.8;
    c.stroke();
  }
  // Light catches the back edge of the cut earth and the inside of the near rim.
  c.beginPath();
  c.ellipse(0, 0, rx - 1, ry - 1, 0, Math.PI * 1.09, Math.PI * 1.7);
  c.moveTo(m.rx + 1, 0);
  c.ellipse(0, 0, m.rx + 1, m.ry + 1, 0, 0, Math.PI * 0.56);
  c.lineWidth = 1.65;
  c.strokeStyle = "rgba(255,209,139,0.64)";
  c.stroke();
  // The mouth: the dark, then the far wall's lip of earth above it. Paths, not clips, so its edge is smooth at any scale.
  c.save();
  c.scale(1, m.ry / m.rx);
  c.beginPath();
  c.arc(0, 0, m.rx, 0, Math.PI * 2);
  c.fillStyle = radial(c, -8, 10, 0, 0, 12, 62, [[0, "#070707"], [0.5, "#0c0a0a"], [0.85, "#1a120e"], [1, "#251813"]]);
  c.fill();
  c.restore();
  const drop = 6.4, meet = Math.asin(drop / 2 / m.ry);
  c.beginPath();
  c.ellipse(0, 0, m.rx, m.ry, 0, Math.PI - meet, meet);
  c.ellipse(0, drop, m.rx, m.ry, 0, -meet, Math.PI + meet, true);
  c.closePath();
  c.fillStyle = linear(c, 0, -m.ry, 0, -m.ry + 8, [[0, "#45241a"], [1, "#371d14"]]);
  c.fill();
  // Tufts of grass at the rim's foot.
  const tuft = (x: number, y: number, k: number) => {
    c.beginPath();
    for (const [dx, dy] of [[-3.4, -5.6], [-1, -7.8], [2.8, -5.2]] as const) {
      c.moveTo(x, y);
      c.quadraticCurveTo(x + dx * 0.35 * k, y + dy * 0.6 * k, x + dx * k, y + dy * k);
    }
    c.strokeStyle = "#4d7a42";
    c.lineWidth = 1.1;
    c.lineCap = "round";
    c.stroke();
  };
  tuft(-54 + next() * 2, 24 + next(), 0.9);
  tuft(-44 + next() * 3, 30.6 + next(), 1);
  tuft(43 + next() * 3, 31 + next(), 1);
  tuft(53 + next() * 2, 24.6 + next(), 0.95);
}
/** The burrow's drawn box in hole units. */
export const FAIR_BURROW_BOX: readonly [number, number, number, number] = [-64, -34, 136, 84];

/* ---------------- the lawn ---------------- */

/** The height of the dusk sky and hedge above the grass, in px at a 390 px screen. */
export const FAIR_SKY = 59;

/** The bulbs of the string over the hedge: x, y in px from the lawn's top left. */
export function fairBulbs(width: number, step = 27, first = 8, drop = 0): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let x = first; x < width + 12; x += step) out.push({ x, y: 10.5 + drop + 14.6 * Math.cos(((x - 146) * Math.PI) / 268) + 1.4 * Math.max(0, 1 - x / 120) });
  return out;
}

/**
 * The hedge, read off the signed picture, px at a 390 px screen: each bush's middle and its top. The faint bushes stand behind,
 * the dense ones overlap into the dark mass in front. It runs on mirrored past 390 px.
 */
const HEDGE_BACK = [
  [3, 30], [20, 38], [31, 42], [46, 35], [54, 40], [68, 38], [81, 30], [92, 35], [104, 28], [108, 30], [123, 23], [134, 22], [148, 27], [174, 29], [190, 31], [200, 31], [215, 36], [231, 33], [249, 32],
  [262, 29], [278, 33], [292, 23], [302, 23], [313, 22], [325, 33], [333, 28], [346, 30], [357, 30], [364, 30], [372, 32], [389, 47],
] as const;
const HEDGE_FRONT = [
  [2, 43], [10, 43], [16, 45], [24, 46], [32, 47], [41, 44], [47, 45], [56, 45], [76, 41], [82, 36], [90, 36], [97, 36], [104, 32], [112, 30], [119, 28], [126, 26], [133, 26], [140, 27], [148, 30], [155, 36],
  [168, 38], [176, 35], [184, 36], [192, 34], [200, 31], [208, 35], [216, 38], [223, 41], [230, 42], [243, 48], [250, 44], [257, 38], [264, 34], [271, 36], [279, 36], [286, 33], [292, 28], [299, 27], [306, 31],
  [321, 41], [328, 38], [335, 34], [342, 33], [349, 34], [356, 32], [364, 33], [371, 35], [376, 40],
] as const;
/** The hedge's bushes across `w` px. */
function hedge(c: FairCtx, w: number, bushes: readonly (readonly [number, number])[], half: number, alpha: number): void {
  c.fillStyle = `rgba(18,39,35,${alpha})`;
  for (let from = 0, turn = 0; from < w; from += 390, turn ^= 1)
    for (const [at, top] of bushes) {
      const x = from + (turn ? 390 - at : at);
      if (x > w + half) continue;
      c.beginPath();
      c.ellipse(x, FAIR_SKY + 0.5, half, FAIR_SKY + 0.5 - top, 0, Math.PI, Math.PI * 2);
      c.fill();
    }
}

/** The dusk sky, the string lights, the hedge and the mown lawn, without the burrows. */
export function paintFairGround(c: FairCtx, w: number, h: number): void {
  const sky = FAIR_SKY;
  c.fillStyle = linear(c, 0, 0, 0, sky, [[0, "#1d2a3e"], [0.18, "#34384c"], [0.3, "#474254"], [0.41, "#574c5f"], [0.51, "#6d5966"], [0.61, "#8d6a67"], [0.71, "#ad7b68"], [0.81, "#cd8c69"], [1, "#cd8c69"]]);
  c.fillRect(0, 0, w, sky + 1);
  for (const { x, y } of fairBulbs(w)) {
    c.fillStyle = radial(c, x, y, 0, x, y, 18, [[0, "rgba(255,206,98,0.58)"], [0.35, "rgba(255,200,92,0.27)"], [0.7, "rgba(255,200,92,0.08)"], [1, "rgba(255,200,92,0)"]]);
    c.fillRect(x - 18, y - 18, 36, 36);
  }
  // The hedge, with the bulbs' light still on the bushes behind.
  hedge(c, w, HEDGE_BACK, 11, 0.62);
  hedge(c, w, HEDGE_FRONT, 9.5, 0.66);
  for (const { x, y } of fairBulbs(w)) {
    if (y < 19) continue;
    c.fillStyle = radial(c, x, y, 0, x, y, 17, [[0, "rgba(190,160,60,0.32)"], [0.5, "rgba(150,140,50,0.2)"], [1, "rgba(120,120,40,0)"]]);
    c.fillRect(x - 17, y - 17, 34, 34);
  }
  for (const { x, y } of fairBulbs(w)) {
    oval(c, x, y, 2.9, 2.9);
    c.fillStyle = "#ffe9a6";
    c.fill();
  }
  // The grass: lit in the middle, darker to the sides and the foot.
  const g = h - sky;
  c.fillStyle = linear(c, 0, sky, 0, h, [[0, "#213f30"], [0.09, "#2f573e"], [0.28, "#457954"], [0.37, "#3e7351"], [0.46, "#386f50"], [0.64, "#336b4d"], [0.82, "#2b6147"], [1, "#21503e"]]);
  c.fillRect(0, sky, w, g);
  // The mower's slanted stripes.
  c.save();
  c.beginPath();
  c.rect(0, sky, w, g);
  c.clip();
  const lean = g * 0.46;
  for (let x = 73; x < w + lean + 40; x += 88) {
    c.beginPath();
    c.moveTo(x - 17, sky);
    c.lineTo(x + 17, sky);
    c.lineTo(x + 1 - lean, h);
    c.lineTo(x - 1 - lean, h);
    c.closePath();
    c.fillStyle = "rgba(10,60,54,0.075)";
    c.fill();
  }
  // Blades, flecks and shadows.
  const next = fairNoise(41);
  const count = Math.round((w * g) / 58);
  for (const [colour, share, width] of [["rgba(183,202,119,0.28)", 1, 0.8], ["rgba(4,32,26,0.29)", 1, 0.9], ["rgba(120,176,120,0.13)", 1.2, 0.9]] as const) {
    c.beginPath();
    for (let i = 0; i < count * share; i++) {
      const x = next() * w, y = sky + next() * g, len = 1.2 + next() * 2;
      c.moveTo(x, y);
      c.lineTo(x + len * 0.75, y - len * 0.7);
    }
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  }
  c.restore();
  c.fillStyle = linear(c, 0, 0, w, 0, [[0, "rgba(6,24,26,0.5)"], [0.16, "rgba(6,24,26,0.25)"], [0.36, "rgba(6,24,26,0)"], [0.66, "rgba(6,24,26,0)"], [0.86, "rgba(6,24,26,0.16)"], [1, "rgba(6,24,26,0.36)"]]);
  c.fillRect(0, sky, w, g);
}

/* ---------------- the mallet of the loss ---------------- */

/** The wooden mallet, head level, its handle hanging from (0, 0) at the head's centre; about 88 units across the head. */
export function paintFairMallet(c: FairCtx): void {
  c.beginPath();
  c.roundRect(-9.4, 18, 18.8, 90, 7);
  c.fillStyle = linear(c, -9.4, 0, 9.4, 0, [[0, "#8a4524"], [0.42, "#d08648"], [0.7, "#b0683a"], [1, "#6d3218"]]);
  c.fill();
  c.beginPath();
  c.roundRect(-44, -24, 88, 48, 6);
  c.fillStyle = linear(c, 0, -24, 0, 24, [[0, "#cf7f42"], [0.35, "#b5602f"], [0.7, "#93411f"], [1, "#74301a"]]);
  c.fill();
  for (const side of [-1, 1]) {
    c.beginPath();
    c.roundRect(side < 0 ? -50 : 36, -28, 14, 56, 5);
    c.fillStyle = linear(c, 0, -28, 0, 28, [[0, "#f2d7a0"], [0.3, "#dcae6a"], [0.7, "#bd8142"], [1, "#935a2a"]]);
    c.fill();
  }
}
