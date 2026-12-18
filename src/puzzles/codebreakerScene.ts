/**
 * Codebreaker's board (Logic, Dec 2026; display only): the layout, the picture (CbBoardSpec) both views draw, and the 2D
 * painter, the fallback when the 3D board is off (reduced motion, Battery saver, the low-end step-down, no WebGL, a lost
 * context) and the intro picture's board.
 *
 * The look is Joe's signed round-3 mockup (PR 752, docs/mockups/new-games-dec-2026/src/pages/codebreaker.js): a brushed
 * brass ledger in a walnut case, the code under a lid with its padlock, a numbered row a try with an ebony marks box, and
 * the key at the foot. Joe's sign-off asked for the brass's hot spot toned down so the empty rows and the lit row number
 * read: the brass here is an even, satin plate with one broad, faint sheen (at most 10% white), and every empty hole and
 * mark pit is a dark well with a light lip. The row numbers, key words and CODE are DOM text over either view.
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
  brassLo: "#8a6526", // design-lint-ignore: game art (the brass's shade)
  brass: "#b68a3e", // design-lint-ignore: game art (the brass)
  brassHi: "#cfa65a", // design-lint-ignore: game art (the brass's lit side)
  rule: "rgb(60 38 10 / 0.55)", // design-lint-ignore: game art (an engraved line)
  ruleHi: "rgb(255 236 190 / 0.22)", // design-lint-ignore: game art (an engraved line's lip)
  well: "#120b04", // design-lint-ignore: game art (a hole's well)
  lip: "rgb(255 232 180 / 0.55)", // design-lint-ignore: game art (a hole's lit lip)
  ebony: "#0e0b08", // design-lint-ignore: game art (the marks box)
  gold: "#e2c07a", // design-lint-ignore: game art (the marks' gold)
  goldHi: "#fff0c4", // design-lint-ignore: game art (a bead's light)
  goldLo: "#8a6420", // design-lint-ignore: game art (a bead's shade)
  teal: "#2ed3b7", // design-lint-ignore: game art (the lit row's inlay)
  winGold: "#ffd27a", // design-lint-ignore: game art (the winning row's inlay)
  red: "#ff5a6e", // design-lint-ignore: game art (the padlock's red light)
  steel: "#d9dde3", // design-lint-ignore: game art (the padlock)
  steelLo: "#7b818b", // design-lint-ignore: game art (the padlock's shade)
  glyph: "rgb(255 255 255 / 0.88)", // design-lint-ignore: game art (a peg's etched shape)
} as const;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** One glass peg, `d` across at (x, y): a lit dome in its colour with its shape etched in white. */
export function drawCbPeg(ctx: CanvasRenderingContext2D, p: Pick<CbPegDraw, "x" | "y" | "d" | "c" | "k" | "smoky">): void {
  const art = CB_PEG_ART[p.c] ?? CB_PEG_ART[0]!;
  const r = (p.d / 2) * (p.k <= 0 ? 0 : 0.55 + 0.45 * ease(p.k));
  if (r <= 0.5) return;
  ctx.save();
  if (p.smoky) ctx.globalAlpha = 0.42;
  // The brass collar the peg sits in, and its shadow.
  ctx.fillStyle = "rgb(30 16 4 / 0.45)"; // design-lint-ignore: game art (a peg's shadow)
  ctx.beginPath();
  ctx.arc(p.x + r * 0.08, p.y + r * 0.14, r * 1.02, 0, Math.PI * 2);
  ctx.fill();
  const collar = ctx.createLinearGradient(p.x, p.y - r, p.x, p.y + r);
  collar.addColorStop(0, ART.goldHi);
  collar.addColorStop(1, ART.goldLo);
  ctx.fillStyle = collar;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  // The glass.
  const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.35, r * 0.1, p.x, p.y, r * 0.92);
  g.addColorStop(0, art.hi);
  g.addColorStop(0.45, art.base);
  g.addColorStop(1, art.lo);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  // The etched shape.
  const s = r * 0.5;
  const path = cbGlyphPath(art.glyph);
  ctx.fillStyle = ART.glyph;
  ctx.strokeStyle = "rgb(0 0 0 / 0.25)"; // design-lint-ignore: game art (an etching's edge)
  ctx.lineWidth = Math.max(0.6, r * 0.04);
  ctx.beginPath();
  if (path.ring) {
    ctx.arc(p.x, p.y, path.ring[0] * s, 0, Math.PI * 2);
    ctx.arc(p.x, p.y, path.ring[1] * s, 0, Math.PI * 2, true);
  }
  for (const poly of path.polys) {
    poly.forEach(([gx, gy], i) => (i ? ctx.lineTo(p.x + gx * s, p.y + gy * s) : ctx.moveTo(p.x + gx * s, p.y + gy * s)));
    ctx.closePath();
  }
  ctx.fill("evenodd");
  ctx.stroke();
  // The glass's sheen.
  const sh = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.42, 0, p.x - r * 0.35, p.y - r * 0.42, r * 0.42);
  sh.addColorStop(0, "rgb(255 255 255 / 0.75)"); // design-lint-ignore: game art (the glass's sheen)
  sh.addColorStop(1, "rgb(255 255 255 / 0)"); // design-lint-ignore: game art (the glass's sheen)
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  if (p.smoky) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#1a1410"; // design-lint-ignore: game art (the reveal's smoke)
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2);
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

/** A dark well with a lit lip: an empty peg hole or mark pit (the toned-down brass lets these read). */
function drawWell(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = ART.lip;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r * 1.12, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x, y - r * 0.25, r * 0.1, x, y, r);
  g.addColorStop(0, "#2a1a0a"); // design-lint-ignore: game art (a hole's well)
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
  if (lock.red) {
    ctx.shadowColor = ART.red;
    ctx.shadowBlur = s * 0.6;
  }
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

/** Paints the whole board in the 2D fallback. `ratio` is the canvas's px a CSS px. */
export function drawCodebreakerBoard(ctx: CanvasRenderingContext2D, sp: CbBoardSpec, ratio: number): void {
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, sp.w, sp.h);
  // The walnut case.
  const wg = ctx.createLinearGradient(0, 0, sp.w, sp.h);
  wg.addColorStop(0, ART.walnutHi);
  wg.addColorStop(0.5, ART.walnut);
  wg.addColorStop(1, ART.walnutLo);
  ctx.fillStyle = wg;
  roundRect(ctx, 0, 0, sp.w, sp.h, 14);
  ctx.fill();
  // The brass: an even satin plate, lit from the upper left, with one broad faint sheen (the toned-down hot spot).
  const [px0, py0, px1, py1] = sp.plate;
  void py0;
  ctx.save();
  roundRect(ctx, px0, sp.F, px1 - px0, py1 - sp.F, 6);
  ctx.clip();
  const bg = ctx.createLinearGradient(px0, py0, px1, py1);
  bg.addColorStop(0, ART.brassHi);
  bg.addColorStop(0.55, ART.brass);
  bg.addColorStop(1, ART.brassLo);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sp.w, sp.h);
  // Brushing: fine horizontal strokes.
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = "#fff4d8"; // design-lint-ignore: game art (the brass's brushing)
  ctx.lineWidth = 1;
  for (let y = py0; y < py1; y += 3) {
    ctx.beginPath();
    ctx.moveTo(px0, y + 0.5);
    ctx.lineTo(px1, y + 0.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const sheen = ctx.createRadialGradient(sp.w * 0.3, sp.h * 0.3, 0, sp.w * 0.3, sp.h * 0.3, sp.h * 0.7);
  sheen.addColorStop(0, sp.light === "win" ? "rgb(255 236 180 / 0.16)" : "rgb(255 240 210 / 0.1)"); // design-lint-ignore: game art (the brass's faint sheen)
  sheen.addColorStop(1, "rgb(255 240 210 / 0)"); // design-lint-ignore: game art (the brass's faint sheen)
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, sp.w, sp.h);
  ctx.restore();
  // The engraved lines between rows.
  for (const y of sp.rules) {
    ctx.fillStyle = ART.rule;
    ctx.fillRect(px0 + 6, y - 1, px1 - px0 - 12, 1);
    ctx.fillStyle = ART.ruleHi;
    ctx.fillRect(px0 + 6, y, px1 - px0 - 12, 1);
  }
  // The marks boxes.
  for (const [x0, y0, x1, y1] of sp.inlays) {
    ctx.fillStyle = ART.ebony;
    roundRect(ctx, x0, y0, x1 - x0, y1 - y0, 3);
    ctx.fill();
  }
  // The lit row's inlay.
  if (sp.hi) {
    const col = sp.hi.kind === "win" ? ART.winGold : ART.teal;
    ctx.save();
    ctx.fillStyle = sp.hi.kind === "win" ? "rgb(255 210 122 / 0.22)" : "rgb(46 211 183 / 0.14)"; // design-lint-ignore: game art (the lit row's wash)
    roundRect(ctx, px0 + 3, sp.hi.y0, px1 - px0 - 6, sp.hi.y1 - sp.hi.y0, 4);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.shadowColor = col;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();
  }
  // Every hole, then the pegs over them.
  for (const [x, y, d] of sp.slots) drawWell(ctx, x, y, Math.max(4, d * 0.16));
  // The marks box's empty pits: small dim dots (no lit lip, so a pit never reads as a ring).
  ctx.fillStyle = "#4a3f33"; // design-lint-ignore: game art (an empty mark pit)
  for (const [x, y, r] of sp.pits) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The code row's lid: shut, a brass plate with "?" holes; open, swung up off the row (drawn as a thin bar above it).
  const lid = sp.lid;
  if (lid.open < 1) {
    const lh = (lid.y1 - lid.y0) * (1 - lid.open);
    const lg = ctx.createLinearGradient(lid.x0, lid.y0, lid.x0, lid.y0 + lh);
    lg.addColorStop(0, ART.brassHi);
    lg.addColorStop(1, ART.brassLo);
    ctx.save();
    ctx.shadowColor = "rgb(20 10 2 / 0.6)"; // design-lint-ignore: game art (the lid's shadow)
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = lg;
    roundRect(ctx, lid.x0, lid.y0, lid.x1 - lid.x0, Math.max(2, lh), 3);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgb(60 38 10 / 0.6)"; // design-lint-ignore: game art (the lid's edge)
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.fillStyle = ART.walnutLo;
    roundRect(ctx, lid.x0, sp.F - 2, lid.x1 - lid.x0, Math.max(3, lid.y0 - sp.F), 2);
    ctx.fill();
  }
  for (const p of sp.pegs) drawCbPeg(ctx, p);
  for (const m of sp.marks) drawCbMark(ctx, m);
  drawPadlock(ctx, sp.lock);
  // The key strip.
  const [kx0, ky0, kx1, ky1] = sp.keyStrip;
  ctx.fillStyle = ART.ebony;
  roundRect(ctx, kx0, ky0, kx1 - kx0, ky1 - ky0, 4);
  ctx.fill();
  for (const m of sp.key) drawCbMark(ctx, m);
  // The case's inner edge over the brass.
  ctx.strokeStyle = "rgb(255 255 255 / 0.12)"; // design-lint-ignore: game art (the case's edge)
  ctx.lineWidth = 1;
  roundRect(ctx, 0.5, 0.5, sp.w - 1, sp.h - 1, 14);
  ctx.stroke();
}
