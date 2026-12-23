// Hover: the look before the Codex redesign (commit dc0b3aef8), lit and finished further.
import { TAU, banked, bloom, clamp, css, cv, fbm, glow, lerp, mix, neon, rng, shock, flare, sprite, stars, trail, edgeLight } from "./kit.js";
const CY = "#3DFFE0", MG = "#FF4DFF", GD = "#FFD84A", GN = "#4BFF7A", OR = "#FF9A3C", LI = "#B49CFF", RD = "#FF3B5C";

/* ── sky ── */
function sky(c, W, H, { warm = null, a = 1 } = {}) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#02030A"); g.addColorStop(0.45, "#070820"); g.addColorStop(1, "#0D0B2C"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // One cloudy band of light across the field, in today's teal and blue, running to violet.
  const w = Math.ceil(W / 3), h = Math.ceil(H / 3), t = cv(w, h), x = t.getContext("2d"), im = x.createImageData(w, h), f = fbm(41, 5), q = fbm(77, 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w, v = j / h, d = (v - 0.62 + u * 0.36 + (f(i / 34, j / 34) - 0.5) * 0.35) / 0.3;
    const e = Math.exp(-d * d) * (0.2 + 1.35 * Math.max(0, f(i / 26 + 9, j / 26) - 0.28)), m = q(i / 50, j / 50);
    const col = warm ? mix(warm, "#7A2A1E", m) : m < 0.5 ? mix("#1C8FA8", "#2F55D8", m * 2) : mix("#2F55D8", "#A13BD6", (m - 0.5) * 2);
    const k = (j * w + i) * 4, z = e * 0.62 * a; im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = 255 * clamp(z);
  }
  x.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(t, 0, 0, W, H);
  stars(c, W, H, 230, 9, ["#FFFFFF", "#CFE4FF", "#FFE9C9"], 0.9);
}

/* ── the saucer: today's gold hull and cyan dome, drawn at 40 px ── */
const S = {};
const saucerVec = (dead) => (x) => {
    const el = (cx, cy, rx, ry, f) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.fillStyle = f; x.fill(); };
    const lg = (y0, y1, ...s) => { const g = x.createLinearGradient(0, y0, 0, y1); s.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
    // dome
    const d = x.createRadialGradient(17, 6, 1, 21, 11, 12);
    if (dead) { d.addColorStop(0, "#7E93A8"); d.addColorStop(0.5, "#33485E"); d.addColorStop(1, "#1A2636"); } else { d.addColorStop(0, "#F2FEFF"); d.addColorStop(0.3, "#9BEBFF"); d.addColorStop(0.65, "#38B8F2"); d.addColorStop(1, "#17669E"); }
    x.beginPath(); x.arc(21, 12, 10.6, Math.PI, 0); x.lineTo(31.6, 14); x.lineTo(10.4, 14); x.fillStyle = d; x.fill();
    if (!dead) { x.fillStyle = "#0E3E66"; x.beginPath(); x.arc(22, 11.4, 3.2, Math.PI, 0); x.fill(); x.fillRect(18.8, 11.2, 6.4, 3); x.fillStyle = "#5AE0A0"; x.fillRect(20.4, 9.6, 1.2, 1.4); x.fillRect(22.8, 9.6, 1.2, 1.4); x.fillStyle = "rgba(255,255,255,.95)"; x.fillRect(14, 5.4, 3, 1.3); x.fillRect(13, 6.8, 1.3, 2.6); }
    // hull
    el(21, 17.6, 20.6, 6.2, "#5E3A06");
    el(21, 16.6, 20.4, 5.6, dead ? lg(11, 22, [0, "#9A8450"], [0.45, "#6E5A2C"], [1, "#33270E"]) : lg(11, 22, [0, "#FFFBE0"], [0.25, "#FFE97A"], [0.5, "#FFC92E"], [0.75, "#D98A14"], [1, "#8A4E0A"]));
    el(21, 14.2, 13.4, 2.4, dead ? "#5A4A26" : "#B9770E"); el(21, 13.7, 12.4, 1.8, dead ? "#7A6A3E" : "#FFF0A0");
    // underside and engine
    x.beginPath(); x.moveTo(9, 20.6); x.lineTo(33, 20.6); x.lineTo(28, 25); x.lineTo(14, 25); x.closePath(); x.fillStyle = dead ? "#2A2230" : lg(20, 25, [0, "#7A5210"], [1, "#3A2350"]); x.fill();
    if (!dead) { x.fillStyle = "#FFF6CF"; x.fillRect(15, 24, 12, 1.6); }
    // rim lights
    [4.5, 11, 17.7, 24.3, 31, 37.5].forEach((k, i) => { x.fillStyle = dead ? "#3A2E18" : i % 2 ? "#FFFFFF" : "#FF5AD8"; x.beginPath(); x.arc(k, 17.6 + (Math.abs(k - 21) > 14 ? -0.6 : 0.8), 1.35, 0, TAU); x.fill(); });
};
const saucerArt = (dead) => sprite(42, 27, saucerVec(dead), 8);
function stamp(c, s, w, key) {
  if (!S[key]) { const t = cv(s.w, s.h), x = t.getContext("2d"), im = x.createImageData(s.w, s.h); for (let i = 0; i < s.w * s.h; i++) { const a = s.d[i * 4 + 3]; if (a < 0.45) continue; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = s.d[i * 4 + k]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); S[key] = t; }
  c.imageSmoothingEnabled = false; c.drawImage(S[key], -w / 2, (-w * s.h) / s.w / 2, w, (w * s.h) / s.w); c.imageSmoothingEnabled = true;
}
const LIVE = saucerArt(false), DEAD = saucerArt(true);
function saucer(c, x, y, { tilt = 0, w = 42, dead = 0, beam = 1, shields = 0, up = 0 } = {}) {
  if (!dead) { glow(c, x, y, 62, "#FFC24A", 0.5); }
  c.save(); c.translate(x, y); c.rotate(tilt);
  if (beam) { // the thruster beam under the hull
    c.save(); c.globalCompositeOperation = "lighter"; const L = 34 + 46 * up, g = c.createLinearGradient(0, 10, 0, 10 + L); g.addColorStop(0, css("#FFF3C0", 0.85 * beam)); g.addColorStop(0.25, css("#FFC23A", 0.45 * beam)); g.addColorStop(1, css("#FF7A2A", 0));
    c.fillStyle = g; c.beginPath(); c.moveTo(-8, 10); c.lineTo(8, 10); c.lineTo(15, 10 + L); c.lineTo(-15, 10 + L); c.fill();
    c.fillStyle = css("#FFFFFF", 0.6 * beam); c.beginPath(); c.moveTo(-5, 11); c.lineTo(5, 11); c.lineTo(0, 11 + L * 0.45); c.fill(); c.restore();
  }
  stamp(c, dead ? DEAD : LIVE, w, dead ? "d" : "l");
  if (!dead) { glow(c, -4, -8, 13, "#8FE8FF", 0.6); for (const k of [-16.5, -3.3, 9.9]) glow(c, k * (w / 42), 4, 7, "#FF5AD8", 0.7); }
  c.restore();
  // Shields: slim arcs of light hugging the hull, one per shield left.
  for (let i = 0; i < shields; i++) { const r = 29 + i * 5.5; c.save(); c.translate(x, y); c.rotate(tilt); neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, 0, -0.95, 0.95), "#59D8FF", 1.8, { a: 0.95 - i * 0.18 }); if (beam > 0.5) neon(c, (k) => k.ellipse(0, 0, r, r * 0.8, 0, Math.PI - 0.6, Math.PI + 0.6), "#59D8FF", 1.4, { a: 0.55 - i * 0.12, core: null }); c.restore(); }
}

/* ── gates ── */
const HALF = 19;
/** A: today's banded column as a lit glass tube; its bands are chevrons that point the way to fly. */
function gateA(c, x, y0, y1, dir, col, k, open, cap = clampEnd) {
  const len = y1 - y0; if (len <= 0) return;
  c.save(); glow(c, x, open === 1 ? y1 : y0, 70, col, 0.5 * k);
  const g = c.createLinearGradient(x - HALF, 0, x + HALF, 0); g.addColorStop(0, css(mix(col, "#070514", 0.35), 0.96)); g.addColorStop(0.18, css(mix(col, "#070514", 0.76), 0.95)); g.addColorStop(0.5, css(mix(col, "#070514", 0.86), 0.92)); g.addColorStop(0.82, css(mix(col, "#070514", 0.74), 0.95)); g.addColorStop(1, css(mix(col, "#070514", 0.4), 0.96));
  c.fillStyle = g; c.fillRect(x - HALF, y0, HALF * 2, len);
  c.beginPath(); c.rect(x - HALF, y0, HALF * 2, len); c.clip();
  const st = 21, e = open === 1 ? y1 : y0;
  for (let i = 0; i * st < len + st; i++) {
    const yy = open === 1 ? e - 13 - i * st : e + 13 + i * st, a = lerp(1, 0.2, Math.min(1, (i * st) / 270)) * k, d = dir * 7;
    c.globalCompositeOperation = "lighter"; c.lineJoin = "miter"; c.lineCap = "butt";
    for (const [w, al, cc] of [[13, 0.2, col], [6, 0.95, col], [2, 0.75, "#FFFFFF"]]) { c.strokeStyle = css(cc, al * a); c.lineWidth = w; c.beginPath(); c.moveTo(x - HALF - 1, yy + d); c.lineTo(x, yy - d); c.lineTo(x + HALF + 1, yy + d); c.stroke(); }
  }
  c.globalCompositeOperation = "source-over";
  c.fillStyle = "rgba(255,255,255,.34)"; c.fillRect(x - HALF + 5, y0, 2.4, len); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x + HALF - 8, y0, 3.5, len);
  c.restore();
  neon(c, (p) => { p.moveTo(x - HALF, y0); p.lineTo(x - HALF, y1); p.moveTo(x + HALF, y0); p.lineTo(x + HALF, y1); }, col, 2, { a: k });
  cap(c, x, open === 1 ? y1 : y0, open, k, col);
}
/** The docking clamp that closes a tube (Joe's pick, from Codex's gate B): a machined steel collar bolted over the glass, its flat gold face the edge of the gap. */
function clampEnd(c, x, y, open, k, col) {
  const w = HALF + 3; c.save(); c.translate(x, y); c.scale(1, open === 1 ? -1 : 1); glow(c, 0, 0, 58, "#FFD84A", 0.6 * k, 0.6); glow(c, 0, 18, 46, col, 0.5 * k);
  // the shadow the collar throws on the glass
  const s = c.createLinearGradient(0, 34, 0, 50); s.addColorStop(0, "rgba(3,2,12,.8)"); s.addColorStop(1, "rgba(3,2,12,0)"); c.fillStyle = s; c.fillRect(-HALF, 32, HALF * 2, 18);
  const body = (p) => { p.moveTo(-w, 5); p.lineTo(w, 5); p.lineTo(w, 22); p.lineTo(w - 9, 36); p.lineTo(-w + 9, 36); p.lineTo(-w, 22); p.closePath(); };
  const m = c.createLinearGradient(-w, 0, w, 0); for (const [p, q] of [[0, "#1A1E3E"], [0.1, "#6E7AB4"], [0.26, "#E4EAFF"], [0.36, "#A2AEDC"], [0.62, "#4A5488"], [0.9, "#20264E"], [1, "#4C5890"]]) m.addColorStop(p, css(mix(q, col, 0.16))); c.fillStyle = m; c.beginPath(); body(c); c.fill();
  const v = c.createLinearGradient(0, 5, 0, 36); v.addColorStop(0, "rgba(255,255,255,.3)"); v.addColorStop(0.3, "rgba(255,255,255,0)"); v.addColorStop(0.62, "rgba(5,4,20,.1)"); v.addColorStop(1, "rgba(5,4,20,.66)"); c.fillStyle = v; c.beginPath(); body(c); c.fill();
  neon(c, body, col, 1.8, { a: k, bloom: 0.8, core: null });
  // a lit slot let into the steel, and a jaw line under it
  c.fillStyle = "#070616"; c.beginPath(); c.roundRect(-w + 5, 9.5, w * 2 - 10, 10, 3); c.fill(); neon(c, (p) => { p.moveTo(-w + 10, 14.5); p.lineTo(w - 10, 14.5); }, col, 3.6, { a: k }); c.fillStyle = "rgba(6,5,22,.75)"; c.fillRect(-w + 11, 26, w * 2 - 22, 2.6); c.fillStyle = "rgba(235,240,255,.75)"; c.fillRect(-w + 11, 28.6, w * 2 - 22, 1);
  // the face of the clamp: gold, flat, solid
  const g = c.createLinearGradient(0, 0, 0, 7); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.3, "#FFE98A"); g.addColorStop(0.7, "#F5AA22"); g.addColorStop(1, "#8A4E0A"); c.fillStyle = g; c.beginPath(); c.roundRect(-w, 0, w * 2, 7, 1.6); c.fill(); c.restore();
}
/** The gold lip today's gates carry at the gap, lit. */
function lip(c, x, y, open, k = 1, w = HALF + 4) {
  const t = open === 1 ? y - 9 : y; glow(c, x, y, 52, "#FFD84A", 0.75 * k, 0.7);
  const g = c.createLinearGradient(0, t, 0, t + 9); g.addColorStop(0, "#FFFBE0"); g.addColorStop(0.35, "#FFE16A"); g.addColorStop(0.7, "#F0A21C"); g.addColorStop(1, "#8A4E0A");
  c.fillStyle = g; c.beginPath(); c.roundRect(x - w, t, w * 2, 9, 3); c.fill(); c.fillStyle = "#FFFFFF"; c.fillRect(x - w + 4, open === 1 ? t + 6.6 : t + 1.2, w * 2 - 8, 1.4);
}
const goldEnd = (c, x, y, open, k) => lip(c, x, y, open, k);
/** B: two slim rails and a neon hoop hung in the gap: the ship flies through the ring. */
function gateB(c, x, top, bot, dir, col, k, H, front) {
  const cy = (top + bot) / 2, ry = (bot - top) / 2, rx = 21, tl = dir * 0.0;
  if (!front) {
    for (const s of [-6, 6]) neon(c, (p) => { p.moveTo(x + s, -4); p.lineTo(x + s, top - 6); p.moveTo(x + s, bot + 6); p.lineTo(x + s, H + 4); }, col, 2.2, { a: 0.85 * k });
    for (let y = top - 26, i = 0; y > 0; y -= 26, i++) neon(c, (p) => { p.moveTo(x - 6, y); p.lineTo(x + 6, y); }, col, 1.6, { a: Math.max(0.2, 0.8 - i * 0.05) * k, core: null });
    for (let y = bot + 26, i = 0; y < H; y += 26, i++) neon(c, (p) => { p.moveTo(x - 6, y); p.lineTo(x + 6, y); }, col, 1.6, { a: Math.max(0.2, 0.8 - i * 0.05) * k, core: null });
    glow(c, x, cy, ry * 1.5, col, 0.3 * k);
    c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(x, cy, 0, x, cy, ry); g.addColorStop(0, css(col, 0.03)); g.addColorStop(0.75, css(col, 0.12 * k)); g.addColorStop(1, css(col, 0.42 * k)); c.fillStyle = g; c.beginPath(); c.ellipse(x, cy, rx, ry, tl, 0, TAU); c.fill(); c.restore();
    neon(c, (p) => p.ellipse(x, cy, rx, ry, tl, Math.PI * 0.5, Math.PI * 1.5), col, 4.5, { a: 0.95 * k });
    chev(c, x, cy, dir, "#FFFFFF", col, k);
  } else {
    neon(c, (p) => p.ellipse(x, cy, rx, ry, tl, -Math.PI * 0.5, Math.PI * 0.5), col, 6, { a: k });
    for (const y of [top, bot]) { glow(c, x, y, 34, "#FFD84A", 0.8 * k); c.fillStyle = "#FFE16A"; c.beginPath(); c.roundRect(x - 13, y - 6, 26, 12, 5); c.fill(); c.fillStyle = "#FFFDF0"; c.beginPath(); c.roundRect(x - 9, y - 4, 18, 4, 2); c.fill(); c.fillStyle = "rgba(138,78,10,.8)"; c.fillRect(x - 11, y + 3, 22, 2); }
  }
}
function chev(c, x, y, dir, core, col, k) {
  if (dir) for (const o of [-13, 0, 13]) neon(c, (p) => { p.moveTo(x - 9, y + o + dir * 4.5); p.lineTo(x, y + o - dir * 4.5); p.lineTo(x + 9, y + o + dir * 4.5); }, col, 3, { a: k * (0.65 + (0.35 * -o * dir) / 13), core });
  else for (const o of [-6, 6]) neon(c, (p) => { p.moveTo(x - 9, y + o); p.lineTo(x + 9, y + o); }, col, 3, { a: k, core });
}
/** C: two chunky emitters at the gap and one thick beam from each, with pulses running the way to fly. */
function gateC(c, x, y0, y1, dir, col, k, open) {
  const len = y1 - y0; if (len <= 0) return;
  c.save(); c.globalCompositeOperation = "lighter";
  const g = c.createLinearGradient(x - 26, 0, x + 26, 0); g.addColorStop(0, css(col, 0)); g.addColorStop(0.5, css(col, 0.42 * k)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(x - 26, y0, 52, len); c.restore();
  neon(c, (p) => { p.moveTo(x, y0); p.lineTo(x, y1); }, col, 9, { a: k, cap: "butt" });
  for (let i = 0; i * 44 < len - 34; i++) { const y = open === 1 ? y1 - 46 - i * 44 : y0 + 46 + i * 44, a = lerp(1, 0.35, Math.min(1, (i * 44) / 300)) * k; glow(c, x, y, 26, col, 0.8 * a); if (dir) { c.fillStyle = css("#FFFFFF", a); c.beginPath(); c.moveTo(x - 11, y + dir * 6); c.lineTo(x, y - dir * 8); c.lineTo(x + 11, y + dir * 6); c.lineTo(x, y + dir * 1.5); c.fill(); } else { c.fillStyle = css("#FFFFFF", a); c.beginPath(); c.roundRect(x - 11, y - 2.2, 22, 4.4, 2.2); c.fill(); } }
  // the emitter: a dark steel housing with a hot lens
  const e = open === 1 ? y1 : y0, s = open === 1 ? -1 : 1; glow(c, x, e, 60, col, 0.7 * k);
  c.save(); c.translate(x, e); c.scale(1, s);
  const m = c.createLinearGradient(-22, 0, 22, 0); m.addColorStop(0, "#20264A"); m.addColorStop(0.3, "#A9B8EE"); m.addColorStop(0.5, "#5A66A0"); m.addColorStop(1, "#141834");
  c.fillStyle = m; c.beginPath(); c.moveTo(-22, 4); c.lineTo(-17, 0); c.lineTo(17, 0); c.lineTo(22, 4); c.lineTo(22, 17); c.lineTo(11, 28); c.lineTo(-11, 28); c.lineTo(-22, 17); c.fill();
  c.strokeStyle = css(col, 0.9); c.lineWidth = 1.4; c.stroke(); c.restore();
  neon(c, (p) => { p.moveTo(x - 13, e + s * 9); p.lineTo(x + 13, e + s * 9); }, col, 4, { a: k });
}
function gate(c, H, style, { x, top, bot, dir, col, k = 1 }, front = false) {
  if (style === "B") return gateB(c, x, top, bot, dir, col, k, H, front);
  if (front) return;
  const f = style === "C" ? gateC : gateA, cap = style === "A0" ? goldEnd : K.cap; f(c, x, -6, top, dir, col, k, 1, cap); f(c, x, bot, H + 6, dir, col, k, 0, cap);
}

/* ── the race's two slim lines ── */
function progress(c, W, p, col = CY) {
  const x0 = 16, x1 = W - 16, y = 13, x = lerp(x0, x1, p);
  c.fillStyle = "rgba(150,170,255,.24)"; c.beginPath(); c.roundRect(x0, y - 1.5, x1 - x0, 3, 1.5); c.fill();
  if (p > 0.01) neon(c, (k) => { k.moveTo(x0, y); k.lineTo(x, y); }, col, 2.6);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { c.fillStyle = (i + j) % 2 ? "#10122E" : "#FFFFFF"; c.fillRect(x1 - 6 + i * 4, y - 6 + j * 4, 4, 4); }
  glow(c, x, y, 16, "#FFD84A", 0.9); c.save(); c.translate(x, y); stamp(c, LIVE, 20, "l"); c.restore();
}
function boost(c, W, H, v, live = false) {
  const L = W * 0.5, x0 = (W - L) / 2, y = H - 26;
  c.fillStyle = "rgba(4,6,28,.6)"; c.beginPath(); c.roundRect(x0 - 3, y - 5, L + 6, 10, 5); c.fill(); c.strokeStyle = "rgba(170,190,255,.45)"; c.lineWidth = 1; c.stroke();
  if (v > 0.02) { const col = v >= 1 || live ? GD : CY; if (v >= 1) glow(c, W / 2, y, L * 0.62, GD, 0.35, 0.3); neon(c, (k) => { k.moveTo(x0 + 2, y); k.lineTo(x0 + L * v - 2, y); }, col, 4.6); if (live) glow(c, x0 + L * v, y, 26, "#FFFFFF", 0.9); }
}
function streaks(c, W, H, x, y, seed = 4) {
  const r = rng(seed); c.save(); c.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) { const yy = r() * H, L = 60 + r() * 210, xx = r() * (W + 160) - 80, a = 0.12 + r() * 0.42, h = r() > 0.8 ? 2.4 : 1.1, col = ["#8FE8FF", "#FFFFFF", "#FFD84A", "#FF9AF0"][Math.floor(r() * 4)]; const g = c.createLinearGradient(xx, 0, xx + L, 0); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(xx, yy, L, h); }
  c.restore();
}
function afterburn(c, x, y, L = 150) {
  c.save(); c.globalCompositeOperation = "lighter";
  for (const [h, col, a, l] of [[30, "#FF5A2A", 0.42, 1], [20, "#FFB52E", 0.7, 0.86], [10, "#FFF7D0", 1, 0.62]]) { const g = c.createLinearGradient(x, 0, x - L * l, 0); g.addColorStop(0, css(col, a)); g.addColorStop(0.5, css(col, a * 0.45)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - h / 2); c.quadraticCurveTo(x - L * l * 0.4, y - h * 0.42, x - L * l, y); c.quadraticCurveTo(x - L * l * 0.4, y + h * 0.42, x, y + h / 2); c.fill(); }
  c.restore(); glow(c, x - 18, y, 70, "#FFB52E", 0.65);
}

/* ── gantries ── */
function truss(c, x0, y0, x1, y1, w, col) {
  const v = x0 === x1, L = v ? y1 - y0 : x1 - x0;
  c.save(); c.translate(x0, y0); if (v) c.rotate(Math.PI / 2);
  const g = c.createLinearGradient(0, -w / 2, 0, w / 2); g.addColorStop(0, "#5C6AB0"); g.addColorStop(0.22, "#2A3266"); g.addColorStop(0.8, "#141838"); g.addColorStop(1, "#3B4685");
  c.strokeStyle = "#3C4886"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i + w <= L; i += w) { c.moveTo(i, -w / 2 + 3); c.lineTo(i + w / 2, w / 2 - 3); c.lineTo(i + w, -w / 2 + 3); } c.stroke();
  c.strokeStyle = "#8C9BE0"; c.lineWidth = 0.9; c.beginPath(); for (let i = 0; i + w <= L; i += w) { c.moveTo(i, -w / 2 + 2); c.lineTo(i + w / 2, w / 2 - 4); c.lineTo(i + w, -w / 2 + 2); } c.stroke();
  for (const s of [-1, 1]) { c.fillStyle = g; c.fillRect(0, s * (w / 2) - 3.5, L, 7); c.fillStyle = "rgba(210,222,255,.75)"; c.fillRect(0, s * (w / 2) - 3.5, L, 1.2); }
  c.restore();
  neon(c, (p) => (v ? (p.moveTo(x0, y0), p.lineTo(x0, y1)) : (p.moveTo(x0, y0), p.lineTo(x1, y0))), col, 2.4);
}
function lamp(c, x, y, r, col, on) {
  c.fillStyle = "#0A0C20"; c.beginPath(); c.arc(x, y, r + 7, 0, TAU); c.fill(); const m = c.createLinearGradient(0, y - r - 7, 0, y + r + 7); m.addColorStop(0, "#C6D2FF"); m.addColorStop(0.4, "#4A568E"); m.addColorStop(1, "#1C2248"); c.strokeStyle = m; c.lineWidth = 4; c.stroke();
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r);
  if (on) { g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.22, css(mix(col, "#FFFFFF", 0.55))); g.addColorStop(0.6, col); g.addColorStop(1, css(mix(col, "#12040A", 0.45))); } else { g.addColorStop(0, css(mix(col, "#0A0A1C", 0.6))); g.addColorStop(1, css(mix(col, "#0A0A1C", 0.86))); }
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.strokeStyle = "rgba(0,0,0,.16)"; c.lineWidth = 1; for (let k = -r; k < r; k += 5) { c.beginPath(); c.moveTo(x + k, y - r); c.lineTo(x + k, y + r); c.moveTo(x - r, y + k); c.lineTo(x + r, y + k); c.stroke(); } c.restore();
  c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(x - r * 0.28, y - r * 0.52, r * 0.42, r * 0.17, -0.4, 0, TAU); c.fill();
  if (on) glow(c, x, y, r * 3.6, col, 0.8);
}
function cheq(c, x, y0, y1, n, s, a = 1) { for (let j = 0; j * s < y1 - y0; j++) for (let i = 0; i < n; i++) { c.fillStyle = (i + j) % 2 ? css("#150F30", 0.9 * a) : css("#FFFFFF", 0.95 * a); c.fillRect(x + i * s, y0 + j * s, s, Math.min(s, y1 - y0 - j * s)); } }
function finishGate(c, x, H, col, lit, m = 40) {
  glow(c, x, H / 2, H * 0.5, col, 0.35 * lit);
  cheq(c, x - 16, 0, H, 4, 8, 0.45 + 0.5 * lit);
  neon(c, (p) => { p.moveTo(x - 20, 0); p.lineTo(x - 20, H); p.moveTo(x + 20, 0); p.lineTo(x + 20, H); }, col, 3.2, { a: 0.35 + 0.65 * lit });
  for (let y = m; y < H; y += (H - 2 * m) / 7) for (const s of [-20, 20]) { if (lit > 0.5) glow(c, x + s, y, 30, col, 0.9); c.fillStyle = lit > 0.5 ? "#FFFDF0" : css(mix(col, "#0A0A1C", 0.55)); c.beginPath(); c.arc(x + s, y, 5.5, 0, TAU); c.fill(); }
}
export function arc(c, x0, y0, x1, y1, seed, col = "#8FE8FF", w = 2) { const r = rng(seed), P = [[x0, y0]]; for (let i = 1; i < 6; i++) P.push([lerp(x0, x1, i / 6) + (r() - 0.5) * 18, lerp(y0, y1, i / 6) + (r() - 0.5) * 18]); P.push([x1, y1]); neon(c, (p) => P.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))), col, w); glow(c, x1, y1, 16, col, 0.8); }
/** A puff of smoke: overlapping lobes, lit from the upper left. */
export function smoke(c, x, y, r, a, warm = 0) {
  const q = rng(Math.round(x * 7 + y * 13));
  for (let i = 0; i < 9; i++) { const t = q() * TAU, d = r * (0.25 + 0.5 * q()), px = x + Math.cos(t) * d, py = y + Math.sin(t) * d * 0.8, R = r * (0.45 + 0.3 * q()); const g = c.createRadialGradient(px - R * 0.35, py - R * 0.4, 0, px, py, R); g.addColorStop(0, css(mix("#9C98BC", "#FFA05A", warm), a * 0.5)); g.addColorStop(0.5, css(mix("#565078", "#8E3A34", warm), a * 0.34)); g.addColorStop(1, css("#221C3C", 0)); c.fillStyle = g; c.fillRect(px - R, py - R, R * 2, R * 2); }
}

/* ── scenes ── */
function options(style) {
  return (c, W, H) => {
    const s = H / 792, G = [{ x: 22, top: 0.36 * H, bot: 0.36 * H + 150 * s, dir: 0, col: CY, k: 0.75 }, { x: 205, top: 0.22 * H, bot: 0.22 * H + 142 * s, dir: 1, col: MG }, { x: W - 8, top: 0.57 * H, bot: 0.57 * H + 146 * s, dir: -1, col: GN, k: 0.95 }];
    sky(c, W, H); G.forEach((g) => gate(c, H, style, g)); saucer(c, 118, 0.385 * H, { tilt: -0.26, shields: 2, up: 1 }); G.forEach((g) => gate(c, H, style, g, true));
    progress(c, W, 0.46); boost(c, W, H, 0.7); bloom(c, 9, 0.5);
  };
}
const PICK = "A";
/** The parts round 2 swaps for its own; round 1 uses these. */
const K = { sky, saucer, progress, streaks, cap: clampEnd, gate: null, still: false, lamp, smoke };
/** The home straight's own lights, a row above and a row below: gold as the race is won, or going out one by one as the clock runs down. */
function course(c, W, H, lit, col, head = false) {
  const n = 15; for (const y of [38, H - 52]) { c.fillStyle = "rgba(120,130,200,.3)"; c.fillRect(0, y - 0.7, W, 1.4);
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) * W) / n, k = clamp(lit * n - i); if (k) glow(c, x, y, 21, col, 0.85 * k); c.fillStyle = "#0C0E26"; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); const g = c.createRadialGradient(x - 1.4, y - 1.6, 0, x, y, 4.6); g.addColorStop(0, css(mix("#3A3A66", "#FFFFFF", k))); g.addColorStop(0.5, css(mix("#24244A", mix(col, "#FFFFFF", 0.35), k))); g.addColorStop(1, css(mix("#15152E", col, k))); c.fillStyle = g; c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill(); c.strokeStyle = css(mix("#5A5C90", col, k), 0.8); c.lineWidth = 1; c.stroke(); }
    if (head) flare(c, lit * W, y, 26, col); }
}
export const scenes = {
  "gate-a": options("A0"), "gate-b": options("B"), "gate-c": options("C"),
  start(c, W, H) {
    K.sky(c, W, H); const y = H * 0.17, r = H > 700 ? 34 : 30, sy = H * 0.56;
    // the launch deck, then the gantry standing on it
    const dy = sy + 46; glow(c, W / 2, dy, W * 0.8, "#FF3B5C", 0.32, 0.4);
    const d = c.createLinearGradient(0, dy, 0, H); d.addColorStop(0, "#232A5C"); d.addColorStop(0.12, "#12163A"); d.addColorStop(1, "#060716"); c.fillStyle = d; c.beginPath(); c.moveTo(-2, dy); c.lineTo(W + 2, dy); c.lineTo(W + 2, H); c.lineTo(-2, H); c.fill();
    c.save(); c.beginPath(); c.rect(0, dy, W, H - dy); c.clip();
    for (let i = -9; i <= 9; i++) { c.strokeStyle = css("#5A6AE0", 0.34); c.lineWidth = 1; c.beginPath(); c.moveTo(W / 2 + i * 26, dy); c.lineTo(W / 2 + i * 92, H); c.stroke(); }
    for (let k = 0; k < 9; k++) { const yy = dy + (H - dy) * (k / 9) ** 1.7; c.strokeStyle = css("#5A6AE0", 0.12 + 0.3 * (k / 9)); c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
    // the start line, chequered, running away under the ship
    for (let j = 0; j < 14; j++) for (let i = 0; i < 3; i++) { const t0 = (j / 14) ** 1.6, t1 = ((j + 1) / 14) ** 1.6, X = (u, t) => lerp(W * 0.44, W * 0.4, t) + u * lerp(10, 34, t); c.fillStyle = (i + j) % 2 ? "#171238" : "#EAF0FF"; c.globalAlpha = 0.95 - t0 * 0.45; c.beginPath(); c.moveTo(X(i, t0), lerp(dy, H, t0)); c.lineTo(X(i + 1, t0), lerp(dy, H, t0)); c.lineTo(X(i + 1, t1), lerp(dy, H, t1)); c.lineTo(X(i, t1), lerp(dy, H, t1)); c.fill(); }
    c.restore(); c.globalAlpha = 1; neon(c, (p) => { p.moveTo(0, dy); p.lineTo(W, dy); }, MG, 3);
    glow(c, W * 0.34, dy + 10, 90, "#FFC24A", 0.7, 0.3);
    for (const x of [26, W - 26]) truss(c, x, y - 10, x, dy - 2, 26, CY);
    truss(c, 0, y - 24, W, y - 24, 30, CY); truss(c, 0, y + 24 + r, W, y + 24 + r, 0.1, MG);
    c.fillStyle = "#0B0D26"; c.beginPath(); c.roundRect(W / 2 - 3 * r - 40, y - r + 4, 6 * r + 80, 2 * r + 34, 22); c.fill(); neon(c, (p) => p.roundRect(W / 2 - 3 * r - 40, y - r + 4, 6 * r + 80, 2 * r + 34, 22), MG, 2.6);
    for (let i = 0; i < 3; i++) K.lamp(c, W / 2 + (i - 1) * (2 * r + 24), y + 21, r, "#FF2E4E", true);
    // red light falling from the lamps
    glow(c, W / 2, y + 120, W * 0.8, "#FF2E4E", 0.34, 0.9); glow(c, W / 2, dy + 26, W * 0.7, "#FF2E4E", 0.4, 0.22);
    K.saucer(c, W * 0.34, sy, { shields: 3, w: 42, up: 0 });
    K.progress(c, W, 0); boost(c, W, H, 0); bloom(c, 10, 0.5);
  },
  cruise: options("A"),
  mid(c, W, H) {
    K.sky(c, W, H); K.streaks(c, W, H); const s = H / 792;
    const G = [{ x: 146, top: 0.40 * H, bot: 0.40 * H + 146 * s, dir: 1, col: MG, k: 1.15 }, { x: 330, top: 0.16 * H, bot: 0.16 * H + 132 * s, dir: 1, col: CY }];
    // the fork: a second way through the same gate, lower and narrower
    gate(c, H, PICK, G[0]);
    const f = G[1], b = 0.66 * H; gateA(c, f.x, -6, f.top, 1, f.col, 1, 1); gateA(c, f.x, f.bot, (f.bot + b) / 2, 1, f.col, 1, 0); gateA(c, f.x, (f.bot + b) / 2, b, -1, GD, 1, 1); gateA(c, f.x, b + 96 * s, H + 6, -1, GD, 1, 0);
    const y = 0.40 * H + 62 * s; shock(c, 146, y + 6, 58 * s, GD, 2.4, 0.8); afterburn(c, 162, y + 3, 190); K.saucer(c, 176, y, { tilt: -0.16, shields: 2, beam: 0.4 });
    K.progress(c, W, 0.47); boost(c, W, H, 0.62, true); bloom(c, 9, 0.52);
  },
  win1(c, W, H) {
    K.sky(c, W, H); K.streaks(c, W, H, 0, 0, 12); const x = W * 0.5, y = H * 0.44; course(c, W, H, 0.64, GD, true); finishGate(c, x, H, GD, 1);
    shock(c, x, y, 74, "#FFF3C0", 4); shock(c, x, y, 128, GD, 3, 0.65); glow(c, x, y, 230, GD, 0.85); afterburn(c, x + 26, y, 230); K.saucer(c, x + 44, y, { tilt: -0.1, shields: 2, beam: 0 });
    K.progress(c, W, 1, GD); boost(c, W, H, 0.12, true); bloom(c, 10, 0.55);
  },
  win2(c, W, H) {
    K.sky(c, W, H, { warm: "#C98A2A", a: 1.15 }); const x = W * 0.5, y = H * 0.23; course(c, W, H, 1, GD); finishGate(c, W * 0.16, H, GD, 1); climb(c, x, y, H, 1);
    for (const [k, a] of [[0.36, 0.9], [0.55, 0.65], [0.76, 0.42]]) shock(c, x, H * k, 60 + k * 130, GD, 3, a, 0.3);
    K.saucer(c, x, y, { w: 54, beam: 0 }); K.progress(c, W, 1, GD); bloom(c, 11, 0.6);
  },
  win3(c, W, H) {
    K.sky(c, W, H, { warm: "#C98A2A", a: 1.25 }); course(c, W, H, 1, GD); finishGate(c, W * 0.16, H, GD, 1); climb(c, W * 0.5, -30, H, 0.62); edgeLight(c, W, H, "#FFB52E", 0.3); K.progress(c, W, 1, GD); bloom(c, 11, 0.5); banked(c, W, H, [], true);
  },
  loss1(c, W, H) {
    K.sky(c, W, H); course(c, W, H, 0.86, CY); finishGate(c, W * 0.9, H, "#8C9BE0", 0.15); if (K.gate) K.gate(c, H, 24, 0.3 * H, 0.49 * H, 0, CY); else gate(c, H, PICK, { x: 24, top: 0.3 * H, bot: 0.3 * H + 0.19 * H, dir: 0, col: LI, k: 0.7 });
    const x = W * 0.5, y = H * 0.4; for (const [dx, dy, r, w] of [[-46, 6, 15, 0.8], [-76, -2, 21, 0.45], [-112, -14, 28, 0.15], [-150, -30, 34, 0]]) smoke(c, x + dx, y + dy, r, 0.75, w);
    glow(c, x - 24, y + 4, 56, "#FF7A2A", 0.95); afterburn(c, x - 16, y + 4, 44); K.saucer(c, x, y, { tilt: 0.12, beam: 0.35 });
    for (const [q, L, w] of [[2.75, 62, 10], [2.35, 46, 8], [2.0, 34, 7]]) trail(c, x - 16 + Math.cos(q) * L, y + 6 + Math.sin(q) * L, x - 16, y + 6, w, "#FFD24A", 1); arc(c, x - 17, y - 9, x + 19, y + 1, 8, "#8FE8FF", 1.6); K.progress(c, W, 0.93); boost(c, W, H, 0.04); bloom(c, 9, 0.5);
  },
  loss2(c, W, H) {
    K.sky(c, W, H, { warm: "#8A2440", a: 0.8 }); course(c, W, H, 0.42, CY); finishGate(c, W * 0.86, H, "#8C9BE0", 0.05); const x = W * 0.5, y = H * 0.5;
    for (const [dx, dy, r, w] of [[-14, -40, 26, 0.5], [-34, -78, 33, 0.25], [-50, -124, 40, 0.06], [-60, -176, 44, 0]]) smoke(c, x + dx, y + dy, r, 0.72, w);
    glow(c, x, y + 8, 150, RD, 0.75); K.saucer(c, x, y, { tilt: 0.42, w: 50, dead: 1, beam: 0 }); glow(c, x - 6, y + 14, 48, "#FF8A3A", 0.95);
    // the last charge crackles over the hull and out of the dead engine
    arc(c, x - 27, y - 18, x + 25, y - 4, 5, "#8FE8FF", 1.8); arc(c, x - 18, y + 2, x + 30, y + 18, 15, "#8FE8FF", 1.8); arc(c, x + 20, y - 8, x + 44, y - 34, 11, "#8FE8FF", 1.8);
    for (const [q, L, w] of [[1.85, 74, 5], [2.1, 50, 4], [1.62, 46, 3.4], [2.36, 62, 3]]) trail(c, x - 10 + Math.cos(q) * L, y + 14 + Math.sin(q) * L, x - 8, y + 12, w * 2.4, "#FFC24A", 0.95);
    K.progress(c, W, 0.93, RD); bloom(c, 10, 0.55);
  },
  loss3(c, W, H) {
    K.sky(c, W, H, { warm: "#A32A48", a: 1.05 }); course(c, W, H, 0, CY); finishGate(c, W * 0.8, H, RD, 0.12); const x = W * 0.42, y = H - 76;
    for (const [dx, dy, r] of [[6, -40, 20], [16, -86, 28], [30, -140, 34]]) smoke(c, x + dx, y + dy, r, 0.4);
    glow(c, x, y, 170, RD, 0.55); K.saucer(c, x, y, { tilt: 0.24, w: 50, dead: 1, beam: 0 }); glow(c, x + 6, y + 10, 16, "#FF5A3A", 0.9); edgeLight(c, W, H, RD, 0.34); K.progress(c, W, 0.93, RD); bloom(c, 10, 0.45); banked(c, W, H, [], false);
  },
};
function climb(c, x, y, H, a) {
  c.save(); c.globalCompositeOperation = "lighter";
  for (let yy = Math.max(-2, y - 6); yy < H; yy += 2) {
    const t = clamp((yy - y) / (H - y)), head = clamp((yy - y + 6) / 26), w = (30 + 66 * t) * (0.35 + 0.65 * head), k = a * (1 - 0.72 * t);
    const g = c.createLinearGradient(x - w, 0, x + w, 0); for (const [p, col, al] of [[0, "#FF7A1E", 0], [0.2, "#FF8A1E", 0.22], [0.36, "#FFB52E", 0.62], [0.46, "#FFE58A", 0.95], [0.5, "#FFFFFF", 1], [0.54, "#FFE58A", 0.95], [0.64, "#FFB52E", 0.62], [0.8, "#FF8A1E", 0.22], [1, "#FF7A1E", 0]]) g.addColorStop(p, css(col, al * k));
    c.fillStyle = g; c.fillRect(x - w, yy, w * 2, 2);
  }
  const r = rng(6); for (let i = 0; i < (K.still ? 0 : 16); i++) { const px = x + (r() - 0.5) * 150, py = y + 60 + r() * (H - y), L = 50 + r() * 130, g = c.createLinearGradient(0, py, 0, py + L); g.addColorStop(0, css("#FFE28C", 0.75 * a)); g.addColorStop(1, css("#FFE28C", 0)); c.fillStyle = g; c.fillRect(px, py, 2, L); }
  c.restore(); glow(c, x, Math.max(y, 0), 170, GD, 0.9 * a);
}
// Shared with rounds 2 and 3.
export { course, finishGate, afterburn, climb, K, GN, OR, saucerVec, gateA, clampEnd, goldEnd, HALF, boost, CY, MG, GD };
