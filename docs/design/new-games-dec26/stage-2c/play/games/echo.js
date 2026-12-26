/* Echo Squad. Six goes of eleven seconds at the same machine. Each go starts again from the first second, with every earlier go
   flying beside you and doing exactly what it did. Its health comes back each time, so you win when one go, all of you together,
   brings it down. Two shields cover the core: break them early and every later self gets a clean shot. */
G.echo = {
  id: "echo", n: 30, name: "Echo Squad", cat: "Action", time: 72,
  GO: 660, GOES: 6, BACK: 48, SR: 11,
  LV: [
    { hp: 900, sh: 46, fan: .7, stun: 45, flare: 60, bs: 2.6 },
    { hp: 1180, sh: 62, fan: 1, stun: 60, flare: 50, bs: 3 },
    { hp: 1220, sh: 76, fan: 1.25, stun: 70, flare: 42, bs: 3.4 },
    { hp: 1200, sh: 88, fan: 1.5, stun: 80, flare: 36, bs: 3.8 },
  ],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], A = 70 + r() * 45, w = .0085 + r() * .004, ph = r() * 6.28, B = r() * 30 + 10, w2 = .017 + r() * .006;
    const flares = [190 + K.ri(r, 0, 30), 385 + K.ri(r, 0, 30), 585 + K.ri(r, 0, 20)], shots = [], slams = [flares[0] + 90 + K.ri(r, 0, 20), flares[1] + 90 + K.ri(r, 0, 25)], beams = [];
    for (let t = 40; t < this.GO - 20; t += Math.round(64 / o.fan)) { const side = r() < .5 ? "L" : "R", n = K.ri(r, 3, 5), mid = 1.571 + (r() - .5) * .9; for (let k = 0; k < n; k++) shots.push({ at: t, side, a: mid + (k - (n - 1) / 2) * .26 }); }
    for (let k = 0; k < 3; k++) beams.push({ at: 110 + k * 190 + K.ri(r, 0, 50), x: 50 + r() * 290 });
    return { t: 0, gt: 0, go: 0, level, o, sway: { A, w, ph, B, w2 }, flares, shots, slams, beams, hp: o.hp, L: o.sh, R: o.sh, full: o.hp + 2 * o.sh, me: { x: 195, y: 620 }, stun: 0, path: [], echoes: [], bul: [], es: [], rew: 0, bestShare: 0, goShare: [], band: [0, 0, 0], bandBest: 0, hitters: {}, ev: [], over: null, acted: false, inv: 0, hurt: 0 };
  },
  boss(s, t) { const q = s.sway; return { x: 195 + Math.sin(t * q.w + q.ph) * q.A + Math.sin(t * q.w2) * q.B, y: 150 + Math.sin(t * q.w2 + q.ph) * 12 }; },
  open(s) { return s.flares.findIndex(f => s.gt >= f && s.gt < f + s.o.flare); },
  share: s => K.clamp((s.full - Math.max(0, s.hp) - Math.max(0, s.L) - Math.max(0, s.R)) / s.full, 0, 1),
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++;
    if (s.rew) { if (--s.rew === 0) { s.go++; s.gt = 0; s.hp = s.o.hp; s.L = s.R = s.o.sh; s.me = { x: 195, y: 620 }; s.path = []; s.bul = []; s.es = []; s.stun = 0; s.inv = 0; s.band = [0, 0, 0]; s.hitters = {}; s.ev.push(["life", 195, 620, s.go]); } return; }
    const b = this.boss(s, s.gt), me = s.me, fl = this.open(s);
    if (s.stun > 0) s.stun--; else if (i.down) { s.acted = true; me.x = K.clamp(me.x + K.clamp(i.dx * 1.3, -13, 13), 14, 376); me.y = K.clamp(me.y + K.clamp(i.dy * 1.3, -13, 13), 218, 770); } if (s.inv > 0) s.inv--;
    const firing = s.stun <= 0 && i.down; s.path.push([me.x, me.y, firing ? 1 : 0, s.stun > 0 ? 1 : 0]);
    const all = [...s.echoes.map((e, k) => ({ q: e[s.gt], k })), { q: s.path[s.path.length - 1], k: s.go }];
    if (s.gt % 6 === 0) for (const { q, k } of all) if (q && q[2]) { const near = K.clamp((560 - q[1]) / 320, 0, 1); s.bul.push({ x: q[0], y: q[1] - 14, p: 1 + near * 2, k }); }
    for (const q of s.bul) {
      q.y -= 13; const bx = q.x - b.x, by = q.y - b.y;
      for (const [side, ox] of [["L", -84], ["R", 84]]) if (!q.dead && s[side] > 0 && Math.abs(bx - ox) < 25 && Math.abs(by - 22) < 20) { q.dead = 1; s[side] -= q.p; s.ev.push(["hit", q.x, q.y, q.k]); if (s[side] <= 0) { s[side] = 0; s.ev.push(["ship", b.x + ox, b.y + 22]); s.es = s.es.filter(e => e.side !== side); } }
      if (!q.dead && Math.abs(bx) < 27 && by < 36 && by > -30) { q.dead = 1; const cov = (s.L > 0 ? 1 : 0) + (s.R > 0 ? 1 : 0), m = (cov === 2 ? .12 : cov ? .4 : 1) * (fl >= 0 ? 3 : 1); s.hp -= q.p * m; s.ev.push([cov ? "tink" : fl >= 0 ? "crit" : "hit", q.x, q.y, q.k]); if (fl >= 0 && !cov) { (s.hitters[fl] = s.hitters[fl] || new Set()).add(q.k); s.band[fl] = s.hitters[fl].size; if (s.go > 1) s.bandBest = Math.max(s.bandBest, s.band[fl] / (s.go + 1)); } }
      if (!q.dead && Math.abs(bx) < 118 && by < 6 && by > -40) q.dead = 1;
    }
    s.bul = s.bul.filter(q => !q.dead && q.y > -20);
    for (const q of s.shots) if (q.at === s.gt && s[q.side] > 0) s.es.push({ x: b.x + (q.side === "L" ? -84 : 84), y: b.y + 40, vx: Math.cos(q.a) * s.o.bs, vy: Math.sin(q.a) * s.o.bs, side: q.side });
    const hurt = () => { if (s.stun > 0 || s.inv > 0) return; s.stun = s.o.stun; s.inv = s.o.stun + 50; s.hurt++; s.ev.push(["hurt", me.x, me.y]); };
    for (const e of s.es) { e.x += e.vx; e.y += e.vy; if (Math.hypot(e.x - me.x, e.y - me.y) < 7 + this.SR - 2) { hurt(); e.dead = 1; } } s.es = s.es.filter(e => !e.dead && e.y < 800 && e.x > -10 && e.x < 400);
    for (const q of s.beams) { const d = s.gt - q.at; if (d === 45) s.ev.push(["beamx", q.x, 0]); if (d >= 45 && d < 75 && Math.abs(me.x - q.x) < 24 + this.SR - 3) hurt(); }
    for (const q of s.slams) { const d = s.gt - q; if (d === 50) s.ev.push(["slam", b.x, b.y]); if (d >= 50 && d < 74) { const R = 60 + (d - 50) * 9.5, md = Math.hypot(me.x - b.x, me.y - b.y); if (Math.abs(md - R) < 13 && md < 285) hurt(); } }
    s.gt++; const sh = this.share(s); s.bestShare = Math.max(s.bestShare, sh);
    if (s.hp <= 0) { s.over = "win"; s.cause = "boss"; s.bestShare = 1; s.goShare.push(1); s.ev.push(["win", b.x, b.y]); return; }
    if (s.gt >= this.GO) { s.goShare.push(sh); s.echoes.push(s.path); if (s.go === this.GOES - 1) { s.over = "loss"; s.cause = "goes"; return; } s.rew = this.BACK; s.ev.push(["rewind", 195, 396]); }
  },
  left(s) { return (this.GOES - 1 - s.go) * 11 + (this.GO - s.gt) / 60; },
  score(s) { return [["Damage", Math.floor(130 * s.bestShare + 1e-9), 130], ["Together", K.line(40, s.bandBest, 1), 40], ["Time to spare", s.over === "win" ? K.line(30, this.left(s), 6) : 0, 30]]; },
  bot(s, sk, r) {
    const i = K.idle(), m = s.m || (s.m = { jx: 0, jy: 0 }); if (s.rew) return i; i.down = true; const me = s.me, b = this.boss(s, s.gt + 12 + Math.max(0, (me.y - 170) / 13)); if (s.t % 20 === 0) { m.jx = K.gauss(r) * [46, 16, 4][sk]; m.jy = K.gauss(r) * [40, 24, 6][sk]; }
    let tx = b.x, ty = [600, 430, 262][sk]; if (sk === 1) { if (s.go % 2 === 0 && s.L > 0) tx -= 84; else if (s.R > 0) tx += 84; else if (s.L > 0) tx -= 84; } if (sk === 2) { const first = s.go % 2 === 0 ? "L" : "R", other = first === "L" ? "R" : "L"; const f = s[first] > 0 ? first : s[other] > 0 ? other : null; if (f) tx += f === "L" ? -84 : 84; }
    if (sk === 0 && s.go > 2 && s.R > 0 && s.gt < 200) tx += 84;
    let best = null, bc = 1e9; const look = [10, 24, 34][sk], cand = sk === 0 ? 6 : 26;
    for (let q = 0; q < cand; q++) { const a = q * .8, d = q ? 14 + q * (sk === 2 ? 6 : 8) : 0, cx = K.clamp(q ? me.x + Math.cos(a) * d : K.clamp(tx + m.jx, me.x - 60, me.x + 60), 16, 374), cy = K.clamp(q ? me.y + Math.sin(a) * d : K.clamp(ty + m.jy, me.y - 60, me.y + 60), 222, 764);
      let c = Math.abs(cx - tx - m.jx) * 1.4 + Math.abs(cy - ty - m.jy) * .5; for (const e of s.es) for (let k = 2; k <= look; k += 4) { const px = K.lerp(me.x, cx, Math.min(1, k / Math.max(3, d / 9))), py = K.lerp(me.y, cy, Math.min(1, k / Math.max(3, d / 9))), z = Math.hypot(e.x + e.vx * k - px, e.y + e.vy * k - py); if (z < 26) c += 900 - z * 20; }
      for (const p of s.beams) { const d2 = s.gt - p.at; if (d2 > (sk ? 5 : 30) && d2 < 76 && Math.abs(cx - p.x) < 42) c += 700; } if (sk) for (const p of s.slams) { const d2 = s.gt - p; if (d2 > (sk === 2 ? 22 : 8) && d2 < 76) { const B = this.boss(s, s.gt + 6), z = Math.hypot(cx - B.x, cy - B.y); if (z < 302) c += 600 + (302 - z); } }
      if (c < bc) { bc = c; best = [cx, cy]; } }
    const v = [6, 9, 12.5][sk], dx = best[0] - me.x, dy = best[1] - me.y, d = Math.hypot(dx, dy) || 1, z = Math.min(v, d); i.dx = dx / d * z / 1.3; i.dy = dy / d * z / 1.3; i.x = K.clamp(me.x, 40, 350); i.y = Math.min(770, me.y + 70); return i;
  },
};
