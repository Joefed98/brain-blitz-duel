/**
 * Codebreaker's board (Logic, Dec 2026; display only): the layout, the picture (CbBoardSpec) both views draw, and the 2D
 * painter, the fallback when the 3D board is off (reduced motion, Battery saver, the low-end step-down, no WebGL, a lost
 * context) and the intro picture's board.
 *
 * The look is Joe's signed round-3 mockup (PR 752, docs/mockups/new-games-dec-2026/src/pages/codebreaker.js): a brushed
 * brass ledger in a walnut case, the code under a lid with its padlock, a numbered row a try with an ebony marks box, and
 * the key at the foot. The light is painted in (Joe's review of PR 773: polished brass with real light on it, glass pegs
 * with depth, shine and a shadow), so both views and every 3D tier show the same lit metal and glass: the brass has a warm
 * hot spot at its upper left that falls off to darker edges, brushed grain and bevelled metal edges. Joe's sign-off asked
 * for that hot spot toned down so the empty rows and the lit row number read: it peaks at a warm cream well short of white
 * (HOT_SPOT), and every empty hole and mark pit is a dark well that reads against it. The row numbers, key words and CODE
 * are DOM text over either view.
 */
import { CB_PEG_ART, cbGlyphPath, type CbBoardSpec, type CbMarkDraw, type CbPegDraw } from "@/lib/three/codebreakerBoardTypes";

/* ================================ Layout ================================ */

export interface CbLayout {
  /** Rows: the code row plus one a try. */
  R: number;
  rh: number;
  d: number;
  gap: number;
  /** The first peg's left edge. */
  gx: number;
  /** The marks box's left. */
  fx: number;
  mr: number;
  mstep: number;
  cols: number;
  bw: number;
  bh: number;
  padX: number;
  idxW: number;
  keyH: number;
  F: number;
  /** The lid's room above the code row. */
  LR: number;
  y0: number;
  pegsW: number;
}

/** The board's layout for `pegs` pegs and `tries` rows in a `w` × `h` space (the mockup's `layout`). */
export function codebreakerLayout(pegs: number, tries: number, w: number, h: number): CbLayout {
  const R = tries + 1, keyH = 26, F = 7;
  const bw = Math.floor(Math.min(w, 440));
  const rh = Math.max(24, Math.min(58, Math.floor((h - 2 * F - keyH - 6) / (R + 0.3))));
  const LR = Math.round(rh * 0.3);
  const idxW = 28, padX = F + 6;
  const mr = Math.max(4.5, Math.min(8.5, rh * 0.19));
  const cols = Math.ceil(pegs / 2), mstep = mr * 2 + 5;
  const fbW = cols * mstep + 6;
  const pegArea = bw - 2 * padX - idxW - fbW - 6;
  const d = Math.floor(Math.min(rh - 5, 46, pegArea / pegs - 3));
  const gap = Math.min(d * 0.5, (pegArea - pegs * d) / pegs);
  const pegsW = pegs * d + (pegs - 1) * gap;
  const gx = padX + idxW + (pegArea - pegsW) / 2;
  const fx = bw - padX - fbW + 4;
  const y0 = F + LR;
  const bh = y0 + R * rh + 6 + keyH + F;
  return { R, rh, d, gap, gx, fx, mr, mstep, cols, bw, bh, padX, idxW, keyH, F, LR, y0, pegsW };
}

/** A peg's centre x (slot i). */
export const cbPegX = (X: CbLayout, i: number) => X.gx + i * (X.d + X.gap) + X.d / 2;
/** Row t's centre y (t = −1 the code row, 0 … the tries). */
export const cbRowY = (X: CbLayout, t: number) => X.y0 + (t + 1) * X.rh + X.rh / 2;

/* ================================ The picture ================================ */

export type CbPegMark = "bead" | "ring" | "none";

export interface CbBoardRow {
  pegs: number[];
  /** The marks, or null while the server's answer is on its way. */
  marks: [number, number] | null;
  /** Marks shown so far (0 … pegs, eased), for the landing; absent: all. */
  shown?: number;
  /** 0 … 1 drop-in; absent: 1. */
  k?: number;
  /** The reveal's per-peg truth. */
  truth?: CbPegMark[];
}

export interface CbBoardState {
  pegs: number;
  tries: number;
  /** The code, once it may be shown (cracked, the reveal, or a practice loss). */
  code: number[] | null;
  rows: CbBoardRow[];
  /** The current row's draft (null: an empty hole). */
  cur: (number | null)[];
  /** Per placed draft peg, its drop-in 0 … 1. */
  curK?: number[];
  finish: "win" | "loss" | null;
  reveal: boolean;
  /** The lid, 0 shut … 1 up. */
  lid: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);

/** The picture of the board in a layout (the mockup's `scene`). */
export function codebreakerSpec(X: CbLayout, st: CbBoardState): CbBoardSpec {
  const fin = st.finish;
  const open = clamp(st.lid, 0, 1);
  const sp: CbBoardSpec = {
    w: X.bw,
    h: X.bh,
    F: X.F,
    plate: [X.F, X.y0 - 4, X.bw - X.F, X.bh - X.F],
    lid: { x0: X.gx - 7, x1: X.gx + X.pegsW + 7, y0: X.y0 + 3, y1: X.y0 + X.rh - 3, open },
    lock: { x: X.padX + X.idxW / 2, y: X.y0 + X.rh / 2, sz: Math.min(28, X.rh - 8), open: fin === "win" || st.reveal ? clamp((open - 0.2) / 0.6, 0, 1) : 0, red: fin === "loss" },
    slots: [],
    pegs: [],
    marks: [],
    pits: [],
    inlays: [],
    rules: [],
    hi: null,
    keyStrip: [X.F + 4, X.bh - X.F - X.keyH - 2, X.bw - X.F - 4, X.bh - X.F - 2],
    key: [],
    light: fin === "win" ? "win" : fin === "loss" ? "loss" : st.reveal ? "reveal" : "play",
  };
  const cy = X.y0 + X.rh / 2;
  for (let i = 0; i < st.pegs; i++) {
    const x = cbPegX(X, i);
    sp.slots.push([x, cy, X.d]);
    if (st.code && open > 0) sp.pegs.push({ x, y: cy, d: X.d, c: st.code[i]!, k: 1, smoky: false });
  }
  const winRow = fin === "win" ? st.rows.length - 1 : -1;
  for (let t = 0; t < st.tries; t++) {
    const y = X.y0 + (t + 1) * X.rh;
    const my = y + X.rh / 2;
    sp.rules.push(y);
    const row = st.rows[t];
    const isCur = !fin && !st.reveal && t === st.rows.length;
    if (isCur) sp.hi = { y0: y + 2, y1: y + X.rh - 2, kind: "cur" };
    if (t === winRow) sp.hi = { y0: y + 2, y1: y + X.rh - 2, kind: "win" };
    for (let i = 0; i < st.pegs; i++) {
      const x = cbPegX(X, i);
      sp.slots.push([x, my, X.d]);
      if (row) {
        const truth = row.truth?.[i];
        sp.pegs.push({ x, y: my, d: X.d, c: row.pegs[i]!, k: row.k ?? 1, smoky: truth === "none" });
        if (truth && truth !== "none") {
          const r = Math.max(4.5, X.d * 0.15);
          sp.marks.push({ x: x + X.d * 0.4, y: my + X.d * 0.36, r, kind: truth, k: 1 });
        }
      } else if (isCur && st.cur[i] != null) {
        sp.pegs.push({ x, y: my, d: X.d, c: st.cur[i]!, k: st.curK?.[i] ?? 1, smoky: false });
      }
    }
    sp.inlays.push([X.fx - 6, y + 3, X.fx + X.cols * X.mstep + 1, y + X.rh - 3]);
    const marks = row?.marks ?? null;
    const shown = marks ? (row?.shown ?? st.pegs) : 0;
    for (let i = 0; i < st.pegs; i++) {
      const mx = X.fx + (i % X.cols) * X.mstep + X.mr;
      const mmy = my + (Math.floor(i / X.cols) - 0.5) * X.mstep;
      const kind = marks ? (i < marks[0] ? "bead" : i < marks[0] + marks[1] ? "ring" : "dash") : null;
      const k = clamp(shown - i, 0, 1);
      if (kind && k > 0) sp.marks.push({ x: mx, y: mmy, r: X.mr, kind, k: kind === "dash" ? 1 : 0.4 + 0.6 * ease(k) });
      else sp.pits.push([mx, mmy, X.mr * 0.45]);
    }
  }
  sp.rules.push(X.y0 + (st.tries + 1) * X.rh);
  const ky = X.bh - X.F - X.keyH / 2 - 1;
  const segW = (X.bw - 2 * X.F - 12) / 3;
  (["bead", "ring", "dash"] as const).forEach((kind, i) => sp.key.push({ x: X.F + 6 + i * segW + 14, y: ky, r: 6.5, kind, k: 1 }));
  return sp;
}

/** Where the key's words sit (x of each word's left, y of its middle). */
export function codebreakerKeyWords(X: CbLayout): { x: number; y: number; text: string }[] {
  const segW = (X.bw - 2 * X.F - 12) / 3;
  const ky = X.bh - X.F - X.keyH / 2 - 1;
  return ["right place", "wrong place", "not in code"].map((text, i) => ({ x: X.F + 6 + i * segW + 26, y: ky, text }));
}

/* ================================ The 2D painter ================================ */

/** The board's own colours (game art, DESIGN.md section 9; never page chrome). */
const ART = {
  walnut: "#3b2414", // design-lint-ignore: game art (the walnut case)
  walnutHi: "#6a4426", // design-lint-ignore: game art (the case's lit edge)
  walnutLo: "#1e1008", // design-lint-ignore: game art (the case's shade)
  brassLo: "#6a4a16", // design-lint-ignore: game art (the brass's shade)
  brass: "#a47a36", // design-lint-ignore: game art (the brass)
  brassHi: "#c9a05a", // design-lint-ignore: game art (the brass's lit side)
  rule: "rgb(52 32 6 / 0.6)", // design-lint-ignore: game art (an engraved line)
  ruleHi: "rgb(255 236 190 / 0.24)", // design-lint-ignore: game art (an engraved line's lip)
  well: "#0f0904", // design-lint-ignore: game art (a hole's well)
  ebony: "#0e0b08", // design-lint-ignore: game art (the marks box)
  gold: "#e2c07a", // design-lint-ignore: game art (the marks' gold)
  goldHi: "#fff0c4", // design-lint-ignore: game art (a bead's light)
  goldLo: "#8a6420", // design-lint-ignore: game art (a bead's shade)
  rimHi: "#fbe7b0", // design-lint-ignore: game art (a peg's gold rim, lit)
  rimLo: "#5e3f0e", // design-lint-ignore: game art (a peg's gold rim, shade)
  cur: "rgb(255 250 238 / 0.9)", // design-lint-ignore: game art (the current row's outline)
  winGold: "#ffd27a", // design-lint-ignore: game art (the winning row's outline)
  red: "#ff5a6e", // design-lint-ignore: game art (the padlock's red light)
  steel: "#d9dde3", // design-lint-ignore: game art (the padlock)
  steelLo: "#7b818b", // design-lint-ignore: game art (the padlock's shade)
  glyph: "#f6f4ef", // design-lint-ignore: game art (a peg's white shape)
} as const;

/**
 * The brass's hot spot: where the lamp sits over the board (a share of its width and height) and its peak, a warm cream
 * at 42% over the brass, toned down from the mockup's white so the empty rows and the lit row number read under it.
 */
const HOT_SPOT = { x: 0.3, y: 0.2, a: 0.42 } as const;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A small fixed hash (0 … 1) for the brushing and the grain: the same streaks every frame, no randomness. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** The peg's size as it drops in. */
const pegRadius = (p: Pick<CbPegDraw, "d" | "k">) => (p.d / 2) * (p.k <= 0 ? 0 : 0.55 + 0.45 * ease(p.k));

/** A peg's soft shadow on the brass, cast down and right of the lamp. */
export function drawCbPegShadow(ctx: CanvasRenderingContext2D, p: Pick<CbPegDraw, "x" | "y" | "d" | "k" | "smoky">): void {
  const r = pegRadius(p);
  if (r <= 0.5) return;
  const cx = p.x + r * 0.16, cy = p.y + r * 0.24;
  const g = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r * 1.22);
  const a = p.smoky ? 0.25 : 0.55;
  g.addColorStop(0, `rgb(24 12 2 / ${a})`); // design-lint-ignore: game art (a peg's shadow)
  g.addColorStop(1, "rgb(24 12 2 / 0)"); // design-lint-ignore: game art (a peg's shadow)
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.22, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * One glass peg, `d` across at (x, y), as the mockup's render draws it: a gold rim lit at its upper left, a dark seat
 * inside it, the deep glass body (lighter where the light passes through at its lower right, darker under the rim), the
 * white shape, and the glass's shine (a crescent on its lit side, a bright point and the window's soft reflection).
 * `shadow`: its shadow on the brass too (the 3D view paints shadows into the brass instead).
 */
export function drawCbPeg(ctx: CanvasRenderingContext2D, p: Pick<CbPegDraw, "x" | "y" | "d" | "c" | "k" | "smoky">, shadow = true): void {
  const art = CB_PEG_ART[p.c] ?? CB_PEG_ART[0]!;
  const r = pegRadius(p);
  if (r <= 0.5) return;
  ctx.save();
  if (shadow) drawCbPegShadow(ctx, p);
  if (p.smoky) ctx.globalAlpha = 0.5;
  const { x, y } = p;
  // The gold rim: a metal ring lit at its upper left.
  const rim = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  rim.addColorStop(0, ART.rimHi);
  rim.addColorStop(0.45, ART.gold);
  rim.addColorStop(1, ART.rimLo);
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // The seat: a dark hairline between the rim and the glass.
  ctx.fillStyle = "#1c1206"; // design-lint-ignore: game art (a peg's seat)
  ctx.beginPath();
  ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  // The glass body.
  const R = r * 0.86;
  const body = ctx.createRadialGradient(x + R * 0.22, y + R * 0.3, R * 0.05, x, y, R);
  body.addColorStop(0, art.hi);
  body.addColorStop(0.42, art.base);
  body.addColorStop(0.86, art.base);
  body.addColorStop(1, art.lo);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fill();
  // The rim's shade on the glass at its upper left.
  const shade = ctx.createLinearGradient(x - R, y - R, x + R * 0.2, y + R * 0.2);
  shade.addColorStop(0, "rgb(0 0 0 / 0.32)"); // design-lint-ignore: game art (the glass's shade)
  shade.addColorStop(0.5, "rgb(0 0 0 / 0)"); // design-lint-ignore: game art (the glass's shade)
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fill();
  // The white shape, set a hair into the glass (a soft dark edge below it).
  const s = R * 0.62;
  const path = cbGlyphPath(art.glyph);
  const shape = (dy: number) => {
    ctx.beginPath();
    if (path.ring) {
      ctx.arc(x, y + dy, path.ring[0] * s, 0, Math.PI * 2);
      ctx.arc(x, y + dy, path.ring[1] * s, 0, Math.PI * 2, true);
    }
    for (const poly of path.polys) {
      poly.forEach(([gx, gy], i) => (i ? ctx.lineTo(x + gx * s, y + dy + gy * s) : ctx.moveTo(x + gx * s, y + dy + gy * s)));
      ctx.closePath();
    }
  };
  ctx.fillStyle = "rgb(0 0 0 / 0.3)"; // design-lint-ignore: game art (the shape's edge in the glass)
  shape(Math.max(0.6, R * 0.05));
  ctx.fill("evenodd");
  ctx.fillStyle = ART.glyph;
  shape(0);
  ctx.fill("evenodd");
  // The shine: a crescent along the lit side, the window's soft square at the lower right, and one bright point.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.clip();
  const cres = ctx.createRadialGradient(x - R * 0.42, y - R * 0.46, 0, x - R * 0.42, y - R * 0.46, R * 0.62);
  cres.addColorStop(0, "rgb(255 255 255 / 0.5)"); // design-lint-ignore: game art (the glass's shine)
  cres.addColorStop(1, "rgb(255 255 255 / 0)"); // design-lint-ignore: game art (the glass's shine)
  ctx.fillStyle = cres;
  ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.translate(x + R * 0.42, y + R * 0.36);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "rgb(255 255 255 / 0.22)"; // design-lint-ignore: game art (the window's reflection)
  roundRect(ctx, -R * 0.16, -R * 0.16, R * 0.32, R * 0.32, R * 0.05);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgb(255 255 255 / 0.95)"; // design-lint-ignore: game art (the glass's bright point)
  ctx.beginPath();
  ctx.arc(x - R * 0.5, y - R * 0.44, Math.max(0.8, R * 0.07), 0, Math.PI * 2);
  ctx.fill();
  // The rim's own glint where the lamp catches it.
  ctx.strokeStyle = "rgb(255 248 225 / 0.7)"; // design-lint-ignore: game art (the rim's glint)
  ctx.lineWidth = Math.max(0.6, r * 0.04);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.95, Math.PI * 1.05, Math.PI * 1.45);
  ctx.stroke();
  if (p.smoky) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = "#1a1410"; // design-lint-ignore: game art (the reveal's smoke)
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A mark: a gold bead (right place), a gold ring (wrong place) or an engraved dash (not in code). */
export function drawCbMark(ctx: CanvasRenderingContext2D, m: CbMarkDraw): void {
  const r = m.r * (m.kind === "dash" ? 1 : m.k);
  if (r <= 0.3) return;
  ctx.save();
  if (m.kind === "dash") {
    ctx.strokeStyle = ART.gold;
    ctx.globalAlpha = 0.85;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.6, r * 0.32);
    ctx.beginPath();
    ctx.moveTo(m.x - r * 0.65, m.y);
    ctx.lineTo(m.x + r * 0.65, m.y);
    ctx.stroke();
  } else if (m.kind === "bead") {
    const g = ctx.createRadialGradient(m.x - r * 0.35, m.y - r * 0.4, r * 0.08, m.x, m.y, r);
    g.addColorStop(0, ART.goldHi);
    g.addColorStop(0.5, ART.gold);
    g.addColorStop(1, ART.goldLo);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const g = ctx.createLinearGradient(m.x, m.y - r, m.x, m.y + r);
    g.addColorStop(0, ART.goldHi);
    g.addColorStop(1, ART.goldLo);
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(1.8, r * 0.42);
    ctx.beginPath();
    ctx.arc(m.x, m.y, r * 0.74, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A dark well with a lit lip: an empty peg hole (the toned-down brass lets these read). */
function drawWell(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  // The countersink: brass falling away into the hole, its far (lower right) side catching the light.
  const lip = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  lip.addColorStop(0, "rgb(40 24 4 / 0.55)"); // design-lint-ignore: game art (a hole's shaded side)
  lip.addColorStop(1, "rgb(255 232 180 / 0.6)"); // design-lint-ignore: game art (a hole's lit side)
  ctx.fillStyle = lip;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.28, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x + r * 0.2, y + r * 0.25, r * 0.1, x, y, r);
  g.addColorStop(0, "#3a2a1a"); // design-lint-ignore: game art (a hole's well)
  g.addColorStop(1, ART.well);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawPadlock(ctx: CanvasRenderingContext2D, lock: CbBoardSpec["lock"]): void {
  const s = lock.sz;
  const x = lock.x, y = lock.y + s * 0.12;
  const bw = s * 0.78, bh = s * 0.56;
  ctx.save();
  // The shackle (swings up and off to the left as it opens).
  ctx.strokeStyle = ART.steel;
  ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.lineCap = "round";
  ctx.beginPath();
  const lift = lock.open * s * 0.22;
  ctx.translate(x - bw * 0.24, y - bh / 2 - lift);
  ctx.rotate(-lock.open * 0.7);
  ctx.arc(bw * 0.24, -s * 0.02, bw * 0.28, Math.PI, 0);
  ctx.lineTo(bw * 0.52, lock.open > 0 ? -s * 0.02 : s * 0.06);
  ctx.moveTo(-bw * 0.04, -s * 0.02);
  ctx.lineTo(-bw * 0.04, s * 0.06);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.shadowColor = lock.red ? ART.red : "rgb(20 10 2 / 0.55)"; // design-lint-ignore: game art (the padlock's shadow)
  ctx.shadowBlur = lock.red ? s * 0.6 : s * 0.15;
  ctx.shadowOffsetY = lock.red ? 0 : s * 0.06;
  const g = ctx.createLinearGradient(x, y - bh / 2, x, y + bh / 2);
  g.addColorStop(0, lock.red ? "#ffb0bb" : ART.steel); // design-lint-ignore: game art (the padlock's red light)
  g.addColorStop(1, lock.red ? "#a8243a" : ART.steelLo); // design-lint-ignore: game art (the padlock's red light)
  ctx.fillStyle = g;
  roundRect(ctx, x - bw / 2, y - bh / 2, bw, bh, s * 0.1);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#1b1206"; // design-lint-ignore: game art (the keyhole)
  ctx.beginPath();
  ctx.arc(x, y - bh * 0.06, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - s * 0.03, y - bh * 0.06, s * 0.06, bh * 0.28);
}

/**
 * The polished brass plate with its light: a warm hot spot at the upper left (HOT_SPOT, toned down) falling off to darker
 * edges, horizontal brushing, and bevelled metal edges (a lit top and left, a shaded foot and right).
 */
function drawBrass(ctx: CanvasRenderingContext2D, sp: CbBoardSpec): void {
  const [px0, , px1, py1] = sp.plate;
  const py0 = sp.F;
  const pw = px1 - px0, ph = py1 - py0;
  ctx.save();
  roundRect(ctx, px0, py0, pw, ph, 6);
  ctx.clip();
  // The metal: lit from above, shaded towards its foot.
  const base = ctx.createLinearGradient(px0, py0, px0 + pw * 0.35, py1);
  base.addColorStop(0, ART.brassHi);
  base.addColorStop(0.5, ART.brass);
  base.addColorStop(1, ART.brassLo);
  ctx.fillStyle = base;
  ctx.fillRect(px0, py0, pw, ph);
  // The hot spot and its falloff.
  const hx = px0 + pw * HOT_SPOT.x, hy = py0 + ph * HOT_SPOT.y;
  const reach = Math.hypot(pw, ph) * 0.62;
  const lift = sp.light === "win" ? 0.08 : 0;
  const hot = ctx.createRadialGradient(hx, hy, 0, hx, hy, reach);
  hot.addColorStop(0, `rgb(255 228 172 / ${(HOT_SPOT.a + lift).toFixed(2)})`); // design-lint-ignore: game art (the lamp's hot spot)
  hot.addColorStop(0.3, `rgb(255 214 150 / ${((HOT_SPOT.a + lift) * 0.45).toFixed(2)})`); // design-lint-ignore: game art (the lamp's falloff)
  hot.addColorStop(1, "rgb(255 214 150 / 0)"); // design-lint-ignore: game art (the lamp's falloff)
  ctx.fillStyle = hot;
  ctx.fillRect(px0, py0, pw, ph);
  // The brushing: fine horizontal streaks, light and dark, every row its own.
  for (let y = py0; y < py1; y += 1) {
    const n = hash(Math.round(y * 3.7));
    if (n < 0.35) continue;
    const a = 0.025 + (n - 0.35) * 0.09;
    ctx.fillStyle = n > 0.7 ? `rgb(255 244 218 / ${a.toFixed(3)})` : `rgb(46 28 6 / ${a.toFixed(3)})`; // design-lint-ignore: game art (the brass's brushing)
    const x0 = px0 + hash(y * 1.3) * pw * 0.4;
    ctx.fillRect(x0, y, pw * (0.6 + hash(y * 2.1) * 0.4), 1);
  }
  // The falloff to the edges (the plate darkens away from the lamp, as polished metal does).
  const vg = ctx.createRadialGradient(hx, hy, reach * 0.35, px0 + pw * 0.5, py0 + ph * 0.55, Math.hypot(pw, ph) * 0.75);
  vg.addColorStop(0, "rgb(30 16 2 / 0)"); // design-lint-ignore: game art (the brass's falloff)
  vg.addColorStop(1, "rgb(30 16 2 / 0.5)"); // design-lint-ignore: game art (the brass's falloff)
  ctx.fillStyle = vg;
  ctx.fillRect(px0, py0, pw, ph);
  // The hinge bar across the top, where the lid's hinge sits.
  const hb = Math.max(4, sp.lid.y0 - py0 - 4);
  const bar = ctx.createLinearGradient(0, py0, 0, py0 + hb);
  bar.addColorStop(0, "#2a1a08"); // design-lint-ignore: game art (the hinge bar)
  bar.addColorStop(1, "#4a3212"); // design-lint-ignore: game art (the hinge bar)
  ctx.fillStyle = bar;
  ctx.fillRect(px0, py0, pw, hb);
  ctx.fillStyle = "rgb(255 232 180 / 0.35)"; // design-lint-ignore: game art (the hinge bar's lit edge)
  ctx.fillRect(px0, py0 + hb, pw, 1);
  ctx.restore();
  // The bevelled edges: a lit lip along the top and left, a shaded one along the foot and right.
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgb(255 238 196 / 0.55)"; // design-lint-ignore: game art (the brass's lit bevel)
  ctx.beginPath();
  ctx.moveTo(px0 + 0.75, py1 - 6);
  ctx.lineTo(px0 + 0.75, py0 + 0.75);
  ctx.lineTo(px1 - 6, py0 + 0.75);
  ctx.stroke();
  ctx.strokeStyle = "rgb(30 16 2 / 0.7)"; // design-lint-ignore: game art (the brass's shaded bevel)
  ctx.beginPath();
  ctx.moveTo(px1 - 0.75, py0 + 6);
  ctx.lineTo(px1 - 0.75, py1 - 0.75);
  ctx.lineTo(px0 + 6, py1 - 0.75);
  ctx.stroke();
  ctx.restore();
}

/** The walnut case: a dark, grained frame with a lit outer edge. */
function drawCase(ctx: CanvasRenderingContext2D, sp: CbBoardSpec): void {
  const wg = ctx.createLinearGradient(0, 0, sp.w, sp.h);
  wg.addColorStop(0, ART.walnutHi);
  wg.addColorStop(0.5, ART.walnut);
  wg.addColorStop(1, ART.walnutLo);
  ctx.fillStyle = wg;
  roundRect(ctx, 0, 0, sp.w, sp.h, 14);
  ctx.fill();
  ctx.save();
  roundRect(ctx, 0, 0, sp.w, sp.h, 14);
  ctx.clip();
  for (let x = 0; x < sp.w; x += 2) {
    const n = hash(x * 0.7 + 5);
    if (n < 0.5) continue;
    ctx.fillStyle = `rgb(10 4 0 / ${(0.08 + (n - 0.5) * 0.3).toFixed(3)})`; // design-lint-ignore: game art (the walnut's grain)
    ctx.fillRect(x, 0, 1, sp.h);
  }
  ctx.restore();
  ctx.strokeStyle = "rgb(255 220 170 / 0.18)"; // design-lint-ignore: game art (the case's lit edge)
  ctx.lineWidth = 1;
  roundRect(ctx, 0.5, 0.5, sp.w - 1, sp.h - 1, 14);
  ctx.stroke();
}

/**
 * Everything flat on the board: the case, the brass, the engraved lines, the marks boxes, the lit row, the holes, the
 * marks' empty pits and the key strip. `pegShadows`: the pegs' shadows too (the 3D view's brass carries them, so every
 * tier shows them).
 */
export function drawCodebreakerBase(ctx: CanvasRenderingContext2D, sp: CbBoardSpec, pegShadows: boolean): void {
  drawCodebreakerPlate(ctx, sp);
  drawCodebreakerFittings(ctx, sp, pegShadows);
}

/** The case and the lit brass alone: they change only with the board's size and its light (the 3D view keeps a copy). */
export function drawCodebreakerPlate(ctx: CanvasRenderingContext2D, sp: CbBoardSpec): void {
  drawCase(ctx, sp);
  drawBrass(ctx, sp);
}

/** What sits on the brass and moves with the round (drawCodebreakerBase less the plate). */
export function drawCodebreakerFittings(ctx: CanvasRenderingContext2D, sp: CbBoardSpec, pegShadows: boolean): void {
  const [px0, , px1] = sp.plate;
  for (const y of sp.rules) {
    ctx.fillStyle = ART.rule;
    ctx.fillRect(px0 + 6, y - 1, px1 - px0 - 12, 1);
    ctx.fillStyle = ART.ruleHi;
    ctx.fillRect(px0 + 6, y, px1 - px0 - 12, 1);
  }
  // The ebony marks boxes, set into the brass (a shaded top edge, a lit foot).
  for (const [x0, y0, x1, y1] of sp.inlays) {
    ctx.fillStyle = ART.ebony;
    roundRect(ctx, x0, y0, x1 - x0, y1 - y0, 3);
    ctx.fill();
    ctx.fillStyle = "rgb(255 232 180 / 0.28)"; // design-lint-ignore: game art (the inlay's lit foot)
    ctx.fillRect(x0 + 2, y1, x1 - x0 - 4, 1);
  }
  // The lit row: the current row in a fine light outline, the winning row in gold.
  if (sp.hi) {
    const win = sp.hi.kind === "win";
    const col = win ? ART.winGold : ART.cur;
    ctx.save();
    ctx.fillStyle = win ? "rgb(255 210 122 / 0.16)" : "rgb(255 250 238 / 0.07)"; // design-lint-ignore: game art (the lit row's wash)
    roundRect(ctx, px0 + 3, sp.hi.y0, px1 - px0 - 6, sp.hi.y1 - sp.hi.y0, 3);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.shadowColor = win ? ART.winGold : "rgb(255 250 238 / 0.6)"; // design-lint-ignore: game art (the lit row's glow)
    ctx.shadowBlur = 6;
    ctx.stroke();
    ctx.restore();
  }
  for (const [x, y, d] of sp.slots) drawWell(ctx, x, y, Math.max(4, d * 0.16));
  // The marks box's empty pits: small dim dots (no lit lip, so a pit never reads as a ring).
  ctx.fillStyle = "#4a3f33"; // design-lint-ignore: game art (an empty mark pit)
  for (const [x, y, r] of sp.pits) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const [kx0, ky0, kx1, ky1] = sp.keyStrip;
  ctx.fillStyle = ART.ebony;
  roundRect(ctx, kx0, ky0, kx1 - kx0, ky1 - ky0, 4);
  ctx.fill();
  if (pegShadows) for (const p of sp.pegs) drawCbPegShadow(ctx, p);
}

/** The code row's lid: shut, a polished brass plate with a bevel; open, swung up off the row (a thin bar above it). */
function drawLid(ctx: CanvasRenderingContext2D, sp: CbBoardSpec): void {
  const lid = sp.lid;
  if (lid.open < 1) {
    const lh = (lid.y1 - lid.y0) * (1 - lid.open);
    const lg = ctx.createLinearGradient(lid.x0, lid.y0, lid.x1, lid.y0 + lh);
    lg.addColorStop(0, ART.brassHi);
    lg.addColorStop(0.55, ART.brass);
    lg.addColorStop(1, ART.brassLo);
    ctx.save();
    ctx.shadowColor = "rgb(20 10 2 / 0.6)"; // design-lint-ignore: game art (the lid's shadow)
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = lg;
    roundRect(ctx, lid.x0, lid.y0, lid.x1 - lid.x0, Math.max(2, lh), 3);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgb(255 236 190 / 0.45)"; // design-lint-ignore: game art (the lid's lit bevel)
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lid.x0 + 3, lid.y0 + 0.5);
    ctx.lineTo(lid.x1 - 3, lid.y0 + 0.5);
    ctx.stroke();
    ctx.strokeStyle = "rgb(40 24 6 / 0.7)"; // design-lint-ignore: game art (the lid's edge)
    roundRect(ctx, lid.x0 + 0.5, lid.y0 + 0.5, lid.x1 - lid.x0 - 1, Math.max(2, lh) - 1, 3);
    ctx.stroke();
  } else {
    ctx.fillStyle = ART.walnutLo;
    roundRect(ctx, lid.x0, sp.F - 2, lid.x1 - lid.x0, Math.max(3, lid.y0 - sp.F), 2);
    ctx.fill();
  }
}

/** Paints the whole board in the 2D fallback. `ratio` is the canvas's px a CSS px. */
export function drawCodebreakerBoard(ctx: CanvasRenderingContext2D, sp: CbBoardSpec, ratio: number): void {
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, sp.w, sp.h);
  drawCodebreakerBase(ctx, sp, true);
  drawLid(ctx, sp);
  for (const p of sp.pegs) drawCbPeg(ctx, p, false);
  for (const m of sp.marks) drawCbMark(ctx, m);
  drawPadlock(ctx, sp.lock);
  for (const m of sp.key) drawCbMark(ctx, m);
}
