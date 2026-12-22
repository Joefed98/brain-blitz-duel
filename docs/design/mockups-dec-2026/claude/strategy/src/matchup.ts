/** Gemstone's proposed play screen: the board edge to edge, two refills a column above it, the goals and the treasure ledge under it. */
import deal from "./data/matchup.json";
import type { MockModule } from "./games";
import {
  arts,
  beam,
  clamp,
  glint,
  glow,
  img,
  offscreen,
  rgba,
  rng,
  rr,
  shadow,
  smooth,
  text,
  vgrad,
  type Ctx,
} from "./kit";

const GEM: Record<number, string> = {
  0: "gold",
  1: "red",
  2: "blue",
  3: "green",
  4: "purple",
  5: "pink",
  9: "cyan",
};
const HUE: Record<number, string> = {
  0: "#FFB52E",
  1: "#FF3A48",
  2: "#3D86FF",
  3: "#22E07A",
  4: "#A25CFF",
  5: "#FF5CCB",
  9: "#2FE9EE",
};
const ORDER = [0, 1, 2, 3, 4, 5, 9];
const BOMB = 6,
  CROSS = 7,
  STAR = 8,
  JACK = 10,
  CHEST = 20,
  STONE = 21;
const NAMES = [
  ...Object.values(GEM).flatMap((g) => [`gem-${g}`, `gem-${g}-lit`, `gem-${g}-dim`] as const),
  "chest",
  "chest-open",
  "stone",
  "set-bomb",
  "set-cross",
  "set-star",
  "set-jackpot",
  "vault-390-dim",
  "vault-390-lit",
  "vault-375-dim",
  "vault-375-lit",
] as const;

interface Board {
  cells: number[];
  ice: number[];
  goal: number[];
  chests: number;
  q: number[][];
  refills: number[];
}

function boardFor(frame: string): Board {
  const { start, mid, late } = deal;
  if (frame === "start") return structuredClone(start);
  if (frame === "mid") {
    // The deal's own swap at 35 s: the gold gems next in columns 3, 4 and 5 fall in together and line up.
    const b = structuredClone(mid);
    b.cells.splice(0, 7, 2, 9, 0, 0, 0, 9, 1);
    b.cells[29] = BOMB;
    b.cells[18] = STAR;
    b.cells[32] = CROSS;
    b.cells[9] = JACK + 5;
    b.cells[23] = 3;
    b.cells[30] = 1;
    b.goal = [7, 18, 0, 8, 8, 20, 0];
    b.chests = 2;
    return b;
  }
  const b = structuredClone(late);
  b.q = b.next ?? b.q;
  b.refills = [];
  if (frame.startsWith("win")) {
    b.cells = b.cells.map((v) => (v === CHEST ? 5 : v));
    b.cells[44] = 2;
    b.cells[45] = BOMB;
    b.cells[36] = CROSS;
    b.cells[25] = STAR;
    b.cells[16] = JACK + 2;
    b.cells[33] = 3;
    b.ice = b.ice.map(() => 0);
    b.goal = [0, 0, 0, 0, 0, 0, 0];
    b.chests = 6;
  } else {
    b.cells = b.cells.map((v) => (v === CHEST ? 4 : v));
    b.cells[38] = CHEST;
    b.ice[38] = 0;
    b.goal = [0, 6, 0, 0, 0, 9, 0];
    b.chests = 4;
  }
  return b;
}

export const draw: MockModule["draw"] = async ({ ctx: c, w, h, ratio, frame }) => {
  const A = await arts(NAMES);
  const b = boardFor(frame);
  const tall = h > 700;
  const cell = (w - 12) / 7,
    bx = 6;
  const pitch = tall ? 40 : 28,
    top = pitch * 2 + (tall ? 12 : 9);
  const by = top + 6,
    bh = cell * 8,
    foot = by + bh + 6;
  const V = tall ? 264 : 123,
    vy = h - V;
  const X = (col: number) => bx + (col + 0.5) * cell,
    Y = (row: number) => by + (row + 0.5) * cell;
  const k = Number(frame.split("-")[1] ?? 0),
    win = frame.startsWith("win"),
    loss = frame.startsWith("loss");
  const r = rng(12);

  // The room behind: violet stone, lit from above.
  c.fillStyle = vgrad(c, 0, h, "#3B2170", "#24124A", "#1A0C38");
  c.fillRect(0, 0, w, h);

  // The refill chutes: one recess a column, the next gem lowest.
  c.fillStyle = vgrad(c, 0, top, "#4A2C86", "#2C1758");
  c.fillRect(0, 0, w, top + 8);
  for (let col = 0; col < 7; col++) {
    const x = bx + col * cell + 3,
      cw = cell - 6;
    c.fillStyle = vgrad(c, 0, top, "#120726", "#241044");
    rr(c, x, -14, cw, top + 22, 9);
    c.fill();
    c.strokeStyle = "rgba(190,150,255,0.30)";
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = "rgba(255,255,255,0.05)";
    rr(c, x + 3, -14, 4, top + 18, 3);
    c.fill();
  }
  const won = new Set(b.refills);
  for (let col = 0; col < 7; col++)
    for (let p = 0; p < 2; p++) {
      const kind = b.q[col]![p]!,
        y = top - pitch * (p + 0.5) - (tall ? 3 : 2),
        d = pitch - (tall ? 5 : 3) - p * 2;
      const lit = won.has(col * 10 + p);
      if (lit) glow(c, X(col), y, d * 0.95, HUE[kind]!, 0.75);
      if (kind === STONE) img(c, A.stone, X(col), y, d);
      else
        img(
          c,
          A[`gem-${GEM[kind]!}${lit ? "-lit" : ""}` as "gem-red"]!,
          X(col),
          y,
          d,
          undefined,
          0,
          loss && k === 3 ? 0.55 : p ? 0.86 : 1,
        );
      if (lit) tick(c, X(col) + d * 0.36, y + d * 0.32, tall ? 8 : 7);
    }

  // The board: a deep gilt frame, velvet cells.
  shadow(c, "rgba(5,0,20,0.7)", 14, 5, () => {
    c.fillStyle = "#2A1206";
    rr(c, 0.5, by - 6, w - 1, bh + 12, 9);
    c.fill();
  });
  gilt(c, 0.5, by - 6, w - 1, bh + 12, 9, 5.5);
  c.save();
  rr(c, bx, by, w - 12, bh, 5);
  c.clip();
  c.fillStyle = "#150A2C";
  c.fillRect(bx, by, w - 12, bh);
  for (let i = 0; i < 56; i++) {
    const col = i % 7,
      row = Math.floor(i / 7),
      x = bx + col * cell,
      y = by + row * cell;
    c.fillStyle =
      (col + row) % 2
        ? vgrad(c, y, y + cell, "#2E1A58", "#3A2369")
        : vgrad(c, y, y + cell, "#25144A", "#301C5A");
    rr(c, x + 0.75, y + 0.75, cell - 1.5, cell - 1.5, 6);
    c.fill();
    c.strokeStyle = "rgba(8,2,24,0.75)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x + 6, y + 1.4);
    c.lineTo(x + cell - 6, y + 1.4);
    c.stroke();
    c.strokeStyle = "rgba(200,165,255,0.16)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 6, y + cell - 1.2);
    c.lineTo(x + cell - 6, y + cell - 1.2);
    c.stroke();
  }
  // How lit a row is: the win's light climbs from the foot, the loss's dark comes down from the top.
  const litRow = (row: number) =>
    win ? (k === 1 ? smooth((row - 5.6) / 1.6) : k === 2 ? smooth((row - 2.2) / 1.6) : 1) : 0;
  const darkRow = (row: number) =>
    loss
      ? k === 1
        ? 1 - smooth((row - 1.2) / 1.6)
        : k === 2
          ? 1 - smooth((row - 4.4) / 1.6)
          : 1
      : 0;
  if (win) {
    const sweep = k === 1 ? by + cell * 6.2 : k === 2 ? by + cell * 2.9 : -999;
    c.save();
    c.globalCompositeOperation = "lighter";
    const y0 = Math.max(by - 1, sweep - cell),
      all = by + bh - y0,
      lg = c.createLinearGradient(0, y0, 0, by + bh);
    lg.addColorStop(0, k === 3 ? "rgba(255,196,96,0.20)" : "rgba(255,206,110,0)");
    lg.addColorStop(Math.min(0.9, (cell * 1.1) / all), "rgba(255,214,130,0.36)");
    lg.addColorStop(1, "rgba(255,184,80,0.24)");
    c.fillStyle = lg;
    c.fillRect(bx, y0, w, all);
    c.restore();
  }
  // Under-gem light and shadow first, so no gem's shadow falls on a neighbour.
  for (let i = 0; i < 56; i++) {
    const col = i % 7,
      row = Math.floor(i / 7),
      kind = b.cells[i]!,
      lit = litRow(row);
    c.fillStyle = "rgba(6,0,20,0.42)";
    c.beginPath();
    c.ellipse(X(col), Y(row) + cell * 0.36, cell * 0.34, cell * 0.12, 0, 0, Math.PI * 2);
    c.fill();
    if (lit > 0.05 && HUE[kind % 10])
      glow(
        c,
        X(col),
        Y(row),
        cell * 0.8,
        HUE[kind >= JACK && kind < 20 ? kind - JACK : kind] ?? "#FFD98A",
        (k === 3 ? 0.95 : 0.7) * lit,
      );
  }
  const drop = frame === "mid";
  if (drop)
    for (const col of [2, 3, 4]) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.fillStyle = vgrad(c, by, by + cell * 0.8, "rgba(255,190,60,0.0)", "rgba(255,190,60,0.55)");
      c.fillRect(X(col) - cell * 0.38, by, cell * 0.76, cell * 0.7);
      c.restore();
      glow(c, X(col), Y(0), cell * 0.85, HUE[0]!, 0.75);
    }
  const g = cell - (tall ? 4.5 : 4);
  for (let i = 0; i < 56; i++) {
    const col = i % 7,
      row = Math.floor(i / 7),
      kind = b.cells[i]!,
      x = X(col),
      y = Y(row),
      lit = litRow(row),
      dark = darkRow(row);
    const gem = (name: string, size: number) => {
      const on = drop && row === 0 && col >= 2 && col <= 4 ? 1 : lit;
      img(c, A[`gem-${name}` as "gem-red"]!, x, y, size);
      if (on > 0) img(c, A[`gem-${name}-lit` as "gem-red"]!, x, y, size, undefined, 0, on);
      if (on > 0 && win) {
        c.save();
        c.globalCompositeOperation = "lighter";
        img(c, A[`gem-${name}-lit` as "gem-red"]!, x, y, size, undefined, 0, 0.22 * on);
        c.restore();
      }
      if (dark > 0) img(c, A[`gem-${name}-dim` as "gem-red"]!, x, y, size, undefined, 0, dark);
    };
    if (kind === CHEST) {
      if (loss) glow(c, x, y, cell * 1.5, "#FFB84A", 0.62);
      img(c, A.chest, x, y - 1, cell * 1.02);
      if (loss) {
        c.save();
        c.globalCompositeOperation = "lighter";
        img(c, A.chest, x, y - 1, cell * 1.02, undefined, 0, 0.3);
        c.restore();
      }
    } else if (kind === STONE) {
      img(c, A.stone, x, y, g + 1);
      if (dark > 0) {
        c.save();
        c.globalAlpha = 0.4 * dark;
        c.fillStyle = "#0C0520";
        rr(c, x - g / 2 + 4, y - g / 2 + 4, g - 8, g - 8, 9);
        c.fill();
        c.restore();
      }
    } else if (kind >= JACK && kind < 20) {
      gem(GEM[kind - JACK]!, g * 0.74);
      jewel(c, A["set-jackpot"], x, y, g * 1.06, dark, lit);
    } else if (kind === BOMB || kind === CROSS || kind === STAR)
      special(c, A, kind, x, y, g, dark, lit);
    else gem(GEM[kind]!, g);
    if (b.ice[i]) ice(c, x, y, cell - 3, b.ice[i]!, i, loss ? dark * 0.45 : 0);
  }
  if (win && k >= 2) chain(c, X, Y, cell, by, bh, w, k);
  c.restore();
  if (drop) for (const col of [2, 3, 4]) glint(c, X(col) - cell * 0.2, Y(0) - cell * 0.24, 9, 0.9);

  // The ledge: a lamp and a niche for each of the six chests.
  const dim = A[tall ? "vault-390-dim" : "vault-375-dim"],
    bright = A[tall ? "vault-390-lit" : "vault-375-lit"];
  c.save();
  c.beginPath();
  c.rect(0, foot - 3, w, h);
  c.clip();
  c.drawImage(dim, 0, vy, w, V);
  const homes = win ? 6 : b.chests,
    np = w / 6,
    floor = h - (tall ? 24 : 17);
  for (let n = 0; n < homes; n++) {
    if (win && k === 1 && n === 5) continue;
    const [e, m] = offscreen(np + 24, V, ratio),
      g = m.createLinearGradient(0, 0, np + 24, 0),
      f = 14 / (np + 24);
    m.drawImage(bright, 12 - n * np, 0, w, V);
    m.globalCompositeOperation = "destination-in";
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(f, "#000");
    g.addColorStop(1 - f, "#000");
    g.addColorStop(1, "rgba(0,0,0,0)");
    m.fillStyle = g;
    m.fillRect(0, 0, np + 24, V);
    const nt = tall ? 142 : 54,
      iw = tall ? 51 : 50;
    m.globalCompositeOperation = "source-atop";
    m.fillStyle = "rgba(255,160,40,0.40)";
    m.beginPath();
    m.roundRect(12 + (np - iw) / 2, V - nt + 5, iw, nt, [iw * 0.46, iw * 0.46, 0, 0]);
    m.fill();
    m.globalCompositeOperation = "destination-in";
    m.fillStyle = vgrad(m, V - nt - 26, V - nt - 4, "rgba(0,0,0,0)", "#000");
    m.fillRect(0, 0, np + 24, V);
    c.drawImage(e, n * np - 12, vy, np + 24, V);
    glow(c, (n + 0.5) * np, floor - (tall ? 60 : 22), tall ? 62 : 38, "#FFA63D", 0.34);
    img(c, A.chest, (n + 0.5) * np, floor - (tall ? 20 : 14), tall ? 56 : 38);
  }
  const shade = c.createLinearGradient(0, foot - 3, 0, foot + 14);
  shade.addColorStop(0, "rgba(8,2,26,0.75)");
  shade.addColorStop(1, "rgba(8,2,26,0)");
  c.fillStyle = shade;
  c.fillRect(0, foot - 3, w, 17);
  c.restore();

  // The goals: the gem and how many are left; a finished one burns bright in a gold ring.
  const gy = foot + (vy + V - (tall ? 142 + 13 : 54 + 13) - foot) / 2 + 1,
    gw = (w - 8) / 7,
    gs = tall ? 32 : 28;
  ORDER.forEach((kind, n) => {
    const x = 4 + gw * (n + 0.5),
      left = b.goal[n]!,
      short = loss && left > 0;
    if (left === 0) {
      glow(c, x, gy, gs * 0.95, HUE[kind]!, 0.62);
      c.strokeStyle = "#FFD27A";
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(x, gy, gs * 0.6, 0, Math.PI * 2);
      c.stroke();
      img(c, A[`gem-${GEM[kind]!}-lit` as "gem-red"]!, x, gy, gs * 0.9);
    } else {
      if (short) glow(c, x, gy, gs * 1.5, "#FFFFFF", 0.4);
      const s = String(left),
        size = tall ? 17 : 15;
      c.font = `800 ${size}px Archivo`;
      const tw = c.measureText(s).width,
        all = gs * 0.86 + 3 + tw,
        x0 = x - all / 2;
      img(
        c,
        A[`gem-${GEM[kind]!}${short ? "-lit" : ""}` as "gem-red"]!,
        x0 + gs * 0.43,
        gy,
        gs * 0.86,
      );
      text(c, s, x0 + gs * 0.86 + 3, gy + size * 0.36, size, "#FFFFFF", "left");
    }
  });

  if (win) {
    // The last chest: down onto the ledge, open, and shining.
    const cx = w / 2,
      size = [0, 82, 168, 178][k]! * (tall ? 1 : 0.66),
      base = h - (tall ? 8 : 3);
    if (k === 1) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.filter = "blur(10px)";
      c.fillStyle = vgrad(c, foot - 90, base - 30, "rgba(255,190,90,0)", "rgba(255,200,110,0.85)");
      c.beginPath();
      c.moveTo(cx - size * 0.1, foot - 90);
      c.lineTo(cx + size * 0.1, foot - 90);
      c.lineTo(cx + size * 0.34, base - 34);
      c.lineTo(cx - size * 0.34, base - 34);
      c.fill();
      c.restore();
      glow(c, cx, base - 14, 120, "#FFB03A", 0.85);
      for (let n = 0; n < 16; n++) {
        const a = Math.PI + (n / 15) * Math.PI,
          d = 48 + r() * 26;
        glow(
          c,
          cx + Math.cos(a) * d,
          base - 8 + Math.sin(a) * d * 0.28,
          13 + r() * 8,
          "#D9B8FF",
          0.5,
        );
      }
      img(c, A.chest, cx, base - size * 0.42, size);
      beam(
        c,
        cx - size * 0.36,
        base - size * 0.52,
        cx + size * 0.36,
        base - size * 0.56,
        3.4,
        "#FFC24A",
        1,
      );
    } else {
      const oy = base - size * 0.5;
      rays(c, cx, oy - 4, k === 2 ? h * 0.78 : h * 0.6, k === 2 ? 0.55 : 0.36);
      glow(c, cx, oy, size * 1.25, "#FFB53A", 0.9);
      img(c, A["chest-open"], cx, oy, size);
      glow(c, cx, oy + 2, size * 0.5, "#FFE2A0", 0.55);
      for (let q = 0; q < 7; q++)
        glint(
          c,
          cx + (r() - 0.5) * size * 1.1,
          oy + (r() - 0.6) * size * 0.6,
          8 + r() * 9,
          0.95,
          "#FFE9B0",
        );
    }
  }

  return {
    play: [Math.round(w - 12), Math.round(bh)],
    extra: `gems ${g.toFixed(0)} px in ${cell.toFixed(0)} px cells; everything above and below the board ${Math.round(top + 6 + (tall ? 46 : 43))} px, then the treasure ledge`,
  };
};

function tick(c: Ctx, x: number, y: number, r: number): void {
  shadow(c, "rgba(0,0,0,0.6)", 3, 1, () => {
    c.fillStyle = "#12E6B4";
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  });
  c.strokeStyle = "#04231C";
  c.lineWidth = r * 0.34;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(x - r * 0.45, y + r * 0.02);
  c.lineTo(x - r * 0.1, y + r * 0.38);
  c.lineTo(x + r * 0.48, y - r * 0.36);
  c.stroke();
}

/** A turned gilt moulding: dark outer lip, bright crown, dark inner lip. */
function gilt(c: Ctx, x: number, y: number, w: number, h: number, r: number, t: number): void {
  const g = c.createLinearGradient(x, y, x + w * 0.5, y + h);
  for (const [p, s] of [
    [0, "#FFE9A8"],
    [0.18, "#D9942B"],
    [0.36, "#FFD77A"],
    [0.55, "#A9661A"],
    [0.75, "#F2B94A"],
    [1, "#7A430F"],
  ] as const)
    g.addColorStop(p, s);
  c.lineWidth = t;
  c.strokeStyle = g;
  rr(c, x + t / 2, y + t / 2, w - t, h - t, r - t / 3);
  c.stroke();
  c.lineWidth = 1;
  c.strokeStyle = "rgba(255,248,214,0.85)";
  rr(c, x + 1.6, y + 1.6, w - 3.2, h - 3.2, r - 1);
  c.stroke();
  c.lineWidth = 1.2;
  c.strokeStyle = "rgba(60,22,0,0.85)";
  rr(c, x + t - 0.4, y + t - 0.4, w - 2 * t + 0.8, h - 2 * t + 0.8, r - t * 0.6);
  c.stroke();
}

function jewel(
  c: Ctx,
  i: HTMLImageElement,
  x: number,
  y: number,
  s: number,
  dark: number,
  lit: number,
): void {
  img(c, i, x, y, s);
  if (lit > 0) {
    c.save();
    c.globalCompositeOperation = "lighter";
    img(c, i, x, y, s, undefined, 0, 0.35 * lit);
    c.restore();
  }
  if (dark > 0) {
    c.save();
    c.filter = "brightness(0.42) saturate(0.6)";
    img(c, i, x, y, s, undefined, 0, dark);
    c.restore();
  }
}

/** Bomb, Cross and Star on a dark cabochon in a gold bezel, so none is ever taken for a gem. */
function special(
  c: Ctx,
  A: Record<"set-bomb" | "set-cross" | "set-star", HTMLImageElement>,
  kind: number,
  x: number,
  y: number,
  g: number,
  dark: number,
  lit: number,
): void {
  if (kind === BOMB) {
    glow(c, x + g * 0.24, y - g * 0.28, g * 0.42, "#FFB040", 0.6 * (1 - dark));
    jewel(c, A["set-bomb"], x, y, g * 1.36, dark, lit);
    return;
  }
  const q = g * 0.47,
    d = c.createRadialGradient(x - q * 0.35, y - q * 0.45, 1, x, y, q * 1.1);
  const hue =
    kind === CROSS ? ["#6FD0FF", "#1C4FBE", "#0A1546"] : ["#FF9BE0", "#A3227F", "#360A3A"];
  d.addColorStop(0, hue[0]!);
  d.addColorStop(0.45, hue[1]!);
  d.addColorStop(1, hue[2]!);
  shadow(c, "rgba(0,0,0,0.5)", 4, 2, () => {
    c.fillStyle = "#6A3A0C";
    if (kind === CROSS) rr(c, x - q, y - q, q * 2, q * 2, 10);
    else {
      c.beginPath();
      c.arc(x, y, q, 0, Math.PI * 2);
    }
    c.fill();
  });
  c.fillStyle = d;
  if (kind === CROSS) rr(c, x - q + 2.4, y - q + 2.4, q * 2 - 4.8, q * 2 - 4.8, 8);
  else {
    c.beginPath();
    c.arc(x, y, q - 2.4, 0, Math.PI * 2);
  }
  c.fill();
  const e = c.createLinearGradient(x - q, y - q, x + q, y + q);
  e.addColorStop(0, "#FFF0B8");
  e.addColorStop(0.45, "#E3A033");
  e.addColorStop(1, "#8A4E12");
  c.strokeStyle = e;
  c.lineWidth = 2.8;
  if (kind === CROSS) rr(c, x - q + 1.4, y - q + 1.4, q * 2 - 2.8, q * 2 - 2.8, 9);
  else {
    c.beginPath();
    c.arc(x, y, q - 1.4, 0, Math.PI * 2);
  }
  c.stroke();
  jewel(
    c,
    A[kind === CROSS ? "set-cross" : "set-star"],
    x,
    y,
    g * (kind === CROSS ? 0.94 : 1.0),
    0,
    0,
  );
  if (lit > 0) glow(c, x, y, g * 0.6, "#FFFFFF", 0.4 * lit);
  if (dark > 0) {
    c.save();
    c.globalAlpha = 0.62 * dark;
    c.fillStyle = "#0E0622";
    if (kind === CROSS) rr(c, x - q, y - q, q * 2, q * 2, 10);
    else {
      c.beginPath();
      c.arc(x, y, q, 0, Math.PI * 2);
    }
    c.fill();
    c.restore();
  }
}

/** A block of clear ice over the gem: 2 whole, 1 cracked through. */
function ice(
  c: Ctx,
  x: number,
  y: number,
  s: number,
  left: number,
  seed: number,
  dark: number,
): void {
  const r = rng(seed * 71 + 5),
    a = x - s / 2,
    b = y - s / 2;
  c.save();
  rr(c, a, b, s, s, 8);
  c.clip();
  const g = c.createLinearGradient(a, b, a + s, b + s);
  g.addColorStop(0, "rgba(228,248,255,0.62)");
  g.addColorStop(0.32, "rgba(150,212,255,0.22)");
  g.addColorStop(0.6, "rgba(120,190,255,0.20)");
  g.addColorStop(1, "rgba(205,238,255,0.50)");
  c.fillStyle = g;
  c.fillRect(a, b, s, s);
  c.fillStyle = "rgba(255,255,255,0.24)";
  c.beginPath();
  c.moveTo(a + s * 0.08, b + s);
  c.lineTo(a + s * 0.62, b);
  c.lineTo(a + s * 0.8, b);
  c.lineTo(a + s * 0.26, b + s);
  c.fill();
  if (left === 1) {
    c.lineCap = "round";
    const ox = a + s * (0.42 + r() * 0.16),
      oy = b + s * (0.4 + r() * 0.2);
    for (let k = 0; k < 6; k++) {
      let px = ox,
        py = oy;
      const an = (k / 6) * Math.PI * 2 + r() * 0.6;
      for (let q = 0; q < 3; q++) {
        const nx = px + Math.cos(an + (r() - 0.5) * 0.9) * s * 0.24,
          ny = py + Math.sin(an + (r() - 0.5) * 0.9) * s * 0.24;
        c.strokeStyle = "rgba(20,60,120,0.55)";
        c.lineWidth = 2.6 - q * 0.6;
        c.beginPath();
        c.moveTo(px, py + 0.8);
        c.lineTo(nx, ny + 0.8);
        c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.96)";
        c.lineWidth = 1.7 - q * 0.4;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(nx, ny);
        c.stroke();
        px = nx;
        py = ny;
      }
    }
  }
  if (dark > 0) {
    c.fillStyle = rgba("#0B0620", dark);
    c.fillRect(a, b, s, s);
  }
  c.restore();
  c.strokeStyle = "rgba(236,250,255,0.92)";
  c.lineWidth = 1.8;
  rr(c, a + 0.9, b + 0.9, s - 1.8, s - 1.8, 7.5);
  c.stroke();
  c.strokeStyle = "rgba(70,130,210,0.5)";
  c.lineWidth = 1;
  rr(c, a + 2.6, b + 2.6, s - 5.2, s - 5.2, 6);
  c.stroke();
}

function rays(c: Ctx, x: number, y: number, len: number, a: number): void {
  c.save();
  c.globalCompositeOperation = "lighter";
  c.filter = "blur(9px)";
  for (let k = 0; k < 13; k++) {
    const an = -Math.PI / 2 + (k - 6) * 0.17,
      wd = 0.05 + (k % 3) * 0.03;
    const g = c.createRadialGradient(x, y, 10, x, y, len);
    g.addColorStop(0, rgba("#FFD98A", a));
    g.addColorStop(0.5, rgba("#FFB84A", a * 0.32));
    g.addColorStop(1, rgba("#FFB84A", 0));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(an - wd) * len, y + Math.sin(an - wd) * len);
    c.lineTo(x + Math.cos(an + wd) * len, y + Math.sin(an + wd) * len);
    c.fill();
  }
  c.restore();
}

/** The specials firing one into the next: the Bomb, the Cross, the Star and the Jackpot. */
function chain(
  c: Ctx,
  X: (n: number) => number,
  Y: (n: number) => number,
  s: number,
  by: number,
  bh: number,
  w: number,
  k: number,
): void {
  const at = (i: number): [number, number] => [X(i % 7), Y(Math.floor(i / 7))];
  if (k === 2) {
    const [bx, byy] = at(45),
      [cx, cy] = at(36),
      [sx, sy] = at(25),
      [jx, jy] = at(16);
    glow(c, bx, byy, s * 2.0, "#FF9A2E", 0.7);
    for (let n = 0; n < 9; n++) {
      const a = (n / 9) * Math.PI * 2;
      glow(
        c,
        bx + Math.cos(a) * s * 0.9,
        byy + Math.sin(a) * s * 0.9,
        s * 0.8,
        n % 2 ? "#FFD060" : "#FF7A1E",
        0.32,
      );
    }
    beam(c, 0, cy, w, cy, 7, "#5CC8FF");
    beam(c, cx, by, cx, by + bh, 7, "#5CC8FF");
    for (const [dx, dy] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const)
      beam(c, sx, sy, sx + dx * s * 5, sy + dy * s * 5, 5, "#FF7AD9", 0.85);
    glow(c, sx, sy, s, "#FF9BE6", 0.9);
    glow(c, cx, cy, s, "#A6E4FF", 0.9);
    glow(c, jx, jy, s * 1.3, "#8FB8FF", 0.95);
    for (const i of [45, 36, 25, 16]) {
      const [x, y] = at(i);
      glint(c, x, y, s * 0.6, 1);
    }
  } else {
    const r = rng(4);
    for (let n = 0; n < 15; n++)
      glint(
        c,
        X(Math.floor(r() * 7)) + (r() - 0.5) * s * 0.4,
        Y(Math.floor(r() * 8)) - s * 0.2,
        8 + r() * 10,
        0.6 + r() * 0.4,
      );
  }
  void clamp;
}
