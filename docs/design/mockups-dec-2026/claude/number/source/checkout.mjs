import { readFileSync } from "node:fs";
import { Art, TOP, circle, ellipse, g, path, rect, text } from "./kit.mjs";

const DEALS = JSON.parse(readFileSync(new URL("./deals.json", import.meta.url))).checkout;
/** Normal is the rules page's own worked deal; the others are dealt. */
const PAGE = { targets: [40, 56, 8, 81, 36], darts: [1, 2, 1, 3, 1] };
const STD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const C = { black: "#1D1C20", cream: "#F4E6C6", red: "#DB2B3F", green: "#1E9350", wire: "#D5D9DF", cyan: "#4DE8FF", gold: "#FFCB45", glow: "#5CFF9A" };
/** The board's rings as shares of its own radius: today's board exactly, so what is drawn is what a dart hits. */
const RING = { dOut: 0.835, dIn: 0.71, tOut: 0.525, tIn: 0.418, bOut: 0.1, bIn: 0.05 };
const A = (i) => ((i * 18 - 90) * Math.PI) / 180;

/**
 * One screen. `s`: { deal, on: active target (5 = all out), left: number remaining, used: darts thrown at it, closed: [wedge…], darts: [[wedge, ring, jx, jy]…],
 * aim: [wedge, ring, label], lamp: 0–1, gold: rings flashed gold from the bull out (0–6), thud: the last dart landing }
 */
function screen(w, h, s) {
  const a = new Art(w, h), tall = h > 700, D = DEALS[s.deal], st = D?.stages, wedges = st ? st[0].wedges : STD;
  const targets = st ? st.map((q) => q.target) : PAGE.targets, limits = st ? st.map((q) => q.maxDarts) : PAGE.darts, any = !!st?.[0].anyRing, exact = !!st?.[0].exactDarts, n = targets.length;
  const R = w / 2 - 6, cx = w / 2, lamp = s.lamp ?? 1, rowY = TOP + (tall ? 14 : 8), rowH = tall ? 122 : 80, btn = tall ? 58 : 52;
  const boardB = h - (tall ? 70 : 36), cy = boardB - R, LS = tall ? 1.5 : 0.95, lampY = cy - R - (tall ? 82 : 50);

  // A calm wall, one lamp, its pool of light on the board.
  a.add(rect(0, 0, w, h, 0, a.lin([[0, "#3B1F2C"], [1, "#24131F"]])));
  const pool = 0.12 + 0.88 * lamp;
  a.add(rect(0, 0, w, h, 0, a.rad([[0, "#C98A5C", 0.75 * pool], [0.5, "#8A4B45", 0.5 * pool], [1, "#3B1F2C", 0]], cx, cy - R * 0.35, R * 1.75, true)));
  a.add(path(`M${cx - 52 * LS} ${lampY + 6 * LS}L${cx - R * 1.02} ${cy}H${cx + R * 1.02}L${cx + 52 * LS} ${lampY + 6 * LS}Z`, a.lin([[0, "#FFDFA0", 0.5 * lamp], [0.7, "#FFDFA0", 0.06 * lamp], [1, "#FFDFA0", 0]]), { filter: a.blur(tall ? 12 : 9) }));
  // The lamp: cord, shade, bulb.
  a.add(rect(cx - 1.5, rowY + rowH - 4, 3, lampY - rowY - rowH - 26 * LS + 6, 1.5, "#1A0E16"));
  a.add(circle(cx, lampY + 6, 60 * LS, a.rad([[0, "#FFF3CC", 0.95 * lamp], [1, "#FFD988", 0]])), ellipse(cx, lampY + 7 * LS, 27 * LS, 8 * LS, lamp > 0.3 ? "#FFF6D9" : "#6E5650"));
  a.add(path(`M${cx - 58 * LS} ${lampY + 8 * LS}Q${cx - 52 * LS} ${lampY - 24 * LS} ${cx - 12 * LS} ${lampY - 27 * LS}H${cx + 12 * LS}Q${cx + 52 * LS} ${lampY - 24 * LS} ${cx + 58 * LS} ${lampY + 8 * LS}Z`, a.lin([[0, "#2C9159"], [1, "#17633B"]])));

  // The board.
  const seg = (i, r0, r1) => { const t0 = A(i - 0.5), t1 = A(i + 0.5); return `M${cx + Math.cos(t0) * r0} ${cy + Math.sin(t0) * r0}L${cx + Math.cos(t0) * r1} ${cy + Math.sin(t0) * r1}A${r1} ${r1} 0 0 1 ${cx + Math.cos(t1) * r1} ${cy + Math.sin(t1) * r1}L${cx + Math.cos(t1) * r0} ${cy + Math.sin(t1) * r0}A${r0} ${r0} 0 0 0 ${cx + Math.cos(t0) * r0} ${cy + Math.sin(t0) * r0}Z`; };
  const r = Object.fromEntries(Object.entries(RING).map(([k, v]) => [k, v * R])), gold = s.gold ?? 0;
  if (gold >= 6) a.add(circle(cx, cy, R * 1.3, a.rad([[0.6, "#FFDf8A", 0.85], [1, "#FFC94D", 0]])));
  a.add(circle(cx, cy + 6, R, "#000", { opacity: 0.35, filter: a.blur(7) }), circle(cx, cy, R, "#131217"), circle(cx, cy, R - 1.5, "none", { stroke: "#3A3740", "stroke-width": 3 }));
  wedges.forEach((v, i) => {
    const dark = i % 2 === 0, face = dark ? C.black : C.cream, band = dark ? C.red : C.green;
    a.add(path(seg(i, r.bOut, r.dOut), face), path(seg(i, r.tIn, r.tOut), band), path(seg(i, r.dIn, r.dOut), band));
    if (v < 0) a.add(path(seg(i, r.bOut, r.dOut), "#7B5CFF", { opacity: 0.4 }));
  });
  a.add(circle(cx, cy, r.bOut, C.green), circle(cx, cy, r.bIn, C.red));
  // A closed wedge: hatched out, its number struck through.
  a.def("hatch", (id) => `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#2A242C"/><rect width="3" height="8" fill="#6B616E"/></pattern>`);
  const hatch = `url(#${a.ids.get("hatch")})`;
  (s.closed ?? []).forEach((i) => a.add(i === 20 ? circle(cx, cy, r.bOut, hatch) : path(seg(i, r.bOut, r.dOut), hatch)));
  // Where a finish can land glows green: the doubles and the inner bull; on Easy any ring can finish, so the whole bed's edge.
  if (!gold && s.on < 5 && !s.over) {
    const soft = (q, o) => circle(cx, cy, q, "none", { stroke: C.glow, "stroke-width": 11, opacity: o, filter: a.blur(5) });
    const ring = (q) => circle(cx, cy, q, "none", { stroke: C.glow, "stroke-width": 2.8 });
    a.add(soft(r.dOut, 0.75), ring(r.dOut));
    if (!any) a.add(soft(r.dIn, 0.6), ring(r.dIn), ...(s.closed?.includes(20) ? [] : [ring(r.bIn + 1)]));
  }
  // The wires, silver; in the win they flash gold ring by ring from the bull out.
  const radii = [r.bIn, r.bOut, r.tIn, r.tOut, r.dIn, r.dOut];
  let spokes = "";
  for (let i = 0; i < 20; i++) { const t = A(i + 0.5); spokes += `M${cx + Math.cos(t) * r.bOut} ${cy + Math.sin(t) * r.bOut}L${cx + Math.cos(t) * r.dOut} ${cy + Math.sin(t) * r.dOut}`; }
  a.add(path(spokes, "none", { stroke: C.wire, "stroke-width": 1.2 }), ...radii.map((q) => circle(cx, cy, q, "none", { stroke: C.wire, "stroke-width": 1.2 })));
  if (gold) {
    const reach = radii[Math.min(gold, 6) - 1];
    let g2 = "";
    if (reach > r.bOut) for (let i = 0; i < 20; i++) { const t = A(i + 0.5); g2 += `M${cx + Math.cos(t) * r.bOut} ${cy + Math.sin(t) * r.bOut}L${cx + Math.cos(t) * reach} ${cy + Math.sin(t) * reach}`; }
    a.add(circle(cx, cy, reach, a.rad([[0, "#FFE08A", 0.5], [0.8, "#FFC94D", 0.22], [1, "#FFC94D", 0.05]])));
    a.add(path(g2, "none", { stroke: "#FFD24F", "stroke-width": 7, opacity: 0.55, filter: a.blur(3) }), path(g2, "none", { stroke: "#FFE590", "stroke-width": 2.4 }));
    radii.slice(0, gold).forEach((q, i) => { const hot = i === Math.min(gold, 6) - 1; a.add(circle(cx, cy, q, "none", { stroke: "#FFD24F", "stroke-width": hot ? 20 : 9, opacity: 0.75, filter: a.blur(hot ? 6 : 4) }), circle(cx, cy, q, "none", { stroke: hot ? "#FFFBE8" : "#FFDD73", "stroke-width": hot ? 5 : 3 })); });
  }
  wedges.forEach((v, i) => {
    const t = A(i), rr = R * 0.916, x = cx + Math.cos(t) * rr, y = cy + Math.sin(t) * rr, shut = s.closed?.includes(i), size = String(v).length > 2 ? 18 : 22;
    a.add(text(x, y, String(v).replace("-", "−"), size, gold >= 6 ? "#FFE08A" : shut ? "#7F7783" : v < 0 ? "#C3B2FF" : "#FFFFFF", { wt: 800 }));
    if (shut) a.add(path(`M${x - 14} ${y + 5}L${x + 14} ${y - 5}`, "none", { stroke: "#E9E2EC", "stroke-width": 2.4, "stroke-linecap": "round" }));
  });

  const spot = ([i, k, jx = 0, jy = 0]) => { if (i === 20) return [cx + jx, cy + jy]; const q = k === 2 ? (r.dIn + r.dOut) / 2 : k === 3 ? (r.tIn + r.tOut) / 2 : (r.tOut + r.dIn) / 2, t = A(i); return [cx + Math.cos(t) * q + jx, cy + Math.sin(t) * q + jy]; };
  // The segment under the aim, in cyan, with what it would score beside the finger.
  if (s.aim) {
    const [i, k, label] = s.aim, [x, y] = spot([i, k]), q = k === 2 ? [r.dIn, r.dOut] : k === 3 ? [r.tIn, r.tOut] : [r.tOut, r.dIn];
    a.add(path(seg(i, ...q), C.cyan, { opacity: 0.75 }), path(seg(i, ...q), "none", { stroke: "#FFFFFF", "stroke-width": 2.6, "stroke-linejoin": "round" }));
    a.add(circle(x, y, 22, "none", { stroke: "#0A2A33", "stroke-width": 5.5, opacity: 0.6 }), circle(x, y, 22, "none", { stroke: C.cyan, "stroke-width": 3 }), circle(x, y, 4, "#FFFFFF"));
    const flip = x > cx, tx = k === 2 ? x + (cx - x) * 0.42 : Math.max(70, Math.min(w - 70, x + (flip ? -10 : 10)));
    a.add(text(tx, y - 40, label, 25, C.cyan, { wt: 850, stroke: "#0B1A22", "stroke-width": 8, "stroke-linejoin": "round", "paint-order": "stroke" }));
  }
  // Darts standing in the board: point in, flights towards us and a little low.
  const dart = (x, y, k = 1, o = {}) => g([
    path("M2 1L50 -15", "none", { stroke: "#000", "stroke-width": 6, "stroke-linecap": "round", opacity: 0.28 }),
    path("M0 0H12", "none", { stroke: "#F2F5F9", "stroke-width": 2.2, "stroke-linecap": "round" }),
    path("M11 -2.2L14 -3.9H29L32 -2V2L29 3.9H14L11 2.2Z", "#FFC83A", { stroke: "#7C4E0B", "stroke-width": 1.1 }), path("M14.5 -1.6H28.5", "none", { stroke: "#FFF4C9", "stroke-width": 1.7 }), path("M18 -3.6V3.6M22 -3.6V3.6M26 -3.6V3.6", "none", { stroke: "#A86F16", "stroke-width": 1 }),
    path("M32 0H42", "none", { stroke: "#26262E", "stroke-width": 3 }),
    path("M37 0L43 -8.5H55L51.5 0Z", "#FFDF77", { stroke: "#7C4E0B", "stroke-width": 1, "stroke-linejoin": "round" }), path("M37 0L43 8.5H55L51.5 0Z", "#E99C1F", { stroke: "#7C4E0B", "stroke-width": 1, "stroke-linejoin": "round" }),
  ], { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(66) scale(${0.86 * k})`, ...o });
  const darts = s.darts ?? [];
  darts.map((d) => ({ d, p: spot(d) })).sort((p, q) => p.p[1] - q.p[1]).forEach(({ d, p }) => {
    const last = s.thud && d === darts.at(-1);
    if (last) {
      a.add(path(seg(d[0], r.dIn, r.dOut), "#FFF6CF"), circle(p[0], p[1], 34, a.rad([[0, "#FFFFFF", 0.95], [0.4, "#FFE08A", 0.7], [1, "#FFC94D", 0]])));
      [22, 38, 56].forEach((q, i) => a.add(circle(p[0], p[1], q, "none", { stroke: "#FFFFFF", "stroke-width": 4 - i, opacity: 0.85 - i * 0.24 })));
      a.add(path(Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * 6.283 + 0.2; return `M${p[0] + Math.cos(t) * 26} ${p[1] + Math.sin(t) * 26}L${p[0] + Math.cos(t) * (i % 2 ? 44 : 54)} ${p[1] + Math.sin(t) * (i % 2 ? 44 : 54)}`; }).join(""), "none", { stroke: "#FFE79C", "stroke-width": 3, "stroke-linecap": "round" }));
    }
    a.add(dart(...p, last ? 1.25 : 1));
  });
  if (lamp < 1) a.add(circle(cx, cy, R, "#180C16", { opacity: 0.2 * (1 - lamp) }));

  // The targets, in order: the live one carries the number still to score, a cleared one is lit.
  const gap = 5, small = s.on < n ? (w - 16 - gap * (n - 1)) / (n + 0.75) : (w - 16 - gap * (n - 1)) / n;
  let x = 8;
  targets.forEach((t, i) => {
    const on = i === s.on, won = i < s.on, cw = on ? small * 1.75 : small, ch = on ? rowH : rowH - (tall ? 18 : 12), y = rowY + (rowH - ch) / 2, num = on ? s.left ?? t : t, mid = x + cw / 2;
    if (won) a.add(rect(x - 2, y - 2, cw + 4, ch + 4, 15, "#FFC94D", { filter: a.blur(7), opacity: 0.55 + (lamp < 1 ? 0.3 : 0) }));
    a.add(rect(x, y, cw, ch, 13, won ? a.lin([[0, "#FFE9A6"], [1, "#FFC94D"]]) : on ? "#FFF7E6" : "#170C15", won || on ? {} : { opacity: 0.72 }));
    const L = String(num).length, size = Math.min(on ? (tall ? 64 : 47) : won ? (tall ? 38 : 32) : tall ? 34 : 28, (cw - 12) / (L * 0.63));
    a.add(text(mid, won ? y + ch / 2 : y + ch * (on ? 0.42 : 0.4), num, size, won ? "#5A3400" : on ? "#24131F" : "#F6E9EE", { wt: 850 }));
    if (!won) {
      // Darts allowed are dots, spent ones hollow; the ring mark before them is the finish rule; an exact count is held in a capsule.
      const m = limits[i], rr = on ? (tall ? 6 : 5) : tall ? 4.4 : 3.8, st2 = rr * 2 + (on ? 5 : 3.5), rm = on ? (tall ? 10 : 8) : tall ? 7 : 6, tw = rm * 2 + (on ? 9 : 6) + m * st2, x0 = mid - tw / 2, yy = y + ch * (on ? 0.82 : 0.78), ink = on ? "#24131F" : "#F6E9EE", gr = on ? "#0F9A4C" : C.glow;
      a.add(any ? circle(x0 + rm, yy, rm - 0.5, gr) : circle(x0 + rm, yy, rm - 1.4, "none", { stroke: gr, "stroke-width": on ? 3.6 : 2.8 }), circle(x0 + rm, yy, any ? rm * 0.3 : rm * 0.24, any ? (on ? "#FFF7E6" : "#170C15") : gr));
      const dx = x0 + rm * 2 + (on ? 9 : 6);
      if (exact) a.add(rect(dx - 3, yy - rr - 3, m * st2 + 2.5, rr * 2 + 6, rr + 3, "none", { stroke: ink, "stroke-width": 1.6 }));
      for (let j = 0; j < m; j++) a.add(on && j >= m - (s.used ?? 0) ? circle(dx + rr + j * st2, yy, rr - 0.9, "none", { stroke: ink, "stroke-width": 1.8, opacity: 0.6 }) : circle(dx + rr + j * st2, yy, rr, ink));
    }
    x += cw + gap;
  });

  // Undo and Reset stand in the corners the round board leaves free.
  const over = s.on >= 5 || lamp < 1 || s.over, by = h - (tall ? 16 : 8) - btn / 2, icon = (bx, d, live) => g([circle(bx, by + 3, btn / 2, "#0F070D"), circle(bx, by, btn / 2, "#5A3443"), path(d, "none", { stroke: "#FFF1E2", "stroke-width": 3.6, "stroke-linecap": "round", "stroke-linejoin": "round" })], live && !over ? {} : { opacity: 0.42 });
  const u = 8 + btn / 2, v = w - 8 - btn / 2;
  a.add(icon(u, `M${u - 11} ${by - 5}H${u + 4}a7.5 7.5 0 0 1 0 15H${u - 5}M${u - 5} ${by - 11}l-6 6l6 6`, (s.used ?? 0) > 0), icon(v, `M${v + 10.5} ${by - 4}a11.5 11.5 0 1 0 1 6M${v + 12} ${by - 12}v8.5h-8.5`, s.on > 0 || (s.used ?? 0) > 0));
  return a;
}
const F = (s, left, total = 90) => (w, h) => ({ art: screen(w, h, s), time: { left, total } });
const ALL = [[0, 2, 0, -2], [18, 3], [6, 2], [3, 2], [11, 3], [18, 2], [2, 2, 2, 0]], SHUT = [0, 6, 3, 18];
const LOSS = { on: 3, left: 24, used: 1, closed: [0, 6, 3], darts: [[11, 3]], over: true };
export const FRAMES = {
  start: F({ on: 0 }, 90),
  mid: F({ on: 1, closed: [0], aim: [18, 3, "T12 = 36"] }, 74),
  "win-1": F({ on: 5, closed: SHUT, darts: ALL, thud: true }, 41),
  "win-2": F({ on: 5, closed: SHUT, darts: ALL, gold: 4 }, 41),
  "win-3": F({ on: 5, darts: ALL, gold: 6 }, 41),
  "loss-1": F(LOSS, 0),
  "loss-2": F({ ...LOSS, lamp: 0.5 }, 0),
  "loss-3": F({ ...LOSS, lamp: 0 }, 0),
  easy: F({ deal: "easy-41", on: 1, closed: [20], aim: [15, 2, "D11 = 22"] }, 70),
  expert: F({ deal: "expert-41", on: 1, left: 163, used: 1, closed: [0, 18, 1], darts: [[1, 2]], aim: [8, 3, "T29 = 87"] }, 58),
};
