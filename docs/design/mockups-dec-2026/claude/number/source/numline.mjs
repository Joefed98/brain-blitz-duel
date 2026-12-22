import { Art, TOP, circle, g, line, path, rect, text, lerp } from "./kit.mjs";

const C = { bg: ["#EEF5FC", "#B4D0EA"], ink: "#16264F", soft: "#5B6E99", face: "#FFFFFF", coral: "#FF6B4A", coralInk: "#FFFFFF", place: "#16264F", real: "#0B9C7C", gold: "#F2AE1C" };
const LINES = {
  easy: { lo: 0, hi: 100, dashes: 9, labels: true, items: [["40 + 4", 44], ["12", 12], ["60 + 21", 81], ["50 + 23", 73], ["half of 74", 37]] },
  normal: { lo: 0, hi: 1000, dashes: 9, items: [["12 × 16", 192], ["21 × 24", 504], ["1,000 ÷ 3 + 600", 933.33], ["23 × 27", 621], ["1,000 ÷ 9 + 200", 311.11]] },
  expert: { lo: -100, hi: 100, dashes: 1, items: [["−8²", -64], ["17 − 7 × 7", -32], ["√7,289", 85.38], ["3³", 27], ["11 − 4 × 5", -9]] },
};
const fmt = (v) => (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-GB");

/**
 * One screen. `s`: { level, at (the item asked, or null), placed: estimates in order, hand (the handle's value),
 * real: how far each true mark has come in (0–1), snap: 0–1 each, avg: 0–1, fade (unplaced dots fading) }
 */
function screen(w, h, s) {
  const a = new Art(w, h), tall = h > 700, L = LINES[s.level], span = L.hi - L.lo;
  a.add(rect(0, 0, w, h, 0, a.lin([[0, C.bg[0]], [1, C.bg[1]]])));
  const asked = s.at !== null, ex = TOP + (tall ? 50 : 38), dy = asked ? ex + (tall ? 50 : 38) : TOP + (tall ? 28 : 22), ry = dy + (tall ? 50 : 42), rh = h - (tall ? 40 : 33) - ry, rx = 78, rw = 122;
  const yOf = (v) => ry + rh * (1 - (v - L.lo) / span);

  // The sum asked, large, and five dots.
  if (s.at !== null) {
    const q = L.items[s.at][0], size = Math.min(tall ? 64 : 52, (w - 32) / (q.length * 0.6));
    a.add(text(w / 2, ex, q, size, C.ink, { st: 112 }));
  }
  for (let i = 0; i < 5; i++) {
    const done = i < s.placed.length, now = i === s.at, x = w / 2 + (i - 2) * 26, out = !done && !now && s.fade;
    a.add(circle(x, dy, now ? 8 : 6.5, done ? C.ink : now ? C.coral : "none", { stroke: done ? C.ink : now ? C.coral : C.soft, "stroke-width": 2, opacity: out ? 1 - s.fade * 0.8 : 1 }));
  }

  // The ruler: a flat white strip, crisp dashes, a longer one halfway, both ends named.
  a.add(rect(rx, ry, rw, rh, 10, C.face, { filter: a.shadow(3, 7, 0.16, "#16264F") }));
  a.add(line(rx, ry + 1.5, rx + rw, ry + 1.5, C.ink, 3), line(rx, ry + rh - 1.5, rx + rw, ry + rh - 1.5, C.ink, 3));
  a.add(text(rx + rw / 2, ry - (tall ? 17 : 14), fmt(L.hi), tall ? 22 : 20, C.ink), text(rx + rw / 2, ry + rh + (tall ? 19 : 16), fmt(L.lo), tall ? 22 : 20, C.ink));
  for (let i = 1; i <= L.dashes; i++) {
    const y = Math.round(ry + (rh * i) / (L.dashes + 1)), half = i * 2 === L.dashes + 1;
    a.add(line(rx, y, rx + (half ? 62 : 34), y, C.ink, half ? 3 : 2));
    if (L.labels) a.add(text(rx + rw - 12, y, fmt(L.hi - (span * i) / (L.dashes + 1)), 17, C.soft, { a: "end", wt: 700 }));
  }

  // Locked estimates: numbered pins on the left, each at its own height (nudged apart only where two would touch).
  const ys = s.placed.map(yOf);
  const lab = spread(ys, 30, ry + 12, ry + rh - 12);
  const ends = s.placed.map((_, i) => L.items[i][1]), labR = spread(ends.map(yOf), tall ? 44 : 40, ry + 14, ry + rh - 14);
  s.placed.forEach((v, i) => {
    const y = ys[i], py = lab[i], real = s.real?.[i] ?? 0, snap = s.snap?.[i] ?? 0, err = (Math.abs(v - ends[i]) / span) * 100, close = err <= 3, ty = yOf(ends[i]);
    a.add(path(`M50 ${py}L${rx - 8} ${y}H${rx + (real ? 0 : 20)}`, "none", { stroke: C.ink, "stroke-width": 2.5 }));
    if (snap) {
      const x2 = lerp(rx, rx + rw, snap), y2 = lerp(y, ty, snap);
      a.add(line(rx, y, x2, y2, close ? C.gold : C.coral, 4, { "stroke-linecap": "round" }));
      if (snap < 1) a.add(circle(x2, y2, 5, close ? C.gold : C.coral));
    }
    if (snap >= 1 && close) a.add(circle(36, py, 21, "none", { stroke: C.gold, "stroke-width": 6 }));
    a.add(circle(36, py, 14.5, C.ink), text(36, py, i + 1, 17, "#FFFFFF"));
    if (real) {
      // The true mark, sliding in from the right to its place on the ruler's edge.
      const mx = lerp(w + 20, rx + rw, real), ly = labR[i];
      a.add(path(`M${mx} ${ty}l12 -9v18Z`, C.real), path(`M${mx + 11} ${ty}L${mx + 26} ${ly}`, "none", { stroke: C.real, "stroke-width": 2.5 }));
      if (real >= 1) {
        const q = L.items[i][0], size = Math.min(20, 152 / (q.length * 0.56));
        a.add(text(rx + rw + 32, ly - 9, q, size, C.ink, { a: "start" }), text(rx + rw + 32, ly + 11, `${err.toFixed(1)}%`, 17, close ? "#8A5A00" : "#C2391B", { a: "start", wt: 700 }));
      }
    }
  });

  // The average, once, on the ruler itself.
  if (s.avg) {
    const gapY = rh / (L.dashes + 1), mean = s.placed.reduce((t, v, i) => t + (Math.abs(v - ends[i]) / span) * 100, 0) / s.placed.length, y0 = clearSpot(ys, ends.map(yOf), ry, rh), y = L.dashes > 1 ? ry + (Math.floor((y0 - ry) / gapY) + 0.5) * gapY : y0;
    a.add(text(rx + rw / 2, y, `${mean.toFixed(1)}%`, 41, C.ink, { st: 112 }));
  }

  // The handle, and a compact Place under it (over it near the ruler's foot).
  if (s.hand !== undefined && s.at !== null) {
    const y = yOf(s.hand), kx = rx + rw + 54, up = y > ry + rh - 96;
    a.add(line(rx - 10, y, kx, y, C.coral, 4), path(`M${rx - 14} ${y - 8}l12 8l-12 8Z`, C.coral));
    a.add(circle(kx, y, 29, C.coral, { filter: a.shadow(3, 5, 0.25, "#16264F") }), path(`M${kx - 9} ${y - 6}l9 -9l9 9M${kx - 9} ${y + 6}l9 9l9 -9`, "none", { stroke: "#fff", "stroke-width": 3.6, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    const bx = rx + rw + 26, by = up ? y - 42 - 48 : y + 42;
    a.add(rect(bx, by + 3, 140, 48, 14, "#0B1636"), rect(bx, by, 140, 48, 14, C.place), text(bx + 70, by + 24, "Place", 20, "#FFFFFF"));
  }
  return a;
}
/** Moves labels apart by at least `gap`, keeping their order, inside [lo, hi]. */
function spread(ys, gap, lo, hi) {
  const o = ys.map((y, i) => [y, i]).sort((p, q) => p[0] - q[0]), r = o.map(([y]) => Math.min(hi, Math.max(lo, y)));
  for (let k = 0; k < 60; k++) for (let i = 1; i < r.length; i++) { const d = gap - (r[i] - r[i - 1]); if (d > 0) { r[i - 1] = Math.max(lo, r[i - 1] - d / 2); r[i] = Math.min(hi, r[i] + d / 2); } }
  const out = []; o.forEach(([, i], k) => (out[i] = r[k])); return out;
}
/** The widest stretch of the ruler no line crosses. */
function clearSpot(a1, a2, ry, rh) {
  const spans = a1.map((y, i) => [Math.min(y, a2[i]), Math.max(y, a2[i])]).sort((p, q) => p[0] - q[0]);
  let best = [0, ry + rh / 2], from = ry;
  for (const [lo, hi] of [...spans, [ry + rh, ry + rh]]) { if (lo - from > best[0]) best = [lo - from, (lo + from) / 2]; from = Math.max(from, hi); }
  return best[1];
}
const F = (s, left, total = 90) => (w, h) => ({ art: screen(w, h, s), time: { left, total } });
const est = [205, 540, 925, 610, 330];
export const FRAMES = {
  start: F({ level: "normal", at: 0, placed: [], hand: 500 }, 90),
  mid: F({ level: "normal", at: 3, placed: est.slice(0, 3), hand: 610 }, 31),
  "win-1": F({ level: "normal", at: null, placed: est, real: [1, 0.55, 0, 0, 0], snap: [0.6, 0, 0, 0, 0] }, 20),
  "win-2": F({ level: "normal", at: null, placed: est, real: [1, 1, 1, 0.6, 0.2], snap: [1, 1, 0.5, 0, 0] }, 20),
  "win-3": F({ level: "normal", at: null, placed: est, real: [1, 1, 1, 1, 1], snap: [1, 1, 1, 1, 1], avg: 1 }, 20),
  "loss-1": F({ level: "normal", at: 3, placed: est.slice(0, 3), hand: 720, fade: 0.4 }, 0),
  "loss-2": F({ level: "normal", at: null, placed: est.slice(0, 3), real: [1, 0.7, 0], snap: [1, 0, 0], fade: 0.85 }, 0),
  "loss-3": F({ level: "normal", at: null, placed: est.slice(0, 3), real: [1, 1, 1], snap: [1, 1, 1], avg: 1, fade: 1 }, 0),
  easy: F({ level: "easy", at: 2, placed: [43, 13], hand: 78 }, 66),
  expert: F({ level: "expert", at: 3, placed: [-61, -36, 80], hand: 22 }, 24, 75),
};
