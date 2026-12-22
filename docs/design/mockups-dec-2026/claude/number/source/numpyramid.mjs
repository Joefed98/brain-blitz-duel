import { readFileSync } from "node:fs";
import { Art, TOP, circle, g, path, rect, text } from "./kit.mjs";

const DEALS = JSON.parse(readFileSync(new URL("./deals.json", import.meta.url))).numpyramid;
/** Each pyramid has one colour: its fixed bricks deep, its loose stones and its tray the same hue, pale. */
const HUE = [
  { brick: "#E9A766", ledge: "#B4733C", ink: "#3A1E10", stone: "#FFE3BC", stoneLedge: "#D9A46C", well: "#4A2C47", tray: "#5A3247" },
  { brick: "#5FB8B0", ledge: "#2F7F7F", ink: "#07302F", stone: "#CFF5EC", stoneLedge: "#7DBDB2", well: "#26324F", tray: "#234355" },
];
const EITHER = { stone: "#FBF6EC", stoneLedge: "#C9BCA8", ink: "#2B2233", tray: "#3D2B4E" };
/** A shared stone's own colour: lilac, and sky for a pair's second link. */
const LINKS = [{ line: "#CDA3FF", face: "#E4CFFF", ledge: "#9C74D8", ink: "#2B1255", well: "#4B3A78" }, { line: "#7FD0FF", face: "#C6EAFF", ledge: "#5B9FD0", ink: "#06304E", well: "#24507A" }];
const GOLD = "#FFCB45";
const cellRC = (i) => { let r = 0; while ((r + 1) * (r + 2) / 2 <= i) r++; return [r, i - (r * (r + 1)) / 2]; };
const idx = (r, c) => (r * (r + 1)) / 2 + c;

/**
 * One screen. `s`: { deal, pair, put: [{cell: true}…] or [cells of A standing, cells of B], wrong: [{cell: value}, {…}], drag: { side, cell, from },
 * lit: rows of seams lit from the base up (−1 none), sums: light only true sums (0–1), cap, pulse }
 */
function screen(w, h, s) {
  const a = new Art(w, h), tall = h > 700, D = DEALS[s.deal], pair = D.pairs[s.pair ?? 0], k = (s.pair ?? 0) * 2;
  const P = [0, 1].map((q) => ({ ...D.pyramids[k + q], sol: D.solutions[k + q] })), common = !!pair.common;
  a.add(rect(0, 0, w, h, 0, a.lin([[0, "#3B3566"], [0.55, "#7A4F7C"], [1, "#C47B78"]])));

  // One brick size for both pyramids, from the room left over the trays and Check.
  const trays = common ? [P[0].tray] : P.map((p) => p.tray), wide = Math.max(P[0].rows, P[1].rows);
  const per = common ? Math.ceil(trays[0].length / 3) : 7, tRows = common ? 3 : 2;
  const gx = 5, gy = tall ? 7 : 6, tg = 6, bw = (w - 12 - gx * (wide - 1)) / wide, th = common ? (tall ? 50 : 42) : tall ? 54 : 46;
  const checkH = tall ? 48 : 44, bottom = tall ? 18 : 10, split = common ? 0 : 8, trayH = tRows * th + (tRows - 1) * tg + split;
  const checkY = h - bottom - checkH, trayY = checkY - (tall ? 14 : 9) - trayH, top = TOP + (tall ? 16 : 9), mid = pair.links.length > 1 ? (tall ? 36 : 28) : tall ? 26 : 18, foot = tall ? 20 : 12;
  const rows = P[0].rows + P[1].rows, bh = Math.min(bw * 0.92, (trayY - foot - top - mid - gy * (rows - 2)) / rows);
  const used = rows * bh + (rows - 2) * gy + mid, y0 = top + (trayY - foot - top - used) / 2;
  const oy = [y0, y0 + P[0].rows * (bh + gy) - gy + mid];
  const pos = (side, i) => { const [r, c] = cellRC(i); return [w / 2 - ((r + 1) * (bw + gx) - gx) / 2 + c * (bw + gx), oy[side] + r * (bh + gy)]; };
  const linkOf = (side, i) => pair.links.find((l) => (side ? l.b : l.a) === i);
  const val = (side, i) => P[side].givens[i] ?? (s.wrong?.[side]?.[i] !== undefined ? s.wrong[side][i] : s.put === "all" || s.put?.[side]?.includes(i) ? P[side].sol[i] : null);
  const holds = (side, i) => { const [r, c] = cellRC(i); if (r + 1 >= P[side].rows) return false; const v = [val(side, i), val(side, idx(r + 1, c)), val(side, idx(r + 1, c + 1))]; return v.every((x) => x !== null) && v[0] === v[1] + v[2]; };

  // The link: from the shared brick of one pyramid round to its twin.
  // It leaves under one brick and comes round the lower pyramid to its twin: straight in at the row's edge, or along the row gap above it.
  pair.links.forEach((l, q) => {
    const two = pair.links.length > 1, [ax, ay] = pos(0, l.a), [bx, by] = pos(1, l.b), [r, c] = cellRC(l.b);
    const right = two ? q === (pos(1, pair.links[1].b)[0] > pos(1, pair.links[0].b)[0] ? 1 : 0) : bx + bw / 2 > w / 2, dir = right ? 1 : -1;
    const gapY = oy[1] - mid + 2 + (two ? (mid - 4) * (q ? 0.74 : 0.34) : (mid - 2) / 2), side = right ? w - 9 : 9, R = 7;
    const outer = right ? c === r : c === 0, lastRow = l.a >= idx(P[0].rows - 1, 0), x0 = ax + bw / 2, y1 = ay + bh - (lastRow ? 2 : 0), sx = side > x0 ? 1 : -1;
    const ey = outer ? by + bh / 2 - 2 : by - gy / 2, end = outer ? (right ? bx + bw - 2 : bx + 2) : bx + bw / 2;
    const d = `M${x0} ${y1}V${gapY - R}Q${x0} ${gapY} ${x0 + sx * R} ${gapY}H${side - sx * R}Q${side} ${gapY} ${side} ${gapY + R}V${ey - R}Q${side} ${ey} ${side - dir * R} ${ey}H${end}${outer ? "" : "v6"}`;
    const col = s.pulse ? GOLD : LINKS[q].line;
    if (s.pulse) a.add(path(d, "none", { stroke: "#FFE7A6", "stroke-width": 14, opacity: 0.6 * s.pulse, filter: a.blur(5) }));
    if (two && q) a.add(path(d, "none", { stroke: "#4B3E6C", "stroke-width": 9, opacity: 0.9 }));
    a.add(path(d, "none", { stroke: col, "stroke-width": s.pulse ? 5 : 4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  });
  if (s.cap) for (const side of [0, 1]) {
    const [x, y] = pos(side, 0), cx = x + bw / 2, cy = y + bh / 2;
    a.add(circle(cx, cy, bw * 1.5, a.rad([[0, "#FFE9A8", 0.75 * s.cap], [0.45, "#FFC94D", 0.3 * s.cap], [1, "#FFC94D", 0]])), path(rays(cx, cy, bw / 2 + 12, tall ? 74 : 62), "none", { stroke: "#FFE7A6", "stroke-width": 4.5, "stroke-linecap": "round" }));
  }

  const stone = (x, y, W, H, v, face, ledge, ink, o = {}) => g([rect(x, y + 4, W, H - 4, 8, ledge), rect(x, y, W, H - 4, 8, face), text(x + W / 2, y + (H - 4) / 2, v, Math.min(H * 0.55, 32, (W - 8) / (String(v).length * 0.64)), ink, { st: 106 })], o);
  for (const side of [0, 1]) {
    const H = HUE[side], R = P[side].rows, seams = [];
    P[side].givens.forEach((given, i) => {
      const [x, y] = pos(side, i), v = val(side, i), lk = linkOf(side, i), L = lk && LINKS[pair.links.indexOf(lk)], [r] = cellRC(i);
      const cap = s.cap && i === 0;
      if (cap) a.add(rect(x - 5, y - 5, bw + 10, bh + 10, 13, "#FFD76A", { filter: a.blur(8), opacity: 0.9 }));
      if (v === null) {
        a.add(rect(x, y, bw, bh, 8, lk ? L.well : H.well));
        if (lk) a.add(rect(x + 1.75, y + 1.75, bw - 3.5, bh - 3.5, 7, "none", { stroke: L.line, "stroke-width": 3.5 }));
        if (s.drag && s.drag.side === side && s.drag.cell === i) a.add(rect(x + 1.5, y + 1.5, bw - 3, bh - 3, 7, "none", { stroke: "#FFFFFF", "stroke-width": 3 }));
      } else if (cap) a.add(stone(x, y, bw, bh, v, "#FFE08A", "#C98A16", "#4A2B00"));
      else if (lk) a.add(stone(x, y, bw, bh, v, L.face, L.ledge, L.ink));
      else if (given !== null) a.add(stone(x, y, bw, bh, v, H.brick, H.ledge, H.ink));
      else a.add(common ? stone(x, y, bw, bh, v, EITHER.stone, EITHER.stoneLedge, EITHER.ink) : stone(x, y, bw, bh, v, H.stone, H.stoneLedge, H.ink));
      // A seam sits under a brick whose two below add up to it.
      const up = R - 2 - r;
      if (r < R - 1 && ((s.lit !== undefined && up <= s.lit) || (s.sums && holds(side, i)))) {
        // Gold runs in the joints only: under the brick, and down between the two that make it. No digit is ever crossed.
        const o = s.sums ? s.sums : 1, hot = s.lit !== undefined && up === s.lit, yy = y + bh + gy / 2 - 1, xx = x + bw / 2, L2 = bw * 0.47, d = `M${xx - L2} ${yy}H${xx + L2}M${xx} ${yy}V${yy + bh * 0.72}`;
        seams.push(path(d, "none", { stroke: "#FFD76A", "stroke-width": hot ? 17 : 11, "stroke-linecap": "round", opacity: 0.6 * o, filter: a.blur(5) }), path(d, "none", { stroke: hot ? "#FFF6D6" : GOLD, "stroke-width": hot ? 5.5 : 5, opacity: o, "stroke-linecap": "round" }));
      }
    });
    a.add(...seams);
  }

  // The trays, each in its pyramid's colour; a stone in play leaves its place empty.
  const spent = trays.map((t, q) => {
    const vals = [];
    (common ? [0, 1] : [q]).forEach((side) => P[side].givens.forEach((gv, i) => { if (gv === null) { const lk = linkOf(side, i); if (lk && lk.from !== side) return; const v = val(side, i); if (v !== null) vals.push(v); } }));
    if (s.drag && (common || s.drag.side === q)) vals.push(s.drag.v);
    return t.map((v) => { const j = vals.indexOf(v); if (j < 0) return false; vals.splice(j, 1); return true; });
  });
  const done = s.lit !== undefined || s.sums;
  trays.forEach((t, q) => {
    const cw = (w - 12 - 12 - tg * (per - 1)) / per, H = common ? EITHER : HUE[q], lines = common ? 3 : 1, ty = trayY + q * (th + tg + split);
    a.add(rect(6, ty - 3, w - 12, lines * th + (lines - 1) * tg + 6, 13, H.tray, { opacity: 0.82 }));
    t.forEach((v, i) => {
      const r = Math.floor(i / per), inRow = Math.min(per, t.length - r * per), x = w / 2 - (inRow * (cw + tg) - tg) / 2 + (i % per) * (cw + tg), y = ty + r * (th + tg) + 2;
      if (spent[q][i]) a.add(rect(x, y, cw, th - 4, 8, "#000", { opacity: 0.18 }));
      else a.add(stone(x, y, cw, th - 4, v, H.stone, H.stoneLedge, H.ink, done ? { opacity: 0.6 } : {}));
    });
  });
  // Check: compact, in the middle, ready once both pyramids are full. It keeps its place, dimmed, in a finish.
  const full = [0, 1].every((q) => P[q].givens.every((_, i) => val(q, i) !== null)), cw = 132;
  const on = full && !done;
  a.add(rect(w / 2 - cw / 2, checkY + 4, cw, checkH - 4, 14, on ? "#B98524" : "#3F2B4F"), rect(w / 2 - cw / 2, checkY, cw, checkH - 4, 14, on ? GOLD : "#604A72"), text(w / 2, checkY + (checkH - 4) / 2, "Check", 19, on ? "#3A2300" : "#D3C3DE", done ? { opacity: 0.45 } : {}));
  // Two pairs a round: one pip each, beside Check.
  [0, 1].forEach((i) => a.add(circle(w - 34 + i * 18, checkY + (checkH - 4) / 2, 5.5, i < (s.pair ?? 0) || (i === (s.pair ?? 0) && s.lit !== undefined) ? GOLD : i === (s.pair ?? 0) ? "#FFFFFF" : "#5E3F62")));
  // A stone under the finger.
  if (s.drag) {
    const [x, y] = pos(s.drag.side, s.drag.cell), H = common ? EITHER : HUE[s.drag.side];
    a.add(g(stone(x + bw * 0.24, y + bh * 0.3, bw * 1.06, bh * 1.06, s.drag.v, H.stone, H.stoneLedge, H.ink), { filter: a.shadow(9, 8, 0.45) }));
  }
  return a;
}
/** Light thrown sideways into the open sky either side of a capstone, never over a brick or the header. */
function rays(x, y, rx, len) {
  let d = "";
  for (const dir of [-1, 1]) for (let i = -2; i <= 2; i++) { const t = i * 0.105, c = Math.cos(t) * dir, q = Math.sin(t), L = i % 2 ? len * 0.6 : len; d += `M${x + c * rx} ${y + q * rx}L${x + c * (rx + L)} ${y + q * (rx + L)}`; }
  return d;
}
const F = (s, left, total = 120) => (w, h) => ({ art: screen(w, h, s), time: { left, total } });
const N = "normal-41";
const lossPut = [[1, 3, 5, 7, 9, 11], [6, 7, 9]];
export const FRAMES = {
  start: F({ deal: N }, 120),
  mid: F({ deal: N, put: [[5, 7, 9, 11], [5, 8, 9]], drag: { side: 0, cell: 4, v: 35 } }, 78),
  "win-1": F({ deal: N, pair: 1, put: "all", lit: 1 }, 41),
  "win-2": F({ deal: N, pair: 1, put: "all", lit: 9, pulse: 0.8 }, 41),
  "win-3": F({ deal: N, pair: 1, put: "all", lit: 9, pulse: 1, cap: 1 }, 41),
  "loss-1": F({ deal: N, put: lossPut, sums: 0.001 }, 0),
  "loss-2": F({ deal: N, put: lossPut, sums: 0.55 }, 0),
  "loss-3": F({ deal: N, put: lossPut, sums: 1 }, 0),
  easy: F({ deal: "easy-41", put: [[5, 7], [4]] }, 92),
  expert: F({ deal: "expert-41", put: [[12, 11, 14], [6, 8, 9]] }, 63),
};
