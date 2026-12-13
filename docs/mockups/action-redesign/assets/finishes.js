/* The win and loss finishes for all six Action games. Each finish plays its moment from 0 to MOMENT seconds on the
   game's own redesigned art, then the scene dims and the RUN BANKED card (DOM, on the page) comes up. */
(function () {
  "use strict";
  const AR = window.AR;
  const FX = (AR.fin = {});
  FX.MOMENT = 4.4;
  FX.PERIOD = 7.6;

  /* A gentle camera shake, the same on every frame for the same t. */
  function shake(ctx, amt, t) {
    if (amt <= 0) return;
    ctx.translate(Math.sin(t * 91) * amt + Math.sin(t * 37) * amt * 0.5, Math.cos(t * 83) * amt * 0.7);
  }
  function sparks(ctx, X, Y, k, n, spread, col, seed) {
    if (k <= 0 || k >= 1) return;
    const r = AR.rng(seed || 3);
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, sp = spread * (0.4 + r() * 0.6);
      const x = X + Math.cos(a) * sp * k, y = Y + Math.sin(a) * sp * k + 60 * k * k;
      ctx.fillStyle = col.replace("A", String(1 - k));
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    ctx.restore();
  }

  /* ---------------- Orbit ---------------- */
  const OB = () => AR.orbit;
  FX.orbit = function (p, t, win) {
    const O = OB(), ctx = p.ctx, W = p.W, H = p.H;
    if (win) {
      // the sun ahead; the rocket comes in, slings round it in gold and settles on the corona
      const S = { x: 0, y: 900, r: 70 };
      const cam = O.camera(W, H, 0, S.y - 150);
      O.background(ctx, W, H, cam, t, { noDust: false });
      const R1 = S.r * 2.0, R2 = S.r * 1.18;
      const pos = (tt) => {
        if (tt < 1.0) { const k = AR.easeOut(tt / 1.0); return { x: AR.lerp(-150, -R1, k), y: AR.lerp(S.y - 380, S.y, k) }; }
        if (tt < 3.0) { const a = Math.PI + ((tt - 1.0) / 2.0) * Math.PI * 2.5; return { x: S.x + Math.cos(a) * R1, y: S.y + Math.sin(a) * R1 }; }
        const k = AR.ease(AR.seg(tt, 3.0, 3.8));
        const a = Math.PI + Math.PI * 5 + k * Math.PI * 0.5 * 1; // ends on the near side
        const R = AR.lerp(R1, R2, k);
        return { x: S.x + Math.cos(a) * R, y: S.y + Math.sin(a) * R };
      };
      // the sun and its corona, brightening as the rocket lands
      const land = AR.seg(t, 3.6, 4.2);
      const sc = O.sun(ctx, cam, S, t, W);
      const q = pos(Math.min(t, 3.8));
      const qc = cam.p(q.x, q.y, 0);
      // gold trail
      ctx.save(); ctx.lineCap = "round";
      for (let k = 1; k < 26; k++) {
        const a = pos(Math.max(0, Math.min(t, 3.8) - k * 0.03)), b = pos(Math.max(0, Math.min(t, 3.8) - (k - 1) * 0.03));
        const A = cam.p(a.x, a.y, 0), B = cam.p(b.x, b.y, 0);
        ctx.strokeStyle = `rgba(246,215,126,${0.85 * (1 - k / 26)})`; ctx.lineWidth = Math.max(1, 6 * (1 - k / 26));
        ctx.shadowColor = "rgba(246,215,126,.9)"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(A.X, A.Y); ctx.lineTo(B.X, B.Y); ctx.stroke();
      }
      ctx.restore();
      const nx = pos(Math.min(t, 3.8) + 0.02), nc = cam.p(nx.x, nx.y, 0);
      const ang = t < 3.8 ? Math.atan2(nc.Y - qc.Y, nc.X - qc.X) : -Math.PI / 2;
      const len = Math.max(W * 0.1, 21 * qc.s);
      O.rocket(ctx, qc.X, qc.Y, ang, len, { flame: t < 3.8, t });
      AR.obj(p, "rocket", len);
      if (land > 0 && sc) {
        ctx.save(); ctx.globalAlpha = 1 - land;
        ctx.strokeStyle = "#F6D77E"; ctx.lineWidth = 4; ctx.shadowColor = "#F6D77E"; ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.arc(sc.X, sc.Y, sc.r * (1.2 + land * 1.4), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        AR.pop(ctx, "CORONA", qc.X + len * 1.4, qc.Y - 6, AR.seg(t, 3.75, 5.0), { size: 16 });
      }
      AR.pop(ctx, "SLINGSHOT", W * 0.5, H * 0.2, AR.seg(t, 1.2, 2.6), { size: 15 });
      return;
    }
    // loss: the last flight runs dry; the flame sputters grey and the rocket drifts off, tumbling
    const S = { x: 0, y: 1500, r: 70 };
    const P = { x: 0, y: 0, r: 22, k: { base: "#C8643A", dark: "#3A1208", feat: "#F2A36B", kind: "rock", tint: "#FF9A5A" }, spin: 0.3, tilt: 0.2,
      feats: [{ lon: 0.4, lat: 0.3, s: 0.3 }, { lon: 2.0, lat: -0.4, s: 0.25 }, { lon: 3.8, lat: 0.1, s: 0.3 }, { lon: 5.1, lat: 0.6, s: 0.2 }] };
    const P2 = { x: -110, y: 330, r: 20, k: { base: "#2F9E7A", dark: "#08332A", feat: "#7FE2BC", kind: "ocean", tint: "#5AE0B0" }, spin: 0.3, tilt: -0.2,
      feats: [{ lon: 0.4, lat: 0.3, s: 0.3 }, { lon: 2.4, lat: -0.4, s: 0.28 }, { lon: 4.0, lat: 0.2, s: 0.3 }] };
    const path = (tt) => {
      const a = Math.min(tt, 1.4), b = Math.max(0, tt - 1.4);
      return { x: 20 + a * 25 + b * 22, y: 40 + a * 110 + b * 85 };
    };
    const cam = O.camera(W, H, -20, 170);
    O.background(ctx, W, H, cam, t, { sun: S });
    for (const pl of [P2, P]) {
      const c = cam.p(pl.x, pl.y, 0);
      if (c.d > 30) { O.ring(ctx, cam, pl, "back", { color: AR.hexA(pl.k.tint, pl === P2 ? 0.9 : 0.35), glow: pl === P2 }); O.planet(ctx, c.X, c.Y, pl.r * c.s, pl, t); O.ring(ctx, cam, pl, "front", { color: AR.hexA(pl.k.tint, pl === P2 ? 0.9 : 0.35), glow: pl === P2 }); }
    }
    const q = path(t), qc = cam.p(q.x, q.y, 0);
    const len = Math.max(W * 0.1, 21 * qc.s) * (t > 1.6 ? AR.lerp(1, 0.55, AR.seg(t, 1.6, 4.4)) : 1);
    const tumble = t > 1.5 ? (t - 1.5) * 2.2 : 0;
    const flame = t < 1.5 || (t < 2.1 && Math.sin(t * 50) > 0.2);
    O.rocket(ctx, qc.X, qc.Y, -Math.PI / 2 + 0.35 + tumble, len, { flame, sputter: t > 0.9, t });
    if (t > 1.0) {
      // grey puffs
      for (let i = 0; i < 6; i++) {
        const tt = 1.0 + i * 0.18; if (t < tt) continue;
        const a = path(tt), ac = cam.p(a.x, a.y, 0), u = AR.seg(t, tt, tt + 1.6);
        ctx.fillStyle = `rgba(150,150,165,${0.45 * (1 - u)})`; ctx.beginPath(); ctx.arc(ac.X - 6, ac.Y + 10, 4 + u * 14, 0, Math.PI * 2); ctx.fill();
      }
    }
    AR.obj(p, "rocket", Math.max(W * 0.1, 21 * qc.s));
    // the fuel meter, empty and flashing red
    const fuel = AR.clamp(1 - t / 1.5, 0, 1) * 0.3;
    const bx = 14, by = H - 34, bw = W - 28;
    ctx.fillStyle = "rgba(10,12,24,.8)"; ctx.fillRect(bx, by, bw, 18);
    ctx.fillStyle = fuel > 0 ? "#FF6B5A" : `rgba(255,70,80,${0.4 + 0.4 * Math.sin(t * 10)})`;
    ctx.fillRect(bx + 2, by + 2, fuel > 0 ? (bw - 4) * fuel : bw - 4, 14);
    AR.text(ctx, fuel > 0 ? "FUEL" : "EMPTY", bx + bw / 2, by + 9, 12, { color: "#FFFFFF", weight: 800 });
    AR.pop(ctx, "OUT OF FUEL", Math.min(W - 70, qc.X + 50), qc.Y - 30, AR.seg(t, 1.55, 3.0), { size: 15, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
  };

  /* ---------------- Iron Wall ---------------- */
  FX.iron = function (p, t, win) {
    const I = AR.iron, ctx = p.ctx, W = p.W, H = p.H;
    const v = I.view(W, H);
    ctx.save();
    if (!win) shake(ctx, t > 1.5 && t < 3.0 ? 7 * (1 - AR.seg(t, 1.5, 3.0)) : 0, t);
    I.world(ctx, W, H, v, t);
    if (win) {
      // battle smoke hanging over the road, clearing as the last tank burns
      const d = 230, lx = 0;
      const hit = 0.9;
      const tk = I.tank(ctx, v, lx, d - Math.min(t, hit) * 20, { big: 1.5, kind: "H", burnt: t > hit + 0.1, weak: t < hit ? 1 : 0, pulse: Math.sin(t * 10) * 0.5 + 0.5, hp: 4, hpLeft: 1, tread: t * 3 });
      if (t > hit) {
        // fire on the hull
        for (let i = 0; i < 7; i++) {
          const u = ((t * 1.4 + i / 7) % 1);
          const fx = tk.X + Math.sin(i * 2.1) * tk.w * 0.2, fy = tk.Y + tk.w * 0.2 - u * tk.w * 0.7;
          const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, tk.w * (0.18 - u * 0.1));
          g.addColorStop(0, `rgba(255,230,150,${1 - u})`); g.addColorStop(1, "rgba(255,90,30,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, tk.w * 0.2, 0, Math.PI * 2); ctx.fill();
        }
        I.smoke(ctx, tk.X, tk.Y, H * 0.3, t, 0.8, W);
        I.boom(ctx, tk.X, tk.Y, tk.w * 0.5, AR.seg(t, hit, hit + 1.0));
      }
      const fog = 0.55 * (1 - AR.seg(t, 1.2, 3.6));
      if (fog > 0) { ctx.fillStyle = `rgba(70,60,58,${fog})`; ctx.fillRect(0, 0, W, v.wallTop); }
      // the sun breaking through as it clears
      const sun = AR.seg(t, 2.0, 3.8);
      if (sun > 0) {
        const g = ctx.createLinearGradient(W * 0.72, 0, W * 0.3, v.wallTop);
        g.addColorStop(0, `rgba(255,230,170,${0.35 * sun})`); g.addColorStop(1, "rgba(255,230,170,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, v.wallTop);
      }
      const shellK = AR.seg(t, 0.4, hit);
      if (shellK > 0 && shellK < 1) {
        const sx = AR.lerp(W / 2, tk.X, shellK), sy = AR.lerp(v.wallTop - 10, tk.Y, shellK);
        ctx.fillStyle = "#FFE7A8"; ctx.beginPath(); ctx.arc(sx, sy, 4 * (1 - shellK) + 2, 0, Math.PI * 2); ctx.fill();
      }
      I.wall(ctx, W, H, v, tk.X, tk.Y, t, { recoil: AR.seg(t, 0.4, 0.55) < 1 && t > 0.4 ? 1 - AR.seg(t, 0.4, 0.7) : 0, flash: t > 0.4 && t < 0.55 ? 1 : 0 });
      if (t < hit + 0.3) I.crosshair(ctx, tk.X, tk.Y, true, t);
      AR.obj(p, "crosshair", 44);
      AR.pop(ctx, "WAVE CLEAR", W / 2, v.hy + 40, AR.seg(t, 2.2, 3.8), { size: 18 });
    } else {
      // the last tanks reach the wall and fire; the parapet cracks with a shake
      const tanks = [[-30, 160 - Math.min(t, 1.2) * 40], [36, 190 - Math.min(t, 1.2) * 40]];
      let last;
      for (const [lx, d] of tanks) last = I.tank(ctx, v, lx, d, { big: 1.5, kind: "M", tread: t * 3, hp: 2 });
      const fire = AR.seg(t, 1.4, 1.6);
      if (t > 1.4 && t < 1.7) {
        const g = ctx.createRadialGradient(last.X, last.Y + last.w * 0.1, 0, last.X, last.Y, last.w);
        g.addColorStop(0, "rgba(255,250,210,1)"); g.addColorStop(1, "rgba(255,140,50,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(last.X, last.Y, last.w, 0, Math.PI * 2); ctx.fill();
      }
      I.wall(ctx, W, H, v, W / 2, v.hy + 60, t, {});
      // cracks spreading over the parapet from the impact
      const k = AR.seg(t, 1.5, 2.8);
      if (fire >= 1 && k > 0) {
        const ix = W * 0.46, iy = v.wallTop + (H - v.wallTop) * 0.35;
        const r = AR.rng(21);
        ctx.save(); ctx.strokeStyle = "#140F0C"; ctx.lineCap = "round";
        for (let i = 0; i < 9; i++) {
          let x = ix, y = iy; const a0 = r() * Math.PI * 2;
          ctx.lineWidth = 2.6 - i * 0.15; ctx.beginPath(); ctx.moveTo(x, y);
          for (let s = 0; s < 6; s++) { const a = a0 + (r() - 0.5) * 1.1; const L = W * 0.06 * k; x += Math.cos(a) * L; y += Math.sin(a) * L * 0.6; ctx.lineTo(x, y); }
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(255,210,150,.4)"; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
        I.boom(ctx, ix, iy, W * 0.1, AR.seg(t, 1.5, 2.5));
        // dust and stones falling
        for (let i = 0; i < 14; i++) { const u = AR.seg(t, 1.5 + i * 0.03, 2.8); if (u <= 0 || u >= 1) continue; ctx.fillStyle = `rgba(120,98,80,${1 - u})`; ctx.fillRect(ix + (r() - 0.5) * W * 0.4, iy + u * u * 160, 4, 4); }
        const red = (1 - AR.seg(t, 1.5, 2.4)) * 0.35;
        if (red > 0) { const g = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W); g.addColorStop(0, "rgba(220,30,40,0)"); g.addColorStop(1, `rgba(220,30,40,${red})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      }
      AR.obj(p, "tank", last.w);
      AR.pop(ctx, "WALL BREACHED", W / 2, v.hy + 34, AR.seg(t, 1.8, 3.6), { size: 16, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    }
    ctx.restore();
  };

  /* ---------------- Grappler ---------------- */
  FX.grap = function (p, t, win) {
    const G = AR.grap, ctx = p.ctx, W = p.W, H = p.H;
    const L = G.layout(W, H);
    G.back(ctx, W, H, 0, t);
    G.canopy(ctx, W, H, 0, L, t);
    G.water(ctx, W, H, 0, L, t);
    const S = L.hero;
    const ax = W * 0.42, ay = L.canopy, len = H * 0.33;
    if (win) {
      // the last swing, then the landing on the final platform with the flag
      const px = W * 0.76;
      G.platform(ctx, px, L.plat, H, L);
      // the finish flag
      ctx.fillStyle = "#3B2616"; ctx.fillRect(px + W * 0.08, L.plat - 64, 3, 64);
      ctx.fillStyle = "#F6D77E"; ctx.beginPath(); ctx.moveTo(px + W * 0.08 + 3, L.plat - 64); ctx.lineTo(px + W * 0.08 + 30 + Math.sin(t * 6) * 3, L.plat - 56); ctx.lineTo(px + W * 0.08 + 3, L.plat - 48); ctx.fill();
      G.platform(ctx, W * 0.1, L.plat, H, L);
      let hx, hy, pose, held = t < 1.0;
      const ph = -0.75 + AR.ease(Math.min(t, 1.0)) * 1.25;
      const rx = ax + Math.sin(ph) * len, ry = ay + Math.cos(ph) * len;
      G.vine(ctx, ax, ay, held ? rx : ax + Math.sin(Math.sin(t * 2) * 0.3) * len, held ? ry : ay + len, held ? 0 : 0.6, t, held);
      if (held) { hx = rx; hy = ry; pose = AR.pose("hang"); AR.captain(ctx, hx, hy, S, pose, { anchor: "hand", t, wind: 0.5 }); }
      else {
        const k = AR.seg(t, 1.0, 1.7);
        const sx = rx, sy = ry + S * 0.95, ex = px, ey = L.plat;
        hx = AR.lerp(sx, ex, k); hy = AR.lerp(sy, ey, k) - Math.sin(k * Math.PI) * H * 0.12;
        pose = k < 1 ? AR.pose("jump") : AR.mixPose(AR.pose("stand"), AR.pose("win"), AR.seg(t, 1.8, 2.2));
        AR.captain(ctx, hx, hy, S, pose, { t, wind: 0.4 });
        if (k >= 1) {
          const kk = AR.seg(t, 1.7, 3.2);
          sparks(ctx, ex, ey - S * 0.5, kk, 40, W * 0.4, "rgba(246,215,126,A)", 5);
          AR.pop(ctx, "COURSE CLEAR", W * 0.5, H * 0.3, AR.seg(t, 1.9, 3.8), { size: 18 });
        }
      }
      AR.obj(p, "captain", S * 0.45);
      G.motes(ctx, W, H, t);
      return;
    }
    // loss: the pterodactyl swoops in and snatches him off the vine
    G.platform(ctx, W * 0.1, L.plat, H, L);
    const grab = 1.5;
    const ph = Math.sin(t * 2.2) * 0.55;
    const rx = ax + Math.sin(ph) * len, ry = ay + Math.cos(ph) * len;
    const pteroPath = (tt) => {
      if (tt < grab) { const k = AR.ease(tt / grab); return { x: AR.lerp(W * 1.3, rx, k), y: AR.lerp(-H * 0.05, ry - S * 0.3, k) }; }
      const k = AR.seg(tt, grab, grab + 3.4);
      return { x: AR.lerp(rx, -W * 0.3, k * k), y: AR.lerp(ry - S * 0.3, H * 0.02, Math.sqrt(k)) };
    };
    const pt = pteroPath(t);
    const gx = t < grab ? rx : rx, gy = t < grab ? ry : ry;
    G.vine(ctx, ax, ay, t < grab ? rx : ax + Math.sin(Math.sin(t * 4) * 0.4) * len, t < grab ? ry : ay + len, 0.4, t, t < grab);
    // the shadow sweeping over him first
    if (t > 0.6 && t < grab) { ctx.fillStyle = `rgba(0,0,0,${0.2 * AR.seg(t, 0.6, grab)})`; ctx.beginPath(); ctx.ellipse(pt.x, L.plat + 20, 70, 12, 0, 0, Math.PI * 2); ctx.fill(); }
    const sz = W / 260;
    G.ptero(ctx, pt.x, pt.y, sz, t * 9, t < grab ? -1 : -1);
    if (t < grab) AR.captain(ctx, gx, gy, S, AR.pose("hang"), { anchor: "hand", t, wind: 0.5 });
    else AR.captain(ctx, pt.x + 4 * sz, pt.y + 14 * sz, S, AR.pose("fall"), { anchor: "hand", t, wind: 0.9, rot: Math.sin(t * 6) * 0.2 });
    AR.obj(p, "captain", S * 0.45);
    if (t > grab) for (let i = 0; i < 8; i++) { const u = AR.seg(t, grab + i * 0.05, grab + 1.3); if (u > 0 && u < 1) { ctx.fillStyle = `rgba(90,170,70,${1 - u})`; ctx.fillRect(rx + Math.sin(i * 3) * 30 * u, ry + u * 120, 5, 3); } }
    AR.pop(ctx, "SNATCHED", W * 0.62, H * 0.5, AR.seg(t, grab + 0.1, grab + 1.7), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    G.motes(ctx, W, H, t);
  };

  /* ---------------- Moon Climb ---------------- */
  FX.moon = function (p, t, win) {
    const M = AR.moon, ctx = p.ctx, W = p.W, H = p.H;
    const L = M.layout(W, H);
    const bw = L.bw, bh = L.bh;
    if (win) {
      // the walls fall away below; lanterns rise round him to the full moon
      const k = AR.ease(AR.seg(t, 0, 3.4));
      const camY = k * H * 1.2;
      M.sky(ctx, W, H, L, camY, t, { moonY: -H * 0.05 + k * H * 0.05, moonR: W * (0.2 + 0.16 * k) });
      ctx.save(); ctx.translate(0, camY); M.walls(ctx, L, camY, t); ctx.restore();
      const r = AR.rng(6);
      for (let i = 0; i < 18; i++) {
        const x = W * (0.08 + r() * 0.84), base = H * (0.6 + r() * 0.8), sp = 60 + r() * 60;
        const y = base - (t + 1) * sp + k * H * 0.3;
        if (y < -20 || y > H + 20) continue;
        M.lantern(ctx, x, y, t, 0.8 + r() * 0.7);
      }
      // he rides the last lantern up and stands in front of the moon
      const hx = W * 0.5, hy = AR.lerp(H * 0.86, H * 0.58, k);
      M.lantern(ctx, hx, hy - bh - 14, t, 1.6);
      ctx.strokeStyle = "rgba(60,34,16,.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx, hy - bh - 2); ctx.lineTo(hx, hy - bh); ctx.stroke();
      const pose = t < 3.4 ? AR.pose("hang") : AR.mixPose(AR.pose("hang"), AR.pose("win"), AR.seg(t, 3.4, 3.8));
      M.ninja(ctx, { x: hx - bw / 2, y: hy - bh, w: bw, h: bh }, pose, 1, t, { showBox: false });
      AR.obj(p, "ninja", bw);
      AR.pop(ctx, "MOON REACHED", W / 2, H * 0.2, AR.seg(t, 3.0, 4.6), { size: 18 });
      return;
    }
    // loss: struck off the wall, he falls past the camera while the walls rush up
    const fallK = AR.seg(t, 0.8, 4.2);
    const camY = -fallK * fallK * H * 1.6;
    M.sky(ctx, W, H, L, camY, t);
    ctx.save(); ctx.translate(0, camY % (bh * 2)); M.walls(ctx, L, camY, t); ctx.restore();
    // speed streaks
    if (fallK > 0) { ctx.strokeStyle = `rgba(220,230,255,${0.25 * fallK})`; ctx.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const x = L.xL + ((i * 37) % (L.xR - L.xL)); const y = ((i * 97 - camY * 2) % H + H) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40 * fallK); ctx.stroke(); } }
    // the blade that struck him
    if (t < 1.4) M.katana(ctx, L, 1, H * 0.42);
    const scale = 1 + fallK * fallK * 2.2;
    const hx = L.xR - bw * 0.6 - fallK * W * 0.28, hy = H * 0.5 + fallK * H * 0.3;
    const box = { x: hx - (bw * scale) / 2, y: hy - bh * scale, w: bw * scale, h: bh * scale };
    if (t < 0.8) M.ninja(ctx, { x: L.xR - bw - 2, y: H * 0.5 - bh, w: bw, h: bh }, AR.pose("cling"), -1, t, { showBox: false });
    else {
      ctx.save(); ctx.globalAlpha = 1 - AR.seg(t, 3.8, 4.4);
      ctx.translate(box.x + box.w / 2, box.y + box.h / 2); ctx.rotate((t - 0.8) * 1.6);
      M.ninja(ctx, { x: -box.w / 2, y: -box.h / 2, w: box.w, h: box.h }, AR.pose("fall"), -1, t, { showBox: false });
      ctx.restore();
    }
    if (t > 0.75 && t < 1.1) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - AR.seg(t, 0.75, 1.1))})`; ctx.fillRect(0, 0, W, H); }
    AR.obj(p, "ninja", bw);
    AR.pop(ctx, "KNOCKED OFF", W * 0.5, H * 0.84, AR.seg(t, 0.9, 2.6), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
  };

  /* ---------------- High Rise ---------------- */
  FX.rise = function (p, t, win) {
    const R = AR.rise, ctx = p.ctx, W = p.W, H = p.H;
    const fh = W * 0.075;
    const cam = win ? AR.ease(AR.seg(t, 1.2, 3.6)) * -6 : 0;
    R.sky(ctx, W, H, cam, t);
    const wave = win ? AR.seg(t, 1.2, 3.6) : 0;
    R.city(ctx, W, H, cam, t, { lit: win ? 0.35 + wave * 0.6 : 0.3, wave: win ? wave : 0 });
    const topY = H * 0.62 - cam * fh * 0.6;
    const bw = W * 0.3;
    // the tower: twelve floors visible, slight offsets
    const xs = [];
    for (let i = 0; i < 12; i++) xs.push(W / 2 - bw / 2 + Math.sin(i * 1.7) * 3);
    for (let i = 0; i < 12; i++) {
      const y = topY + (11 - i) * fh;
      if (y > H) continue;
      R.block(ctx, xs[i], y, bw, fh, { gold: i % 5 === 2, seed: i, lit: win ? Math.min(1, 0.6 + wave) : 0.7, glow: win && wave > 0.2 && i % 5 === 2 });
    }
    if (win) {
      // the final block lands perfect, then the city lights sweep out from the tower
      const k = AR.seg(t, 0.2, 0.8);
      const y = AR.lerp(topY - fh * 6, topY - fh, k * k);
      R.block(ctx, xs[11], y, bw, fh, { gold: true, seed: 50, glow: true, sheen: t * 0.6 });
      if (k >= 1) R.flash(ctx, xs[11], topY, bw, (t - 0.8) / 0.7);
      if (wave > 0) {
        const g = ctx.createRadialGradient(W / 2, topY, 0, W / 2, topY, W * (0.2 + wave));
        g.addColorStop(0, `rgba(255,214,140,${0.25 * wave})`); g.addColorStop(1, "rgba(255,214,140,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      AR.pop(ctx, "PERFECT +2", W / 2 + bw / 2 + 46, topY - fh / 2, AR.seg(t, 0.8, 2.0), { size: 15, color: "#FFFFFF", glow: "rgba(255,255,255,.5)" });
      AR.pop(ctx, "SKYLINE LIT", W / 2, H * 0.18, AR.seg(t, 2.0, 3.8), { size: 18 });
      R.crane(ctx, W, 18, W / 2, t);
      AR.obj(p, "block", bw);
      return;
    }
    // loss: the top block lands far off its edge, tips and falls
    const off = bw * 0.62;
    const k = AR.seg(t, 0.2, 0.8);
    const lx = xs[11] + off;
    if (t < 0.8) R.block(ctx, lx, AR.lerp(topY - fh * 6, topY - fh, k * k), bw, fh, { seed: 51 });
    else {
      const u = (t - 0.8) * 0.55;
      const pivotX = xs[11] + bw, pivotY = topY;
      const ang = Math.min(Math.PI * 0.6, u * u * 3.2);
      const drop = u > 0.55 ? (u - 0.55) * (u - 0.55) * H * 1.6 : 0;
      ctx.save(); ctx.translate(pivotX + (u > 0.55 ? (u - 0.55) * 60 : 0), pivotY + drop); ctx.rotate(ang + (u > 0.55 ? (u - 0.55) * 2 : 0));
      R.block(ctx, lx - pivotX, -fh, bw, fh, { seed: 51 }); ctx.restore();
      if (u < 0.4) { ctx.fillStyle = `rgba(200,200,220,${0.5 * (1 - u / 0.4)})`; ctx.beginPath(); ctx.ellipse(pivotX, pivotY, 20 + u * 40, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    R.crane(ctx, W, 18, lx + bw / 2, t);
    AR.obj(p, "block", bw);
    AR.pop(ctx, "TOPPLED", W / 2, H * 0.2, AR.seg(t, 1.2, 3.0), { size: 18, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
  };

  /* ---------------- Roofbound ---------------- */
  FX.roof = function (p, t, win) {
    const F = AR.roof, ctx = p.ctx, W = p.W, H = p.H;
    if (win) {
      // the course runs on to the exit; the camera stops, he runs out into the light
      F.A(p, Math.min(5.5 + t, 7.3), { hero: false, exit: AR.seg(t, 0, 2.0) });
      const geo = F.Ageo(p, Math.min(5.5 + t, 7.3));
      const S = W * 0.3;
      const hx = geo.heroX + Math.max(0, t - 1.8) * W * 0.32;
      AR.captain(ctx, hx, geo.yFloor, S, AR.pose("run", t * 14), { t, wind: 0.5 });
      AR.obj(p, "captain", S * 0.45);
      const white = AR.seg(t, 2.6, 3.8);
      if (white > 0) { ctx.fillStyle = `rgba(255,236,190,${white * 0.78})`; ctx.fillRect(0, 0, W, H); }
      AR.pop(ctx, "CAVE EXIT", W * 0.5, H * 0.4, AR.seg(t, 2.8, 4.4), { size: 18 });
      return;
    }
    // loss: the floor ends at the lava gap; he falls in and sinks
    const tc = 3.2 + Math.min(t, 0.7);
    F.A(p, tc, { hero: false, forceFloor: true });
    const geo = F.Ageo(p, tc);
    const S = W * 0.3;
    const lavaTop = geo.yFloor + 26;
    if (t < 0.7) AR.captain(ctx, geo.heroX, geo.yFloor, S, AR.pose("run", t * 14), { t, wind: 0.5 });
    else {
      const u = t - 0.7;
      const y = Math.min(lavaTop + S * 0.15, geo.yFloor + u * u * 900) + Math.max(0, u - 0.3) * S * 0.33;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, lavaTop + 2); ctx.clip();
      AR.captain(ctx, geo.heroX + u * 40, y, S, AR.pose("fall"), { t, wind: 0.8 });
      ctx.restore();
      sparks(ctx, geo.heroX + 30, lavaTop, AR.seg(t, 1.0, 2.6), 40, W * 0.3, "rgba(255,170,70,A)", 9);
      if (u > 0.3 && u < 2.5) { ctx.fillStyle = `rgba(255,240,180,${0.7 * (1 - (u - 0.3) / 2.2)})`; ctx.beginPath(); ctx.ellipse(geo.heroX + 30, lavaTop + 2, 30 + u * 20, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    AR.obj(p, "captain", S * 0.45);
    AR.pop(ctx, "INTO THE LAVA", W * 0.5, H * 0.45, AR.seg(t, 1.2, 3.0), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
  };
})();
