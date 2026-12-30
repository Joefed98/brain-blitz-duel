/** High Rise's three ideas in its signed look: the game's own floors, crane, city and steel, set out by hand. Design px (390 wide). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rand } from "../_rig/kit";
import { __priv as L } from "../../../../../../src/lib/arcade/skyline15Look.renderer";
import { actionGlow } from "../../../../../../src/lib/arcade/actionArt";

type C = CanvasRenderingContext2D;
const FH = 36, EYE = 250, JIB = 84;
const edit = (s: any) => { Object.assign(s, { streak: 0, bestStreak: 0, perfectTick: -999, lastPerfect: -999, perfects: 0, lives: 3, livesLost: 0, missed: false }); };
const stage = (draw: (c: C, f: any, t: number, home: C) => void): Scene["hooks"] => ({ "skyline15Look.sk15Scene": (_o, a, t) => draw(a[0], a[2], t, a[6]) });
const back = (c: C, f: any, home: C, up: number) => L.sk15Backdrop(c, f, { ground: 410 + (up + 1) * FH, back: 0, z: 1, up }, 0, home);
const haze = (c: C, f: any) => L.sk15Haze(c, f, { ground: 1400, back: 0 });

/** One storey standing: its shade on the one below, deck and rooms. */
function storey(c: C, i: number, x: number, top: number, w: number, o: { on?: number; under?: [number, number]; roof?: boolean; lit?: number } = {}) {
  if (o.under) { const l = Math.max(x, o.under[0]), r = Math.min(x + w, o.under[1]); c.fillStyle = "rgba(20,8,48,.24)"; if (r > l) c.fillRect(l, top + FH, r - l, 2.6); }
  L.sk15Deck(c, x, top, w, EYE, o.roof ? "#34386a" : "#2b2a56", "#c9cfe8");
  L.sk15Floor(c, i, x, top, w, o.on ?? 1);
  if (o.lit) { c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = o.lit; L.sk15Floor(c, i, x, top, w); c.restore(); }
}
/** A run of storeys down out of sight. */
const stack = (c: C, x: number, roof: number, w: number, first: number, o: (n: number) => any = () => ({})) => { for (let n = 22; n >= 0; n--) { const top = roof + n * FH; if (top < 900) storey(c, first - n, x, top, w, { under: [x, x + w], roof: n === 0, ...o(n) }); } };
/** The storey's load on its cables. */
const hang = (c: C, i: number, x: number, w: number, foot: number, tx: number) => L.sk15Hanging(c, { pairs: null }, i, 0, x, w, foot, tx, JIB, EYE, 1);
function weld(c: C, l: number, r: number, y: number, age: number, seed = 3) {
  if (age < 0 || age > 0.75) return;
  const a = 1 - age / 0.75;
  c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = a; c.fillStyle = "#ffe39a"; c.fillRect(l, y - 1.4, r - l, 2.8);
  const half = (r - l) / 2, reach = half * Math.min(1, age / 0.22); c.fillStyle = "#fffbe4"; c.fillRect(l + half - reach, y - 2.4, 7, 4.8); c.fillRect(l + half + reach - 7, y - 2.4, 7, 4.8); c.restore();
  for (const x of [l, r]) { actionGlow(c, x, y, 28, "#ffd070", 0.7 * a); L.sk15Sparks(c, x, y, age, seed + x, 12, 150); }
}
const dust = (c: C, l: number, r: number, y: number, age: number, seed = 1) => { if (age < 0 || age > 0.6) return; for (const [d, e] of [[-1, l], [1, r]] as const) L.sk15Dust(c, e + d * (3 + age * 34), y - 2, 20 + age * 44, 0.5 * (1 - age / 0.6), seed + d); };
const fallK = (k: number) => clamp(k) ** 2;

/* ---- A: reach across ---- */
const TX = 8, TW = 150, R = 484, PIVOT = TX + TW, FAR = 323, FW = 125;
/** Every load: its kind, where it lands, when it is hung, let go. */
const LOADS = [
  { w: FW, from: 14, x: 72, level: 1, hang: -1, tap: 0.62 },
  { w: FW, from: 42, x: 114, level: 2, hang: 0.85, tap: 1.42 },
  { w: 42, from: 118, x: 72, level: 2, hang: 1.62, tap: 2.2, heavy: true },
  { w: FW, from: 78, x: 156, level: 3, hang: 2.45, tap: 3.0 },
  { w: 42, from: 160, x: 114, level: 3, hang: 3.15, tap: 3.62, heavy: true },
  { w: FW, from: 98, x: 198, level: 4, hang: 3.85, tap: 4.42 },
];
const FALL = 0.15;
const tip = (t: number) => (Math.PI / 180) * (keys(t, [[0.77, 0], [0.95, 1.1], [1.15, 0.7], [1.57, 0.8], [1.95, 5.6], [2.15, 5.1], [2.35, 5.3], [2.42, 0], [3.15, 0.2], [3.5, 5.0], [3.77, 5.2], [3.84, 0], [4.57, 0], [5.6, 0]]));
/** A ballast block: cast weight in a steel frame, with a striped lifting edge. */
function ballast(c: C, x: number, top: number, w: number) {
  L.sk15Deck(c, x, top, w, EYE, "#4a4c63", "#c9cfe8");
  const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "#8a8da6"); g.addColorStop(0.35, "#6d7089"); g.addColorStop(1, "#3d3f58");
  c.fillStyle = g; c.fillRect(x, top, w, FH);
  c.save(); c.beginPath(); c.rect(x + 2, top + 2, w - 4, 7); c.clip(); c.fillStyle = "#ffb545"; c.fillRect(x, top, w, 10); c.fillStyle = "#2a1a2e"; for (let i = -1; i < w / 9; i++) { c.beginPath(); c.moveTo(x + i * 10, top + 10); c.lineTo(x + i * 10 + 5, top + 10); c.lineTo(x + i * 10 + 13, top); c.lineTo(x + i * 10 + 8, top); c.fill(); } c.restore();
  c.fillStyle = "rgba(24,18,46,.5)"; c.fillRect(x, top + FH - 3, w, 3); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x, top, w, 1.4);
  c.fillStyle = "rgba(20,16,44,.38)"; c.fillRect(x + 7, top + 14, w - 14, 15); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(x + 7, top + 28, w - 14, 1.2);
  for (const [a, b] of [[4, 13], [w - 4, 13], [4, 31], [w - 4, 31]] as const) { c.beginPath(); c.arc(x + a, top + b, 1.5, 0, 7); c.fillStyle = "#cfd6ea"; c.fill(); }
}
function reach(c: C, f0: any, t: number, home: C) {
  back(c, f0, home, 27);
  const z = 1 - 0.2 * ease(t, 4.7, 5.3), cx = 195, cy = 330;
  c.save(); c.translate(cx, cy + 40 * (1 - z)); c.scale(z, z); c.translate(-cx, -cy);
  const f = { ...f0, left: cx - cx / z - 2, W: 390 / z + 4 }, touch = 4.42 + FALL;
  // The tower across the street: dark until it is reached, then its rooms come on from the join outwards.
  const roof2 = R - 7 * FH, far = (n: number) => { const age = t - touch - Math.abs(n - 3) * 0.07; return { on: 0.12 + 0.88 * ease(age, 0, 0.12), lit: 0.5 * ease(age, 0, 0.08) * (1 - ease(age, 0.1, 0.6)) }; };
  stack(c, FAR, roof2, 175, 90, far);
  const shade = c.createLinearGradient(FAR, 0, FAR + 26, 0); shade.addColorStop(0, "rgba(16,8,44,.55)"); shade.addColorStop(1, "rgba(16,8,44,0)"); c.fillStyle = shade; c.globalAlpha = 1 - 0.7 * ease(t, touch, touch + 0.4); c.fillRect(FAR, roof2, 26, 800); c.globalAlpha = 1;
  const live = LOADS.findIndex((q) => t < q.tap + FALL), q = LOADS[live];
  const xOf = (l: typeof LOADS[0]) => mix(l.from, l.x, ease(t, Math.max(l.hang + 0.12, 0), l.tap));
  const prev = LOADS[Math.max(0, (live < 0 ? LOADS.length : live) - 1)]!;
  const mid = q ? xOf(q) + q.w / 2 : prev.x + prev.w / 2;
  const tx = q ? (live === 0 ? mid : mix(prev.x + prev.w / 2, mid, ease(t, prev.tap, q.hang + 0.2))) : mid;
  const light = q ? R - q.level * FH - JIB : R - 4 * FH - JIB;
  L.sk15Cone(c, tx, JIB + 22, light + 40, 1);
  stack(c, TX, R, TW, 60);
  // What stands out over the street tips about the tower's edge.
  c.save(); c.translate(PIVOT, R); c.rotate(tip(t)); c.translate(-PIVOT, -R);
  for (const l of LOADS) if (t >= l.tap + FALL) {
    const top = R - l.level * FH, age = t - l.tap - FALL;
    if (l.heavy) { c.fillStyle = "rgba(20,8,48,.3)"; c.fillRect(l.x, top + FH, l.w, 2.6); ballast(c, l.x, top, l.w); }
    else storey(c, 60 + l.level, l.x, top, l.w, { roof: true, under: l.level === 1 ? [TX, PIVOT] : [l.x - 42, l.x + 83], lit: 0.45 * ease(t, touch + (4 - l.level) * 0.07, touch + (4 - l.level) * 0.07 + 0.08) * (1 - ease(t, touch + 0.4, touch + 0.95)) });
    dust(c, l.x, l.x + l.w, top + FH, age, l.level * 3 + (l.heavy ? 1 : 0));
    if (l.heavy) { L.sk15Sparks(c, l.x + 4, top + FH, age, 4, 12, 150); L.sk15Sparks(c, l.x + l.w, top + FH, age, 14, 12, 150); }
  }
  c.restore();
  if (tip(t) > 0.02) L.sk15Dust(c, 100, R - 1, 24, 0.22, 8);
  for (const l of LOADS.filter((p) => p.heavy)) dust(c, 70, PIVOT, R, t - l.tap - FALL - 0.06, 40);
  // The floor on the hook, or on its way down.
  if (q) {
    const x = xOf(q), seat = R - (q.level - 1) * FH, up = seat - 92, foot = mix(JIB + 78, up, ease(t, q.hang, q.hang + 0.3)), drop = t < q.tap ? foot : mix(up, seat, fallK((t - q.tap) / FALL)), i = 60 + q.level;
    if (t < q.tap) {
      if (t > q.hang) {
        if (q.heavy) { const bar = 34, hook = foot - FH - 30; L.sk15Spreader(c, tx, JIB, x + q.w / 2, hook, bar); c.strokeStyle = "rgba(222,218,240,.85)"; c.lineWidth = 1.1; c.beginPath(); for (const d of [-1, 1]) { c.moveTo(x + q.w / 2 + d * 15, hook + 2); c.lineTo(x + q.w / 2 + d * 17, foot - FH); } c.stroke(); ballast(c, x, foot - FH, q.w); }
        else hang(c, i, x, q.w, foot, tx);
      }
    } else { L.sk15Spreader(c, tx, JIB, x + q.w / 2, up - FH - 37 - 70 * ease(t, q.tap, q.tap + 0.25), q.heavy ? 34 : 78); if (q.heavy) ballast(c, x, drop - FH, q.w); else storey(c, i, x, drop - FH, q.w, { roof: true }); }
  } else L.sk15Spreader(c, tx, JIB, tx, JIB + 60, 78);
  // The touch: a line of light down the join.
  const age = t - touch;
  if (age >= 0) {
    const y = R - 4 * FH, a = clamp(1 - age / 0.9);
    c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = a; c.fillStyle = "#fff3c4"; c.fillRect(FAR - 1.8, y - 3, 3.6, FH + 6); c.restore();
    actionGlow(c, FAR, y + 18, 90, "#ffd070", 0.85 * a); actionGlow(c, FAR, y + 18, 26, "#ffffff", 0.8 * a);
    L.sk15Sparks(c, FAR, y + 4, age, 77, 26, 230); L.sk15Sparks(c, FAR, y + 30, age, 78, 18, 190);
  }
  L.sk15Trolley(c, tx, JIB, 1); L.sk15Sock(c, 90, JIB - 8, 0.22, t); L.sk15Jib(c, f, JIB, 3);
  c.restore();
  haze(c, f0);
}

/* ---- B: let it fly ---- */
const BX = 142, BW = 125, BR = 430, UPB = 158;
/** Each throw: which way it travels, how hard, when it is let go and the roof it lands on. */
const THROWS = [{ d: 1, v: 260, tap: 0.95, n: 0 }, { d: -1, v: 235, tap: 3.0, n: 1 }];
const AIR = 0.34, slideOf = (v: number, u: number) => { const s = v * 0.215, T = (2 * s) / v, k = clamp(u / T); return s * (1 - (1 - k) ** 2); }, slideT = 0.43;
function streak(c: C, x0: number, y0: number, x1: number, y1: number, a: number) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(255,222,196,${a})`); g.addColorStop(1, "rgba(255,222,196,0)"); c.save(); c.globalCompositeOperation = "lighter"; c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore(); }
function fly(c: C, f: any, t: number, home: C) {
  back(c, f, home, 12);
  // The camera climbs a floor once each is home.
  const climb = THROWS.reduce((a, q) => a + ease(t, q.tap + AIR + slideT + 0.15, q.tap + AIR + slideT + 0.5), 0) * FH;
  const roof0 = BR + climb, i = THROWS.findIndex((q) => t < q.tap + AIR + slideT + 0.05), q = THROWS[Math.max(i, 0)]!;
  const start = (p: typeof q) => BX - p.d * (p.v * (AIR + 0.215));
  const rel = start(q), sw = (u: number) => q.d * keys(u, [[-0.95, 0], [-0.72, -0.1], [-0.35, 0.26], [0, -0.12], [0.22, -0.26], [0.6, 0.04], [0.9, 0]]);
  const u = t - q.tap;
  // The trolley runs steadily; the load swings forward under it and is let go at the bottom of the swing.
  const run = q.v * 0.62, prev = THROWS[(i < 0 ? THROWS.length : i) - 1], rest = prev ? start(prev) + BW / 2 + prev.d * prev.v * 0.62 * 0.5 * 0.65 : 0;
  const own = rel + BW / 2 + q.d * (u < 0 ? keys(u, [[-0.95, 62], [-0.5, -3], [-0.42, -5]]) * (1 - ease(u, -0.42, -0.02)) - 0 : run * Math.min(u, 0.5) * (1 - Math.min(u, 0.5) * 0.7));
  const tx = i < 0 ? rest : prev ? mix(rest, own, ease(u, -1.25, -0.8)) : own, ang = i < 0 ? 0 : sw(u);
  const lampY = roof0 - q.n * FH;
  L.sk15Cone(c, tx, JIB + 22, 420, 0.75);
  stack(c, BX, roof0, BW, 14);
  for (let k = 0; k < THROWS.length; k++) {
    const p = THROWS[k]!, a = t - p.tap - AIR; if (a < 0) continue;
    const gone = slideOf(p.v, a), x = BX - p.d * (p.v * 0.215 - gone), top = roof0 - (k + 1) * FH, seat = top + FH, moving = a < slideT;
    if (moving) { const e = p.d > 0 ? x : x + BW, len = 90 * (1 - a / slideT); streak(c, e, top + 3, e - p.d * len, top + 3, 0.6); streak(c, e, top + 20, e - p.d * len * 0.6, top + 20, 0.35); }
    storey(c, 15 + k, x, top, BW, { roof: true, under: [BX, BX + BW] });
    // It scrapes along the roof: sparks off the rubbing edge while it moves.
    if (a < slideT + 0.25) { const e = p.d > 0 ? Math.max(x, BX) : Math.min(x + BW, BX + BW); for (let g = 0; g < 7; g++) { const age = a - g * 0.055; if (age > 0 && a - age < slideT) { const xx = BX - p.d * (p.v * 0.215 - slideOf(p.v, a - age)); const ex = p.d > 0 ? Math.max(xx, BX) : Math.min(xx + BW, BX + BW); L.sk15Sparks(c, ex, seat - 1, age * 0.9, 20 + g + k * 9, 9, 130 * (1 - g / 12), "#ffc36a", 0.35); } }
      if (moving) { actionGlow(c, e, seat, 34, "#ffb24a", 0.9 * (1 - a / slideT)); c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.8 * (1 - a / slideT); c.fillStyle = "#ffb85a"; c.fillRect(Math.max(x, BX), seat - 1.2, Math.min(x + BW, BX + BW) - Math.max(x, BX), 2.4); c.restore(); } }
    dust(c, Math.max(x, BX), Math.min(x + BW, BX + BW), seat, a, k + 5);
    weld(c, BX, BX + BW, seat, a - slideT, k * 9);
  }
  if (i >= 0) {
    const seat = lampY, foot = prev && u < 0 ? mix(JIB + 78, seat - UPB, ease(u, -1.05, -0.7)) : seat - UPB, y0 = foot - FH;
    c.save(); c.translate(tx, JIB + 22); c.rotate(ang);
    const hk = y0 - 37 - JIB - 22;
    if (u < -1.05 && prev) { c.translate(-tx, -(JIB + 22)); L.sk15Spreader(c, tx, JIB, tx, JIB + 60, 78); }
    else if (u < 0) hang(((c.translate(-tx, -(JIB + 22))), c), 15 + q.n, tx - BW / 2, BW, foot, tx);
    else { c.translate(-tx, -(JIB + 22)); L.sk15Spreader(c, tx, JIB, tx, hk + JIB + 22, 78); }
    c.restore();
    if (u >= 0 && u < AIR) {
      const at = (w: number) => [rel + q.d * q.v * w, y0 + UPB * (w / AIR) ** 2 * 1] as const;
      const off = 1 - ease(u, 0, AIR * 0.8), a0 = q.d * 0.12, r0 = y0 + FH / 2 - JIB - 22, [x1, y1] = at(u), x = x1 + Math.sin(a0) * r0 * off, y = y1 - (1 - Math.cos(a0)) * r0 * off, lift = q.d > 0 ? 0 : BW;
      // The air it has come through, off its two trailing corners.
      for (const dy of [2, FH - 2]) for (let g = 0; g < 10; g++) { const w0 = u - 0.15 * (g / 10), w1 = u - 0.15 * ((g + 1) / 10); if (w1 < 0) break; const [ax, ay] = at(w0), [bx, by] = at(w1); c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; c.strokeStyle = `rgba(255,222,196,${0.42 * (1 - g / 10)})`; c.lineWidth = 2.6 * (1 - g / 11); c.beginPath(); c.moveTo(ax + lift, ay + dy); c.lineTo(bx + lift, by + dy); c.stroke(); c.restore(); }
      c.save(); c.translate(x + BW / 2, y + FH / 2); c.rotate(-a0 * (1 - ease(u, AIR * 0.35, AIR))); storey(c, 15 + q.n, -BW / 2, -FH / 2, BW, {}); c.restore();
    }
  }
  if (i < 0) L.sk15Spreader(c, tx, JIB, tx, JIB + 60, 78);
  L.sk15Trolley(c, tx, JIB, 1); L.sk15Sock(c, 330, JIB - 8, 0.22, t); L.sk15Jib(c, f, JIB, 3);
  haze(c, f);
}

/* ---- C: rivet ---- */
const CX = 104, CW = 150, CR = 452, SHOVE = 26;
const DROPS = [{ tap: 1.15, from: 30 }, { tap: 1.95, from: 240 }, { tap: 2.7, from: 24 }].map((q, i) => ({ ...q, hit: q.tap + 0.22, hang: i ? [0, 1.55, 2.33][i]! : 0.55 }));
/** The bolted plate over a join: hot when it is driven, then bright steel studs for good. */
function plate(c: C, x: number, w: number, y: number, age: number) {
  if (age < 0) return;
  const hot = clamp(1 - age / 1.1), n = 12, half = w / 2, reach = half * clamp(age / 0.1 + 0.15);
  c.save(); c.beginPath(); c.rect(x + half - reach, y - 14, reach * 2, 28); c.clip();
  const g = c.createLinearGradient(0, y - 5, 0, y + 5); g.addColorStop(0, "#f3f5ff"); g.addColorStop(0.35, "#aeb6d4"); g.addColorStop(1, "#5d648c"); c.fillStyle = g; c.fillRect(x, y - 4.6, w, 9.2);
  c.fillStyle = "rgba(24,16,52,.5)"; c.fillRect(x, y + 4.6, w, 1.8);
  for (let i = 0; i < n; i++) { const rx = x + (i + 0.5) * (w / n); c.beginPath(); c.arc(rx + 0.4, y + 0.9, 3.1, 0, 7); c.fillStyle = "rgba(20,12,48,.55)"; c.fill(); c.beginPath(); c.arc(rx, y, 2.9, 0, 7); const h = c.createRadialGradient(rx - 1, y - 1.2, 0.2, rx, y, 3); h.addColorStop(0, hot > 0.5 ? "#ffffff" : "#fff6d8"); h.addColorStop(1, hot > 0.1 ? `rgb(255,${Math.round(mix(190, 120, hot))},${Math.round(mix(90, 30, hot))})` : "#e2a548"); c.fillStyle = h; c.fill(); }
  c.restore();
  if (hot > 0) { c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = hot * 0.6; c.fillStyle = "#ff9a3a"; c.fillRect(x + half - reach, y - 4.6, reach * 2, 9.2); c.restore(); for (let i = 0; i < n; i += 1) { const rx = x + (i + 0.5) * (w / n); if (Math.abs(rx - x - half) < reach) actionGlow(c, rx, y, 13, "#ff8a2a", 0.75 * hot); } }
}
function rivet(c: C, f: any, t: number, home: C) {
  back(c, f, home, 14);
  const gust = Math.max(ease(t, 0.12, 0.3) * (1 - ease(t, 0.8, 1)), ease(t, 3.35, 3.6));
  const climb = DROPS.slice(0, 2).reduce((a, q) => a + ease(t, q.hit + 0.2, q.hit + 0.5), 0) * FH * 0.8;
  const roof = CR + climb, shove = SHOVE * ease(t, 0.3, 0.72), i = DROPS.findIndex((q) => t < q.hit), q = DROPS[i];
  const X = CX + SHOVE;
  const hit = DROPS.filter((p) => t >= p.hit).at(-1), slam = hit ? clamp(1 - (t - hit.hit) / 0.16) : 0, sway = gust * Math.sin(t * 7) * 1.2;
  const xOf = (p: typeof DROPS[0]) => mix(p.from, X, ease(t, Math.max(0.1, p.hang), p.tap));
  const tx = q ? mix(i ? X : q.from, xOf(q), ease(t, i ? DROPS[i - 1]!.hit : 0, q.hang)) + CW / 2 : X + CW / 2;
  L.sk15Cone(c, tx, JIB + 22, 400, 1);
  c.save(); c.translate(0, slam * 4);
  c.transform(1, 0, -sway / 400, 1, (sway * 800) / 400, 0);
  stack(c, CX, roof + FH, CW, 31);
  storey(c, 32, CX + shove, roof, CW, { roof: true, under: [CX, CX + CW] });
  if (t > 0.3 && t < 1.1) { dust(c, CX, CX + shove + CW, roof + FH, t - 0.42, 70); if (t < 0.8) L.sk15Sparks(c, CX + CW, roof + FH, t - 0.42, 12, 10, 90); }
  DROPS.forEach((p, k) => { if (t >= p.hit) storey(c, 33 + k, X, roof - (k + 1) * FH, CW, { roof: true, under: [X, X + CW], lit: 0.5 * clamp(1 - (t - p.hit) / 0.25) }); });
  DROPS.forEach((p, k) => {
    const age = t - p.hit, y = roof - k * FH; if (age < 0) return;
    plate(c, X, CW, y, age);
    if (age < 0.6) { for (let g = 0; g < 4; g++) L.sk15Sparks(c, X + (g + 0.5) * (CW / 4), y, age, 5 + g + k * 11, 13, 230, "#ffc060", 0.25); actionGlow(c, X + CW / 2, y, 150, "#ffa544", 0.7 * clamp(1 - age / 0.3)); }
    dust(c, X, X + CW, y, age, 90 + k);
  });
  c.restore();
  if (q) {
    const k = i, seat = roof - k * FH, x = xOf(q), up = seat - 104, foot = mix(JIB + 78, up, ease(t, q.hang, q.hang + 0.28));
    if (t < q.tap) { if (t >= q.hang) hang(c, 33 + k, x, CW, foot, tx); }
    else { L.sk15Spreader(c, tx, JIB, X + CW / 2, up - FH - 37 - 60 * ease(t, q.tap, q.hit), 92); storey(c, 33 + k, X, mix(up, seat, fallK((t - q.tap) / 0.22)) - FH, CW, { roof: true }); }
  } else L.sk15Spreader(c, tx, JIB, tx + 14 * gust, JIB + 70, 92);
  // The gust: dust and scraps carried past, faster than the eye.
  if (gust > 0.02) { const r = rand(5); c.save(); c.lineCap = "round"; for (let n = 0; n < 26; n++) { const y = 130 + r() * 560, sp = 520 + r() * 420, len = 26 + r() * 60, x = ((r() * 700 + t * sp) % 700) - 150; const g = c.createLinearGradient(x, y, x + len, y); g.addColorStop(0, "rgba(255,226,214,0)"); g.addColorStop(1, `rgba(255,226,214,${0.34 * gust})`); c.strokeStyle = g; c.lineWidth = 1 + r() * 1.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len / 2, y - 3, x + len, y + 1); c.stroke(); } c.restore(); }
  L.sk15Trolley(c, tx, JIB, 1); L.sk15Sock(c, 326, JIB - 8, mix(0.22, 0.95, gust), t); L.sk15Jib(c, f, JIB, 3);
  haze(c, f);
}

const tapped = (t: number, at: number[]) => at.some((a) => t >= a - 0.05 && t < a + 0.09);
const base = { settle: 1, tick: () => 60, edit };
export default [
  { ...base, id: "a", secs: 5.7, stills: [0.6, 1.41, 2.05, 2.5, 4.4, 5.0], hooks: stage(reach), art: (g, t) => g.thumb(300, 700, { down: tapped(t, LOADS.map((q) => q.tap)) }) },
  { ...base, id: "b", secs: 4.6, stills: [0.5, 0.94, 1.15, 1.42, 1.82, 3.18], hooks: stage(fly), art: (g, t) => g.thumb(300, 700, { down: tapped(t, THROWS.map((q) => q.tap)) }) },
  { ...base, id: "c", secs: 4.4, stills: [0.62, 1.14, 1.4, 1.75, 2.94, 3.9], hooks: stage(rivet), art: (g, t) => g.thumb(300, 700, { down: tapped(t, DROPS.flatMap((q) => [q.tap, q.hit])) }) },
] satisfies Scene[];
void lin;
