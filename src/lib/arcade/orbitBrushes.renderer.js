// Canvas brushes from the signed Action gallery (#712, claude/action-redesign-gallery): Orbit's round-1 chase-camera
// scene (assets/orbit.js), round 3's rocket (round-3/assets/rocket3.js, as 01-orbit.html swaps it in) and Orbit's win
// and loss finishes (assets/finishes.js). Display only: the 3D view's finish (orbit3dHud.renderer.ts) plays them on its
// 2D layer while the stage holds the submit. No gallery clock, DOM or window globals; the palette is the gallery's.
const AR = {};
(function () {
  AR.text = function (ctx, s, x, y, size, o) {
    o = o || {};
    ctx.save();
    ctx.font = `${o.weight || 800} ${size}px Archivo, system-ui, sans-serif`;
    ctx.textAlign = o.align || "center";
    ctx.textBaseline = o.base || "middle";
    if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.blur == null ? 12 : o.blur; }
    if (o.stroke) { ctx.lineWidth = o.strokeW || 4; ctx.strokeStyle = o.stroke; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); }
    ctx.fillStyle = o.color || "#EEF2FF";
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  AR.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  AR.lerp = (a, b, k) => a + (b - a) * k;
  AR.ease = (k) => { k = AR.clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  AR.easeOut = (k) => { k = AR.clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); };
  AR.seg = (t, a, b) => AR.clamp((t - a) / (b - a), 0, 1);
  AR.rng = function (seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  };
  AR.hexA = function (hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  AR.obj = function () {};
  AR.pop = function (ctx, s, x, y, k, o) {
    o = o || {};
    if (k <= 0 || k >= 1) return;
    const a = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
    const sc = k < 0.15 ? 0.7 + 0.3 * (k / 0.15) + 0.12 * Math.sin((k / 0.15) * Math.PI) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y - (o.rise == null ? 18 : o.rise) * k);
    ctx.scale(sc, sc);
    AR.text(ctx, s, 0, 0, o.size || 20, { color: o.color || "#F6D77E", stroke: "rgba(6,8,15,.85)", strokeW: 5, weight: 900, shadow: o.glow || "rgba(246,215,126,.55)", blur: 14 });
    ctx.restore();
  };
})();
/* Orbit, redesigned: a chase camera behind and above the rocket, the course laid on a tilted plane ahead, planets
   as lit, turning spheres. The world is the sim's 2D course (x across, y ahead); only the camera is new. */
(function () {
  "use strict";
  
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

/* Orbit, round 3: the rocket redrawn to sit with the realistic planets. Every part is drawn in today's sprite units
   (paintRocket in orbit.renderer.ts: nose at +10, body back to -6, fins to -9 and ±6), so the outline is today's and
   the art stays inside the hit circle (radius 10) plus the 2 px bounds rule. Lit from the planets' key light (upper
   left of the screen and towards the camera), turned into the rocket's own frame, so it shades as it turns.
   Materials: brushed warm-white metal with panel seams and rivets, a gold anodised nose cap, copper fins, a lit blue
   window, and an engine bell in the tail. The exhaust plume is an effect behind the tail, as today's glow. */
(function () {
  "use strict";
  
  const R3 = (AR.rocket3 = {});
  // the planets' key light, in screen terms (x right, y down, z towards the camera)
  const LS = norm([-0.55, -0.62, 0.56]);
  function norm(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function mix(a, b, k) { return a.map((x, i) => Math.round(x + (b[i] - x) * k)); }
  const css = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a == null ? 1 : a})`;

  /* Shade a cylinder across its width (local y from -1 to +1): Lambert on the light, a soft fill from below, a
     tight specular streak. Returns gradient stops for base colour c. */
  function cylStops(c, ly, lz, o) {
    o = o || {};
    const stops = [];
    for (let i = 0; i <= 12; i++) {
      const y = -1 + (i / 12) * 2;
      const nz = Math.sqrt(Math.max(0, 1 - y * y));
      const d = Math.max(0, y * ly + nz * lz);
      const lit = (o.amb == null ? 0.2 : o.amb) + 0.95 * d;
      const hy = y * ly + nz * lz;
      const spec = Math.pow(Math.max(0, hy), o.shine || 24) * (o.spec == null ? 0.8 : o.spec);
      const rim = Math.pow(1 - nz, 3) * 0.25;
      const col = c.map((x) => Math.min(255, Math.round(x * lit + 255 * spec + 120 * rim)));
      stops.push([i / 12, col]);
    }
    return stops;
  }
  function grad(ctx, y0, y1, stops, a) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    for (const [k, c] of stops) g.addColorStop(k, css(c, a));
    return g;
  }

  /* Today's outlines, in sprite units. */
  function bodyPath(ctx) {
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(4, -4.5, -6, -3); ctx.lineTo(-6, 3); ctx.quadraticCurveTo(4, 4.5, 10, 0); ctx.closePath();
  }
  function finPath(ctx, sgn) {
    ctx.beginPath(); ctx.moveTo(-6, -2 * sgn); ctx.lineTo(-9, -6 * sgn); ctx.lineTo(-2, -3 * sgn); ctx.closePath();
  }
  function nosePath(ctx) {
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(7, -2.6, 5, -2.6); ctx.lineTo(5, 2.6); ctx.quadraticCurveTo(7, 2.6, 10, 0); ctx.closePath();
  }

  /* The exhaust: a blue-white core with shock diamonds, an orange sheath, fading smoke. Behind the tail only. */
  R3.plume = function (ctx, s, t, k, o) {
    o = o || {};
    if (k <= 0) return;
    const fl = (7 + 2.2 * Math.sin(t * 41) + 1.2 * Math.sin(t * 23)) * k;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const sh = ctx.createLinearGradient(-8, 0, -8 - fl * 1.6, 0);
    sh.addColorStop(0, o.sputter ? "rgba(170,170,180,.7)" : "rgba(255,170,70,.85)");
    sh.addColorStop(0.5, o.sputter ? "rgba(110,110,120,.35)" : "rgba(255,110,40,.45)");
    sh.addColorStop(1, "rgba(255,80,30,0)");
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.moveTo(-8, -2.1); ctx.quadraticCurveTo(-8 - fl * 0.7, -2.9, -8 - fl * 1.6, 0); ctx.quadraticCurveTo(-8 - fl * 0.7, 2.9, -8, 2.1); ctx.fill();
    if (!o.sputter) {
      const core = ctx.createLinearGradient(-8, 0, -8 - fl, 0);
      core.addColorStop(0, "rgba(235,245,255,1)"); core.addColorStop(0.35, "rgba(150,200,255,.9)"); core.addColorStop(1, "rgba(120,170,255,0)");
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.moveTo(-8, -1.3); ctx.quadraticCurveTo(-8 - fl * 0.5, -1.2, -8 - fl, 0); ctx.quadraticCurveTo(-8 - fl * 0.5, 1.2, -8, 1.3); ctx.fill();
      // shock diamonds
      for (let d = 1; d <= 3; d++) {
        const x = -8 - fl * (0.22 * d), r = 0.9 - d * 0.18;
        ctx.fillStyle = `rgba(255,255,255,${0.75 - d * 0.18})`;
        ctx.beginPath(); ctx.moveTo(x + r, 0); ctx.lineTo(x, -r * 0.8); ctx.lineTo(x - r, 0); ctx.lineTo(x, r * 0.8); ctx.fill();
      }
    }
    ctx.restore();
    ctx.save();
    const glow = ctx.createRadialGradient(-8.5, 0, 0, -8.5, 0, 5 * k);
    glow.addColorStop(0, o.sputter ? "rgba(200,200,210,.25)" : "rgba(255,200,120,.45)"); glow.addColorStop(1, "rgba(255,160,80,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-8.5, 0, 5 * k, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  /* The rocket at X, Y on screen, nose along ang; s = screen px per sprite unit. o: {flame 0-1, t, sputter, glint}. */
  R3.draw = function (ctx, X, Y, ang, s, o) {
    o = o || {};
    const t = o.t || 0;
    // the light in the rocket's frame
    const c = Math.cos(ang), sn = Math.sin(ang);
    const lx = c * LS[0] + sn * LS[1], ly = -sn * LS[0] + c * LS[1], lz = LS[2];
    ctx.save();
    ctx.translate(X, Y); ctx.rotate(ang); ctx.scale(s, s);
    const flame = o.flame === true ? 1 : o.flame || 0;
    R3.plume(ctx, s, t, flame, o);

    // fins: copper sheet, the lit face catching the key light; a bright leading edge
    for (const sgn of [-1, 1]) {
      const face = Math.max(0, -sgn * ly * 0.6 + lz * 0.8);
      const cop = mix([120, 66, 26], [236, 160, 78], face);
      const fg = ctx.createLinearGradient(-9, -6 * sgn, -2, -2.5 * sgn);
      fg.addColorStop(0, css(mix(cop, [60, 30, 12], 0.35))); fg.addColorStop(0.6, css(cop)); fg.addColorStop(1, css(mix(cop, [255, 220, 170], 0.25)));
      ctx.fillStyle = fg; finPath(ctx, sgn); ctx.fill();
      ctx.strokeStyle = "rgba(255,214,160,.85)"; ctx.lineWidth = 0.28;
      ctx.beginPath(); ctx.moveTo(-2, -3 * sgn); ctx.lineTo(-9, -6 * sgn); ctx.stroke();
      ctx.strokeStyle = "rgba(40,18,6,.7)"; ctx.lineWidth = 0.22;
      ctx.beginPath(); ctx.moveTo(-9, -6 * sgn); ctx.lineTo(-6, -2 * sgn); ctx.stroke();
      // a rib down the fin
      ctx.strokeStyle = "rgba(60,30,10,.45)"; ctx.lineWidth = 0.16;
      ctx.beginPath(); ctx.moveTo(-4, -2.9 * sgn); ctx.lineTo(-7.4, -4.6 * sgn); ctx.stroke();
    }

    // the body: brushed warm-white metal on a cylinder
    const metal = [228, 224, 214];
    ctx.save();
    bodyPath(ctx); ctx.clip();
    ctx.fillStyle = grad(ctx, -4.5, 4.5, cylStops(metal, ly, lz, { amb: 0.36, shine: 30, spec: 0.5 }));
    ctx.fillRect(-7, -5, 18, 10);
    // brushing: fine streaks along the length
    const rnd = AR.rng(4242);
    for (let i = 0; i < 26; i++) {
      const y = -4 + rnd() * 8, x0 = -6 + rnd() * 6, L = 4 + rnd() * 8;
      ctx.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,.16)" : "rgba(70,64,54,.12)"; ctx.lineWidth = 0.09;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + L, y); ctx.stroke();
    }
    // panel seams round the body and one along it, with rivets
    ctx.strokeStyle = "rgba(48,44,40,.55)"; ctx.lineWidth = 0.2;
    for (const x of [-3.4, 2.4]) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, 5); ctx.stroke(); }
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 0.1;
    for (const x of [-3.2, 2.6]) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, 5); ctx.stroke(); }
    ctx.strokeStyle = "rgba(48,44,40,.4)"; ctx.lineWidth = 0.16;
    ctx.beginPath(); ctx.moveTo(-6, 1.2); ctx.lineTo(5, 1.6); ctx.stroke();
    ctx.fillStyle = "rgba(40,36,32,.55)";
    for (const x of [-3.4, 2.4]) for (const y of [-2.4, -1.2, 0, 1.2, 2.4]) { ctx.beginPath(); ctx.arc(x + 0.5, y, 0.14, 0, Math.PI * 2); ctx.fill(); }
    // soft occlusion where the body meets the tail ring
    const ao = ctx.createLinearGradient(-6, 0, -4, 0);
    ao.addColorStop(0, "rgba(20,18,16,.45)"); ao.addColorStop(1, "rgba(20,18,16,0)");
    ctx.fillStyle = ao; ctx.fillRect(-6, -5, 2, 10);
    // the sun's warm rim on the side facing it
    const rimSide = ly < 0 ? -1 : 1;
    const rg = ctx.createLinearGradient(0, rimSide * 4, 0, rimSide * 2.4);
    rg.addColorStop(0, "rgba(255,214,150,.55)"); rg.addColorStop(1, "rgba(255,214,150,0)");
    ctx.fillStyle = rg; ctx.fillRect(-6, Math.min(rimSide * 4, rimSide * 2.4), 16, 1.6);
    ctx.restore();
    bodyPath(ctx); ctx.strokeStyle = "rgba(10,10,14,.75)"; ctx.lineWidth = 0.3; ctx.stroke();

    // the tail ring and engine bell (inside the outline: x -6 to -8.2, half-width to 2.4)
    ctx.fillStyle = grad(ctx, -3, 3, cylStops([96, 98, 108], ly, lz, { amb: 0.3, shine: 18, spec: 0.5 }));
    ctx.fillRect(-6.4, -3, 0.9, 6);
    ctx.beginPath(); ctx.moveTo(-6.4, -1.6); ctx.lineTo(-8.2, -2.4); ctx.lineTo(-8.2, 2.4); ctx.lineTo(-6.4, 1.6); ctx.closePath();
    ctx.fillStyle = grad(ctx, -2.4, 2.4, cylStops([84, 80, 86], ly, lz, { amb: 0.32, shine: 14, spec: 0.6 }));
    ctx.fill();
    ctx.strokeStyle = "rgba(10,10,14,.8)"; ctx.lineWidth = 0.22; ctx.stroke();
    // bell bands, and the hot throat
    ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 0.12;
    ctx.beginPath(); ctx.moveTo(-7.2, -1.95); ctx.lineTo(-7.2, 1.95); ctx.stroke();
    if (flame > 0) {
      ctx.fillStyle = `rgba(255,${o.sputter ? 120 : 170},70,${0.55 * flame})`;
      ctx.beginPath(); ctx.ellipse(-8.1, 0, 0.35, 2.1, 0, 0, Math.PI * 2); ctx.fill();
    }

    // the nose cap: gold anodised, a lit cone
    ctx.save(); nosePath(ctx); ctx.clip();
    ctx.fillStyle = grad(ctx, -2.6, 2.6, cylStops([226, 170, 50], ly, lz, { amb: 0.28, shine: 20, spec: 0.75 }));
    ctx.fillRect(5, -3, 5.2, 6);
    // the cone darkens towards its tip where it turns away
    const tip = ctx.createLinearGradient(5, 0, 10, 0);
    tip.addColorStop(0, "rgba(255,240,200,.12)"); tip.addColorStop(0.7, "rgba(0,0,0,0)"); tip.addColorStop(1, "rgba(60,36,0,.35)");
    ctx.fillStyle = tip; ctx.fillRect(5, -3, 5.2, 6);
    ctx.restore();
    nosePath(ctx); ctx.strokeStyle = "rgba(60,36,4,.8)"; ctx.lineWidth = 0.22; ctx.stroke();
    // the joint ring between nose and body
    ctx.strokeStyle = "rgba(30,26,20,.7)"; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(5, -2.6); ctx.lineTo(5, 2.6); ctx.stroke();

    // the window: a metal bezel, blue glass lit from inside, a sharp reflection towards the light
    ctx.fillStyle = grad(ctx, -2.1, 2.1, cylStops([170, 172, 182], ly, lz, { amb: 0.35, shine: 20, spec: 0.7 }));
    ctx.beginPath(); ctx.arc(1, 0, 2.05, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,20,26,.8)"; ctx.lineWidth = 0.18; ctx.stroke();
    const wg = ctx.createRadialGradient(1 - ly * 0.4, -ly * 0.6, 0.1, 1, 0, 1.6);
    wg.addColorStop(0, "#BFE0FF"); wg.addColorStop(0.45, "#4D8CFF"); wg.addColorStop(1, "#14306E");
    ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(1, 0, 1.6, 0, Math.PI * 2); ctx.fill();
    // the cabin light inside
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const cl = ctx.createRadialGradient(1, 0, 0, 1, 0, 2.6);
    cl.addColorStop(0, "rgba(120,180,255,.5)"); cl.addColorStop(1, "rgba(80,140,255,0)");
    ctx.fillStyle = cl; ctx.beginPath(); ctx.arc(1, 0, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath(); ctx.ellipse(1 + lx * 0.5, ly * 0.75, 0.55, 0.32, -0.6, 0, Math.PI * 2); ctx.fill();
    // a catch glint along the hull
    if (o.glint) {
      const gx = AR.lerp(-6, 10, o.glint);
      const gg = ctx.createLinearGradient(gx - 2, 0, gx + 2, 0);
      gg.addColorStop(0, "rgba(255,240,200,0)"); gg.addColorStop(0.5, "rgba(255,240,200,.75)"); gg.addColorStop(1, "rgba(255,240,200,0)");
      ctx.save(); bodyPath(ctx); ctx.clip(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = gg; ctx.fillRect(gx - 2, -5, 4, 10); ctx.restore();
    }
    ctx.restore();
  };

  /* Today's outline as a thin line (the bounds panel lays it over round 3's rocket). */
  R3.outline = function (ctx, X, Y, s) {
    ctx.save(); ctx.translate(X, Y); ctx.scale(s, s); ctx.strokeStyle = "rgba(34,228,255,.9)"; ctx.lineWidth = 1.2 / s;
    bodyPath(ctx); ctx.stroke(); finPath(ctx, 1); ctx.stroke(); finPath(ctx, -1); ctx.stroke(); ctx.restore();
  };
  /* Today's sprite, exactly as paintRocket draws it (for the bounds panel). */
  R3.today = function (ctx, X, Y, s) {
    ctx.save(); ctx.translate(X, Y); ctx.scale(s, s);
    ctx.shadowColor = "rgba(255,214,102,0.4)"; ctx.shadowBlur = 6 * s;
    ctx.fillStyle = "#C8862A";
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-9, -6); ctx.lineTo(-2, -3); ctx.closePath();
    ctx.moveTo(-6, 2); ctx.lineTo(-9, 6); ctx.lineTo(-2, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#F4F1EA"; bodyPath(ctx); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#F5C542"; nosePath(ctx); ctx.fill();
    ctx.fillStyle = "#4D8CFF"; ctx.beginPath(); ctx.arc(1, 0, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
})();

// round 3's rocket in place of round 1's (as 01-orbit.html of round 3 does).
(function () {
  const O = AR.orbit, R3 = AR.rocket3;
  O.rocket = function (ctx, X, Y, ang, len, o) { R3.draw(ctx, X, Y, ang, len / 21, { flame: o && o.flame ? 1 : 0, t: o && o.t, sputter: o && o.sputter }); };
})();
(function () {
  "use strict";
  const FX = (AR.fin = {});
  FX.MOMENT = 4.4;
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

})();

export const orbitBrushes = AR;
