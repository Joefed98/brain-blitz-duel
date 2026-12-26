/* Tight Fit. A crystal of joined cubes, seen from just above and behind. Swipe turns it a quarter turn that way, tap spins it a quarter turn on the
   spot. The hole in the wall is its shadow from one side only. Hold to drive at the wall. */
G.tightfit = {
  id: "tightfit", n: 37, name: "Tight Fit", cat: "Pattern", time: 75, hint: "Swipe to turn, tap to spin. Hold to charge the wall.",
  LV: [{ walls: 12, T: 310, cubes: [3, 4], turns: [1, 1, 2], lives: 4 }, { walls: 16, T: 245, cubes: [4, 5], turns: [1, 2, 2], lives: 3 }, { walls: 18, T: 215, cubes: [5, 6], turns: [1, 2, 2, 3], lives: 3 }, { walls: 21, T: 180, cubes: [5, 6, 7], turns: [2, 2, 3], lives: 3 }],
  M: { L: [0, 0, -1, 0, 1, 0, 1, 0, 0], R: [0, 0, 1, 0, 1, 0, -1, 0, 0], U: [1, 0, 0, 0, 0, -1, 0, 1, 0], D: [1, 0, 0, 0, 0, 1, 0, -1, 0], S: [0, -1, 0, 1, 0, 0, 0, 0, 1] },
  mul: (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]],
  turn(c, k) { return c.map(v => this.mul(this.M[k], v)); },
  norm(c) { const m = [0, 1, 2].map(k => Math.min(...c.map(v => v[k]))); return c.map(v => v.map((q, k) => q - m[k])); },
  key2(c) { const n = this.norm(c); return [...new Set(n.map(v => v[0] + "," + v[1]))].sort().join(" "); },
  key3(c) { return this.norm(c).map(v => v.join(",")).sort().join(" "); },
  sil(c) { return this.key2(c).split(" ").map(q => q.split(",").map(Number)); },
  par(c, hole) { let f = [c], d = 0; const seen = new Set([this.key3(c)]); while (f.length) { if (f.some(q => this.key2(q) === hole)) return d; const n = []; for (const q of f) for (const k of "LRUDS") { const e = this.turn(q, k), z = this.key3(e); if (!seen.has(z)) { seen.add(z); n.push(e); } } f = n; d++; } return 9; },
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], walls = [];
    while (walls.length < o.walls) {
      const n = K.pick(r, o.cubes); let c = [[0, 0, 0]]; while (c.length < n) { const b = K.pick(r, c), k = K.ri(r, 0, 2), e = b.slice(); e[k] += r() < .5 ? 1 : -1; if (!c.some(v => v.join() === e.join())) c.push(e); } c = this.norm(c); if ([0, 1, 2].some(k => Math.max(...c.map(v => v[k])) > 2)) continue;
      const want = K.pick(r, o.turns), all = []; let f = [c]; const seen = new Set([this.key3(c)]); while (f.length) { const nx = []; for (const q of f) { all.push(q); for (const k of "LRUDS") { const e = this.turn(q, k), z = this.key3(e); if (!seen.has(z)) { seen.add(z); nx.push(e); } } } f = nx; }
      const goal = K.pick(r, all), hole = this.key2(goal), st = all.filter(q => this.par(q, hole) === want); if (!st.length) continue; walls.push({ c: this.norm(K.pick(r, st)), hole, par: want, hue: r() });
    }
    const s = { t: 0, level, o, walls, wi: 0, z: 1, turns: 0, passed: 0, clean: 0, lives: o.lives, max: o.lives, c: null, anim: null, pause: 0, ev: [], over: null, acted: false, total: o.walls, boost: 0 }; s.c = walls[0].c; return s;
  },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; if (s.anim && ++s.anim.t >= 8) s.anim = null;
    if (s.pause > 0) { if (--s.pause === 0) { s.wi++; if (s.wi >= s.walls.length) { s.over = "win"; s.cause = "clear"; s.ev.push(["win", 195, 400]); return; } s.c = s.walls[s.wi].c; s.z = 1; s.turns = 0; s.res = null; s.anim = null; s.ev.push(["new", 195, 400]); } return; }
    let k = null; if (i.swipe) k = Math.abs(i.swipe.dx) > Math.abs(i.swipe.dy) ? (i.swipe.dx < 0 ? "L" : "R") : (i.swipe.dy < 0 ? "U" : "D"); else if (i.tap) k = "S";
    if (k) { s.acted = true; s.anim = { k, t: 0, from: s.c }; s.c = this.turn(s.c, k); s.turns++; s.ev.push(["turn", 195, 400, k]); }
    s.boost = i.held > 14 ? 1 : 0; s.z -= (1 / s.o.T) * (s.boost ? 4.5 : 1);
    if (s.z <= 0) { const w = s.walls[s.wi], ok = this.key2(s.c) === w.hole; if (ok) { s.passed++; if (s.turns <= w.par) s.clean++; } else { s.lives--; if (s.lives <= 0) { s.over = "loss"; s.cause = "crash"; } } s.res = ok ? "ok" : "bad"; s.z = 0; s.pause = ok ? 20 : 44; s.ev.push([ok ? "pass" : "crash", 195, 400, s.turns <= w.par ? 1 : 0]); }
    if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Walls", K.line(140, s.passed, s.total), 140], ["No wasted turns", K.line(40, s.clean, s.total), 40], ["Speed", s.over === "win" && s.passed === s.total ? K.speed(20, s.t / 60, 48, 72) : 0, 20]]; },
  bot(s, sk, r) {
    const m = s.m || (s.m = {}), i = K.idle(); if (s.pause) { m.wi = -1; return i; } if (m.wi !== s.wi) { m.wi = s.wi; m.w = [70, 62, 34][sk] + s.walls[s.wi].c.length * [6, 7, 3][sk]; m.go = 0; m.n = 0; } const hole = s.walls[s.wi].hole, ok = this.key2(s.c) === hole;
    if (m.go) { i.held = m.go++; i.down = true; return i; } if (m.w-- > 0) return i;
    if (ok) { if (sk) m.go = sk === 1 ? -10 : 1; else m.w = 999; return i; }
    let bk = "S"; const smart = sk === 2 ? r() < .985 : sk === 1 ? r() < .8 : r() < .34; if (smart) { let b = 9; for (const k of "SLRUD") { const p = this.par(this.turn(s.c, k), hole); if (p < b) { b = p; bk = k; } } } else bk = K.pick(r, ["L", "R", "U", "D", "S"]);
    m.w = [38, 24, 13][sk]; if (bk === "S") i.tap = { x: 195, y: 600 }; else i.swipe = { x: 195, y: 600, dx: bk === "L" ? -60 : bk === "R" ? 60 : 0, dy: bk === "U" ? -60 : bk === "D" ? 60 : 0 }; return i;
  },
};
