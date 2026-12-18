/* Round 4's finishes for Iron Wall and Roofbound, drawn in their round-4 art: Iron Wall on the desert road through the
   ruined town, with the subtle weak-spot mark and round 3's home turret; Roofbound in round 3's cave with round 4's
   close camera. Each plays its moment from 0 to MOMENT seconds; the page then dims and shows RUN BANKED. */
(function () {
  "use strict";
  const AR = window.AR;
  const FX = (AR.fin4 = {});
  FX.MOMENT = 4.4;
  FX.PERIOD = 7.6;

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

  /* ---------------- Iron Wall ---------------- */
  // the field: sky, ranges, road, the ruined town and the tanks, in world units (390 wide); returns each tank's rects
  function ironField(ctx, v, t, tanks) {
    const I = AR.iron3, I4 = AR.iron4;
    I.sky(ctx, v, t);
    I.ranges(ctx, v);
    I.ground(ctx, v, I.LANES3, t);
    I4.streets(ctx, v);
    const items = I.sceneryItems(v, t).concat(I4.townItems(v, t));
    const rects = [];
    tanks.forEach((k, i) => items.push({ z: k.z, f: (c) => {
      const r0 = I.rects(k.kind, k.laneX, k.z, 240);
      if (k.moving) I.dust(c, r0, t + i * 0.3, 1);
      rects[i] = I.tank(c, Object.assign({ weakPct: 240, t, hpMax: [1, 2, 4][k.kind] }, k));
      if (k.burn > 0) I.smoke(c, r0.cx, r0.turret[1], r0.s * 1.4, t * 1.4 + i, 0.85 * Math.min(1, k.burn * 2), true);
    } }));
    items.sort((a, b) => b.z - a.z).forEach((o) => o.f(ctx));
    return rects;
  }
  const wc = (r) => ({ X: (r.weak[0] + r.weak[2]) / 2, Y: (r.weak[1] + r.weak[3]) / 2 });

  FX.iron = function (p, t, win) {
    const I = AR.iron3, I4 = AR.iron4, ctx = p.ctx, v = I.view(p.W, p.H);
    I4.subtle(true);
    ctx.save();
    if (win) {
      // the last tank, a heavy, comes up the middle lane with its vent open; one shell into it, it burns, the smoke clears
      const FIRE = 0.75, FLY = 0.4, HIT = FIRE + FLY;
      ctx.translate(v.ox, 0); ctx.scale(v.sc, v.sc);
      const tanks = [
        { kind: 1, laneX: -128, z: 760, hp: 0, burn: 1 },
        { kind: 0, laneX: 128, z: 560, hp: 0, burn: 1 },
        { kind: 2, laneX: 0, z: 190 - 30 * Math.min(t, HIT), open: t < HIT, hp: t < HIT ? 1 : 0, burn: AR.seg(t, HIT, HIT + 0.6), moving: t < HIT },
      ];
      const rects = ironField(ctx, v, t, tanks);
      const r = rects[2], T = wc(r);
      const start = { X: 270, Y: 360 };
      const aim = t < 0.6 ? { X: AR.lerp(start.X, T.X, AR.ease(t / 0.6)), Y: AR.lerp(start.Y, T.Y, AR.ease(t / 0.6)) } : T;
      const ang = Math.atan2(aim.Y - 620, aim.X - 195);
      const muzzle = { X: 195 + Math.cos(ang) * 124, Y: 600 + Math.sin(ang) * 124 };
      I.shell(ctx, muzzle, T, (t - FIRE) / FLY);
      I.impact(ctx, T.X, T.Y, r.s * 2.2, (t - HIT) / 1.3, true);
      burst(ctx, T.X, T.Y, AR.seg(t, HIT, HIT + 1.4), 30, 90, "rgba(255,190,90,A)", 5, 50);
      // the battle smoke over the whole field thins and clears, the sun coming through
      const haze = 1 - AR.seg(t, 1.3, 3.9);
      if (haze > 0) {
        for (let i = 0; i < 7; i++) I.smoke(ctx, v.x0 + (v.x1 - v.x0) * (i + 0.5) / 7, 330 + (i % 2) * 40, 1.4, t * 0.6 + i * 0.37, 0.6 * haze, false);
        ctx.fillStyle = `rgba(150,128,104,${0.32 * haze})`; ctx.fillRect(v.x0, 0, v.x1 - v.x0, I.WALL);
      }
      const sun = AR.seg(t, 2.2, 4.0);
      if (sun > 0) {
        const g = ctx.createRadialGradient(195, I.HY - 10, 0, 195, I.HY - 10, 300);
        g.addColorStop(0, `rgba(255,226,160,${0.35 * sun})`); g.addColorStop(1, "rgba(255,226,160,0)");
        ctx.fillStyle = g; ctx.fillRect(v.x0, 0, v.x1 - v.x0, I.WALL);
      }
      I.wall(ctx, v, t);
      const recoil = t > FIRE && t < FIRE + 0.3 ? 1 - (t - FIRE) / 0.3 : 0;
      I.gun(ctx, aim.X, aim.Y, t, recoil, recoil > 0.5 ? (recoil - 0.5) * 2 : 0);
      I.panel(ctx, v);
      I.crosshair(ctx, aim.X, aim.Y, t > 0.55 && t < HIT, t);
      AR.pop(ctx, "WEAK SPOT ×2", T.X + 78, T.Y - 24, AR.seg(t, HIT, HIT + 1.2), { size: 14 });
      AR.pop(ctx, "WAVE 5 CLEARED", 195, r.turret[1] - 46, AR.seg(t, 2.1, 4.3), { size: 15 });
      ctx.restore();
      I4.subtle(false);
      AR.obj(p, "tank", r.hw * v.sc);
      return;
    }
    // loss: the heavy fires from the right lane, its round strikes the parapet, the wall cracks and the view shakes
    const FIRE = 0.55, STRIKE = 0.85;
    const sh = AR.seg(t, STRIKE, STRIKE + 1.1);
    if (sh > 0 && sh < 1) ctx.translate(Math.sin(t * 95) * 7 * (1 - sh), Math.cos(t * 77) * 5 * (1 - sh));
    ctx.translate(v.ox, 0); ctx.scale(v.sc, v.sc);
    const tanks = [
      { kind: 0, laneX: -128, z: 520 - 50 * t, open: (t % 1.5) < 1.2, hp: 1, moving: true },
      { kind: 1, laneX: 0, z: 760 - 40 * t, open: false, hp: 2, moving: true },
      { kind: 2, laneX: 128, z: 170 - 30 * Math.min(t, FIRE), open: false, hp: 3, moving: t < FIRE, recoil: t > FIRE ? Math.max(0, 1 - (t - FIRE) / 0.5) : 0 },
    ];
    const rects = ironField(ctx, v, t, tanks);
    const r = rects[2];
    I.muzzle(ctx, r, AR.seg(t, FIRE, FIRE + 0.8), t);
    const ox = 250, oy = I.WALL + 6;
    const es = AR.seg(t, FIRE, STRIKE);
    if (es > 0 && es < 1) {
      const m = { X: r.cx, Y: r.turret[3] + r.th * 0.5 };
      ctx.save(); ctx.strokeStyle = "rgba(255,220,150,.95)"; ctx.lineWidth = 3; ctx.shadowColor = "#FFD27A"; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(AR.lerp(m.X, ox, es * 0.7), AR.lerp(m.Y, oy, es * 0.7)); ctx.lineTo(AR.lerp(m.X, ox, es), AR.lerp(m.Y, oy, es)); ctx.stroke(); ctx.restore();
    }
    I.wall(ctx, v, t);
    const aimX = 210, aimY = 380;
    I.gun(ctx, aimX + Math.sin(t * 2) * 4, aimY, t, 0, 0);
    I.panel(ctx, v);
    if (t > STRIKE) {
      // cracks run out from the strike along and down the parapet, and up through the sandbags
      const k = AR.easeOut(AR.seg(t, STRIKE, STRIKE + 0.9));
      const rnd = AR.rng(13);
      ctx.save(); ctx.lineCap = "round";
      for (let i = 0; i < 11; i++) {
        let x = ox, y = oy, a = (i % 2 ? 0 : Math.PI) + (rnd() - 0.5) * 0.9;
        const len = (90 + rnd() * 140) * k;
        const pts = [[x, y]];
        for (let s = 0; s < 7; s++) { a += (rnd() - 0.5) * 0.8; x += Math.cos(a) * len / 7; y = Math.min(I.PANEL - 2, Math.max(I.WALL - 10, y + Math.sin(a) * len / 14)); pts.push([x, y]); }
        ctx.strokeStyle = "#16120F"; ctx.lineWidth = 2.6 - i * 0.15;
        ctx.beginPath(); pts.forEach(([px, py], n) => n ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke();
        ctx.strokeStyle = "rgba(255,220,180,.28)"; ctx.lineWidth = 0.8; ctx.stroke();
      }
      // the crater in the parapet's face
      ctx.fillStyle = "#1B1714"; ctx.beginPath(); ctx.ellipse(ox, oy + 4, 18 * k, 9 * k, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      I.impact(ctx, ox, oy, 1.3, AR.seg(t, STRIKE, STRIKE + 1.4), true);
      burst(ctx, ox, oy, AR.seg(t, STRIKE, STRIKE + 1.6), 30, 150, "rgba(170,150,126,A)", 7, 220);
      I.smoke(ctx, ox, oy, 1.2, t, 0.7 * (1 - AR.seg(t, STRIKE + 1, STRIKE + 3)), false);
    }
    I.crosshair(ctx, aimX + Math.sin(t * 2) * 4, aimY, false, t);
    AR.pop(ctx, "WALL BREACHED", 250, I.WALL - 48, AR.seg(t, STRIKE + 0.2, STRIKE + 2.4), { size: 15, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    ctx.restore();
    if (t > STRIKE) {
      const red = (1 - AR.seg(t, STRIKE + 0.2, STRIKE + 2.8)) * 0.5;
      const vg = ctx.createRadialGradient(p.W / 2, p.H / 2, p.W * 0.3, p.W / 2, p.H / 2, p.H * 0.7);
      vg.addColorStop(0, "rgba(255,40,40,0)"); vg.addColorStop(1, `rgba(200,20,20,${red})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, p.W, p.H);
    }
    I4.subtle(false);
    AR.obj(p, "tank", r.hw * v.sc);
  };

  /* ---------------- Roofbound, with round 4's close camera ---------------- */
  FX.roof = function (p, t, win) {
    const R = AR.roof4, ctx = p.ctx, W = p.W, H = p.H;
    const Fz = W * 0.92, H0 = H * 0.3;
    if (win) {
      // the corridor ends at a mouth over a lava cavern; the camera stops at the mouth and he runs on, out onto the
      // ledge, turns to face us with the lit exit behind him, arms up
      const STOP = 1.0;
      const camT = Math.min(t, STOP);
      const mouth = STOP * R.SPEED + 2.0;
      const PP = (X, Y, z) => ({ x: W / 2 + (Fz * X) / z, y: H0 - (Fz * Y) / z, s: Fz / z });
      const zRel = mouth - camT * R.SPEED;
      const sc = R.scene(p, t, { moves: [], haz: [], camT, mouth, backdrop: (c, vx, vy) => cavern(c, W, H, vx, vy, t, PP, zRel) });
      const run = AR.easeOut(AR.seg(t, STOP, STOP + 1.2));
      const hz = sc.HZ + run * 2.2;
      const turned = t > 2.3;
      const hr = R.hero(p, t, sc, { z: hz, noShadow: true, noSparks: t > 2.0,
        draw: (c, q, S2) => {
          if (!turned) AR.captainBack(c, q.x, q.y, S2, t < 2.2 ? t * 14 : 0, { t });
          else AR.captain(c, q.x, q.y, S2 * 0.95, AR.mixPose(AR.pose("stand"), AR.pose("win"), AR.seg(t, 2.3, 2.7)), { t, wind: 0.6 });
        } });
      burst(ctx, hr.q.x, hr.q.y - hr.S * 0.6, AR.seg(t, 2.5, 3.9), 44, W * 0.4, "rgba(246,215,126,A)", 9, 30);
      AR.pop(ctx, "CAVE EXIT", Math.min(W - 64, hr.q.x + hr.S * 0.75), hr.q.y - hr.S * 0.75, AR.seg(t, 2.4, 4.3), { size: 16 });
      AR.obj(p, "captain", R.HERO_Z / sc.HZ * W * 0.36 * 0.36);
      return;
    }
    // loss: lava fills the floor ahead and spikes line both side walls: he runs in and sinks
    const IN = 0.9;
    const camT = Math.min(t, IN + 0.1);
    const shake = t > IN ? 5 * (1 - AR.seg(t, IN, IN + 1.4)) : 0;
    const sc = R.scene(p, t, { moves: [], haz: [{ wall: 0, kind: "lava", a: IN - 0.05, b: 3.2 }, { wall: 1, kind: "spikes", a: 0.7, b: 1.3 }, { wall: 3, kind: "spikes", a: 0.7, b: 1.3 }, { wall: 2, kind: "spikes", a: 0.8, b: 1.2 }], camT, shake, poolK: 0.45 });
    const sink = 0.6 * AR.ease(AR.seg(t, IN, IN + 3.2));
    const hr = R.hero(p, t, sc, { noShadow: t > IN, noSparks: t > IN,
      draw: (c, q, S2) => {
        c.save(); c.beginPath(); c.rect(0, 0, W, q.y - S2 * 0.04); c.clip();
        AR.captainBack(c, q.x, q.y + sink * S2 * 0.95, S2, t < IN ? t * 14 : IN * 14 + Math.sin(t * 7) * 0.4, { t });
        c.restore();
        if (t > IN) {
          // the lava closes over him: a bright ring, bubbles, embers thrown up
          const k = AR.seg(t, IN, IN + 2.6);
          c.fillStyle = `rgba(255,236,170,${0.75 * (1 - k)})`; c.beginPath(); c.ellipse(q.x, q.y - S2 * 0.04, S2 * (0.22 + k * 0.3), S2 * 0.05, 0, 0, Math.PI * 2); c.fill();
          for (let i = 0; i < 8; i++) { const bk = ((t * 1.3 + i / 8) % 1); c.fillStyle = `rgba(255,${180 - i * 8},90,${1 - bk})`; c.beginPath(); c.arc(q.x + Math.sin(i * 2.4) * S2 * 0.28, q.y - S2 * 0.04 - bk * 10, 2 + bk * 5, 0, Math.PI * 2); c.fill(); }
          burst(c, q.x, q.y - S2 * 0.1, AR.seg(t, IN, IN + 1.5), 40, W * 0.32, "rgba(255,170,70,A)", 4, 140);
        }
      } });
    if (t > IN) {
      const red = 0.45 * (1 - AR.seg(t, IN + 0.5, IN + 3));
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.7);
      vg.addColorStop(0, "rgba(255,60,20,0)"); vg.addColorStop(1, `rgba(220,50,10,${red})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    AR.pop(ctx, "INTO THE LAVA", W / 2, hr.q.y - hr.S * 1.15, AR.seg(t, IN + 0.3, IN + 2.4), { size: 15, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    AR.obj(p, "captain", hr.S * 0.36);
  };

  /* The cavern past the corridor (round 2's): far walls, a lava lake, a stone ledge and a lit exit arch. */
  function cavern(ctx, W, H, vx, vy, t, PP, zMouth) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1A0806"); g.addColorStop(0.3, "#3A120A"); g.addColorStop(0.45, "#7A2A10"); g.addColorStop(1, "#2A0C06");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const ax = vx, ay = vy - H * 0.035, aw = W * 0.12, ah = H * 0.12;
    const glow = ctx.createRadialGradient(ax, ay, 0, ax, ay, W * 0.6);
    glow.addColorStop(0, "rgba(255,236,180,.85)"); glow.addColorStop(0.2, "rgba(255,200,120,.35)"); glow.addColorStop(1, "rgba(255,160,80,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    for (const [col, k, seed] of [["#2C0F0A", 0.55, 3], ["#1A0806", 0.85, 8]]) {
      const r = AR.rng(seed);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0);
      for (let x = 0; x <= W; x += W / 14) ctx.lineTo(x, H * (0.03 + r() * 0.08 * k));
      ctx.lineTo(W, 0); ctx.fill();
      for (let i = 0; i < 9; i++) { const x = r() * W, l = H * (0.04 + r() * 0.1) * k; ctx.beginPath(); ctx.moveTo(x - 8, H * 0.06); ctx.lineTo(x, H * 0.06 + l); ctx.lineTo(x + 8, H * 0.06); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(0, H * 0.06); ctx.lineTo(W * (0.22 * k), vy - H * 0.05); ctx.lineTo(W * 0.3 * k, vy + H * 0.05); ctx.lineTo(0, vy + H * 0.1); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W, H * 0.06); ctx.lineTo(W - W * 0.22 * k, vy - H * 0.05); ctx.lineTo(W - W * 0.3 * k, vy + H * 0.05); ctx.lineTo(W, vy + H * 0.1); ctx.fill();
    }
    ctx.fillStyle = "#FFF1C8"; ctx.beginPath(); ctx.moveTo(ax - aw / 2, ay + ah / 2); ctx.lineTo(ax - aw / 2, ay - ah / 6); ctx.quadraticCurveTo(ax, ay - ah * 0.75, ax + aw / 2, ay - ah / 6); ctx.lineTo(ax + aw / 2, ay + ah / 2); ctx.fill();
    ctx.strokeStyle = "#3A1A0C"; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI / 2 + i * 0.18 + Math.sin(t * 0.8 + i) * 0.02;
      const sg = ctx.createLinearGradient(ax, ay, ax + Math.cos(a) * H * 0.7, ay + Math.sin(a) * H * 0.7);
      sg.addColorStop(0, "rgba(255,230,170,.22)"); sg.addColorStop(1, "rgba(255,230,170,0)");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(ax - aw * 0.3, ay); ctx.lineTo(ax + Math.cos(a - 0.06) * H * 0.7, ay + Math.sin(a - 0.06) * H * 0.7); ctx.lineTo(ax + Math.cos(a + 0.06) * H * 0.7, ay + Math.sin(a + 0.06) * H * 0.7); ctx.lineTo(ax + aw * 0.3, ay); ctx.fill();
    }
    ctx.restore();
    const lakeY = vy + H * 0.04;
    const lg = ctx.createLinearGradient(0, lakeY, 0, H);
    lg.addColorStop(0, "#FFB24A"); lg.addColorStop(0.3, "#F06A1E"); lg.addColorStop(1, "#7A1E08");
    ctx.fillStyle = lg; ctx.fillRect(0, lakeY, W, H - lakeY);
    const r = AR.rng(17);
    for (let i = 0; i < 46; i++) {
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
    for (let i = 0; i < 30; i++) { const x = (i * 53.7) % W, y = H - ((t * 40 + i * 37) % (H - lakeY + 40)); ctx.fillStyle = `rgba(255,190,100,${0.4 + (i % 3) * 0.2})`; ctx.fillRect(x, y, 2, 3); }
  }
})();
