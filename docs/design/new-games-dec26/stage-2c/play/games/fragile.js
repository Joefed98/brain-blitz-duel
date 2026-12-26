/* Fragile. Glass globes, one thumb. Flick a globe and it goes the way you flicked it. In the air it fills with light, and every
   other globe that is up makes all of them fill faster. A full one glows gold: send it up through the ring to bank it. You choose
   when to bring in the next globe, so you choose how much trouble you are in. */
G.fragile = {
  id: "fragile", n: 39, name: "Fragile", cat: "Speed", time: 60,
  FLOOR: 742, RING: 82, RACK: { x: 195, y: 752 },
  LV: [
    { n: 14, g: .12, fill: 640, ring: 64, move: 30, crack: 0, hot: 3 },
    { n: 18, g: .14, fill: 660, ring: 54, move: 75, crack: 16, hot: 4 },
    { n: 22, g: .155, fill: 680, ring: 48, move: 105, crack: 15, hot: 5 },
    { n: 25, g: .17, fill: 690, ring: 44, move: 125, crack: 14.5, hot: 5 },
  ],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], q = Array.from({ length: o.n }, (_, k) => ({ r: k < 2 ? 25 : [21, 24, 24, 28][Math.floor(r() * 4)], hue: K.ri(r, 0, 3) }));
    return { t: 0, level, o, q, qi: 0, gl: [], total: o.n, banked: 0, smash: 0, hot: 0, hotNow: 0, load: 0, ph: r() * 6.28, w: .008 + r() * .004, px: null, py: null, ev: [], over: null, id: 0, top: 0 };
  },
  ring(s, t) { return 195 + Math.sin(t * s.w + s.ph) * s.o.move; },
  rate: n => .62 + .38 * n,
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; const o = s.o, rx = this.ring(s, s.t); if (s.load > 0) s.load--;
    const fresh = i.down && s.px == null, ax = fresh ? i.x : s.px, ay = fresh ? i.y : s.py, vx = i.down && !fresh ? i.x - ax : 0, vy = i.down && !fresh ? i.y - ay : 0; if (fresh) s.pr = { x: i.x, y: i.y, t: s.t }; const tap = !i.down && s.px != null && s.pr && s.t - s.pr.t < 12 && Math.hypot(s.px - s.pr.x, s.py - s.pr.y) < 12;
    if (i.down && s.qi < s.q.length && !s.load && !fresh && vy < -3 && Math.hypot(ax - this.RACK.x, ay - this.RACK.y) < 46) { const q = s.q[s.qi++]; s.gl.push({ id: s.id++, r: q.r, hue: q.hue, x: 195, y: this.FLOOR - 14, vx: K.clamp(vx * .35, -4.5, 4.5), vy: -Math.sqrt(2 * o.g * K.clamp(440 + -vy * 9, 440, 610)), f: 0, cd: 12, cr: 0, s: 0 }); s.load = 26; s.ev.push(["launch", 195, 720]); }
    for (const e of s.gl) {
      if (e.cd > 0) e.cd--;
      if ((i.down && !fresh || tap) && e.cd <= 0) { const L = Math.max(1, vx * vx + vy * vy), u = K.clamp(((e.x - ax) * vx + (e.y - ay) * vy) / L, 0, 1), d = Math.hypot(ax + vx * u - e.x, ay + vy * u - e.y); if (d < e.r + 15 && (vy < -2.2 || tap)) { const up = tap ? 250 : K.clamp(230 + -vy * 17, 230, 640); e.vy = -Math.sqrt(2 * o.g * Math.max(60, Math.min(up, e.y - 40))); e.vx = K.clamp(vx * .3 + (e.x - (ax + vx * u)) * (tap ? .06 : .035), -6, 6); e.cd = 15; s.ev.push(["flick", e.x, e.y]); } }
      e.vy += o.g; e.x += e.vx; e.y += e.vy; if (e.x < e.r) { e.x = e.r; e.vx = Math.abs(e.vx) * .8; } if (e.x > 390 - e.r) { e.x = 390 - e.r; e.vx = -Math.abs(e.vx) * .8; }
      if (e.f < 1) { e.f = Math.min(1, e.f + this.rate(s.gl.length) / o.fill); if (e.f >= 1) s.ev.push(["full", e.x, e.y]); }
      if (e.vy < 0 && e.y < this.RING + 6 && !e.out) { if (e.f >= 1 && Math.abs(e.x - rx) < o.ring) { e.out = 1; s.banked++; s.ev.push(["cell", e.x, this.RING, s.banked]); } else { e.y = this.RING + 6; e.vy = Math.abs(e.vy) * .5; s.ev.push(["tink", e.x, e.y]); } }
      if (e.y > this.FLOOR && !e.out) { e.out = 2; s.smash++; s.ev.push(["crash", e.x, this.FLOOR]); }
    }
    for (let a = 0; a < s.gl.length; a++) for (let b = a + 1; b < s.gl.length; b++) { const p = s.gl[a], q = s.gl[b]; if (p.out || q.out || p.f >= 1 || q.f >= 1) continue; /* a full globe is all light: it passes through the rest */ const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < p.r + q.r && p.cd < 13 && q.cd < 13) { const nx = dx / d, ny = dy / d, v = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny, o2 = (p.r + q.r - d) / 2; p.x -= nx * o2; p.y -= ny * o2; q.x += nx * o2; q.y += ny * o2; if (v > 0) { p.vx -= v * nx * .95; p.vy -= v * ny * .95; q.vx += v * nx * .95; q.vy += v * ny * .95; s.ev.push(["clink", (p.x + q.x) / 2, (p.y + q.y) / 2]); if (o.crack && v > o.crack) for (const e of [p, q]) { e.cr++; if (e.cr > 1) { e.out = 2; s.smash++; s.ev.push(["crash", e.x, e.y]); } else s.ev.push(["crackle", e.x, e.y]); } } } }
    s.gl = s.gl.filter(e => !e.out); s.top = Math.max(s.top, s.gl.length); if (s.gl.length >= o.hot) { s.hotNow++; s.hot = Math.max(s.hot, s.hotNow); } else s.hotNow = 0;
    s.px = i.down ? i.x : null; s.py = i.down ? i.y : null;
    if (s.banked + s.smash >= s.total) { s.over = s.smash <= 3 ? "win" : "loss"; s.cause = s.smash <= 3 ? "clear" : "smash"; } else if (s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Banked", K.line(140, s.banked, s.total), 140], ["All up at once", K.line(40, s.hot, 240), 40], ["Unbroken", s.over && s.banked >= s.total * .5 ? Math.max(0, 20 - 5 * s.smash) : 0, 20]]; },
  bot(s, sk, r) {
    const i = K.idle(), m = s.m || (s.m = { x: 195, y: 640, q: null, w: 0 }), o = s.o, g = this, max = [2, 3, o.hot][sk]; i.x = m.x; i.y = m.y; const go = (x, y, v) => { const d = Math.hypot(x - m.x, y - m.y), k = Math.min(1, v / Math.max(d, .01)); m.x += (x - m.x) * k; m.y += (y - m.y) * k; i.x = m.x; i.y = m.y; return d <= v; };
    if (m.f) { const f = m.f; f.n++; i.down = true; if (f.n > 1) { m.x += f.vx; m.y += f.vy; } i.x = m.x; i.y = m.y; if (f.n >= f.len) { m.f = null; m.w = [7, 3, 1][sk]; } return i; } if (m.w-- > 0) return i;
    const T = e => { const d = 600 - e.y; const q = e.vy * e.vy + 2 * o.g * d; return q < 0 ? 0 : (-e.vy + Math.sqrt(q)) / o.g; }, L = s.gl.filter(e => e.cd <= 0).map(e => [T(e), e]).sort((a, b) => a[0] - b[0]); const e = L[0] && L[0][1], tt = L[0] ? L[0][0] : 1e9, late = [10, 16, 20][sk];
    if ((s.gl.length < max && s.qi < s.q.length && !s.load && tt > [60, 34, 22][sk]) && (sk < 2 || s.t < 3300)) { if (go(195, 760, [9, 14, 22][sk])) m.f = { vx: K.gauss(r) * 1.5 * (3 - sk) + (s.id % 2 ? 7 : -7), vy: -12, n: 0, len: 4 }; return i; }
    if (!e) return i; const v = [13, 19, 27][sk], hit = Math.max(1, (Math.hypot(e.x - m.x, e.y + e.r - m.y)) / v), px = K.clamp(e.x + e.vx * hit, 24, 366), py = e.y + e.vy * hit + .5 * o.g * hit * hit;
    const err = K.gauss(r) * [13, 6, 1.5][sk]; if (tt > late + hit && !(e.f >= 1 && sk && py > 300 && e.vy > -1)) { go(K.lerp(195, px, .7) + err, Math.min(700, Math.max(py + 60, 560)), v * .5); return i; }
    if (go(px + err, py + e.r + 12, v)) { let up, vx; const H = e.y - g.RING; if (e.f >= .985 && (sk || r() < .6)) { up = Math.min(640, H + 34); const V = Math.sqrt(2 * o.g * Math.min(up, e.y - 40)), fly = (V - Math.sqrt(Math.max(0, V * V - 2 * o.g * H))) / o.g; vx = (g.ring(s, s.t + fly) - e.x) / Math.max(12, fly) + K.gauss(r) * [.5, .16, .02][sk]; } else { up = Math.min(e.y - 150, [330, 400, 430][sk] + K.gauss(r) * 40); const slot = sk === 2 ? [70, 320, 130, 260, 195, 100, 290][e.id % 7] : 195, V = Math.sqrt(2 * o.g * Math.max(60, up)); vx = (slot - e.x) / (V / o.g * 2) + K.gauss(r) * [.9, .3, .05][sk]; } const sp = K.clamp((up - 230) / 17, 3, 24); m.f = { vx: K.clamp((vx - (e.x - px) * .035) / .3, -18, 18), vy: -sp, n: 0, len: Math.max(2, Math.ceil(26 / sp)) + 1 }; }
    return i;
  },
};
