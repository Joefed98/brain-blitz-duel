import { W, H, TAU, frame, header, world, crop, place, canvas, mount, imgs, rng, lerp, clamp, smooth, rgba, glow, sprite, bloom, noise2, field, done } from "./kit.js";
const A = "./assets/swerve/";
const I = await imgs(Object.fromEntries(["ship", "ship-l", "ship-r", "teal0", "teal1", "teal2", "iron0", "iron1", "orange0", "planet", "chunk0", "chunk1", "chunk2", "chunk3", "shard0", "shard1", "shard2", "shard3", "wing-l", "wing-r", "core", "pod", "ship-front", "ship-side", "frag0", "frag1", "frag2", "frag3", "gem0", "gem1", "gem2", "gem3"].map((k) => [k, A + k + ".webp"])));
Object.assign(I, await imgs({ fire0: "./assets/fx/fire0.webp", burn0: "./assets/fx/burn0.webp" }));
// "fix-…" draws a signed moment with the broken rock and the crystals remade: pieces of the asteroids' own stone, lit crystals with faces.
const FIX = frame.startsWith("fix-"), MOMENT = frame.replace(/^fix-/, ""); if (FIX) for (let i = 0; i < 4; i++) { I["chunk" + i] = I["frag" + i]; I["shard" + i] = I["gem" + i]; }
const crystal = (g, k, x, y, s, rot, filter) => { const im = I["shard" + (k % 4)]; sprite(g, im, x, y, FIX ? s * 1.5 * Math.min(1, im.width / im.height) : s, { rot, filter: FIX ? "saturate(1.9) contrast(1.35) brightness(0.98)" : filter }); };
const VP = { x: 205, y: 262 };
const HAZE = "#3b1f74";

/* ---- the deep field ---- */
function sky(g, o = {}) {
  const { fbm } = noise2(5), vx = o.vx ?? VP.x, vy = o.vy ?? VP.y, warm = o.warm ?? 0;
  field(g, (x, y) => {
    const u = x / 190, v = y / 190, w1 = fbm(u * 1.1 + 3, v * 1.1 + 1, 4), w2 = fbm(u * 1.1 + 9.2, v * 1.1 + 7.7, 4);
    const n = fbm(u + w1 * 1.9, v + w2 * 1.9, 6), m = fbm(u * 2.1 + w2 * 1.5 + 20, v * 2.1 + w1 * 1.5, 5);
    const d = Math.hypot(x - vx, (y - vy) * 0.8) / 520, base = 1 - smooth(0, 1.1, d);
    const c = smooth(0.40, 0.78, n), f = smooth(0.48, 0.80, m) * c, t = y / H;
    let r = lerp(13, 40, base) + c * 44 * (0.35 + base) + f * 20, gg = lerp(9, 17, base) + c * 20 * (0.35 + base) + f * 14, b = lerp(34, 82, base) + c * 72 * (0.35 + base) + f * 30;
    r += warm * base * 60; gg += warm * base * 26;
    const dk = 1 - 0.45 * smooth(0.62, 1, t); return [r * dk, gg * dk, b * dk];
  }, 0.75);
  const r = rng(12);
  g.save(); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * H, s = Math.pow(r(), 6) * 1.1 + 0.28; g.fillStyle = `rgba(${200 + r() * 55 | 0},${190 + r() * 60 | 0},255,${0.25 + r() * 0.65})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
  g.restore();
  for (let i = 0; i < 9; i++) { const x = r() * W, y = r() * H * 0.8; glow(g, x, y, 5 + r() * 5, "#cfc0ff", 0.55, 3); }
}
function planet(g, x, y, w, rot = 0, { far = 0.24, bright = 0.74 } = {}) {
  glow(g, x - w * 0.02, y, w * 0.42, "#8a4dff", 0.30, 1.6);
  const h = (w * I.planet.height) / I.planet.width, c = canvas(w, h); c.filter = `saturate(1.5) contrast(1.1) brightness(${bright})`; c.drawImage(I.planet, 0, 0, w, h); c.filter = "none"; c.globalCompositeOperation = "source-atop"; c.fillStyle = rgba("#4b259c", far); c.fillRect(0, 0, w, h);
  g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(c.canvas, -w / 2, -h / 2, w, h); g.restore();
}
/** Dust streaming past: short lines away from the vanishing point. */
function streaks(g, n, seed, k = 1, vp = VP) {
  const r = rng(seed); g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = 120 + Math.pow(r(), 0.7) * 560, l = d * (0.03 + 0.06 * r()) * k, c = Math.cos(a), s = Math.sin(a); const x = vp.x + c * d, y = vp.y + s * d; const gr = g.createLinearGradient(x, y, x + c * l, y + s * l); const al = 0.05 + 0.3 * r() * clamp(d / 420); gr.addColorStop(0, "rgba(190,170,255,0)"); gr.addColorStop(1, `rgba(214,200,255,${al})`); g.strokeStyle = gr; g.lineWidth = 0.4 + d / 620; g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * l, y + s * l); g.stroke(); }
  g.restore();
}
/** A rock `size` px wide: hazed by distance, lit on the side that faces a light (the beam). */
function rock(g, kind, x, y, size, { rot = 0, fog = 0, light = null, blur = 0, a = 1, bright = 1 } = {}) {
  const im = I[kind], shard = FIX && kind.startsWith("chunk"), p = shard ? 1.9 : 1.25; if (shard) size *= (1.12 * im.width) / im.height; const w = size * p, c = canvas(w, w), h = (size * im.height) / im.width;
  c.translate(w / 2, w / 2); c.rotate(rot); c.filter = kind.startsWith('chunk') && !FIX ? `brightness(${bright * 0.72}) contrast(1.5) saturate(1.05)` : kind.startsWith('iron') ? `brightness(${bright * 0.80}) contrast(1.22) saturate(0.55)` : `brightness(${bright * 1.12}) contrast(1.06) saturate(1.25)`; c.drawImage(im, -size / 2, -h / 2, size, h); c.filter = "none"; c.rotate(-rot);
  c.globalCompositeOperation = "source-atop";
  if (light) { const dx = light.x - x, dy = light.y - y, l = Math.hypot(dx, dy) || 1, gr = c.createLinearGradient((dx / l) * size * 0.55, (dy / l) * size * 0.55, (-dx / l) * size * 0.15, (-dy / l) * size * 0.15); gr.addColorStop(0, rgba(light.col, light.a)); gr.addColorStop(0.5, rgba(light.col, light.a * 0.32)); gr.addColorStop(1, rgba(light.col, 0)); c.globalCompositeOperation = "source-atop"; c.fillStyle = gr; c.fillRect(-w, -w, 2 * w, 2 * w); }
  if (fog) { c.fillStyle = rgba(HAZE, fog); c.fillRect(-w, -w, 2 * w, 2 * w); }
  if (kind.startsWith("teal") && size > 14) glow(g, x, y, size * 0.72, "#18e6c4", 0.16 * (1 - fog) * a, 2);
  if (kind.startsWith("orange")) glow(g, x, y, size * 0.95, "#ff5a1e", 0.5 * (1 - fog) * a, 1.8);
  g.save(); g.globalAlpha = a; if (blur) g.filter = `blur(${blur * 2}px)`; g.drawImage(c.canvas, x - w / 2, y - w / 2, w, w); g.restore();
}
/** The far belt: hundreds of small rocks on a tilted band that narrows to the vanishing point. */
function belt(g, seed, n = 260, gap = 0, vp = VP) {
  const r = rng(seed), L = [];
  for (let i = 0; i < n; i++) { const z = Math.pow(r(), 0.55), s = r() < 0.5 ? -1 : 1, d = (18 + (1 - z) * 300) * (0.6 + r() * 0.8); L.push({ x: vp.x + s * (d + gap * (1.3 - z)), y: vp.y + (r() - 0.5) * (26 + (1 - z) * 230) + s * d * -0.10, z, sz: lerp(24, 2.4, Math.pow(z, 0.6)) * (0.5 + r() * 0.8), k: ["teal0", "teal1", "teal2", "iron0", "iron1"][(r() * 5) | 0], rot: r() * TAU }); }
  L.sort((a, b) => a.sz - b.sz);
  for (const q of L) rock(g, q.k, q.x, q.y, q.sz, { rot: q.rot, fog: clamp(0.34 + q.z * 0.5, 0, 0.84) });
}
function engines(g, x, y, k = 1, len = 1, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
  for (const s of [-1, 1]) {
    const ex = s * 19.8, ey = 19;
    g.save(); g.globalCompositeOperation = "lighter";
    for (const [w, l, c, a] of [[17, 112, "#2a6bff", 0.75], [12, 88, "#25d4ff", 0.9], [6, 62, "#eafdff", 1]]) { const L = l * len, gr = g.createLinearGradient(0, ey, 0, ey + L); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(0.35, rgba(c, a * 0.5)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(ex - w / 2, ey); g.bezierCurveTo(ex - w * 0.62, ey + L * 0.35, ex - w * 0.12, ey + L * 0.8, ex, ey + L); g.bezierCurveTo(ex + w * 0.12, ey + L * 0.8, ex + w * 0.62, ey + L * 0.35, ex + w / 2, ey); g.fill(); }
    g.restore(); glow(g, ex, ey + 1, 22, "#49dcff", 0.75, 2.2);
  }
  g.restore();
}
/** The ship: `w` px across the sprite; `shields` arcs of light hold round the hull, one for each left. */
function ship(g, x, y, { k = 1, rot = 0, im = "ship", shields = 0, lit = null, len = 1, flash = 0 } = {}) {
  const w = 212 * k;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) { const a0 = Math.PI * (0.5 + (i - 1) * 0.62) - 0.27 * Math.PI, a1 = a0 + 0.54 * Math.PI, on = i < shields; if (!on) continue; for (const [lw, al] of [[7, 0.10], [3, 0.22], [1.1, 0.85]]) { g.strokeStyle = rgba(flash ? "#c9fbff" : "#35e0ff", al * (flash ? 1.2 : 1)); g.lineWidth = lw * k; g.lineCap = "round"; g.beginPath(); g.ellipse(0, 4 * k, 116 * k, 44 * k, 0, a0, a1); g.stroke(); } }
  g.restore();
  engines(g, x, y + 2 * k, k, len, rot);
  const s = canvas(w * 1.1, w); s.translate(w * 0.55, w / 2); s.filter = "brightness(1.14) saturate(1.3) contrast(1.04)"; const im0 = I[im], h = (w * im0.height) / im0.width; s.drawImage(im0, -w / 2, -h / 2, w, h); s.filter = "none";
  if (lit) { s.globalCompositeOperation = "source-atop"; const gr = s.createRadialGradient(0, -h * 0.35, 2, 0, -h * 0.35, w * 0.42); gr.addColorStop(0, rgba(lit, 0.62)); gr.addColorStop(0.30, rgba(lit, 0.14)); gr.addColorStop(1, rgba(lit, 0)); s.fillStyle = gr; s.fillRect(-w, -w, 2 * w, 2 * w); }
  g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(s.canvas, -w * 0.55, -w / 2, w * 1.1, w); g.restore();
}
/** The Lance: a tapering beam from (x0,y0) to (x1,y1). */
function lance(g, x0, y0, x1, y1, w0, w1) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), r = rng(9);
  g.save(); g.translate(x0, y0); g.rotate(a); g.globalCompositeOperation = "lighter";
  const band = (k, col, al, bl) => { g.save(); if (bl) g.filter = `blur(${bl * 2}px)`; g.fillStyle = rgba(col, al); g.beginPath(); g.moveTo(0, -w0 * k * 0.35); g.quadraticCurveTo(14, -w0 * k, 34, -w0 * k); g.lineTo(L, -w1 * k); g.lineTo(L, w1 * k); g.lineTo(34, w0 * k); g.quadraticCurveTo(14, w0 * k, 0, w0 * k * 0.35); g.fill(); g.restore(); };
  band(4.6, "#1d4dff", 0.32, 16); band(2.5, "#10b8ff", 0.42, 7); band(1.35, "#35e8ff", 0.65, 2.4); band(0.62, "#ffffff", 1, 0.7);
  // Energy winding round the core, tightening with distance.
  for (const ph of [0, Math.PI]) { g.beginPath(); for (let t = 0; t <= 1; t += 0.004) { const X = 20 + (L - 24) * (1 - Math.pow(1 - t, 1.9)), am = lerp(w0, w1, X / L) * 2.1, y = Math.sin(t * 34 + ph) * am; t ? g.lineTo(X, y) : g.moveTo(X, y); } g.strokeStyle = "rgba(150,240,255,0.55)"; g.lineWidth = 1.3; g.stroke(); }
  for (let i = 0; i < 46; i++) { const X = Math.pow(r(), 1.4) * L, am = lerp(w0, w1, X / L), y = (r() - 0.5) * am * 7, l = 6 + r() * 26 * (1 - X / L); g.strokeStyle = `rgba(190,248,255,${0.2 + r() * 0.6})`; g.lineWidth = 0.5 + r() * 1.1 * (1 - X / L); g.beginPath(); g.moveTo(X, y); g.lineTo(X + l, y * (1 - l / L)); g.stroke(); }
  g.restore();
}
function burst(g, x, y, R, col = "#4defff", seed = 3, spokes = 26) {
  const r = rng(seed); glow(g, x, y, R * 1.7, "#1d6bff", 0.45, 1.8); glow(g, x, y, R, col, 0.85, 2.2); glow(g, x, y, R * 0.42, "#ffffff", 1, 1.3);
  g.save(); g.translate(x, y); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < spokes; i++) { const a = r() * TAU, l0 = R * (0.25 + r() * 0.3), l1 = l0 + R * (0.3 + r() * 1.0), gr = g.createLinearGradient(Math.cos(a) * l0, Math.sin(a) * l0, Math.cos(a) * l1, Math.sin(a) * l1); gr.addColorStop(0, rgba("#ffffff", 0.9)); gr.addColorStop(1, rgba(col, 0)); g.strokeStyle = gr; g.lineWidth = 0.6 + r() * 1.5; g.beginPath(); g.moveTo(Math.cos(a) * l0, Math.sin(a) * l0); g.lineTo(Math.cos(a) * l1, Math.sin(a) * l1); g.stroke(); }
  g.restore();
}
/** Broken teal rock: big pieces flung out, bright faces to the light, crystals between them. */
function shatter(g, x, y, R, seed, { n = 5, spread = 1, fog = 0, crystals = 12 } = {}) {
  const r = rng(seed);
  for (let i = 0; i < crystals; i++) { const a = r() * TAU, d = R * (0.5 + r() * 1.7) * spread, s = R * (0.10 + r() * 0.13), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.9; glow(g, X, Y, s * 2.2, "#22f0dc", 0.5 * (1 - fog), 2); crystal(g, i, X, Y, s, r() * TAU, "brightness(1.35) saturate(1.2)"); }
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.8, d = R * (0.62 + r() * 0.45) * spread; rock(g, "chunk" + (i % 4), x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, R * (0.62 + r() * 0.4), { rot: r() * TAU, fog, light: { x, y, col: "#7df6ff", a: FIX ? 0.2 : 0.46 }, bright: FIX ? 1.06 : 0.86 }); }
}
function control(x, y, kind, on = 0) {
  const el = document.createElement("div"); el.className = "glass"; { const p = place(x, y); el.style.cssText = `left:${p.x - 22}px;top:${p.y - 22}px`; }
  const col = kind === "lance" ? "#35e0ff" : "#ff5a6e", c = 2 * Math.PI * 20.5, seg = c / 5;
  el.style.background = `radial-gradient(circle at 34% 24%, rgba(255,255,255,.34), rgba(255,255,255,.07) 42%, rgba(10,6,36,.42) 100%)`; el.style.backdropFilter = "blur(7px) saturate(1.3)";
  el.style.boxShadow = `inset 0 1px 1px rgba(255,255,255,.55), inset 0 -7px 12px rgba(0,0,20,.35), 0 5px 14px rgba(4,0,24,.5)`;
  const icon = kind === "lance" ? `<path d="M23 7.5l3.1 17.5L23 38.5l-3.1-13.5z" fill="#e8fdff"/><path d="M15.4 17.5v11M30.6 17.5v11" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/><path d="M23 13v20" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>` : `<path d="M23 10c3.2 3 4.4 6.4 4.4 10.4V25h-8.8v-4.6C18.6 16.4 19.8 13 23 10z" fill="#fff"/><path d="M18.6 27.4h8.8v2.4h-8.8z" fill="#ffd0d6"/><path d="M20 32v4M23 32v5.6M26 32v4" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
  const ring = kind === "lance" ? [0, 1, 2, 3, 4].map((i) => `<circle cx="23" cy="23" r="20.5" stroke="${i < on ? "#4df0ff" : "rgba(160,190,255,.28)"}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${seg - 7} ${c - seg + 7}" transform="rotate(${-90 + 72 * i + 9} 23 23)"/>`).join("") : `<circle cx="23" cy="23" r="20.7" stroke="${col}" stroke-width="2"/>`;
  el.innerHTML = `<svg width="46" height="46" viewBox="0 0 46 46" fill="none" style="margin:-1px;overflow:visible;filter:drop-shadow(0 0 4px ${rgba(col, 0.75)})">${ring}${icon}</svg>`;
  world().append(el);
}
function vignette(g, a = 0.5) { const gr = g.createRadialGradient(W / 2, H * 0.45, 230, W / 2, H * 0.45, 560); gr.addColorStop(0, "rgba(4,0,20,0)"); gr.addColorStop(1, `rgba(4,0,20,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }

/** Three small shields, no word: lit for each one left, a dark shell for one lost. */
function shieldIcons(n) {
  const el = document.createElement("div"); el.style.cssText = "position:absolute;left:12px;top:11px;display:flex;gap:5px;z-index:4;filter:drop-shadow(0 0 5px rgba(60,220,255,.55))";
  el.innerHTML = [0, 1, 2].map((i) => `<svg width="17" height="20" viewBox="0 0 17 20" fill="none"><defs><linearGradient id="sg${i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e6fdff"/><stop offset=".45" stop-color="#5be4ff"/><stop offset="1" stop-color="#1789d8"/></linearGradient></defs><path d="M8.5 1.2l6.8 2.4v5.6c0 4.4-2.8 7.6-6.8 9.4-4-1.8-6.8-5-6.8-9.4V3.6z" fill="${i < n ? `url(#sg${i})` : "rgba(10,8,40,.55)"}" stroke="${i < n ? "#d9fbff" : "rgba(150,190,255,.45)"}" stroke-width="1.1"/>${i < n ? `<path d="M8.5 3.4v12.9c-2.9-1.6-4.8-4-4.8-7.2V5.1z" fill="rgba(255,255,255,.28)"/>` : ""}</svg>`).join(""); world().append(el);
}
/** An ordinary bolt: short, hot and gold, running up its own line. */
function bolt(g, x, y, k) { const a = Math.atan2(VP.y - y, VP.x - x) * 0.0 - Math.PI / 2; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2 + (VP.x - x) * 0.0012); g.globalCompositeOperation = "lighter"; for (const [w, l, c, al] of [[13, 60, "#ff9a2e", 0.30], [7.5, 50, "#ffc24d", 0.85], [3.6, 40, "#fff6d2", 1]]) { const gr = g.createLinearGradient(0, -l * 0.35 * k, 0, l * 0.75 * k); gr.addColorStop(0, rgba(c, al)); gr.addColorStop(0.3, rgba(c, al)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); g.ellipse(0, l * 0.12 * k, w * k * 0.5, l * 0.55 * k, 0, 0, TAU); g.fill(); } g.restore(); glow(g, x, y - 8 * k, 20 * k, "#ffb84a", 0.7); }
/** Lightning between two points: the charge a near miss pulls off the rock. */
function arc(g, x0, y0, x1, y1, seed, w = 1.6, amp = 9) {
  const r = rng(seed), n = 12, P = [[x0, y0]], nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny); for (let i = 1; i < n; i++) { const t = i / n, o = (r() - 0.5) * 2 * amp * Math.sin(Math.PI * t); P.push([lerp(x0, x1, t) + (nx / L) * o, lerp(y0, y1, t) + (ny / L) * o]); } P.push([x1, y1]);
  g.save(); g.globalCompositeOperation = "lighter"; g.lineJoin = "round"; g.lineCap = "round"; for (const [k, c, al] of [[6, "#1d8dff", 0.22], [2.6, "#46e4ff", 0.6], [1, "#ffffff", 1]]) { g.strokeStyle = rgba(c, al); g.lineWidth = w * k; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); } g.restore();
}
/** The cloud a broken rock leaves: crystals at every depth, the near ones streaking past the ship. */
function cloud(g, cx, cy, n, seed, { rx = 90, ry = 80, z0 = 7, z1 = 21, pull = null } = {}) {
  const r = rng(seed), Q = []; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d; Q.push([x, y, lerp(z0, z1, Math.pow(r(), 1.8)), r() * TAU, i % 4]); } Q.sort((a, b) => a[2] - b[2]);
  for (const [x, y, z, ro, k] of Q) { const t = pull ?? { x: VP.x, y: VP.y }, dx = x - t.x, dy = y - t.y, l = Math.hypot(dx, dy) || 1, T = z * 2.6 * (pull ? -1 : 1); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createLinearGradient(x, y, x - (dx / l) * T, y - (dy / l) * T); gr.addColorStop(0, "rgba(70,245,225,0.55)"); gr.addColorStop(1, "rgba(70,245,225,0)"); g.strokeStyle = gr; g.lineWidth = z * 0.42; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x - (dx / l) * T, y - (dy / l) * T); g.stroke(); g.restore(); glow(g, x, y, z * 1.7, "#1fead6", 0.55, 2); crystal(g, k, x, y, z, ro, "brightness(1.4) saturate(1.2)"); }
}

/** The final storm, seen and not named: the light goes out of the sky everywhere but ahead. */
function storm(g, k, vp) { const gr = g.createRadialGradient(vp.x, vp.y, 40, vp.x, vp.y, 520); gr.addColorStop(0, "rgba(6,2,26,0)"); gr.addColorStop(0.45, `rgba(6,2,26,${k * 0.75})`); gr.addColorStop(1, `rgba(4,1,18,${k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
/** The pale sun of open space. */
function dawn(g, x, y, R) { glow(g, x, y, R * 5, "#ff9a58", 0.22, 1.9); glow(g, x, y, R * 2.4, "#ffbf6a", 0.42, 1.9); g.save(); g.filter = "blur(2px)"; const gr = g.createRadialGradient(x, y, 0, x, y, R * 0.62); gr.addColorStop(0, "#fff8e0"); gr.addColorStop(0.7, "#ffeab0"); gr.addColorStop(1, "#ffcf7c"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R * 0.62, 0, TAU); g.fill(); g.restore(); glow(g, x, y, R * 1.05, "#ffe3a0", 0.55, 1.5); }
/** What she had opened: two teal rocks in halves, still alight. */
function opened(g, k = 1) { for (const [x, y, R, sd] of [[70, 372, 34 * k, 27], [118, 424, 22 * k, 9]]) { glow(g, x, y, R * 2.4, "#1fead6", 0.5, 1.8); shatter(g, x, y, R, sd, { n: 4, crystals: 0, spread: 1.0 }); } }

/* ---- the frames ---- */
const g = mount(canvas());
const FR = {
  async mid() {
    await header({ id: "swerve", name: "Swerve", score: 84, left: 0.38 }); shieldIcons(2); crop(92);
    sky(g); planet(g, 268, 96, 236, 0.02); belt(g, 21, 320, 26); streaks(g, 190, 4, 1.9);
    const S = { x: 176, y: 606 }, N = { x: 178, y: 560 }, E = { x: 204, y: 262 }, at = (t) => ({ x: lerp(N.x, E.x, t), y: lerp(N.y, E.y, t) }), lt = (t, a = 0.6) => ({ ...at(t), col: "#5fe9ff", a });
    // The field: orange that will go off, teal that breaks, iron that will not.
    rock(g, "orange0", 318, 262, 62, { rot: 0.4, fog: 0.04 }); rock(g, "teal2", 132, 262, 36, { rot: 2, fog: 0.22, light: lt(0.9) }); rock(g, "iron1", 268, 318, 46, { rot: 1.2, fog: 0.12, light: lt(0.8) }); rock(g, "teal0", 354, 346, 44, { rot: 0.7, fog: 0.12 }); rock(g, "teal1", 34, 262, 46, { rot: 1.4, fog: 0.14 }); rock(g, "teal2", 330, 206, 24, { rot: 1, fog: 0.36 }); rock(g, "teal0", 84, 196, 26, { rot: 2.2, fog: 0.34 });
    // Ordinary fire, still running up the line she held a moment ago: the first bolt has just opened a small rock.
    const T = { x: 78, y: 372 }; burst(g, T.x, T.y, 30, "#ffc261", 17, 20); shatter(g, T.x, T.y, 25, 27, { n: 4, crystals: 8, spread: 0.95 }); bolt(g, 90, 440, 0.95); bolt(g, 104, 506, 1.2);
    // The Lance: everything teal in line goes, until iron stops it.
    rock(g, "iron0", E.x + 3, E.y - 24, 74, { rot: 0.3, fog: 0.03 }); lance(g, N.x, N.y, E.x, E.y, 6.8, 2.0); burst(g, E.x, E.y - 1, 30, "#7df3ff", 8, 30);
    const p2 = at(0.68), p1 = at(0.33); burst(g, p2.x, p2.y, 32, "#38f5df", 5, 18); shatter(g, p2.x, p2.y, 32, 6, { n: 5, crystals: 9, fog: 0.04, spread: 1.1 });
    burst(g, p1.x, p1.y, 66, "#38f5df", 13, 34); shatter(g, p1.x, p1.y, 60, 15, { n: 6, crystals: 16, spread: 1.28 }); cloud(g, p1.x, p1.y + 14, 30, 51, { rx: 122, ry: 66, z0: 6, z1: 17 });
    lance(g, N.x, N.y, E.x, E.y, 2.8, 0.8);
    // Iron slides past the wingtip: a near miss, and its charge jumps across to the hull.
    const M = { x: 338, y: 556 }; rock(g, "iron1", M.x, M.y, 138, { rot: 2.4, light: { x: 236, y: 560, col: "#7fe6ff", a: 0.75 } });
    // The first crystals reach her and are drawn in, past the wings and under them.
    cloud(g, 176, 574, 9, 88, { rx: 100, ry: 46, z0: 10, z1: 20, pull: { x: 176, y: 600 } });
    ship(g, S.x, S.y, { k: 1.0, lit: "#5fdcff", rot: 0.05, len: 1.7 });
    for (const [x0, y0, x1, y1, sd, w] of [[286, 556, 272, 616, 5, 1.4], [290, 582, 268, 619, 11, 1.0], [284, 536, 270, 612, 19, 0.7]]) arc(g, x0, y0, x1, y1, sd, w, 10); arc(g, 270, 617, 206, 596, 23, 0.7, 4); glow(g, 272, 616, 24, "#6fe9ff", 0.85); glow(g, 284, 552, 26, "#6fe9ff", 0.7);
    glow(g, N.x, N.y, 42, "#7df3ff", 0.9, 2); glow(g, N.x, N.y, 13, "#ffffff", 1, 1);
    for (const [x, y, z, k] of [[66, 566, 21, 0], [102, 548, 15, 2], [262, 520, 13, 3], [226, 540, 15, 1], [52, 634, 17, 3]]) { glow(g, x, y, z * 1.8, "#1fead6", 0.6); crystal(g, k, x, y, z, x, "brightness(1.4) saturate(1.2)"); }
    rock(g, "teal0", 4, 726, 168, { rot: 0.9, blur: 1.6, light: { ...lt(0), a: 0.28 } }); streaks(g, 34, 77, 3.4);
    vignette(g, 0.42); control(346, 706, "fire"); control(288, 736, "lance", 1);
  },

  /* The start: three shields, an open field, the first rock already in line. */
  async start() {
    await header({ id: "swerve", name: "Swerve", score: 0, left: 0.97 }); shieldIcons(3); crop(96);
    sky(g); planet(g, 286, 178, 300, 0.02); belt(g, 21, 260, 40); streaks(g, 150, 4, 1.7);
    rock(g, "teal1", 60, 300, 40, { rot: 1.4, fog: 0.16 }); rock(g, "iron1", 330, 356, 58, { rot: 1.1, fog: 0.08 }); rock(g, "orange0", 296, 286, 30, { rot: 0.4, fog: 0.2 }); rock(g, "teal2", 120, 246, 24, { rot: 2, fog: 0.32 });
    rock(g, "teal0", 178, 372, 92, { rot: 0.7, light: { x: 188, y: 430, col: "#ffcf7a", a: 0.5 } }); bolt(g, 190, 448, 1.0); bolt(g, 193, 528, 1.25);
    rock(g, "iron0", 26, 506, 128, { rot: 2.0 });
    ship(g, 196, 612, { k: 1.0, len: 1.25 }); streaks(g, 40, 77, 3.0); vignette(g, 0.42); control(346, 706, "fire"); control(288, 736, "lance", 0);
  },

  /* Win: sixty seconds up. The storm's last wall and the light behind it; out through the gap; open space, the pale sun over the great planet. */
  async "win-1"() {
    await header({ id: "swerve", name: "Swerve", score: 164, left: 0.02, secs: 1 }); shieldIcons(2); crop(110);
    const vp = { x: 200, y: 268 }; sky(g, { vx: vp.x, vy: vp.y, warm: 0.4 }); storm(g, 0.62, vp); dawn(g, vp.x, vp.y, 52);
    belt(g, 33, 380, 30, vp); streaks(g, 300, 9, 2.8, vp); const L = { ...vp, col: "#ffe2a0", a: 0.8 };
    for (const [k, x, y, z, ro, f] of [["teal2", 128, 214, 46, 1, 0.12], ["iron1", 280, 210, 58, 2.1, 0.10], ["teal0", 330, 268, 62, 0.4, 0.06], ["iron0", 74, 276, 78, 0.8, 0.05], ["orange0", 258, 330, 40, 0, 0.05], ["teal1", 122, 352, 70, 0.5, 0.02], ["teal2", 318, 372, 84, 3, 0]]) rock(g, k, x, y, z, { rot: ro, fog: f, light: L });
    rock(g, "iron0", 34, 474, 214, { rot: 0.4, light: { ...L, a: 0.5 } }); rock(g, "iron1", 372, 488, 226, { rot: 1.5, light: { ...L, a: 0.22 } });
    ship(g, 202, 566, { k: 0.94, rot: 0.03, len: 2.6, lit: "#ffe0a0" });
    rock(g, "teal0", 20, 776, 240, { rot: 1.4, blur: 2, light: { ...L, a: 0.4 } }); rock(g, "teal2", 398, 768, 190, { rot: 0.2, blur: 2, light: { ...L, a: 0.4 } }); vignette(g, 0.5);
  },
  async "win-2"() {
    await header({ id: "swerve", name: "Swerve", score: 184, left: 0, secs: 0 }); crop(84);
    // The camera swings round: the storm is behind her, and she comes out of its mouth straight past us, into the sun.
    const vp = { x: 214, y: 240 }; sky(g, { vx: vp.x, vy: vp.y, warm: 0.7 }); storm(g, 0.45, vp); belt(g, 61, 460, 14, vp); streaks(g, 150, 19, 2, vp);
    glow(g, vp.x, vp.y, 250, "#2f7bff", 0.55, 1.6); glow(g, vp.x, vp.y, 92, "#8fe9ff", 0.9, 1.7); glow(g, vp.x, vp.y, 36, "#ffffff", 1, 1.2);
    const L = { x: vp.x, y: vp.y, col: "#7df6ff", a: 0.7 }, F = { x: 200, y: 760, col: "#ffe2a4", a: 0.85 };
    for (const [k, x, y, z, ro] of [["iron1", 92, 172, 104, 1], ["teal1", 330, 156, 92, 2], ["teal2", 54, 306, 124, 0.4], ["iron0", 356, 304, 138, 2.2], ["teal0", 150, 118, 54, 1.2], ["orange0", 262, 96, 44, 0], ["teal2", 206, 92, 34, 0.7]]) rock(g, k, x, y, z, { rot: ro, fog: 0.03, light: L });
    const S = { x: 178, y: 492 }; g.save(); g.globalCompositeOperation = "lighter";
    for (const [dx, w, col, a] of [[-26, 44, "#1f7dff", 0.35], [46, 44, "#1f7dff", 0.35], [-26, 18, "#59e9ff", 0.7], [46, 18, "#59e9ff", 0.7], [-26, 5, "#ffffff", 0.9], [46, 5, "#ffffff", 0.9]]) { const x1 = S.x + dx, y1 = S.y - (dx < 0 ? 22 : 42), gr = g.createLinearGradient(vp.x, vp.y, x1, y1); gr.addColorStop(0, rgba(col, a * 0.4)); gr.addColorStop(1, rgba(col, a)); g.fillStyle = gr; g.beginPath(); g.moveTo(vp.x, vp.y); g.quadraticCurveTo((vp.x + x1) / 2 + dx * 0.25 - w / 4, (vp.y + y1) / 2, x1 - w / 2, y1); g.lineTo(x1 + w / 2, y1); g.quadraticCurveTo((vp.x + x1) / 2 + dx * 0.25 + w / 4, (vp.y + y1) / 2, vp.x, vp.y); g.fill(); } g.restore();
    glow(g, S.x - 28, S.y - 32, 50, "#59e9ff", 0.9); glow(g, S.x + 44, S.y - 52, 50, "#59e9ff", 0.9); glow(g, 195, 830, 330, "#ffcf82", 0.42, 1.7);
    sprite(g, I["ship-front"], S.x + 8, S.y, 384, { rot: 0.05, filter: "brightness(1.24) saturate(1.28) contrast(1.05)" });
    rock(g, "iron1", 14, 700, 196, { rot: 0.7, blur: 1.4, light: F }); rock(g, "teal0", 392, 676, 168, { rot: 2.1, blur: 1.2, light: F }); vignette(g, 0.32);
  },
  async "win-3"() {
    await header({ id: "swerve", name: "Swerve", score: 184, left: 0, secs: 0 }); crop(70);
    sky(g, { vx: 120, vy: 150, warm: 1.3 }); const P = { x: 226, y: 366, w: 640, rot: 0.06 }; dawn(g, 84, 170, 74); planet(g, P.x, P.y, P.w, P.rot, { far: 0.03, bright: 1.12 }); glow(g, 96, 196, 150, "#ffcf82", 0.18, 1.9);
    // The storm she came through, small and far below. She climbs away round the planet towards the light, her wake drawing the way out.
    const L = { x: 100, y: 180, col: "#ffe2a4", a: 0.55 }; belt(g, 71, 150, 10, { x: 390, y: 760 }); for (const [k, x, y, z, ro] of [["iron0", 366, 706, 66, 1], ["teal1", 318, 748, 50, 2], ["teal0", 380, 768, 74, 0.6], ["orange0", 282, 772, 26, 0]]) rock(g, k, x, y, z, { rot: ro, fog: 0.22, light: L });
    const S = { x: 128, y: 588 }; g.save(); g.globalCompositeOperation = "lighter";
    for (const [w, col, al] of [[24, "#1f7dff", 0.32], [10, "#4de6ff", 0.6], [2.6, "#ffffff", 0.95]]) for (const o of [-15, 14]) { const gr = g.createLinearGradient(372, 742, S.x + 48, S.y); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.35, rgba(col, al * 0.5)); gr.addColorStop(1, rgba(col, al)); g.strokeStyle = gr; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(372, 742); g.bezierCurveTo(340, 668, S.x + 170, S.y + 26 + o, S.x + 48, S.y + 2 + o); g.stroke(); } g.restore();
    glow(g, S.x + 44, S.y + 4, 50, "#59e9ff", 0.8); sprite(g, I["ship-side"], S.x, S.y, 218, { rot: -0.02, filter: "brightness(1.22) saturate(1.28) contrast(1.05)" }); vignette(g, 0.32);
  },
  /* Loss: the third shield goes on iron. The strike; she blows into three; the pilot's pod gets clear, and the rocks she opened still burn teal. */
  async "loss-1"() {
    await header({ id: "swerve", name: "Swerve", score: 118, left: 0.3 }); shieldIcons(0); crop(110);
    sky(g); planet(g, 92, 118, 300, 0.02); streaks(g, 150, 4, 1.8); belt(g, 21, 300, 26); const C = { x: 252, y: 556 }, L = { ...C, col: "#ffb36b", a: 0.95 }; opened(g);
    rock(g, "teal2", 150, 306, 38, { rot: 2, fog: 0.25 }); rock(g, "teal0", 336, 330, 46, { rot: 0.7, fog: 0.15 }); rock(g, "orange0", 262, 262, 34, { fog: 0.2 });
    ship(g, 160, 592, { im: "ship-r", rot: -0.07, shields: 0, len: 0.7, k: 1.06, lit: "#ffb060" }); rock(g, "iron1", 328, 516, 204, { rot: 2.4, light: L });
    glow(g, C.x, C.y, 190, "#ff6a22", 0.6, 1.8); sprite(g, I.fire0, C.x, C.y, 176, { rot: 0.9, op: "screen" }); sprite(g, I.fire0, C.x - 4, C.y + 2, 104, { rot: 2.6, op: "lighter", a: 0.9 }); glow(g, C.x, C.y, 54, "#fff2cf", 1, 1.4);
    rock(g, "chunk1", 214, 470, 44, { rot: 1, light: L }); rock(g, "chunk2", 290, 668, 52, { rot: 2, light: L }); vignette(g, 0.4);
  },
  async "loss-2"() {
    await header({ id: "swerve", name: "Swerve", score: 118, left: 0.29 }); shieldIcons(0); crop(110);
    sky(g, { vx: 190, vy: 520, warm: 0.8 }); planet(g, 92, 118, 300, 0.02); belt(g, 21, 300, 26); const C = { x: 184, y: 556 }, L = { ...C, col: "#ffb067", a: 0.95 }; opened(g);
    rock(g, "teal0", 336, 326, 50, { rot: 0.7, fog: 0.1, light: L }); rock(g, "orange0", 262, 254, 36, { fog: 0.16 }); rock(g, "teal2", 150, 300, 36, { rot: 2, fog: 0.25, light: { ...L, a: 0.5 } }); rock(g, "iron1", 374, 470, 206, { rot: 2.7, light: L });
    for (const [x, y, z, ro, a] of [[116, 500, 190, 0.5, 0.75], [262, 512, 180, 2.2, 0.7], [190, 660, 200, 3.6, 0.7]]) sprite(g, I.burn0, x, y, z, { rot: ro, a, op: "screen" });
    glow(g, C.x, C.y, 280, "#ff6a22", 0.6, 1.7); sprite(g, I.fire0, C.x, C.y, 372, { rot: 0.4, op: "screen" }); sprite(g, I.fire0, C.x + 4, C.y - 4, 236, { rot: 2.3, op: "lighter", a: 0.8 }); glow(g, C.x, C.y, 88, "#fff2cf", 1, 1.5);
    const wf = { filter: "brightness(1.12) saturate(1.3) contrast(1.08)" }; sprite(g, I["wing-l"], 64, 626, 142, { rot: -0.7, ...wf }); sprite(g, I["wing-r"], 310, 652, 138, { rot: 0.9, ...wf }); sprite(g, I.core, 196, 440, 146, { rot: -0.75, ...wf });
    glow(g, 108, 602, 30, "#ff9a3c", 0.9); glow(g, 268, 632, 30, "#ff9a3c", 0.9); glow(g, 176, 494, 34, "#ffb45a", 0.9); vignette(g, 0.3);
  },
  async "loss-3"() {
    await header({ id: "swerve", name: "Swerve", score: 118, left: 0.26 }); shieldIcons(0); crop(120);
    const L = { x: 170, y: 560, col: "#ff9d55", a: 0.4 }; sky(g, { warm: 0.3 }); planet(g, 92, 118, 300, 0.02); belt(g, 21, 300, 26); opened(g, 1.25); rock(g, "orange0", 282, 236, 38, { fog: 0.14 }); rock(g, "teal0", 350, 324, 58, { rot: 0.9, fog: 0.05, light: L });
    glow(g, 176, 590, 240, "#ff6a2a", 0.26, 1.8); sprite(g, I.burn0, 176, 596, 230, { a: 0.6, rot: 1.2, op: "screen" }); sprite(g, I.burn0, 236, 540, 150, { a: 0.4, rot: 3.1, op: "screen" }); const wf = { filter: "brightness(1.04) saturate(1.25) contrast(1.06)" }; rock(g, "iron1", 386, 520, 214, { rot: 2.9, light: L });
    sprite(g, I["wing-l"], 50, 688, 158, { rot: -1.7, ...wf }); sprite(g, I["wing-r"], 300, 690, 140, { rot: 2.0, ...wf }); sprite(g, I.core, 152, 590, 148, { rot: -2.3, ...wf }); glow(g, 90, 664, 24, "#ff8a35", 0.8); glow(g, 268, 668, 22, "#ff8a35", 0.8); glow(g, 190, 554, 36, "#ff9a45", 0.75);
    const path = (t) => ({ x: lerp(lerp(168, 236, t), lerp(236, 214, t), t), y: lerp(lerp(550, 430, t), lerp(430, 300, t), t) });
    g.save(); g.globalCompositeOperation = "lighter"; for (const [w, col, al] of [[20, "#1f7dff", 0.35], [8, "#4de6ff", 0.6], [2.4, "#ffffff", 0.95]]) for (let i = 0; i < 40; i++) { const a = path(i / 40), b = path((i + 1.2) / 40); g.strokeStyle = rgba(col, al * Math.pow(i / 40, 1.5)); g.lineWidth = w * (0.3 + (0.7 * i) / 40); g.lineCap = "round"; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } g.restore();
    const e = path(1); glow(g, e.x + 2, e.y + 8, 44, "#59e9ff", 0.9); sprite(g, I.pod, e.x + 5, e.y - 10, 58, { rot: -0.72, filter: "brightness(1.2) saturate(1.3)" }); vignette(g, 0.38);
  },
};
await FR[MOMENT]();
bloomAll();
function bloomAll() { const c = canvas(); c.filter = "brightness(0.9) contrast(2.6)"; c.drawImage(g.canvas, 0, 0, W, H); bloom(g, c.canvas, { blur: 7, a: 0.20 }); }
await done();
