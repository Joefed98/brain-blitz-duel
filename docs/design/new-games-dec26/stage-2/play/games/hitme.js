/* Hit Me. Flick the top card into one of four hands. 21 fires that cannon up the whole lane by itself. Tap a hand from 12 up to
   fire it early for less. Over 21 the cannon jams. One shuffled pack, dealt in order, so a player who counts knows what's left. */
G.hitme = {
  id: "hitme", n: 15, name: "Hit Me", cat: "Cards & Board", time: 75, hint: "Flick cards into the hands. Tap a hand to fire early.",
  LINE: 470, LANE: 97.5, HY: 585,
  LV: [{ ships: 24, sp: .27, gap: 160, hp: [1, 1, 1, 2], lives: 4 }, { ships: 32, sp: .33, gap: 122, hp: [1, 1, 2, 3], lives: 3 }, { ships: 38, sp: .39, gap: 102, hp: [1, 2, 2, 3], lives: 3 }, { ships: 44, sp: .44, gap: 88, hp: [1, 2, 3, 3], lives: 3 }],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)]; let deck = []; for (let k = 0; k < 3; k++) deck = deck.concat(K.shuffle(r, [...Array(52).keys()]));
    const ships = []; let t = 20, last = -1; for (let k = 0; k < o.ships; k++) { let l; do l = K.ri(r, 0, 3); while (l === last && r() < .75); last = l; const f = k / o.ships; ships.push({ id: k, l, at: t, hp: k === o.ships - 1 ? 3 : o.hp[Math.min(3, Math.floor(r() * (1.4 + f * 3)))], y: -40, sd: r() }); t += Math.round(o.gap * (.55 + r() * .75) * (1.12 - f * .3)); if (k > 5 && r() < .28) t -= o.gap * .5; }
    ships.forEach(q => q.max = q.hp);
    return { t: 0, level, o, deck, di: 0, ships, total: o.ships, killed: 0, twos: 0, hands: [0, 1, 2, 3].map(() => ({ c: [], jam: 0, fire: 0 })), lives: o.lives, max: o.lives, wait: 0, ev: [], over: null, acted: false, busts: 0, left: Array(13).fill(4) };
  },
  val: (c) => { const n = c % 13 + 1; return n > 10 ? 10 : n; },
  sum(cs) { let n = 0, a = 0; for (const c of cs) { const v = this.val(c); n += v; if (v === 1) a++; } if (a && n + 10 <= 21) return { n: n + 10, soft: true }; return { n, soft: false }; },
  pow: (n) => n >= 20 ? 3 : n >= 17 ? 2 : n >= 12 ? 1 : 0,
  laneX: (l) => 48.75 + l * 97.5,
  fire(s, l, n) {
    const h = s.hands[l], full = n === 21, natural = full && h.c.length === 2, lanes = natural ? [0, 1, 2, 3] : [l]; let got = 0;
    for (const q of lanes) { let p = full && q === l ? 99 : natural ? 1 : this.pow(n); const a = s.ships.filter(e => e.l === q && e.y > -20 && !e.dead).sort((x, y) => y.y - x.y); for (const e of a) { if (p <= 0) break; const d = Math.min(p, e.hp); e.hp -= d; p -= d; e.hit = 14; if (e.hp <= 0) { e.dead = 1; s.killed++; got++; s.ev.push(["ship", this.laneX(q), e.y, e.max]); } } s.ev.push(["beam", q, full ? 3 : this.pow(n), full ? 1 : 0, natural ? 1 : 0]); }
    if (full && got) s.twos++; h.c = []; h.fire = 20;
  },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; if (s.wait) s.wait--;
    for (const h of s.hands) { if (h.jam) h.jam--; if (h.fire) h.fire--; }
    if (i.swipe && !s.wait) { const a = i.swipe, dy = Math.min(-1, a.dy); let x = a.x + a.dx * Math.max(1, (a.y - this.HY) / -dy); if (a.dy > -8) x = a.dx < 0 ? 0 : 389; const l = K.clamp(Math.floor(x / this.LANE), 0, 3), h = s.hands[l]; s.acted = true; if (h.jam) s.ev.push(["no", this.laneX(l), this.HY]); else { const c = s.deck[s.di++]; s.left[c % 13]--; if (s.di % 52 === 0) s.left = Array(13).fill(4); h.c.push(c); s.wait = 9; const n = this.sum(h.c).n; s.ev.push(["card", l, c, n]); if (n > 21) { h.c = []; h.jam = 210; s.busts++; s.ev.push(["bust", this.laneX(l), this.HY, l]); } else if (n === 21) this.fire(s, l, 21); } }
    if (i.tap && i.tap.y > 480 && i.tap.y < 690) { const l = K.clamp(Math.floor(i.tap.x / this.LANE), 0, 3), h = s.hands[l], n = this.sum(h.c).n; if (!h.jam && n >= 12) { s.acted = true; this.fire(s, l, n); } }
    for (const q of s.ships) if (!q.dead && s.t >= q.at) { q.y += s.o.sp * (q.max === 3 ? .8 : q.max === 1 ? 1.12 : 1); if (q.hit) q.hit--; if (q.y > this.LINE) { q.dead = 1; s.lives--; s.ev.push(["land", this.laneX(q.l), this.LINE]); if (s.lives <= 0) { s.over = "loss"; s.cause = "through"; } } }
    s.ships = s.ships.filter(q => !q.dead); if (!s.ships.length && !s.over) { s.over = "win"; s.cause = "clear"; s.ev.push(["win", 195, 250]); }
    if (s.ships.length && !s.ships.some(q => q.at <= s.t)) { const d = Math.min(...s.ships.map(q => q.at)) - s.t; if (d > 25) for (const q of s.ships) q.at -= d - 25; }
    if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Ships", K.line(130, s.killed, s.total), 130], ["Twenty-ones", K.line(50, s.twos, 16), 50], ["Unhurt", s.over === "win" ? K.line(20, s.lives, s.max) : 0, 20]]; },
  bot(s, sk, r) {
    const P = [{ gap: 62 }, { gap: 40 }, { gap: 26 }][sk], m = s.m || (s.m = { w: 20 }), i = K.idle(); if (m.w-- > 0) return i; m.w = P.gap + Math.round(K.gauss(r) * P.gap * .25);
    const c = s.deck[s.di], nx = s.deck[s.di + 1], thr = [0, 1, 2, 3].map(l => { const a = s.ships.filter(q => q.l === l && q.y > -20); return { hp: a.reduce((n, q) => n + q.hp, 0), y: a.length ? Math.max(...a.map(q => q.y)) : -99, f: a.length ? a.sort((x, y) => y.y - x.y)[0].hp : 0 }; });
    const flick = l => { i.swipe = { x: 195, y: 740, dx: (this.laneX(l) - 195), dy: this.HY - 740 }; return i; }, tap = l => { i.tap = { x: this.laneX(l), y: 600 }; return i; };
    for (let l = 0; l < 4; l++) { const h = s.hands[l], n = this.sum(h.c).n, p = this.pow(n); if (h.jam || !p || thr[l].y < 0) continue; if (sk === 0 && n >= 17) return tap(l); if (sk === 1 && ((p >= thr[l].f && thr[l].y > 330) || (n >= 18 && thr[l].y > 60))) return tap(l); if (sk === 2 && ((thr[l].y > 400 && p >= 1) || (n === 20 && thr[l].y > 200))) { if (![c, nx].some(q => this.sum([...h.c, q]).n === 21)) return tap(l); } }
    let b = -1, bv = -1e9; const bustP = (h, n) => { if (sk < 2) return n >= 17 ? .75 : n >= 14 ? .5 : n >= 12 ? .3 : 0; let bad = 0, t = 0; s.left.forEach((q, k) => { t += q; if (this.sum([...h, k]).n > 21) bad += q; }); return t ? bad / t : 0; };
    for (let l = 0; l < 4; l++) { const h = s.hands[l]; if (h.jam) continue; const a = this.sum([...h.c, c]).n; let v; if (a > 21) v = -60 - (thr[l].y > 0 ? 40 : 0); else if (a === 21) v = thr[l].hp ? 60 + thr[l].hp * 9 : 6; else { v = (sk ? thr[l].y / 14 : 0) + (a >= 17 && thr[l].hp ? 16 : 0) - bustP([...h.c, c], a) * (sk === 2 ? 34 : 18) + r() * (sk === 0 ? 24 : 3); if (sk === 2 && this.sum([...h.c, c, nx]).n === 21) v += 30 + (thr[l].hp ? 14 : 0); if (thr[l].hp === 0) v -= 6; } if (v > bv) { bv = v; b = l; } }
    if (bv < -20) { for (let l = 0; l < 4; l++) if (!s.hands[l].jam && this.pow(this.sum(s.hands[l].c).n) && (thr[l].hp || sk === 2)) return tap(l); } return b < 0 ? i : flick(b);
  },
};
