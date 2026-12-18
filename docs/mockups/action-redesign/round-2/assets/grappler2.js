/* Grappler, round 2: round 1's zoom and camera in today's darker jungle (deep greens, moonlit mist, warm lantern pools).
   Round 1: a lit prehistoric jungle, zoomed in so Captain Joulz is big. The camera holds still while
   he swings a stretch and moves on only once he lands on its platform. Grabbable vines glow; a sliding vine rides a
   track with end stops. */
(function () {
  "use strict";
  const AR = window.AR;
  const G = (AR.grap = {});

  G.layout = function (W, H) {
    const D = W * 0.8;
    return {
      D, W, H,
      hero: W * 0.31,
      plat: H * 0.68, water: H * 0.84, canopy: H * 0.13,
      x0: W * 0.13,
      v1: { x: W * 0.43, L: H * 0.31 },
      v2: { x0: W * 0.62, x1: W * 0.84, L: H * 0.28 },
      gate: { x: W * 0.6, y: H * 0.36 },
    };
  };

  /* Background layers, drawn in screen space with parallax on the camera x. */
  G.back = function (ctx, W, H, camX, t, o) {
    o = o || {};
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0B2A22"); sky.addColorStop(0.35, "#0E3A2E"); sky.addColorStop(0.7, "#0A2C25"); sky.addColorStop(1, "#061A17");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // a cool moon glow high in the canopy and faint shafts through the mist
    const sx = W * 0.72, sy = H * 0.04;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.9);
    sg.addColorStop(0, "rgba(190,236,210,.32)"); sg.addColorStop(0.25, "rgba(120,200,170,.1)"); sg.addColorStop(1, "rgba(120,200,170,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const a = 0.3 + i * 0.13 + Math.sin(t * 0.3 + i) * 0.02;
      ctx.fillStyle = `rgba(160,230,200,${0.025 + (i % 2) * 0.02})`;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx - Math.sin(a) * H * 1.4 - 20, sy + Math.cos(a) * H * 1.4);
      ctx.lineTo(sx - Math.sin(a + 0.05) * H * 1.4 + 20, sy + Math.cos(a + 0.05) * H * 1.4);
      ctx.fill();
    }
    ctx.restore();
    // far jungle silhouettes (layer 1), far trunks, mid trunks and hanging roots (layers 2 and 3)
    layerTrunks(ctx, W, H, camX * 0.18, ["rgba(16,58,46,.9)", "rgba(30,84,66,.8)", "rgba(12,48,38,.9)"], 23, 9, 0.84);
    layerTrees(ctx, W, H, camX * 0.25, H * 0.5, "#14453A", 0.85, 3, 80);
    layerTrunks(ctx, W, H, camX * 0.5, ["rgba(8,30,24,.95)", "rgba(34,80,58,.9)", "rgba(6,24,20,.95)"], 11, 22, 0.86);
    layerTrees(ctx, W, H, camX * 0.5, H * 0.66, "#0D3329", 0.95, 5, 64);
    roots(ctx, W, H, camX * 0.6, t);
    // mist banks low down
    for (let k = 0; k < 3; k++) {
      const y = H * (0.6 + k * 0.08);
      const mg = ctx.createLinearGradient(0, y - 30, 0, y + 30);
      mg.addColorStop(0, "rgba(150,210,190,0)"); mg.addColorStop(0.5, `rgba(150,210,190,${0.06 + k * 0.02})`); mg.addColorStop(1, "rgba(150,210,190,0)");
      ctx.fillStyle = mg; ctx.fillRect(0, y - 30, W, 60);
    }
  };
  function roots(ctx, W, H, off, t) {
    const r = AR.rng(77);
    ctx.save(); ctx.lineCap = "round";
    for (let i = 0; i < 16; i++) {
      const wx = i * 90 + r() * 40, x = ((wx - off) % 1440 + 1440) % 1440 - 40, len = H * (0.15 + r() * 0.3);
      if (x > W + 40) continue;
      ctx.strokeStyle = "rgba(20,60,40,.8)"; ctx.lineWidth = 2 + r() * 2;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + Math.sin(t * 0.7 + i) * 8, len * 0.6, x + Math.sin(t * 0.5 + i) * 4, len); ctx.stroke();
    }
    ctx.restore();
  }
  function layerTrees(ctx, W, H, off, base, col, a, seed, step) {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, H);
    const span = 2000;
    for (let x = -step; x <= W + step; x += step / 4) {
      const wx = x + off;
      const h = 40 + 30 * Math.sin(wx * 0.011 + seed) + 22 * Math.sin(wx * 0.031 + seed * 2) + 14 * Math.abs(Math.sin(wx * 0.07));
      ctx.lineTo(x, base - h);
    }
    ctx.lineTo(W + step, H); ctx.fill(); ctx.restore();
  }
  function layerTrunks(ctx, W, H, off, cols, seed, wmax, bottom) {
    const r = AR.rng(seed);
    const n = 14;
    for (let i = 0; i < n; i++) {
      const wx = i * 150 + r() * 60;
      let x = ((wx - off) % (n * 150) + n * 150) % (n * 150) - 60;
      if (x > W + 60) continue;
      const w = 10 + r() * wmax;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, cols[0]); g.addColorStop(0.35, cols[1]); g.addColorStop(1, cols[2]);
      ctx.fillStyle = g; ctx.fillRect(x, 0, w, H * bottom);
      // moss rings and bark lines
      ctx.fillStyle = "rgba(90,150,90,.12)";
      for (let k = 0; k < 6; k++) ctx.fillRect(x, H * (0.12 + k * 0.13), w, 3);
    }
  }

  /* The canopy branch along the top, the water at the bottom (moving), platforms, gates, vines: world space. */
  G.canopy = function (ctx, W, H, camX, L, t) {
    // thick mossy branch
    ctx.save();
    ctx.translate(-camX, 0);
    const x0 = Math.floor(camX / 40) * 40 - 80, x1 = camX + W + 80;
    ctx.fillStyle = "#24180F";
    ctx.beginPath(); ctx.moveTo(x0, L.canopy - 14);
    for (let x = x0; x <= x1; x += 40) ctx.lineTo(x, L.canopy - 14 + Math.sin(x * 0.02) * 4);
    for (let x = x1; x >= x0; x -= 40) ctx.lineTo(x, L.canopy + 12 + Math.sin(x * 0.02) * 4);
    ctx.fill();
    ctx.fillStyle = "rgba(190,236,210,.18)"; ctx.fillRect(x0, L.canopy - 14, x1 - x0, 3);
    // leaves on the branch
    const r = AR.rng(3);
    for (let x = x0; x <= x1; x += 22) {
      const k = Math.sin(x * 0.37) * 0.5 + 0.5;
      ctx.fillStyle = k > 0.5 ? "#1F5A34" : "#17482B";
      ctx.beginPath(); ctx.ellipse(x, L.canopy - 18 + Math.sin(x) * 6, 22, 11, Math.sin(x * 3) * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(170,230,190,.18)";
      ctx.beginPath(); ctx.ellipse(x - 4, L.canopy - 22 + Math.sin(x) * 6, 12, 4, Math.sin(x * 3) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };
  G.water = function (ctx, W, H, camX, L, t) {
    const y = L.water;
    const g = ctx.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, "#1C5A56"); g.addColorStop(0.3, "#0F3B3D"); g.addColorStop(1, "#061C21");
    ctx.fillStyle = g; ctx.fillRect(0, y, W, H - y);
    // surface line and ripples moving downstream
    ctx.strokeStyle = "rgba(170,236,220,.45)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, y + Math.sin((x + camX) * 0.05 + t * 2.4) * 2.2);
    ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const rx = (((i * 97 + camX * 0.0) - t * 22) % (W + 60) + W + 60) % (W + 60) - 30;
      const ry = y + 14 + ((i * 37) % Math.max(20, H - y - 24));
      ctx.fillStyle = `rgba(200,250,240,${0.12 + (i % 3) * 0.05})`;
      ctx.fillRect(rx, ry, 14 + (i % 4) * 6, 1.6);
    }
  };
  G.platform = function (ctx, x, top, H, L) {
    const w = L.W * 0.27;
    // the post down into the water
    const pg = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    pg.addColorStop(0, "#3B2616"); pg.addColorStop(0.4, "#7A5532"); pg.addColorStop(1, "#2E1D11");
    ctx.fillStyle = pg; ctx.fillRect(x - 15, top, 30, H - top);
    // plank top
    ctx.fillStyle = "#8C6238"; ctx.fillRect(x - w / 2, top, w, 12);
    ctx.fillStyle = "#C4945D"; ctx.fillRect(x - w / 2, top, w, 3);
    ctx.fillStyle = "#4E8F3E"; ctx.fillRect(x - w / 2, top + 10, w, 4);
    for (let k = -2; k <= 2; k++) { ctx.fillStyle = "rgba(40,24,12,.5)"; ctx.fillRect(x + k * w * 0.18, top + 2, 1.5, 9); }
    // a lantern so the target reads
    ctx.save(); ctx.shadowColor = "rgba(255,210,120,.9)"; ctx.shadowBlur = 12;
    ctx.fillStyle = "#FFD98A"; ctx.beginPath(); ctx.arc(x + w * 0.42, top - 12, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#3B2616"; ctx.fillRect(x + w * 0.42 - 1, top - 8, 2, 8);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const lg = ctx.createRadialGradient(x + w * 0.42, top - 12, 0, x + w * 0.42, top - 12, w * 0.9);
    lg.addColorStop(0, "rgba(255,200,110,.32)"); lg.addColorStop(1, "rgba(255,180,90,0)");
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x + w * 0.42, top - 12, w * 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  /* A vine from an anchor to its grab ring. glow: 0..1 (grabbable). */
  G.vine = function (ctx, ax, ay, rx, ry, glow, t, held) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2F5E22"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    const mx = (ax + rx) / 2 + (held ? 0 : Math.sin(t * 1.3) * 6), my = (ay + ry) / 2;
    ctx.quadraticCurveTo(mx, my, rx, ry); ctx.stroke();
    ctx.strokeStyle = "#6DAE45"; ctx.lineWidth = 2.2; ctx.stroke();
    // leaves along it
    for (let k = 1; k < 6; k++) {
      const u = k / 6, x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * rx, y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * ry;
      ctx.fillStyle = "#4C9A3A"; ctx.beginPath(); ctx.ellipse(x + (k % 2 ? 6 : -6), y, 6, 3, k % 2 ? 0.6 : -0.6, 0, Math.PI * 2); ctx.fill();
    }
    if (!held) {
      // the grab loop
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      if (glow > 0) {
        ctx.shadowColor = `rgba(255,224,120,${glow})`; ctx.shadowBlur = 18 + pulse * 10;
        ctx.strokeStyle = `rgba(255,232,150,${0.35 * glow})`; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(rx, ry + 9, 12 + pulse * 3, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.shadowBlur = glow > 0 ? 10 : 0;
      ctx.strokeStyle = glow > 0 ? "#FFE08A" : "rgba(160,190,140,.6)"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(rx, ry + 9, 11, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  };
  /* The sliding vine's track: a bamboo rail under the branch with stops at both ends and the trolley. */
  G.track = function (ctx, x0, x1, y, ax) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2B1A0E"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(x0 - 10, y); ctx.lineTo(x1 + 10, y); ctx.stroke();
    ctx.strokeStyle = "#C9A35E"; ctx.lineWidth = 5; ctx.stroke();
    // the travel line itself, bright and dashed, so the path is obvious
    ctx.setLineDash([6, 5]); ctx.strokeStyle = "#FFF2C4"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
    for (const x of [x0 - 10, x1 + 10]) {
      ctx.fillStyle = "#2B1A0E"; ctx.fillRect(x - 4, y - 11, 8, 22);
      ctx.fillStyle = "#E2C07A"; ctx.fillRect(x - 2, y - 9, 4, 18);
    }
    // trolley
    ctx.fillStyle = "#3A3F47"; ctx.fillRect(ax - 9, y - 7, 18, 12);
    ctx.fillStyle = "#E2C07A"; ctx.beginPath(); ctx.arc(ax - 5, y - 6, 3, 0, Math.PI * 2); ctx.arc(ax + 5, y - 6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  G.gate = function (ctx, x, y, passed, t) {
    ctx.save();
    ctx.strokeStyle = passed ? "rgba(255,236,170,.25)" : "#F6D77E"; ctx.lineWidth = 4;
    ctx.shadowColor = "rgba(246,215,126,.8)"; ctx.shadowBlur = passed ? 0 : 12;
    ctx.beginPath(); ctx.ellipse(x, y, 9, 26, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  };
  /* Fireflies and pollen in front (layer 3). */
  G.motes = function (ctx, W, H, t) {
    const r = AR.rng(41);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 22; i++) {
      const x = (r() * W + Math.sin(t * 0.6 + i) * 14), y = H * (0.2 + r() * 0.6) + Math.cos(t * 0.8 + i * 2) * 10;
      const a = 0.35 + 0.4 * Math.sin(t * 3 + i);
      if (a <= 0) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
      g.addColorStop(0, `rgba(230,255,150,${a})`); g.addColorStop(1, "rgba(200,255,120,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  /* A pterodactyl (side on), wings by phase. */
  G.ptero = function (ctx, x, y, s, ph, face) {
    ctx.save(); ctx.translate(x, y); ctx.scale(face || 1, 1);
    const fl = Math.sin(ph);
    ctx.fillStyle = "#5A3A3A";
    ctx.beginPath(); ctx.moveTo(-10 * s, 0); ctx.quadraticCurveTo(-34 * s, -26 * s * fl - 4 * s, -60 * s, -6 * s * fl + 4 * s); ctx.lineTo(-16 * s, 6 * s); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.quadraticCurveTo(34 * s, -26 * s * fl - 4 * s, 60 * s, -6 * s * fl + 4 * s); ctx.lineTo(16 * s, 6 * s); ctx.fill();
    ctx.fillStyle = "#7A4E44"; ctx.beginPath(); ctx.ellipse(0, 2 * s, 18 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    // head and crest
    ctx.beginPath(); ctx.moveTo(14 * s, -2 * s); ctx.lineTo(40 * s, 2 * s); ctx.lineTo(16 * s, 6 * s); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14 * s, -2 * s); ctx.lineTo(4 * s, -14 * s); ctx.lineTo(18 * s, 2 * s); ctx.fill();
    ctx.fillStyle = "#FFD27A"; ctx.beginPath(); ctx.arc(20 * s, 0, 1.8 * s, 0, Math.PI * 2); ctx.fill();
    // talons
    ctx.strokeStyle = "#3A2420"; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(-4 * s, 9 * s); ctx.lineTo(-6 * s, 18 * s); ctx.moveTo(4 * s, 9 * s); ctx.lineTo(4 * s, 18 * s); ctx.stroke();
    ctx.restore();
  };

  /* One section's timeline (u in seconds, 0..SEC). Returns the hero's state and each vine's state. */
  G.SEC = 3.6;
  G.state = function (L, u, secX) {
    const W = L.W, H = L.H;
    const a1 = { x: secX + L.v1.x, y: L.canopy };
    const tri = (v) => { const f = (v % 1 + 1) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };
    const GRAB2 = 2.25;
    const slideU = (uu) => tri((Math.min(uu, GRAB2) + 0.35) / 1.6);
    const a2 = { x: secX + L.v2.x0 + (L.v2.x1 - L.v2.x0) * slideU(u), y: L.canopy + 26 };
    const ring = (a, Lv, ph) => ({ x: a.x + Lv * Math.sin(ph), y: a.y + Lv * Math.cos(ph) });
    const startFoot = { x: secX + L.x0, y: L.plat };
    const landFoot = { x: secX + L.D + L.x0, y: L.plat };
    const S = L.hero;
    const handUp = (f) => ({ x: f.x + S * 0.1, y: f.y - S * 0.98 });
    const ph1 = (k) => -0.32 + 0.9 * AR.ease(k);
    const ph2 = (k) => -0.3 + 0.8 * AR.ease(k);
    let hero;
    if (u < 0.45) hero = { mode: "stand", foot: startFoot, pose: AR.mixPose(AR.pose("stand"), AR.pose("brace"), AR.seg(u, 0.1, 0.45)) };
    else if (u < 0.9) {
      const k = (u - 0.45) / 0.45, A = handUp(startFoot), B = ring(a1, L.v1.L, ph1(0));
      hero = { mode: "hand", hand: arc(A, B, k, S * 0.5), pose: AR.pose("jump") };
    } else if (u < 1.85) {
      const k = (u - 0.9) / 0.95, ph = ph1(k);
      hero = { mode: "hand", hand: ring(a1, L.v1.L, ph), pose: AR.pose("hang", u * 3), rot: -ph * 0.9, held: 1 };
    } else if (u < GRAB2) {
      const k = (u - 1.85) / (GRAB2 - 1.85), A = ring(a1, L.v1.L, ph1(1)), B = ring(a2, L.v2.L, ph2(0));
      hero = { mode: "hand", hand: arc(A, B, k, S * 0.45), pose: AR.pose("tuck"), rot: 0.4 * Math.sin(k * Math.PI) };
    } else if (u < 2.95) {
      const k = (u - GRAB2) / (2.95 - GRAB2), ph = ph2(k);
      hero = { mode: "hand", hand: ring(a2, L.v2.L, ph), pose: AR.pose("hang", u * 3), rot: -ph * 0.9, held: 2 };
    } else if (u < 3.25) {
      const k = (u - 2.95) / 0.3, A = ring(a2, L.v2.L, ph2(1)), B = handUp(landFoot);
      hero = { mode: "hand", hand: arc(A, B, k, S * 0.3), pose: AR.mixPose(AR.pose("jump"), AR.pose("brace"), k) };
    } else hero = { mode: "stand", foot: landFoot, pose: AR.mixPose(AR.pose("brace"), AR.pose("stand"), AR.seg(u, 3.25, 3.5)) };
    return { a1, a2, ring1: ring(a1, L.v1.L, hero.held === 1 ? 0 : -0.1), hero, ph1, ph2, ring, GRAB2 };
  };
  function arc(A, B, k, lift) {
    k = AR.clamp(k, 0, 1);
    return { x: AR.lerp(A.x, B.x, k), y: AR.lerp(A.y, B.y, k) - Math.sin(k * Math.PI) * lift };
  }
})();
