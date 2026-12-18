/* Roofbound, round 4: round 3's cave, lava and light exactly, with the camera brought in close: just behind Captain
   Joulz and slightly above his head, on the corridor's axis, so he sits low in the frame and large, with the corridor
   ahead (and the hazards coming down it) filling the frame above him. Display only. Round 3's notes follow.
   Round 3: round 2's 3D cave corridor on four walls (the same moves, hazards and camera roll), with the art
   pushed further. Dark basalt in today's palette, each plate shaded across its width by the lava light; two lava
   gutters running the length of the floor's corners that light the floor and walls from below; lava pools with a
   drifting crust; obsidian spikes with hot tips; stalactites and teal crystal clusters on the upper corners, the
   crystals lighting the rock round them; a bloom pass over everything molten, deep warm fog, rising embers with
   streaks, heat haze and a vignette. Captain Joulz is drawn closer to the camera (display only: his place in the run,
   the hazards' timing and his hit box are round 2's). */
(function () {
  "use strict";
  const AR = window.AR;
  const R = (AR.roof4 = {});
  const S_ = 1.6, CH = 0.55; // the corridor's half-size and corner chamfer
  const SEG = 1.1, SPEED = 9, HERO_Z = 2.5, ZMAX = 48;
  R.PERIOD = 6.2;

  /* Walls: 0 floor, 1 right wall, 2 roof, 3 left wall. Each move: at, from, to. */
  R.MOVES = [
    { at: 1.55, to: 3, kind: "side" },
    { at: 3.6, to: 0, kind: "side" },
  ];
  R.MOVE_T = 0.32; R.CAM_T = 0.32; // the camera rolls with him, no lag
  /* Hazards by the time they pass the Captain. wall: 0..3; kind: spikes or lava (floor only). */
  R.HAZ = [
    { wall: 0, kind: "spikes", a: 1.95, b: 2.2 },
    { wall: 0, kind: "lava", a: 2.3, b: 3.3 },
    { wall: 1, kind: "spikes", a: 2.6, b: 2.85 },
    { wall: 3, kind: "spikes", a: 4.6, b: 4.85 },
    { wall: 1, kind: "spikes", a: 5.1, b: 5.35 },
    { wall: 2, kind: "spikes", a: 5.7, b: 5.9 },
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
  const BASE = { 0: [44, 35, 36], 2: [50, 39, 42], 4: [38, 31, 36], 6: [50, 39, 42], c: [36, 29, 32] };
  const FOG = [62, 19, 10];
  const GUT = [[1.6 - 0.55 / 2, -1.6 + 0.55 / 2], [-1.6 + 0.55 / 2, -1.6 + 0.55 / 2]]; // the gutters' centre lines

  /* The scene. o: { moves, haz, mouth: world z of a corridor's end (rings stop there), backdrop(ctx, vx, vy, th) } */
  R.scene = function (p, t, o) {
    o = o || {};
    const ctx = p.ctx, W = p.W, H = p.H;
    const moves = o.moves || R.MOVES, HAZ = o.haz || R.HAZ;
    const zc = (o.camT != null ? o.camT : t) * SPEED; // camera's place along the corridor
    const thC = camRoll(t, moves);
    const st = R.state(t, moves);
    const Fz = W * 0.92, H0 = H * 0.3;
    // the Captain's depth: his feet land at 0.9 H on every phone (camera 1.6 above the floor, on the axis)
    const HZ = (Fz * 1.6) / (0.6 * H);
    // camera sits between the axis and the Captain's wall, rolled with it
    const cs = Math.cos(thC), sn = Math.sin(thC);
    const camOff = 0; // on the axis: 1.6 above his wall, his head at about 1.0
    // the camera's world offset: the down direction of the rolled view times camOff
    const dn = rot([0, -1], -thC);
    const cX = dn[0] * camOff, cY = dn[1] * camOff;
    const shake = o.shake ? o.shake : 0;
    const P = (X, Y, z) => {
      const x = X - cX, y = Y - cY;
      const xr = x * cs - y * sn, yr = x * sn + y * cs;
      return { x: W / 2 + (Fz * xr) / z + shake * Math.sin(t * 70), y: H0 - (Fz * yr) / z + shake * Math.cos(t * 63), s: Fz / z };
    };
    const zw = (tt) => (tt - (o.camT != null ? o.camT : t)) * SPEED + HZ; // relative z of a thing passing the hero at tt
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
      ctx.fillStyle = "#120504"; ctx.fillRect(0, 0, W, H);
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
        if (!inLava && (f === 1 || f === 7)) { gutter(ctx, P, A1, B1, A2, B2, za, z2, t, j, fogK); continue; }
        // two plates across the face
        for (let q = 0; q < 2; q++) {
          const u0 = q / 2, u1 = (q + 1) / 2;
          const a1 = mix2(A1, B1, u0), b1 = mix2(A1, B1, u1), a2 = mix2(A2, B2, u0), b2 = mix2(A2, B2, u1);
          const pa1 = P(a1[0], a1[1], za), pb1 = P(b1[0], b1[1], za), pb2 = P(b2[0], b2[1], z2), pa2 = P(a2[0], a2[1], z2);
          if (inLava) { lavaQuad(ctx, pa1, pb1, pb2, pa2, t, j, f * 2 + q, fogK, za); continue; }
          const n = hash(j, f, q);
          const amb = 0.36 + (n - 0.5) * 0.24 + (j % 3 === 0 ? -0.05 : 0);
          const cry = crystalLight(j, f);
          const col = (pt) => {
            const lav = 0.55 * Math.exp(-(pt[1] + S_) / 0.8) + gutLight(pt) + 1.25 * (o.poolK == null ? 1 : o.poolK) * pl * (f === 0 ? 0.3 : 1);
            return fogMix(base[0] * (amb + lav * 1.5) + cry * 18, base[1] * (amb + lav * 0.62) + cry * 58, base[2] * (amb + lav * 0.2) + cry * 66, fogK);
          };
          const gA = P(...mix2(a1, a2, 0.5), (za + z2) / 2), gB = P(...mix2(b1, b2, 0.5), (za + z2) / 2);
          const lg = ctx.createLinearGradient(gA.x, gA.y, gB.x + 0.01, gB.y + 0.01);
          lg.addColorStop(0, col(a1)); lg.addColorStop(1, col(b1));
          ctx.fillStyle = lg;
          quad(ctx, pa1, pb1, pb2, pa2);
          if (za < 16) texture(ctx, pa1, pb1, pb2, pa2, j, f * 2 + q, fogK, gutLight(mix2(a1, b1, 0.5)) + pl);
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
      // crystals on the upper corners now and then
      if (j % 5 === 3) crystal(ctx, P, r1, j % 2 ? 3 : 5, za, fogK, t);
      if (j % 4 === 1 && za > 0.8) stalactite(ctx, P, r1, (j >> 2) % 2 ? 3 : 5, za, fogK, j);
      // the mouth's rim on the last ring
      if (j === jEnd - 1) rim(ctx, P, r2, z2);
    }
    while (ii < items.length) { if (items[ii].z > 0.4) spike(ctx, P, items[ii], poolLight(items[ii].z), t); ii++; }
    // bloom: everything molten glows past its own edge
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let j = j0 + 1; j < Math.min(jEnd, j0 + 26); j += 2) {
      const z = j * SEG - zc + SEG / 2;
      if (z < 0.6) continue;
      const fk = Math.pow(AR.clamp(z / ZMAX, 0, 1), 0.75);
      for (const g of GUT) {
        const q = P(g[0], g[1], z), r = q.s * 0.85;
        const bg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        bg.addColorStop(0, `rgba(255,120,40,${0.2 * (1 - fk)})`); bg.addColorStop(1, "rgba(255,80,20,0)");
        ctx.fillStyle = bg; ctx.fillRect(q.x - r, q.y - r, 2 * r, 2 * r);
      }
      const pk = poolLight(z);
      if (pk > 0.4) {
        const q = P(0, -S_, z), r = q.s * 2.2;
        const bg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        bg.addColorStop(0, `rgba(255,140,50,${0.22 * Math.min(1, pk) * (1 - fk)})`); bg.addColorStop(1, "rgba(255,90,20,0)");
        ctx.fillStyle = bg; ctx.fillRect(q.x - r, q.y - r, 2 * r, 2 * r);
      }
    }
    const vg2 = ctx.createRadialGradient(vp.x, vp.y, 0, vp.x, vp.y, W * 0.32);
    vg2.addColorStop(0, "rgba(255,150,70,.32)"); vg2.addColorStop(1, "rgba(255,90,30,0)");
    ctx.fillStyle = vg2; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // speed: faint streaks rushing out from the vanishing point
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 14; i++) {
      const ang = hash(i, 3, 7) * Math.PI * 2, ph = ((t * 2.2 + hash(i, 4, 7)) % 1);
      const r0 = W * (0.15 + ph * 0.7), r1 = r0 + W * 0.18;
      ctx.strokeStyle = `rgba(255,190,130,${0.10 * Math.sin(ph * Math.PI)})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(vp.x + Math.cos(ang) * r0, vp.y + Math.sin(ang) * r0); ctx.lineTo(vp.x + Math.cos(ang) * r1, vp.y + Math.sin(ang) * r1); ctx.stroke();
    }
    ctx.restore();
    // depth haze: the fog thickening towards the vanishing point
    const hz = ctx.createRadialGradient(vp.x, vp.y, 0, vp.x, vp.y, W * 0.5);
    hz.addColorStop(0, "rgba(120,40,18,.35)"); hz.addColorStop(0.6, "rgba(80,24,12,.1)"); hz.addColorStop(1, "rgba(60,18,10,0)");
    ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H);
    // embers rising off the lava (up in the world), streaming past with streaks
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 80; i++) {
      const z = (((i * 1.37 - t * SPEED * 0.85) % 34) + 34) % 34 + 0.7;
      const X = ((i * 0.613) % 2.8) - 1.4, Y = -S_ + ((i * 0.37 + t * 0.6) % 3.0);
      const q = P(X, Y, z), q2 = P(X, Y - 0.06, z + 0.5);
      const a = AR.clamp(1 - z / 34, 0, 1) * (0.55 + 0.45 * Math.sin(t * 9 + i));
      ctx.strokeStyle = `rgba(255,${150 + (i % 3) * 30},70,${a})`;
      ctx.lineWidth = Math.max(1, q.s * 0.02); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(q2.x, q2.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
    ctx.restore();
    // fine rock grain over the frame (a noise tile, soft-light)
    if (!R._grain) {
      const g = document.createElement("canvas"); g.width = g.height = 160; const gx = g.getContext("2d");
      const id = gx.createImageData(160, 160);
      for (let i = 0; i < id.data.length; i += 4) { const v = (hash(i, 9, 9) * 255) | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      gx.putImageData(id, 0, 0); R._grain = g;
    }
    ctx.save(); ctx.globalAlpha = 0.18; ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = ctx.createPattern(R._grain, "repeat"); ctx.fillRect(0, 0, W, H); ctx.restore();
    // heat shimmer low in the frame and the vignette
    const hs = ctx.createLinearGradient(0, H * 0.7, 0, H);
    hs.addColorStop(0, "rgba(255,110,40,0)"); hs.addColorStop(1, "rgba(255,110,40,.10)");
    ctx.fillStyle = hs; ctx.fillRect(0, H * 0.7, W, H * 0.3);
    const vig = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.42, W / 2, H * 0.48, Math.max(W, H) * 0.75);
    vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(6,2,2,.55)");
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
    return { P, st, thC, H0, Fz, zw, poolLight, HZ };
  };

  /* The Captain on his wall (or between walls) with boot sparks. */
  R.hero = function (p, t, sc, o) {
    o = o || {};
    const ctx = p.ctx, W = p.W;
    const st = sc.st, S = W * 0.36;
    // his place: on his wall under the camera; mid-move he lifts off it and the world rolls round him
    const th = st.th;
    let lift = 0, tilt = 0;
    if (st.moving) { lift = (st.kind === "flip" ? 1.0 : 0.45) * Math.sin(Math.PI * st.k); tilt = -0.3 * Math.sin(Math.PI * st.k) * Math.sign(st.d || 1); }
    let pos = rot([0, -(S_ - lift)], -th);
    if (o.pos) pos = o.pos;
    const z = o.z || sc.HZ;
    const k = HERO_Z / z;
    const q0 = sc.P(pos[0], pos[1], z);
    const q = { x: q0.x, y: q0.y, s: q0.s };
    const rotS = sc.thC - th + tilt; // the hero's tilt on screen
    // shadow on the wall under him
    if (!st.moving && !o.noShadow) {
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(q.x, q.y, S * 0.2 * k, S * 0.045 * k, rotS, 0, Math.PI * 2); ctx.fill();
    }
    if (o.draw) o.draw(ctx, q, S * k, rotS);
    else {
      // lava light from below: a warm rim glow round him
      ctx.save(); ctx.shadowColor = "rgba(255,120,40,.85)"; ctx.shadowBlur = S * k * 0.09;
      AR.captainBack(ctx, q.x, q.y, S * k, t * 14, { t, rot: -rotS });
      ctx.restore();
    }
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
    glow.addColorStop(0, `rgba(110,235,240,${0.6 * pulse * (1 - fogK)})`); glow.addColorStop(1, "rgba(120,230,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(q.x, q.y, q.s * 0.9, 0, Math.PI * 2); ctx.fill();
    const cdir = Math.atan2(-m[1], m[0]) + Math.PI; // pointing inward-ish on screen is fine at this size
    for (let i = 0; i < 5; i++) {
      const ang = cdir + (i - 1.5) * 0.35, len = q.s * (0.3 + (i % 2) * 0.16), wd = q.s * 0.065;
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang);
      ctx.fillStyle = `rgba(${150 + i * 20},235,255,${0.9 * (1 - fogK)})`;
      ctx.beginPath(); ctx.moveTo(-wd, 0); ctx.lineTo(0, -len); ctx.lineTo(wd, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  /* Light from the two gutters at a point of the cross-section (0..~1.2). */
  function gutLight(pt) {
    let v = 0;
    for (const g of GUT) { const d = Math.hypot(pt[0] - g[0], pt[1] - g[1]); v += 0.95 * Math.exp(-d / 0.5); }
    return v;
  }
  /* Teal light from a crystal cluster on the rings either side of it (faces next to its corner). */
  function crystalLight(j, f) {
    for (let d = -1; d <= 1; d++) {
      const jc = j + d;
      if (((jc % 5) + 5) % 5 !== 3) continue;
      const fc = jc % 2 ? 3 : 5;
      const df = Math.min(Math.abs(f - fc), 8 - Math.abs(f - fc));
      if (df <= 1) return (df ? 0.55 : 1) * (d ? 0.6 : 1);
    }
    return 0;
  }
  /* Pocks, grain and a lit lip on a near plate. */
  function texture(ctx, a, b, c, d, j, s, fogK, lit) {
    const k = 1 - fogK;
    const np = hash(j, s, 39) < 0.5 ? 1 : 2;
    for (let i = 0; i < np; i++) {
      const u = 0.15 + hash(j, s, 40 + i) * 0.7, v = 0.15 + hash(j, s, 50 + i) * 0.7;
      const x = a.x + (b.x - a.x) * u + (d.x - a.x) * v, y = a.y + (b.y - a.y) * u + (d.y - a.y) * v;
      const rr = Math.max(0.6, Math.hypot(b.x - a.x, b.y - a.y) * (0.03 + hash(j, s, 60 + i) * 0.05));
      ctx.fillStyle = `rgba(8,4,4,${0.3 * k})`; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,150,80,${Math.min(0.5, 0.25 * lit) * k})`; ctx.beginPath(); ctx.ellipse(x, y + rr * 0.45, rr * 0.8, rr * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = `rgba(255,150,80,${Math.min(0.55, 0.3 * lit) * k})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    // near plates: a branching crack network, lava showing in the deeper ones
    const span = Math.hypot(b.x - a.x, b.y - a.y);
    if (span > 120) {
      const at = (u, v) => ({ x: a.x + (b.x - a.x) * u + (d.x - a.x) * v, y: a.y + (b.y - a.y) * u + (d.y - a.y) * v });
      for (let c = 0; c < 2; c++) {
        let u = 0.1 + hash(j, s, 70 + c) * 0.8, v = 0.05;
        const pts = [at(u, v)];
        for (let st = 0; st < 5; st++) { u += (hash(j, s, 80 + c * 7 + st) - 0.5) * 0.25; v += 0.18; pts.push(at(AR.clamp(u, 0.02, 0.98), Math.min(0.98, v))); }
        const hot = hash(j, s, 90 + c) < 0.4;
        ctx.lineJoin = "round";
        ctx.strokeStyle = `rgba(6,3,3,${0.7 * k})`; ctx.lineWidth = Math.max(1, span / 160);
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
        if (hot) {
          ctx.strokeStyle = `rgba(255,${120 + (hash(j, s, 95) * 60 | 0)},40,${0.75 * k})`; ctx.lineWidth = Math.max(0.6, span / 400);
          ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
        }
        // a side branch
        const m = pts[2], e = at(AR.clamp(u + 0.2, 0, 1), 0.55);
        ctx.strokeStyle = `rgba(6,3,3,${0.55 * k})`; ctx.lineWidth = Math.max(0.8, span / 260);
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(e.x, e.y); ctx.stroke();
      }
    }
  }
  /* A lava gutter along a lower corner: a sunken molten channel with a drifting crust and glowing lips. */
  function gutter(ctx, P, A1, B1, A2, B2, za, z2, t, j, fogK) {
    // the chamfer's outer thirds are the channel's rock lips, lit hot from the lava between them
    const U = [0, 0.3, 0.7, 1];
    const pt = (A, B, u, z) => { const m = mix2(A, B, u); return P(m[0], m[1], z); };
    for (const [u0, u1, inner] of [[0, 0.3, 1], [0.7, 1, 0]]) {
      const a1 = pt(A1, B1, u0, za), b1 = pt(A1, B1, u1, za), b2 = pt(A2, B2, u1, z2), a2 = pt(A2, B2, u0, z2);
      const lg = ctx.createLinearGradient(inner ? a1.x : b1.x, inner ? a1.y : b1.y, inner ? b1.x : a1.x, inner ? b1.y : a1.y);
      lg.addColorStop(0, fogMix(70, 34, 26, fogK)); lg.addColorStop(1, fogMix(170, 70, 34, fogK));
      ctx.fillStyle = lg; quad(ctx, a1, b1, b2, a2);
    }
    const pa1 = pt(A1, B1, U[1], za), pb1 = pt(A1, B1, U[2], za), pb2 = pt(A2, B2, U[2], z2), pa2 = pt(A2, B2, U[1], z2);
    const ph = Math.sin(t * 3 + j * 0.8);
    const g = ctx.createLinearGradient(pa1.x, pa1.y, pb1.x, pb1.y);
    g.addColorStop(0, `rgb(220,${80 + 20 * ph | 0},24)`); g.addColorStop(0.5, `rgb(255,${200 + 40 * ph | 0},110)`); g.addColorStop(1, `rgb(220,${80 + 20 * ph | 0},24)`);
    ctx.fillStyle = g; quad(ctx, pa1, pb1, pb2, pa2);
    // thin crust streaks flowing toward the camera
    if (za > 0.8) {
      const fl = (t * 1.4 + hash(j, 7, 1)) % 1;
      const m = (u, v) => ({ x: pa1.x + (pb1.x - pa1.x) * u + (pa2.x - pa1.x) * v, y: pa1.y + (pb1.y - pa1.y) * u + (pa2.y - pa1.y) * v });
      ctx.strokeStyle = `rgba(90,22,8,${0.7 * (1 - fogK)})`; ctx.lineWidth = Math.max(0.6, 1.4 * pa1.s / 90);
      for (const c0 of [0.25 + hash(j, 7, 2) * 0.2, 0.6 + hash(j, 7, 3) * 0.2]) {
        const q1 = m(c0, fl * 0.5), q2 = m(c0 + 0.08, fl * 0.5 + 0.4);
        ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      }
    }
    ctx.save(); ctx.shadowColor = "rgba(255,110,30,1)"; ctx.shadowBlur = 8;
    ctx.strokeStyle = `rgba(255,220,150,${0.7 * (1 - fogK * 0.6)})`; ctx.lineWidth = Math.max(0.8, 1.5 * pa1.s / 90);
    ctx.beginPath(); ctx.moveTo(pa1.x, pa1.y); ctx.lineTo(pa2.x, pa2.y); ctx.moveTo(pb1.x, pb1.y); ctx.lineTo(pb2.x, pb2.y); ctx.stroke();
    ctx.restore();
  }
  /* A stalactite hanging from an upper corner, lit from below by the lava. */
  function stalactite(ctx, P, r, f, z, fogK, j) {
    const m = mix2(r[f], r[(f + 1) % 8], 0.3 + hash(j, 3, 1) * 0.4);
    const len = 0.45 + hash(j, 3, 2) * 0.5, w = 0.11 + hash(j, 3, 3) * 0.06;
    const inx = -Math.sign(m[0]) * 0.12;
    const L = P(m[0] - w, m[1], z), Rr = P(m[0] + w, m[1], z), T = P(m[0] + inx, m[1] - len, z), B = P(m[0], m[1], z + 0.18);
    ctx.fillStyle = fogMix(30, 22, 24, fogK);
    ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(B.x, B.y); ctx.lineTo(Rr.x, Rr.y); ctx.lineTo(T.x, T.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(255,130,60,${0.55 * (1 - fogK)})`; ctx.lineWidth = Math.max(0.8, 1.6 * T.s / 90);
    ctx.beginPath(); ctx.moveTo(Math.sign(m[0]) > 0 ? L.x : Rr.x, Math.sign(m[0]) > 0 ? L.y : Rr.y); ctx.lineTo(T.x, T.y); ctx.stroke();
    ctx.fillStyle = `rgba(255,190,120,${0.6 * (1 - fogK)})`; ctx.beginPath(); ctx.arc(T.x, T.y + 2, Math.max(0.6, T.s * 0.012), 0, Math.PI * 2); ctx.fill();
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
    // laid in the pool's own plane, so close up they lie flat on it instead of reading as holes (round 4's closer camera)
    if (za > 1.2 && hash(j, s, 21) < 0.75) {
      const pt = (u, v) => { const x1 = a.x + (b.x - a.x) * u, y1 = a.y + (b.y - a.y) * u, x2 = d.x + (c.x - d.x) * u, y2 = d.y + (c.y - d.y) * u; return [x1 + (x2 - x1) * v, y1 + (y2 - y1) * v]; };
      const u0 = 0.15 + hash(j, s, 22) * 0.45, v0 = 0.1 + hash(j, s, 23) * 0.5, du = 0.22 + hash(j, s, 24) * 0.15, dv = 0.2 + hash(j, s, 26) * 0.15;
      const ring6 = [[0.1, 0], [0.7, 0.05], [1, 0.45], [0.8, 1], [0.25, 0.9], [0, 0.4]].map(([x, y]) => pt(u0 + x * du, v0 + y * dv));
      ctx.fillStyle = `rgba(70,20,10,${0.75 * (1 - fogK)})`; ctx.beginPath(); ring6.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(255,210,120,${0.65 * (1 - fogK)})`; ctx.lineWidth = 1.2; ctx.stroke();
      // a bubble swelling and bursting beside it
      const bp = (t * 0.9 + hash(j, s, 25)) % 1, bq = pt(u0 + du * 1.4, v0 + dv * 0.5);
      const rr = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y) * 0.05);
      ctx.strokeStyle = `rgba(255,240,180,${(1 - bp) * 0.8 * (1 - fogK)})`;
      ctx.beginPath(); ctx.arc(bq[0], bq[1], Math.max(0.8, rr * bp), 0, Math.PI * 2); ctx.stroke();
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
