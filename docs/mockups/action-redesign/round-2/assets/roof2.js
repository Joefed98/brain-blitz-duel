/* Roofbound, round 2: direction B, the 3D cave corridor, with runs on all four walls. The camera sits behind Captain
   Joulz and rolls so the wall he runs on is always down: swipe left or right to move to the next wall round, swipe up
   to flip to the opposite one. Lit cave rock (basalt plates, strata, glowing veins and crystals), lava cracks along the
   floor's edges and lava pools that light the walls and roof, warm fog into the depth, embers and boot sparks. */
(function () {
  "use strict";
  const AR = window.AR;
  const R = (AR.roof2 = {});
  const S_ = 1.6, CH = 0.55; // the corridor's half-size and corner chamfer
  const SEG = 1.1, SPEED = 9, HERO_Z = 2.5, ZMAX = 48;
  R.PERIOD = 6.2;

  /* Walls: 0 floor, 1 right wall, 2 roof, 3 left wall. Each move: at, from, to. */
  R.MOVES = [
    { at: 1.35, to: 1, kind: "side" },
    { at: 3.3, to: 2, kind: "side" },
    { at: 5.3, to: 0, kind: "flip" },
  ];
  R.MOVE_T = 0.32; R.CAM_T = 0.5;
  /* Hazards by the time they pass the Captain. wall: 0..3; kind: spikes or lava (floor only). */
  R.HAZ = [
    { wall: 0, kind: "spikes", a: 1.75, b: 2.2 },
    { wall: 1, kind: "spikes", a: 3.75, b: 4.15 },
    { wall: 0, kind: "lava", a: 3.9, b: 5.25 },
    { wall: 2, kind: "spikes", a: 5.75, b: 6.1 },
  ];
  const ANG = (w) => w * Math.PI / 2; // turns the floor's down onto wall w's down

  /* The Captain's wall and roll at time t; cam lags the hero a little. */
  R.state = function (t, moves) {
    moves = moves || R.MOVES;
    let wall = 0, th = 0, thC = 0, k = -1, kind = null, from = 0, since = 9, thAbs = 0;
    for (const m of moves) {
      const d = m.kind === "flip" ? -Math.PI : -Math.PI / 2 * (((m.to - wall + 4) % 4) === 1 ? 1 : -1);
      if (t >= m.at + R.MOVE_T) { from = wall; wall = m.to; thAbs += d; since = t - m.at - R.MOVE_T; }
      else if (t >= m.at) { k = AR.ease((t - m.at) / R.MOVE_T); kind = m.kind; from = wall; th = thAbs + d * k; thC = thAbs + d * AR.ease(AR.clamp((t - m.at) / R.CAM_T, 0, 1)); return { wall, to: m.to, from, k, kind, th, thC, since: 0, moving: true, d }; }
      else break;
    }
    thC = thAbs;
    return { wall, th: thAbs, thC, k: -1, since, moving: false };
  };
  // exact camera roll with the lag, from the move list
  function camRoll(t, moves) {
    let th = 0, wall = 0;
    for (const m of moves) {
      if (t < m.at) break;
      const d = m.kind === "flip" ? -Math.PI : -Math.PI / 2 * (((m.to - wall + 4) % 4) === 1 ? 1 : -1);
      th += d * AR.ease(AR.clamp((t - m.at) / R.CAM_T, 0, 1));
      wall = m.to;
    }
    return th;
  }
  R.camRoll = camRoll;

  function hash(a, b, c) {
    let x = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    x = (x ^ (x >>> 16)) >>> 0;
    return x / 4294967296;
  }
  /* The cross-section's eight corners for ring j (jittered by the ring's place in the world). */
  function ring(j) {
    const a = S_, c = CH;
    const base = [[-a + c, -a], [a - c, -a], [a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c]];
    return base.map(([x, y], i) => {
      const jx = (hash(j, i, 1) - 0.5) * 0.22, jy = (hash(j, i, 2) - 0.5) * 0.22;
      // running faces stay flat: keep the axis the face lies along
      return [x + (Math.abs(x) > a - 0.01 ? 0 : jx), y + (Math.abs(y) > a - 0.01 ? 0 : jy)];
    });
  }
  // face i runs from corner i to i+1: 0 floor, 1 lower-right corner, 2 right wall, 3 upper-right, 4 roof, 5, 6 left wall, 7
  const FACE_WALL = { 0: 0, 2: 1, 4: 2, 6: 3 };
  const BASE = { 0: [46, 36, 36], 2: [58, 44, 46], 4: [44, 34, 40], 6: [56, 42, 46], c: [40, 31, 34] };
  const FOG = [74, 24, 12];

  /* The scene. o: { moves, haz, mouth: world z of a corridor's end (rings stop there), backdrop(ctx, vx, vy, th) } */
  R.scene = function (p, t, o) {
    o = o || {};
    const ctx = p.ctx, W = p.W, H = p.H;
    const moves = o.moves || R.MOVES, HAZ = o.haz || R.HAZ;
    const zc = (o.camT != null ? o.camT : t) * SPEED; // camera's place along the corridor
    const thC = camRoll(t, moves);
    const st = R.state(t, moves);
    const Fz = W * 0.92, H0 = H * 0.4;
    // camera sits between the axis and the Captain's wall, rolled with it
    const cs = Math.cos(thC), sn = Math.sin(thC);
    const camOff = 0.55;
    // the camera's world offset: the down direction of the rolled view times camOff
    const dn = rot([0, -1], -thC);
    const cX = dn[0] * camOff, cY = dn[1] * camOff;
    const shake = o.shake ? o.shake : 0;
    const P = (X, Y, z) => {
      const x = X - cX, y = Y - cY;
      const xr = x * cs - y * sn, yr = x * sn + y * cs;
      return { x: W / 2 + (Fz * xr) / z + shake * Math.sin(t * 70), y: H0 - (Fz * yr) / z + shake * Math.cos(t * 63), s: Fz / z };
    };
    const zw = (tt) => (tt - (o.camT != null ? o.camT : t)) * SPEED + HERO_Z; // relative z of a thing passing the hero at tt
    const lavaZ = HAZ.filter((h) => h.kind === "lava").map((h) => [zw(h.a), zw(h.b)]);
    const poolLight = (z) => {
      let v = 0;
      for (const [a, b] of lavaZ) { const d = z < a ? a - z : z > b ? z - b : 0; v += Math.exp(-d / 2.2); }
      return v;
    };
    // the depth: a warm glow at the vanishing point, or the backdrop past the corridor's mouth
    const vp = { x: W / 2, y: H0 };
    if (o.backdrop) o.backdrop(ctx, vp.x, vp.y, thC, t);
    else {
      ctx.fillStyle = "#1A0705"; ctx.fillRect(0, 0, W, H);
      const vg = ctx.createRadialGradient(vp.x, vp.y, 0, vp.x, vp.y, W * 0.6);
      vg.addColorStop(0, "rgba(255,170,80,.9)"); vg.addColorStop(0.12, "rgba(230,90,30,.55)"); vg.addColorStop(0.45, "rgba(110,30,12,.25)"); vg.addColorStop(1, "rgba(30,8,5,0)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    const j0 = Math.floor((zc - 0.5) / SEG), jEnd = o.mouth != null ? Math.floor((o.mouth + 0) / SEG) : Infinity;
    const items = [];
    for (const h of HAZ) if (h.kind === "spikes") {
      for (let tt = h.a; tt <= h.b + 1e-6; tt += 0.12) for (const u of [-0.75, -0.25, 0.25, 0.75]) items.push({ z: zw(tt) + (hash(Math.round(tt * 100), u * 10, 3) - 0.5) * 0.3, u: u + (hash(Math.round(tt * 100), u * 10, 4) - 0.5) * 0.18, wall: h.wall, hgt: 0.45 + hash(Math.round(tt * 100), u * 10, 5) * 0.3 });
    }
    items.sort((a, b) => b.z - a.z);
    let ii = 0;
    for (let j = Math.min(jEnd - 1, j0 + Math.ceil(ZMAX / SEG)); j >= j0; j--) {
      const z1 = j * SEG - zc, z2 = z1 + SEG;
      if (z2 < 0.3) continue;
      const za = Math.max(0.3, z1);
      const r1 = ring(j), r2 = ring(j + 1);
      const fogK = Math.pow(AR.clamp(za / ZMAX, 0, 1), 0.75);
      const pl = poolLight((z1 + z2) / 2);
      // spikes further than this segment first
      while (ii < items.length && items[ii].z > z2) { spike(ctx, P, items[ii], poolLight(items[ii].z), t); ii++; }
      for (let f = 0; f < 8; f++) {
        const A1 = r1[f], B1 = r1[(f + 1) % 8], A2 = r2[f], B2 = r2[(f + 1) % 8];
        const base = FACE_WALL[f] != null ? BASE[f] : BASE.c;
        const isFloor = f === 0 || f === 1 || f === 7;
        const inLava = isFloor && lavaZ.some(([a, b]) => (z1 + z2) / 2 > a && (z1 + z2) / 2 < b);
        // two plates across the face
        for (let q = 0; q < 2; q++) {
          const u0 = q / 2, u1 = (q + 1) / 2;
          const a1 = mix2(A1, B1, u0), b1 = mix2(A1, B1, u1), a2 = mix2(A2, B2, u0), b2 = mix2(A2, B2, u1);
          const pa1 = P(a1[0], a1[1], za), pb1 = P(b1[0], b1[1], za), pb2 = P(b2[0], b2[1], z2), pa2 = P(a2[0], a2[1], z2);
          if (inLava) { lavaQuad(ctx, pa1, pb1, pb2, pa2, t, j, f * 2 + q, fogK, za); continue; }
          const midY = (a1[1] + b1[1]) / 2;
          const n = hash(j, f, q);
          const lav = 0.75 * Math.exp(-(midY + S_) / 0.9) + 1.25 * (o.poolK == null ? 1 : o.poolK) * pl * (f === 0 ? 0.3 : 1);
          const amb = 0.42 + (n - 0.5) * 0.28 + (j % 3 === 0 ? -0.05 : 0);
          const rr = base[0] * (amb + lav * 1.35), gg = base[1] * (amb + lav * 0.55), bb = base[2] * (amb + lav * 0.18);
          ctx.fillStyle = fogMix(rr, gg, bb, fogK);
          quad(ctx, pa1, pb1, pb2, pa2);
        }
        if (inLava) continue;
        // strata and plate seams
        const sw = Math.max(0.5, 1.6 * P(0, 0, za).s / 90);
        ctx.strokeStyle = `rgba(14,8,8,${0.55 * (1 - fogK)})`; ctx.lineWidth = sw;
        const p1 = P(A1[0], A1[1], za), p2 = P(B1[0], B1[1], za);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        if (hash(j, f, 9) < 0.35) {
          // a crack across the plate
          const u = 0.2 + hash(j, f, 10) * 0.6, c1 = P(...mix2(A1, B1, u), za), c2 = P(...mix2(A2, B2, u + 0.15), z2);
          ctx.strokeStyle = `rgba(10,6,6,${0.6 * (1 - fogK)})`; ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo((c1.x + c2.x) / 2 + 2, (c1.y + c2.y) / 2); ctx.lineTo(c2.x, c2.y); ctx.stroke();
        }
        // molten veins on the walls
        if ((f === 2 || f === 6) && za > 1.6 && hash(j, f, 11) < 0.3) {
          const v1 = P(...mix2(A1, B1, 0.25 + hash(j, f, 12) * 0.2), za), v2 = P(...mix2(A2, B2, 0.45 + hash(j, f, 13) * 0.3), z2);
          ctx.strokeStyle = `rgba(255,${120 + Math.round(60 * Math.sin(t * 3 + j))},40,${0.85 * (1 - fogK)})`; ctx.lineWidth = sw * 1.3;
          ctx.shadowColor = "rgba(255,120,40,.9)"; ctx.shadowBlur = 6;
          ctx.beginPath(); ctx.moveTo(v1.x, v1.y); ctx.lineTo(v2.x, v2.y); ctx.stroke(); ctx.shadowBlur = 0;
        }
      }
      // lava cracks along both floor edges (the glow below)
      for (const f of [1, 7]) {
        if (za < 1.4) continue;
        const m1 = P(...mix2(r1[f], r1[(f + 1) % 8], 0.5), za), m2 = P(...mix2(r2[f], r2[(f + 1) % 8], 0.5), z2);
        ctx.strokeStyle = `rgba(255,${150 + Math.round(40 * Math.sin(t * 4 + j * 0.7))},60,${0.95 * (1 - fogK * 0.7)})`;
        ctx.lineWidth = Math.min(5, Math.max(1, 3.4 * P(0, 0, za).s / 90));
        ctx.shadowColor = "rgba(255,110,30,1)"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke(); ctx.shadowBlur = 0;
      }
      // crystals on the upper corners now and then
      if (j % 7 === 3) crystal(ctx, P, r1, j % 2 ? 3 : 5, za, fogK, t);
      // the mouth's rim on the last ring
      if (j === jEnd - 1) rim(ctx, P, r2, z2);
    }
    while (ii < items.length) { if (items[ii].z > 0.4) spike(ctx, P, items[ii], poolLight(items[ii].z), t); ii++; }
    // embers rising off the lava (up in the world), streaming past
    for (let i = 0; i < 46; i++) {
      const z = (((i * 1.37 - t * SPEED * 0.85) % 34) + 34) % 34 + 0.7;
      const X = ((i * 0.613) % 2.8) - 1.4, Y = -S_ + ((i * 0.37 + t * 0.6) % 3.0);
      const q = P(X, Y, z);
      const a = AR.clamp(1 - z / 34, 0, 1) * (0.5 + 0.5 * Math.sin(t * 9 + i));
      const sz = Math.max(1, q.s * 0.025);
      ctx.fillStyle = `rgba(255,${170 + (i % 3) * 25},90,${a})`;
      ctx.fillRect(q.x, q.y, sz, sz * 2.2);
    }
    return { P, st, thC, H0, Fz, zw, poolLight };
  };

  /* The Captain on his wall (or between walls) with boot sparks. */
  R.hero = function (p, t, sc, o) {
    o = o || {};
    const ctx = p.ctx, W = p.W;
    const st = sc.st, S = W * 0.36;
    // his world place: on the wall's centre line, or moving between walls
    let pos, th;
    const wallPos = (w) => rot([0, -S_], ANG(w));
    if (st.moving) {
      const a = wallPos(st.from), b = wallPos(st.to);
      if (st.kind === "flip") pos = mix2(a, b, st.k);
      else { const m = mix2(a, b, st.k); const bow = 1 - 0.32 * Math.sin(Math.PI * st.k); pos = [m[0] * bow * 1.25, m[1] * bow * 1.25]; }
      th = st.th;
    } else { pos = wallPos(st.wall); th = st.th; }
    if (o.pos) pos = o.pos;
    const z = o.z || HERO_Z;
    const q = sc.P(pos[0], pos[1], z);
    const k = HERO_Z / z;
    const rotS = sc.thC - th; // the hero's tilt on screen
    // shadow on the wall under him
    if (!st.moving && !o.noShadow) {
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(q.x, q.y, S * 0.2 * k, S * 0.045 * k, rotS, 0, Math.PI * 2); ctx.fill();
    }
    if (o.draw) o.draw(ctx, q, S * k, rotS);
    else AR.captainBack(ctx, q.x, q.y, S * k, t * 14, { t, rot: -rotS });
    // boot sparks trailing back toward the camera
    if (!st.moving && !o.noSparks) {
      for (let i = 0; i < 10; i++) {
        const u = ((t * 3.2 + i * 0.13) % 1);
        const sx = q.x + Math.cos(-rotS + Math.PI / 2) * 0 + (hash(i, 1, Math.floor(t * 3.2 + i * 0.13)) - 0.5) * S * 0.5 * u;
        const sy = q.y + u * S * 0.35;
        ctx.fillStyle = `rgba(255,${200 - i * 6},120,${(1 - u) * 0.9})`;
        ctx.fillRect(sx, sy - u * u * S * 0.25, 2, 2);
      }
    }
    return { q, S: S * k, rotS };
  };

  function spike(ctx, P, it, pl, t) {
    const z = it.z;
    if (z < 0.5 || z > ZMAX) return;
    const fogK = Math.pow(AR.clamp(z / ZMAX, 0, 1), 0.75);
    const w = it.wall, n = rot([0, 1], ANG(w)), along = rot([1, 0], ANG(w)), base = rot([0, -S_], ANG(w));
    const bx = base[0] + along[0] * it.u * S_, by = base[1] + along[1] * it.u * S_;
    const hw = 0.17;
    const L = P(bx - along[0] * hw, by - along[1] * hw, z), Rr = P(bx + along[0] * hw, by + along[1] * hw, z);
    const B = P(bx, by, z + 0.22), T = P(bx + n[0] * it.hgt, by + n[1] * it.hgt, z);
    // the dark side and the lit side, a glowing tip
    ctx.fillStyle = fogMix(36 + pl * 40, 26, 30, fogK);
    ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(T.x, T.y); ctx.lineTo(B.x, B.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = fogMix(92 + pl * 90, 60 + pl * 20, 58, fogK);
    ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(T.x, T.y); ctx.lineTo(Rr.x, Rr.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(255,120,60,${0.75 * (1 - fogK)})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(T.x, T.y); ctx.lineTo(Rr.x, Rr.y); ctx.stroke();
    ctx.fillStyle = `rgba(255,210,150,${0.9 * (1 - fogK)})`; ctx.beginPath(); ctx.arc(T.x, T.y, Math.max(0.8, 0.035 * T.s), 0, Math.PI * 2); ctx.fill();
  }
  function crystal(ctx, P, r, f, z, fogK, t) {
    const a = r[f], b = r[(f + 1) % 8], m = mix2(a, b, 0.5);
    const q = P(m[0], m[1], z);
    const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.s * 0.9);
    const pulse = 0.7 + 0.3 * Math.sin(t * 2 + z);
    glow.addColorStop(0, `rgba(120,230,255,${0.45 * pulse * (1 - fogK)})`); glow.addColorStop(1, "rgba(120,230,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(q.x, q.y, q.s * 0.9, 0, Math.PI * 2); ctx.fill();
    const cdir = Math.atan2(-m[1], m[0]) + Math.PI; // pointing inward-ish on screen is fine at this size
    for (let i = 0; i < 4; i++) {
      const ang = cdir + (i - 1.5) * 0.35, len = q.s * (0.22 + (i % 2) * 0.12), wd = q.s * 0.05;
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang);
      ctx.fillStyle = `rgba(${150 + i * 20},235,255,${0.9 * (1 - fogK)})`;
      ctx.beginPath(); ctx.moveTo(-wd, 0); ctx.lineTo(0, -len); ctx.lineTo(wd, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  function rim(ctx, P, r, z) {
    if (z < 0.3) return;
    ctx.strokeStyle = "rgba(255,200,120,.55)"; ctx.lineWidth = Math.max(1, 3 * P(0, 0, z).s / 90);
    ctx.beginPath(); r.forEach(([x, y], i) => { const q = P(x, y, z); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.stroke();
  }
  function lavaQuad(ctx, a, b, c, d, t, j, s, fogK, za) {
    const g = ctx.createLinearGradient(a.x, a.y, d.x, d.y);
    const ph = Math.sin(t * 2.4 + j * 0.9 + s);
    g.addColorStop(0, `rgb(255,${Math.round(150 + 50 * ph)},60)`); g.addColorStop(1, `rgb(240,${Math.round(90 + 30 * ph)},30)`);
    ctx.fillStyle = g; quad(ctx, a, b, c, d);
    // dark crust islands drifting on it
    if (za > 2.5 && hash(j, s, 21) < 0.55) {
      const u = hash(j, s, 22), v = hash(j, s, 23);
      const x = a.x + (b.x - a.x) * u + (d.x - a.x) * v, y = a.y + (b.y - a.y) * u + (d.y - a.y) * v;
      const rr = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y) * 0.18);
      ctx.fillStyle = `rgba(90,24,10,${0.7 * (1 - fogK)})`; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = `rgba(255,240,190,${0.18 + 0.12 * ph})`; quad(ctx, a, b, c, d);
  }
  function quad(ctx, a, b, c, d) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
  function mix2(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  function rot(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }
  function fogMix(r, g, b, k) {
    r = Math.min(255, r); g = Math.min(255, g); b = Math.min(255, b);
    return `rgb(${Math.round(r + (FOG[0] - r) * k)},${Math.round(g + (FOG[1] - g) * k)},${Math.round(b + (FOG[2] - b) * k)})`;
  }
  R.rot = rot; R.HERO_Z = HERO_Z; R.SPEED = SPEED; R.S = S_;
})();
