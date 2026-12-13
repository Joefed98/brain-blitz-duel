/* Round 2's finishes: round 1's AR.fin with four games redrawn on their round-2 art. Orbit and Moon Climb are round
   1's. Each still plays its moment from 0 to MOMENT seconds; the page then shows RUN BANKED. */
(function () {
  "use strict";
  const AR = window.AR, FX = AR.fin;

  function burst(ctx, X, Y, k, n, spread, col, seed, grav) {
    if (k <= 0 || k >= 1) return;
    const r = AR.rng(seed || 3);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, sp = spread * (0.35 + r() * 0.65);
      const x = X + Math.cos(a) * sp * k, y = Y + Math.sin(a) * sp * k + (grav == null ? 60 : grav) * k * k;
      ctx.fillStyle = col.replace("A", String((1 - k) * (0.6 + r() * 0.4)));
      const z = 1.5 + r() * 2; ctx.fillRect(x, y, z, z);
    }
  }

  /* ---------------- Iron Wall, on the round-2 desert road ---------------- */
  FX.iron = function (p, t, win) {
    const I = AR.iron2, ctx = p.ctx, W = p.W, H = p.H, v = I.view(W, H);
    const HIT = 0.75;
    ctx.save();
    if (win) {
      I.background(ctx, v, t);
      const T = { x: -0.4, z: 19, yaw: 0.12, kind: "H", hp: 4, hpLeft: t > HIT ? 0 : 1, weak: t < HIT ? 1 : 0, burnt: AR.seg(t, HIT, HIT + 0.7), tread: Math.min(t, HIT) };
      const inf = I.tank(ctx, v, T, t);
      inf.vent = inf.vent || inf.centre;
      if (T.burnt > 0) {
        I.smokeColumn(ctx, inf.top, t * 2, 0.95, 22);
        for (let f = 0; f < 9; f++) {
          const u = ((t * 1.7 + f / 9) % 1);
          I.puff(ctx, inf.centre.X + Math.sin(f * 2.3) * inf.width * 0.22, inf.centre.Y - u * inf.width * 0.6, inf.width * (0.2 - u * 0.11), (1 - u) * T.burnt, f % 3 ? "255,150,50" : "255,210,120");
        }
      }
      // our last shell, then its strike on the weak spot
      const u = (t - (HIT - 0.4)) / 0.4;
      if (u > 0 && u < 1) {
        ctx.save(); ctx.strokeStyle = "rgba(255,236,190,.95)"; ctx.lineWidth = 3; ctx.shadowColor = "#FFD27A"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(AR.lerp(W / 2, inf.vent.X, Math.max(0, u - 0.2)), AR.lerp(H * 0.86, inf.vent.Y, Math.max(0, u - 0.2))); ctx.lineTo(AR.lerp(W / 2, inf.vent.X, u), AR.lerp(H * 0.86, inf.vent.Y, u)); ctx.stroke(); ctx.restore();
      }
      I.impact(ctx, inf.vent.X, inf.vent.Y, 18, (t - HIT) / 1.2, true);
      // the battle smoke over the whole road clears
      const haze = 1 - AR.seg(t, 1.2, 3.8);
      if (haze > 0) {
        for (let i = 0; i < 9; i++) I.puff(ctx, W * (i / 8) + Math.sin(t + i) * 20, v.hy + 30 + (i % 3) * 40, W * 0.32, 0.55 * haze, "150,130,110");
        ctx.fillStyle = `rgba(140,120,100,${0.35 * haze})`; ctx.fillRect(0, 0, W, H);
      }
      I.wall(ctx, v, inf.centre.X, inf.centre.Y, t, { recoil: t > HIT - 0.4 && t < HIT - 0.15 ? 1 - (t - HIT + 0.4) / 0.25 : 0, flash: t > HIT - 0.4 && t < HIT - 0.2 ? 1 : 0 });
      I.crosshair(ctx, inf.centre.X, inf.centre.Y, true, t);
      AR.pop(ctx, "WEAK SPOT ×2", inf.vent.X + 74, inf.vent.Y - 30, AR.seg(t, HIT, HIT + 1.2), { size: 15 });
      AR.pop(ctx, "WAVE 5 CLEARED", W / 2, v.hy - 30, AR.seg(t, 2.0, 4.2), { size: 18 });
      ctx.restore();
      AR.obj(p, "tank", inf.width);
      return;
    }
    // loss: the heavy fires, the shell cracks the wall, the view shakes
    const FIRE = 0.5, STRIKE = 0.85;
    const sh = AR.seg(t, STRIKE, STRIKE + 1.0);
    if (sh > 0 && sh < 1) ctx.translate(Math.sin(t * 95) * 7 * (1 - sh), Math.cos(t * 77) * 5 * (1 - sh));
    I.background(ctx, v, t);
    const T = { x: 1.6, z: 24 - 1.2 * Math.min(t, FIRE), yaw: -0.15, kind: "H", hp: 4, hpLeft: 4, weak: 0, tread: Math.min(t, FIRE), recoil: t > FIRE ? Math.max(0, 1 - (t - FIRE) / 0.5) : 0 };
    const inf = I.tank(ctx, v, T, t);
    I.flash(ctx, v, inf.muzzleW, AR.seg(t, FIRE, FIRE + 1.0));
    const es = AR.seg(t, FIRE, STRIKE);
    if (es > 0 && es < 1) {
      ctx.save(); ctx.strokeStyle = "rgba(255,220,150,.95)"; ctx.lineWidth = 3.5; ctx.shadowColor = "#FFD27A"; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(AR.lerp(inf.muzzle.X, W * 0.42, es * 0.75), AR.lerp(inf.muzzle.Y, v.wallTop, es * 0.75)); ctx.lineTo(AR.lerp(inf.muzzle.X, W * 0.42, es), AR.lerp(inf.muzzle.Y, v.wallTop, es)); ctx.stroke(); ctx.restore();
    }
    I.wall(ctx, v, inf.centre.X, inf.centre.Y + 10, t, {});
    if (t > STRIKE) {
      // cracks running out from the strike across the parapet
      const k = AR.easeOut(AR.seg(t, STRIKE, STRIKE + 0.9));
      const ox = W * 0.42, oy = v.wallTop + 10;
      const r = AR.rng(13);
      ctx.save(); ctx.strokeStyle = "#1B1511"; ctx.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        let x = ox, y = oy, a = -0.2 + (i / 8) * (Math.PI + 0.4) + (r() - 0.5) * 0.3;
        const len = (H - v.wallTop) * (0.5 + r() * 0.9) * k;
        ctx.lineWidth = 3.2 - i * 0.2; ctx.beginPath(); ctx.moveTo(x, y);
        for (let s = 0; s < 6; s++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * len / 6; y += Math.abs(Math.sin(a)) * len / 6; ctx.lineTo(x, y); }
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,220,180,.25)"; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = "#1B1511";
      }
      ctx.restore();
      I.impact(ctx, ox, oy, 16, AR.seg(t, STRIKE, STRIKE + 1.4), true);
      // chunks of concrete thrown up
      burst(ctx, ox, oy, AR.seg(t, STRIKE, STRIKE + 1.6), 26, W * 0.35, "rgba(150,130,110,A)", 7, 220);
      const red = (1 - AR.seg(t, STRIKE + 0.2, STRIKE + 2.5)) * 0.5;
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, H * 0.7);
      vg.addColorStop(0, "rgba(255,40,40,0)"); vg.addColorStop(1, `rgba(200,20,20,${red})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    I.crosshair(ctx, inf.centre.X, inf.centre.Y + 10, false, t);
    AR.pop(ctx, "WALL BREACHED", W * 0.5, v.hy + 40, AR.seg(t, STRIKE + 0.2, STRIKE + 2.4), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    ctx.restore();
    AR.obj(p, "tank", inf.width);
  };

  /* ---------------- Grappler, in the dark jungle: a proper win ---------------- */
  const grapLoss = FX.grap;
  FX.grap = function (p, t, win) {
    if (!win) return grapLoss(p, t, false);
    const G = AR.grap, ctx = p.ctx, W = p.W, H = p.H;
    const L = G.layout(W, H);
    G.back(ctx, W, H, 0, t);
    G.canopy(ctx, W, H, 0, L, t);
    G.water(ctx, W, H, 0, L, t);
    const S = L.hero;
    const ax = W * 0.36, ay = L.canopy, len = H * 0.33;
    const px = W * 0.76, land = 1.7;
    G.platform(ctx, W * 0.08, L.plat, H, L);
    G.platform(ctx, px, L.plat, H, L);
    // the finish deck: two posts, a garland of lanterns that light one by one, a gold pennant
    const pw = W * 0.34, postH = S * 1.7;
    const lx = px - pw * 0.55, rx = px + pw * 0.55;
    for (const x of [lx, rx]) {
      ctx.fillStyle = "#2B1B10"; ctx.fillRect(x - 3, L.plat - postH, 6, postH);
      ctx.fillStyle = "#5A3A20"; ctx.fillRect(x - 3, L.plat - postH, 2, postH);
    }
    ctx.strokeStyle = "#3E5A2A"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, L.plat - postH); ctx.quadraticCurveTo(px, L.plat - postH + 40, rx, L.plat - postH); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.5) / 5, x = AR.lerp(lx, rx, u), y = L.plat - postH + 40 * 2 * u * (1 - u) + 6;
      const on = AR.seg(t, land + 0.15 * i, land + 0.15 * i + 0.25);
      if (on > 0) { const g = ctx.createRadialGradient(x, y, 0, x, y, 28); g.addColorStop(0, `rgba(255,200,110,${0.5 * on})`); g.addColorStop(1, "rgba(255,200,110,0)"); ctx.fillStyle = g; ctx.fillRect(x - 28, y - 28, 56, 56); }
      ctx.fillStyle = on > 0 ? `rgb(255,${190 + 40 * on},${110 + 60 * on})` : "#5A3D22";
      ctx.beginPath(); ctx.ellipse(x, y, 4, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2B1B10"; ctx.fillRect(x - 3, y - 7, 6, 2);
    }
    ctx.fillStyle = "#2B1B10"; ctx.fillRect(rx + 10, L.plat - postH - 30, 3, postH + 30);
    ctx.fillStyle = "#F2C75C"; ctx.beginPath(); ctx.moveTo(rx + 13, L.plat - postH - 30); ctx.lineTo(rx + 42 + Math.sin(t * 6) * 3, L.plat - postH - 22); ctx.lineTo(rx + 13, L.plat - postH - 14); ctx.fill();
    // the deck's light pool grows once he lands
    const glow = AR.seg(t, land, land + 1.2);
    if (glow > 0) {
      const g = ctx.createRadialGradient(px, L.plat - S * 0.4, 0, px, L.plat - S * 0.4, W * 0.55);
      g.addColorStop(0, `rgba(255,205,120,${0.35 * glow})`); g.addColorStop(1, "rgba(255,205,120,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // the last swing and the leap
    const held = t < 1.0;
    const ph = -0.75 + AR.ease(Math.min(t, 1.0)) * 1.25;
    const vx = ax + Math.sin(ph) * len, vy = ay + Math.cos(ph) * len;
    G.vine(ctx, ax, ay, held ? vx : ax + Math.sin(Math.sin(t * 2) * 0.3) * len, held ? vy : ay + len, held ? 1 : 0.3, t, held);
    if (held) AR.captain(ctx, vx, vy, S, AR.pose("hang"), { anchor: "hand", t, wind: 0.5 });
    else {
      const k = AR.seg(t, 1.0, land);
      const hx = AR.lerp(vx, px, k), hy = AR.lerp(vy + S * 0.95, L.plat, k) - Math.sin(k * Math.PI) * H * 0.14;
      const pose = k < 1 ? AR.pose("tuck") : AR.mixPose(AR.pose("brace"), AR.pose("win"), AR.seg(t, land + 0.1, land + 0.5));
      AR.captain(ctx, hx, hy, S, pose, { t, wind: 0.4 });
      if (k >= 1) {
        // fireflies gather into a swirl round him, then burst gold
        const sw = AR.seg(t, land, land + 1.4);
        for (let i = 0; i < 26; i++) {
          const a = i / 26 * Math.PI * 2 + t * 2.2, rr = S * (1.6 - sw * 0.9) + Math.sin(i * 3) * 8;
          const x = px + Math.cos(a) * rr, y = L.plat - S * 0.55 + Math.sin(a) * rr * 0.55;
          ctx.fillStyle = `rgba(220,255,150,${0.8 * (1 - AR.seg(t, land + 1.4, land + 1.8))})`; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
        }
        burst(ctx, px, L.plat - S * 0.55, AR.seg(t, land + 1.4, land + 2.8), 46, W * 0.42, "rgba(246,215,126,A)", 5, 40);
        AR.pop(ctx, "LANDED", px - S * 0.9, L.plat - S * 1.3, AR.seg(t, land, land + 1.1), { size: 15, color: "#FFFFFF", glow: "rgba(255,255,255,.5)" });
        AR.pop(ctx, "COURSE CLEAR", W * 0.5, H * 0.26, AR.seg(t, land + 1.3, land + 2.9), { size: 18 });
      }
    }
    AR.obj(p, "captain", S * 0.45);
    G.motes(ctx, W, H, t);
  };

  /* ---------------- High Rise, today's tower upgraded ---------------- */
  FX.rise = function (p, t, win) {
    const R = AR.rise2, ctx = p.ctx, W = p.W, H = p.H;
    if (!p.finRun) p.finRun = R.run(W, H, []);
    const run = p.finRun, fh = run.fh, n0 = run.floors.length, topY = H * 0.42;
    const landT = 0.8;
    const cam = win ? AR.ease(AR.seg(t, landT, landT + 0.45)) : 0;
    const camPx = cam * fh + (win ? AR.ease(AR.seg(t, 1.4, 3.6)) * H * 0.08 : 0);
    R.sky(ctx, W, H, t);
    const wave = win ? AR.seg(t, 1.3, 3.6) : null;
    R.city(ctx, W, H, camPx, t, win ? { lit: 0.42 + 0.5 * wave, wave } : { lit: 0.3 });
    const water = H * 0.93 + camPx;
    const Y = (i) => topY + (n0 - 1 + cam - i) * fh + (camPx - cam * fh);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, water); ctx.clip();
    for (let i = 0; i < n0; i++) {
      const f = run.floors[i], y = Y(i);
      if (y > water || y < -fh) continue;
      const lit = win && wave > 0 ? Math.min(1, 0.7 + wave * 0.6) : 0.7;
      R.block(ctx, f.x, y, f.w, fh, { gold: f.gold, seed: f.seed + (win && wave > (n0 - i) / n0 ? 100 : 0), glow: win && f.gold && wave > 0.3 });
      void lit;
    }
    ctx.restore();
    const top = run.floors[n0 - 1];
    const bw = top.w;
    if (win) {
      const k = AR.seg(t, 0.15, landT);
      const y = AR.lerp(topY - fh * 7, Y(n0), k * k);
      R.crane(ctx, W, 16, top.x + bw / 2, t, k < 1 ? { x: top.x + bw / 2, y: y + fh, w: bw * 0.75 } : null);
      R.block(ctx, top.x, y, bw, fh, { gold: true, seed: 50, glow: true, sheen: t * 0.6 });
      if (k >= 1) R.flash(ctx, top.x, Y(n0) + fh, bw, (t - landT) / 0.7);
      if (wave > 0) {
        const g = ctx.createRadialGradient(W / 2, Y(n0), 0, W / 2, Y(n0), W * (0.2 + wave));
        g.addColorStop(0, `rgba(255,214,140,${0.28 * wave})`); g.addColorStop(1, "rgba(255,214,140,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // beams from the tower's crown sweeping the sky
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        for (const s of [-1, 1]) {
          const a = -Math.PI / 2 + s * (0.3 + 0.25 * Math.sin(t * 1.3 + s));
          const bx = W / 2, by = Y(n0);
          const g2 = ctx.createLinearGradient(bx, by, bx + Math.cos(a) * H, by + Math.sin(a) * H);
          g2.addColorStop(0, `rgba(255,230,170,${0.3 * wave})`); g2.addColorStop(1, "rgba(255,230,170,0)");
          ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.05) * H, by + Math.sin(a - 0.05) * H); ctx.lineTo(bx + Math.cos(a + 0.05) * H, by + Math.sin(a + 0.05) * H); ctx.fill();
        }
        ctx.restore();
      }
      AR.pop(ctx, "PERFECT +2", Math.min(W - 56, top.x + bw + 58), Y(n0) + fh / 2, AR.seg(t, landT, landT + 1.2), { size: 15, color: "#FFFFFF", glow: "rgba(255,255,255,.5)" });
      AR.pop(ctx, "SKYLINE LIT", W / 2, H * 0.2, AR.seg(t, 2.0, 3.9), { size: 18 });
      AR.obj(p, "block", bw);
      return;
    }
    // loss: the top block lands far over the edge, tips and falls past the floors
    const off = bw * 0.66, lx = top.x + off;
    const k = AR.seg(t, 0.15, landT);
    if (t < landT) {
      const y = AR.lerp(topY - fh * 7, Y(n0), k * k);
      R.crane(ctx, W, 16, lx + bw / 2, t, { x: lx + bw / 2, y: y + fh, w: bw * 0.75 });
      R.block(ctx, lx, y, bw, fh, { seed: 51 });
    } else {
      R.crane(ctx, W, 16, lx + bw / 2, t, null);
      const u = (t - landT) * 0.6;
      const pivotX = top.x + bw, pivotY = Y(n0) + fh;
      const ang = Math.min(Math.PI * 0.6, u * u * 3.4);
      const drop = u > 0.5 ? (u - 0.5) * (u - 0.5) * H * 1.8 : 0;
      ctx.save(); ctx.translate(pivotX + (u > 0.5 ? (u - 0.5) * 50 : 0), pivotY + drop); ctx.rotate(ang + (u > 0.5 ? (u - 0.5) * 2.2 : 0));
      R.block(ctx, lx - pivotX, -fh, bw, fh, { seed: 51 }); ctx.restore();
      if (t > landT + 0.05 && t < landT + 0.6) { ctx.fillStyle = `rgba(255,120,100,${0.6 * (1 - (t - landT) / 0.6)})`; ctx.fillRect(top.x, pivotY - 2, bw, 3); }
      const wob = Math.sin(t * 20) * 2 * (1 - AR.seg(t, landT, landT + 1.2));
      void wob;
      // the falling block's dust on the river far below
      const splashT = landT + 2.0;
      if (t > splashT && t < splashT + 1.2) { const q = (t - splashT) / 1.2; ctx.strokeStyle = `rgba(200,210,255,${0.6 * (1 - q)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(pivotX + 60, water + 6, 10 + q * 40, 3 + q * 6, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
    AR.pop(ctx, "TOPPLED", Math.max(56, top.x - 60), Y(n0) - 10, AR.seg(t, landT + 0.4, landT + 2.4), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    AR.obj(p, "block", bw);
  };

  /* ---------------- Roofbound, in the corridor ---------------- */
  FX.roof = function (p, t, win) {
    const R = AR.roof2, ctx = p.ctx, W = p.W, H = p.H;
    if (win) {
      // the corridor ends at a mouth over a vast lava cavern; the camera stops, he runs out onto the ledge
      const STOP = 1.0;
      const camT = Math.min(t, STOP);
      const mouth = STOP * R.SPEED + 3.3; // world z of the corridor's end
      const Fz = W * 0.92, H0 = H * 0.4, cy = -0.55;
      const PP = (X, Y, z) => ({ x: W / 2 + (Fz * X) / z, y: H0 - (Fz * (Y - cy)) / z, s: Fz / z });
      const zRel = mouth - camT * R.SPEED;
      const sc = R.scene(p, t, { moves: [], haz: [], camT, mouth, backdrop: (c, vx, vy) => cavern(c, W, H, vx, vy, t, PP, zRel) });
      const hz = R.HERO_Z + Math.max(0, Math.min(t - STOP, 0.55)) * 3.0;
      const turned = t > 2.3;
      const hr = R.hero(p, t, sc, { z: hz, noShadow: true, noSparks: t > 1.6,
        draw: (c, q, S2) => {
          if (!turned) AR.captainBack(c, q.x, q.y, S2, t < 1.6 ? t * 14 : 0, { t });
          else AR.captain(c, q.x, q.y, S2 * 0.95, AR.mixPose(AR.pose("stand"), AR.pose("win"), AR.seg(t, 2.3, 2.7)), { t, wind: 0.6 });
        } });
      burst(ctx, hr.q.x, hr.q.y - hr.S * 0.6, AR.seg(t, 2.5, 3.9), 40, W * 0.4, "rgba(246,215,126,A)", 9, 30);
      AR.pop(ctx, "CAVE EXIT", W / 2, H * 0.17, AR.seg(t, 2.4, 4.3), { size: 18 });
      AR.obj(p, "captain", hr.S * 0.4);
      return;
    }
    // loss: a lava pool across the floor with no wall to reach; he runs in and sinks
    const IN = 0.9;
    const camT = Math.min(t, IN + 0.1);
    const shake = t > IN ? 5 * (1 - AR.seg(t, IN, IN + 1.4)) : 0;
    const sc = R.scene(p, t, { moves: [], haz: [{ wall: 0, kind: "lava", a: IN - 0.05, b: 3.2 }, { wall: 1, kind: "spikes", a: 0.75, b: 1.15 }, { wall: 3, kind: "spikes", a: 0.75, b: 1.15 }], camT, shake, poolK: 0.45 });
    const sink = 0.55 * AR.ease(AR.seg(t, IN, IN + 3.2));
    const hr = R.hero(p, t, sc, { noShadow: t > IN, noSparks: t > IN,
      draw: (c, q, S2) => {
        c.save(); c.beginPath(); c.rect(0, 0, W, q.y - S2 * 0.06); c.clip();
        AR.captainBack(c, q.x, q.y + sink * S2 * 0.95, S2, t < IN ? t * 14 : IN * 14 + Math.sin(t * 7) * 0.4, { t });
        c.restore();
        if (t > IN) {
          // the lava closes over him: a bright ring, bubbles, embers thrown up
          const k = AR.seg(t, IN, IN + 2.6);
          c.fillStyle = `rgba(255,236,170,${0.75 * (1 - k)})`; c.beginPath(); c.ellipse(q.x, q.y - S2 * 0.05, S2 * (0.25 + k * 0.35), S2 * 0.06, 0, 0, Math.PI * 2); c.fill();
          for (let i = 0; i < 6; i++) { const bk = ((t * 1.3 + i / 6) % 1); c.fillStyle = `rgba(255,${180 - i * 10},90,${1 - bk})`; c.beginPath(); c.arc(q.x + Math.sin(i * 2.4) * S2 * 0.3, q.y - S2 * 0.05 - bk * 6, 2 + bk * 4, 0, Math.PI * 2); c.fill(); }
          burst(c, q.x, q.y - S2 * 0.1, AR.seg(t, IN, IN + 1.5), 36, W * 0.3, "rgba(255,170,70,A)", 4, 140);
        }
      } });
    if (t > IN) {
      const red = 0.45 * (1 - AR.seg(t, IN + 0.5, IN + 3));
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.7);
      vg.addColorStop(0, "rgba(255,60,20,0)"); vg.addColorStop(1, `rgba(220,50,10,${red})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    AR.pop(ctx, "INTO THE LAVA", W / 2, H * 0.22, AR.seg(t, IN + 0.3, IN + 2.4), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    AR.obj(p, "captain", hr.S * 0.36);
  };

  /* The cavern past the corridor: far walls, a lava lake, a stone ledge and a lit exit arch. */
  function cavern(ctx, W, H, vx, vy, t, PP, zMouth) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1A0806"); g.addColorStop(0.45, "#3A120A"); g.addColorStop(0.62, "#7A2A10"); g.addColorStop(1, "#2A0C06");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // the exit arch on the far wall with daylight-gold pouring through
    const ax = vx, ay = vy - H * 0.04, aw = W * 0.12, ah = H * 0.14;
    const glow = ctx.createRadialGradient(ax, ay, 0, ax, ay, W * 0.6);
    glow.addColorStop(0, "rgba(255,236,180,.85)"); glow.addColorStop(0.2, "rgba(255,200,120,.35)"); glow.addColorStop(1, "rgba(255,160,80,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // far cavern walls, two layers of rock silhouettes
    for (const [col, k, seed] of [["#2C0F0A", 0.55, 3], ["#1A0806", 0.85, 8]]) {
      const r = AR.rng(seed);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0);
      for (let x = 0; x <= W; x += W / 14) ctx.lineTo(x, H * (0.05 + r() * 0.12 * k) + (Math.abs(x - vx) < W * 0.25 ? 0 : 0));
      ctx.lineTo(W, 0); ctx.fill();
      // stalactites
      for (let i = 0; i < 9; i++) { const x = r() * W, l = H * (0.06 + r() * 0.14) * k; ctx.beginPath(); ctx.moveTo(x - 8, H * 0.08); ctx.lineTo(x, H * 0.08 + l); ctx.lineTo(x + 8, H * 0.08); ctx.fill(); }
      // side cliffs
      ctx.beginPath(); ctx.moveTo(0, H * 0.1); ctx.lineTo(W * (0.22 * k), vy - H * 0.05); ctx.lineTo(W * 0.3 * k, vy + H * 0.06); ctx.lineTo(0, vy + H * 0.12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W, H * 0.1); ctx.lineTo(W - W * 0.22 * k, vy - H * 0.05); ctx.lineTo(W - W * 0.3 * k, vy + H * 0.06); ctx.lineTo(W, vy + H * 0.12); ctx.fill();
    }
    // the arch itself
    ctx.fillStyle = "#FFF1C8"; ctx.beginPath(); ctx.moveTo(ax - aw / 2, ay + ah / 2); ctx.lineTo(ax - aw / 2, ay - ah / 6); ctx.quadraticCurveTo(ax, ay - ah * 0.75, ax + aw / 2, ay - ah / 6); ctx.lineTo(ax + aw / 2, ay + ah / 2); ctx.fill();
    ctx.strokeStyle = "#3A1A0C"; ctx.lineWidth = 3; ctx.stroke();
    // light shafts out of the arch
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI / 2 + i * 0.18 + Math.sin(t * 0.8 + i) * 0.02;
      const sg = ctx.createLinearGradient(ax, ay, ax + Math.cos(a) * H * 0.7, ay + Math.sin(a) * H * 0.7);
      sg.addColorStop(0, "rgba(255,230,170,.22)"); sg.addColorStop(1, "rgba(255,230,170,0)");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(ax - aw * 0.3, ay); ctx.lineTo(ax + Math.cos(a - 0.06) * H * 0.7, ay + Math.sin(a - 0.06) * H * 0.7); ctx.lineTo(ax + Math.cos(a + 0.06) * H * 0.7, ay + Math.sin(a + 0.06) * H * 0.7); ctx.lineTo(ax + aw * 0.3, ay); ctx.fill();
    }
    ctx.restore();
    // the lava lake below the ledge
    const lakeY = vy + H * 0.05;
    const lg = ctx.createLinearGradient(0, lakeY, 0, H);
    lg.addColorStop(0, "#FFB24A"); lg.addColorStop(0.3, "#F06A1E"); lg.addColorStop(1, "#7A1E08");
    ctx.fillStyle = lg; ctx.fillRect(0, lakeY, W, H - lakeY);
    const r = AR.rng(17);
    for (let i = 0; i < 40; i++) {
      const y = lakeY + Math.pow(r(), 1.6) * (H - lakeY), x = (r() * W + t * 8 * (1 + y / H)) % W, s = 3 + (y - lakeY) / H * 30;
      ctx.fillStyle = `rgba(90,22,8,${0.35 + r() * 0.3})`; ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,240,190,.35)"; ctx.fillRect(0, lakeY, W, 2);
    // the stone ledge from the mouth toward the arch
    const z0 = Math.max(0.6, zMouth - 0.4), z1 = 40;
    const a0 = PP(-1.1, -1.6, z0), b0 = PP(1.1, -1.6, z0), a1 = PP(-0.35, -1.6, z1), b1 = PP(0.35, -1.6, z1);
    const sg2 = ctx.createLinearGradient(0, a0.y, 0, a1.y);
    sg2.addColorStop(0, "#4A2A22"); sg2.addColorStop(1, "#8A4A2A");
    ctx.fillStyle = sg2; ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(b0.x, b0.y); ctx.fill();
    ctx.fillStyle = "#2A120C"; ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(a1.x, a1.y + 4); ctx.lineTo(a0.x, a0.y + H * 0.1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(b1.x, b1.y + 4); ctx.lineTo(b0.x, b0.y + H * 0.1); ctx.fill();
    ctx.strokeStyle = "rgba(255,190,110,.6)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
    // embers drifting up off the lake
    for (let i = 0; i < 30; i++) { const x = (i * 53.7) % W, y = H - ((t * 40 + i * 37) % (H - lakeY + 40)); ctx.fillStyle = `rgba(255,190,100,${0.4 + (i % 3) * 0.2})`; ctx.fillRect(x, y, 2, 3); }
  }
})();
