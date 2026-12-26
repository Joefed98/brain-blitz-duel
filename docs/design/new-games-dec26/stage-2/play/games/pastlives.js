/* Past Lives. Grab the five cells of this life. Take the last one and every life you've lived starts again beside you.
   A quick life leaves a short ghost, a messy one leaves a long one. Touching a ghost costs a shield and burns that ghost out. */
G.pastlives = {
  id: "pastlives", n: 5, name: "Past Lives", cat: "Retro", time: 75, hint: "Drag to run. Grab every cell. Don’t touch your past selves.",
  LV: [{ lives: 9, cells: 5, sp: 4.4, look: 70, shields: 4, wall: 2 }, { lives: 12, cells: 5, sp: 4.9, look: 34, shields: 3, wall: 3 }, { lives: 13, cells: 6, sp: 5.4, look: 0, shields: 3, wall: 4 }, { lives: 15, cells: 6, sp: 5.9, look: 0, shields: 3, wall: 4 }],
  RR: 14,
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], walls = [];
    let g = 0; while (walls.length < o.wall && g++ < 300) { const v = r() < .5, w = v ? 22 : 90 + r() * 50, h = v ? 90 + r() * 60 : 22, x = 50 + r() * (290 - w), y = 120 + r() * (540 - h); if (walls.every(q => x > q.x + q.w + 54 || q.x > x + w + 54 || y > q.y + q.h + 54 || q.y > y + h + 54)) walls.push({ x, y, w, h }); }
    const lives = []; for (let l = 0; l < o.lives; l++) { const c = []; g = 0; while (c.length < o.cells && g++ < 900) { const p = { x: 34 + r() * 322, y: 56 + r() * 690 }; if (this.inWall(walls, p, 26)) continue; if (c.every(q => K.dist(p, q) > 118 - g * .08)) c.push(p); } lives.push(c); }
    return { t: 0, level, o, walls, lives, li: 0, lt: 0, got: Array(o.cells).fill(false), count: 0, total: o.lives * o.cells, me: { x: 195, y: 420 }, vx: 0, vy: 0, tx: 195, ty: 420, path: [], ghosts: [], shields: o.shields, max: o.shields, inv: 60, ev: [], over: null, acted: false };
  },
  inWall: (ws, p, m) => ws.some(w => p.x > w.x - m && p.x < w.x + w.w + m && p.y > w.y - m && p.y < w.y + w.h + m),
  push(ws, p, m) { for (const w of ws) if (p.x > w.x - m && p.x < w.x + w.w + m && p.y > w.y - m && p.y < w.y + w.h + m) { const l = p.x - (w.x - m), r = w.x + w.w + m - p.x, t = p.y - (w.y - m), b = w.y + w.h + m - p.y, k = Math.min(l, r, t, b); if (k === l) p.x = w.x - m; else if (k === r) p.x = w.x + w.w + m; else if (k === t) p.y = w.y - m; else p.y = w.y + w.h + m; } },
  ghostAt: (g, t) => t < 0 || t >= g.path.length ? null : g.path[t],
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; const o = s.o, me = s.me;
    if (i.down) { s.acted = true; s.tx = K.clamp(s.tx + i.dx * 1.4, 14, 376); s.ty = K.clamp(s.ty + i.dy * 1.4, 34, 778); }
    const dx = s.tx - me.x, dy = s.ty - me.y, d = Math.hypot(dx, dy), m = Math.min(d, o.sp), px = me.x, py = me.y;
    if (d > 90) { s.tx = me.x + dx / d * 90; s.ty = me.y + dy / d * 90; }
    if (d > .01) { me.x += dx / d * m; me.y += dy / d * m; } this.push(s.walls, me, 13); s.vx = me.x - px; s.vy = me.y - py;
    s.path.push([me.x, me.y]); s.lt++; if (s.inv) s.inv--;
    const c = s.lives[s.li]; for (let k = 0; k < c.length; k++) if (!s.got[k] && Math.hypot(c[k].x - me.x, c[k].y - me.y) < 25) { s.got[k] = true; s.count++; s.ev.push(["cell", c[k].x, c[k].y, s.got.filter(Boolean).length]); }
    for (const g of s.ghosts) { if (g.dead) continue; const p = this.ghostAt(g, s.lt - 1); if (p && !s.inv && Math.hypot(p[0] - me.x, p[1] - me.y) < this.RR * 2 - 4) { g.dead = 1; s.shields--; s.inv = 50; s.ev.push(["hurt", me.x, me.y, g.n]); if (s.shields <= 0) { s.over = "loss"; s.cause = "ghost"; s.by = g.n; return; } } }
    if (s.got.every(Boolean)) {
      if (s.li === o.lives - 1) { s.over = "win"; s.cause = "clear"; s.ev.push(["win", me.x, me.y]); return; }
      s.ghosts.push({ n: s.li + 1, path: s.path }); s.path = []; s.li++; s.lt = 0; s.got = s.got.map(() => false); s.inv = Math.max(s.inv, 24); s.ev.push(["life", me.x, me.y, s.li]);
    }
    if (s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Cells", K.line(150, s.count, s.total), 150], ["Shields", s.over === "win" ? K.line(20, s.shields, s.max) : 0, 20], ["Speed", s.over === "win" ? K.speed(30, s.t / 60, 45, 75) : 0, 30]]; },
  bot(s, sk, r) {
    const P = [{ sp: .62, see: 6, hz: 10, rd: 16, safe: 26 }, { sp: .86, see: 16, hz: 26, rd: 6, safe: 32 }, { sp: 1, see: 46, hz: 60, rd: 3, safe: 30 }][sk], i = K.idle(); i.down = true; const me = s.me, c = s.lives[s.li], sp = s.o.sp * P.sp;
    const m = s.m || (s.m = {}); if (m.life !== s.li || (sk && s.t % 45 === 0)) { m.life = s.li; const left = c.map((_, k) => k).filter(k => !s.got[k]); let best = null, bd = 1e9; const go = (p, rem, ord, dd) => { if (dd >= bd) return; if (!rem.length) { bd = dd; best = ord; return; } for (const k of rem) go(c[k], rem.filter(z => z !== k), [...ord, k], dd + K.dist(p, c[k])); }; if (sk) go(me, left, [], 0); else { best = []; let p = me, rem = left; while (rem.length) { rem.sort((a, b) => K.dist(p, c[a]) - K.dist(p, c[b])); best.push(rem[0]); p = c[rem[0]]; rem = rem.slice(1); } } m.ord = best; }
    m.ord = m.ord.filter(k => !s.got[k]); const tg = c[m.ord[0]] || me;
    if (m.a === undefined || s.t % P.rd === 0) {
      let bs = 1e9, ba = 0, bf = 1; const base = Math.atan2(tg.y - me.y, tg.x - me.x);
      const run = (a, f, n1) => { const p = { x: me.x, y: me.y }; let c2 = 0; for (let q = 1; q <= P.hz + 40; q++) { let h = a, g2 = f; if (q > n1) { h = Math.atan2(tg.y - p.y, tg.x - p.x); g2 = 1; if (Math.hypot(tg.x - p.x, tg.y - p.y) < 22) return c2 + q; } p.x += Math.cos(h) * sp * g2; p.y += Math.sin(h) * sp * g2; const bx = p.x, by = p.y; p.x = K.clamp(p.x, 14, 376); p.y = K.clamp(p.y, 34, 778); this.push(s.walls, p, 13); if (Math.hypot(bx - p.x, by - p.y) > 2) c2 += .6; if (q > s.inv && q <= P.hz) for (const g of s.ghosts) if (!g.dead) { const gp = this.ghostAt(g, s.lt - 1 + Math.min(q, P.see)); if (gp && Math.hypot(gp[0] - p.x, gp[1] - p.y) < P.safe) c2 += 60 / (4 + q); } } return c2 + P.hz + 40 + Math.hypot(tg.x - p.x, tg.y - p.y) / sp; };
      for (let k = -8; k < 8; k++) for (const n1 of k === 0 ? [0] : sk === 2 ? [7, 16, 30, 48] : [10]) { const v = run(base + k * Math.PI / 8, 1, n1); if (v < bs) { bs = v; ba = base + k * Math.PI / 8; bf = 1; } }
      if (sk) for (const n1 of [6, 16]) { const v = run(base, .1, n1); if (v < bs) { bs = v; ba = base; bf = .1; } }
      m.f = bf; m.a = ba + K.gauss(r) * (sk === 0 ? .3 : .05);
    }
    if (m.lx !== undefined && Math.hypot(me.x - m.lx, me.y - m.ly) < sp * .4 && m.f === 1) m.stk = (m.stk || 0) + 1; else m.stk = 0; m.lx = me.x; m.ly = me.y; if (m.stk > 8) { m.det = 26; m.da = r() * 6.28; m.stk = 0; } if (m.det > 0) { m.det--; m.a = m.da; m.f = 1; }
    const st = sp * m.f, wx = me.x + Math.cos(m.a) * st, wy = me.y + Math.sin(m.a) * st; i.dx = (wx - s.tx) / 1.4; i.dy = (wy - s.ty) / 1.4; i.x = 195 + Math.cos(m.a) * 30; i.y = 640 + Math.sin(m.a) * 30; return i;
  },
};
