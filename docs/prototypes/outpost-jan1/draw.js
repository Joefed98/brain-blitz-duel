/* Outpost prototype: the drawing. It only looks at the round, and never changes it. */
(function () {
  "use strict";
  const O = window.OP, { W, H, TOWERS } = O, TAU = Math.PI * 2, SEE_Y = 0.8387, SEE_Z = 0.5446;
  const COL = { bolt: "#F0B429", lance: "#DDE6F4", mortar: "#FF8A3D", arc: "#B58BFF", flame: "#FF5C93", frost: "#6FDBFF", tar: "#A9785A", radar: "#4FE39A" };
  const sheets = {}; let ready = 0;
  const wait = ["foes", "guns", "place"].map((n) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = () => { ready++; ok(); }; i.src = n + ".webp"; sheets[n] = i; }));
  /** One picture with its foot at (x, y); k is css px to a model unit. */
  function put(c, key, turn, x, y, k, alpha) {
    const b = ART[key]; if (!b || !sheets[b.f].naturalWidth) return;
    const n = b.c.length, step = n > 1 ? ((Math.round(turn * n) % n) + n) % n : 0, q = b.c[step], m = k / b.s;
    if (alpha != null) c.globalAlpha = alpha;
    c.drawImage(sheets[b.f], q[0], q[1], q[2], q[3], x - q[4] * m, y - q[5] * m, q[2] * m, q[3] * m);
    if (alpha != null) c.globalAlpha = 1;
  }
  const turnOf = (dx, dy) => Math.atan2(-dy / SEE_Y, dx) / TAU;
  const gunKey = (t) => t.k + (t.path < 0 ? "" : "AB"[t.path]);
  const noise = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

  /** A small picture for the cards. */
  function thumb(cv, key, kind) {
    const d = Math.min(3, window.devicePixelRatio || 1), w = cv.clientWidth || 44, h = cv.clientHeight || 44; cv.width = w * d; cv.height = h * d;
    const c = cv.getContext("2d"); c.scale(d, d);
    if (kind === "gun") { const k = h / 62; put(c, "mount", 0, w / 2, h * 0.68, k); put(c, key, 13 / 16, w / 2, h * 0.68, k); }
    else { const k = (h / 62) * (key === "heli" ? 0.84 : key === "foot" || key === "shield" || key === "bike" ? 1.25 : 1.05), y = key === "heli" ? h * 0.86 : key === "shield" ? h * 0.8 : h * 0.64; put(c, key === "foot" || key === "shield" ? key + "0" : key, 20.5 / 24, w / 2 - 1, y, k); if (key === "heli") blades(c, w / 2 - 1, y - 51 * SEE_Z * k, k, 0.5); }
  }
  function blades(c, x, y, k, a) { c.save(); c.translate(x, y); c.scale(1, SEE_Y); c.fillStyle = "rgba(220,235,240,.16)"; c.beginPath(); c.arc(0, 0, 27 * k, 0, TAU); c.fill(); c.strokeStyle = "#1B1E22"; c.lineWidth = 2.6 * k; for (let i = 0; i < 2; i++) { const t = a + (i * Math.PI) / 2; c.beginPath(); c.moveTo(Math.cos(t) * 27 * k, Math.sin(t) * 27 * k); c.lineTo(-Math.cos(t) * 27 * k, -Math.sin(t) * 27 * k); c.stroke(); } c.restore(); }

  /* ---------- the valley, painted once ---------- */
  const line = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); };
  function valley(cv, V, D) {
    const { S, x0, y0, cw, ch, d } = V, v = D.valley; cv.width = cw * d; cv.height = ch * d;
    const c = cv.getContext("2d"); c.scale(d, d); c.fillStyle = "#4f8a34"; c.fillRect(0, 0, cw, ch); c.translate(x0, y0); c.scale(S, S);
    const L = -x0 / S, R = (cw - x0) / S, T = -y0 / S, B = (ch - y0) / S, seed = D.seed;
    for (let i = 0; i < 260; i++) { const x = L + (R - L) * noise(i, seed), y = T + (B - T) * noise(i, seed + 1), r = 12 + 34 * noise(i, 2); c.fillStyle = noise(i, 5) < 0.5 ? "rgba(122,178,62,.10)" : "rgba(30,84,26,.11)"; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 520; i++) { const x = L + (R - L) * noise(i, seed + 7), y = T + (B - T) * noise(i, seed + 8); c.strokeStyle = noise(i, 3) < 0.5 ? "rgba(166,214,96,.34)" : "rgba(24,70,22,.3)"; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1.4, y - 3.4); c.moveTo(x + 2, y); c.lineTo(x + 3.8, y - 2.8); c.stroke(); }
    // the river
    const wave = (x, k) => Math.sin(x * 0.045 + k) * 3 + Math.sin(x * 0.11 + k * 2.3) * 1.3;
    const bank = (f, k) => { const p = []; for (let x = L - 4; x <= R + 4; x += 4) p.push([x, v.river + f + wave(x, k)]); return p; };
    const band = (a, b, col) => { line(c, [...a, ...b.slice().reverse()]); c.closePath(); c.fillStyle = col; c.fill(); };
    band(bank(-27, 1), bank(27, 2), "rgba(28,58,20,.45)"); band(bank(-23.5, 1), bank(23.5, 2), "#8C8450");
    const ink = ["#14506a", "#1c6f85", "#23909f", "#34b2b2", "#54d6c6", "#3fc0b6"]; ink.forEach((q, i) => band(bank(-20 + i * 6.7, 1 + i * 0.2), bank(20, 2), q));
    c.lineWidth = 1; for (let i = 0; i < 90; i++) { const x = L + (R - L) * noise(i, 31), y = v.river - 17 + 34 * noise(i, 32); c.strokeStyle = `rgba(226,255,248,${0.2 + 0.4 * noise(i, 34)})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4 + 9 * noise(i, 33), y + 0.6); c.stroke(); }
    // the roads: carried on past the top edge
    c.lineJoin = c.lineCap = "round";
    const roads = v.roads.map((l) => { const [a, b] = [l[0], l[4]], q = (a[1] - T + 20) / Math.max(0.3, (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1])); const k = Math.hypot(b[0] - a[0], b[1] - a[1]); return [[a[0] - ((b[0] - a[0]) / k) * Math.max(0, q), a[1] - ((b[1] - a[1]) / k) * Math.max(0, q)], ...l]; });
    for (const [w, col] of [[47, "rgba(34,78,20,.2)"], [42, "rgba(34,70,20,.35)"], [37, "#85703F"]]) for (const r of roads) { line(c, r); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    const stones = ["#F0CE84", "#B4935A", "#E6BC74", "#A98A54", "#EBC67A"];
    for (const r of v.roads) for (const e of [-1, 1]) for (let i = 2; i < r.length - 5; i += 5) { const a = r[i], b = r[i + 4], t = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(a[0] - Math.sin(t) * e * 16.6, a[1] + Math.cos(t) * e * 16.6); c.rotate(t); c.fillStyle = stones[Math.floor(noise(i, e + 4) * 5)]; c.fillRect(0, -2.5, 8.2, 5); c.fillStyle = "rgba(255,244,210,.4)"; c.fillRect(0, -2.5, 8.2, 1.2); c.restore(); }
    for (const [w, col] of [[30, "#C08F4E"], [28.4, "#DDA962"]]) for (const r of roads) { line(c, r); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    for (const r of v.roads) for (let i = 0; i < r.length - 6; i += 6) { const a = r[i], b = r[i + 3], t = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(a[0], a[1]); c.rotate(t); for (let j = -1; j <= 1; j++) { c.fillStyle = noise(i, j + 9) < 0.5 ? "rgba(255,232,176,.16)" : "rgba(120,76,28,.13)"; c.fillRect(0.5, j * 9 - 4, 11, 8); } c.restore(); }
    // the river again where a bridge crosses, so that the gap shows when it is up
    for (const g of bridges(v)) { c.save(); c.translate(g.x, g.y); c.rotate(g.t); c.beginPath(); c.rect(-g.len / 2, -22, g.len, 44); c.clip(); c.rotate(-g.t); c.translate(-g.x, -g.y); ink.forEach((q, i) => band(bank(-20 + i * 6.7, 1 + i * 0.2), bank(20, 2), q)); c.fillStyle = "rgba(6,30,44,.35)"; c.fillRect(L, v.river - 24, R - L, 48); c.restore(); }
    // high ground: a raised shelf of rock under the spot
    for (const s of v.spots) if (s.high) {
      c.fillStyle = "rgba(14,40,12,.4)"; c.beginPath(); c.ellipse(s.x + 6, s.y + 15, 33, 24, 0, 0, TAU); c.fill();
      for (let i = 0; i < 12; i++) { c.fillStyle = ["#6E6A5A", "#8B8570", "#777260"][i % 3]; c.beginPath(); c.ellipse(s.x, s.y + 15 - i, 30 - i * 0.12, 22, 0, 0, TAU); c.fill(); }
      c.strokeStyle = "rgba(30,28,20,.5)"; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const a = 0.25 + (i / 8) * 2.64, x = s.x + Math.cos(a) * 29.4, y = s.y + Math.sin(a) * 21.5; c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x + 1, y + 14); c.stroke(); }
      c.fillStyle = "#8CC152"; c.beginPath(); c.ellipse(s.x, s.y + 2, 29, 21.4, 0, 0, TAU); c.fill(); c.fillStyle = "#A6D765"; c.beginPath(); c.ellipse(s.x - 1, s.y + 1, 25, 18, 0, 0, TAU); c.fill();
    }
    for (let i = 0, n = 0; i < 200 && n < 20; i++) { const x = L + (R - L) * noise(i, seed + 51), y = T + (B - T) * noise(i, seed + 52); if (Math.abs(y - v.river) < 34 || v.spots.some((s) => Math.hypot(s.x - x, s.y - y) < 42) || v.roads.some((l) => l.some((p) => Math.hypot(p[0] - x, p[1] - y) < 32)) || Math.hypot(x - v.base[0], y - v.base[1]) < 62) continue; n++; put(c, noise(i, 9) < 0.7 ? "bush" : "rock", 0, x, y, 0.62 + 0.3 * noise(i, 4)); }
    for (const s of v.spots) put(c, "socket", 0, s.x, s.y, 0.76);
  }
  function bridges(v) {
    const out = [], seen = []; v.gates.forEach((g, r) => { const a = v.roads[r][g.a / 2], b = v.roads[r][g.b / 2]; if (seen.some((q) => Math.hypot(q[0] - a[0], q[1] - a[1]) < 8)) return; seen.push(a); const t = Math.atan2(b[1] - a[1], b[0] - a[0]); out.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, t, len: Math.hypot(b[0] - a[0], b[1] - a[1]) + 6, road: r }); });
    return out;
  }
  const WOODS = ["#9A5A30", "#A8683A", "#8C4E29", "#B27343"];
  function bridge(c, g, lift, hot) {
    c.save(); c.translate(g.x, g.y); c.rotate(g.t); const n = 4, half = g.len / 2;
    for (const e of [-1, 1]) { // two leaves, hinged at the banks
      c.save(); c.scale(e, 1); const reach = half * (1 - 0.72 * lift), x = -half; // from the bank inwards
      c.fillStyle = `rgba(6,22,28,${0.45 - 0.2 * lift})`; c.fillRect(x + 2, -17 + 4, reach, 38);
      c.translate(0, 0); c.fillStyle = "#3A2418"; c.fillRect(x, -19 - lift * 2, reach, 38 + lift * 4);
      for (let i = 0; i < n; i++) { const w = reach / n; c.fillStyle = WOODS[(i * 3 + (e > 0 ? 1 : 0)) % 4]; c.fillRect(x + i * w + 0.4, -17.5 - lift * 2, w - 0.8, 35 + lift * 4); c.fillStyle = `rgba(255,214,160,${0.18 + 0.35 * lift})`; c.fillRect(x + i * w + 0.4, -17.5 - lift * 2, Math.min(1.6, w), 35 + lift * 4); }
      c.fillStyle = "#5A3520"; for (const s of [-1, 1]) c.fillRect(x - 1, s * (19 + lift * 2) - 2.2, reach + 1, 4.4);
      c.fillStyle = lift > 0.3 ? "#FF5A4A" : "#2C1A10"; for (const s of [-1, 1]) { c.beginPath(); c.arc(x, s * 21, 3.4, 0, TAU); c.fill(); }
      c.restore();
    }
    if (hot) { c.strokeStyle = `rgba(255,255,255,${hot})`; c.lineWidth = 2; c.strokeRect(-half - 3, -25, g.len + 6, 50); }
    c.restore();
  }

  /* ---------- every frame ---------- */
  // u: what the page wants shown: { spot, arm, preview, time, fx, angs, plan }
  function frame(c, V, back, G, u) {
    const D = G.D, v = D.valley, { S, x0, y0, cw, ch, d } = V, t = u.time, mix = u.mix;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); c.setTransform(d * S, 0, 0, d * S, d * x0, d * y0);
    // the road the next wave takes, in moving arrows
    if (G.phase === "plan" && !u.quiet) for (const r of D.waves[G.wave].roads) { const l = v.roads[r]; c.strokeStyle = "rgba(190,24,18,.6)"; c.lineWidth = 3; c.lineCap = "round"; for (let s = (t * 46) % 44; s < (l.length - 8) * 2 - 20; s += 44) { const i = Math.floor(s / 2), a = l[i], b = l[i + 3], w = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(a[0], a[1]); c.rotate(w); c.beginPath(); c.moveTo(-4, -6); c.lineTo(3, 0); c.lineTo(-4, 6); c.stroke(); c.restore(); } }
    for (const q of G.tar) { const f = Math.min(1, q.life * 2); c.globalAlpha = 0.86 * f; c.fillStyle = q.acid ? "#47691c" : "#17131c"; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU, r = q.r * (0.86 + 0.16 * noise(i % 14, Math.round(q.x))); c[i ? "lineTo" : "moveTo"](q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.84); } c.fill(); c.fillStyle = q.acid ? "rgba(178,255,90,.35)" : "rgba(150,140,180,.25)"; c.beginPath(); c.ellipse(q.x - q.r * 0.25, q.y - q.r * 0.25, q.r * 0.34, q.r * 0.16, -0.4, 0, TAU); c.fill(); c.globalAlpha = 1; }
    const canRaise = G.phase === "fight" && !G.up && G.winch > 4 && G.foes.some((f) => !f.air && f.s < v.gates[f.road].a && f.s > v.gates[f.road].a - 70);
    for (const g of bridges(v)) bridge(c, g, G.lift, canRaise ? 0.35 + 0.3 * Math.sin(t * 9) : 0);
    const ring = (x, y, r, col, fill) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = col; c.lineWidth = 1.6; c.stroke(); };
    // what the picked tower or spot would reach
    if (u.spot != null) {
      const s = v.spots[u.spot], tw = G.towers[u.spot], now = tw ? G.st[u.spot].range : 0; let next = 0;
      if (u.preview) next = O.stats(D, s, u.preview).range; c.setLineDash([6, 5]);
      const k = (u.preview || tw || {}).k;
      if (now || next) ring(s.x, s.y, next || now, k ? COL[k] : "#fff", "rgba(255,255,255,.13)");
      if (next && now && next !== now) ring(s.x, s.y, now, "rgba(255,255,255,.5)"); c.setLineDash([]);
      if (k === "radar") v.spots.forEach((q, i) => { if (G.towers[i] && i !== u.spot && Math.hypot(q.x - s.x, q.y - s.y) <= (next || now)) { c.strokeStyle = COL.radar; c.lineWidth = 2.5; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(q.x, q.y); c.stroke(); } });
    } else if (u.arm) { c.setLineDash([4, 6]); v.spots.forEach((s, i) => { if (!G.towers[i]) ring(s.x, s.y, O.stats(D, s, { k: u.arm, path: -1, tier: 0 }).range, COL[u.arm] + "66"); }); c.setLineDash([]); }
    // spots still empty
    v.spots.forEach((s, i) => {
      const on = u.spot === i; if (G.towers[i]) { if (on) ring(s.x, s.y, 23, "#FFE9A8"); return; }
      const pulse = u.arm ? 0.5 + 0.5 * Math.sin(t * 7) : 0.25;
      c.strokeStyle = on ? "#FFD15A" : `rgba(255,236,180,${0.35 + 0.6 * pulse})`; c.lineWidth = on ? 3 : 1.6 + pulse; c.beginPath(); c.ellipse(s.x, s.y, 19.5, 16.6, 0, 0, TAU); c.stroke();
      c.strokeStyle = on ? "#FFD15A" : "rgba(255,246,220,.85)"; c.lineWidth = 2.6; c.lineCap = "round"; c.beginPath(); c.moveTo(s.x - 5.5, s.y); c.lineTo(s.x + 5.5, s.y); c.moveTo(s.x, s.y - 5); c.lineTo(s.x, s.y + 5); c.stroke();
    });
    // everything that stands or walks, far to near
    const list = [];
    v.spots.forEach((s, i) => { if (G.towers[i]) list.push([s.y, 0, i]); });
    for (const f of G.foes) { f.vx = (f.px ?? f.x) + (f.x - (f.px ?? f.x)) * mix; f.vy = (f.py ?? f.y) + (f.y - (f.py ?? f.y)) * mix; list.push([f.air ? f.vy + 400 : f.vy, 1, f]); }
    list.push([v.base[1] - 8, 2, 0]); list.sort((a, b) => a[0] - b[0]);
    for (const [, what, o] of list) {
      if (what === 0) tower(c, G, o, u, t);
      else if (what === 2) { const [bx, by] = v.base, k = 0.66; put(c, "base", 0, bx, by + 8, k); const bob = Math.sin(t * 2) * 1.5; if (G.hp > 0) { c.fillStyle = `rgba(110,215,255,${0.16 + 0.06 * Math.sin(t * 3)})`; c.beginPath(); c.arc(bx, by - 10, 24, 0, TAU); c.fill(); } put(c, "crystal", 0, bx, by + 6 - bob, k * 0.86, G.hp > 0 ? 1 : 0.35); const q = G.hp / D.L.base, w = 64; c.fillStyle = "#06080Fd0"; rr(c, bx - w / 2 - 2, by + 20, w + 4, 9, 4); c.fill(); c.fillStyle = q > 0.5 ? "#4FD68B" : q > 0.25 ? "#FFC83A" : "#FF5A4A"; if (q > 0) { rr(c, bx - w / 2, by + 22, Math.max(4, w * q), 5, 2.5); c.fill(); } }
      else enemy(c, G, o, t);
    }
    for (const q of G.shells) { const s = v.spots[q.i], a = 1 - (q.t - mix) / q.T, x = s.x + (q.x - s.x) * a, y = s.y - 18 + (q.y - s.y + 18) * a, h = Math.sin(a * Math.PI) * 46; c.fillStyle = "rgba(10,24,10,.3)"; c.beginPath(); c.ellipse(x, y, 4, 2.6, 0, 0, TAU); c.fill(); c.fillStyle = q.tar ? (q.acid ? "#9BE04A" : "#17131c") : "#2A2220"; c.beginPath(); c.arc(x, y - h, q.tar ? 5 : 4.4, 0, TAU); c.fill(); if (!q.tar) { c.fillStyle = "#FFB24A"; c.beginPath(); c.arc(x - 1, y - h - 1, 1.8, 0, TAU); c.fill(); } }
    for (const e of u.fx) effect(c, e, G);
    c.setTransform(d, 0, 0, d, 0, 0);
    if (u.hurt > 0) { const g = c.createRadialGradient(cw / 2, ch / 2, ch * 0.3, cw / 2, ch / 2, ch * 0.75); g.addColorStop(0, "rgba(255,40,30,0)"); g.addColorStop(1, `rgba(255,40,30,${0.5 * u.hurt})`); c.fillStyle = g; c.fillRect(0, 0, cw, ch); }
  }
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  function tower(c, G, i, u, t) {
    const s = G.D.valley.spots[i], q = G.towers[i], st = G.st[i], K = 0.74, A = (u.angs[i] = u.angs[i] ?? q.ang); let da = q.ang - A; da = Math.atan2(Math.sin(da), Math.cos(da)); u.angs[i] = A + da * 0.3;
    const a = q.k === "radar" ? t * 1.4 : u.angs[i], kick = u.kick[i] || 0;
    put(c, "mount", 0, s.x, s.y, K);
    c.strokeStyle = COL[q.k]; c.lineWidth = 2; c.beginPath(); c.ellipse(s.x, s.y - 1.5, 15.5, 12.8, 0, 0, TAU); c.stroke();
    if (st.fast) { c.strokeStyle = COL.radar; c.lineWidth = 1.5; c.setLineDash([3, 4]); c.lineDashOffset = -t * 20; c.beginPath(); c.ellipse(s.x, s.y, 20, 17, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
    put(c, gunKey(q), turnOf(Math.cos(a), Math.sin(a)), s.x - Math.cos(a) * kick * 3, s.y - Math.sin(a) * kick * 3, K);
    if (q.k === "arc") { c.fillStyle = `rgba(214,184,255,${0.25 + 0.2 * Math.sin(t * 11 + i) + 0.4 * kick})`; c.beginPath(); c.arc(s.x, s.y - 15, 6.5, 0, TAU); c.fill(); }
    for (let n = 0; n < q.tier; n++) { const x = s.x + (q.tier > 1 ? n * 10 - 5 : 0), y = s.y + 17.5; c.fillStyle = "#06080F"; c.beginPath(); c.arc(x, y, 4.6, 0, TAU); c.fill(); c.fillStyle = "#FFD15A"; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); }
    // something to buy here: a small gold arrow while there is time to plan
    if (G.phase === "plan" && q.tier < 2 && [0, 1].some((p) => (q.path < 0 || q.path === p) && O.upPrice(G, q, p) <= G.coins)) { const y = s.y - 31 + Math.sin(t * 5) * 1.5, x = s.x + 16; c.fillStyle = "#06080F"; c.beginPath(); c.arc(x, y + 3, 7.4, 0, TAU); c.fill(); c.fillStyle = "#FFD15A"; c.beginPath(); c.moveTo(x, y - 2); c.lineTo(x + 5, y + 4); c.lineTo(x + 2, y + 4); c.lineTo(x + 2, y + 8); c.lineTo(x - 2, y + 8); c.lineTo(x - 2, y + 4); c.lineTo(x - 5, y + 4); c.fill(); }
  }
  function enemy(c, G, f, t) {
    const K = 0.62, x = f.vx, y = f.vy, key = f.k === "foot" || f.k === "shield" ? f.k + (Math.floor(t * 7 + f.id) % 2) : f.k;
    if (f.k === "shield") { c.fillStyle = "rgba(255,120,96,.13)"; c.strokeStyle = "rgba(255,150,120,.75)"; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y, O.BESIDE, O.BESIDE * 0.84, 0, 0, TAU); c.fill(); c.stroke(); }
    if (f.k === "medic") { const q = (t * 0.9 + f.id * 0.3) % 1; c.strokeStyle = `rgba(120,255,170,${0.8 * (1 - q)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, O.BESIDE * q, O.BESIDE * 0.84 * q, 0, 0, TAU); c.stroke(); }
    if (f.chill > 0) { c.fillStyle = "rgba(130,225,255,.5)"; c.beginPath(); c.ellipse(x, y + 1, 15, 11, 0, 0, TAU); c.fill(); }
    put(c, key, turnOf(f.dx, f.dy), x, y, K);
    if (f.hit > 0) { c.globalCompositeOperation = "lighter"; put(c, key, turnOf(f.dx, f.dy), x, y, K, 0.35); c.globalCompositeOperation = "source-over"; }
    const top = f.air ? y - 24 : y;
    if (f.air) blades(c, x, y - 51 * SEE_Z * K, K, t * 24 + f.id);
    if (f.chill > 0) { c.fillStyle = "#DFF8FF"; for (let i = 0; i < 3; i++) { const a = f.id + i * 2.1; c.beginPath(); c.moveTo(x + Math.cos(a) * 9, top - 4 + Math.sin(a) * 5 - 5); c.lineTo(x + Math.cos(a) * 9 + 2.4, top - 4 + Math.sin(a) * 5); c.lineTo(x + Math.cos(a) * 9 - 2.4, top - 4 + Math.sin(a) * 5); c.fill(); } }
    if (f.burn > 0) for (let i = 0; i < 4; i++) { const q = (t * 2.4 + i * 0.27 + f.id * 0.37) % 1, r = (1 - q) * (f.tar > 0 ? 6.5 : 4.4); c.fillStyle = i % 2 ? `rgba(255,196,60,${0.95 - q * 0.6})` : `rgba(255,92,40,${0.95 - q * 0.6})`; c.beginPath(); c.arc(x + Math.sin(i * 2.4 + f.id) * 7, top - q * 16, r, 0, TAU); c.fill(); }
    if (f.stun > 0) { c.strokeStyle = "#E2CCFF"; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 7; i++) { const a = t * 9 + i * 0.9; c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * (8 + 3 * (i % 2)), top - 5 + Math.sin(a) * (6 + 3 * (i % 2))); } c.stroke(); }
    if (f.hp < f.max) { const w = f.k === "tank" ? 28 : 20, q = Math.max(0, f.hp / f.max), yy = top - (f.k === "foot" ? 15 : 20); c.fillStyle = "#06080Fc8"; c.fillRect(x - w / 2 - 1, yy - 1, w + 2, 5); c.fillStyle = f.heal ? "#7CFFB0" : q > 0.5 ? "#FFE08A" : "#FF8A5A"; c.fillRect(x - w / 2, yy, w * q, 3); }
  }
  function zig(c, a, b, k) { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 11)); c.moveTo(a[0], a[1]); for (let i = 1; i < n; i++) { const t = i / n, w = (noise(i, k) - 0.5) * 10; c.lineTo(a[0] + (b[0] - a[0]) * t + w, a[1] + (b[1] - a[1]) * t - w); } c.lineTo(b[0], b[1]); }
  function effect(c, e, G) {
    const a = e.t / e.T, f = 1 - a, s = e.i != null ? G.D.valley.spots[e.i] : null;
    c.globalAlpha = Math.max(0, Math.min(1, f * 1.4)); c.lineCap = "round";
    switch (e.e) {
      case "bolt": { const dx = e.x - s.x, dy = e.y - s.y, l = Math.hypot(dx, dy) || 1, q = Math.min(1, a * 1.2 + 0.25); c.strokeStyle = e.p ? "#FFF6D0" : "#FFD65A"; c.lineWidth = e.p ? 2.6 : 1.9; c.beginPath(); c.moveTo(s.x + dx * Math.max(0.16, q - 0.3), s.y - 9 + dy * Math.max(0.16, q - 0.3)); c.lineTo(s.x + dx * q, s.y - 9 + dy * q + 6 * q); c.stroke(); break; }
      case "lance": c.strokeStyle = "#3FD3FF"; c.lineWidth = 8 * f; c.beginPath(); c.moveTo(s.x, s.y - 12); c.lineTo(e.x, e.y); c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 3.4 * f; c.stroke(); break;
      case "arc": { c.strokeStyle = e.cold ? "#9BE8FF" : "#B58BFF"; c.lineWidth = e.cold ? 5 : 3.6; c.beginPath(); for (let i = 1; i < e.pts.length; i++) zig(c, i === 1 ? [e.pts[0][0], e.pts[0][1] - 15] : e.pts[i - 1], e.pts[i], e.k + i); c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.stroke(); break; }
      case "flame": for (let i = 0; i < 7; i++) { const q = (i + 1) / 7, r = e.r * q * (0.5 + 0.5 * Math.min(1, a * 2 + 0.3)), w = e.a + (noise(i, e.k) - 0.5) * 0.7; c.fillStyle = e.blue ? `rgba(${120 + 60 * f},200,255,.5)` : i % 2 ? "rgba(255,190,60,.6)" : "rgba(255,90,60,.55)"; c.beginPath(); c.arc(s.x + Math.cos(w) * r, s.y - 6 + Math.sin(w) * r, 3 + 7 * q, 0, TAU); c.fill(); } break;
      case "frost": c.strokeStyle = "rgba(170,238,255,.55)"; c.lineWidth = 2; c.beginPath(); c.arc(s.x, s.y, e.r * (0.35 + 0.65 * a), 0, TAU); c.stroke(); break;
      case "boom": { c.fillStyle = `rgba(255,${150 + 90 * f},70,${0.55 * f})`; c.beginPath(); c.arc(e.x, e.y, e.r * (0.55 + 0.45 * a), 0, TAU); c.fill(); c.strokeStyle = "#FFE9B0"; c.lineWidth = 2.4 * f; c.stroke(); c.fillStyle = "rgba(60,48,40,.5)"; for (let i = 0; i < 6; i++) { const q = i * 1.05 + e.k; c.beginPath(); c.arc(e.x + Math.cos(q) * e.r * 0.7 * a, e.y + Math.sin(q) * e.r * 0.5 * a - 6 * a, 5 * f + 2, 0, TAU); c.fill(); } break; }
      case "fell": for (let i = 0; i < 6; i++) { const q = i * 1.05 + e.k; c.fillStyle = i % 2 ? "#FFB24A" : "#57423a"; c.beginPath(); c.arc(e.x + Math.cos(q) * 18 * a, e.y - 5 + Math.sin(q) * 13 * a, 5.5 * f, 0, TAU); c.fill(); } if (e.pay) word(c, "+" + e.pay, e.x, e.y - 14 - 16 * a, "#FFD65A", 13); break;
      case "leak": word(c, "−" + e.h, e.x, e.y - 24 - 26 * a, "#FF8078", 24); break;
      case "build": case "up": { const q = G.D.valley.spots[e.spot]; c.strokeStyle = e.e === "up" ? "#FFE08A" : "#fff"; c.lineWidth = 4 * f; c.beginPath(); c.arc(q.x, q.y, 12 + 26 * a, 0, TAU); c.stroke(); break; }
      case "sell": { const q = G.D.valley.spots[e.spot]; word(c, "+" + e.v, q.x, q.y - 12 - 18 * a, "#FFD65A", 16); break; }
    }
    c.globalAlpha = 1;
  }
  function word(c, s, x, y, col, size) { c.font = `800 ${size}px Archivo, sans-serif`; c.textAlign = "center"; c.lineJoin = "round"; c.strokeStyle = "#06080Fd0"; c.lineWidth = 4; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
  window.DRAW = { valley, frame, thumb, bridges, gunKey, COL, loaded: Promise.all(wait), TOWERS };
})();
