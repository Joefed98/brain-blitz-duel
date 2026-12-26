/* No Chute. You fall head first, seen from above. Thumb down: tuck, fall fast, and steer by dragging. Thumb up: spread out and
   brake. Your parachute falls ahead of you and always takes the tight way through the wreckage, so its line is the fast one:
   a tight gap gives you a kick of speed. Catch it, and the thumb changes its meaning: now lifting opens it, and lower is better. */
G.nochute = {
  id: "nochute", n: 3, name: "No Chute", cat: "Action", time: 75,
  LOW: 90, KICK: 34, CATCH: 40, HAND: 42,
  LV: [
    { H: 4200, gapZ: 140, lead: 420, vc: 58, vt: 74, vs: 44, spin: .5, tight: 58, mix: "RRBWRBRP" },
    { H: 4700, gapZ: 126, lead: 620, vc: 63, vt: 81, vs: 47, spin: .8, tight: 48, mix: "RWPBRHPW" },
    { H: 5100, gapZ: 118, lead: 690, vc: 68, vt: 87, vs: 50, spin: 1.1, tight: 42, mix: "RWPHRHPS" },
    { H: 5500, gapZ: 112, lead: 760, vc: 73, vt: 93, vs: 53, spin: 1.35, tight: 38, mix: "RHPHSHPS" },
  ],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], layers = []; let px = 195, py = 396, n = 0, last = "";
    for (let z = 330; z < o.H - 420; z += o.gapZ * (.9 + r() * .2)) {
      let k = o.mix[Math.floor(r() * o.mix.length)]; if (k === last) k = o.mix[Math.floor(r() * o.mix.length)]; last = k;
      const reach = 150, tx = K.clamp(px + (r() - .5) * 2 * reach, 78, 312), ty = K.clamp(py + (r() - .5) * 2.4 * reach, 170, 640), L = { k, z, id: n++, x: tx, y: ty, a: r() * 6.28, w: (r() < .5 ? -1 : 1) * (.006 + r() * .008) * o.spin, g: o.tight, s: r() * 99 | 0 };
      if (k === "R") { L.out = o.tight + 46; }                                           /* a ring of fuselage: through the middle, or round it */
      if (k === "W") { L.len = 230; L.wd = 74; L.w *= .6; const q = r() * 6.28; L.x = K.clamp(tx + Math.cos(q) * 90, 60, 330); L.y = K.clamp(ty + Math.sin(q) * 90, 150, 660); L.tx = tx; L.ty = ty; L.a = q + 1.571; } /* a wing turning */
      if (k === "P") { L.len = 178; L.wd = 34; L.w *= 2.1; L.n = o.spin > 1 ? 4 : 3; }     /* a propeller: between the blades */
      if (k === "H") { L.side = r() < .5 ? 0 : 1; }                                      /* a hull plate with one window in it */
      if (k === "S") { L.gapw = o.tight * 1.6; L.a = (r() - .5) * .9; L.w = 0; }          /* two halves of a deck and the crack between them */
      if (k === "B") { L.ch = []; for (let q = 0; q < 9; q++) { const cx = 30 + r() * 330, cy = 100 + r() * 620, cr = 20 + r() * 22; if (Math.hypot(cx - tx, cy - ty) > cr + 48) L.ch.push([cx, cy, cr]); } }
      layers.push(L); px = tx; py = ty;
    }
    return { t: 0, level, o, layers, li: 0, z: 0, v: 40, me: { x: 195, y: 396, vx: 0, vy: 0 }, c: { x: 195, y: 396, z: o.lead }, clean: 0, tight: 0, tights: layers.filter(L => "RHS".includes(L.k)).length, got: 0, grab: 0, kick: 0, tum: 0, hurt: 0, opened: 0, safe: 0, held: 0, ev: [], over: null, last: null, down: false, float: 0, trail: [] };
  },
  /* where the way through is right now */
  hole(L, t) { if (L.k === "P") { const n = L.n, a = L.a + L.w * t + Math.PI / n; return { x: L.x, y: L.y, a }; } if (L.k === "W") return { x: L.tx, y: L.ty }; return { x: L.x, y: L.y }; },
  /* does a body of size r at x,y touch this layer? 0 clear, 1 hit, 2 through the tight way */
  test(L, x, y, r, t) {
    const dx = x - L.x, dy = y - L.y, d = Math.hypot(dx, dy);
    if (L.k === "R") return d < L.g - r + 3 ? 2 : d < L.out + r - 3 ? 1 : 0;
    if (L.k === "W" || L.k === "P") { const n = L.k === "W" ? 2 : L.n; if (L.k === "P" && d < 24 + r - 3) return 1; for (let q = 0; q < n; q++) { const a = L.a + L.w * t + q * 6.283 / n, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); if (u > -4 && u < L.len + r - 3 && Math.abs(v) < L.wd / 2 + r - 3) return 1; } return 0; }
    if (L.k === "H") { const inn = L.side ? x > L.x - 105 - r : x < L.x + 105 + r; if (!inn) return 0; return d < L.g - r + 3 ? 2 : 1; }
    if (L.k === "S") { const v = -dx * Math.sin(L.a) + dy * Math.cos(L.a); return Math.abs(v) < L.gapw / 2 - r + 3 ? 2 : Math.abs(v) < 150 ? 1 : 0; }
    for (const [a, b, c] of L.ch) if (Math.hypot(x - a, y - b) < c + r - 3) return 1; return 0;
  },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; const o = s.o, me = s.me, H = o.H;
    if (s.opened) { s.opened++; s.v += (9 - s.v) * .05; s.z = Math.min(H, s.z + s.v / 60); if (s.opened > 80) { s.over = "win"; s.cause = "open"; s.safe = 1; } return; }
    s.down = i.down; if (s.tum > 0) s.tum--; if (s.kick > 0) s.kick--;
    if (i.down && s.t > 1) { s.held++; const m = s.tum ? 3 : 9.5; me.vx = K.clamp(i.dx * 1.25, -m, m); me.vy = K.clamp(i.dy * 1.25, -m, m); } else { me.vx *= .8; me.vy *= .8; if (!i.down) { if (s.got && s.held > 24) { const alt = H - s.z; s.opened = 1; s.alt = alt; s.ev.push(["open", me.x, me.y, alt]); return; } s.held = s.got ? s.held : 0; } }
    me.x = K.clamp(me.x + me.vx, 24, 366); me.y = K.clamp(me.y + me.vy, 90, 730);
    const want = s.tum ? 34 : i.down || s.got ? o.vt + (s.kick ? this.KICK * Math.min(1, s.kick / 40) : 0) : o.vs; s.v += (want - s.v) * (s.kick > 50 ? .2 : .055); s.z += s.v / 60;
    const c = s.c; if (!s.got) { c.z += o.vc / 60; const nx = s.layers.find(L => L.z > c.z - 2) || { x: 195, y: 396, k: "", z: H }, h = this.hole(nx, s.t), hx = nx.k === "P" ? nx.x + Math.cos(h.a) * 92 : h.x, hy = nx.k === "P" ? nx.y + Math.sin(h.a) * 92 : h.y, k = K.clamp(4 / Math.max(6, (nx.z - c.z) / o.vc * 60), .02, .3); c.x += (hx - c.x) * k + Math.sin(s.t * .05) * .5; c.y += (hy - c.y) * k + Math.cos(s.t * .043) * .5; }
    while (s.li < s.layers.length && s.layers[s.li].z <= s.z) {
      const L = s.layers[s.li++], q = s.float ? 0 : this.test(L, me.x, me.y, i.down ? 13 : 19, s.t); s.last = { k: q, id: L.id, at: s.t };
      if (q === 1) { s.tum = 46; s.kick = 0; s.v *= .45; s.hurt++; s.grab = 0; const d = Math.hypot(me.x - 195, me.y - 396) || 1; me.vx = (195 - me.x) / d * 6; me.vy = (396 - me.y) / d * 6; s.ev.push(["crash", me.x, me.y]); }
      else { s.clean++; if (q === 2 && i.down) { s.tight++; s.kick = 70; s.ev.push(["pass", me.x, me.y, s.tight]); } else s.ev.push(["whoosh", me.x, me.y]); }
    }
    if (!s.got && s.z >= c.z - 6) { s.z = Math.min(s.z, c.z); s.v = Math.min(s.v, o.vc + 2); if (Math.hypot(me.x - c.x, me.y - c.y) < this.HAND && !s.tum) { s.grab++; if (s.grab % 8 === 0) s.ev.push(["grip", c.x, c.y]); if (s.grab >= this.CATCH) { s.got = 1; s.held = 0; s.gotAt = H - s.z; s.ev.push(["catch", me.x, me.y]); } } else s.grab = Math.max(0, s.grab - 1); }
    if (s.z >= H - this.LOW * .15) { s.z = H; s.over = "loss"; s.cause = s.got ? "late" : "ground"; s.ev.push(["crash", me.x, me.y]); }
  },
  alt: s => Math.max(0, s.o.H - s.z),
  score(s) { const n = s.layers.length, need = Math.max(1, Math.round(s.tights * .8)); return [["Wreckage", K.line(60, s.clean - s.hurt, n), 60], ["Tight gaps", K.line(60, s.tight, need), 60], ["The catch", s.got ? 40 : 0, 40], ["Nerve", s.opened && s.alt >= 60 ? K.speed(40, s.alt, 170, 1100) : 0, 40]]; },
  bot(s, sk, r) {
    const i = K.idle(), m = s.m || (s.m = { x: 195, y: 560, jx: 0, jy: 0, brk: 0 }); if (s.opened) return i; const me = s.me, o = s.o, L = s.layers[s.li];
    if (s.t % 34 === 0) { m.jx = K.gauss(r) * [38, 23, 3][sk]; m.jy = K.gauss(r) * [38, 23, 3][sk]; }
    if (m.li !== s.li) { m.li = s.li; m.lag = [40, 25, 6][sk] * (o.vt / 81); } if (m.lag > 0) m.lag--;
    i.down = true; if (s.got) { const a = o.H - s.z; if (a < [900, 420, 150][sk] + (sk < 2 ? m.jx * 3 : 0) && s.held > 26) { i.down = false; return i; } }
    let tx = s.c.x, ty = s.c.y; const dz = L ? L.z - s.z : 1e9, near = !s.got && s.c.z - s.z < 14, eta = Math.max(1, dz / Math.max(30, s.v) * 60);
    if (L && (dz < [70, 105, 150][sk] || !near) && dz < 200) {
      const good = (x, y, t) => this.test(L, x, y, sk === 2 ? 16 : 18, t); let h = this.hole(L, s.t + eta); tx = h.x; ty = h.y;
      if (L.k === "P") { let bd = 1e9; for (let q = 0; q < L.n; q++) { const a = L.a + L.w * (s.t + eta) + Math.PI / L.n + q * 6.283 / L.n, x = L.x + Math.cos(a) * 95, y = L.y + Math.sin(a) * 95, d = Math.hypot(x - me.x, y - me.y) + (x < 40 || x > 350 ? 200 : 0); if (d < bd) { bd = d; tx = x; ty = y; } } }
      if ("WB".includes(L.k)) { let bd = 1e9; for (let q = 0; q < 60; q++) { const a = q * 2.4, d = Math.sqrt(q) * 34, x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d; if (x < 30 || x > 360 || y < 95 || y > 725) continue; const ok = [0, 1, 2, 3].every(e => !this.test(L, x + Math.cos(e * 1.57) * 10, y + Math.sin(e * 1.57) * 10, 18, s.t + eta)); if (ok && d < bd) { bd = d; tx = x; ty = y; } } }
      if (sk < 2 && "RHS".includes(L.k) && L.id % (sk ? 4 : 2) === 0 && L.k === "R") { const a = Math.atan2(396 - L.y, 195 - L.x); tx = L.x + Math.cos(a) * (L.out + 40); ty = L.y + Math.sin(a) * (L.out + 40); }
      if (sk && good(me.x, me.y, s.t + eta) === 1 && Math.hypot(tx - me.x, ty - me.y) / 8 > eta && !s.got) { i.down = false; }
    }
    if (near && dz > [70, 80, 60][sk]) { tx = s.c.x; ty = s.c.y; }
    tx += m.jx; ty += m.jy; const v = m.lag > 0 && !near ? 0.001 : [4.4, 6.5, 9][sk], dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy) || 1, q = Math.min(v, d * .35); i.dx = dx / d * q / 1.25; i.dy = dy / d * q / 1.25; i.x = K.clamp(me.x + 10, 40, 350); i.y = Math.min(760, me.y + 120); return i;
  },
};
