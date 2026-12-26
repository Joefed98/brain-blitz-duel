/* One Bolt. The bolt never stops. Thumb down: it turns towards the way you drag. Thumb up: it strikes, dead straight and much
   faster, and only a strike cracks a dome. Every robot hit gives charge back and makes it faster, so it turns wider and wider.
   Nothing drops until the last robot is wired in. */
G.bolt = {
  id: "bolt", n: 31, name: "One Bolt", cat: "Action", time: 75,
  RR: 15, BR: 6, TOP: 34, BOT: 784,
  LV: [
    { rooms: [4, 5, 6, 7, 8], dome: 1, post: 0, move: 0, keep: 270, turn: .088, v0: 2.7, inc: .13, spare: 5, look: 60 },
    { rooms: [5, 6, 8, 9, 10, 12], dome: 2, post: 2, move: .15, keep: 215, turn: .086, v0: 3, inc: .17, spare: 4, look: 34 },
    { rooms: [6, 8, 9, 10, 11, 12], dome: 3, post: 3, move: .3, keep: 185, turn: .084, v0: 3.2, inc: .19, spare: 3, look: 0 },
    { rooms: [7, 9, 10, 11, 12, 13], dome: 4, post: 4, move: .4, keep: 165, turn: .083, v0: 3.4, inc: .2, spare: 3, look: 0 },
  ],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)];
    const rooms = o.rooms.map((n, k) => {
      const bots = [], posts = [], far = (x, y, d) => Math.hypot(x - 195, y - 750) > 150 && bots.every(b => Math.hypot(b.x - x, b.y - y) > d) && posts.every(p => Math.hypot(p.x - x, p.y - y) > d);
      const put = (list, make, d, mx) => { for (let q = 0; q < 900; q++) { const x = mx + r() * (390 - 2 * mx), y = 92 + r() * 590; if (far(x, y, d - q * .03)) { list.push(make(x, y)); return; } } };
      for (let q = 0; q < (k ? o.post : 0); q++) put(posts, (x, y) => ({ x, y, r: 17 }), 100, 70);
      const domes = k === 0 ? 0 : Math.min(o.dome, 1 + Math.floor(k * o.dome / 5));
      for (let q = 0; q < n; q++) { const m = q >= domes && k > 0 && r() < o.move; put(bots, (x, y) => ({ x, y, bx: x, dome: q < domes, amp: m ? Math.min(34, x - 30, 360 - x) : 0, ph: r() * 6.28 }), 74, 40); }
      return { bots, posts };
    });
    return { t: 0, level, o, rooms, ri: 0, total: rooms.reduce((a, q) => a + q.bots.length, 0), killed: 0, first: 0, part: 0, spare: o.spare, max: o.spare, tries: 0, wait: 0, boom: 0, live: [], hits: 0, ch: 1, b: { x: 195, y: 750, a: -1.571 }, v: 0, stick: null, want: -1.571, go: false, strike: false, bounce: 0, tr: [[195, 750]], ev: [], over: null, cd: 0, best: 0 };
  },
  room: s => s.rooms[Math.min(s.ri, s.rooms.length - 1)],
  reset(s) { s.live = []; s.hits = 0; s.ch = 1; s.b = { x: 195, y: 750, a: -1.571 }; s.tr = [[195, 750]]; s.stick = null; s.want = -1.571; s.go = false; s.strike = false; s.bounce = 0; },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; const o = s.o, R = this.room(s);
    for (const q of R.bots) if (q.amp && !s.live.includes(q)) q.x = q.bx + Math.sin(s.t * .028 + q.ph) * q.amp;
    if (s.boom) { const k = s.boom++; if (k % 4 === 0 && s.live[k / 4 - 1]) { const q = s.live[k / 4 - 1]; s.ev.push(["kill", q.x, q.y]); } if (k > s.live.length * 4 + 26) { s.boom = 0; s.ri++; s.tries = 0; s.part = 0; this.reset(s); if (s.ri >= s.rooms.length) { s.over = "win"; s.cause = "clear"; s.ev.push(["win", 195, 396]); return; } s.ev.push(["wave", 195, 300, s.ri]); } }
    else if (s.wait) { if (--s.wait === 0) { this.reset(s); } }
    else {
      if (i.down) { if (!s.stick) { s.stick = { x: i.x, y: i.y }; if (!s.go) s.ev.push(["fire", 195, 750]); s.go = true; } const dx = i.x - s.stick.x, dy = i.y - s.stick.y, d = Math.hypot(dx, dy); if (d > 9) s.want = Math.atan2(dy, dx); if (d > 44) { s.stick.x = i.x - dx / d * 44; s.stick.y = i.y - dy / d * 44; } s.strike = false; }
      else if (s.go) { if (s.stick) s.ev.push(["strike", s.b.x, s.b.y]); s.stick = null; s.strike = true; s.want = s.b.a; }
      if (s.go) {
        const b = s.b; if (!s.strike) b.a += K.clamp(K.angDiff(b.a, s.want), -o.turn, o.turn);
        s.v = (o.v0 + o.inc * s.hits) * (s.strike ? 1.7 : 1); s.ch -= (s.strike ? 1.5 : 1) / o.keep; if (s.cd) s.cd--;
        const flip = (nx, ny) => { const vx = Math.cos(b.a), vy = Math.sin(b.a), q = vx * nx + vy * ny; if (q < 0) { b.a = Math.atan2(vy - 2 * q * ny, vx - 2 * q * nx); s.want = b.a; if (s.stick) s.stick = { x: i.x, y: i.y }; if (!s.cd) { s.ch -= .14; s.bounce++; s.ev.push(["clang", b.x, b.y, 0]); } s.cd = 8; } };
        for (let q = 0; q < 3; q++) {
          b.x += Math.cos(b.a) * s.v / 3; b.y += Math.sin(b.a) * s.v / 3;
          if (b.x < 10) { b.x = 10; flip(1, 0); } if (b.x > 380) { b.x = 380; flip(-1, 0); } if (b.y < this.TOP) { b.y = this.TOP; flip(0, 1); } if (b.y > this.BOT) { b.y = this.BOT; flip(0, -1); }
          for (const p of R.posts) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < p.r + this.BR) { b.x = p.x + dx / d * (p.r + this.BR); b.y = p.y + dy / d * (p.r + this.BR); flip(dx / d, dy / d); } }
          for (const e of R.bots) { if (s.live.includes(e)) continue; const dx = b.x - e.x, dy = b.y - e.y, d = Math.hypot(dx, dy) || 1, rr = this.RR + this.BR + (e.dome ? 5 : 0); if (d < rr) { if (e.dome && !s.strike) { b.x = e.x + dx / d * rr; b.y = e.y + dy / d * rr; flip(dx / d, dy / d); } else { s.live.push(e); s.hits++; s.ch = Math.min(1, s.ch + .5); s.ev.push([e.dome ? "dome" : "zap", e.x, e.y, null, s.hits]); } } }
        }
        s.tr.push([b.x, b.y]); s.part = Math.max(s.part, s.hits);
        if (s.hits === R.bots.length) { s.killed += s.hits; s.part = 0; if (!s.tries) s.first++; s.boom = 1; s.stick = null; s.strike = false; s.ev.push(["big", b.x, b.y]); }
        else if (s.ch <= 0) { s.ch = 0; s.ev.push(["snap", b.x, b.y]); s.tries++; if (s.spare-- <= 0) { s.spare = 0; s.over = "loss"; s.cause = "fizzle"; } else s.wait = 34; }
      }
    }
    if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Robots", K.line(130, s.killed + s.part, s.total), 130], ["First go", K.line(40, s.first, s.rooms.length), 40], ["Speed", s.over === "win" ? K.speed(30, s.t / 60, [40, 50, 52, 54][K.lv(s.level)], 75) : 0, 30]]; },
  /* the shortest way round, turns counted, from where the bolt is */
  plan(s, sk) {
    const left = this.room(s).bots.filter(q => !s.live.includes(q)), n = left.length, b = s.b; if (!n) return [];
    if (sk < 2) { const o = []; let x = b.x, y = b.y, l = left.slice(); while (l.length) { l.sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y)); const e = l.shift(); o.push(e); x = e.x; y = e.y; } return o; }
    let beams = [{ c: 0, x: b.x, y: b.y, a: b.a, l: [], m: 0, h: s.hits }];
    for (let k = 0; k < n; k++) { const nx = []; for (const q of beams) left.forEach((e, j) => { if (q.m >> j & 1) return; const d = Math.hypot(e.x - q.x, e.y - q.y), a = Math.atan2(e.y - q.y, e.x - q.x), t = Math.abs(K.angDiff(q.a, a)), R = (s.o.v0 + s.o.inc * q.h) / s.o.turn, edge = (e.x < 60 || e.x > 330 || e.y < 110) ? 8 : 0; nx.push({ c: q.c + d + t * R * .9 + (t > 1.7 && d < R * 2 ? 120 : 0) + edge * t, x: e.x, y: e.y, a: a + K.angDiff(q.a, a) * .35, l: [...q.l, e], m: q.m | 1 << j, h: q.h + 1 }); }); nx.sort((p, q) => p.c - q.c); beams = nx.slice(0, 160); }
    return beams[0].l;
  },
  bot(s, sk, r) {
    const i = K.idle(), m = s.m || (s.m = { key: "", ord: [], n: 0, wob: 0, up: 0, w: 0 }), b = s.b; i.x = 195; i.y = 600; if (s.boom || s.wait) { m.key = ""; m.up = 0; m.w = sk === 0 ? 24 : sk === 1 ? 12 : 4; return i; } if (!s.go && m.w-- > 0) return i;
    const key = s.ri + ":" + s.tries + ":" + s.hits; if (key !== m.key) { m.key = key; m.ord = this.plan(s, sk); m.up = 0; if (sk < 2) m.lag = sk ? 5 : 16; }
    const e = m.ord[0]; if (!e) { i.down = true; return i; } if (m.lag > 0) { m.lag--; i.down = !!s.go; if (i.down) { const a = m.last ?? b.a; i.x += Math.cos(a) * 40; i.y += Math.sin(a) * 40; } return i; }
    const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy), P = [{ w: .5 }, { w: .16 }, { w: .03 }][sk]; if (s.t % 14 === 0) m.wob = K.gauss(r) * P.w;
    let a = Math.atan2(dy, dx); const R = s.v / s.o.turn, off = K.angDiff(b.a, a), side = Math.sign(off) || 1, cx = b.x + Math.cos(b.a + side * 1.571) * R, cy = b.y + Math.sin(b.a + side * 1.571) * R;
    if (sk && Math.hypot(e.x - cx, e.y - cy) < R - 14 && s.go) a = b.a - side * (sk === 2 ? .5 : 0);
    for (const p of this.room(s).posts.concat(this.room(s).bots.filter(q => q.dome && q !== e && !s.live.includes(q)).map(q => ({ x: q.x, y: q.y, r: 22 })))) { const px = p.x - b.x, py = p.y - b.y, pd = Math.hypot(px, py), pa = K.angDiff(b.a, Math.atan2(py, px)); if (sk && pd < 40 + s.v * 13 && pd < d + 10 && Math.abs(pa) < 1.2) { const lat = Math.abs(Math.sin(pa)) * pd; if (lat < p.r + 20 && Math.cos(pa) > 0) a = Math.atan2(py, px) - Math.sign(pa || 1) * Math.asin(Math.min(1, (p.r + 24) / Math.max(pd, p.r + 24))); } }
    if (sk) { const ah = 14 + s.v * 9, fx = b.x + Math.cos(b.a) * ah, fy = b.y + Math.sin(b.a) * ah; if ((fx < 14 || fx > 376 || fy < 40 || fy > 780) && d > 40) { const inn = Math.atan2(396 - b.y, 195 - b.x); if (Math.abs(K.angDiff(b.a, a)) < .6 || sk === 2) a = Math.abs(K.angDiff(a, inn)) < 2 ? a : inn; } }
    const lined = Math.abs(K.angDiff(b.a, Math.atan2(dy, dx))) < Math.asin(Math.min(1, 15 / Math.max(d, 16)));
    if (m.up > 0) { m.up--; return i; } if (s.go && e.dome && lined && d < (sk === 2 ? 170 : sk ? 130 : 70) && d > 20) { m.up = Math.ceil(d / (s.v * 1.7)) + 2; return i; }
    if (sk === 0 && e.dome && r() < .01) { m.up = 10; return i; }
    a += m.wob; m.last = a; i.down = true; i.x += Math.cos(a) * 40; i.y += Math.sin(a) * 40; if (!s.stick) { i.x = 195; i.y = 600; } return i;
  },
};
