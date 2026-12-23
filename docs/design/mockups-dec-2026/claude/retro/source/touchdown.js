// Touchdown: today's neon moon, redrawn as a layered landscape with the pad's three zones shown by light alone.
import { TAU, banked, bloom, clamp, css, cv, edgeLight, glass, glow, hash, lerp, mix, neon, piece, ramp, rng, shock, flare, word, sprite, stars, trail } from "./kit.js";
import { smoke } from "./hover.js";
const GD = "#FFD84A", CY = "#3DFFE0", MG = "#FF4DFF", GN = "#4BFF7A", RD = "#FF3B5C", AM = "#FF9A3C";

/* ── the lander: cyan dome, gold saucer, red lights, grey legs, as today, at 60 px ── */
function art(dead) {
  return sprite(62, 52, vecOf(dead), 8);
}
function vecOf(dead) {
  return (x) => {
    const lg = (y0, y1, ...s) => { const g = x.createLinearGradient(0, y0, 0, y1); s.forEach(([p, k]) => g.addColorStop(p, k)); return g; }, el = (cx, cy, rx, ry, f) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.fillStyle = f; x.fill(); };
    // legs
    for (const s of [-1, 1]) { const X = (v) => 31 + s * v; x.lineCap = "round"; x.strokeStyle = "#3A4060"; x.lineWidth = 4; x.beginPath(); x.moveTo(X(15), 30); x.lineTo(X(25), 47); x.stroke(); x.strokeStyle = dead ? "#6A7090" : "#C6CDE8"; x.lineWidth = 2; x.beginPath(); x.moveTo(X(15), 30); x.lineTo(X(24.6), 47); x.stroke(); x.strokeStyle = "#7A83A8"; x.lineWidth = 1.7; x.beginPath(); x.moveTo(X(8), 34); x.lineTo(X(20.5), 40.5); x.stroke(); x.fillStyle = dead ? "#4A5070" : "#E9EEFF"; x.beginPath(); x.roundRect(X(25) - 5.5, 47, 11, 3.6, 1.6); x.fill(); x.fillStyle = "#59608A"; x.fillRect(X(25) - 5, 49.3, 10, 1.3); }
    // nozzle
    x.fillStyle = lg(33, 44, [0, "#59608A"], [1, "#1E2140"]); x.beginPath(); x.moveTo(25, 33); x.lineTo(37, 33); x.lineTo(40.5, 43); x.lineTo(21.5, 43); x.fill(); x.fillStyle = dead ? "#15172C" : "#FFB45A"; x.fillRect(22, 42, 18, 1.6);
    // dome
    const d = x.createRadialGradient(25, 7, 1, 31, 13, 16); (dead ? [[0, "#71809A"], [0.5, "#2E3E54"], [1, "#172030"]] : [[0, "#F4FFFF"], [0.28, "#A6F0FF"], [0.62, "#3FC2F6"], [1, "#165C98"]]).forEach(([p, k]) => d.addColorStop(p, k));
    x.fillStyle = d; x.beginPath(); x.arc(31, 16, 14, Math.PI, 0); x.lineTo(45, 20); x.lineTo(17, 20); x.fill();
    if (!dead) { x.fillStyle = "#0D3A62"; x.beginPath(); x.arc(32, 15.5, 4.6, Math.PI, 0); x.fill(); x.fillRect(27.4, 15.2, 9.2, 5); x.fillStyle = "#6AF0B0"; x.fillRect(29.8, 12.8, 1.6, 1.8); x.fillRect(33.2, 12.8, 1.6, 1.8); x.fillStyle = "rgba(255,255,255,.95)"; x.fillRect(21, 7, 4.4, 1.6); x.fillRect(19.5, 8.6, 1.7, 3.8); }
    // saucer hull
    el(31, 27.2, 29.6, 8.6, "#4E2E06"); el(31, 25.8, 29.4, 7.8, dead ? lg(18, 34, [0, "#8E7A4A"], [0.45, "#5E4C26"], [1, "#2A200E"]) : lg(18, 34, [0, "#FFFBE0"], [0.24, "#FFE97A"], [0.5, "#FFC92E"], [0.74, "#D58812"], [1, "#7E4608"]));
    el(31, 21.8, 18.6, 3.1, dead ? "#4E4022" : "#AD6E0C"); el(31, 21.1, 17.4, 2.3, dead ? "#75653A" : "#FFF2AE");
    x.fillStyle = dead ? "#3A2E18" : "#A8690E"; for (const k of [17, 31, 45]) x.fillRect(k - 0.4, 24, 0.9, 8);
    [5.5, 14, 24, 38, 48, 56.5].forEach((k) => { x.fillStyle = dead ? "#3A1822" : "#FF2E52"; x.beginPath(); x.arc(k, 26.5 + 2.2 * (1 - ((k - 31) / 30) ** 2), 1.9, 0, TAU); x.fill(); if (!dead) { x.fillStyle = "#FFD0D8"; x.fillRect(k - 1, 25.4 + 2.2 * (1 - ((k - 31) / 30) ** 2), 1.2, 1); } });
  };
}
const T = {}; function tex(k) { if (T[k]) return T[k]; const s = art(k === "dead"), t = cv(s.w, s.h), x = t.getContext("2d"), im = x.createImageData(s.w, s.h); for (let i = 0; i < s.w * s.h; i++) { if (s.d[i * 4 + 3] < 0.45) continue; for (let j = 0; j < 3; j++) im.data[i * 4 + j] = s.d[i * 4 + j]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return (T[k] = t); }
function flame(c, L, k = 1) {
  c.save(); c.globalCompositeOperation = "lighter"; glow(c, 0, 14 + L * 0.25, L * 0.9, "#FF9A2E", 0.6 * k);
  for (const [w, l, col, a] of [[13, 1, "#FF4A2A", 0.75], [10, 0.82, "#FF9A3C", 0.9], [7, 0.62, "#FFE17A", 1], [4, 0.42, "#FFFFFF", 1]]) { const y0 = 16, y1 = y0 + L * l, g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, css(col, a * k)); g.addColorStop(0.6, css(col, a * 0.7 * k)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(-w * 0.72, y0); c.quadraticCurveTo(-w * 1.15, y0 + L * l * 0.4, 0, y1); c.quadraticCurveTo(w * 1.15, y0 + L * l * 0.4, w * 0.72, y0); c.fill(); }
  c.restore();
}
/** x, y: the middle of the hull. */
function lander(c, x, y, { rot = 0, thrust = 0, dead = false, s = 1 } = {}) {
  if (!dead) glow(c, x, y, 74 * s, "#FFC24A", 0.42); c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); if (thrust > 0) K.flame(c, 62 * thrust, 1);
  c.imageSmoothingEnabled = false; c.drawImage(K.tex?.(dead) ?? tex(dead ? "dead" : "live"), -31, -26, 62, 52); c.imageSmoothingEnabled = true; if (!dead) { glow(c, -6, -14, 20, "#9BEBFF", 0.55); for (const k of [-25.5, -17, -7, 7, 17, 25.5]) glow(c, k, 2, 7, "#FF2E52", 0.8); } c.restore();
}

/* ── the land ── */
function sky(c, W, H, hz, { mood = null } = {}) {
  const S = mood === "gold" ? ["#0C0630", "#2A0F55", "#7A2A5E", "#E0702E", "#FFC04A"] : mood === "red" ? ["#08031E", "#1E0830", "#4E0E38", "#A01A3E", "#F0405A"] : ["#05031F", "#150A48", "#43167A", "#A62C8E", "#FF7A8A"];
  const g = c.createLinearGradient(0, 0, 0, hz + 30); [0, 0.36, 0.64, 0.86, 1].forEach((p, i) => g.addColorStop(p, S[i])); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.beginPath(); c.rect(0, 0, W, hz * 0.72); c.clip(); stars(c, W, hz * 0.72, 90, 7, undefined, 0.85); c.restore(); glow(c, W * 0.56, hz, W * 0.95, mood === "gold" ? "#FFB03A" : mood === "red" ? "#FF3B5C" : "#FF6FA8", 0.62, 0.42);
}
/** One range: sharp peaks with a lit and a shaded face, sinking into haze at the foot, a neon rim on the crest. */
function range(c, W, H, base, amp, step, seed, { lit, shade, haze, rim, rimA = 0.6, w = 1.4, shift = 0 }) {
  const V = []; for (let i = -1, x = -step; x < W + step * 2; i++, x += step * (0.72 + 0.56 * hash(i, 1, seed))) { const pk = i & 1; V.push([x + shift, base - amp * (pk ? 0.55 + 0.45 * hash(i, 2, seed) : 0.06 + 0.22 * hash(i, 3, seed)), pk]); }
  const crest = []; V.forEach((p, i) => { crest.push(p); const n = V[i + 1]; if (n) for (const t of [0.34, 0.68]) crest.push([lerp(p[0], n[0], t), lerp(p[1], n[1], t) + (hash(i, t * 100, seed + 5) - 0.5) * amp * 0.17]); });
  const foot = base + amp * 0.75, fill = (pts, a, b) => { const g = c.createLinearGradient(0, base - amp, 0, foot); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.fillStyle = g; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  fill([[-50, H + 5], ...crest, [W + 50, H + 5]], lit, haze);
  // shaded faces on the right of each peak, broken by a jagged spine
  V.forEach((p, i) => { if (!p[2] || !V[i + 1]) return; const n = V[i + 1], q = (k) => (hash(i, k, seed + 9) - 0.5) * step * 0.26, i0 = crest.indexOf(p), h = foot - p[1]; fill([crest[i0], crest[i0 + 1], crest[i0 + 2], crest[i0 + 3], [n[0], foot], [p[0] + q(1) + step * 0.08, foot], [p[0] + q(2) + step * 0.16, p[1] + h * 0.7], [p[0] + q(3) - step * 0.02, p[1] + h * 0.46], [p[0] + q(4) + step * 0.1, p[1] + h * 0.22]], shade, haze); fill([[p[0], p[1] + h * 0.06], [p[0] - step * 0.17, p[1] + h * 0.5], [p[0] - step * 0.06, p[1] + h * 0.42], [p[0] - step * 0.1, p[1] + h * 0.8]], mix(lit, "#FFFFFF", 0.13), haze); for (const [u, v, k] of [[-0.3, 0.42, 0.1], [0.34, 0.5, -0.1], [-0.42, 0.66, 0.07]]) { const X = p[0] + step * u, Y = p[1] + h * v; fill([[X, Y], [X + step * 0.1, Y + h * 0.16], [X + step * 0.04, Y + h * 0.4], [X - step * 0.09, Y + h * 0.24]], k > 0 ? mix(lit, "#FFFFFF", k) : mix(shade, "#000010", 0.2), haze); } });
  neon(c, (k) => crest.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))), rim, w, { a: rimA, core: null });
}
function land(c, W, H, hz, { mood = null, shift = 0 } = {}) {
  const t = mood === "gold" ? "#FFB45A" : mood === "red" ? "#FF5A6E" : "#FF9AC4", k = H / 792;
  range(c, W, H, hz + 6, 66 * k, 58, 11, { lit: mix("#A848A8", t, 0.35), shade: mix("#7A2F92", t, 0.16), haze: mix("#C04A9A", t, 0.4), rim: t, rimA: 0.45, w: 1, shift: -shift * 0.15 });
  range(c, W, H, hz + 44 * k, 108 * k, 84, 23, { lit: "#6C2C96", shade: "#421A70", haze: mix("#8A2E8E", t, 0.18), rim: "#FF6AD8", rimA: 0.6, w: 1.2, shift: -shift * 0.35 });
  range(c, W, H, hz + 96 * k, 132 * k, 118, 37, { lit: "#3F1E78", shade: "#221050", haze: "#5A2286", rim: "#9A7BFF", rimA: 0.75, w: 1.5, shift: -shift * 0.6 });
}
/** The near ground: a crest with flats for the pads, faceted, with light lines running down into it. */
function ground(c, W, H, pts, { rim = CY, mood = null } = {}) {
  const top = Math.min(...pts.map((p) => p[1])), g = c.createLinearGradient(0, top, 0, H); g.addColorStop(0, mood === "red" ? "#38103E" : "#2C1C6A"); g.addColorStop(0.35, "#170D42"); g.addColorStop(1, "#070420"); c.fillStyle = g; c.beginPath(); c.moveTo(-5, H + 5); pts.forEach((p) => c.lineTo(...p)); c.lineTo(W + 5, H + 5); c.fill();
  c.save(); c.beginPath(); c.moveTo(-5, H + 5); pts.forEach((p) => c.lineTo(...p)); c.lineTo(W + 5, H + 5); c.clip();
  // facets: each slope throws a lit or a dark face down the hill
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], up = y1 < y0 - 2, dn = y1 > y0 + 2, d = 90 + 90 * hash(i, 4, 3), g2 = c.createLinearGradient(0, Math.min(y0, y1), 0, Math.max(y0, y1) + d); g2.addColorStop(0, up ? "rgba(150,110,255,.5)" : dn ? "rgba(6,2,26,.55)" : "rgba(110,90,230,.34)"); g2.addColorStop(1, "rgba(20,8,60,0)"); c.fillStyle = g2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1 + (hash(i, 7, 3) - 0.5) * 60, y1 + d); c.lineTo(x0 + (hash(i, 8, 3) - 0.5) * 60, y0 + d * 0.8); c.fill(); }
  for (let k = 1; k < 9; k++) { c.strokeStyle = css(rim, 0.3 * (1 - k / 9) ** 1.5); c.lineWidth = 1; c.beginPath(); pts.forEach(([x, y], i) => { const Y = y + k * 24 + (H - y) * 0.012 * k * k, X = x + (hash(i, k, 6) - 0.5) * 12; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); }
  c.restore(); neon(c, (k) => pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))), rim, 2.6);
}
/** A pad: bright narrow centre, dimmer band each side, dark outer edges. The light standing on it says how good. */
function pad(c, x, y, { w = 132, on = 1, col = GN, beam = 0, s = 1 } = {}) {
  const h = 13 * s, z = [0.26, 0.24]; const cw = w * z[0], bw = w * z[1];
  // supports and deck
  c.fillStyle = "#0A0A26"; for (const k of [-0.36, 0.36]) { c.beginPath(); c.moveTo(x + k * w - 6 * s, y + h); c.lineTo(x + k * w + 6 * s, y + h); c.lineTo(x + k * w + 12 * s, y + h + 22 * s); c.lineTo(x + k * w - 12 * s, y + h + 22 * s); c.fill(); }
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#5E6CA8"); g.addColorStop(0.25, "#2C3464"); g.addColorStop(1, "#0E1030"); c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w / 2 - 8 * s, y + h); c.lineTo(x - w / 2 + 8 * s, y + h); c.fill();
  // outer edges stay dark; bands and centre are lit
  c.save(); c.globalCompositeOperation = "lighter";
  for (const [x0, ww, a, hh] of [[x - cw / 2 - bw, bw, 0.42, 24], [x + cw / 2, bw, 0.42, 24], [x - cw / 2, cw, 0.62, 74]]) { const q = c.createLinearGradient(0, y - hh * s, 0, y); q.addColorStop(0, css(col, 0)); q.addColorStop(1, css(col, a * on)); c.fillStyle = q; c.fillRect(x0, y - hh * s, ww, hh * s); } c.restore();
  const bar = (x0, ww, a, core) => { c.fillStyle = css(mix(col, "#0A0A26", 1 - a)); c.fillRect(x0, y - 1.5 * s, ww, 5.5 * s); if (core) { c.fillStyle = css(mix(col, "#FFFFFF", 0.85), on); c.fillRect(x0 + 1, y - 1.5 * s, ww - 2, 3.4 * s); } };
  bar(x - w / 2, w, 0.06); bar(x - cw / 2 - bw + 1, bw - 2, 0.5 * on); bar(x + cw / 2 + 1, bw - 2, 0.5 * on); bar(x - cw / 2, cw, 0.25 + 0.75 * on, true); if (on) { glow(c, x, y, 58 * s, col, 0.95 * on, 0.55); glow(c, x, y, 20 * s, "#FFFFFF", 0.7 * on, 0.5); }
  // beacons
  for (const k of [-1, 1]) { const X = x + k * (w / 2 - 3 * s); c.fillStyle = "#2C3464"; c.fillRect(X - 2.5 * s, y - 11 * s, 5 * s, 12 * s); c.fillStyle = on || beam ? css(mix(beam ? GD : col, "#FFFFFF", 0.5 * (on || beam))) : "#2A2448"; c.beginPath(); c.arc(X, y - 13 * s, 4 * s, 0, TAU); c.fill(); glow(c, X, y - 13 * s, 18 * s, beam ? GD : col, 0.8 * Math.max(on, beam)); }
}
/** A beacon fired: a broad column of gold standing up off a pad. */
function column(c, x, y, w0, w1, a, lean = 0, top = -20) { c.save(); for (const [k, col, al, m] of [[1, "#FF9A1E", 0.3], [0.7, "#FFB52E", 0.62], [0.62, "#FFC23A", 0.4, 1], [0.24, "#FFF6CF", 0.95, 1]]) { c.globalCompositeOperation = m ? "lighter" : "source-over"; const g = c.createLinearGradient(0, y, 0, top); g.addColorStop(0, css(col, al * a)); g.addColorStop(0.65, css(col, al * a * 0.42)); g.addColorStop(1, css(col, al * a * 0.06)); c.fillStyle = g; c.beginPath(); c.moveTo(x - (w0 / 2) * k, y); c.lineTo(x + (w0 / 2) * k, y); c.lineTo(x + lean + (w1 / 2) * k, top); c.lineTo(x + lean - (w1 / 2) * k, top); c.fill(); } c.restore(); glow(c, x, y, w0 * 2, "#FFE58A", a, 0.6); }

/* ── instruments: three small dials, five pad lights, one slim fuel bar ── */
function dial(c, x, y, v, kind) {
  const r = 20; c.fillStyle = "rgba(8,5,38,.62)"; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.fill(); c.strokeStyle = "rgba(190,180,255,.4)"; c.lineWidth = 1; c.stroke();
  const A0 = Math.PI * 0.8, A1 = Math.PI * 2.2, at = (t) => lerp(A0, A1, t), Z = kind === "down" ? [[0, 0.5, GN], [0.5, 0.75, AM], [0.75, 1, RD]] : [[0, 0.2, RD], [0.2, 0.36, AM], [0.36, 0.64, GN], [0.64, 0.8, AM], [0.8, 1, RD]];
  for (const [a, b, col] of Z) { c.strokeStyle = css(col, 0.95); c.lineWidth = 3.4; c.beginPath(); c.arc(x, y, r - 3, at(a) + 0.04, at(b) - 0.04); c.stroke(); }
  const q = at(v); neon(c, (p) => { p.moveTo(x, y); p.lineTo(x + Math.cos(q) * (r - 6), y + Math.sin(q) * (r - 6)); }, "#FFFFFF", 2, { core: null, bloom: 1.4 }); c.fillStyle = "#FFFFFF"; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill();
  c.strokeStyle = "#DCD8FF"; c.fillStyle = "#DCD8FF"; c.lineWidth = 1.5; c.lineCap = "round"; const gy = y + 13; c.beginPath();
  if (kind === "down") { c.moveTo(x, gy - 5); c.lineTo(x, gy + 3); c.moveTo(x - 3, gy); c.lineTo(x, gy + 3.4); c.lineTo(x + 3, gy); } else if (kind === "side") { c.moveTo(x - 5.5, gy); c.lineTo(x + 5.5, gy); c.moveTo(x - 3, gy - 2.6); c.lineTo(x - 5.8, gy); c.lineTo(x - 3, gy + 2.6); c.moveTo(x + 3, gy - 2.6); c.lineTo(x + 5.8, gy); c.lineTo(x + 3, gy + 2.6); } else { c.arc(x, gy + 3, 5.5, Math.PI * 1.14, Math.PI * 1.86); c.moveTo(x + 5.6, gy - 3); c.lineTo(x + 4.8, gy + 0.7); c.lineTo(x + 1.6, gy - 0.4); } c.stroke();
}
function hud(c, W, H, { v = [0.3, 0.5, 0.5], done = 0, now = done, fuel = 1, dead = false } = {}) {
  dial(c, 31, 31, v[0], "down"); dial(c, 80, 31, v[1], "side"); dial(c, 129, 31, v[2], "tilt");
  for (let i = 0; i < 5; i++) { const x = W - 31 - (4 - i) * 26, y = 31, on = i < done, cur = i === now && !dead; if (on || cur) glow(c, x, y, on ? 24 : 18, on ? GN : "#FFFFFF", on ? 0.95 : 0.5); c.fillStyle = "rgba(8,5,38,.7)"; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); if (on) { const g = c.createRadialGradient(x - 2, y - 3, 0, x, y, 7); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.4, "#B6FFC8"); g.addColorStop(1, GN); c.fillStyle = g; c.beginPath(); c.arc(x, y, 6.6, 0, TAU); c.fill(); } c.strokeStyle = on ? "#D8FFE2" : cur ? "#FFFFFF" : "rgba(190,180,255,.5)"; c.lineWidth = cur ? 2 : 1.3; c.beginPath(); c.arc(x, y, 8.6, 0, TAU); c.stroke(); }
  const x = W - 15, y0 = 64, h = H * 0.33, col = fuel > 0.45 ? CY : fuel > 0.2 ? AM : RD; c.fillStyle = "rgba(8,5,38,.7)"; c.beginPath(); c.roundRect(x - 5, y0 - 3, 10, h + 6, 5); c.fill(); c.strokeStyle = fuel ? "rgba(200,190,255,.55)" : css(RD, 0.95); c.lineWidth = 1.1; c.stroke(); if (fuel > 0) neon(c, (p) => { p.moveTo(x, y0 + h * (1 - fuel) + 3); p.lineTo(x, y0 + h - 3); }, col, 4.4); else glow(c, x, y0 + h - 4, 26, RD, 0.9);
}
function controls(c, W, H, { press = false, a = 1 } = {}) {
  const y = H - 46, turn = (x, s) => { glass(c, x, y, 31, { tint: "#A99BFF", a }); c.save(); c.globalAlpha = a; neon(c, (p) => { p.arc(x, y + 3, 12, s > 0 ? Math.PI * 1.02 : Math.PI * 1.98, s > 0 ? Math.PI * 1.86 : Math.PI * 1.14, s < 0); }, "#CFC6FF", 3.2, { bloom: 0.7 }); const q = s > 0 ? Math.PI * 1.9 : Math.PI * 1.1, ex = x + Math.cos(q) * 12, ey = y + 3 + Math.sin(q) * 12; c.fillStyle = "#FFFFFF"; c.beginPath(); c.moveTo(ex - s * 6.6, ey - 1); c.lineTo(ex + s * 6, ey - 3); c.lineTo(ex + s * 1, ey + 7.4); c.fill(); c.restore(); };
  turn(45, -1); turn(119, 1); const x = W - 50, r = 36, Y = H - 50; if (press) glow(c, x, Y, 84, AM, 0.75); glass(c, x, Y, r, { tint: press ? "#FFB45A" : "#FF9ACB", a }); c.save(); c.globalAlpha = a; c.translate(x, Y + 1);
  for (const [k, col] of [[1, "#FF5A2A"], [0.74, "#FFB02E"], [0.44, "#FFF6C8"]]) { c.fillStyle = col; c.beginPath(); const s = 17 * k, o = 17 - 17 * k; c.moveTo(0, -s * 1.12 + o); c.bezierCurveTo(s * 0.32, -s * 0.5 + o, s * 0.86, -s * 0.1 + o, s * 0.72, s * 0.5 + o); c.bezierCurveTo(s * 0.6, s * 1.06 + o, -s * 0.6, s * 1.06 + o, -s * 0.72, s * 0.5 + o); c.bezierCurveTo(-s * 0.84, 0 + o, -s * 0.3, -s * 0.2 + o, 0, -s * 1.12 + o); c.fill(); } c.restore();
}
function wind(c, W, y0, y1, n, seed) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * W * 0.8 - 30, y = lerp(y0, y1, (i + r() * 0.7) / n), L = 90 + r() * 150, b = 6 + r() * 12, a = 0.35 + r() * 0.45; c.save(); c.globalCompositeOperation = "lighter"; const g = c.createLinearGradient(x, 0, x + L, 0); g.addColorStop(0, "rgba(190,240,255,0)"); g.addColorStop(0.75, `rgba(200,244,255,${a})`); g.addColorStop(1, "rgba(255,255,255,0)"); c.strokeStyle = g; c.lineWidth = 1.2 + r() * 1.3; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L * 0.35, y - b, x + L * 0.65, y + b, x + L, y - b * 0.3); c.stroke(); c.restore(); } }
const near = (W, H, y, px, pw = 150) => [[-6, y - 34], [W * 0.05, y - 58], [W * 0.12, y - 26], [px - pw / 2 - 22, y + 14], [px - pw / 2, y + 16], [px + pw / 2, y + 16], [px + pw / 2 + 26, y + 2], [W * 0.88, y - 42], [W * 0.95, y - 30], [W + 6, y - 78]];
const L = (W, H) => { const big = H > 700; return { hz: H * (big ? 0.52 : 0.5), y: H - (big ? 176 : 160), px: W * 0.47 }; };
const FEET = 24.6;

/** The parts round 2 swaps for its own; round 1 uses these. */
const K = { pad, ground, land, flame, tex: null };
/** The pulled-back view of the finish: all five pads on their own hills. */
function valley(c, W, H, lit, mood, on = null) {
  const hz = H * 0.5; sky(c, W, H, hz, { mood }); K.land(c, W, H, hz, { mood });
  const X = (on ? [0.09, 0.26, 0.6, 0.77, 0.92] : [0.1, 0.3, 0.5, 0.7, 0.9]).map((k) => k * W), Y = [0.8, 0.72, 0.84, 0.7, 0.79].map((k) => k * H), pw = W * 0.15;
  const pts = [[-6, Y[0] + 12]]; X.forEach((x, i) => { pts.push([x - pw / 2 - 4, Y[i] + 7], [x + pw / 2 + 4, Y[i] + 7]); if (on && i === 1) pts.push([W * 0.355, H * 0.8], [W * 0.505, H * 0.8]); else if (i < 4) pts.push([(x + X[i + 1]) / 2, (Y[i] + Y[i + 1]) / 2 + (i % 2 ? 20 : -16)]); }); pts.push([W + 6, Y[4] - 6]);
  X.forEach((x, i) => { // both beacons of a pad fire together; the newest pair is still climbing
    if (!lit[i]) return; const up = lit[i] < 1, top = up ? lerp(Y[i], -20, lit[i]) : -20, lean = (W / 2 - x) * 0.42 * (up ? lit[i] : 1); column(c, x, Y[i] - 2, pw * 0.7, pw * 1.1, 0.34, lean, top);
    for (const s of [-1, 1]) { const bx = x + s * (pw / 2 - 2); column(c, bx, Y[i] - 8, 11, 17, 1, lean, top); if (up) flare(c, bx + lean, top, 34, GD); }
  }); K.ground(c, W, H, pts, { rim: mood === "gold" ? "#FFB84A" : mood === "red" ? "#FF5A6E" : CY, mood: mood === "red" ? "red" : null });
  X.forEach((x, i) => K.pad(c, x, Y[i], { w: pw, s: 0.62, on: on ? on[i] : lit[i] ? 1 : 0.35, col: lit[i] ? GD : GN, beam: lit[i] ? 1 : 0 })); return { X, Y };
}
/** The broken lander: large pieces cut out of its own picture, with a thick torn edge. */
const CUT = { dome: [[15, 0], [47, 0], [47, 19], [39, 22], [34, 18], [27, 23], [21, 19], [15, 21]], left: [[0, 17], [22, 17], [27, 22], [24, 27], [29, 31], [25, 36], [0, 36]], right: [[62, 17], [38, 17], [32, 21], [36, 27], [30, 32], [36, 36], [62, 36]], leg: [[0, 33], [17, 33], [20, 41], [13, 52], [0, 52]], noz: [[20, 32], [42, 32], [43, 45], [19, 45]] };
function bit(c, k, x, y, r, s = 1) {
  if (k === "leg") return piece(c, x, y, r, [[-5, -20], [4, -20], [7, 8], [15, 11], [15, 18], [-10, 18], [-10, 11], [-3, 8]].map(([a, b]) => [a * s, b * s]), "#B9C2E8", { depth: 7 * s, dark: "#262B52", lit: "#FFFFFF" });
  const P = CUT[k], mx = P.reduce((a, p) => a + p[0], 0) / P.length, my = P.reduce((a, p) => a + p[1], 0) / P.length, path = (q) => { q.beginPath(); P.forEach(([a, b], i) => (i ? q.lineTo(a - mx, b - my) : q.moveTo(a - mx, b - my))); q.closePath(); };
  const t = cv(160, 160), q = t.getContext("2d"); q.scale(1.6, 1.6); q.translate(50, 50); q.imageSmoothingEnabled = false; q.save(); path(q); q.clip(); q.drawImage(tex("live"), -mx, -my); q.restore();
  const dk = cv(160, 160), d = dk.getContext("2d"); d.drawImage(t, 0, 0); d.globalCompositeOperation = "source-in"; d.fillStyle = k === "dome" ? "#0B2E50" : k === "leg" || k === "noz" ? "#171A38" : "#5A3006"; d.fillRect(0, 0, 160, 160);
  const hot = cv(160, 160), h = hot.getContext("2d"); h.drawImage(t, 0, 0); h.globalCompositeOperation = "source-in"; h.fillStyle = "#FFE0A0"; h.fillRect(0, 0, 160, 160);
  c.save(); c.translate(x, y); glow(c, 0, 0, 40 * s, "#FF9A3C", 0.35); c.imageSmoothingEnabled = false; const put = (im, ox, oy) => { c.save(); c.translate(ox, oy); c.rotate(r); c.scale(s, s); c.drawImage(im, -50, -50, 100, 100); c.restore(); };
  put(hot, -1.2, -1.2); for (let i = 7; i > 0; i--) put(dk, i * 0.35, i); put(t, 0, 0); c.restore();
}
function fire(c, x, y, r, a = 1) { const q = rng(5); glow(c, x, y, r * 2.6, "#FF6A1E", 0.8 * a); for (let i = 0; i < 26; i++) { const t = q() * TAU, d = r * Math.sqrt(q()) * 0.85, R = r * (0.32 + 0.34 * q()), k = d / r, px = x + Math.cos(t) * d, py = y + Math.sin(t) * d * 0.86 - r * 0.1, g = c.createRadialGradient(px - R * 0.2, py - R * 0.3, 0, px, py, R), col = ramp(["#FFF6CF", "#FFD24A", "#FF8A2A", "#E03A2A"], k + 0.1); g.addColorStop(0, css(mix(col, "#FFFFFF", 0.35), a)); g.addColorStop(0.55, css(col, 0.75 * a)); g.addColorStop(1, css(mix(col, "#5A1020", 0.6), 0)); c.fillStyle = g; c.fillRect(px - R, py - R, R * 2, R * 2); } glow(c, x, y, r * 0.95, "#FFFFFF", a); }

export const scenes = {
  start(c, W, H) {
    const l = L(W, H); sky(c, W, H, l.hz); K.land(c, W, H, l.hz); K.ground(c, W, H, near(W, H, l.y, l.px)); K.pad(c, l.px, l.y); lander(c, W * 0.3, H * 0.24, { rot: 0.14, thrust: 0.35 }); hud(c, W, H, { v: [0.24, 0.6, 0.56], done: 0, fuel: 1 }); controls(c, W, H); bloom(c, 8, 0.42);
  },
  mid(c, W, H) {
    const l = L(W, H); sky(c, W, H, l.hz); K.land(c, W, H, l.hz, { shift: 60 }); wind(c, W, H * 0.12, l.y - 60, H > 700 ? 12 : 9, 5); const px = W * 0.52; K.ground(c, W, H, near(W, H, l.y, px)); K.pad(c, px, l.y);
    const x = px + 9, y = l.y - 104; glow(c, x, l.y - 4, 90, "#FFB04A", 0.75, 0.35); lander(c, x, y, { rot: -0.1, thrust: 1.05 }); hud(c, W, H, { v: [0.42, 0.62, 0.42], done: 2, fuel: 0.52 }); controls(c, W, H, { press: true }); bloom(c, 9, 0.45);
  },
  // The fifth pad: down safely, and the beacons start to fire, one pad after the next.
  win1(c, W, H) { const v = valley(c, W, H, [1, 1, 0.52, 0, 0]); lander(c, v.X[4] - 2, v.Y[4] - FEET * 0.8, { s: 0.8 }); hud(c, W, H, { v: [0, 0.5, 0.5], done: 5, fuel: 0.18 }); bloom(c, 10, 0.5); },
  // All five standing: the lander goes up through the light.
  win2(c, W, H) {
    valley(c, W, H, [1, 1, 1, 1, 1], "gold"); const x = W / 2, y = H * 0.2; glow(c, x, y, 230, "#FFC23A", 0.6);
    c.save(); c.globalCompositeOperation = "lighter"; for (let yy = y + 20; yy < H * 0.84; yy += 2) { const t = (yy - y) / (H * 0.84 - y), w = 14 + 30 * t, a = 0.7 * (1 - t) ** 0.8, g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, "rgba(255,130,30,0)"); g.addColorStop(0.3, `rgba(255,170,50,${a * 0.5})`); g.addColorStop(0.5, `rgba(255,250,220,${a})`); g.addColorStop(0.7, `rgba(255,170,50,${a * 0.5})`); g.addColorStop(1, "rgba(255,130,30,0)"); c.fillStyle = g; c.fillRect(x - w, yy, w * 2, 2); } c.restore();
    for (const [k, r, a] of [[0.4, 58, 0.9], [0.54, 92, 0.6], [0.68, 128, 0.35]]) shock(c, x, H * k, r, "#FFE58A", 3, a, 0.3);
    lander(c, x, y, { s: 1.4, thrust: 1.3 }); const w = W * 0.84, b = H * (H > 700 ? 0.53 : 0.545); word(c, W, b, "COURSE", w); word(c, W, b + w * 0.25, "CLEAR", w * 0.86); bloom(c, 10, 0.46);
  },
  win3(c, W, H) { valley(c, W, H, [1, 1, 1, 1, 1], "gold"); glow(c, W / 2, 0, 230, "#FFE58A", 0.85); const w = W * 0.8, b = H * (H > 700 ? 0.17 : 0.18); word(c, W, b, "COURSE", w); word(c, W, b + w * 0.25, "CLEAR", w * 0.86); bloom(c, 10, 0.44); banked(c, W, H, [], true, H * (H > 700 ? 0.46 : 0.51)); },
  // Crash: a foot catches the slope beside the pad.
  crash1(c, W, H) {
    const l = L(W, H); sky(c, W, H, l.hz); K.land(c, W, H, l.hz, { shift: 60 }); K.ground(c, W, H, near(W, H, l.y, l.px)); K.pad(c, l.px, l.y); const x = W * 0.79, y = l.y - 44; trail(c, x - 70, y - 190, x, y, 60, "#FF9A3C", 0.4); glow(c, x + 14, y + 26, 120, "#FF7A2A", 1); lander(c, x, y, { rot: 0.42, thrust: 0 }); glow(c, x + 14, y + 28, 46, "#FFFFFF", 1); shock(c, x + 14, y + 28, 46, "#FFC24A", 3.4, 0.95, 0.5); hud(c, W, H, { v: [0.96, 0.9, 0.82], done: 2, fuel: 0.4 }); controls(c, W, H, { a: 0.45 }); bloom(c, 10, 0.5);
  },
  crash2(c, W, H) {
    const l = L(W, H); sky(c, W, H, l.hz, { mood: "red" }); K.land(c, W, H, l.hz, { mood: "red", shift: 60 }); K.ground(c, W, H, near(W, H, l.y, l.px), { rim: "#FF6A4A", mood: "red" }); K.pad(c, l.px, l.y, { on: 0.25 }); const x = W * 0.68, y = l.y - 76; shock(c, x, y, 128, "#FFB04A", 4, 0.75); fire(c, x, y, 78);
    for (const [k, dx, dy, r, s] of [["dome", -18, -168, -0.5, 1.8], ["left", -148, -72, -0.8, 1.75], ["right", 78, -112, 0.7, 1.6], ["leg", -112, 34, -1.3, 1.5], ["leg", 92, 10, 1.1, 1.45], ["noz", -78, -148, 0.6, 1.7]]) { trail(c, x + dx * 0.25, y + dy * 0.25, x + dx, y + dy, 34, "#FF9A3C", 0.6); bit(c, k, x + dx, y + dy, r, s * 1.12); } hud(c, W, H, { v: [1, 0.95, 0.9], done: 2, fuel: 0.4, dead: true }); bloom(c, 10, 0.52);
  },
  crash3(c, W, H) {
    const l = L(W, H), G = near(W, H, l.y, l.px); sky(c, W, H, l.hz, { mood: "red" }); K.land(c, W, H, l.hz, { mood: "red", shift: 60 }); for (const [dy, r, a] of [[-60, 40, 0.7], [-120, 52, 0.55], [-190, 62, 0.35]]) smoke(c, W * 0.74 + dy * 0.12, l.y + dy, r, a, 0.3); K.ground(c, W, H, G, { rim: "#FF5A5A", mood: "red" }); K.pad(c, l.px, l.y, { on: 0.12, col: RD });
    fire(c, W * 0.75, l.y - 24, 30, 0.9); bit(c, "right", W * 0.83, l.y - 42, -0.32, 1.5); bit(c, "left", W * 0.17, l.y + 4, 0.42, 1.5); bit(c, "dome", l.px + 22, l.y - 13, 0.24, 1.5); bit(c, "leg", l.px - 38, l.y - 11, 1.52, 1.2); bit(c, "noz", W * 0.945, l.y - 52, -0.5, 1.3); edgeLight(c, W, H, RD, 0.25); bloom(c, 9, 0.45); banked(c, W, H, [], false, H * 0.4);
  },
  // Out of fuel: the engine coughs, then dies.
  fuel1(c, W, H) {
    const l = L(W, H); sky(c, W, H, l.hz); K.land(c, W, H, l.hz, { shift: 60 }); K.ground(c, W, H, near(W, H, l.y, l.px)); K.pad(c, l.px, l.y); const x = W * 0.4, y = H * 0.36; for (const [dx, dy, r, a, w] of [[2, 46, 13, 1, 0.9], [-8, 74, 17, 0.9, 0.5], [6, 106, 22, 0.7, 0.2], [-10, 144, 27, 0.5, 0]]) smoke(c, x + dx, y + dy, r, a, w); lander(c, x, y, { rot: 0.12, thrust: 0.34 }); for (const [q, L, w] of [[1.2, 46, 9], [1.95, 40, 8], [1.5, 62, 7]]) trail(c, x + Math.cos(q) * L, y + 20 + Math.sin(q) * L, x - 1, y + 20, w, "#FFD24A", 1); hud(c, W, H, { v: [0.55, 0.58, 0.56], done: 3, fuel: 0 }); controls(c, W, H, { press: true }); bloom(c, 9, 0.45);
  },
  // The lander drops out of the sky, and the pads it will never reach go dark one after the next.
  fuel2(c, W, H) {
    valley(c, W, H, [0, 0, 0, 0, 0], "red", [0, 0, 0.55, 1, 1]); const x = W * 0.36, y = H * 0.46; for (const [dx, dy, r, a] of [[12, -48, 17, 0.8], [22, -92, 23, 0.65], [28, -146, 29, 0.45], [30, -204, 34, 0.28]]) smoke(c, x + dx, y + dy, r, a); for (const dx of [-24, 0, 24]) trail(c, x + dx + 18, y - 160, x + dx, y - 20, 5, "#FF9AB0", 0.6); glow(c, x, y, 90, RD, 0.45); lander(c, x, y, { rot: -0.36, dead: true, s: 1.12 }); hud(c, W, H, { v: [0.94, 0.3, 0.14], done: 3, fuel: 0, dead: true }); bloom(c, 9, 0.45);
  },
  fuel3(c, W, H) {
    valley(c, W, H, [0, 0, 0, 0, 0], "red", [0, 0, 0, 0, 0]); const x = W * 0.43, y = H * 0.8 - 25; for (const [dx, dy, r, a] of [[8, -40, 17, 0.6], [16, -82, 23, 0.45], [22, -130, 28, 0.25]]) smoke(c, x + dx, y + dy, r, a); glow(c, x, y + 12, 100, RD, 0.6); lander(c, x, y, { rot: 0.16, dead: true, s: 1.08 }); glow(c, x + 24, y + 12, 16, RD, 1); edgeLight(c, W, H, RD, 0.25); word(c, W, H * 0.2, "STRANDED", W * 0.86, "red"); bloom(c, 9, 0.42); banked(c, W, H, [], false, H * 0.38);
  },
};
// Shared with rounds 2 and 3.
export { vecOf, dial, K, valley, bit, fire, FEET, sky, land, lander, hud, controls, wind, L, GD, GN, AM, RD, CY };
