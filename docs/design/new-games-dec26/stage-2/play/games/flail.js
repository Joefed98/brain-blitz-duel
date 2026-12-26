/* Flail. Drag anywhere: the ship moves as the thumb moves. A heavy ball follows on a chain. Only a fast ball breaks things. */
G.flail = {
  id: "flail", n: 32, name: "Flail", cat: "Retro", time: 75, hint: "Drag to move. Swing the ball into them.",
  L: 96, BR: 17, SR: 13, KILL: 3.2, HOT: 8.4,
  LV: [{ sp: .66, n: .75, hot: 8, shields: 5 }, { sp: .86, n: .9, hot: 9.5, shields: 4 }, { sp: 1, n: 1.05, hot: 10.5, shields: 4 }, { sp: 1.15, n: 1.2, hot: 11.5, shields: 3 }],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], waves = [];
    const mix = [["d", 5], ["d", 6, "a", 1], ["d", 5, "m", 2, "a", 2], ["t", 4, "d", 4, "a", 1], ["d", 8, "m", 2, "a", 2], ["B", 1, "d", 5, "t", 2]];
    mix.forEach((m, wi) => {
      const w = [];
      for (let i = 0; i < m.length; i += 2) {
        const c = m[i] === "B" ? 1 : m[i] === "m" ? m[i + 1] : Math.max(1, Math.round(m[i + 1] * o.n));
        const side = K.ri(r, 0, 3);
        for (let k = 0; k < c; k++) {
          const s = m[i] === "d" ? (side + (k > c / 2 ? 2 : 0)) % 4 : K.ri(r, 0, 3), p = .15 + .7 * r();
          const e = { k: m[i], at: 20 + k * (m[i] === "d" ? 14 : 60) + (m[i] === "a" ? 60 : 0), x: s === 0 ? p * 390 : s === 1 ? 410 : s === 2 ? p * 390 : -20, y: s === 0 ? -20 : s === 1 ? 60 + p * 640 : s === 2 ? 812 : 60 + p * 640, a: r() * 6.28 };
          if (e.k === "m") { e.x = 60 + r() * 270; e.y = 130 + r() * 500; e.at = 0; }
          if (e.k === "B") { e.x = 195; e.y = -60; e.at = 30; }
          w.push(e);
        }
      }
      waves.push(w);
    });
    const total = waves.flat().filter(e => e.k !== "m").length;
    return { t: 0, level, o, waves, wi: -1, wt: 0, total, killed: 0, shields: o.shields, max: o.shields, inv: 0, ship: { x: 195, y: 500, vx: 0, vy: 0 }, tx: 195, ty: 500, ball: { x: 195, y: 590, vx: 0, vy: 0 }, en: [], q: [], ev: [], over: null, trail: [], acted: false, best: 0, combo: 0, ct: 0 };
  },
  R: { d: 13, a: 21, t: 13, m: 14, B: 46 },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; const o = s.o;
    if (i.down) { s.acted = true; s.tx = K.clamp(s.tx + i.dx * 1.35, 16, 374); s.ty = K.clamp(s.ty + i.dy * 1.35, 30, 776); }
    const sh = s.ship, b = s.ball; let dx = s.tx - sh.x, dy = s.ty - sh.y, d = Math.hypot(dx, dy), m = Math.min(d, 11.5);
    if (d > 0) { sh.vx = dx / d * m; sh.vy = dy / d * m; } else sh.vx = sh.vy = 0;
    sh.x += sh.vx; sh.y += sh.vy;
    b.vx *= .994; b.vy *= .994; b.x += b.vx; b.y += b.vy;
    
    dx = b.x - sh.x; dy = b.y - sh.y; d = Math.hypot(dx, dy) || 1;
    if (d > this.L) { const nx = dx / d, ny = dy / d, rv = (b.vx - sh.vx) * nx + (b.vy - sh.vy) * ny; b.x = sh.x + nx * this.L; b.y = sh.y + ny * this.L; if (rv > 0) { b.vx -= rv * nx; b.vy -= rv * ny; } }
    let bs = Math.hypot(b.vx, b.vy); if (bs > 19) { b.vx *= 19 / bs; b.vy *= 19 / bs; bs = 19; } s.bs = bs;
    s.trail.push([b.x, b.y, bs]); if (s.trail.length > 16) s.trail.shift();
    if (s.inv > 0) s.inv--; if (s.ct > 0 && --s.ct === 0) s.combo = 0;
    if (!s.q.length && (!s.en.some(e => e.k !== "m") || (s.wi >= 0 && s.wt > 560 && s.wi < s.waves.length - 1))) { s.wi++; s.wt = 0; if (s.wi >= s.waves.length) { s.over = "win"; s.cause = "clear"; s.ev.push(["win", b.x, b.y]); return; } s.en = s.en.filter(e => !e.dead); s.q = s.waves[s.wi].slice(); s.ev.push(["wave", 195, 300, s.wi]); }
    s.wt++;
    s.q = s.q.filter(e => { if (e.at <= s.wt) { s.en.push({ ...e, vx: 0, vy: 0, hp: e.k === "B" ? 5 : 1, st: 0, hit: 0 }); return false; } return true; });
    const hurt = (why) => { if (s.inv || s.over) return; s.shields--; s.inv = 80; s.ev.push(["hurt", sh.x, sh.y, why]); if (s.shields <= 0) { s.over = "loss"; s.cause = why; } };
    const kill = (e) => { if (e.dead) return; e.dead = 1; if (e.k !== "m") { s.killed++; s.combo++; s.ct = 40; if (s.combo === 4) { s.big = (s.big || 0) + 1; s.ev.push(["big", e.x, e.y]); } s.best = Math.max(s.best, s.combo); } s.ev.push(["kill", e.x, e.y, e.k, b.vx, b.vy]); if (e.k === "m") { for (const q of s.en) if (!q.dead && K.dist(q, e) < 92) { if (q.k === "B") { q.hp--; q.hit = 14; if (q.hp <= 0) kill(q); } else kill(q); } if (K.dist(sh, e) < 62) hurt("mine"); } };
    for (const e of s.en) {
      if (e.dead) continue; const rr = this.R[e.k], ax = sh.x - e.x, ay = sh.y - e.y, ad = Math.hypot(ax, ay) || 1;
      if (e.k === "d") { const sp = 1.5 * o.sp; e.vx = e.vx * .94 + ax / ad * sp * .06 * 1; e.vy = e.vy * .94 + ay / ad * sp * .06; for (const q of s.en) if (q !== e && !q.dead && q.k === "d") { const qx = e.x - q.x, qy = e.y - q.y, qd = Math.hypot(qx, qy); if (qd < 30 && qd > 0) { e.vx += qx / qd * .05; e.vy += qy / qd * .05; } } }
      if (e.k === "a") { const sp = .95 * o.sp; e.vx = e.vx * .97 + ax / ad * sp * .03; e.vy = e.vy * .97 + ay / ad * sp * .03; }
      if (e.k === "B") { const sp = .7 * o.sp; e.vx = e.vx * .97 + ax / ad * sp * .03; e.vy = e.vy * .97 + ay / ad * sp * .03; }
      if (e.k === "t") { e.st++; const c = e.st % 150; if (c < 90) { const tx = K.clamp(e.x, 40, 350), ty = K.clamp(e.y, 60, 740); e.vx = (tx - e.x) * .05; e.vy = (ty - e.y) * .05; if (c > 45) { if (c < 82) e.aim = Math.atan2(ay, ax); } else e.aim = null; } else { if (c === 90) { e.vx = Math.cos(e.aim || 0) * 7.5 * o.sp; e.vy = Math.sin(e.aim || 0) * 7.5 * o.sp; } if (c > 125) { e.vx *= .9; e.vy *= .9; } } }
      e.x += e.vx; e.y += e.vy; if (e.hit) e.hit--;
      const bd = Math.hypot(b.x - e.x, b.y - e.y);
      if (bd < rr + this.BR) {
        const need = e.k === "a" || e.k === "B" ? o.hot : e.k === "m" ? 1.5 : this.KILL, nx = (b.x - e.x) / (bd || 1), ny = (b.y - e.y) / (bd || 1);
        if (bs >= need && !e.hit) {
          if (e.k === "B") { e.hp--; e.hit = 16; s.ev.push(["clang", b.x, b.y, 1]); const v = b.vx * nx + b.vy * ny; if (v < 0) { b.vx -= 1.7 * v * nx; b.vy -= 1.7 * v * ny; } e.vx -= nx * 3; e.vy -= ny * 3; if (e.hp <= 0) kill(e); }
          else { const f = e.k === "a" ? .8 : .97; b.vx *= f; b.vy *= f; kill(e); }
        } else if (!e.hit) { const v = b.vx * nx + b.vy * ny; if (v < 0) { b.vx -= 1.6 * v * nx; b.vy -= 1.6 * v * ny; if (v < -2) s.ev.push(["clang", b.x, b.y, 0]); } b.x = e.x + nx * (rr + this.BR + .5); b.y = e.y + ny * (rr + this.BR + .5); e.vx -= nx * .8; e.vy -= ny * .8; }
      }
      if (!e.dead && e.k !== "m" && Math.hypot(sh.x - e.x, sh.y - e.y) < rr + this.SR - 3) { hurt("touch"); e.vx = -ax / ad * 5; e.vy = -ay / ad * 5; }
      if (!e.dead && e.k === "m" && Math.hypot(sh.x - e.x, sh.y - e.y) < rr + this.SR - 3) kill(e);
    }
    if (Math.hypot(sh.x - b.x, sh.y - b.y) < this.BR + this.SR - 8 && Math.hypot(b.vx - sh.vx, b.vy - sh.vy) > 8 && s.t > 60) { if (s.level === "easy") s.ev.push(["clang", sh.x, sh.y, 0]); else hurt("ball"); };
    s.en = s.en.filter(e => !e.dead);
    if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Wrecked", K.line(130, s.killed, s.total), 130], ["Big swings", K.line(30, s.big || 0, 6), 30], ["Shields", s.over === "win" ? K.line(20, s.shields, s.max) : 0, 20], ["Speed", s.over === "win" ? K.speed(20, s.t / 60, 52, 75) : 0, 20]]; },
  bot(s, sk, r) {
    const m = s.m || (s.m = { a: 0, cx: 195, cy: 420, w: 1 }), sh = s.ship, i = K.idle(); i.down = true;
    const P = [{ c: 3.2, w: .10, sp: 1.6, rd: 40, keep: .2 }, { c: 11, w: .145, sp: 2.6, rd: 14, keep: .8 }, { c: 19, w: .172, sp: 3.6, rd: 5, keep: 1 }, { c: 17, w: .165, sp: 0, rd: 5, keep: 0 }][sk];
    if (!m.t || s.t - m.t > P.rd) { m.t = s.t; let best = null, bd = 1e9; for (const e of s.en) { if (e.k === "m") continue; const d = K.dist(e, sh) + (e.k === "a" ? 30 : 0); if (d < bd) { bd = d; best = e; } } m.e = best; }
    let mx = 0, my = 0; const e = m.e;
    if (e && !e.dead) { const dx = e.x - m.cx, dy = e.y - m.cy, d = Math.hypot(dx, dy) || 1, want = 92; const f = K.clamp((d - want) / 30, -1, 1) * P.sp; mx = dx / d * f; my = dy / d * f; }
    for (const q of s.en) { const dx = m.cx - q.x, dy = m.cy - q.y, d = Math.hypot(dx, dy) || 1; if (d < 78) { mx += dx / d * P.sp * P.keep * (78 - d) / 40; my += dy / d * P.sp * P.keep * (78 - d) / 40; } }
    mx += (195 - m.cx) * .004 * P.sp; my += (400 - m.cy) * .004 * P.sp;
    m.cx = K.clamp(m.cx + mx, 70, 320); m.cy = K.clamp(m.cy + my, 90, 710); m.a += P.w * (sk === 0 ? .6 + .8 * r() : 1);
    const ph = Math.atan2(s.ball.y - sh.y, s.ball.x - sh.x), pa = sk === 0 ? m.a : ph + (sk === 2 ? 1.25 : 1.0) + K.gauss(r) * (sk === 2 ? .05 : .35), wx = m.cx + Math.cos(pa) * P.c + K.gauss(r) * (sk === 0 ? 3 : 1), wy = m.cy + Math.sin(pa) * P.c + K.gauss(r) * (sk === 0 ? 3 : 1);
    i.dx = (wx - s.tx) / 1.35; i.dy = (wy - s.ty) / 1.35; i.x = 195 + (wx - 195) * .5; i.y = 640; return i;
  },
};
