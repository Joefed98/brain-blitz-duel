/**
 * Vertigo's run summary on the answer reveal (Dec 2026; display only): the signed mockup's reveal board (#752, option B,
 * the page's courseMap): the course unrolled into three straight columns, read bottom to top, left to right, the deck's
 * width across and the distance up. Decks, glass, tiles (weak ones maroon with amber trim), sliding platforms, edge boost
 * strips and the gate are drawn from the dealt course; turns are marked beside the deck; the player's line is cyan on the
 * deck, white and dashed through the air (hops), amber where a boost burned; gems taken are cyan, missed ones are hollow
 * red; a fall is marked red where the Dart went over.
 */
import { VG_FINISH, VG_GAP, VG_GLASS, VG_MOVER, VG_MOVER_PW, VG_START, VG_TILE_COLS, VG_TILES, VG_U, type VgPiece } from "./vertigo";
import type { VgSummary, VgSummaryPoint } from "./vertigoSummary";
import { KIT, vgGround, vgImage } from "./vertigoArt.renderer";

type Ctx = CanvasRenderingContext2D;

const FONT = "'Archivo', system-ui, sans-serif";
const CYAN = "#3fd8ff";
const LINE = "#8af0ff";
const AIR = "#f2fdff";
const AMBER = "#ffb547";
const GEM = "#5fe4ff";
const MISS = "#ff8a9a";
const GOLD_PALE = "#ffe3a0";
/** The race's own board (24 Dec 2026): the signed stone road over the valley. */
const STONE = { edge: "#5E5341", light: "#EFE0BC", plain: "#CDB98F", line: "#1FA7E8", case: "#0E2A3A", air: "#FFFFFF", boost: "#F28A12", ink: "#FFF6E0", dark: "#12303A" } as const;
const N_COL = 3;
const PAD_X = 12;
const GAP_X = 10;
const TOP = 30;
const BOT = 34;

/** The board's height for a width (the mockup's board at 390 × 844 is 374 × 600). */
export function vgSummaryHeight(width: number): number {
  return Math.round(width * 1.6);
}

interface BoardMap {
  sA: number;
  lenCol: number;
  cw: number;
  colH: number;
  ky: number;
  kx: number;
  maxHw: number;
}

function mapFor(sum: VgSummary, w: number, h: number): BoardMap {
  const d = sum.deal;
  const fin = d.pieces[d.pieces.length - 1]!;
  const sA = d.s0 - Math.round(1.5 * VG_U);
  const sB = fin.s1 + Math.round(2.2 * VG_U);
  const lenCol = (sB - sA) / N_COL;
  const cw = (w - 2 * PAD_X - (N_COL - 1) * GAP_X) / N_COL;
  const colH = h - TOP - BOT;
  // vertigoRev 2: room for both roads of a split side by side.
  const maxHw = d.routes ? 2 * d.rules.hw : Math.floor((d.rules.hw * 5) / 4);
  return { sA, lenCol, cw, colH, ky: colH / lenCol, kx: (cw * 0.5) / (maxHw + 0.45 * VG_U), maxHw };
}

const colOf = (m: BoardMap, s: number) => Math.max(0, Math.min(N_COL - 1, Math.floor((s - m.sA) / m.lenCol)));
function at(m: BoardMap, s: number, u: number, c = colOf(m, s)): [number, number] {
  return [PAD_X + c * (m.cw + GAP_X) + m.cw / 2 + u * m.kx, TOP + m.colH - (s - m.sA - c * m.lenCol) * m.ky];
}

/** A span of the course cut at the columns' ends: [from, to, column]. */
function spans(m: BoardMap, a: number, b: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  let x = Math.max(a, m.sA);
  const end = Math.min(b, m.sA + N_COL * m.lenCol);
  while (x < end - 0.5) {
    const c = colOf(m, x + 1);
    const e = Math.min(end, m.sA + (c + 1) * m.lenCol);
    out.push([x, e, c]);
    x = e;
  }
  return out;
}

function boxAt(m: BoardMap, a: number, b: number, c: number, u0: number, u1: number): [number, number, number, number] {
  const p = at(m, a, u0, c), q = at(m, b, u1, c);
  return [Math.min(p[0], q[0]), q[1], Math.abs(q[0] - p[0]), p[1] - q[1]];
}

function drawPiece(ctx: Ctx, m: BoardMap, sum: VgSummary, p: VgPiece): void {
  const a = Math.max(p.s1, m.sA), b = p.s2;
  if (b <= a) return;
  const hw = Math.min(p.hw, m.maxHw);
  // vertigoRev 2: a route's (or an apron's) own middle in the shared course's frame.
  const mid = (p.route ? sum.deal.routes![p.route - 1]!.c : 0) + (p.cx ?? 0);
  const box = (bm: BoardMap, x: number, y: number, c: number, u0: number, u1: number) => boxAt(bm, x, y, c, u0 + mid, u1 + mid);
  for (const [x, y, c] of spans(m, a, b)) {
    if (p.kind === VG_GAP) {
      // The drop between two pieces: a faint shaft of the clouds below.
      const [bx, by, bw, bh] = box(m, x, y, c, -hw * 0.5, hw * 0.5);
      ctx.fillStyle = "rgba(230,220,255,0.12)";
      ctx.fillRect(bx, by, bw, bh);
      continue;
    }
    if (p.kind === VG_MOVER) {
      // The platform at the middle of its swing, the swing dashed across.
      const pw = Math.floor((sum.deal.rules.hw * VG_MOVER_PW) / 100);
      const [bx, by, bw, bh] = box(m, x + VG_U * 0.15, y - VG_U * 0.15, c, -pw, pw);
      ctx.fillStyle = "#34b0c0";
      ctx.fillRect(bx, by, bw, bh);
      const q = at(m, (x + y) / 2, 0, c);
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(q[0] - (p.swing + pw) * m.kx, q[1]);
      ctx.lineTo(q[0] + (p.swing + pw) * m.kx, q[1]);
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    const [bx, by, bw, bh] = box(m, x, y, c, -hw, hw);
    const glass = p.kind === VG_GLASS;
    ctx.globalAlpha = glass ? 0.32 : 0.96;
    ctx.fillStyle = glass ? "#7fe3ff" : p.kind === VG_TILES ? "#2c2a6a" : p.kind === VG_FINISH ? "#e2c07a" : p.kind === VG_START ? "#2e3a86" : "#1e2668";
    ctx.fillRect(bx, by, bw, bh);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = glass ? "#bff6ff" : p.kind === VG_FINISH ? GOLD_PALE : CYAN;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx, by, bw, bh);
    if (p.strip) {
      const [sx, sy, sw, sh] = box(m, x, y, c, p.strip > 0 ? hw * 0.66 : -hw * 0.92, p.strip > 0 ? hw * 0.92 : -hw * 0.66);
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = AMBER;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.globalAlpha = 1;
    }
  }
  if (p.kind === VG_TILES && p.rowLen > 0) {
    const tw = (2 * p.hw) / VG_TILE_COLS;
    const inset = VG_U * 0.05;
    p.rows.forEach((bits, r) => {
      const s1 = p.s1 + r * p.rowLen, s2 = s1 + p.rowLen, c = colOf(m, (s1 + s2) / 2);
      for (let cc = 0; cc < VG_TILE_COLS; cc++) {
        const weak = ((bits >> cc) & 1) === 1;
        const u0 = -p.hw + tw * cc;
        const [bx, by, bw, bh] = box(m, s1 + inset, s2 - inset, c, u0 + inset, u0 + tw - inset);
        ctx.fillStyle = weak ? "#5a1a2a" : "#3a4aa0";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = weak ? AMBER : CYAN;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, bw, bh);
      }
    });
  }
  if (p.turn && !p.route) {
    // A turn arrow beside the deck, on the outside, curling the way the course bends.
    const q = at(m, (a + b) / 2, mid - p.turn * (hw + 0.28 * VG_U)), rr = 6, sd = p.turn;
    ctx.strokeStyle = GOLD_PALE;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(q[0], q[1] + rr);
    ctx.quadraticCurveTo(q[0], q[1] + rr - rr * 1.6, q[0] + sd * rr * 1.2, q[1] + rr - rr * 1.6);
    ctx.moveTo(q[0] + sd * rr * 1.2, q[1] - rr * 0.6 - 3.5);
    ctx.lineTo(q[0] + sd * (rr * 1.2 + 3.5), q[1] - rr * 0.6);
    ctx.lineTo(q[0] + sd * rr * 1.2, q[1] - rr * 0.6 + 3.5);
    ctx.stroke();
  }
}

/** The line's runs within one column: on the deck, in the air, boosting. */
function strokeRuns(ctx: Ctx, m: BoardMap, pts: VgSummaryPoint[], c: number, pick: (p: VgSummaryPoint) => boolean, style: () => void): void {
  let open = false;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const inCol = colOf(m, p.s) === c;
    if (!inCol || !pick(p)) {
      open = false;
      continue;
    }
    if (p.cut) open = false;
    const q = at(m, p.s, p.u, c);
    if (!open) {
      // Start from the previous point (when it is in this column) so the runs join up.
      const prev = pts[i - 1];
      if (prev && !p.cut && colOf(m, prev.s) === c) {
        const r = at(m, prev.s, prev.u, c);
        ctx.moveTo(r[0], r[1]);
        ctx.lineTo(q[0], q[1]);
      } else ctx.moveTo(q[0], q[1]);
      open = true;
    } else ctx.lineTo(q[0], q[1]);
  }
  style();
  ctx.stroke();
}

/** A block of the race's road: its paving (the play screen's own picture), its glass or its boards, and a kerb each side. */
function stonePiece(ctx: Ctx, m: BoardMap, sum: VgSummary, p: VgPiece): void {
  const a = Math.max(p.s1, m.sA);
  const b = p.s2;
  if (b <= a || p.kind === VG_GAP) return;
  const hw = Math.min(p.hw, m.maxHw);
  const mid = (p.route ? sum.deal.routes![p.route - 1]!.c : 0) + (p.cx ?? 0);
  const paving = vgGround("paving");
  const kit = vgImage("kit");
  const slab = (x: number, y: number, w: number, h: number, piece: "slab" | "weak0" | "weak1", plain: string) => {
    ctx.fillStyle = plain;
    ctx.fillRect(x, y, w, h);
    const [sx, sy, sw, sh] = KIT[piece];
    if (kit) ctx.drawImage(kit, sx, sy, sw, sh, x, y, w, h);
  };
  for (const [s1, s2, c] of spans(m, a, b)) {
    if (p.kind === VG_MOVER) {
      const pw = Math.floor((sum.deal.rules.hw * VG_MOVER_PW) / 100);
      const q = at(m, (s1 + s2) / 2, mid, c);
      ctx.strokeStyle = "rgba(255,246,224,0.75)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(q[0] - (p.swing + pw) * m.kx, q[1]);
      ctx.lineTo(q[0] + (p.swing + pw) * m.kx, q[1]);
      ctx.stroke();
      const [x, y, w, h] = boxAt(m, s1 + VG_U * 0.15, s2 - VG_U * 0.15, c, mid - pw, mid + pw);
      slab(x, y, w, h, "slab", STONE.plain);
      ctx.strokeStyle = STONE.edge;
      ctx.strokeRect(x, y, w, h);
      continue;
    }
    const [x, y, w, h] = boxAt(m, s1, s2, c, mid - hw, mid + hw);
    if (p.kind === VG_TILES && p.rowLen > 0) continue;
    // The shade it throws on the valley, then the road.
    ctx.fillStyle = "rgba(10,28,30,0.35)";
    ctx.fillRect(x + 3, y + 3, w, h);
    if (p.kind === VG_GLASS) {
      ctx.fillStyle = "rgba(186,232,240,0.62)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#E9FBFF";
    } else {
      ctx.fillStyle = STONE.plain;
      ctx.fillRect(x, y, w, h);
      if (paving) {
        // Two units of road to the picture's width, as on the course.
        const level = 2;
        const k = (m.kx * VG_U * paving.unitsW) / (paving.w >> level);
        ctx.save();
        ctx.translate(x, TOP + m.colH);
        ctx.scale(k, k);
        ctx.fillStyle = paving.levels[level]!;
        ctx.fillRect(0, (y - TOP - m.colH) / k, w / k, h / k);
        ctx.restore();
      }
      ctx.strokeStyle = STONE.light;
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const e of [x, x + w]) {
      ctx.moveTo(e, y);
      ctx.lineTo(e, y + h);
    }
    ctx.stroke();
    if (p.strip) {
      const [sx, sy, sw, sh] = boxAt(m, s1, s2, c, mid + (p.strip > 0 ? hw * 0.66 : -hw * 0.94), mid + (p.strip > 0 ? hw * 0.94 : -hw * 0.66));
      ctx.fillStyle = STONE.boost;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = STONE.ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let g = sy + sh - 3; g > sy + 3; g -= 7) {
        ctx.moveTo(sx + 1.2, g);
        ctx.lineTo(sx + sw / 2, g - 3);
        ctx.lineTo(sx + sw - 1.2, g);
      }
      ctx.stroke();
    }
  }
  if (p.kind !== VG_TILES || p.rowLen <= 0) return;
  const tw = (2 * p.hw) / VG_TILE_COLS;
  const inset = VG_U * 0.03;
  p.rows.forEach((bits, k) => {
    const s1 = p.s1 + k * p.rowLen;
    const s2 = s1 + p.rowLen;
    const c = colOf(m, (s1 + s2) / 2);
    for (let i = 0; i < VG_TILE_COLS; i++) {
      const weak = ((bits >> i) & 1) === 1;
      const u0 = mid - p.hw + tw * i;
      const [x, y, w, h] = boxAt(m, s1 + inset, s2 - inset, c, u0 + inset, u0 + tw - inset);
      slab(x, y, w, h, weak ? (k & 1 ? "weak0" : "weak1") : "slab", weak ? "#9A4A2A" : STONE.plain);
    }
  });
}

/** The race's board: the same three columns and the same line, on the signed stone road. */
function drawStoneSummary(ctx: Ctx, w: number, h: number, sum: VgSummary): void {
  const m = mapFor(sum, w, h);
  const d = sum.deal;
  const land = vgImage("valley");
  const back = ctx.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, "#8FB6B4");
  back.addColorStop(1, "#4F7A48");
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
  if (land) {
    const k = Math.min(land.width / w, land.height / h);
    ctx.drawImage(land, (land.width - w * k) / 2, (land.height - h * k) / 2, w * k, h * k, 0, 0, w, h);
  }
  ctx.fillStyle = "rgba(20,52,58,0.42)";
  ctx.fillRect(0, 0, w, h);
  // The way over from the head of one column to the foot of the next.
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = "rgba(255,246,224,0.7)";
  ctx.lineWidth = 1.4;
  for (let c = 0; c < N_COL - 1; c++) {
    const x = PAD_X + c * (m.cw + GAP_X) + m.cw / 2;
    ctx.beginPath();
    ctx.moveTo(x, TOP - 9);
    ctx.quadraticCurveTo(x + (m.cw + GAP_X) / 2, TOP - 21, x + m.cw + GAP_X, TOP - 9);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const p of d.pieces) stonePiece(ctx, m, sum, p);
  // The start line, and the gate as its two piers and gold line.
  for (const [s, gate] of [[d.s0, false], [d.gate, true]] as const) {
    const A = at(m, s, -d.rules.hw * 1.15);
    const B = at(m, s, d.rules.hw * 1.15);
    ctx.strokeStyle = gate ? "#FFCF5C" : STONE.ink;
    ctx.lineWidth = gate ? 4 : 3;
    ctx.beginPath();
    ctx.moveTo(A[0], A[1]);
    ctx.lineTo(B[0], B[1]);
    ctx.stroke();
    if (!gate) continue;
    for (const [x] of [A, B]) {
      ctx.fillStyle = STONE.plain;
      ctx.strokeStyle = STONE.edge;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.rect(x - 5, A[1] - 6, 10, 12);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let c = 0; c < N_COL; c++) {
    const run = (pick: (p: VgSummaryPoint) => boolean, col: string, wide: number, dash: number[] = []) => {
      ctx.setLineDash(dash);
      strokeRuns(ctx, m, sum.line, c, pick, () => {
        ctx.strokeStyle = col;
        ctx.lineWidth = wide;
      });
    };
    run((p) => !p.air, STONE.case, 5.6);
    run((p) => p.air, "rgba(14,42,58,0.65)", 5);
    run((p) => !p.air, STONE.line, 3);
    run((p) => p.boost, STONE.boost, 4);
    run((p) => p.air, STONE.air, 2.4, [3, 4]);
    ctx.setLineDash([]);
  }
  for (const f of sum.falls ?? []) {
    const q = at(m, f.s, Math.max(-m.maxHw, Math.min(m.maxHw, f.u)));
    for (const [col, wide] of [[STONE.ink, 6], ["#D3263A", 3]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(q[0] - 5, q[1] - 5);
      ctx.lineTo(q[0] + 5, q[1] + 5);
      ctx.moveTo(q[0] + 5, q[1] - 5);
      ctx.lineTo(q[0] - 5, q[1] + 5);
      ctx.stroke();
    }
  }
  const word = (x: number, y: number, text: string, col: string, size: number, align: CanvasTextAlign) => {
    ctx.font = `800 ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = STONE.dark;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = col;
    ctx.fillText(text, x, y);
  };
  const from = at(m, m.sA, 0, 0);
  const to = at(m, m.sA + N_COL * m.lenCol, 0, N_COL - 1);
  word(from[0], from[1] + 18, "Start", STONE.ink, 12, "center");
  word(to[0], to[1] - 8, "Finish", "#FFDD85", 12, "center");
  const keys = [[STONE.line, "Your line", false], [STONE.air, "Hop", true], [STONE.boost, "Boost", false]] as const;
  ctx.font = `800 11px ${FONT}`;
  const widths = keys.map(([, text]) => 26 + ctx.measureText(text).width);
  let x = w - PAD_X - widths.reduce((a, b) => a + b, 0) + 8;
  const y = h - 9;
  keys.forEach(([col, text, dash], i) => {
    for (const [c, wide] of [[STONE.dark, 5.4], [col, 2.8]] as const) {
      ctx.setLineDash(dash && c === col ? [3, 4] : []);
      ctx.strokeStyle = c;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x + 14, y - 4);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    word(x + 19, y, text, STONE.ink, 11, "left");
    x += widths[i]!;
  });
}

export function drawVertigoSummary(ctx: Ctx, w: number, h: number, sum: VgSummary): void {
  if (sum.falls) return drawStoneSummary(ctx, w, h, sum);
  const m = mapFor(sum, w, h);
  const d = sum.deal;
  const fin = d.pieces[d.pieces.length - 1]!;
  // The dusk behind the board.
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#0e0a30");
  g.addColorStop(0.45, "#2a1658");
  g.addColorStop(0.8, "#6a2a5e");
  g.addColorStop(1, "#a84a4e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Each column's faint lane and the hop over to the next.
  for (let c = 0; c < N_COL; c++) {
    const x0 = PAD_X + c * (m.cw + GAP_X);
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = "#0b0e2a";
    ctx.beginPath();
    ctx.roundRect(x0, TOP - 6, m.cw, m.colH + 12, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (c < N_COL - 1) {
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "rgba(185,178,255,0.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x0 + m.cw / 2, TOP - 9);
      ctx.quadraticCurveTo(x0 + m.cw / 2 + (m.cw + GAP_X) / 2, TOP - 21, x0 + m.cw / 2 + m.cw + GAP_X, TOP - 9);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const p of d.pieces) drawPiece(ctx, m, sum, p);
  // The start and the gate lines.
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "#fff0c4";
  ctx.lineWidth = 3;
  for (const s of [d.s0, d.gate]) {
    const A = at(m, s, -d.rules.hw * 1.2), B = at(m, s, d.rules.hw * 1.2);
    ctx.beginPath();
    ctx.moveTo(A[0], A[1]);
    ctx.lineTo(B[0], B[1]);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // The player's line: a soft glow under the deck runs, then the runs, the hops dashed white, the boosts amber.
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let c = 0; c < N_COL; c++) {
    strokeRuns(ctx, m, sum.line, c, (p) => !p.air, () => {
      ctx.strokeStyle = "rgba(63,216,255,0.35)";
      ctx.lineWidth = 7;
    });
    strokeRuns(ctx, m, sum.line, c, (p) => !p.air, () => {
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2.8;
    });
    ctx.setLineDash([3, 3]);
    strokeRuns(ctx, m, sum.line, c, (p) => p.air, () => {
      ctx.strokeStyle = AIR;
      ctx.lineWidth = 2.4;
    });
    ctx.setLineDash([]);
    strokeRuns(ctx, m, sum.line, c, (p) => p.boost, () => {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 4.2;
    });
  }
  // Where it went over: a red mark on the edge.
  if (sum.ended === 2 && sum.line.length) {
    const st = sum.state;
    const side = st.fallSide || (st.u >= 0 ? 1 : -1);
    const p = d.pieces[Math.max(0, Math.min(d.pieces.length - 1, st.pi))]!;
    const q = at(m, st.fs, side * Math.min(p.hw || d.rules.hw, m.maxHw));
    ctx.strokeStyle = "#ff4d5e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(q[0] - 5, q[1] - 5);
    ctx.lineTo(q[0] + 5, q[1] + 5);
    ctx.moveTo(q[0] + 5, q[1] - 5);
    ctx.lineTo(q[0] - 5, q[1] + 5);
    ctx.stroke();
  }
  // The gems: taken cyan, missed hollow red (vertigoRev 1).
  d.gems.forEach((gm, i) => {
    if (gm.s > fin.s1) return;
    const q = at(m, gm.s, gm.u), r = 4.6, got = sum.got[i];
    ctx.beginPath();
    ctx.moveTo(q[0], q[1] - r);
    ctx.lineTo(q[0] + r * 0.75, q[1]);
    ctx.lineTo(q[0], q[1] + r);
    ctx.lineTo(q[0] - r * 0.75, q[1]);
    ctx.closePath();
    ctx.fillStyle = got ? GEM : "#1a1240";
    ctx.fill();
    ctx.strokeStyle = got ? "#e6fcff" : MISS;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });
  // The labels and the key along the foot.
  const lab = (x: number, y: number, txt: string, col: string) => {
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0b0e2a";
    ctx.strokeText(txt, x, y);
    ctx.fillStyle = col;
    ctx.fillText(txt, x, y);
  };
  const st = at(m, m.sA, 0, 0), fn = at(m, m.sA + N_COL * m.lenCol, 0, N_COL - 1);
  lab(st[0], st[1] + 18, "Start", "#e7e3ff");
  lab(fn[0], fn[1] - 8, "Finish", GOLD_PALE);
  const keys: [string, string, boolean][] = [[LINE, "Your line", false], [AIR, "Hop", true], [AMBER, "Boost", false], [GEM, "Gem", false]];
  ctx.font = `700 11px ${FONT}`;
  const widths = keys.map(([, t]) => 18 + ctx.measureText(t).width + 8);
  let kx = w - PAD_X - widths.reduce((a, b) => a + b, 0) + 8;
  const ky = h - 9;
  for (let i = 0; i < keys.length; i++) {
    const [c, t, dash] = keys[i]!;
    ctx.setLineDash(dash ? [3, 3] : []);
    ctx.strokeStyle = c;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(kx, ky - 4);
    ctx.lineTo(kx + 14, ky - 4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#d8d4f0";
    ctx.textAlign = "left";
    ctx.fillText(t, kx + 18, ky);
    kx += widths[i]!;
  }
}
