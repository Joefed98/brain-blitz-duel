import { readFileSync } from "node:fs";
import { Art, TOP, circle, clamp, ellipse, g, path, rect, text } from "./kit.mjs";

const DEALS = JSON.parse(readFileSync(new URL("./deals.json", import.meta.url))).balance;
const GREEN = { top: "#7BF0A6", mid: "#35C274", low: "#1C8E52", ink: "#05301A", ring: "#E8EDF5" };
const GREY = { top: "#D5DCE6", mid: "#97A3B4", low: "#667386", ink: "#141C28", ring: "#C3CCD9" };
const RAD = Math.PI / 180;

/**
 * One screen. `s`: { deal, group, at: { tray index: code (scale × 16 + peg) }, hangs, pick: tray index raised, tilt: [forced angles],
 * swing: degrees the weights swing on a tipped beam, run: 0–1 light along the brass, gleam, flare, lit: scales that keep their light }
 */
function screen(w, h, s) {
  const a = new Art(w, h), tall = h > 700, D = DEALS[s.deal], G = D.groups[s.group ?? 0];
  const from = D.groups.slice(0, s.group ?? 0).reduce((q, x) => q + x.scales, 0), scales = D.scales.slice(from, from + G.scales), N = G.scales;
  const pegs = scales[0].pegs ?? 8, half = pegs / 2, dist = (p) => (p < half ? half - p : p - half + 1), sideOf = (p) => (p < half ? -1 : 1);

  // The sky: one gradient, one soft sun, and hills so faint they only mark the horizon.
  const sunY = h * 0.735, flare = s.flare ?? 0;
  a.add(rect(0, 0, w, h, 0, a.lin([[0, "#3C3A72"], [0.36, "#7A4C82"], [0.68, "#D27877"], [0.9, "#F2AC7C"], [1, "#F4B98A"]])));
  if (flare) {
    a.add(rect(0, 0, w, h, 0, a.rad([[0, "#FFF2C4", 0.95 * flare], [0.35, "#FFCB6B", 0.6 * flare], [1, "#FF9A5A", 0]], w / 2, sunY, h * 0.72, true)));
    let d = "";
    for (let i = 0; i < 18; i++) { const t = (i / 18) * 2 * Math.PI + 0.09, u = i % 2 ? 0.045 : 0.075, L = h; d += `M${w / 2} ${sunY}L${w / 2 + Math.cos(t - u) * L} ${sunY + Math.sin(t - u) * L}L${w / 2 + Math.cos(t + u) * L} ${sunY + Math.sin(t + u) * L}Z`; }
    a.add(path(d, a.rad([[0, "#FFF7D8", 0.75 * flare], [0.7, "#FFE09A", 0.2 * flare], [1, "#FFE09A", 0]], w / 2, sunY, h * 0.7, true)));
  }
  a.add(circle(w / 2, sunY, 150, a.rad([[0, "#FFE3AE", 0.75], [1, "#FFD08E", 0]])), circle(w / 2, sunY, tall ? 58 : 48, flare ? "#FFF8DF" : "#FFE2B0"));
  const hy = h * 0.79;
  a.add(path(`M0 ${hy + 20}L${w * 0.16} ${hy - 22}L${w * 0.31} ${hy + 14}L${w * 0.47} ${hy - 6}L${w * 0.66} ${hy + 22}L${w * 0.84} ${hy - 30}L${w} ${hy + 4}V${h}H0Z`, "#B7647A", { opacity: 0.32 }), path(`M0 ${hy + 52}Q${w * 0.3} ${hy + 14} ${w * 0.56} ${hy + 48}T${w} ${hy + 34}V${h}H0Z`, "#9C5570", { opacity: 0.38 }));

  // One slim line: hangs, par, and a pip a group.
  const ly = TOP + (tall ? 21 : 16), fs = tall ? 17 : 16;
  a.add(text(14, ly, `Hangs ${s.hangs}/${G.limit}`, fs, "#FFFFFF", { a: "start", wt: 750 }), text(w - 14 - (D.groups.length > 1 ? 46 : 0), ly, `Par ${G.tray.length - (G.spare ? 1 : 0)}`, fs, "#FFFFFF", { a: "end", wt: 750 }));
  if (D.groups.length > 1) D.groups.forEach((_, i) => a.add(circle(w - 36 + i * 17, ly, 5.5, i < (s.group ?? 0) || (s.won && i === s.group) ? "#FFD25A" : i === (s.group ?? 0) ? "#FFFFFF" : "#FFFFFF", i > (s.group ?? 0) ? { opacity: 0.35 } : {})));

  // The tray, then the scales share all that is left.
  const trayH = tall ? 82 : 64, trayY = h - (tall ? 14 : 8) - trayH, zone0 = ly + (tall ? 18 : 12), zone1 = trayY - (tall ? 24 : 15), zh = (zone1 - zone0) / N;
  const r0 = N > 2 ? (tall ? 21 : 17.5) : tall ? 28 : 24, sp = (w / 2 - 5 - r0) / half, beamT = N > 2 ? (tall ? 27 : 23) : tall ? 31 : 27, readH = N > 2 ? (tall ? 24 : 19) : tall ? 30 : 24;
  const r = Math.min(r0, sp * 0.68), maxT = (N > 2 ? (tall ? 4.6 : 3.4) : tall ? 7 : 5.2), drop = Math.sin(maxT * RAD) * half * sp;
  const Rw = (v) => r * (0.86 + v * 0.0155);
  const cx = w / 2, pivY = (q) => zone0 + q * zh + readH + drop + beamT / 2 + 3;
  const chainL = zh - readH - drop * 1.9 - beamT - 3 - 2 * r - 9 - (tall ? 5 : 3), chainS = Math.min(chainL * 0.56, chainL - Math.sqrt(Math.max(0, (2 * r + 4) ** 2 - sp * sp)));

  // One brass mast carries every beam.
  const brassV = a.lin([[0, "#A26C22"], [0.3, "#F2CF82"], [0.62, "#D9A349"], [1, "#8E5B1B"]], 0, 0, 1, 0), brass = a.lin([[0, "#FBE3A4"], [0.4, "#E8BA62"], [1, "#B67C2C"]]);
  const mTop = pivY(0), mBot = trayY - (tall ? 9 : 6);
  a.add(rect(cx - 7, mTop, 14, mBot - mTop, 5, brassV), rect(cx - 62, mBot - 9, 124, 13, 6.5, brass));

  const weight = (x, y, v, C, k = {}) => {
    const R = k.R ?? Rw(v);
    const body = [circle(x, y - R * 0.98, R * 0.34, "none", { stroke: C.ring, "stroke-width": R * 0.17 }), circle(x, y, R, a.rad([[0, C.top], [0.55, C.mid], [1, C.low]], 0.5, 0.5, 0.62, false, 0.36, 0.28)), text(x, y + R * 0.03, v, R * 1.16, C.ink, { wt: 850 })];
    if (k.gleam) body.push(path(star(x - R * 0.66, y - R * 0.66, R * 0.62 * k.gleam), "#FFFFFF"), circle(x - R * 0.66, y - R * 0.66, R * 0.55, a.rad([[0, "#FFFFFF", 0.7], [1, "#FFFFFF", 0]])));
    return g(body, k.o ?? {});
  };
  const chain = (x, y, L) => {
    const n = Math.max(2, Math.round(L / 9)), st = L / n;
    let d = "", e = "";
    for (let i = 0; i < n; i++) { const yy = y + (i + 0.5) * st; if (i % 2) e += `M${x} ${yy - st * 0.55}V${yy + st * 0.55}`; else d += `M${x - 2.6} ${yy}a2.6 ${st * 0.62} 0 1 0 5.2 0a2.6 ${st * 0.62} 0 1 0 -5.2 0`; }
    return path(e, "none", { stroke: "#9FA9BD", "stroke-width": 2.6, "stroke-linecap": "round" }) + path(d, "none", { stroke: "#EEF2F8", "stroke-width": 1.9 });
  };

  scales.forEach((sc, q) => {
    const hung = [...sc.fixed.map((f) => ({ ...f, C: GREY })), ...Object.entries(s.at ?? {}).filter(([, c]) => c >> 4 === q).map(([i, c]) => ({ peg: c & 15, w: G.tray[i], C: GREEN }))];
    const T = [-1, 1].map((d) => hung.filter((x) => sideOf(x.peg) === d).reduce((z, x) => z + x.w * dist(x.peg), 0)), level = T[0] === T[1];
    const forced = s.tilt?.[q], ang = forced !== undefined ? forced * (tall ? 1 : 0.68) : clamp((T[1] - T[0]) * 0.55, -maxT, maxT), swing = Math.abs(forced ?? 0) > 5 ? s.swing : 0, py = pivY(q), co = Math.cos(ang * RAD), si = Math.sin(ang * RAD);
    const at = (dx, dy) => [cx + dx * co - dy * si, py + dx * si + dy * co];
    const lit = s.lit?.includes(q) || flare > 0;
    // Its balance: a bar each way from the pivot, as long as the turning force, and the two numbers (bars alone on Expert).
    const by = zone0 + q * zh + readH * 0.42, bh = tall ? 9 : 7, max = Math.max(60, T[0], T[1]), len = w * 0.235, col = level && T[0] ? "#FFD75E" : "#FFFFFF";
    a.add(rect(cx - len - 3, by - bh / 2 - 2, 2 * len + 6, bh + 4, bh, "#2C1F45", { opacity: 0.42 }));
    T.forEach((t, i) => { const L = (t / max) * len; if (L) a.add(rect(i ? cx + 1.5 : cx - 1.5 - L, by - bh / 2, L, bh, bh / 2, col)); });
    a.add(rect(cx - 1.5, by - bh / 2 - 4, 3, bh + 8, 1.5, "#FFFFFF"));
    if (!D.hideBalance) T.forEach((t, i) => a.add(text(cx + (i ? 1 : -1) * (len + 12), by, t, N > 2 ? (tall ? 19 : 16) : tall ? 23 : 19, col, { a: i ? "start" : "end", wt: 850, ...(flare ? { stroke: "#6A3345", "stroke-width": 5, "stroke-linejoin": "round", "paint-order": "stroke" } : {}) })));

    if (lit && !flare) a.add(rect(cx - half * sp - 16, py - beamT / 2 - 5, 2 * half * sp + 32, beamT + 10, 18, "#FFDD7A", { filter: a.blur(8), opacity: 0.85, transform: `rotate(${ang} ${cx} ${py})` }));
    // Chains and weights hang plumb whatever the beam does; a tipped beam sets them swinging.
    hung.sort((x, y) => dist(y.peg) - dist(x.peg)).forEach((x) => {
      const [hx, hy2] = at(sideOf(x.peg) * dist(x.peg) * sp, beamT / 2 - 3), L = (dist(x.peg) % 2 === half % 2 ? chainL : chainS), R = Rw(x.w);
      a.add(g([chain(hx, hy2, L), weight(hx, hy2 + L + 1 + R * 1.3, x.w, x.C, { gleam: s.gleam })], swing ? { transform: `rotate(${sideOf(x.peg) * swing * (0.6 + 0.1 * dist(x.peg))} ${hx} ${hy2})` } : {}));
    });
    // The beam: plain brass, its distances cut straight into it.
    const hw = w / 2 - 6, parts = [rect(cx - hw, py - beamT / 2, hw * 2, beamT, beamT / 2, brass), rect(cx - hw + 9, py - beamT / 2 + 2, hw * 2 - 18, 2, 1, "#FFF6DA", { opacity: 0.85 })];
    if (s.run !== undefined) {
      const c = cx - hw + s.run * 2 * hw;
      parts.push(rect(cx - hw, py - beamT / 2, Math.max(0, c - cx + hw), beamT, beamT / 2, "#FFD75E", { opacity: 0.75 }));
      if (s.run < 1) parts.push(ellipse(c, py, 58, beamT * 0.95, a.rad([[0, "#FFFFFF"], [0.4, "#FFF3C4", 0.9], [1, "#FFE08A", 0]])));
    }
    const free = new Set(Array.from({ length: pegs }, (_, p) => p).filter((p) => !hung.some((x) => x.peg === p)));
    for (let p = 0; p < pegs; p++) {
      const x = cx + sideOf(p) * dist(p) * sp;
      if (s.pick !== undefined && free.has(p)) parts.push(circle(x, py, beamT * 0.46, "#2FBF71"), text(x, py, dist(p), beamT * 0.62, "#FFFFFF", { wt: 850 }));
      else parts.push(text(x, py, dist(p), beamT * 0.66, "#4A2C06", { wt: 850 }));
    }
    parts.push(circle(cx, py, beamT * 0.5, "#8E5B1B"), circle(cx, py, beamT * 0.36, "#FBE3A4"));
    a.add(g(parts, { transform: `rotate(${ang} ${cx} ${py})` }));
  });

  // The tray: one plank with a place for each weight.
  const n = G.tray.length, cw = (w - 28) / n, tr = Math.min(tall ? 28 : 23, cw * 0.45);
  a.add(rect(8, trayY + 5, w - 16, trayH - 5, 16, "#8A5229"), rect(8, trayY, w - 16, trayH - 6, 16, "#D99F62"), rect(20, trayY + 2, w - 40, 2, 1, "#FFE0B4", { opacity: 0.8 }));
  G.tray.forEach((v, i) => {
    const x = 14 + cw * (i + 0.5), y = trayY + (trayH - 6) / 2 + tr * 0.2;
    if (s.at?.[i] !== undefined || s.pick === i) a.add(circle(x, y, tr * 0.86, "#AC713D"));
    if (s.at?.[i] === undefined) a.add(weight(x, y - (s.pick === i ? trayH * 0.42 : 0), v, GREEN, { R: s.pick === i ? tr * 1.12 : tr, o: s.pick === i ? { filter: a.shadow(8, 6, 0.4) } : {} }));
  });
  return a;
}
const star = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
const F = (s, left, total = 90) => (w, h) => ({ art: screen(w, h, s), time: { left, total } });
const N = "normal-41", W = { deal: N, group: 1, hangs: 5, at: { 0: 7, 1: 17, 2: 6, 3: 16, 4: 18 }, won: true }, L = { deal: N, hangs: 6, at: { 1: 7, 3: 6, 4: 23, 2: 21 } };
export const FRAMES = {
  start: F({ deal: N, hangs: 0, at: {} }, 90),
  mid: F({ deal: N, hangs: 3, at: { 1: 7, 4: 23 }, pick: 3 }, 61),
  "win-1": F({ ...W, tilt: [1.6, -1.2] }, 38),
  "win-2": F({ ...W, run: 0.62, gleam: 1 }, 38),
  "win-3": F({ ...W, run: 1, gleam: 0.8, flare: 1 }, 38),
  "loss-1": F(L, 0),
  "loss-2": F({ ...L, tilt: [0, -10], swing: 15, lit: [0] }, 0),
  "loss-3": F({ ...L, tilt: [0, -12.5], swing: 6, lit: [0] }, 0),
  easy: F({ deal: "easy-41", hangs: 2, at: { 0: 0, 2: 16 } }, 71),
  hard: F({ deal: "hard-41", hangs: 5, at: { 0: 1, 5: 0, 1: 32, 3: 17 } }, 74, 120),
  expert: F({ deal: "expert-41", hangs: 6, at: { 0: 7, 1: 8, 4: 24, 7: 40 } }, 66, 120),
};
