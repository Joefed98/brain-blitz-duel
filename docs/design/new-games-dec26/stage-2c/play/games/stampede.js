/* Stampede. A squad runs at gates. The trick that makes it a game: the squad splits, and each gate works only on the ones who go
   through it. +20 gives you twenty however few go through; x3 is worth more the more go through. So send one man to the plus and
   the rest to the times. Drag to steer. Thumb down: a tight pack. Thumb up: they fan out and sweep up everyone waiting on the
   road. Three walls: each one costs you men, and whoever is left runs on. */
G.stampede = {
  id: "stampede", n: 14, name: "Stampede", cat: "Number", time: 75,
  HALF: 150, EDGE: 142, STOP: 70,
  LV: [
    { rows: [5, 6, 6], sp: 3.0, k: [2, 2, 2], show: 1, trap: .45, move: 0, narrow: 0 },
    { rows: [6, 6, 7], sp: 3.4, k: [2, 2, 3], show: 1, trap: .65, move: 0, narrow: .25 },
    { rows: [6, 7, 8], sp: 3.75, k: [2, 3, 3], show: 0, trap: .8, move: .2, narrow: .4 },
    { rows: [7, 7, 8], sp: 4.1, k: [2, 3, 3, 4], show: 0, trap: .95, move: .4, narrow: .5 },
  ],
  op(g, m) { if (!m) return 0; return g.k === "+" ? m + g.v : g.k === "x" ? m * g.v : g.k === "-" ? Math.max(0, m - g.v) : Math.ceil(m / g.v); },
  pack: n => Math.min(56, 9 + 5.2 * Math.sqrt(n)),
  wide(n, f) { const R = this.pack(n); return K.lerp(R, Math.min(136, R * 2.4 + 22), f); },
  slot(k, n, f) { const R = this.pack(n), q = Math.sqrt((k + .5) / n), a = k * 2.39996; return [Math.cos(a) * q * this.wide(n, f), Math.sin(a) * q * K.lerp(R * .82, R * .36, f)]; },
  mx(s, k, x, f) { return K.clamp(x + this.slot(k, s.n, f)[0], -this.HALF, this.HALF); },
  left(s, x, f, cut) { let m = 0; for (let k = 0; k < s.n; k++) if (this.mx(s, k, x, f) < cut) m++; return m; },
  best(s, row) { let b = 0, at = null; const cut = this.cut(row, s.t), xs = Array.from({ length: s.n }, (_, k) => this.slot(k, s.n, 0)[0]).sort((a, b) => a - b); for (let x = -this.EDGE; x <= this.EDGE; x += 2) { let lo = 0, hi = xs.length; const c = cut <= -this.HALF ? -1e9 : cut - x; while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m] < c) lo = m + 1; else hi = m; } const v = this.op(row.a, lo) + this.op(row.b, s.n - lo); if (v > b) { b = v; at = { x, m: lo, n: 1, x0: x }; } else if (v === b && at && at.x0 + 2 * at.n === x) { at.n++; at.x = (at.x0 + x) / 2; } } return { v: Math.min(999, b), at }; },
  cut: (row, t) => row.cut + (row.amp ? Math.sin(t * .03 + row.ph) * row.amp : 0),
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], rows = [], round = v => v < 12 ? Math.max(2, Math.round(v)) : v < 60 ? Math.round(v / 2) * 2 : v < 200 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10; let n = 5, z = 460, pk = "";
    const aim = [70, 260, 780];
    o.rows.forEach((cnt, leg) => {
      const n0 = n, grow = Math.pow(aim[leg] / n0, 1 / cnt);
      for (let q = 0; q < cnt; q++) {
        const want = n0 * Math.pow(grow, q); let kd = K.pick(r, ["px", "px", "pp", "xm", "px", "xd"]); if (q === 0) kd = leg ? "px" : "pp"; else if (n > want * 1.35) kd = K.pick(r, ["md", "md", "pp"]); if (kd === pk && kd !== "px") kd = kd === "md" ? "pp" : "px"; pk = kd;
        const k = n > want * 1.1 ? 2 : K.pick(r, o.k); let a, b;
        if (kd === "px") { a = { k: "+", v: round(n * (k - 1) * (.5 + r() * .8)) }; b = { k: "x", v: k }; } if (kd === "pp") { a = { k: "+", v: round(4 + n * (.15 + r() * .3)) }; b = { k: "+", v: round(4 + n * (.15 + r() * .3)) }; if (a.v === b.v) b.v += 3; }
        if (kd === "xm") { a = { k: "x", v: k }; b = { k: "-", v: round(n * (.3 + r() * .5)) }; } if (kd === "md") { a = { k: "-", v: round(n * (.3 + r() * .5)) }; b = { k: "/", v: 2 }; } if (kd === "xd") { a = { k: "x", v: 2 }; b = { k: "/", v: 2 }; }
        if (r() < .5) [a, b] = [b, a]; const thin = r() < o.narrow, side = r() < .5 ? -1 : 1, row = { t: "gate", z, a, b, cut: thin ? side * (50 + r() * 25) : (r() - .5) * 70, amp: r() < o.move ? 26 : 0, ph: r() * 6.28 }; rows.push(row);
        n = this.best({ n, t: 0 }, { ...row, amp: 0 }).v; z += 150;
        const c = 5 + K.ri(r, 0, 3), v = Math.max(1, Math.round(n * .025)), w = r() * 6.28; for (let e = 0; e < c; e++) rows.push({ t: "man", z: z + e * 17, x: K.clamp(Math.sin(w + e * .55) * 100 + (r() - .5) * 60, -138, 138), v }); n = Math.min(999, n + Math.round(c * v * .7)); z += c * 17 + 70;
        if (leg + q > 0 && r() < o.trap) { const sd = r() < .5 ? -1 : 1; if (r() < .5) rows.push({ t: "mob", z, e: Math.max(2, Math.round(n * (.2 + r() * .2))), w: 64 + r() * 30, x: sd * (50 + r() * 50), amp: r() < .5 ? 40 : 0, ph: r() * 6.28 }); else rows.push({ t: "saw", z, w: 78 + r() * 26, x: sd * (30 + r() * 60), amp: 40 + r() * 36, ph: r() * 6.28 }); z += 170; } else z += 20;
      }
      const need = Math.round(n * .85 / 5) * 5, eat = leg === 2 ? 1 : .72; rows.push({ t: "wall", z: z + 60, need, eat, leg }); n = Math.max(6, Math.round(n - need * eat)); z += 330;
    });
    return { t: 0, level, o, rows, ri: 0, z: 0, n: 5, x: 0, f: 0, sp: o.sp, walls: [0, 0, 0], gsum: 0, gates: rows.filter(q => q.t === "gate").length, traps: rows.filter(q => q.t === "saw" || q.t === "mob").length, safe: 0, last: null, ev: [], over: null, top: 5, climb: 0, wi: 0 };
  },
  at: (q, t) => q.x + (q.amp ? Math.sin(t * .034 + q.ph) * q.amp : 0),
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++;
    if (i.down) s.x = K.clamp(s.x + K.clamp(i.dx * 1.15, -12, 12), -this.EDGE, this.EDGE); s.f = K.clamp(s.f + (i.down ? -.1 : .1), 0, 1);
    if (s.climb) { if (++s.climb > this.STOP) { const w = s.at; s.climb = 0; s.wi++; if (w.leg === 2) { s.over = w.ok ? "win" : "loss"; s.cause = w.ok ? "wall" : "short"; return; } s.n = w.ok ? Math.max(5, Math.round(s.n - w.need * w.eat)) : 5; } else return; }
    s.z += s.sp;
    while (s.ri < s.rows.length && s.rows[s.ri].z <= s.z) {
      const q = s.rows[s.ri++];
      if (q.t === "gate") { const cut = this.cut(q, s.t), m = this.left(s, s.x, s.f, cut), b = this.best(s, q).v, was = s.n, v = Math.min(999, this.op(q.a, m) + this.op(q.b, s.n - m)), k = b ? v / b : 0; s.n = v; s.gsum += K.clamp(k * 2.6 - 1.6, 0, 1); s.last = { at: s.t, m, was, v, b, k }; s.ev.push([v >= was ? k > .96 ? "big" : "eat" : "shrink", 195 + s.x, 560, v - was]); }
      else if (q.t === "man") { if (Math.abs(q.x - s.x) < this.wide(s.n, s.f) + 9) { s.n = Math.min(999, s.n + q.v); q.got = 1; s.ev.push(["cell", 195 + q.x, 575, q.v]); } }
      else if (q.t === "wall") { q.ok = s.n >= q.need; s.walls[q.leg] = Math.min(1, s.n / q.need); s.at = q; s.climb = 1; q.sent = s.n; s.ev.push([q.ok ? "win" : "bust", 195, 330]); return; }
      else { let lost = 0; const X = this.at(q, s.t); for (let k = 0; k < s.n; k++) if (Math.abs(this.mx(s, k, s.x, s.f) - X) < q.w / 2) { lost++; if (q.t === "mob") { lost = Math.min(q.e, s.n); break; } } s.n -= lost; if (!lost) { s.safe++; s.ev.push(["pass", 195 + s.x, 560]); } else s.ev.push(["hurt", 195 + s.x, 560, lost]); s.lost = { at: s.t, n: lost }; }
      s.top = Math.max(s.top, s.n); if (s.n <= 0) { s.n = 5; s.wiped = s.t; }
    }
  },
  score(s) { return [["Gates", K.line(100, s.gsum, s.gates), 100], ["Walls", K.line(70, s.walls[0] + s.walls[1] + s.walls[2], 3), 70], ["Traps dodged", K.line(30, s.safe, s.traps), 30]]; },
  bot(s, sk, r) {
    const i = K.idle(), m = s.m || (s.m = { id: -1 }); i.x = 195 + s.x; i.y = 690; i.down = true; if (s.climb) return i; let j = s.ri; while (s.rows[j] && s.rows[j].t === "man") j++; const q = s.rows[j], men = s.rows.slice(s.ri, j).filter(e => e.z - s.z < 190); let X = s.x, F = 0;
    if (!q) return i; const eta = (q.z - s.z) / s.sp;
    if (m.id !== j) { m.id = j; m.j = K.gauss(r) * [26, 13, 1.2][sk]; m.wait = [24, 12, 4][sk]; m.wrong = r() < [.27, .1, 0][sk]; m.b = null; }
    if (men.length && (sk || r() < .3) && eta > [0, 46, 34][sk]) { const xs = men.slice(0, 5); X = xs.reduce((a, e) => a + e.x, 0) / xs.length; F = sk ? 1 : 0; if (sk && Math.abs(X - s.x) > this.wide(s.n, 1) * .5) F = 0; }
    else if (m.wait-- > 0) return i;
    else if (q.t === "gate") { const cut = this.cut(q, s.t + eta);
      if (sk === 2) { if (!m.b || m.n !== s.n || q.amp && s.t % 5 === 0) { m.b = this.best({ n: s.n, t: s.t + eta }, q).at || { x: 0 }; m.n = s.n; } X = m.b.x; }
      else { let L = this.op(q.a, s.n) >= this.op(q.b, s.n); if (m.wrong) L = !L; const R = this.pack(s.n) + 6, k = sk === 1 && !m.wrong ? .74 : 1; X = (L ? cut - R * (q.b.k === "+" ? k : 1) : cut + R * (q.a.k === "+" ? k : 1)) + m.j; } }
    else if (q.t !== "wall") { const bx = this.at(q, s.t + eta * [0, .7, 1][sk]), R = this.pack(s.n) + q.w / 2 + 6, a = bx - R, b = bx + R; X = Math.abs(a - s.x) < Math.abs(b - s.x) ? a : b; if (Math.abs(X) > this.EDGE + 6) X = X === a ? b : a; X = K.clamp(X, -this.EDGE, this.EDGE) + m.j; }
    const v = [4, 7, 10][sk], d = X - s.x; i.down = !F; if (Math.abs(d) >= .5) i.dx = K.clamp(d * .4, -v, v) / 1.15; return i;
  },
};
