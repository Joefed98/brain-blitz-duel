/** Rainbow Bridge's proposed play screen: open sky to the foot of the phone, one slim ink bar, three round buttons. */
import { CAPTAIN } from "./captain";
import data from "./data/inkbridge.json";
import type { MockModule } from "./games";
import { arts, clamp, glint, glow, img, lerp, offscreen, rr, vgrad, type Ctx } from "./kit";
import { bank, settle, sky } from "./sky";

type P = { x: number; y: number };
type Level = (typeof data)["mid"];
const BANDS = ["#FF3B4E", "#FF8A1F", "#FFD923", "#35D05A", "#28B4FF", "#4B62FF", "#A44BFF"],
  // The ink bar's own set: the same seven, each at full strength.
  INK = ["#FF1F3D", "#FF7A00", "#FFD400", "#12C94A", "#00A6FF", "#4456FF", "#B03CFF"],
  NAVY = "#17143A";
/** The drawn line, edge and all: 12 px across on the taller phone, which is today's live rail (INK_RIBBON_HALF is 6). */
const RAIL = 12.6,
  COIN = 17;

/** The pieces spread over the taller course by hand: how far across (0 to 390) and how far down from the dropper to the pot (0 to 1). */
const SPREAD: Record<string, { birds: [number, number][]; loose: [number, number][] }> = {
  start: {
    birds: [[268, 0.4]],
    loose: [
      [128, 0.3],
      [226, 0.67],
    ],
  },
  mid: {
    birds: [
      [212, 0.2],
      [322, 0.46],
    ],
    loose: [[66, 0.83]],
  },
  win: {
    birds: [
      [92, 0.17],
      [96, 0.5],
      [300, 0.72],
    ],
    loose: [[196, 0.7]],
  },
  loss: {
    birds: [
      [54, 0.2],
      [206, 0.34],
      [316, 0.48],
    ],
    loose: [[340, 0.86]],
  },
};

const load = (url: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error(url));
    i.src = url;
  });

export const draw: MockModule["draw"] = async ({ ctx: c, w, h, frame }) => {
  const [a, wait, cheer, watch] = await Promise.all([
    arts([
      "br-coin",
      "br-anchor",
      "br-spout",
      "br-pot",
      "br-full",
      "br-island",
      "br-bird-up",
      "br-bird-down",
    ] as const),
    load(CAPTAIN.wait.url),
    load(CAPTAIN.cheer.url),
    load(CAPTAIN.watch.url),
  ]);
  const k = Number(frame.split("-")[1] ?? 0),
    win = frame.startsWith("win"),
    loss = frame.startsWith("loss"),
    mid = frame === "mid",
    tall = h > 700;
  const L = data[win ? "win" : loss ? "loss" : mid ? "mid" : "start"] as Level;
  // The course (390 wide, its spout at 84) fills the screen's width where the height allows it.
  const s = Math.min((w - 20) / 390, (h - 34) / 660),
    ox = (w - 390 * s) / 2,
    oy = 34 - 46 * s + (tall ? 14 : 0),
    X = (x: number) => ox + x * s;
  // The island floats low, its rock just clear of the buttons, and the course is spread over all the sky above it.
  const isleW = 212 * s,
    ih = (tall ? 116 : 70) * (s / 0.95),
    grass = h - (tall ? 26 : 25) - ih * 0.89,
    rim = grass - 62 * s,
    top = oy + 84 * s,
    deep = (rim - top) / (L.potY - 84),
    Y = (y: number) => top + (y - 84) * deep,
    spread = SPREAD[win ? "win" : loss ? "loss" : frame]!,
    down1 = (f: number) => lerp(top, rim, f);

  // ---- the sky; when the clock runs out the sun goes down behind the bank and nothing in front of it loses its light
  const late = loss ? ([0, 0, 1, 2] as const)[k as 0]! : 0;
  sky(c, w, h, late);
  const bow = win && k >= 2;
  if (bow) arc(c, X(L.pot), Y(L.potY) + 18 * s, w, h, "far");
  bank(c, w, h, late);
  if (bow) arc(c, X(L.pot), Y(L.potY) + 18 * s, w, h, "near");
  // ---- the spout, and the island with its pot and the Captain
  const px = X(L.pot),
    py = rim,
    potW = 100 * s,
    left = L.pot > 195 ? -1 : 1,
    full = win && k >= 2;
  const isle = { x: clamp(px + left * 40 * s, isleW * 0.5 + 8, w - isleW * 0.5 - 8), y: grass },
    ip = a["br-island"];
  img(c, ip, isle.x, isle.y + ih * 0.39, isleW, ih);
  const capX = px + left * (loss && k >= 2 ? 88 : 74) * s,
    capH = CAPTAIN[win && k >= 2 ? "cheer" : loss && k >= 2 ? "watch" : "wait"].tall * s,
    down = loss && k >= 2,
    cap = win && k >= 2 ? cheer : down ? watch : wait,
    cw = (cap.width / cap.height) * capH,
    hop = win && k === 2 ? 16 * s : win && k === 3 ? 5 * s : 0;
  shadow(c, capX, isle.y + 7 * s, 22 * s, 4.5 * s, 0.34);
  c.save();
  c.translate(capX, isle.y + 9 * s - capH / 2 - hop);
  c.scale(left < 0 ? 1 : -1, 1);
  img(c, cap, 0, 0, cw, capH);
  c.restore();
  const potArt = a[full ? "br-full" : "br-pot"],
    pw = full ? potW * 1.42 : potW,
    ph = (potArt.height / potArt.width) * pw;
  if (!full) shadow(c, px, isle.y + 9 * s, 44 * s, 6 * s, 0.36);
  img(c, potArt, px, isle.y + (full ? 20 : 13) * s - ph / 2, pw, ph);
  if (full) {
    glow(c, px, py - 18 * s, 92 * s, "#FFE07A", k === 2 ? 0.36 : 0.24);
    for (const [x, y, r] of [
      [-28, -14, 13],
      [20, -24, 17],
      [40, 28, 11],
      [-46, 36, 10],
      [2, 6, 9],
    ] as const)
      glint(c, px + x * s, py + y * s, r * s, 0.95);
  }

  const sp = a["br-spout"],
    sw = 58 * s,
    sh = (sp.height / sp.width) * sw;
  img(c, sp, X(L.spout), Y(84) - COIN * s - sh / 2 + 3 * s, sw, sh);

  // ---- anchors, then the drawn rails, then their flex
  const on = L.anchors.map((q) =>
    L.segs.some(
      (g) => Math.hypot(g.x0 - q.x, g.y0 - q.y) < 15 || Math.hypot(g.x1 - q.x, g.y1 - q.y) < 15,
    ),
  );
  const anchor = (x: number, y: number, held: boolean) => {
    if (held) glow(c, x, y, 27 * s, "#FFE28A", 0.75, "source-over");
    img(c, a["br-anchor"], x, y, 33 * s, 33 * s);
  };
  const drawn = frame !== "start";
  const strokes: P[][] = [];
  if (drawn)
    L.segs.forEach((g, i) => {
      if (L.starts.includes(i)) strokes.push([{ x: g.x0, y: g.y0 }]);
      strokes[strokes.length - 1]!.push({ x: g.x1, y: g.y1 });
    });
  // On the taller course a rail's two ends move apart, and the line between keeps its own shape.
  const placed = strokes.map((line) => {
    const p = line[0]!,
      q = line[line.length - 1]!;
    return line.map((u) => {
      const t = (u.x - p.x) / (q.x - p.x || 1);
      return { x: X(u.x), y: lerp(Y(p.y), Y(q.y), t) + (u.y - lerp(p.y, q.y, t)) * s };
    });
  });
  // Where the coin is, and how far it has pushed the ink.
  const step = win
      ? [0, L.path.length - 7, L.path.length - 1, L.path.length - 1][k]!
      : loss
        ? Math.round(L.path.length * 0.62)
        : 0,
    ball = L.path[step]!;
  if (mid)
    for (const line of placed) {
      // Before Release: the same rail, faint, where the coin will push it to, edged with bright dashes from anchor to anchor.
      const n = line.length - 1,
        hang = line.map((q, i) => ({
          x: q.x,
          y: q.y + Math.sin((Math.PI * i) / n) ** 0.86 * 40 * s,
        }));
      const trace = (off: number) => {
        c.beginPath();
        hang.forEach((q, i) => (i ? c.lineTo(q.x, q.y + off) : c.moveTo(q.x, q.y + off)));
      };
      c.save();
      c.lineCap = c.lineJoin = "round";
      BANDS.forEach((hue, i) => {
        trace(((i - 3) * RAIL * s) / 7);
        c.globalAlpha = 0.42;
        c.strokeStyle = hue;
        c.lineWidth = (RAIL * s) / 7 + 0.3;
        c.stroke();
      });
      c.globalAlpha = 1;
      c.setLineDash([7 * s, 8.5 * s]);
      for (const [lw, hue] of [
        [6.4, "rgba(23,20,58,0.62)"],
        [3.6, "#FFFFFF"],
      ] as const) {
        trace((RAIL / 2 + 1.5) * s);
        c.strokeStyle = hue;
        c.lineWidth = lw * s;
        c.stroke();
      }
      c.restore();
    }
  if (drawn && !full)
    for (const line of placed) rail(c, line, RAIL * s, loss ? [1, 1, 0.6, 0.22][k]! : 1);
  L.anchors.forEach((q, i) => {
    if (drawn && on[i]) anchor(X(q.x), Y(q.y), !full);
  });
  for (const [x, f] of spread.loose) anchor(X(x), down1(f), false);
  // ---- birds
  if (!(win && k >= 2))
    spread.birds.forEach(([x, f], i) => {
      const p = a[(i + (mid ? 1 : 0)) % 2 ? "br-bird-down" : "br-bird-up"],
        bw = 66 * s;
      c.save();
      c.translate(X(x), down1(f));
      if (i % 2) c.scale(-1, 1);
      img(c, p, 0, 0, bw, (p.height / p.width) * bw);
      c.restore();
    });

  if (win && k === 3)
    for (const [x, y, ww, f] of [
      [0.62, 0.36, 62, 1],
      [0.78, 0.45, 48, 1],
      [0.45, 0.36, 44, 1],
    ] as const) {
      const p = a[y > 0.4 ? "br-bird-down" : "br-bird-up"];
      c.save();
      c.translate(w * x, h * y);
      c.scale(f, 1);
      img(c, p, 0, 0, ww * s, (p.height / p.width) * ww * s);
      c.restore();
    }

  // ---- the coin; on a rail it rests on the rail where the rail is now
  const rest1 = (x: number, y: number): number => {
    const seg = L.segs.find((g) => x >= Math.min(g.x0, g.x1) && x <= Math.max(g.x0, g.x1));
    if (!seg) return Y(y);
    const on1 = lerp(seg.y0, seg.y1, (x - seg.x0) / (seg.x1 - seg.x0 || 1));
    return Y(on1) + (y - on1 + (17 - RAIL) / 2) * s;
  };
  if (!full) {
    const q =
        loss && k >= 2
          ? { x: isle.x - isleW / 2 - 26 * s, y: k === 2 ? isle.y + 34 * s : h * 0.872 }
          : drawn && !mid
            ? { x: X(ball[0]!), y: loss ? rest1(ball[0]!, ball[1]!) : Y(ball[1]!) }
            : { x: X(L.spout), y: Y(84) },
      r = COIN * s * 2 * 1.06;
    if (loss && k === 2)
      for (let i = 1; i < 7; i++)
        glow(
          c,
          q.x - i * 1.2,
          q.y - i * 15 * s,
          (15 - i * 1.6) * s,
          "#FFE9A8",
          0.34 - i * 0.045,
          "source-over",
        );
    if (win || (loss && k === 1)) {
      const back = L.path.slice(Math.max(0, step - 15), step);
      back.forEach((b, i) =>
        glow(c, X(b[0]!), Y(b[1]!), (6 + i * 0.7) * s, "#FFE27A", 0.06 + 0.022 * i, "source-over"),
      );
    }
    if (win) glow(c, q.x, q.y, 34 * s, "#FFE38A", 0.85, "source-over");
    img(c, a["br-coin"], q.x, q.y, r, r);
    if (loss && k === 3) settle(c, q.x, q.y + 17 * s, 30 * s);
  }
  if (win && k === 1) glow(c, px, py - 6 * s, 74 * s, "#FFD24A", 0.7);
  if (win && k === 2) fountain(c, a["br-coin"], px, py - 14 * s, s);
  // ---- the ink: one slim bar in the rainbow's own full colours, its gold par mark, and the ten levels under it. What is
  // left is at full strength; what is spent keeps its colour, but unlit.
  const bx = 14,
    bw = w - 28,
    by = 8,
    bh = 14,
    share = drawn ? L.used / L.ink : 0,
    par = L.par / L.ink,
    left1 = bw * (1 - share);
  c.save();
  c.shadowColor = "rgba(10,20,80,0.5)";
  c.shadowBlur = 10;
  c.shadowOffsetY = 3;
  c.fillStyle = NAVY;
  rr(c, bx, by, bw, bh, bh / 2);
  c.fill();
  c.restore();
  c.save();
  rr(c, bx + 2, by + 2, bw - 4, bh - 4, (bh - 4) / 2);
  c.clip();
  const ig = c.createLinearGradient(bx, 0, bx + bw, 0);
  INK.forEach((b, i) => ig.addColorStop(i / 6, b));
  c.fillStyle = ig;
  c.fillRect(bx, by, bw, bh);
  c.fillStyle = "rgba(14,10,60,0.36)";
  c.fillRect(bx + left1, by, bw - left1, bh);
  const wet = vgrad(
    c,
    by + 2,
    by + bh - 2,
    "rgba(255,255,255,0.5)",
    "rgba(255,255,255,0)",
    "rgba(20,0,60,0.22)",
  );
  c.fillStyle = wet;
  c.fillRect(bx, by, left1, bh);
  if (share > 0) {
    c.fillStyle = "#FFFFFF";
    c.fillRect(bx + left1 - 1, by, 2, bh);
  }
  c.restore();
  const tx = bx + bw * (1 - par);
  c.fillStyle = NAVY;
  rr(c, tx - 4, by - 5, 8, bh + 10, 4);
  c.fill();
  c.fillStyle = vgrad(c, by - 3, by + bh + 3, "#FFF6C2", "#FFC72E", "#F09A10");
  rr(c, tx - 2.2, by - 3.2, 4.4, bh + 6.4, 2.2);
  c.fill();
  const done = win ? (k === 1 ? 9 : 10) : loss ? 7 : mid ? 5 : 0,
    now = win ? (k === 1 ? 9 : -1) : done;
  for (let i = 0; i < 10; i++) {
    const x = L.spout < 195 ? w - 22 - (9 - i) * 16 : 22 + i * 16,
      y = by + bh + 14,
      lit = i < done;
    if (lit) glow(c, x, y, 11, "#FFD24A", 0.6, "source-over");
    c.fillStyle = lit
      ? vgrad(c, y - 5, y + 5, "#FFF3B0", "#FFC22E", "#EE930C")
      : "rgba(18,22,74,0.55)";
    c.beginPath();
    c.arc(x, y, lit ? 5 : 4.4, 0, 7);
    c.fill();
    c.lineWidth = i === now ? 2 : 1.1;
    c.strokeStyle = i === now ? "#FFFFFF" : lit ? "#9A5A06" : "rgba(255,255,255,0.45)";
    c.stroke();
  }

  // ---- three round buttons, 44 px: undo and clear by the left thumb, release by the right
  const yb = h - 34;
  const can = mid;
  const rest = win || loss;
  if (!rest) {
    // The round is over: the controls are gone and the whole sky belongs to the finish.
    button(c, 36, yb, "undo", can);
    button(c, 90, yb, "clear", can);
    button(c, w - 38, yb, "go", can);
  }
  return {
    play: [w, h],
    extra: `the whole sky is the play area; the course is drawn ${Math.round(390 * s)} px wide; coin ${Math.round(COIN * 2 * s)} px, rails ${Math.round(RAIL * s)} px, buttons 44 px`,
  };
};

/** A rainbow rail: seven bands across its width, an ink edge, and a wet light along the top. */
function rail(c: Ctx, p: P[], across: number, al: number): void {
  const edge = 0.9,
    wide = across - edge * 2;
  const norm = p.map((_, i) => {
    const u = p[Math.max(0, i - 1)]!,
      v = p[Math.min(p.length - 1, i + 1)]!,
      l = Math.hypot(v.x - u.x, v.y - u.y) || 1,
      f = v.x >= u.x ? 1 : -1;
    return { x: (f * (v.y - u.y)) / l, y: (-f * (v.x - u.x)) / l };
  });
  const path = (off: number) => {
    c.beginPath();
    p.forEach((q, i) => {
      const x = q.x + norm[i]!.x * off,
        y = q.y + norm[i]!.y * off;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
  };
  c.save();
  c.globalAlpha = al;
  c.lineCap = c.lineJoin = "round";
  c.save();
  c.shadowColor = "rgba(14,28,96,0.42)";
  c.shadowBlur = 13;
  c.shadowOffsetY = 7;
  path(0);
  c.strokeStyle = NAVY;
  c.lineWidth = across;
  c.stroke();
  c.restore();
  const o = offscreen(c.canvas.width, c.canvas.height, 1),
    q = o[1];
  q.setTransform(c.getTransform());
  q.lineCap = q.lineJoin = "round";
  const draw = (off: number, lw: number, hue: string, cap: CanvasLineCap = "butt") => {
    q.lineCap = cap;
    q.strokeStyle = hue;
    q.lineWidth = lw;
    q.beginPath();
    p.forEach((u, i) => {
      const x = u.x + norm[i]!.x * off,
        y = u.y + norm[i]!.y * off;
      if (i) q.lineTo(x, y);
      else q.moveTo(x, y);
    });
    q.stroke();
  };
  draw(0, wide, "#FFFFFF", "round");
  q.globalCompositeOperation = "source-atop";
  // Each band runs on past the rail's round ends so they take their colours too.
  const ends = [p[0]!, p[p.length - 1]!],
    dir = {
      x: (ends[1]!.x - ends[0]!.x) / Math.hypot(ends[1]!.x - ends[0]!.x, ends[1]!.y - ends[0]!.y),
      y: (ends[1]!.y - ends[0]!.y) / Math.hypot(ends[1]!.x - ends[0]!.x, ends[1]!.y - ends[0]!.y),
    };
  const was = [...p];
  p.unshift({ x: ends[0]!.x - dir.x * wide, y: ends[0]!.y - dir.y * wide });
  p.push({ x: ends[1]!.x + dir.x * wide, y: ends[1]!.y + dir.y * wide });
  norm.unshift(norm[0]!);
  norm.push(norm[norm.length - 1]!);
  const b = wide / 7;
  BANDS.forEach((hue, i) => draw(wide / 2 - (i + 0.5) * b, b + 0.7, hue));
  q.filter = "blur(1px)";
  draw(-wide * 0.36, wide * 0.24, "rgba(30,10,90,0.3)");
  draw(wide * 0.3, wide * 0.15, "rgba(255,255,255,0.72)");
  q.filter = "none";
  p.length = 0;
  p.push(...was);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(o[0], 0, 0);
  c.restore();
}

/** The win's rainbow: up out of the pot, right across the sky. */
function arc(c: Ctx, x: number, y: number, w: number, h: number, part: "near" | "far"): void {
  const [o, q] = offscreen(w, h, 2),
    side = x < w / 2 ? 1 : -1,
    wide = 12.5,
    foot = side > 0 ? w - 58 : 58,
    cx = Math.round((x + foot) / 2),
    R = Math.abs(foot - x) / 2,
    ry = y - h * 0.17;
  q.lineCap = "butt";
  BANDS.forEach((b, i) => {
    q.strokeStyle = b;
    q.lineWidth = wide + 0.8;
    q.beginPath();
    q.ellipse(cx, y, R + (3 - i) * wide, ry + (3 - i) * wide, 0, Math.PI, Math.PI * 2);
    q.stroke();
    for (const f of [-1, 1]) {
      const fx = cx + f * (R + (3 - i) * wide),
        near = Math.abs(fx - x) < R;
      q.beginPath();
      q.moveTo(fx, y - 1);
      q.lineTo(fx, near ? y + 46 : h);
      q.stroke();
    }
  });
  q.globalCompositeOperation = "source-atop";
  const g = q.createLinearGradient(0, 0, 0, y);
  g.addColorStop(0, "rgba(255,255,255,0.3)");
  g.addColorStop(0.5, "rgba(255,255,255,0.05)");
  g.addColorStop(1, "rgba(255,255,255,0.12)");
  q.fillStyle = g;
  q.fillRect(0, 0, w, h);
  // Drawn whole behind the bank, then its near foot again in front, where it springs from the pot.
  c.save();
  if (part === "near") {
    c.beginPath();
    c.rect(side > 0 ? 0 : cx, h * 0.6, side > 0 ? cx : w - cx, h * 0.4);
    c.clip();
  } else {
    c.save();
    c.globalAlpha = 0.5;
    c.filter = "blur(18px)";
    c.globalCompositeOperation = "lighter";
    c.drawImage(o, 0, 0, w, h);
    c.restore();
  }
  c.drawImage(o, 0, 0, w, h);
  c.restore();
}
/** Gold brims out of the pot: whole coins, each on its own arc back to the grass. */
function fountain(c: Ctx, coin: HTMLImageElement, x: number, y: number, s: number): void {
  for (const [dx, dy, r, turn] of [
    [-20, -40, 11, 0.8],
    [16, -46, 12, 0.55],
    [-54, -14, 11, 0.4],
    [-66, 22, 10, 0.65],
  ] as const) {
    c.save();
    c.translate(x + dx * s, y + dy * s);
    c.rotate(dx / 90);
    c.scale(turn, 1);
    img(c, coin, 0, 0, r * 2 * s, r * 2 * s);
    c.restore();
  }
}
function button(c: Ctx, x: number, y: number, kind: "undo" | "clear" | "go", on: boolean): void {
  const go = kind === "go";
  c.save();
  c.globalAlpha = on ? 1 : 0.62;
  c.save();
  c.shadowColor = "rgba(10,20,80,0.45)";
  c.shadowBlur = 14;
  c.shadowOffsetY = 5;
  c.fillStyle = go
    ? vgrad(c, y - 22, y + 22, "#FFF0A8", "#FFC936", "#F39A14")
    : vgrad(c, y - 22, y + 22, "#4456C8", "#26308C", "#1A2068");
  c.beginPath();
  c.arc(x, y, 22, 0, 7);
  c.fill();
  c.restore();
  c.strokeStyle = go ? "#FFFBE0" : "rgba(214,226,255,0.8)";
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(x, y, 21, 0, 7);
  c.stroke();
  c.translate(x, y);
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = c.fillStyle = go ? "#4A2703" : "#FFFFFF";
  c.lineWidth = 3.1;
  if (kind === "undo") {
    c.beginPath();
    c.moveTo(-8.5, -3);
    c.lineTo(2.5, -3);
    c.arc(2.5, 2.5, 5.5, -Math.PI / 2, Math.PI / 2);
    c.lineTo(-4, 8);
    c.stroke();
    c.beginPath();
    c.moveTo(-3.6, -8.4);
    c.lineTo(-9, -3);
    c.lineTo(-3.6, 2.4);
    c.stroke();
  } else if (kind === "clear") {
    c.beginPath();
    c.arc(0, 0.6, 8, -Math.PI * 0.32, Math.PI * 1.38);
    c.stroke();
    c.beginPath();
    c.moveTo(-7.8, -8.6);
    c.lineTo(-3.2, -6.8);
    c.lineTo(-5, -1.9);
    c.stroke();
  } else {
    c.beginPath();
    c.arc(0, -6.5, 4.6, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(0, 1.5);
    c.lineTo(0, 10);
    c.moveTo(-5.4, 5.4);
    c.lineTo(0, 10.6);
    c.lineTo(5.4, 5.4);
    c.stroke();
  }
  c.restore();
}

/** A soft contact shadow. */
function shadow(c: Ctx, x: number, y: number, rx: number, ry: number, a: number): void {
  c.save();
  c.filter = "blur(3px)";
  c.fillStyle = `rgba(8,40,20,${a})`;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
