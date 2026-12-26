/* Thunderclap. Hold to charge the cloud and drag it: the robots lean towards it, so you herd them. Lift and it strikes. The bolt
   jumps to every robot close enough. A longer charge jumps further. A covered robot stops the bolt, but the hit blows its cover off. A spent strike takes six seconds or so to come back, but one that takes fourteen or more is free. */
G.thunder = {
  id: "thunder", n: 21, name: "Thunderclap", cat: "Strategy", time: 75, hint: "Hold and drag to herd them. Lift to strike.",
  GATE: 690, BACK: 14, FULL: 150,
  LV: [{ n: 90, sp: .30, bolts: 5, re: 300, ins: 0, brute: 0, lives: 6 }, { n: 125, sp: .36, bolts: 5, re: 360, ins: .08, brute: .03, lives: 5 }, { n: 150, sp: .39, bolts: 4, re: 380, ins: .12, brute: .05, lives: 5 }, { n: 175, sp: .43, bolts: 4, re: 400, ins: .16, brute: .07, lives: 4 }],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], q = []; let left = o.n, t = 10, w = 0; const shapes = ["line", "wedge", "two", "blob", "stream"];
    while (left > 0) { const n = Math.min(left, K.ri(r, 13, 18) + w), sh = K.pick(r, shapes), cx = 90 + r() * 210; for (let k = 0; k < n; k++) { let x, d; if (sh === "line") { x = 30 + (k + .5) / n * 330; d = r() * 30; } else if (sh === "wedge") { x = cx + (k - n / 2) * 17; d = Math.abs(k - n / 2) * 26; } else if (sh === "two") { x = k % 2 ? 60 + r() * 50 : 280 + r() * 50; d = k * 16; } else if (sh === "blob") { x = cx + (r() - .5) * 130; d = r() * 130; } else { x = cx + Math.sin(k * .7) * 90; d = k * 26; } const z = r(); q.push({ x: K.clamp(x, 18, 372), at: Math.round(t + d), k: z < o.ins ? "i" : z < o.ins + o.brute ? "b" : "r" }); } left -= n; t += 350 - w * 14; w++; }
    return { t: 0, level, o, q, rs: [], total: q.length, killed: 0, bolts: o.bolts, max: o.bolts, lives: o.lives, ml: o.lives, cloud: null, best: 0, arcs: [], rc: 0, ev: [], over: null, acted: false, id: 1 };
  },
  jump: (c, full) => 24 + 26 * Math.min(1, c / full),
  chain(s, x, y, J) { const seen = [], done = new Set(); let first = null, fd = 54; for (const q of s.rs) { const d = Math.hypot(q.x - x, q.y - y); if (d < fd) { fd = d; first = q; } } if (!first) return seen; const Q = [[first, null, 0]]; done.add(first); while (Q.length) { const [q, f, n] = Q.shift(); seen.push([q, f, n]); if (q.k === "i") continue; const j = q.k === "b" ? J * 1.6 : J; for (const e of s.rs) if (!done.has(e) && Math.hypot(e.x - q.x, e.y - q.y) < j) { done.add(e); Q.push([e, q, n + 1]); } } return seen; },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; if (s.bolts < s.max) { if (++s.rc >= s.o.re) { s.rc = 0; s.bolts++; } } else s.rc = 0;
    s.q = s.q.filter(q => { if (q.at <= s.t) { s.rs.push({ id: s.id++, x: q.x, y: -12, vx: 0, vy: 0, k: q.k, ph: q.x }); return false; } return true; });
    if (i.down && s.bolts > 0) { if (!s.cloud) { s.cloud = { x: i.x, y: i.y, c: 0 }; s.acted = true; } const c = s.cloud; const dx = i.x - c.x, dy = i.y - c.y, d = Math.hypot(dx, dy), m = Math.min(d, 7); if (d > 0) { c.x += dx / d * m; c.y += dy / d * m; } c.y = Math.min(c.y, 640); c.c++; }
    else if (s.cloud) { const c = s.cloud; s.cloud = null; if (c.c > 12) { s.bolts--; const list = this.chain(s, c.x, c.y, this.jump(c.c, this.FULL)); s.ev.push(["bolt", c.x, c.y, list.length]); let n = 0; for (const [q, f, k] of list) { s.arcs.push({ q, f: f ? { x: f.x, y: f.y } : null, t: 1 + k * 2 }); if (q.k !== "i") n++; } s.best = Math.max(s.best, n); if (n >= this.BACK && s.bolts < s.max) { s.bolts++; s.ev.push(["back", c.x, c.y, n]); } } }
    for (const a of s.arcs) if (--a.t === 0) { if (a.q.k === "i" && !a.q.dead) { a.q.k = "r"; s.ev.push(["ins", a.q.x, a.q.y, a.f]); } else if (!a.q.dead) { a.q.dead = 1; s.killed++; s.ev.push(["zap", a.q.x, a.q.y, a.f, a.q.k]); } }
    s.arcs = s.arcs.filter(a => a.t > 0); s.rs = s.rs.filter(q => !q.dead); const c = s.cloud;
    for (const q of s.rs) { let vx = Math.sin(s.t * .02 + q.ph) * .12, vy = s.o.sp * (q.k === "b" ? .7 : 1); if (c) { const dx = c.x - q.x, dy = c.y - q.y, d = Math.hypot(dx, dy) || 1; if (d < 150) { const p = (q.k === "b" ? .45 : 1) * 1.15 * (1 - d / 150 * .5) * Math.min(1, c.c / 20); if (d > 14) { vx += dx / d * p; vy += dy / d * p; } else vy *= .3; } } for (const e of s.rs) if (e !== q) { const dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy); if (d < 17 && d > 0) { vx += dx / d * .5; vy += dy / d * .5; } } q.vx += (vx - q.vx) * .15; q.vy += (vy - q.vy) * .15; q.x = K.clamp(q.x + q.vx, 10, 380); q.y += q.vy; if (q.y > this.GATE) { q.dead = 1; s.lives--; s.ev.push(["gate", q.x, q.y]); if (s.lives <= 0) { s.over = "loss"; s.cause = "gate"; } } }
    s.rs = s.rs.filter(q => !q.dead);
    if (!s.over && !s.rs.length && !s.q.length && !s.arcs.length) { s.over = "win"; s.cause = "clear"; s.ev.push(["win", 195, 300]); }
    if (!s.rs.length && s.q.length) { const d = Math.min(...s.q.map(q => q.at)) - s.t; if (d > 20) for (const q of s.q) q.at -= d - 20; }
    if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { const kt = s.total; return [["Robots", K.line(140, s.killed, kt), 140], ["Biggest strike", K.line(40, s.best, 30), 40], ["The gate", s.over === "win" ? K.line(20, s.lives, s.ml) : 0, 20]]; },
  bot(s, sk, r) {
    const P = [{ hold: 34, want: 3 }, { hold: 130, want: 8 }, { hold: 150, want: 14 }][sk], m = s.m || (s.m = { w: 0 }), i = K.idle(); if (m.w-- > 0 || !s.bolts) return i; const vis = s.rs.filter(q => q.y > 20); if (!vis.length) return i;
    const dens = (x, y, R) => vis.reduce((n, q) => { const d = Math.hypot(q.x - x, q.y - y); return n + (d < R ? 1 - d / R * .5 : 0); }, 0), lowest = Math.max(...vis.map(q => q.y));
    if (!s.cloud) { if (sk === 2 && vis.length < Math.min(13, (s.total - s.killed)) && lowest < 380 && s.q.length) return i; if (sk === 1 && vis.length < 6 && lowest < 350 && s.q.length) return i; let b = vis[0], bv = -1; for (const q of vis) { const v = sk === 0 ? q.y + r() * 60 : dens(q.x, q.y, 140) + (sk === 2 ? Math.max(0, q.y - 430) / 22 : q.y > 560 ? 8 : 0); if (v > bv) { bv = v; b = q; } } m.x = b.x; m.y = Math.min(b.y + (sk ? 26 : 0), 620); m.t = 0; }
    m.t++; if (sk && m.t % (sk === 2 ? 6 : 24) === 0) { let sx = 0, sy = 0, sw = 0; for (const q of vis) { const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < (sk === 2 ? 210 : 160)) { const w = sk === 2 ? (d > 40 ? 1.6 : 1) : 1; sx += q.x * w; sy += q.y * w; sw += w; } } if (sw) { const k = sk === 2 ? .35 : .25; m.x += (sx / sw - m.x) * k; m.y += (Math.min(620, sy / sw + 6) - m.y) * k; if (sk === 2) { m.x += Math.cos(m.t * .06) * 16; m.y += Math.sin(m.t * .06) * 10; } } }
    i.down = true; i.x = m.x; i.y = m.y; const n = s.cloud ? this.chain(s, s.cloud.x, s.cloud.y, this.jump(s.cloud.c, this.FULL)).filter(q => q[0].k !== "i").length : 0, near = vis.filter(q => Math.hypot(q.x - m.x, q.y - m.y) < 190).length;
    const go = sk === 0 ? m.t > P.hold : sk === 1 ? (m.t > P.hold || n >= 11 || (lowest > 650 && n > 2)) : ((n >= P.want || (m.t > 60 && n >= near * .92 && n >= 6) || m.t > P.hold + 90) || (lowest > 668 && n > 1)); if (go) { i.down = false; m.w = sk === 0 ? 30 : 8; } return i;
  },
};
