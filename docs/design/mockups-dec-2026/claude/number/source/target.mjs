import { readFileSync } from "node:fs";
import { Art, TOP, circle, g, line, path, rect, text } from "./kit.mjs";

const DEALS = JSON.parse(readFileSync(new URL("./deals.json", import.meta.url))).target;
const C = { bg: ["#2A7F80", "#184E5E"], case: "#0F333E", lcd: "#081C17", mint: "#8DF7BE", dim: "#5DB891", key: "#FFF5DF", ledge: "#D6C096", ink: "#14303A", made: "#B9F3D3", madeLedge: "#7FC7A1", well: "#0B2731", op: "#FF8F5E", opLedge: "#C9602F", tool: "#2B6470", toolLedge: "#1B4853", gold: "#FFD04A" };
const fmt = (v) => Number(v).toLocaleString("en-GB");

/**
 * One screen. `s`: { deal, at (which target), keys: six of number | { v, made } | null (an empty well), sel, op, expr, steps,
 * done (targets made), win: 0–3, loss: 0–3, closest, trail (collapsed lines), flash }
 */
function screen(w, h, s) {
  const a = new Art(w, h), tall = h > 700, deal = DEALS[s.deal], pars = deal.pars ?? [deal.par], at = s.at ?? 0, par = pars[at];
  const target = deal.targets?.[at]?.target ?? deal.target;
  a.add(rect(0, 0, w, h, 0, a.lin([[0, C.bg[0]], [1, C.bg[1]]])));

  // The case: one flat panel, the play area's own size.
  const m = 8, cx = m, cy = TOP + m, cw = w - 2 * m, ch = h - TOP - 2 * m - (tall ? 6 : 0), pad = 14;
  a.add(rect(cx, cy, cw, ch, 26, C.case, { filter: a.shadow(4, 8, 0.25) }));
  const x = cx + pad, W = cw - 2 * pad, gap = 10;
  const toolH = tall ? 56 : 46, opH = tall ? 84 : 60, dispH = tall ? 262 : 162;
  const y0 = cy + pad, toolY = cy + ch - pad - toolH, opY = toolY - (tall ? 14 : 11) - opH;
  const keyY = y0 + dispH + (tall ? 18 : 13), keyH = (opY - (tall ? 18 : 13) - keyY - gap - 4) / 2;

  // The display.
  a.add(rect(x, y0, W, dispH, 16, C.lcd));
  if (s.flash) a.add(g([rect(x, y0, W, dispH, 16, a.rad([[0, "#FFE9A6", 0.95 * s.flash], [0.35, "#FFC83D", 0.55 * s.flash], [1, "#FFC83D", 0]], w / 2, y0 + dispH * 0.48, W * 0.62, true))]));
  const mx = w / 2, small = tall ? 17 : 15, rowY = y0 + (tall ? 24 : 19);
  // Par, and one pip a step: filled as they are spent.
  const parW = small * 3;
  a.add(text(x + W - 14, rowY, `Par ${par}`, small, C.mint, { a: "end", wt: 700 }));
  const used = s.steps ?? 0;
  for (let i = 0; i < Math.max(par, used); i++) a.add(circle(x + W - 14 - parW - 12 - (Math.max(par, used) - 1 - i) * 15, rowY, 4.6, i < used ? (i < par ? C.mint : C.op) : "none", { stroke: i < used && i >= par ? C.op : C.mint, "stroke-width": 1.6, opacity: i < used ? 1 : 0.6 }));
  // Several targets: a pip each, the one being made larger.
  if (pars.length > 1) pars.forEach((_, i) => a.add(circle(x + 22 + i * 24, rowY, i === at ? 8 : 6, i < at ? C.gold : i === at ? C.mint : "none", { stroke: i < at ? C.gold : C.mint, "stroke-width": 1.8, opacity: i <= at ? 1 : 0.6 })));

  const size = tall ? 108 : 70, ty = y0 + dispH * (s.win ? (tall ? 0.42 : 0.37) : tall ? 0.49 : 0.5), ey = y0 + dispH - (tall ? 38 : 25), esz = tall ? 27 : 23;
  const glow = (t, c, o) => a.add(g(t, { filter: a.blur(9), opacity: o }));
  if (s.loss) {
    // The closest result beside the target, and the gap measured between them.
    const sz = tall ? 58 : 53, half = W * 0.27, ly = y0 + dispH * 0.5, t = s.loss;
    const L = text(mx - half, ly, target, sz, C.mint, { st: 112 }), px = t === 1 ? mx + half * 0.75 : mx + half, py = t === 1 ? ly + dispH * 0.27 : ly;
    glow(L, C.mint, 0.45);
    a.add(L, text(px, py, fmt(s.closest), t === 1 ? sz * 0.72 : sz, C.key, { st: 112 }));
    if (t >= 2) {
      const gy = ly + sz * 0.74, x1 = mx - half, x2 = mx + half, k = t === 2 ? 0.45 : 1, mid = mx, e1 = x1 + (mid - x1) * k, e2 = x2 - (x2 - mid) * k;
      const st = { "stroke-linecap": "round" };
      a.add(line(x1, gy - 7, x1, gy + 7, C.op, 3, st), line(x2, gy - 7, x2, gy + 7, C.op, 3, st));
      if (t === 2) a.add(line(x1, gy, e1, gy, C.op, 3, st), line(e2, gy, x2, gy, C.op, 3, st));
      else a.add(line(x1, gy, mid - 26, gy, C.op, 3, st), line(mid + 26, gy, x2, gy, C.op, 3, st), text(mid, gy, Math.abs(target - s.closest), tall ? 32 : 27, C.op));
    }
  } else {
    const gold = s.win === 3, fit = String(target).length > 3 ? 0.86 : 1;
    const T = (c) => text(mx, gold ? y0 + dispH * 0.56 : ty, target, size * fit * (gold ? 1.32 : 1), c, { st: 115 });
    if (gold) {
      const r0 = tall ? 84 : 62;
      for (let i = 0; i < 24; i++) {
        const an = (i / 24) * Math.PI * 2, len = i % 2 ? 26 : 50, ex = 1.75;
        a.add(g(line(mx + Math.cos(an) * r0 * ex, y0 + dispH * 0.56 + Math.sin(an) * r0, mx + Math.cos(an) * (r0 * ex + len), y0 + dispH * 0.56 + Math.sin(an) * (r0 + len * 0.6), "#FFE9A6", i % 2 ? 2 : 3.5, { "stroke-linecap": "round", opacity: 0.85 }), { "clip-path": a.clip(rect(x, y0, W, dispH, 16, "#000")) }));
      }
      a.add(g(T("#FFF6D6"), { filter: a.blur(12), opacity: 0.9 }), T(a.lin([[0, "#FFF3C4"], [0.45, "#FFD04A"], [1, "#F0A516"]])));
    } else {
      glow(T(C.mint), C.mint, s.win ? 0.75 : 0.5);
      a.add(T(C.mint));
      if (s.expr) {
        const put = (parts, y, sz, o = 1) => {
          const len = parts.map((p) => p[0]).join("").length, es = Math.min(sz, (W - 24) / (len * 0.56));
          return `<text x="${mx}" y="${y + es * 0.345}" font-size="${es}" text-anchor="middle" opacity="${o}" style="font-weight:700;white-space:pre">${parts.map(([t, hot]) => `<tspan fill="${hot ? C.gold : "#D9FBE8"}">${t}</tspan>`).join("")}</text>`;
        };
        if (!s.win) a.add(put(s.expr, ey, esz));
        else {
          // Folding up: the newest line brightest and nearest the target, the ones it came from fading below it.
          const top = y0 + dispH * (tall ? 0.735 : 0.7), step = tall ? 31 : 21;
          a.add(put(s.expr, top, esz * (s.win === 2 ? 1.36 : 1.08)));
          (s.trail ?? []).slice(0, 1).forEach((t, i) => a.add(g(put([[t]], top + (tall ? 9 : 5) + step * (i + 1) - (i ? 4 : 0), esz * (i ? 0.62 : 0.76), i ? 0.3 : 0.5), { "data-ghost": 1 })));
        }
      }
    }
  }

  // Six number keys: a made number takes the second one's place and turns mint; the first leaves an empty well.
  const kw = (W - 2 * gap) / 3, over = s.win || s.loss;
  s.keys.forEach((k, i) => {
    const kx = x + (i % 3) * (kw + gap), ky = keyY + Math.floor(i / 3) * (keyH + gap + 4);
    if (k === null) return void a.add(rect(kx, ky, kw, keyH + 4, 16, C.well));
    const made = k.made, v = k.v ?? k, down = s.sel === i ? 3 : 0, face = s.win === 3 && made ? C.gold : made ? C.made : C.key;
    const O = over && !made ? { opacity: 0.55 } : {};
    a.add(g([
      rect(kx, ky + 5, kw, keyH, 16, s.win === 3 && made ? "#B9851B" : made ? C.madeLedge : C.ledge),
      rect(kx, ky + down, kw, keyH, 16, face),
      down ? rect(kx + 2.5, ky + down + 2.5, kw - 5, keyH - 5, 14, "none", { stroke: C.op, "stroke-width": 5 }) : "",
      text(kx + kw / 2, ky + down + keyH / 2, fmt(v), (tall ? 50 : 38) * (fmt(v).length > 3 ? 0.62 : fmt(v).length > 2 ? 0.88 : 1), C.ink, { st: 110 }),
    ], O));
  });
  // Four operations, then Undo and a quiet Clear.
  const ow = (W - 3 * gap) / 4, rest = over ? { opacity: 0.55 } : {};
  ["+", "−", "×", "÷"].forEach((o, i) => {
    const ox = x + i * (ow + gap), on = s.op === i, dn = on ? 3 : 0;
    a.add(g([rect(ox, opY + 4, ow, opH, 16, C.opLedge), rect(ox, opY + dn, ow, opH, 16, on ? "#FFF5DF" : C.op), text(ox + ow / 2, opY + dn + opH / 2 - 1, o, tall ? 42 : 36, on ? "#C9501E" : "#3A1608", { wt: 800 })], rest));
  });
  const tw = (W - gap) / 2;
  a.add(g([rect(x, toolY + 3, tw, toolH - 3, 14, C.toolLedge), rect(x, toolY, tw, toolH - 3, 14, C.tool), text(x + tw / 2, toolY + (toolH - 3) / 2, "Undo", 18, "#FFFFFF", { wt: 700 })], over || !used ? { opacity: 0.5 } : {}));
  a.add(g([rect(x + tw + gap + 1, toolY + 1, tw - 2, toolH - 4, 13, "none", { stroke: "#2B6470", "stroke-width": 2 }), text(x + tw + gap + tw / 2, toolY + (toolH - 3) / 2, "Clear", 18, "#9CC6CF", { wt: 700 })], over || !used ? { opacity: 0.5 } : {}));
  return a;
}
const F = (s, left, total = 75) => (w, h) => ({ art: screen(w, h, s), time: { left, total } });
const M = (v) => ({ v, made: true });
const N = "normal-41"; // 464 from 6 5 75 25 5 5, par 4
export const FRAMES = {
  start: F({ deal: N, keys: [6, 5, 75, 25, 5, 5] }, 75),
  mid: F({ deal: N, keys: [null, 5, M(2325), null, 5, 5], sel: 2, op: 1, steps: 2, expr: [["(25 + 6) × 75 −"]] }, 48),
  "win-1": F({ deal: N, keys: [null, null, null, null, null, M(464)], steps: 4, win: 1, expr: [["("], ["31", 1], [" × 75 − 5) ÷ 5"]], trail: ["((25 + 6) × 75 − 5) ÷ 5"] }, 33),
  "win-2": F({ deal: N, keys: [null, null, null, null, null, M(464)], steps: 4, win: 2, expr: [["2,320", 1], [" ÷ 5"]], trail: ["(2,325 − 5) ÷ 5", "(31 × 75 − 5) ÷ 5"], flash: 0.18 }, 33),
  "win-3": F({ deal: N, keys: [null, null, null, null, null, M(464)], steps: 4, win: 3, flash: 1 }, 33),
  "loss-1": F({ deal: N, keys: [null, 5, null, null, 5, M(465)], steps: 3, loss: 1, closest: 465 }, 0),
  "loss-2": F({ deal: N, keys: [null, 5, null, null, 5, M(465)], steps: 3, loss: 2, closest: 465 }, 0),
  "loss-3": F({ deal: N, keys: [null, 5, null, null, 5, M(465)], steps: 3, loss: 3, closest: 465 }, 0),
  easy: F({ deal: "easy-41", keys: [75, 5, 25, 5, 6, 8] }, 70),
  expert: F({ deal: "expert-41", at: 2, keys: [5, 1, null, null, M(162), 5], sel: 4, op: 0, steps: 2, expr: [["6 × 9 × 3 +"]] }, 44, 120),
};
