/* Swallow the Sun. The thumb is a stick: hold and lean. Anything smaller goes in. Anything bigger tears a chunk off you if
   you touch it, but pass close without touching and you peel it, so it shrinks while you grow. Touch the sun while it's still bigger than you and it's over. */
G.swallow = {
  id: "swallow", n: 1, name: "Swallow the Sun", cat: "Retro", time: 75, hint: "Hold and lean to steer. Eat smaller. Skim bigger, don’t touch.",
  LV: [{ band: .75, strip: .010, mix: .10, sp: .6, tear: .82, sun: 112, slow: 1, ev: .00018 }, { band: .55, strip: .008, mix: .2, sp: 1, tear: .74, sun: 136, slow: 1, ev: .0007 }, { band: .45, strip: .0075, mix: .3, sp: 1.3, tear: .72, sun: 144, slow: 1, ev: .00076 }, { band: .36, strip: .007, mix: .4, sp: 1.6, tear: .68, sun: 150, slow: 1, ev: .00066 }],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], bodies = []; let id = 1; const dir = r() < .5 ? -1 : 1, a0 = r() * 6.28;
    const arm = (u, off) => { const R = 1320 * (1 - u) + 40 * u, a = a0 + dir * u * 4.6; const x = Math.cos(a) * (R + off), y = Math.sin(a) * (R + off); return { x, y }; };
    const add = (kind, n, r0, r1, u0, u1, spread) => { for (let k = 0; k < n; k++) { let p, g = 0; const rr = r0 + r() * (r1 - r0); do { const u = K.clamp(u0 + (k + r()) / n * (u1 - u0) + (r() < o.mix && kind !== "dust" ? -(u1 - u0) * .35 : 0), .01, .97); p = arm(u, (r() - .5) * 2 * spread); } while (g++ < 60 && bodies.some(b => b.k !== "dust" && Math.hypot(b.hx - p.x, b.hy - p.y) < b.r + rr + (kind === "dust" ? 4 : 26))); bodies.push({ id: id++, k: kind, hx: p.x, hy: p.y, r: rr, r0: rr, or: 10 + r() * 34 * o.sp + rr * .3, oa: r() * 6.28, os: (.006 + r() * .01) * o.sp * (r() < .5 ? -1 : 1), hue: r(), x: p.x, y: p.y }); } };
    add("dust", 190, 3.5, 7, 0, .34, 105); add("dust", 100, 7, 15, .30, .95, 260); add("moon", 16, 7.5, 13, .015, .40, 90); add("rock", 12, 16, 25, .16, .66, 150); add("giant", 6, 33, 48, .42, .84, 170); add("big", 3, 62, 80, .62, .82, 150);
    bodies.push({ id: id++, k: "sun", hx: 0, hy: 0, r: o.sun, r0: o.sun, or: 0, oa: 0, os: 0, hue: 0, x: 0, y: 0 });
    const st = arm(0, 0); const h = { x: st.x, y: st.y, vx: 0, vy: 0, r: 9 };
    return { t: 0, level, o, bodies, h, stick: null, total: 37, eaten: 0, sun: 0, z: 2.6, inv: 0, ev: [], over: null, acted: false, skim: 0, peeled: 0, dir, a0, hits: 0 };
  },
  zoom: (r) => K.clamp(24 / Math.pow(r, .86), .42, 3) ,
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; const h = s.h, o = s.o;
    if (i.down) { if (!s.stick) s.stick = { x: 0, y: 0 }; s.acted = true; s.stick.x += i.dx; s.stick.y += i.dy; const d = Math.hypot(s.stick.x, s.stick.y); if (d > 46) { s.stick.x *= 46 / d; s.stick.y *= 46 / d; } } else s.stick = null;
    s.z += (this.zoom(h.r) - s.z) * .03; const sp = 2.05 / this.zoom(h.r) * o.slow, tx = s.stick ? s.stick.x / 46 * sp : 0, ty = s.stick ? s.stick.y / 46 * sp : 0;
    h.vx += (tx - h.vx) * .14; h.vy += (ty - h.vy) * .14; h.x += h.vx; h.y += h.vy; const R = Math.hypot(h.x, h.y); if (R > 1500) { h.x *= 1500 / R; h.y *= 1500 / R; }
    if (s.inv) s.inv--; s.skim = 0; if (s.acted) h.r *= 1 - o.ev * K.clamp(h.r / 24, .3, 1); if (s.t < 480) h.r = Math.max(h.r, 5.6); if (h.r < 5.2) { s.over = "loss"; s.cause = s.inv ? "torn" : "starved"; return; }
    const eat = (a) => { h.r = Math.sqrt(h.r * h.r + a); };
    for (const b of s.bodies) {
      if (b.dead) continue; b.oa += b.os; if (!b.px) { b.px = 0; b.py = 0; } b.x = b.hx + Math.cos(b.oa) * b.or + b.px; b.y = b.hy + Math.sin(b.oa) * b.or + b.py;
      const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1, gap = d - h.r - b.r;
      if (b.r < h.r || b.got) { b.got = gap < 0 ? 1 : 0; if (b.k === "sun" && gap > 0 && gap < h.r * o.band + 3 && b.r > h.r * .95) { const q = b.r * b.r * o.strip * .5; b.r = Math.sqrt(b.r * b.r - q); eat(q); s.skim = b.id; s.peeled += q; if (s.t % 5 === 0) s.ev.push(["peel", b.x, b.y, h.x, h.y]); } if (gap < h.r * 1.5) { const p = Math.min(d, (1 - gap / (h.r * 1.5 + 1)) * sp * .62 * (1 - b.r / h.r * .6)); b.px += dx / d * p; b.py += dy / d * p; } if (d < h.r * .92 + b.r * .25) { b.dead = 1; eat(b.r * b.r * .62 + (b.k === "dust" ? 3 : 0)); if (b.k === "sun") { s.sun = 1; s.eaten = s.eaten; s.ev.push(["sun", b.x, b.y]); s.over = "win"; s.cause = "sun"; } else { if (b.k !== "dust") s.eaten++; s.ev.push(["eat", b.x, b.y, b.r0, b.k, b.hue]); } } }
      else if (gap < 0 && b.k === "sun") { s.over = "loss"; s.cause = "burned"; s.ev.push(["tear", h.x, h.y, "sun"]); }
      else if (gap < 0) { if (!s.inv) { s.inv = 55; s.hits++; h.r *= o.tear; h.vx = dx / d * sp * 2.6; h.vy = dy / d * sp * 2.6; s.ev.push(["tear", h.x, h.y, b.k]); if (h.r < 5.2 && s.t >= 480) { s.over = "loss"; s.cause = "torn"; } } else { h.x = b.x + dx / d * (h.r + b.r); h.y = b.y + dy / d * (h.r + b.r); } }
      else if (gap < h.r * o.band + 3) { const k = o.strip * (b.k === "sun" ? .5 : 1), a = b.r * b.r * k; b.r = Math.sqrt(b.r * b.r - a); eat(a * 1.0); s.skim = b.id; s.peeled += a; if (s.t % 5 === 0) s.ev.push(["peel", b.x, b.y, h.x, h.y]); }
    }
    s.bodies = s.bodies.filter(b => !b.dead); if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Worlds", K.line(90, s.eaten, s.total), 90], ["The sun", s.sun ? 70 : 0, 70], ["Speed", s.over === "win" ? K.speed(40, s.t / 60, 38, 60) : 0, 40]]; },
  bot(s, sk, r) {
    const P = [{ rd: 22, blind: .55, n: .5, skim: 0 }, { rd: 9, blind: 0, n: .18, skim: 0 }, { rd: 3, blind: 0, n: .04, skim: 1 }][sk], m = s.m || (s.m = {}), h = s.h, i = K.idle(), R = 230 / s.z; i.down = true;
    if (m.a === undefined || s.t % P.rd === 0) {
      let tg = null, bv = -1; const near = sk && s.bodies.filter(b => b.k !== "dust" && b.k !== "sun" && b.r < h.r).length, gapOK = () => true; for (const b of s.bodies) { const d = Math.max(1, Math.hypot(b.x - h.x, b.y - h.y) - h.r - b.r); let v; if (b.r < h.r * (sk === 2 && b.k === "sun" ? .97 : .99) || b.got) v = (b.r * b.r + 8 + (b.k === "sun" ? (sk && near && s.t < (sk === 2 ? 40 : 46) * 60 && !(sk === 2 && h.r < b.r * 1.06) ? -b.r * b.r : 9e5) : b.k !== "dust" ? h.r * h.r * .12 : 0)) / (d + 14 / s.z); else if ((P.skim || (sk && b.k === "sun" && s.t > 2400)) && b.r < h.r * 1.35 && gapOK(b)) v = (b.r * b.r * .55) / (d + 90 / s.z); else continue; if (d > R * (sk === 0 ? 1.3 : 2.2)) v *= .15; if (sk && b.id === m.id) v *= 1.4; if (v > bv) { bv = v; tg = b; } } m.id = tg ? tg.id : 0;
      let ax = 0, ay = 0; if (tg) { const dx = tg.x - h.x, dy = tg.y - h.y, d = Math.hypot(dx, dy); if (!tg.got && tg.r >= h.r * (sk === 2 && tg.k === "sun" ? .97 : 1)) { const gap = d - h.r - tg.r, w = h.r * s.o.band * (tg.k === "sun" ? .85 : .62) + 2, t = K.clamp((gap - w) / (h.r * .6), -1, 1); ax = dx / d * t - dy / d * .55; ay = dy / d * t + dx / d * .55; } else { ax = dx / d; ay = dy / d; } } else { const d = Math.hypot(h.x, h.y); ax = -h.x / d; ay = -h.y / d; }
      if (r() >= P.blind) for (const b of s.bodies) if (b.r >= h.r && !b.got && b !== tg) { const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy), gap = d - h.r - b.r, w = h.r * (sk === 2 ? (b.k === "sun" ? 1.3 : .7) : sk === 0 && b.k === "sun" ? .5 : 1.2) + 6; if (gap < w) { const k = (1 - gap / w) * 1.9; ax += dx / d * k + (-dy / d) * k * .4; ay += dy / d * k + dx / d * k * .4; } }
      m.a = Math.atan2(ay, ax) + K.gauss(r) * P.n; m.m = K.clamp(Math.hypot(ax, ay), .35, 1);
    }
    const wx = Math.cos(m.a) * 46 * m.m, wy = Math.sin(m.a) * 46 * m.m, st = s.stick || { x: 0, y: 0 }; i.dx = (wx - st.x) * .5; i.dy = (wy - st.y) * .5; i.x = 195 + wx; i.y = 650 + wy; return i;
  },
};
