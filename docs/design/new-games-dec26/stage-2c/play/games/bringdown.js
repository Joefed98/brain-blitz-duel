/* Bring It Down. You see the block from above. Swipe a tower and it falls the way you swiped. Whatever it hits does not fall: it
   rocks, and you have a second or so to send it on in any direction you like before it settles. Swipe while it is leaning your
   way and it reaches further. Keep the chain alive and one charge takes the whole block. Let it die and it costs another. */
G.bringdown = {
  id: "bringdown", n: 19, name: "Bring It Down", cat: "Strategy", time: 75,
  HALF: 17, PICK: 62, FALL: 40, REACH: 1.28,
  LV: [
    { blocks: [4, 5, 6, 7, 8], win: 156, homes: 0, steel: 0, charges: 4, T: 78 },
    { blocks: [6, 7, 9, 10, 11], win: 122, homes: 1, steel: 0, charges: 3, T: 70 },
    { blocks: [7, 9, 10, 12, 12], win: 108, homes: 2, steel: 1, charges: 3, T: 64 },
    { blocks: [8, 10, 11, 12, 13], win: 96, homes: 2, steel: 2, charges: 3, T: 58 },
  ],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], blocks = o.blocks.map((n, bi) => {
      for (let tries = 0; tries < 400; tries++) {
        const T = [], H = [], ok = (x, y, d) => x > 42 && x < 348 && y > 112 && y < 690 && T.every(q => Math.hypot(q.x - x, q.y - y) > d); let x = 80 + r() * 230, y = r() < .5 ? 640 - r() * 60 : 140 + r() * 60, dead = false; T.push({ x, y, h: 104 + r() * 60 });
        for (let k = 1; k < n && !dead; k++) { const p = T[k - 1]; let put = null; for (let q = 0; q < 60 && !put; q++) { const a = r() * 6.28, d = 62 + r() * (p.h * .93 - 62), nx = p.x + Math.cos(a) * d, ny = p.y + Math.sin(a) * d; if (ok(nx, ny, 58) && T.slice(0, k - 1).every(z => !this.strip(p, a, p.h, z))) put = { x: nx, y: ny, h: 92 + r() * 76 }; } if (put) T.push(put); else dead = true; }
        if (dead) continue; const path = T.map((_, k) => k);
        for (let q = 0; q < 200 && H.length < (bi ? o.homes : 0); q++) { const hx = 50 + r() * 290, hy = 130 + r() * 540; if (T.every(z => Math.hypot(z.x - hx, z.y - hy) > 56) && H.every(z => Math.hypot(z.x - hx, z.y - hy) > 80) && T.every((z, k) => !T[k + 1] || !this.strip(z, Math.atan2(T[k + 1].y - z.y, T[k + 1].x - z.x), z.h * 1.28, { x: hx, y: hy }))) H.push({ x: hx, y: hy, home: 1, h: 34 }); }
        for (let q = 0; q < o.steel && bi; q++) { const k = 2 + Math.floor(r() * (n - 3)); T[k].steel = 1; }
        return { T: T.map((q, id) => ({ ...q, id, st: "up", a: 0, k: 0, tm: 0 })), H, path };
      }
    });
    return { t: 0, level, o, blocks, bi: 0, total: o.blocks.reduce((a, b) => a + b, 0), down: 0, charges: o.charges, used: 0, neat: 0, homes: 0, homeN: blocks.reduce((a, b) => a + b.H.length, 0), chain: 0, best: 0, wait: 0, grab: null, idle: 0, ev: [], over: null, dust: [], hint: null };
  },
  /* is q hit by a tower at p of length h falling along a? */
  strip(p, a, h, q) { const dx = q.x - p.x, dy = q.y - p.y, u = dx * Math.cos(a) + dy * Math.sin(a), v = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); return u > 20 && u < h + 13 && v < 27; },
  /* how far a finger is from the tower as it is drawn, foot to roof */
  off(q, g) { const f = q.h / (620 - q.h), ax = (q.x - 195) * f, ay = (q.y - 400) * f, L = Math.max(1, ax * ax + ay * ay), u = K.clamp(((g.x - q.x) * ax + (g.y - q.y) * ay) / L, 0, 1); return Math.hypot(q.x + ax * u - g.x, q.y + ay * u - g.y); },
  B: s => s.blocks[Math.min(s.bi, s.blocks.length - 1)],
  /* a rocking tower leans round in a circle, so every direction comes up once a turn */
  lean: (s, q) => q.ra + q.tm / s.o.T * 6.283 * (q.id % 2 ? 1 : -1),
  with(s, q, a) { return Math.cos(K.angDiff(this.lean(s, q), a)) > .72; },
  topple(s, q, a, far) { q.st = "fall"; q.a = a; q.tm = 0; q.len = q.h * (far ? this.REACH : 1); q.far = far; q.hits = []; s.chain++; s.best = Math.max(s.best, s.chain); s.down++; s.ev.push([far ? "big" : "nudge", q.x, q.y, s.chain]); },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; const o = s.o, B = this.B(s);
    if (s.wait) { if (--s.wait === 0) { s.bi++; s.chain = 0; s.used = 0; s.charges = o.charges; if (s.bi >= s.blocks.length) { s.over = s.down === s.total ? "win" : "loss"; s.cause = s.over === "win" ? "clear" : "left"; } else s.ev.push(["wave", 195, 300, s.bi]); } return; }
    if (i.down && !s.grab) { s.grab = { x: i.x, y: i.y, t: 0, done: false }; } if (!i.down) s.grab = null;
    if (s.grab) { const g = s.grab; g.t++; const dx = i.x - g.x, dy = i.y - g.y, d = Math.hypot(dx, dy); if (!g.done && d > 22) {
      const up = B.T.filter(q => q.st === "rock" || q.st === "up"), near = (l, R) => l.map(q => [this.off(q, g), q]).filter(q => q[0] < R).sort((a, b) => a[0] - b[0])[0]; const a = Math.atan2(dy, dx); let p = near(up.filter(q => q.st === "rock"), this.PICK), live = B.T.some(q => q.st === "rock" || q.st === "fall");
      if (p) { const q = p[1], w = this.with(s, q, a); if (q.steel && !w) s.ev.push(["clang", q.x, q.y]); else this.topple(s, q, a, w); g.done = true; }
      else { p = near(up, 40); if (p && s.charges > 0 && !live) { s.charges--; s.used++; s.chain = 0; s.ev.push(["bomb", p[1].x, p[1].y]); this.topple(s, p[1], a, false); g.done = true; } else if (p && live) { s.ev.push(["no", p[1].x, p[1].y]); g.done = true; } }
    } else if (!g.done && g.t > 26) { g.x = K.lerp(g.x, i.x, .5); g.y = K.lerp(g.y, i.y, .5); } if (g.done && d > 20 && g.t > 8) { s.grab = { x: i.x, y: i.y, t: 0, done: false }; } }
    for (const q of B.T) {
      q.tm++;
      if (q.st === "fall") { const f = Math.min(1, q.tm / this.FALL); q.phi = 1.571 * f * f; const reach = Math.sin(q.phi) * q.len; for (const e of B.T.concat(B.H)) { if (e === q || q.hits.includes(e) || !this.strip(q, q.a, q.len, e)) continue; const d = Math.hypot(e.x - q.x, e.y - q.y), at = d * d + e.h * e.h < q.len * q.len ? Math.atan2(d, e.h) : Math.asin(Math.min(1, d / (q.len + 13))); if (q.phi >= at - .02) { q.hits.push(e); if (e.home) { if (!e.hit) { e.hit = 1; s.homes++; s.ev.push(["dome", e.x, e.y]); } } else if (e.st === "up" || e.st === "rock") { { const was = e.st; e.st = "rock"; e.tm = 0; e.ra = was === "rock" ? e.ra : q.a; s.ev.push(["hit", e.x, e.y]); } } } } if (f >= 1) { q.st = "down"; q.tm = 0; s.ev.push(["land", q.x + Math.cos(q.a) * q.len * .7, q.y + Math.sin(q.a) * q.len * .7, q.a]); } }
      else if (q.st === "rock") { const last = B.T.every(e => e === q || e.st === "down"); if (last && q.tm > 66) { this.topple(s, q, q.ra, true); } else if (!last && q.tm > o.win) { q.st = "up"; q.crack = 1; s.ev.push(["settle", q.x, q.y]); } }
    }
    const busy = B.T.some(q => q.st === "rock" || q.st === "fall"), clear = B.T.every(q => q.st === "down"); if (!busy) s.chain = 0;
    if (clear || (!busy && s.charges <= 0)) { if (clear) { s.neat += s.used === 1 ? 1 : s.used === 2 ? .3 : 0; s.ev.push(["win", 195, 396]); } s.wait = 58; s.grab = null; }
    if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { const n = s.blocks.length, seen = s.over || s.bi; return [["Towers", K.line(110, s.down, s.total), 110], ["One charge", K.line(50, s.neat, n), 50], ["Homes safe", s.homeN ? s.down > s.total * .6 ? Math.max(0, 20 - s.homes * 5) : 0 : s.over === "win" ? 20 : 0, 20], ["Speed", s.over === "win" ? K.speed(20, s.t / 60, [42, 52, 56, 60][K.lv(s.level)], 75) : 0, 20]]; },
  bot(s, sk, r) {
    const i = K.idle(), m = s.m || (s.m = { w: 0, sw: null }); if (s.wait) { m.plan = null; return i; } const B = this.B(s);
    if (m.sw) { const q = m.sw; q.n++; i.down = true; i.x = q.x + Math.cos(q.a) * q.n * 9; i.y = q.y + Math.sin(q.a) * q.n * 9; i.dx = Math.cos(q.a) * 9; i.dy = Math.sin(q.a) * 9; if (q.n > 4) { m.sw = null; m.w = [16, 8, 2][sk]; } return i; }
    if (m.w-- > 0) return i; const rock = B.T.filter(q => q.st === "rock"), fall = B.T.some(q => q.st === "fall"), left = B.T.filter(q => q.st === "up" || q.st === "rock"); if (!left.length) return i;
    const go = (q, a) => { a += K.gauss(r) * [.34, .1, .015][sk]; m.sw = { x: q.x, y: q.y, a, n: 0 }; }, hits = (q, a, L, S) => [...S].filter(e => e !== q && this.strip(q, a, L, e)), bad = (q, a, L) => B.H.some(e => !e.hit && this.strip(q, a, L, e));
    const opts = (q, S) => { const o = []; for (const e of S) if (e !== q) { const d = Math.hypot(e.x - q.x, e.y - q.y), a = Math.atan2(e.y - q.y, e.x - q.x); for (const da of [0, .12, -.12]) { if (this.strip(q, a + da, q.h, e) && !bad(q, a + da, q.h)) o.push([a + da, 0]); else if (q.st !== "up" || 1) if (this.strip(q, a + da, q.h * this.REACH, e) && !bad(q, a + da, q.h * this.REACH) && q.st === "rock") o.push([a + da, 1]); } } return o; };
    /* great: search for a line through every tower left */
    const search = (q, S, dep) => { let bud = 5000; const go2 = (q, S) => { if (bud-- < 0) return null; const rest = new Set(S); rest.delete(q); if (!rest.size) return []; let c = []; for (const e of rest) { const a = Math.atan2(e.y - q.y, e.x - q.x); if (this.strip(q, a, q.h, e) && !bad(q, a, q.h)) { const h = hits(q, a, q.h, rest); if (h.length === 1) c.push([a, e, [...rest].filter(z => z !== e && Math.hypot(z.x - e.x, z.y - e.y) < 130).length]); } } c.sort((x, y) => x[2] - y[2]); for (const [a, e] of c) { const p = go2(e, rest); if (p) return [[q, a], ...p]; } return null; }; return go2(q, S); };
    if (rock.length) { const q = rock.sort((a, b) => b.tm - a.tm)[0]; if (q.tm < [26, 15, 7][sk]) return i; if (left.length === 1) { return i; }
      const S = new Set(left.filter(e => !rock.includes(e) || e === q)); if (sk === 2) { const p = m.plan && m.plan.find(z => z[0] === q) || (m.plan = search(q, S))?.[0]; if (p) { const L = q.h * this.REACH, far = hits(q, p[1], L, S).length === 1 && !bad(q, p[1], L), w = this.with(s, q, p[1]); if (q.steel ? !w : w && !far) return i; go(q, p[1]); return i; } }
      let O = opts(q, S); if (!O.length) { if (rock.length > 1) { go(q, Math.atan2(396 - q.y, 195 - q.x)); return i; } if (q.tm > s.o.win - 24) { const a = left.filter(e => e !== q).map(e => Math.atan2(e.y - q.y, e.x - q.x))[0]; go(q, a); } return i; }
      const val = ([a, f]) => { const L = q.h * (f ? this.REACH : 1), h = hits(q, a, L, S); return sk === 0 ? r() : h.reduce((n, e) => n + 1 + (sk === 2 ? opts(e, new Set([...S].filter(z => z !== q && !h.includes(z)))).length * .06 : r() * .5), 0) - (f ? .2 : 0); }; O = O.map(z => [z, val(z)]).sort((a, b) => b[1] - a[1]); const [a, f] = O[0][0];
      if (f || q.steel && sk) { if (!this.with(s, q, a) && q.tm < s.o.win - 6) return i; } go(q, a); return i; }
    if (fall || !s.charges) return i; if (m.think == null) m.think = [30, 26, 22][sk]; if (m.think-- > 0) return i; m.think = null;
    if (sk === 2) { const S = new Set(left); for (const q of [B.T[0], ...left].filter(q => left.includes(q))) { const p = search(q, S); if (p && p.length) { m.plan = p; go(q, p[0][1]); return i; } } }
    let b = null, bv = -1; for (const q of left) for (const [a, f] of opts(q, new Set(left))) if (!f) { const v = sk ? hits(q, a, q.h, left).length + r() * .8 : r(); if (v > bv) { bv = v; b = [q, a]; } } if (b) go(...b); else go(left[0], r() * 6.28); return i;
  },
};
