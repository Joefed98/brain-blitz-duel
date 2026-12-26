/* Plain-shape drawing for the playable page and the storyboards. Reads the sim, never changes it. */
const C = { bg: "#0a0f1d", you: "#ffd45e", bad: "#ff5a6e", good: "#35e0ff", dim: "#2a3553", mid: "#6b7aa5", text: "#eef2ff", violet: "#a98bff", green: "#54e39a", hot: "#ff9a3d" };
const HUES = ["#35e0ff", "#ffb23d", "#ff6bd6", "#7dff8a", "#b18bff"];
const D = {
  c(x, a, b, r, f, s, w) { x.beginPath(); x.arc(a, b, Math.max(0, r), 0, 7); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = w || 2; x.stroke(); } },
  p(x, pts, f, s, w) { x.beginPath(); pts.forEach((q, k) => k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = w || 2; x.stroke(); } },
  l(x, a, b, c, d, s, w) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.strokeStyle = s; x.lineWidth = w || 2; x.stroke(); },
  t(x, s, a, b, z, f, al) { x.font = `800 ${z}px Archivo, system-ui, sans-serif`; x.textAlign = al || "center"; x.textBaseline = "middle"; x.fillStyle = f; x.fillText(s, a, b); },
  rr(x, a, b, w, h, r, f, s, lw) { x.beginPath(); x.roundRect(a, b, w, h, r); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = lw || 2; x.stroke(); } },
  pips(x, n, m, col, a, right) { for (let k = 0; k < m; k++) D.c(x, right ? a - k * 15 : a + k * 15, 16, 5, k < n ? col : C.dim); },
};
const ago = (s, L) => L ? s.t - L.at : 1e9;
const stick = (x, s) => { if (s.stick) { D.c(x, s.stick.x, s.stick.y, 44, null, "rgba(238,242,255,.12)", 2); } };
G.bolt.draw = (x, s) => {
  const R = G.bolt.room(s); D.rr(x, 4, 28, 382, 762, 14, null, C.dim, 3);
  for (const p of R.posts) { D.c(x, p.x, p.y, p.r, "#4a2a5e", C.violet, 4); D.c(x, p.x, p.y, 6, C.violet); }
  for (let k = 1; k < s.live.length; k++) { const a = s.live[k - 1], b = s.live[k]; D.l(x, a.x, a.y, b.x, b.y, "rgba(53,224,255,.35)", 2); }
  R.bots.forEach((e, k) => { const n = s.live.indexOf(e), on = n >= 0; if (s.boom > (n + 1) * 4) return; if (e.amp && !on) D.l(x, e.bx - e.amp, e.y, e.bx + e.amp, e.y, C.dim, 2); D.p(x, [0, 1, 2, 3, 4, 5].map(q => [e.x + Math.cos(q * 1.047) * 15, e.y + Math.sin(q * 1.047) * 15]), on ? C.good : "#26304d", on ? "#dff6ff" : "#8894bb", 3); D.c(x, e.x, e.y, 5, on ? "#fff" : C.bad); if (e.dome && !on) { D.c(x, e.x, e.y, 22, "rgba(169,139,255,.18)", C.violet, 3); } });
  const n = s.tr.length; for (let k = Math.max(1, n - 90); k < n; k++) { const f = 1 - (n - k) / 90; D.l(x, s.tr[k - 1][0], s.tr[k - 1][1], s.tr[k][0], s.tr[k][1], s.strike ? `rgba(255,255,255,${f})` : `rgba(255,212,94,${f})`, 2 + 4 * f); }
  if (!s.wait && !s.boom) { D.c(x, s.b.x, s.b.y, s.strike ? 11 : 8, "#fff", C.you, 3); if (s.ch < 1) { x.beginPath(); x.arc(s.b.x, s.b.y, 18, -1.571, -1.571 + 6.283 * Math.max(0, s.ch)); x.strokeStyle = s.ch < .3 ? C.bad : C.you; x.lineWidth = 3; x.stroke(); } }
  stick(x, s); D.rr(x, 14, 12, 150, 7, 4, C.dim); D.rr(x, 14, 12, 150 * Math.max(0, s.ch), 7, 4, s.ch < .3 ? C.bad : C.you); D.t(x, `${s.live.length}/${R.bots.length}`, 195, 16, 15, C.text); D.pips(x, s.spare, s.max, C.you, 374, true);
};
G.echo.draw = (x, s) => {
  const g = G.echo, b = g.boss(s, s.gt), fl = g.open(s), COL = ["#7dff8a", "#35e0ff", "#b18bff", "#ff6bd6", "#ffb23d", C.you];
  for (const q of s.beams) { const d = s.gt - q.at; if (d >= 0 && d < 45) D.rr(x, q.x - 24, 0, 48, 800, 0, `rgba(255,90,110,${.08 + d / 300})`, "rgba(255,90,110,.4)", 1); else if (d >= 45 && d < 75) D.rr(x, q.x - 24, 0, 48, 800, 0, "#ff5a6e"); }
  for (const q of s.slams) { const d = s.gt - q; if (d >= 0 && d < 50) D.c(x, b.x, b.y, 285, null, `rgba(255,154,61,${.15 + d / 90})`, 3); else if (d >= 50 && d < 74) D.c(x, b.x, b.y, 60 + (d - 50) * 9.5, null, C.hot, 16); }
  D.p(x, [[-118, 0], [-60, -34], [60, -34], [118, 0], [60, 28], [-60, 28]].map(p => [b.x + p[0], b.y + p[1]]), "#26304d", "#6b7aa5", 4); D.c(x, b.x, b.y + 12, fl >= 0 ? 27 : 20, fl >= 0 ? C.you : "#7a2434", fl >= 0 ? "#fff" : C.bad, 4);
  for (const [k, o] of [["L", -84], ["R", 84]]) if (s[k] > 0) { D.rr(x, b.x + o - 25, b.y + 2, 50, 38, 8, "#1f4a63", C.good, 3); D.rr(x, b.x + o - 20, b.y + 32, 40 * s[k] / s.o.sh, 5, 2, "#fff"); }
  for (const q of s.bul) D.rr(x, q.x - 1.6 - q.p * .3, q.y - 8, 3.2 + q.p * .6, 15, 2, q.k === s.go ? C.you : COL[q.k % 5]);
  for (const e of s.es) D.c(x, e.x, e.y, 7, C.bad, "#ffd0d6", 2);
  const man = (px, py, col, live, stun) => { x.save(); x.translate(px, py); if (stun) x.rotate(s.gt * .3); D.p(x, [[0, -18], [5, -6], [12, 6], [6, 13], [-6, 13], [-12, 6], [-5, -6]], live ? col : col + "99", live ? "#fff" : null, 2); D.c(x, 0, 0, 5, live ? "#171106" : "rgba(10,15,29,.7)"); x.restore(); };
  s.echoes.forEach((e, k) => { const q = e[Math.min(s.gt, e.length - 1)]; if (q) man(q[0], q[1], COL[k % 5], false, q[3]); }); man(s.me.x, s.me.y, C.you, true, s.stun > 0);
  D.rr(x, 14, 10, 260, 11, 5, C.dim); D.rr(x, 14, 10, 260 * Math.max(0, s.hp) / s.o.hp, 11, 5, C.bad); for (let k = 0; k < 6; k++) D.c(x, 294 + k * 16, 16, 5.5, k < s.go ? COL[k % 5] : k === s.go ? C.you : C.dim); D.rr(x, 14, 28, 362 * (1 - s.gt / g.GO), 4, 2, C.good); if (s.rew) { D.rr(x, 0, 0, 390, 792, 0, "rgba(10,15,29,.55)"); D.t(x, "Again, beside yourself", 195, 396, 24, C.good); }
};
/* depth: things below shrink towards the middle of the screen */
G.nochute.pj = (s, X, Y, z) => { const k = 150 / (150 + Math.max(-20, z - s.z)); return [195 + (X - 195) * k, 396 + (Y - 396) * k, k]; };
G.nochute.draw = (x, s) => {
  const g = G.nochute, me = s.me, H = s.o.H, P = (X, Y, z) => g.pj(s, X, Y, z);
  const gk = P(0, 0, H)[2]; for (let k = -6; k <= 6; k++) { const a = 195 + k * 420 * gk; D.l(x, a, 0, a, 792, "#141c33", 1 + gk * 4); const b = 396 + k * 420 * gk; D.l(x, 0, b, 390, b, "#141c33", 1 + gk * 4); }
  const ls = s.layers.slice(s.li, s.li + 4).reverse(); let chute = false; const drawC = () => { chute = true; if (s.got) return; const [a, b, k] = P(s.c.x, s.c.y, s.c.z); if (s.c.z - s.z > 900) return; D.rr(x, a - 15 * k - 2, b - 19 * k - 2, 30 * k + 4, 38 * k + 4, 6, C.good, "#fff", 2); if (k > .5) { D.l(x, a - 8 * k, b - 12 * k, a - 8 * k, b + 12 * k, "#0a4a5e", 3); D.l(x, a + 8 * k, b - 12 * k, a + 8 * k, b + 12 * k, "#0a4a5e", 3); } if (s.grab) { x.beginPath(); x.arc(a, b, 42, -1.571, -1.571 + 6.283 * s.grab / g.CATCH); x.strokeStyle = C.you; x.lineWidth = 6; x.stroke(); } };
  for (const L of ls) {
    if (!chute && s.c.z > L.z) drawC(); const [a, b, k] = P(L.x, L.y, L.z), al = K.clamp((k - .16) * 2.4, .12, 1), near = L === ls[ls.length - 1], fc = near ? "#46557f" : "#2a3553", ln = near ? "#b6c3ea" : "#5b6a96"; x.save(); x.globalAlpha = al; x.translate(a, b); x.scale(k, k); const lw = 3 / k ** .5;
    if (L.k === "R") { x.beginPath(); x.arc(0, 0, L.out, 0, 7); x.arc(0, 0, L.g, 0, 7, true); x.fillStyle = fc; x.fill(); D.c(x, 0, 0, L.g, null, C.good, lw * 1.6); D.c(x, 0, 0, L.out, null, ln, lw); }
    if (L.k === "W" || L.k === "P") { const n = L.k === "W" ? 2 : L.n; for (let q = 0; q < n; q++) { x.save(); x.rotate(L.a + L.w * s.t + q * 6.283 / n); D.rr(x, 0, -L.wd / 2, L.len, L.wd, 12, fc, ln, lw); x.restore(); } if (L.k === "P") D.c(x, 0, 0, 24, ln); }
    if (L.k === "H") { x.beginPath(); const xo = L.side ? -105 : 105; x.rect(L.side ? xo : -700, -900, 700 + 105, 1800); x.moveTo(L.g, 0); x.arc(0, 0, L.g, 0, 7, true); x.fillStyle = fc; x.fill("evenodd"); D.l(x, xo, -900, xo, 900, ln, lw); D.c(x, 0, 0, L.g, null, C.good, lw * 1.6); }
    if (L.k === "S") { x.rotate(L.a); for (const q of [-1, 1]) { D.rr(x, -700, q > 0 ? L.gapw / 2 : -150, 1400, 150 - L.gapw / 2, 0, fc, ln, lw); D.l(x, -700, q * L.gapw / 2, 700, q * L.gapw / 2, C.good, lw * 1.6); } }
    if (L.k === "B") for (const [cx, cy, cr] of L.ch) D.p(x, [0, 1, 2, 3, 4, 5].map(q => { const w = q * 1.047 + cx, rr = cr * (.8 + ((q * 7 + cx) % 3) * .13); return [cx - L.x + Math.cos(w) * rr, cy - L.y + Math.sin(w) * rr]; }), fc, ln, lw);
    x.restore(); if (near) { const q = P(me.x, me.y, L.z), hit = g.test(L, me.x, me.y, 13, s.t) === 1; D.c(x, q[0], q[1], 5 + 8 * q[2], null, hit ? C.bad : C.you, 2.5); }
  } if (!chute) drawC();
  for (let q = 0; q < 14; q++) { const a = q * 2.4 + 1, d = ((q * 53 + s.t * s.v * .13) % 330) + 60; D.l(x, 195 + Math.cos(a) * d * 1.5, 396 + Math.sin(a) * d * 1.5, 195 + Math.cos(a) * d * 1.5 * 1.08, 396 + Math.sin(a) * d * 1.5 * 1.08, "rgba(200,220,255,.25)", 2); }
  x.save(); x.translate(me.x, me.y); x.rotate(s.tum ? s.tum * .4 : me.vx * .05); const sp = !s.down && !s.got; if (s.opened) { D.c(x, 0, 0, 20 + Math.min(80, s.opened * 2.4), "rgba(53,224,255,.8)", "#fff", 4); for (let q = 0; q < 8; q++) D.l(x, 0, 0, Math.cos(q * .785) * Math.min(100, 20 + s.opened * 2.4), Math.sin(q * .785) * Math.min(100, 20 + s.opened * 2.4), "#fff", 2); } if (sp) for (const q of [[-19, -17], [19, -17], [-15, 21], [15, 21]]) D.l(x, 0, 0, q[0], q[1], C.you, 8); else { D.rr(x, -9, -20, 18, 40, 8, C.you); D.l(x, -5, 16, -6, 27, C.you, 6); D.l(x, 5, 16, 6, 27, C.you, 6); } D.c(x, 0, -12, 7, "#fff"); if (s.got) D.rr(x, -8, -5, 16, 18, 4, C.good, "#fff", 2); x.restore();
  const alt = g.alt(s); D.rr(x, 372, 90, 8, 600, 4, C.dim); D.rr(x, 372, 90 + 600 * (s.z / H), 8, 600 * (1 - s.z / H), 4, alt < 500 ? C.bad : C.good); if (!s.got) D.rr(x, 364, 88 + 600 * Math.min(1, s.c.z / H), 24, 5, 2, C.good); D.rr(x, 364, 88 + 600 * s.z / H, 24, 5, 2, C.you); D.t(x, Math.round(alt / 10) * 10 + " m", 195, 26, 24, s.got && alt < 400 ? C.bad : C.text); if (s.got && !s.opened) D.t(x, "Lift to open", 195, 56, 18, C.you); else if (!s.got) D.t(x, "Chute " + Math.max(0, Math.round(s.c.z - s.z)) + " m", 195, 54, 15, C.good);
};
G.stampede.draw = (x, s) => {
  const g = G.stampede, SY = 560, Y = z => SY - (z - s.z) * .92; D.rr(x, 38, -10, 314, 820, 0, "#111930"); for (let k = 0; k < 9; k++) { const y = ((s.z * .92 + k * 100) % 900) - 50; D.l(x, 195, y, 195, y + 40, "#1c2747", 3); } D.l(x, 38, 0, 38, 792, C.mid, 4); D.l(x, 352, 0, 352, 792, C.mid, 4);
  for (let j = Math.max(0, s.ri - 8); j < s.rows.length; j++) { const q = s.rows[j], y = Y(q.z); if (y < -60) break; if (y > 820) continue; const done = j < s.ri;
    if (q.t === "gate") { const c = 195 + g.cut(q, s.t), one = (g, a, b, w) => { const up = "+x".includes(g.k); D.rr(x, a, y - 26, b - a, 52, 6, done ? "rgba(60,70,100,.2)" : up ? "rgba(53,224,255,.28)" : "rgba(255,90,110,.28)", done ? C.dim : up ? C.good : C.bad, 3); const tx = (g.k === "x" ? "×" : g.k === "-" ? "−" : g.k === "/" ? "÷" : "+") + g.v; D.t(x, tx, (a + b) / 2, y, Math.min(28, (b - a) / tx.length * 1.5), done ? C.mid : "#fff"); }; one(q.a, 42, c - 2); one(q.b, c + 2, 348); }
    if (q.t === "man" && !q.got) { D.c(x, 195 + q.x, y, 8, C.green); D.t(x, q.v > 1 ? q.v : "", 195 + q.x, y, 10, "#06210f"); }
    if (q.t === "saw") { const X = 195 + g.at(q, s.t); x.save(); x.translate(X, y); x.rotate(s.t * .2); D.p(x, Array.from({ length: 20 }, (_, k) => [Math.cos(k * .314) * (k % 2 ? 1 : .8) * q.w / 2, Math.sin(k * .314) * (k % 2 ? 1 : .8) * q.w / 2]), "#6b2434", C.bad, 3); x.restore(); }
    if (q.t === "mob") { const X = 195 + g.at(q, s.t), n = Math.min(40, q.e); if (!done) for (let k = 0; k < n; k++) { const R = Math.sqrt((k + .5) / n) * q.w / 2, a = k * 2.4; D.c(x, X + Math.cos(a) * R, y + Math.sin(a) * R * .5, 5, C.bad); } if (!done) D.t(x, q.e, X, y - 34, 18, C.bad); }
    if (q.t === "wall") { D.rr(x, 38, y - 90, 314, 84, 6, q.ok === false ? "#4a2431" : "#2a3553", q.ok ? C.green : "#8894bb", 4); D.t(x, q.need, 195, y - 48, 34, "#fff"); } }
  const n = Math.min(260, s.n); for (let k = 0; k < n; k++) { const kk = Math.floor(k * s.n / n), X = 195 + g.mx(s, kk, s.x, s.f), o = g.slot(kk, s.n, s.f), cl = s.climb && s.at ? Math.min(1, s.climb / 40) : 0; D.c(x, X, SY + o[1] - cl * (60 + (k % 9) * 10) + Math.sin(s.t * .5 + k) * 1.5, s.n > 160 ? 3.6 : 4.8, C.you, "#7a5a10", 1); }
  const lab = String(s.n); D.rr(x, 195 + s.x - 30, SY - 34 - g.pack(s.n) * .8 - 14, 60, 28, 14, C.you); D.t(x, lab, 195 + s.x, SY - 34 - g.pack(s.n) * .8, 19, "#171106");
  if (ago(s, s.last) < 60) { const d = s.last.v - s.last.was; D.t(x, (d >= 0 ? "+" : "−") + Math.abs(d), 195 + s.x, SY + 78, 26, s.last.k > .96 ? C.you : d < 0 ? C.bad : C.text); D.t(x, "best " + (s.last.b - s.last.was >= 0 ? "+" : "−") + Math.abs(s.last.b - s.last.was), 195 + s.x, SY + 102, 14, C.mid); }
  const nw = s.rows.slice(s.ri).find(q => q.t === "wall"); if (nw) D.t(x, "Wall " + (nw.leg + 1) + " needs " + nw.need, 195, 18, 16, s.n >= nw.need ? C.green : C.text);
};
G.bringdown.draw = (x, s) => {
  const g = G.bringdown, B = g.B(s), CX = 195, CY = 396, CAM = 620, P = (X, Y, z) => { const k = CAM / (CAM - z); return [CX + (X - CX) * k, CY + (Y - CY) * k, k]; };
  D.rr(x, 14, 84, 362, 640, 10, "#0e1528", C.dim, 2); for (let k = 1; k < 4; k++) D.l(x, 14 + k * 90, 84, 14 + k * 90, 724, "#18223d", 8); for (let k = 1; k < 7; k++) D.l(x, 14, 84 + k * 91, 376, 84 + k * 91, "#18223d", 8);
  for (const h of B.H) { const q = 13; D.rr(x, h.x - q, h.y - q, 2 * q, 2 * q, 3, h.hit ? "#4a2431" : "#1d4a34", h.hit ? C.bad : C.green, 3); D.p(x, [[h.x - q, h.y - 2], [h.x, h.y - q], [h.x + q, h.y - 2]], h.hit ? C.bad : C.green); }
  const rk = B.T.some(q => q.st === "rock");
  for (const q of B.T.slice().sort((a, b) => Math.hypot(b.x - CX, b.y - CY) - Math.hypot(a.x - CX, a.y - CY) || 0).sort((a, b) => (a.st === "down" ? 0 : 1) - (b.st === "down" ? 0 : 1))) {
    let a = 0, ph = 0; const len = q.len || q.h; if (q.st === "fall") { a = q.a; ph = q.phi || 0; } if (q.st === "down") { a = q.a; ph = 1.571; } if (q.st === "rock") { a = g.lean(s, q); ph = .16 * Math.max(.45, 1 - q.tm / s.o.win * .5); }
    const w = 15, dx = Math.cos(a) * Math.sin(ph), dy = Math.sin(a) * Math.sin(ph), dz = Math.cos(ph), base = [[-w, -w], [w, -w], [w, w], [-w, w]].map(c => P(q.x + c[0], q.y + c[1], 0)), top = [[-w, -w], [w, -w], [w, w], [-w, w]].map(c => { const u = c[0] * Math.cos(a) + c[1] * Math.sin(a), lift = -u * Math.sin(ph); return P(q.x + c[0] - u * Math.cos(a) * (1 - Math.cos(ph)) + dx * len, q.y + c[1] - u * Math.sin(a) * (1 - Math.cos(ph)) + dy * len, Math.max(0, dz * len + lift)); });
    const dead = q.st === "down", col = dead ? "#1a2136" : q.steel ? "#4d5a7a" : "#33406a", ed = dead ? "#2c3654" : q.st === "rock" ? C.you : q.steel ? "#dfe8ff" : "#6f7fb0";
    const cc = P(q.x, q.y, 0), tc = [(top[0][0] + top[2][0]) / 2, (top[0][1] + top[2][1]) / 2], vx = tc[0] - cc[0], vy = tc[1] - cc[1], face = k => { const j = (k + 1) % 4; return ((base[k][0] + base[j][0]) / 2 - cc[0]) * vx + ((base[k][1] + base[j][1]) / 2 - cc[1]) * vy; }; for (const k of [0, 1, 2, 3].sort((a, b) => face(b) - face(a))) { const j = (k + 1) % 4; D.p(x, [base[k], base[j], top[j], top[k]], k % 2 ? col : dead ? "#151b2d" : "#26304f", ed, 1.5); } D.p(x, top, dead ? "#222b45" : q.st === "rock" ? "#6b5520" : q.steel ? "#8a97ba" : "#4a5990", ed, q.st === "rock" ? 4 : 2);
    if (q.st === "rock") { const f = 1 - q.tm / s.o.win; x.beginPath(); x.arc(q.x, q.y, 34, -1.571, -1.571 + 6.283 * f); x.strokeStyle = f < .3 ? C.bad : C.you; x.lineWidth = 4; x.stroke(); const r = g.lean(s, q); D.l(x, q.x + Math.cos(r) * 38, q.y + Math.sin(r) * 38, q.x + Math.cos(r) * 58, q.y + Math.sin(r) * 58, "#fff", 5); }
  }
  for (let k = 0; k < s.blocks.length; k++) D.rr(x, 14 + k * 26, 12, 22, 9, 4, k < s.bi ? C.good : k === s.bi ? C.you : C.dim); D.t(x, s.chain > 1 ? "Chain " + s.chain : "", 195, 48, 24, C.you); D.t(x, "Charges", 300, 17, 13, C.mid); D.pips(x, s.charges, s.o.charges, C.hot, 374, true); if (!rk && !B.T.some(q => q.st === "fall") && s.charges && !s.wait) D.t(x, "Swipe a tower to blow it", 195, 752, 16, C.mid);
};
G.fragile.draw = (x, s) => {
  const g = G.fragile, rx = g.ring(s, s.t); D.l(x, 0, g.FLOOR + 12, 390, g.FLOOR + 12, C.bad, 3); D.rr(x, 0, g.FLOOR + 14, 390, 60, 0, "#1a1322");
  D.l(x, 0, g.RING, rx - s.o.ring, g.RING, C.dim, 5); D.l(x, rx + s.o.ring, g.RING, 390, g.RING, C.dim, 5); x.beginPath(); x.ellipse(rx, g.RING, s.o.ring, 13, 0, 0, 7); x.strokeStyle = C.you; x.lineWidth = 5; x.stroke();
  for (const e of s.gl) { const full = e.f >= 1, h = full ? C.you : HUES[[0, 4, 2, 3][e.hue]]; if (full) D.c(x, e.x, e.y, e.r + 9 + Math.sin(s.t * .2) * 2, "rgba(255,212,94,.22)"); D.c(x, e.x, e.y, e.r, "#111a30"); x.save(); x.beginPath(); x.arc(e.x, e.y, e.r, 0, 7); x.clip(); x.globalAlpha = full ? 1 : .6; x.fillStyle = h; x.fillRect(e.x - e.r, e.y + e.r - 2 * e.r * e.f, e.r * 2, 2 * e.r); x.restore(); D.c(x, e.x, e.y, e.r, null, full ? "#fff6d8" : h, 3); D.c(x, e.x - e.r * .35, e.y - e.r * .4, e.r * .18, "rgba(255,255,255,.8)"); if (e.cr) { D.l(x, e.x - 8, e.y - 12, e.x + 3, e.y, "#fff", 2); D.l(x, e.x + 3, e.y, e.x - 3, e.y + 11, "#fff", 2); } if (e.y < -e.r) D.p(x, [[e.x, 26], [e.x - 7, 38], [e.x + 7, 38]], h); }
  if (s.qi < s.q.length) { const q = s.q[s.qi]; D.rr(x, 155, 736, 80, 52, 14, "#1b2540", s.load ? C.dim : C.text, 2); if (!s.load) D.c(x, 195, 752, q.r, "#22304f", "#fff", 3); D.t(x, s.q.length - s.qi, 252, 760, 16, C.mid); }
  D.t(x, `${s.banked}/${s.total}`, 40, 18, 18, C.you); D.t(x, "up " + s.gl.length, 195, 18, 18, s.gl.length >= s.o.hot ? C.you : C.text); D.pips(x, Math.max(0, 4 - s.smash), 4, C.good, 374, true); if (s.hotNow) D.rr(x, 145, 32, 100 * Math.min(1, s.hotNow / 240), 5, 2, C.you);
};
globalThis.C = C; globalThis.D = D;
