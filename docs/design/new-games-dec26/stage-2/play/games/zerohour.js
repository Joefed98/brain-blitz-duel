/* Zero Hour. Tap a rock to hit it with the shot in the breech: 9 hit by 5 leaves 4. Exactly zero blows up, and the blast takes
   the same number off every rock touching it. Go past zero and the rock turns over: 4 hit by 7 comes back as a 3. Tap the spare to swap. */
G.zerohour = {
  id: "zerohour", n: 13, name: "Zero Hour", cat: "Number", time: 75, hint: "Tap a rock to shoot it. Hit exactly zero.",
  CW: 78, RH: 76, LINE: 640,
  LV: [{ rows: 13, max: 7, sp: .19, cols: .62, shots: 5, lives: 4 }, { rows: 18, max: 9, sp: .235, cols: .7, shots: 7, lives: 3 }, { rows: 21, max: 12, sp: .275, cols: .76, shots: 8, lives: 3 }, { rows: 24, max: 15, sp: .31, cols: .82, shots: 9, lives: 3 }],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], rocks = []; let id = 1;
    for (let q = 0; q < o.rows; q++) { const n = K.clamp(Math.round(5 * o.cols + (r() - .5) * 1.8), 2, 5), cols = K.shuffle(r, [0, 1, 2, 3, 4]).slice(0, n), fam = K.ri(r, 1, o.shots); for (const c of cols) { let v = r() < .34 ? fam + (r() < .4 ? K.ri(r, 1, 3) : 0) : K.ri(r, 1, o.max); v = K.clamp(v, 1, o.max); rocks.push({ id: id++, c, q, v, sd: r() }); } }
    const shots = Array.from({ length: 400 }, () => K.ri(r, 1, o.shots)); for (let k = 2; k < 400; k++) if (shots[k] === shots[k - 1] && shots[k] === shots[k - 2]) shots[k] = shots[k] % o.shots + 1;
    return { t: 0, level, o, rocks, total: rocks.length, shots, si: 1, cur: shots[0], hold: K.ri(r, 1, o.shots), off: 4 * this.RH + 60, killed: 0, chained: 0, lives: o.lives, max: o.lives, wait: 0, boom: [], ev: [], over: null, acted: false, best: 0 };
  },
  pos(s, k) { return { x: 39 + k.c * this.CW, y: s.off - k.q * this.RH }; },
  at(s, x, y) { let b = null, bd = 46; for (const k of s.rocks) { const p = this.pos(s, k); if (p.y < 40) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = k; } } return b; },
  near: (a, b) => a !== b && Math.abs(a.c - b.c) + Math.abs(a.q - b.q) === 1,
  hit(s, k, n, chain) { k.v = Math.abs(k.v - n); const p = this.pos(s, k); if (k.v === 0) { k.dead = 1; s.killed++; if (chain) s.chained++; s.best = Math.max(s.best, chain + 1); s.ev.push(["zero", p.x, p.y, n, chain]); s.boom.push({ c: k.c, q: k.q, n, t: 8, chain }); } else s.ev.push([chain ? "nudge" : "hit", p.x, p.y, n, k.v]); },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; if (s.wait) s.wait--;
    if (!s.boom.length) s.off += s.o.sp; else s.off += s.o.sp * .4;
    if (i.tap && !s.wait) { s.acted = true; if (i.tap.y > 690 && i.tap.x > 250) { const c = s.cur; s.cur = s.hold; s.hold = c; s.wait = 6; s.ev.push(["swap", 320, 740]); } else { const k = this.at(s, i.tap.x, i.tap.y); if (k) { const p = this.pos(s, k), n = s.cur; s.ev.push(["shot", p.x, p.y, n]); this.hit(s, k, n, 0); s.cur = s.shots[s.si++]; s.wait = 9; } } }
    for (const b of s.boom) if (--b.t === 0) for (const k of s.rocks) if (!k.dead && this.near(k, b)) this.hit(s, k, b.n, b.chain + 1);
    s.boom = s.boom.filter(b => b.t > 0); s.rocks = s.rocks.filter(k => !k.dead);
    for (const k of s.rocks) if (this.pos(s, k).y > this.LINE) { k.dead = 1; s.lives--; s.ev.push(["land", this.pos(s, k).x, this.LINE, k.v]); if (s.lives <= 0) { s.over = "loss"; s.cause = "landed"; } }
    s.rocks = s.rocks.filter(k => !k.dead);
    if (!s.rocks.length && !s.boom.length && !s.over) { s.over = "win"; s.cause = "clear"; s.ev.push(["win", 195, 300]); }
    if (s.rocks.length && !s.over) { const low = Math.min(...s.rocks.map(k => k.q)), y = s.off - low * this.RH; if (y < 250) s.off += 1.6; }
    if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Rocks", K.line(130, s.killed, s.total), 130], ["Chains", K.line(50, s.chained, Math.floor(s.total * .4)), 50], ["Unhurt", s.over === "win" ? K.line(20, s.lives, s.max) : 0, 20]]; },
  tryShot(rocks, k0, n) { const rs = rocks.map(k => ({ c: k.c, q: k.q, v: k.v, r: k })), b = rs.find(k => k.r === k0); let kills = 0, q = [b]; b.v = Math.abs(b.v - n); if (b.v) return { kills: 0, rs }; b.dead = 1; kills = 1; while (q.length) { const e = q.shift(); for (const k of rs) if (!k.dead && this.near(k, e)) { k.v = Math.abs(k.v - n); if (!k.v) { k.dead = 1; kills++; q.push(k); } } } return { kills, rs: rs.filter(k => !k.dead) }; },
  bot(s, sk, r) {
    const P = [{ gap: 66 }, { gap: 40 }, { gap: 25 }][sk], m = s.m || (s.m = { w: 30 }), i = K.idle(); if (m.w-- > 0 || s.boom.length) return i; const vis = s.rocks.filter(k => this.pos(s, k).y > 44); if (!vis.length) return i;
    m.w = P.gap + Math.round(K.gauss(r) * P.gap * .3); const danger = k => Math.max(0, this.pos(s, k).y - 380) / 60;
    if (sk === 0) { const e = r() < .6 ? vis.find(k => k.v === s.cur) : null, k = e || vis.slice().sort((a, b) => this.pos(s, b).y - this.pos(s, a).y)[0], p = this.pos(s, k); i.tap = { x: p.x, y: p.y }; return i; }
    const next = [s.shots[s.si], s.shots[s.si + 1]]; let best = null, bs = -1e9;
    for (const sw of [0, 1]) { const n = sw ? s.hold : s.cur, other = sw ? s.cur : s.hold; for (const k of vis) { const a = this.tryShot(vis, k, n); let v = a.kills * 10 + (a.kills ? danger(k) * 4 : danger(k) * 1.2); if (a.kills > 1) v += a.kills * 5; const f = sk === 2 ? [next[0], other, next[1]] : [next[0]]; let b2 = 0; for (const n2 of f) for (const k2 of a.rs) { const w = k2.v === n2 ? (sk === 2 ? this.tryShot(a.rs, k2, n2).kills * 7 : 6) : 0; if (w > b2) b2 = w; } v += b2 - (sw ? 2 : 0) + r() * (sk === 1 ? 6 : 1); if (v > bs) { bs = v; best = { sw, k }; } } }
    if (best.sw && !m.sw) { m.sw = 1; m.w = 8; i.tap = { x: 320, y: 740 }; return i; } m.sw = 0; const p = this.pos(s, best.k); i.tap = { x: p.x, y: p.y }; return i;
  },
};
