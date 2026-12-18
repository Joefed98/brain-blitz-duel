/* Orbit, redesigned: a chase camera behind and above the rocket, the course laid on a tilted plane ahead, planets
   as lit, turning spheres. The world is the sim's 2D course (x across, y ahead); only the camera is new. */
(function () {
  "use strict";
  const AR = window.AR;
  const O = (AR.orbit = {});
  const R_ORBIT = 50, SPEED = 135, OMEGA = 2.5, FUEL_S = 2.67;
  const KINDS = [
    { base: "#2F6FD0", dark: "#0B1E4A", feat: "#7FC0FF", kind: "ocean", tint: "#5AA8FF" },
    { base: "#C8643A", dark: "#3A1208", feat: "#F2A36B", kind: "rock", tint: "#FF9A5A" },
    { base: "#D9B373", dark: "#4A3416", feat: "#F6DCA4", kind: "gas", tint: "#F2CF86" },
    { base: "#2F9E7A", dark: "#08332A", feat: "#7FE2BC", kind: "ocean", tint: "#5AE0B0" },
    { base: "#B7C6E6", dark: "#27324E", feat: "#FFFFFF", kind: "ice", tint: "#BFE6FF" },
    { base: "#8B5FD0", dark: "#22104A", feat: "#C9A8FF", kind: "gas", tint: "#B48CFF" },
  ];

  /* The course: planets ahead, seeded. */
  O.course = function (seed, n) {
    const r = AR.rng(seed || 7);
    const pts = [];
    let x = 0, y = 0;
    for (let i = 0; i < n; i++) {
      const k = KINDS[i % KINDS.length];
      const pr = 17 + r() * 7;
      pts.push({ x, y, r: pr, k, spin: 0.25 + r() * 0.35, feats: feats(r, k), tilt: (r() - 0.5) * 0.5 });
      const side = i % 2 === 0 ? 1 : -1;
      const long = i === 2;
      y += long ? 290 : 175 + r() * 25;
      x = side * (55 + r() * 45);
    }
    return pts;
  };
  function feats(r, k) {
    const out = [];
    const n = k.kind === "gas" ? 3 : 7;
    for (let i = 0; i < n; i++) out.push({ lon: r() * Math.PI * 2, lat: (r() - 0.5) * 1.6, s: 0.18 + r() * 0.28 });
    return out;
  }

  /* The rocket's route: orbit, release on the tangent, fly, capture on the next ring (same radius, so the
     tangent line meets the next ring exactly). */
  O.route = function (pl) {
    const legs = [];
    let t = 0;
    let entry = null;
    for (let i = 0; i < pl.length - 1; i++) {
      const a = pl[i], b = pl[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
      const rel = Math.atan2(dy, dx) - Math.PI / 2;
      if (entry == null) entry = rel - 2.2;
      let sweep = (rel - entry) % (Math.PI * 2);
      if (sweep < 0) sweep += Math.PI * 2;
      if (sweep < 1.3) sweep += Math.PI * 2;
      const orbitT = sweep / OMEGA, flyT = dist / SPEED;
      legs.push({ i, t0: t, orbitT, flyT, entry, sweep, rel, dist, dir: [dx / dist, dy / dist] });
      t += orbitT + flyT;
      entry = rel;
    }
    return { legs, total: t };
  };
  O.at = function (pl, route, t) {
    for (const L of route.legs) {
      const a = pl[L.i];
      if (t < L.t0 + L.orbitT) {
        const th = L.entry + (t - L.t0) * OMEGA;
        return { x: a.x + R_ORBIT * Math.cos(th), y: a.y + R_ORBIT * Math.sin(th), hx: -Math.sin(th), hy: Math.cos(th), fly: false, leg: L, fuel: 1, planet: L.i };
      }
      if (t < L.t0 + L.orbitT + L.flyT) {
        const s = (t - L.t0 - L.orbitT) * SPEED;
        const px = a.x + R_ORBIT * Math.cos(L.rel), py = a.y + R_ORBIT * Math.sin(L.rel);
        const ft = t - L.t0 - L.orbitT;
        return { x: px + L.dir[0] * s, y: py + L.dir[1] * s, hx: L.dir[0], hy: L.dir[1], fly: true, leg: L, fuel: 1 - ft / FUEL_S, flyT: ft, planet: L.i };
      }
    }
    const L = route.legs[route.legs.length - 1], b = pl[L.i + 1];
    const th = L.rel + (t - route.total) * OMEGA;
    return { x: b.x + R_ORBIT * Math.cos(th), y: b.y + R_ORBIT * Math.sin(th), hx: -Math.sin(th), hy: Math.cos(th), fly: false, fuel: 1, planet: L.i + 1, leg: null };
  };

  /* Chase camera: behind and above, looking down the course. */
  O.camera = function (W, H, fx, fy) {
    const pitch = 0.66, back = 190, high = 185;
    const F = W * 1.34;
    const cx = fx * 0.85, cy = fy - back, cz = high;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const H0 = H * 0.62;
    return {
      F, H0, horizon: H0 - F * Math.tan(pitch),
      p(x, y, z) {
        const dx = x - cx, dy = y - cy, dz = z - cz;
        const depth = dy * cp - dz * sp;
        const sy = dy * sp + dz * cp;
        return { X: W / 2 + (F * dx) / depth, Y: H0 - (F * sy) / depth, s: F / depth, d: depth };
      },
    };
  };
  /* Camera focus: the rocket's recent average, a little ahead, so it glides rather than jerks. */
  O.focus = function (pl, route, t) {
    let fx = 0, fy = 0;
    for (let k = 0; k < 8; k++) { const q = O.at(pl, route, Math.max(0, t - k * 0.1)); fx += q.x; fy += q.y; }
    return [fx / 8, fy / 8 + 40];
  };

  /* Space: a deep gradient, the sun's glow on the horizon far ahead, nebula, far stars (static) and near dust
     (3D, so it parallaxes with the camera). */
  O.background = function (ctx, W, H, cam, t, o) {
    o = o || {};
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0A0818"); g.addColorStop(0.35, "#0B0F26"); g.addColorStop(1, "#04050C");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // nebula layer
    const r = AR.rng(31);
    for (let i = 0; i < 5; i++) {
      const x = r() * W, y = r() * H * 0.7, rad = W * (0.35 + r() * 0.4);
      const ng = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const col = i % 2 ? "rgba(98,60,180," : "rgba(30,90,170,";
      ng.addColorStop(0, col + "0.16)"); ng.addColorStop(1, col + "0)");
      ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
    }
    // the sun's warmth on the horizon
    const sx = W / 2, sy = Math.max(cam.horizon, 26);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.95);
    sg.addColorStop(0, "rgba(255,214,128,.42)"); sg.addColorStop(0.18, "rgba(255,170,80,.16)"); sg.addColorStop(1, "rgba(255,140,60,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    if (o.sun) O.sun(ctx, cam, o.sun, t, W);
    // far stars
    for (let i = 0; i < 130; i++) {
      const x = r() * W, y = r() * H, a = 0.25 + r() * 0.6;
      const tw = 0.7 + 0.3 * Math.sin(t * (1 + r() * 3) + i);
      ctx.fillStyle = `rgba(230,236,255,${a * tw})`;
      ctx.fillRect(x, y, r() < 0.1 ? 1.8 : 1.1, r() < 0.1 ? 1.8 : 1.1);
    }
    // near dust in 3D (the second, moving layer)
    if (!o.noDust) {
      const r2 = AR.rng(77);
      for (let i = 0; i < 160; i++) {
        const x = (r2() - 0.5) * 900, y = r2() * 2200 - 200, z = -60 - r2() * 220;
        const q = cam.p(x, y, z);
        if (q.d < 20 || q.X < -4 || q.X > W + 4 || q.Y < 0 || q.Y > H) continue;
        const s = AR.clamp(q.s * 1.4, 0.6, 2.6);
        ctx.fillStyle = `rgba(190,205,255,${AR.clamp(0.15 + q.s * 0.25, 0.1, 0.6)})`;
        ctx.fillRect(q.X, q.Y, s, s);
      }
    }
  };

  /* The sun at the end of the course: a white-gold core, a turning corona of flares, and a wide glow. */
  O.sun = function (ctx, cam, S, t, W, o) {
    o = o || {};
    const c = cam.p(S.x, S.y, 0);
    if (c.d < 10) return;
    const r = Math.max(10, S.r * c.s);
    const glow = ctx.createRadialGradient(c.X, c.Y, r * 0.5, c.X, c.Y, r * 5);
    glow.addColorStop(0, "rgba(255,226,150,.55)"); glow.addColorStop(0.35, "rgba(255,170,70,.16)"); glow.addColorStop(1, "rgba(255,140,60,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(c.X, c.Y, r * 5, 0, Math.PI * 2); ctx.fill();
    // corona: flares that turn slowly
    ctx.save(); ctx.translate(c.X, c.Y);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + t * 0.12 * (i % 2 ? 1 : -1);
      const len = r * (1.35 + 0.35 * Math.sin(t * 1.7 + i * 2.3));
      ctx.rotate(Math.PI * 2 / 18);
      const fg = ctx.createLinearGradient(0, r * 0.8, 0, len);
      fg.addColorStop(0, "rgba(255,236,170,.7)"); fg.addColorStop(1, "rgba(255,170,70,0)");
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(-r * 0.16, r * 0.85); ctx.quadraticCurveTo(Math.sin(a) * r * 0.2, len * 0.8, 0, len); ctx.quadraticCurveTo(Math.cos(a) * r * 0.2, len * 0.8, r * 0.16, r * 0.85); ctx.fill();
    }
    ctx.restore();
    if (o.ring) {
      ctx.save(); ctx.strokeStyle = o.ring; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.shadowColor = o.ring; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(c.X, c.Y, r * 1.55, r * 1.55 * 0.62, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    const core = ctx.createRadialGradient(c.X - r * 0.25, c.Y - r * 0.25, r * 0.1, c.X, c.Y, r);
    core.addColorStop(0, "#FFFDF2"); core.addColorStop(0.55, "#FFE7A0"); core.addColorStop(0.9, "#FFB54A"); core.addColorStop(1, "#F08A2A");
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(c.X, c.Y, r, 0, Math.PI * 2); ctx.fill();
    return { X: c.X, Y: c.Y, r };
  };

  /* A lit, turning sphere: base colour, surface features that rotate across it, shading from a key light at the
     upper left, a gold rim from the sun ahead, and an atmosphere. */
  O.planet = function (ctx, X, Y, rad, P, t, o) {
    o = o || {};
    const k = P.k;
    ctx.save();
    // atmosphere
    const ag = ctx.createRadialGradient(X, Y, rad * 0.9, X, Y, rad * 1.35);
    ag.addColorStop(0, AR.hexA(k.tint, 0.32)); ag.addColorStop(1, AR.hexA(k.tint, 0));
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(X, Y, rad * 1.35, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(X, Y, rad, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = k.base; ctx.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
    const rot = t * P.spin;
    ctx.translate(X, Y); ctx.rotate(P.tilt);
    if (k.kind === "gas") {
      for (let b = -4; b <= 4; b++) {
        const yy = (b / 4.6) * rad;
        const w = Math.sqrt(Math.max(0, rad * rad - yy * yy));
        ctx.fillStyle = b % 2 ? AR.hexA(k.feat, 0.45) : AR.hexA(k.dark, 0.28);
        ctx.beginPath(); ctx.ellipse(0, yy, w, rad * 0.075 + Math.abs(Math.sin(b * 1.7)) * rad * 0.05, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const f of P.feats) {
      const lon = f.lon + rot;
      const c = Math.cos(lon);
      if (c <= 0.02) continue;
      const fx = rad * Math.cos(f.lat) * Math.sin(lon), fy = -rad * Math.sin(f.lat);
      const sz = rad * f.s;
      ctx.fillStyle = k.kind === "rock" ? AR.hexA(k.dark, 0.5) : k.kind === "gas" ? AR.hexA("#7A2E14", 0.55) : AR.hexA(k.feat, k.kind === "ice" ? 0.8 : 0.62);
      ctx.beginPath(); ctx.ellipse(fx, fy, sz * c, sz * Math.cos(f.lat) * 0.85, 0, 0, Math.PI * 2); ctx.fill();
      if (k.kind === "rock") { ctx.strokeStyle = AR.hexA(k.feat, 0.45 * c); ctx.lineWidth = Math.max(0.8, rad * 0.03); ctx.stroke(); }
    }
    ctx.rotate(-P.tilt); ctx.translate(-X, -Y);
    // shading: key light upper left, terminator lower right
    const lg = ctx.createRadialGradient(X - rad * 0.45, Y - rad * 0.5, rad * 0.05, X - rad * 0.2, Y - rad * 0.2, rad * 1.45);
    lg.addColorStop(0, "rgba(255,250,235,.55)"); lg.addColorStop(0.25, "rgba(255,250,235,.08)");
    lg.addColorStop(0.62, "rgba(4,6,16,.25)"); lg.addColorStop(1, "rgba(4,6,16,.92)");
    ctx.fillStyle = lg; ctx.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
    ctx.restore();
    // the sun's gold rim along the top
    ctx.save();
    ctx.beginPath(); ctx.arc(X, Y, rad - 0.6, Math.PI * 1.08, Math.PI * 1.92);
    const rg = ctx.createLinearGradient(X - rad, Y, X + rad, Y);
    rg.addColorStop(0, "rgba(255,214,140,0)"); rg.addColorStop(0.5, "rgba(255,220,150,.55)"); rg.addColorStop(1, "rgba(255,214,140,0)");
    ctx.strokeStyle = rg; ctx.lineWidth = Math.max(1, rad * 0.045);
    ctx.shadowColor = "rgba(255,200,110,.6)"; ctx.shadowBlur = rad * 0.2; ctx.stroke();
    ctx.restore();
    if (o.target) {
      ctx.save();
      ctx.beginPath(); ctx.arc(X, Y, rad + 3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(34,228,255,.0)"; ctx.restore();
    }
  };

  /* The orbit ring as a projected circle; back half and front half drawn on either side of the planet. */
  O.ring = function (ctx, cam, P, half, o) {
    o = o || {};
    const N = 72, pc = cam.p(P.x, P.y, 0);
    ctx.save();
    ctx.setLineDash(o.solid ? [] : [5, 6]);
    ctx.lineWidth = o.w || 1.6;
    ctx.strokeStyle = o.color || AR.hexA(P.k.tint, 0.55);
    if (o.glow) { ctx.shadowColor = o.color; ctx.shadowBlur = 10; }
    ctx.beginPath();
    let on = false;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const q = cam.p(P.x + R_ORBIT * Math.cos(a), P.y + R_ORBIT * Math.sin(a), 0);
      const back = q.d > pc.d;
      if ((half === "back") === back) { if (!on) { ctx.moveTo(q.X, q.Y); on = true; } else ctx.lineTo(q.X, q.Y); }
      else on = false;
    }
    ctx.stroke();
    ctx.restore();
  };

  /* The rocket, drawn in screen space along its projected heading. len: on-screen length in px. */
  O.rocket = function (ctx, X, Y, ang, len, o) {
    o = o || {};
    ctx.save();
    ctx.translate(X, Y); ctx.rotate(ang);
    const L = len, w = len * 0.36;
    if (o.flame) {
      const fl = L * (0.45 + 0.25 * Math.sin((o.t || 0) * 40) * 0.5 + 0.12 * Math.sin((o.t || 0) * 23));
      const fg = ctx.createLinearGradient(-L * 0.5, 0, -L * 0.5 - fl, 0);
      fg.addColorStop(0, o.sputter ? "rgba(180,180,190,.8)" : "rgba(255,255,230,1)");
      fg.addColorStop(0.3, o.sputter ? "rgba(120,120,130,.5)" : "rgba(255,190,80,.95)");
      fg.addColorStop(1, "rgba(255,90,40,0)");
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(-L * 0.45, -w * 0.32); ctx.quadraticCurveTo(-L * 0.5 - fl, 0, -L * 0.45, w * 0.32); ctx.fill();
    }
    // fins
    ctx.fillStyle = "#E0384B";
    ctx.beginPath(); ctx.moveTo(-L * 0.2, -w * 0.45); ctx.lineTo(-L * 0.5, -w * 0.95); ctx.lineTo(-L * 0.46, -w * 0.3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-L * 0.2, w * 0.45); ctx.lineTo(-L * 0.5, w * 0.95); ctx.lineTo(-L * 0.46, w * 0.3); ctx.closePath(); ctx.fill();
    // body
    const bg = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
    bg.addColorStop(0, "#FFFFFF"); bg.addColorStop(0.55, "#D6DEEE"); bg.addColorStop(1, "#7D8AA8");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.bezierCurveTo(L * 0.38, -w * 0.55, -L * 0.1, -w * 0.55, -L * 0.45, -w * 0.4);
    ctx.lineTo(-L * 0.45, w * 0.4);
    ctx.bezierCurveTo(-L * 0.1, w * 0.55, L * 0.38, w * 0.55, L * 0.5, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(6,8,15,.7)"; ctx.lineWidth = 1; ctx.stroke();
    // nose and window
    ctx.fillStyle = "#E0384B";
    ctx.beginPath(); ctx.moveTo(L * 0.5, 0); ctx.bezierCurveTo(L * 0.44, -w * 0.32, L * 0.3, -w * 0.42, L * 0.27, -w * 0.43); ctx.lineTo(L * 0.27, w * 0.43); ctx.bezierCurveTo(L * 0.3, w * 0.42, L * 0.44, w * 0.32, L * 0.5, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(L * 0.08, 0, w * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = "#22E4FF"; ctx.fill(); ctx.strokeStyle = "#E2C07A"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  };

  /* The whole play scene at time t. Returns the rocket's state for the HUD. */
  O.scene = function (p, t, st) {
    const ctx = p.ctx, W = p.W, H = p.H;
    const pl = st.pl, route = st.route;
    const q = O.at(pl, route, t);
    const [fx, fy] = O.focus(pl, route, t);
    const cam = O.camera(W, H, fx, fy);
    O.background(ctx, W, H, cam, t, { sun: st.sun || { x: 0, y: pl[pl.length - 1].y + 700, r: 90 } });
    // stardust specks on the flight lines ahead
    const items = [];
    route.legs.forEach((L, li) => {
      const a = pl[L.i];
      const px = a.x + R_ORBIT * Math.cos(L.rel), py = a.y + R_ORBIT * Math.sin(L.rel);
      for (let k = 1; k <= 3; k++) {
        const s = (L.dist * k) / 4, tt = L.t0 + L.orbitT + s / SPEED;
        if (t >= tt) continue;
        items.push({ type: "dust", x: px + L.dir[0] * s, y: py + L.dir[1] * s });
      }
    });
    // depth-sorted drawing: planets (with ring halves), dust, rocket
    const draw = [];
    pl.forEach((P, i) => draw.push({ d: cam.p(P.x, P.y, 0).d, f: () => {
      const c = cam.p(P.x, P.y, 0);
      if (c.d < 30) return;
      const target = q.fly ? i === q.planet + 1 : i === q.planet + 1;
      const held = !q.fly && i === q.planet;
      const col = held ? "rgba(246,215,126,.85)" : target ? "rgba(34,228,255,.9)" : AR.hexA(P.k.tint, 0.4);
      O.ring(ctx, cam, P, "back", { color: col, w: held || target ? 2.2 : 1.4, solid: held, glow: held || target });
      O.planet(ctx, c.X, c.Y, P.r * c.s, P, t);
      O.ring(ctx, cam, P, "front", { color: col, w: held || target ? 2.2 : 1.4, solid: held, glow: held || target });
    } }));
    items.forEach((it) => draw.push({ d: cam.p(it.x, it.y, 0).d, f: () => {
      const c = cam.p(it.x, it.y, 0);
      const s = Math.max(1.5, 3.2 * c.s);
      ctx.save(); ctx.translate(c.X, c.Y);
      ctx.rotate(t * 1.6);
      ctx.fillStyle = "rgba(255,235,170,.95)"; ctx.shadowColor = "rgba(255,220,140,.9)"; ctx.shadowBlur = 8;
      for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.35, s * 0.35); ctx.lineTo(0, s * 1.6); ctx.lineTo(-s * 0.35, s * 0.35); ctx.fill(); }
      ctx.restore();
    } }));
    const rc = cam.p(q.x, q.y, 0);
    const ah = cam.p(q.x + q.hx * 6, q.y + q.hy * 6, 0);
    const ang = Math.atan2(ah.Y - rc.Y, ah.X - rc.X);
    const len = 21 * rc.s;
    draw.push({ d: rc.d - 0.01, f: () => {
      // trail
      ctx.save();
      ctx.lineCap = "round";
      for (let k = 1; k < 14; k++) {
        const a = O.at(pl, route, Math.max(0, t - k * 0.035)), b = O.at(pl, route, Math.max(0, t - (k - 1) * 0.035));
        const A = cam.p(a.x, a.y, 0), B = cam.p(b.x, b.y, 0);
        ctx.strokeStyle = q.fly ? `rgba(255,205,120,${0.55 * (1 - k / 14)})` : `rgba(246,215,126,${0.4 * (1 - k / 14)})`;
        ctx.lineWidth = Math.max(1, 4 * A.s * (1 - k / 14));
        ctx.beginPath(); ctx.moveTo(A.X, A.Y); ctx.lineTo(B.X, B.Y); ctx.stroke();
      }
      ctx.restore();
      O.rocket(ctx, rc.X, rc.Y, ang, len, { flame: q.fly, t });
    } });
    draw.sort((a, b) => b.d - a.d).forEach((o) => o.f());
    AR.obj(p, "rocket", len);
    // a capture flash on the ring just caught
    if (!q.fly && q.leg) {
      const since = t - q.leg.t0;
      const P = pl[q.planet], c = cam.p(P.x, P.y, 0);
      if (since < 0.5 && q.planet > 0) {
        ctx.save(); ctx.globalAlpha = 1 - since / 0.5;
        ctx.strokeStyle = "#F6D77E"; ctx.lineWidth = 3; ctx.shadowColor = "#F6D77E"; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.ellipse(c.X, c.Y, R_ORBIT * c.s * (1 + since * 0.4), R_ORBIT * c.s * 0.62 * (1 + since * 0.4), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
    return { q, cam, rc };
  };
  O.R_ORBIT = R_ORBIT;
  O.FUEL_S = FUEL_S;
})();
