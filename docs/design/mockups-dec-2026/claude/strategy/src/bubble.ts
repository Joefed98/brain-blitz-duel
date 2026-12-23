/** Coral Pop's proposed play screen: the reef from wall to wall under the header, held up by coral you can see running through it. */
import { bubCreature, drawCreature } from "@/lib/arcade/bubble.renderer";
import deal from "./data/bubble.json";
import type { MockModule } from "./games";
import {
  arts,
  beam,
  glint,
  glow,
  img,
  lerp,
  offscreen,
  rgba,
  rng,
  shadow,
  TAU,
  vgrad,
  type Ctx,
} from "./kit";

const BALL = ["", "red", "yellow", "green", "blue", "purple"],
  CHEST = 9;
const HUE = ["", "#FF2F3E", "#FFC400", "#12CF6C", "#2477FF", "#9A3DFF"],
  INK = ["", "#5E0010", "#7A4300", "#00431F", "#06205F", "#36076E"];
const ROOTS = [
  ["#C9114F", "#FF6C93"],
  ["#D63A08", "#FFA64A"],
  ["#5B1FC4", "#B77BFF"],
] as const;
const NAMES = [
  "ball-red",
  "ball-yellow",
  "ball-green",
  "ball-blue",
  "ball-purple",
  "ball-gloss",
  "coral-pink",
  "coral-orange",
  "coral-violet",
  "coral-gold",
  "ceiling",
  "seabed",
  "launcher",
  "chest",
  "chest-open",
] as const;
type Art = Record<(typeof NAMES)[number], HTMLImageElement>;
/** Where each coral's foot stands across its picture. */
const FOOT = [0.28, 0.75, 0.52];
interface Reef {
  grid: number[];
  roots: number[];
  chests: number;
  now: number;
  next: number[];
  used: number;
}

function reefFor(frame: string): Reef {
  const { start, mid, late } = deal;
  if (frame === "start") return { ...start, used: 0 };
  if (frame === "mid") return { ...mid, used: 7 };
  if (frame.startsWith("win"))
    return {
      grid: Array<number>(180).fill(0),
      roots: [],
      chests: 6,
      now: 3,
      next: [4, 1],
      used: 5,
    };
  // A run that let the reef grow: stray shots have stuck under it, row after row.
  const g = [...late.grid],
    r = rng(9);
  for (const [row, cols] of [
    [8, [1, 2]],
    [9, [6, 7]],
    [10, [0, 1, 2, 5, 6, 8, 9]],
    [11, [0, 1, 5, 6, 8]],
    [12, [1, 2, 5, 6, 9, 8]],
    [13, [0, 1, 5, 6, 8]],
  ] as const)
    for (const col of cols) g[row * 10 + col] ||= 1 + Math.floor(r() * 5);
  g[50] = 2;
  g[60] = 4;
  g[70] = 1;
  g[80] = 5;
  g[90] = 3;
  g[91] = 4;
  return { grid: g, roots: late.roots, chests: 3, now: 5, next: [2, 1], used: 8 };
}

export const draw: MockModule["draw"] = async ({ ctx: c, w, h, ratio, frame }) => {
  const A: Art = await arts(NAMES),
    F = reefFor(frame);
  const tall = h > 700,
    D = w / 10,
    rowH = D * 0.853,
    k = Number(frame.split("-")[1] ?? 0),
    win = frame.startsWith("win"),
    loss = frame.startsWith("loss");
  const top = tall ? 56 : 24,
    line = top + D * 12.7,
    gx = w / 2,
    gy = line + (tall ? 58 : 54);
  // How far the reef has come down (in px): the loss drops it past the line and on to the launcher.
  const sink = loss ? [0, rowH * 1.15, rowH * 2.5, rowH * 3.1][k]! : 0;
  const flood = win ? [0, 0.35, 0.75, 1][k]! : 0;
  const X = (i: number) => D / 2 + (i % 10) * D + (Math.floor(i / 10) % 2 ? D / 2 : 0),
    Y = (i: number) => top + D / 2 + Math.floor(i / 10) * rowH + sink;

  water(c, w, h, ratio, A, flood, tall);
  // The ground: coral at both sides, a clear middle for the launcher and for the thumb.
  const sh = (w * 270) / 390,
    sy = gy + D * 1.02 - sh * 0.385;
  c.drawImage(A.seabed, 0, sy, w, sh);
  if (flood) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.32 * flood;
    c.drawImage(A.seabed, 0, sy, w, sh);
    c.restore();
  }

  // The danger line: a thread of red light, and beside it the shots left before the reef steps down.
  const near = loss ? 1 : 0.55;
  if (!win) c.save();
  if (!win) {
    c.setLineDash([9, 8]);
    c.lineCap = "round";
    c.lineWidth = 2.4;
    c.strokeStyle = rgba("#FF5A5F", 0.95);
    shadow(c, rgba("#FF2F3E", near), loss ? 14 : 7, 0, () => {
      c.beginPath();
      c.moveTo(8, line);
      c.lineTo(w - 8, line);
      c.stroke();
    });
    c.restore();
  }
  const every = 8,
    left = Math.max(0, every - F.used);
  if (!win)
    for (let n = 0; n < every; n++) {
      const x = w - 12 - (every - 1 - n) * 11,
        y = line + 13,
        on = n < left;
      if (on) glow(c, x, y, 9, "#FFB0A0", 0.5);
      c.fillStyle = on ? "#FFD9CF" : "rgba(4,16,44,0.62)";
      c.beginPath();
      c.arc(x, y, 3.4, 0, TAU);
      c.fill();
      c.strokeStyle = on ? "#FF5A5F" : "rgba(255,120,120,0.45)";
      c.lineWidth = 1.2;
      c.stroke();
    }

  // Coral roots: a trunk from the rock to each section, branching through it to everything it holds.
  const net = supports(F.grid, F.roots);
  if (!win)
    for (const e of net)
      if (e.from >= 0) stem(c, X(e.from), Y(e.from), X(e.to), Y(e.to), e.wide * D, e.sec, 0, 1);

  // The rock overhead, down with the reef.
  if (!win || k < 3) {
    const ch = (w * 74) / 390,
      cy0 = sink - ch * (tall ? 0.5 : 0.8);
    if (cy0 > -20) {
      c.fillStyle = vgrad(c, 0, cy0 + ch * 0.5, "#0A2552", "#14427F");
      c.fillRect(0, 0, w, cy0 + ch * 0.5);
    }
    c.drawImage(A.ceiling, 0, cy0, w, ch);
    if (sink) {
      c.fillStyle = vgrad(c, cy0, cy0 + ch * 0.72, "#123C78", "rgba(20,66,127,0)");
      c.fillRect(0, cy0, w, ch * 0.72);
    }
  }
  if (!win)
    for (const i of F.roots) {
      const pic = A[(["coral-pink", "coral-orange", "coral-violet"] as const)[secOf(i)]!],
        tallest = Y(i) - sink + D * 0.5 + (tall ? 0 : 26),
        wide = Math.min(D * 2.1, (tallest * pic.width) / pic.height);
      c.save();
      c.translate(X(i), sink - (tall ? 4 : 26));
      c.scale(secOf(i) === 1 ? -1 : 1, -1);
      c.drawImage(pic, -wide * FOOT[secOf(i)]!, -tallest, wide, tallest);
      c.restore();
    }

  const gun = () => {
    // The launcher, its three speeds round the ring, the two bubbles to come, and the chests' six lights.
    const size = D * 2.32,
      cy = gy + size * 0.077,
      tip = loss && k >= 2 ? (k === 2 ? 0.1 : 0.17) : 0,
      gyy = gy + (loss && k >= 2 ? 6 : 0);
    {
      shadow(c, "rgba(2,14,44,0.55)", 12, 6, () =>
        img(c, A.launcher, gx, cy + (gyy - gy), size, size, tip),
      );
      const speed = frame === "mid" ? 2 : 0;
      for (let n = 0; n < 3; n++) {
        const a0 = Math.PI + 0.12 + n * ((Math.PI - 0.24) / 3) + 0.05 + tip,
          a1 = a0 + (Math.PI - 0.24) / 3 - 0.1,
          on = n < speed;
        c.save();
        c.lineCap = "round";
        c.lineWidth = 4.2;
        c.strokeStyle = on ? "#7DF3FF" : "rgba(125,200,255,0.22)";
        const arc = () => {
          c.beginPath();
          c.arc(gx, gyy, size * 0.3125, a0, a1);
          c.stroke();
        };
        if (on) shadow(c, "#3FE0FF", 9, 0, arc);
        arc();
        c.restore();
      }
      if (!win) bubble(c, A, F.now, gx, gyy, D * 0.985, ratio);
      if (!win)
        F.next.slice(0, 2).forEach((v, n) => {
          const x = gx + D * (n ? 2.72 : 1.92),
            y = gy + D * (n ? 0.62 : 0.46),
            s = D * (n ? 0.52 : 0.76);
          shadow(c, "rgba(2,14,44,0.5)", 6, 3, () => {
            c.fillStyle = "#0A2A5C";
            c.beginPath();
            c.arc(x, y, s / 2 + 3, 0, TAU);
            c.fill();
          });
          c.strokeStyle = vgrad(c, y - s / 2, y + s / 2, "#FFE49A", "#A8701C");
          c.lineWidth = 2.4;
          c.beginPath();
          c.arc(x, y, s / 2 + 2.6, 0, TAU);
          c.stroke();
          bubble(c, A, v, x, y, s, ratio);
        });
    }
  };
  if (loss && k >= 2) {
    gun();
    heap(c, A, gx, gy, D, k, ratio);
  }
  const see = frame === "mid" ? deal.mid.see! : null,
    popped = new Set(see?.popped ?? []),
    falls = new Set(see?.fallen ?? []);
  const crush = (i: number) => loss && k >= 2 && Y(i) > gy - D * (k === 3 ? 1.0 : 0.4);
  if (!win)
    for (let i = 0; i < 180; i++) {
      const v = F.grid[i]!;
      if (!v) continue;
      const s = D * 0.985;
      let x = X(i),
        y = Y(i);
      if (crush(i)) {
        const push = x < gx ? -1 : 1;
        if (Math.abs(x - gx) < D) {
          x += push * D * 0.34;
          y -= D * 0.3;
        }
      }
      if (popped.has(i)) glow(c, x, y, D * 0.95, "#FFFFFF", 0.55);
      if (v === CHEST) held(c, A, x, y, s, loss);
      else bubble(c, A, v, x, y, s, ratio);
      if (falls.has(i)) {
        c.save();
        c.globalCompositeOperation = "lighter";
        c.fillStyle = "rgba(190,235,255,0.20)";
        c.beginPath();
        c.arc(x, y, s / 2, 0, TAU);
        c.fill();
        c.restore();
      }
      if (popped.has(i)) {
        c.strokeStyle = "#FFFFFF";
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(x, y, s / 2 - 1.3, 0, TAU);
        c.stroke();
      }
    }
  // The coral's grip on each joint, over the glass.
  if (!win)
    for (const e of net)
      if (e.from >= 0)
        stem(
          c,
          X(e.from),
          Y(e.from),
          X(e.to),
          Y(e.to),
          (e.main ? e.wide : 0.075) * D,
          e.sec,
          e.main ? 0.4 : 0.44,
          e.main ? 0.6 : 0.56,
        );
  if (!win) for (const i of F.roots) cuff(c, X(i), Y(i), D, secOf(i));

  // Aiming: the trajectory's dots, off the wall and up to the last connection.
  const aimAt =
    frame === "mid"
      ? ([X(37), Y(37)] as const)
      : frame === "start"
        ? ([gx - w * 0.16, line - D * 1.3] as const)
        : null;
  if (aimAt && frame === "mid") {
    const wall = D / 2,
      run = gx - wall + (aimAt[0] - wall),
      rise = gy - aimAt[1],
      hit = gy - (rise * (gx - wall)) / run;
    dots(
      c,
      [
        [gx, gy],
        [wall, hit],
        [aimAt[0], aimAt[1]],
      ],
      D,
    );
    bubbleGhost(c, aimAt[0], aimAt[1], D);
  }

  if (!(loss && k >= 2)) gun();
  if (!win || k === 1)
    for (let n = 0; n < 6; n++) {
      const r = 9.5,
        x = 15 + n * 22.5,
        y = line + 17,
        on = n < F.chests && !win;
      if (on) glow(c, x, y, r * (loss ? 3 : 2.3), "#FFC24A", loss ? 0.9 : 0.65);
      c.fillStyle = on ? "#6A3D08" : "rgba(3,16,46,0.72)";
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      c.strokeStyle = on ? "#FFE08A" : "rgba(214,164,74,0.75)";
      c.lineWidth = 1.5;
      c.stroke();
      c.save();
      if (!on) {
        c.globalAlpha = 0.38;
        c.filter = "brightness(0.6) saturate(0.2)";
      } else c.filter = "brightness(1.55)";
      img(c, A.chest, x, y - 0.3, 16.5);
      c.restore();
    }
  if (loss) crushFx(c, w, line, gx, gy, D, k);
  if (win) finale(c, A, w, h, D, gx, k, tall, ratio);
  return {
    play: [Math.round(w), Math.round(line - 0)],
    extra: `bubbles ${D.toFixed(0)} px, ten across, wall to wall; reef room from the header to the danger line`,
  };
};

const secOf = (cell: number) => (cell % 10 < 3 ? 0 : cell % 10 < 7 ? 1 : 2);

/** What holds what: the tree grown from each root over touching bubbles, and how much hangs from each joint. */
function supports(
  grid: readonly number[],
  roots: readonly number[],
): { from: number; to: number; wide: number; sec: number; main: boolean }[] {
  const dad = new Map<number, number>(),
    order: number[] = [],
    sec = new Map<number, number>();
  roots.forEach((r) => {
    if (grid[r]) {
      dad.set(r, -1);
      order.push(r);
      sec.set(r, secOf(r));
    }
  });
  for (let q = 0; q < order.length; q++) {
    const i = order[q]!,
      row = Math.floor(i / 10),
      col = i % 10,
      o = row % 2;
    // Straight down first, so a trunk reads as a trunk.
    for (const [dr, dc] of [
      [1, o],
      [1, o - 1],
      [0, 1],
      [0, -1],
      [-1, o],
      [-1, o - 1],
    ] as const) {
      const r2 = row + dr,
        c2 = col + dc,
        n = r2 * 10 + c2;
      if (r2 < 0 || r2 > 17 || c2 < 0 || c2 > 9 || !grid[n] || dad.has(n)) continue;
      dad.set(n, i);
      sec.set(n, sec.get(i)!);
      order.push(n);
    }
  }
  const load = new Map<number, number>(order.map((i) => [i, 1]));
  for (const i of [...order].reverse()) {
    const d = dad.get(i)!;
    if (d >= 0) load.set(d, load.get(d)! + load.get(i)!);
  }
  // The trunk: from each root, always down the branch that carries the most.
  const main = new Set<number>(roots),
    heavy = new Map<number, number>();
  for (const i of order) {
    const d = dad.get(i)!;
    if (d >= 0 && (heavy.get(d) === undefined || load.get(i)! > load.get(heavy.get(d)!)!))
      heavy.set(d, i);
  }
  for (const r of roots)
    for (let i: number | undefined = r; i !== undefined; i = heavy.get(i)) main.add(i);
  return order.map((i) => ({
    main: main.has(i),
    from: dad.get(i)!,
    to: i,
    wide: 0.07 + 0.052 * Math.sqrt(load.get(i)! - 0.4),
    sec: sec.get(i)!,
  }));
}

/** A round length of coral: dark edge, body colour, a wet highlight on its lit side. */
function stem(
  c: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  wide: number,
  sec: number,
  a: number,
  b: number,
): void {
  const p = [lerp(x0, x1, a), lerp(y0, y1, a), lerp(x0, x1, b), lerp(y0, y1, b)] as const,
    [deep, light] = ROOTS[sec]!;
  c.save();
  c.lineCap = "round";
  for (const [col, wd, off] of [
    ["rgba(20,0,30,0.5)", wide + 1.6, 0.7],
    [deep, wide, 0],
    [light, wide * 0.62, -wide * 0.12],
    ["rgba(255,255,255,0.75)", Math.max(0.8, wide * 0.16), -wide * 0.25],
  ] as const) {
    c.strokeStyle = col;
    c.lineWidth = wd;
    c.beginPath();
    c.moveTo(p[0] + off, p[1] + off);
    c.lineTo(p[2] + off, p[3] + off);
    c.stroke();
  }
  c.restore();
}

/** The coral hand that holds a section's top bubble. */
function cuff(c: Ctx, x: number, y: number, D: number, sec: number): void {
  const [deep, light] = ROOTS[sec]!;
  c.save();
  c.lineCap = "round";
  for (const [col, wd, r] of [
    ["rgba(20,0,30,0.55)", 9.4, 0.5],
    [deep, 7.4, 0.5],
    [light, 4.4, 0.515],
    ["rgba(255,255,255,0.7)", 1.1, 0.545],
  ] as const) {
    c.strokeStyle = col;
    c.lineWidth = (wd * D) / 39;
    c.beginPath();
    c.arc(x, y, D * r, Math.PI * 1.13, Math.PI * 1.87);
    c.stroke();
  }
  c.restore();
}

const stamps = new Map<string, HTMLCanvasElement>();
/** One glossy bubble: the lit ball, its creature sunk in the glass, the light on top. */
function bubble(c: Ctx, A: Art, v: number, x: number, y: number, s: number, ratio: number): void {
  const key = `${v}:${s.toFixed(1)}`;
  let e = stamps.get(key);
  if (!e) {
    const [t, m] = offscreen(s, s, ratio * 1.5),
      r = s / 2;
    const creature = (col: string, dy: number, a: number) => {
      const [q, z] = offscreen(s, s, ratio * 1.5);
      drawCreature(z, bubCreature(v), r, r, r * 1.06);
      z.globalCompositeOperation = "source-in";
      z.fillStyle = col;
      z.fillRect(0, 0, s, s);
      m.save();
      m.globalAlpha = a;
      m.drawImage(q, 0, dy, s, s);
      m.restore();
    };
    m.drawImage(A[`ball-${BALL[v]!}` as "ball-red"], 0, 0, s, s);
    creature("#FFFFFF", s * 0.022, 0.5);
    creature(INK[v]!, 0, 0.94);
    const g = m.createRadialGradient(r * 0.9, r * 0.85, r * 0.5, r, r, r);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.72, "rgba(0,0,0,0)");
    g.addColorStop(0.93, rgba(INK[v]!, 0.42));
    g.addColorStop(1, rgba(INK[v]!, 0.8));
    m.fillStyle = g;
    m.beginPath();
    m.arc(r, r, r, 0, TAU);
    m.fill();
    m.drawImage(A["ball-gloss"], 0, 0, s, s);
    e = t;
    stamps.set(key, e);
  }
  c.drawImage(e, x - s / 2, y - s / 2, s, s);
}

/** A chest in a clear bubble: plainly not a colour to match. */
function held(c: Ctx, A: Art, x: number, y: number, s: number, lit: boolean): void {
  const r = s / 2;
  if (lit) glow(c, x, y, s * 1.15, "#FFC24A", 0.75);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r);
  g.addColorStop(0, "#FFE9A8");
  g.addColorStop(0.55, "#D98E2B");
  g.addColorStop(1, "#6B3A08");
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.save();
  c.filter = "brightness(1.55) saturate(1.1)";
  img(c, A.chest, x, y, s * 0.9);
  c.restore();
  c.strokeStyle = "#FFE7A0";
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(x, y, r - 1, 0, TAU);
  c.stroke();
  c.drawImage(A["ball-gloss"], x - r, y - r, s, s);
}

function bubbleGhost(c: Ctx, x: number, y: number, D: number): void {
  c.save();
  c.fillStyle = "rgba(255,255,255,0.20)";
  c.strokeStyle = "rgba(255,255,255,0.95)";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, D / 2 - 1.5, 0, TAU);
  c.fill();
  c.stroke();
  c.restore();
}

function dots(c: Ctx, path: (readonly [number, number])[], D: number): void {
  let gone = D * 1.05;
  const all =
    path.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - path[i]![0], p[1] - path[i]![1]), 0) -
    D * 0.7;
  for (; gone < all; gone += 15) {
    let d = gone,
      i = 0,
      len = 0;
    for (; i < path.length - 1; i++) {
      len = Math.hypot(path[i + 1]![0] - path[i]![0], path[i + 1]![1] - path[i]![1]);
      if (d <= len) break;
      d -= len;
    }
    const [a, b] = [path[i]!, path[i + 1]!],
      t = d / len,
      x = lerp(a[0], b[0], t),
      y = lerp(a[1], b[1], t);
    glow(c, x, y, 7, "#8FE8FF", 0.4);
    c.fillStyle = "#FFFFFF";
    c.beginPath();
    c.arc(x, y, 2.6 - (gone / all) * 0.7, 0, TAU);
    c.fill();
  }
}

/** Warm shallow light above, deep blue below, soft shafts, and a far reef that sits well back. */
function water(
  c: Ctx,
  w: number,
  h: number,
  ratio: number,
  A: Art,
  flood: number,
  tall: boolean,
): void {
  c.fillStyle = vgrad(c, 0, h, "#1C86C9", "#1163AE", "#0C4690", "#0A3778");
  c.fillRect(0, 0, w, h);
  if (flood) {
    c.fillStyle = vgrad(
      c,
      0,
      h,
      rgba("#6FE3F2", 0.85 * flood),
      rgba("#2FA9DE", 0.7 * flood),
      rgba("#1F7FCB", 0.6 * flood),
    );
    c.fillRect(0, 0, w, h);
  }
  const [e, m] = offscreen(w, h, ratio / 2);
  m.filter = `blur(${ratio * 1.4}px)`;
  m.globalAlpha = 0.55;
  const y = h - (tall ? 120 : 50);
  for (const [n, x, s] of [
    ["coral-violet", 0.1, 170],
    ["coral-pink", 0.33, 110],
    ["coral-orange", 0.64, 120],
    ["coral-violet", 0.9, 190],
  ] as const)
    img(m, A[n], x * w, y - s * 0.42, s);
  m.globalAlpha = 1;
  m.filter = "none";
  m.globalCompositeOperation = "source-atop";
  m.fillStyle = flood ? "rgba(48,150,215,0.72)" : "rgba(17,84,158,0.84)";
  m.fillRect(0, 0, w, h);
  c.drawImage(e, 0, 0, w, h);
  c.save();
  c.globalCompositeOperation = "lighter";
  c.filter = `blur(${10 * ratio}px)`;
  for (const [x, wd, lean, a] of [
    [0.1, 26, 70, 0.2],
    [0.33, 40, 90, 0.26],
    [0.58, 22, 100, 0.17],
    [0.8, 46, 120, 0.22],
  ] as const) {
    c.fillStyle = vgrad(
      c,
      0,
      h * 0.86,
      `rgba(190,240,255,${a * (1 + flood * 1.2)})`,
      "rgba(150,225,255,0)",
    );
    c.beginPath();
    c.moveTo(x * w - wd / 2, -20);
    c.lineTo(x * w + wd / 2, -20);
    c.lineTo(x * w + wd * 1.7 + lean, h * 0.86);
    c.lineTo(x * w - wd * 1.1 + lean, h * 0.86);
    c.fill();
  }
  c.restore();
  const r = rng(5);
  for (let n = 0; n < 16; n++) air(c, r() * w, h * (0.35 + r() * 0.5), 1.2 + r() * 2.4, 0.4);
}
function air(c: Ctx, x: number, y: number, r: number, a: number): void {
  c.save();
  c.strokeStyle = `rgba(215,245,255,${a})`;
  c.fillStyle = `rgba(190,235,255,${a * 0.22})`;
  c.lineWidth = Math.max(0.7, r * 0.14);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = `rgba(255,255,255,${a})`;
  c.beginPath();
  c.arc(x - r * 0.34, y - r * 0.38, r * 0.2, 0, TAU);
  c.fill();
  c.restore();
}

/** Bubbles broken loose and piled round the launcher's foot. */
function heap(c: Ctx, A: Art, gx: number, gy: number, D: number, k: number, ratio: number): void {
  const at: [number, number, number][] = [
    [-1.5, 0.92, 4],
    [1.45, 0.95, 1],
    [-2.45, 1.05, 2],
    [2.4, 1.06, 5],
    ...(k === 3
      ? ([
          [-1.95, 0.25, 3],
          [1.92, 0.24, 2],
          [-3.35, 1.16, 5],
          [3.3, 1.16, 4],
          [0.55, 1.3, 3],
          [-0.6, 1.32, 1],
        ] as [number, number, number][])
      : []),
  ];
  for (const [x, y, v] of at) {
    c.fillStyle = "rgba(90,50,20,0.28)";
    c.beginPath();
    c.ellipse(gx + x * D, gy + y * D + D * 0.46, D * 0.46, D * 0.13, 0, 0, TAU);
    c.fill();
    bubble(c, A, v, gx + x * D, gy + y * D, D * 0.985, ratio);
  }
}

/** The reef on the launcher: sand and bubbles driven out sideways, the line burning. */
function crushFx(
  c: Ctx,
  w: number,
  line: number,
  gx: number,
  gy: number,
  D: number,
  k: number,
): void {
  const r = rng(k * 7);
  if (k === 1) {
    glow(c, gx, line, w * 0.62, "#FF4048", 0.35);
    beam(c, 4, line, w - 4, line, 3.4, "#FF3B46", 0.95);
    return;
  }
  if (k === 2) {
    beam(c, 4, line, w - 4, line, 2.6, "#FF3B46", 0.7);
    for (let n = 0; n < 26; n++) {
      const s = r() < 0.5 ? -1 : 1,
        d = D * (0.9 + r() * 3.2);
      glow(
        c,
        gx + s * d,
        gy + D * (0.95 - r() * 0.5),
        D * (0.3 + r() * 0.35),
        "#E9C88E",
        0.24,
        "source-over",
      );
    }
    for (let n = 0; n < 34; n++) {
      const a = -r() * Math.PI,
        d = D * (0.9 + r() * 2.6);
      air(c, gx + Math.cos(a) * d * 1.3, gy + D * 0.4 + Math.sin(a) * d * 0.6, 2 + r() * 5, 0.85);
    }
  } else
    for (let n = 0; n < 14; n++)
      air(c, gx + (r() - 0.5) * D * 6, gy - r() * D * 4, 1.5 + r() * 3.5, 0.6);
}

/** The win: six chests down through the water, opening one after another, and the light they let out. */
function finale(
  c: Ctx,
  A: Art,
  w: number,
  h: number,
  D: number,
  gx: number,
  k: number,
  tall: boolean,
  ratio: number,
): void {
  const s = w / 6 - 4,
    base = h - (tall ? 40 : 8),
    r = rng(k + 2),
    n6 = [0, 1, 2, 3, 4, 5];
  const at = (n: number) => (n + 0.5) * (w / 6),
    open = [0, 0, 3, 6][k]!;
  if (k === 1) {
    n6.forEach((n) => {
      const fall = n * (tall ? 92 : 70),
        x = at([2, 4, 0, 3, 5, 1][n]!),
        y = base - s * 0.42 - fall;
      for (let q = 0; q < 9; q++)
        air(c, x + (r() - 0.5) * s * 0.7, y - s * 0.5 - q * 13 - r() * 8, 1.6 + r() * 4, 0.85);
      glow(c, x, y, s * 0.95, "#FFD070", 0.5);
      if (!n)
        for (let q = 0; q < 14; q++)
          glow(
            c,
            x + (r() - 0.5) * s * 1.8,
            base - r() * 9,
            10 + r() * 9,
            "#F0CF94",
            0.38,
            "source-over",
          );
      img(c, A.chest, x, y, s * 0.94, undefined, n ? (n % 2 ? 0.2 : -0.17) : 0);
    });
    for (let q = 0; q < 22; q++) air(c, r() * w, r() * h * 0.35, 2 + r() * 6, 0.8);
    return;
  }
  c.save();
  c.globalCompositeOperation = "lighter";
  c.filter = `blur(${7 * ratio}px)`;
  for (let n = 0; n < open; n++) {
    const x = at(n),
      L = h * (k === 3 ? 0.98 : n === open - 1 ? 0.62 : 0.86);
    const g = c.createLinearGradient(0, base - s * 0.4, 0, base - L);
    g.addColorStop(0, "rgba(255,214,120,0.85)");
    g.addColorStop(0.5, "rgba(255,206,120,0.26)");
    g.addColorStop(1, "rgba(255,220,150,0)");
    c.fillStyle = g;
    const lean = (n - 2.5) * 16;
    c.beginPath();
    c.moveTo(x - s * 0.24, base - s * 0.45);
    c.lineTo(x + s * 0.24, base - s * 0.45);
    c.lineTo(x + s * 0.62 + lean, base - L);
    c.lineTo(x - s * 0.62 + lean, base - L);
    c.fill();
  }
  c.restore();
  for (const n of [1, 3, 5, 0, 2, 4]) {
    const x = at(n),
      up = n < open;
    const dy = tall ? (n % 2 ? -26 : 14) : n % 2 ? -10 : 0;
    if (up) {
      glow(c, x, base + dy - s * 0.62, s * 1.15, "#FFC04A", n === open - 1 && k === 2 ? 1 : 0.75);
      c.save();
      c.filter = "brightness(1.25)";
      img(c, A["chest-open"], x, base + dy - s * 0.66, s * 1.34);
      c.restore();
      glow(c, x, base + dy - s * 0.66, s * 0.45, "#FFE9B0", 0.6);
    } else img(c, A.chest, x, base + dy - s * 0.42, s);
  }
  if (k === 2)
    for (let q = 0; q < 12; q++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.3,
        d = s * (0.5 + r() * 0.9);
      glint(
        c,
        at(2) + Math.cos(a) * d,
        base - s * 0.7 + Math.sin(a) * d,
        6 + r() * 9,
        0.95,
        "#FFE9B0",
      );
    }
  else
    for (let q = 0; q < 14; q++)
      glint(
        c,
        at(q % 6) + (r() - 0.5) * s * 0.7,
        base - s * (0.45 + r() * 0.7),
        6 + r() * 8,
        0.9,
        "#FFE9B0",
      );
  for (let q = 0; q < 26; q++) air(c, r() * w, r() * (base - s), 1.6 + r() * 5, 0.75);
}
