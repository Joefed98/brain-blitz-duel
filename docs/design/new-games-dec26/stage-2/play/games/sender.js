/* Return to Sender. Hold: gravity under the thumb bends missiles round it. Lift: they fly off the way they point.
   A missile that finds the ship that fired it destroys that ship outright. */
G.sender = {
  id: "sender", n: 2, name: "Return to Sender", cat: "Action", time: 75, hint: "Hold to bend them round. Lift to let go.",
  R: 100, HOLD: 160, COOL: 45,
  LV: [{ sp: 1.55, gap: 1.35, hp: 1, hold: 220, extra: 0 }, { sp: 1.95, gap: 1, hp: 1, hold: 170, extra: 0 }, { sp: 2.3, gap: .84, hp: 2, hold: 150, extra: 1 }, { sp: 2.65, gap: .7, hp: 2, hold: 125, extra: 2 }],
  create(seed, level) {
    const r = K.rng(seed), o = this.LV[K.lv(level)], waves = [];
    const base = [["g"], ["g", "g"], ["g", "w"], ["w", "h", "g"], ["g", "w", "h", "g"], ["F"]];
    base.forEach((b, wi) => { const list = b.slice(); if (wi > 1 && wi < 5 && o.extra > (wi % 2)) list.push("g"); const n = list.length, slots = K.shuffle(r, [...Array(n).keys()]);
      waves.push(list.map((k, i) => ({ k, col: (slots[i] + .5) / n, row: K.ri(r, 0, 1), dir: r() < .5 ? -1 : 1, first: 50 + i * 55, a: r() * 6 }))); });
    return { t: 0, level, o, waves, wi: -1, ships: [], ms: [], well: null, cool: 0, heat: 0, domes: [1, 1, 1], total: waves.flat().length, killed: 0, own: 0, ev: [], over: null, acted: false, id: 1, r, gapT: 0, col: 0 };
  },
  dome: (k) => ({ x: 75 + k * 120, y: 742 }),
  SR: { g: 30, w: 35, h: 35, F: 62 }, HP: { g: 1, w: 2, h: 2, F: 6 },
  step(s, i) {
    s.ev = []; if (s.over) return; s.t++; const o = s.o;
    if (s.cool > 0) s.cool--;
    if (i.down && !s.cool) { if (!s.well) { s.well = { x: i.x, y: i.y, t: 0 }; s.acted = true; s.ev.push(["well", i.x, i.y]); } s.well.x = K.clamp(i.x, 10, 380); s.well.y = K.clamp(i.y, 90, 760); s.well.t++; if (s.well.t > o.hold) { s.ev.push(["snap", s.well.x, s.well.y]); s.well = null; s.cool = 60; } }
    else if (s.well) { s.ev.push(["free", s.well.x, s.well.y, s.ms.filter(m => m.orb).length]); s.well = null; s.cool = 4; }
    if (!s.ships.length) { if (s.wi >= s.waves.length - 1) { s.over = "win"; s.cause = "clear"; s.ev.push(["win", 195, 200]); return; } if (++s.gapT > 40) { s.gapT = 0; s.wi++; s.ev.push(["wave", 195, 200, s.wi]); s.ships = s.waves[s.wi].map(w => ({ ...w, id: s.id++, x: w.col * 390, y: -70, ty: w.k === "F" ? 150 : 95 + w.row * 85, hp: w.k === "g" ? 1 : this.HP[w.k] * (w.k === "F" ? o.hp : 1), max: w.k === "g" ? 1 : this.HP[w.k] * (w.k === "F" ? o.hp : 1), fire: w.first, col: s.col++ % 5, hit: 0, bx: w.col * 390 })); } }
    for (const q of s.ships) {
      q.a += .012; q.y += (q.ty - q.y) * .05; q.x = K.clamp(q.bx + Math.sin(q.a) * (q.k === "F" ? 60 : 34) * q.dir, 34, 356); if (q.hit) q.hit--;
      if (--q.fire <= 0 && s.ms.length < 7 + o.extra) {
        const up = [0, 1, 2].filter(k => s.domes[k]); if (up.length) {
          const shots = q.k === "w" ? 2 : q.k === "F" ? 3 : 1;
          for (let k = 0; k < shots; k++) { const d = this.dome(up[Math.floor(s.r() * up.length)]), oy = q.y + this.SR[q.k] - 4, ox = q.x + (k - (shots - 1) / 2) * 26; const sp = o.sp * (q.k === "h" ? .72 : 1); s.ms.push({ id: s.id++, x: ox, y: oy, a: Math.atan2(d.y - oy, d.x - ox), sp, own: q.id, col: q.col, big: q.k === "h", sw: 0, orb: false, yours: false, tr: [] }); s.ev.push(["fire", ox, oy, q.col]); }
        }
        q.fire = Math.round((q.k === "F" ? 150 : q.k === "w" ? 190 : q.k === "h" ? 170 : 150) * o.gap);
      }
    }
    const w = s.well;
    for (const m of s.ms) {
      if (w) {
        const dx = w.x - m.x, dy = w.y - m.y, d = Math.hypot(dx, dy) || 1, to = Math.atan2(dy, dx);
        if (d < this.R || m.orb) {
          if (!m.orb) { m.orb = true; m.side = Math.sin(K.angDiff(m.a, to)) >= 0 ? 1 : -1; m.r0 = K.clamp(Math.abs(Math.sin(K.angDiff(m.a, to))) * d, 26, this.R - 18); m.pa = Math.atan2(-dy, -dx); m.sw = 0; m.v0 = m.v0 || m.sp; s.ev.push(["catch", m.x, m.y, m.col]); }
          const tan = to - m.side * Math.PI / 2, want = tan + m.side * K.clamp((d - m.r0) / m.r0 * 1.1, -.9, .9), df = K.angDiff(m.a, want), mt = m.sp / Math.max(22, m.r0) * 2.1 + .02;
          m.a += K.clamp(df, -mt, mt); const pa = Math.atan2(-dy, -dx); m.sw += Math.abs(K.angDiff(m.pa, pa)); m.pa = pa; if (d > 14) m.sp = Math.min(m.v0 * 2.4, m.sp * 1.0052);
          if (m.sw > 1.2) m.yours = true;
          if (d < 13) { m.dead = 1; s.ev.push(["boom", m.x, m.y, 1]); s.well = null; s.cool = 60; break; }
        }
      } else if (m.orb) m.orb = false;
      m.x += Math.cos(m.a) * m.sp; m.y += Math.sin(m.a) * m.sp; m.tr.push([m.x, m.y]); if (m.tr.length > 14) m.tr.shift();
      if (m.x < -30 || m.x > 420 || m.y < -40 || m.y > 830) { m.dead = 1; continue; }
      if (m.yours) for (const q of s.ships) if (!m.dead && Math.hypot(q.x - m.x, q.y - m.y) < this.SR[q.k] + 9) {
        m.dead = 1; const own = q.id === m.own, laps = m.sw / (Math.PI * 2); let dmg = laps >= 1 ? 2 : 1; if (own) dmg = q.k === "F" ? 2 : 9; q.hp -= dmg; q.hit = 16; s.ev.push([own ? "sender" : "hit", m.x, m.y, m.col]);
        if (own && q.k === "F") s.fo = (s.fo || 0) + 1; if (q.hp <= 0) { q.dead = 1; s.killed++; if (own || (q.k === "F" && (s.fo || 0) >= 2)) s.own++; s.ev.push(["ship", q.x, q.y, q.k, own ? 1 : 0]); }
      }
      if (!m.dead) for (let k = 0; k < 3; k++) if (s.domes[k]) { const d = this.dome(k); if (Math.hypot(d.x - m.x, d.y - m.y) < 40) { m.dead = 1; s.domes[k] = 0; s.ev.push(["dome", d.x, d.y, k]); if (!s.domes.some(Boolean)) { s.over = "loss"; s.cause = "city"; } } }
      if (!m.dead && m.y > 778) { m.dead = 1; s.ev.push(["boom", m.x, m.y, 0]); }
    }
    for (let a = 0; a < s.ms.length; a++) for (let b = a + 1; b < s.ms.length; b++) { const p = s.ms[a], q = s.ms[b]; if (!p.dead && !q.dead && (p.yours || q.yours) && Math.hypot(p.x - q.x, p.y - q.y) < 12) { p.dead = q.dead = 1; s.ev.push(["boom", p.x, p.y, 1]); } }
    s.ms = s.ms.filter(m => !m.dead); s.ships = s.ships.filter(q => !q.dead);
    if (!s.over && s.t >= this.time * 60) { s.over = "loss"; s.cause = "time"; }
  },
  score(s) { return [["Ships", K.line(130, s.killed, s.total), 130], ["To sender", K.line(50, s.own, s.total), 50], ["City", s.over === "win" ? K.line(20, s.domes.filter(Boolean).length, 3) : 0, 20]]; },
  bot(s, sk, r) {
    const P = [{ err: 34, rd: 26, tol: .30, react: 14 }, { err: 14, rd: 12, tol: .11, react: 6 }, { err: 5, rd: 5, tol: .045, react: 2 }][sk], m = s.m || (s.m = { st: 0, wait: 0 }), i = K.idle();
    if (s.cool > 6 || m.wait > 0) { m.wait--; return i; }
    if (!s.well) {
      let b = null; for (const q of s.ms) if (!q.yours && q.y > 190 && (!b || q.y > b.y)) b = q; if (!b || b.y < 260 && sk < 2 && r() < .9) return i;
      const ah = 46 + b.sp * 6, px = b.x + Math.cos(b.a) * ah, py = b.y + Math.sin(b.a) * ah, sd = (b.x < 195 ? 1 : -1) * 44; m.x = K.clamp(px - Math.sin(b.a) * sd + K.gauss(r) * P.err, 40, 350); m.y = K.clamp(py + Math.cos(b.a) * sd + K.gauss(r) * P.err, 120, 680); m.id = b.id; m.rel = 0;
      i.down = true; i.x = m.x; i.y = m.y; return i;
    }
    i.down = true; i.x = m.x; i.y = m.y; const orb = s.ms.filter(q => q.orb);
    if (m.rel) { if (--m.rel <= 0) { i.down = false; m.wait = P.rd; } return i; }
    if (!orb.length) { if (s.well.t > 60) { i.down = false; m.wait = P.rd; } return i; }
    let ok = false; const late = s.well.t > s.o.hold - 25;
    for (const q of orb) { if (q.sw < 1.3) continue; for (const e of s.ships) { const own = e.id === q.own; if (sk === 2 && !own && !late && s.well.t < s.o.hold * .7 && s.ships.some(z => z.id === q.own)) continue; const T = Math.hypot(e.x - q.x, e.y - q.y) / q.sp, ex = K.clamp(e.bx + Math.sin(e.a + .012 * T) * (e.k === "F" ? 60 : 34) * e.dir, 34, 356), an = Math.atan2(e.y - q.y, ex - q.x), lead = q.side * q.sp / q.r0 * P.react * .6; if (Math.abs(K.angDiff(q.a + (sk ? lead : 0), an)) < P.tol + this.SR[e.k] / Math.hypot(e.x - q.x, e.y - q.y) * .5) ok = true; } }
    if (ok) m.rel = Math.max(1, Math.round(P.react * .6 + K.gauss(r) * P.react * .5)); else if (late) { if (sk === 0 || orb.every(q => Math.sin(q.a) < 0)) m.rel = 1; }
    return i;
  },
};
