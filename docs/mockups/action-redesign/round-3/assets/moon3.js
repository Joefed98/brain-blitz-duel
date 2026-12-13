/* Moon Climb, round 3: round 2's shaft, vines and ice, with today's moon (the game's own pale, cratered disc lit from
   the upper left, maria, a lit rim on each crater, a soft limb and its wide cream halo) and today's ninja size (the
   26 × 52 body box on the 390-wide world, scaled with the screen). */
(function () {
  "use strict";
  const AR = window.AR, M = AR.moon;
  const M3 = (AR.moon3 = {});

  M3.layout = function (W, H) {
    const L = M.layout(W, H);
    L.wall = Math.round(W * 70 / 390); L.xL = L.wall; L.xR = W - L.wall;   // today's walls at 70 and 320
    L.bw = W * 26 / 390; L.bh = L.bw * 2;      // today's NINJA_HW × NINJA_HH box
    return L;
  };

  function hash(i, s) { let h = (i * 374761393 + s * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; }
  const CRATERS = [];
  for (let i = 0; i < 28; i++) {
    const h = hash(i, 211), a = ((h % 3600) / 3600) * Math.PI * 2, d = Math.sqrt(((h >>> 12) % 1000) / 1000) * 0.84;
    const r = i < 4 ? 0.085 + ((h >>> 22) % 5) * 0.012 : i < 12 ? 0.04 + ((h >>> 22) % 5) * 0.006 : 0.014 + ((h >>> 22) % 6) * 0.003;
    CRATERS.push([Math.cos(a) * d, Math.sin(a) * d, r]);
  }

  /* Today's moon disc (paintMoonDisc), warm 0 pale high in the sky, 1 amber low over the ridge. */
  M3.moon = function (ctx, x, y, r, warm) {
    const mix = (a, b) => Math.round(a + (b - a) * warm);
    // today's halo: a wide soft cream glow
    const halo = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 3.2);
    halo.addColorStop(0, "rgba(255,244,214,0.55)"); halo.addColorStop(0.35, "rgba(255,240,205,0.2)"); halo.addColorStop(1, "rgba(255,240,205,0)");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, Math.PI * 2); ctx.fill();
    const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.32, r * 0.08, x, y, r);
    face.addColorStop(0, `rgb(${mix(255, 255)},${mix(249, 238)},${mix(226, 196)})`);
    face.addColorStop(0.62, `rgb(${mix(242, 248)},${mix(230, 210)},${mix(196, 150)})`);
    face.addColorStop(1, `rgb(${mix(208, 218)},${mix(192, 162)},${mix(160, 104)})`);
    ctx.fillStyle = face; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    const sea = `rgba(${mix(150, 160)},${mix(136, 116)},${mix(118, 78)},`;
    for (const [mx, my, rx, ry, a] of [[-0.25, -0.18, 0.4, 0.28, 0.34], [0.24, 0.1, 0.32, 0.24, 0.3], [-0.05, 0.4, 0.24, 0.15, 0.26], [0.36, -0.38, 0.18, 0.13, 0.22], [-0.5, 0.22, 0.15, 0.22, 0.2], [0.05, -0.05, 0.16, 0.12, 0.18]]) {
      const g = ctx.createRadialGradient(x + mx * r, y + my * r, 0, x + mx * r, y + my * r, Math.max(rx, ry) * r);
      g.addColorStop(0, sea + (a * 0.5) + ")"); g.addColorStop(1, sea + "0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + mx * r, y + my * r, rx * r, ry * r, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    for (const [cx0, cy0, cr0] of CRATERS) {
      const cx = x + cx0 * r, cy = y + cy0 * r, cr = cr0 * r;
      if (cr < 0.7) continue;
      const fl = ctx.createRadialGradient(cx + cr * 0.3, cy + cr * 0.3, 0, cx, cy, cr);
      fl.addColorStop(0, sea + "0.12)"); fl.addColorStop(1, `rgba(${mix(96, 112)},${mix(86, 72)},${mix(76, 46)},0.24)`);
      ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,251,236,0.55)"; ctx.lineWidth = Math.max(0.5, cr * 0.16);
      ctx.beginPath(); ctx.arc(cx, cy, cr, Math.PI * 0.02, Math.PI * 0.8); ctx.stroke();
      if (cr > 6) { ctx.fillStyle = "rgba(255,250,232,0.45)"; ctx.beginPath(); ctx.arc(cx + cr * 0.12, cy + cr * 0.12, cr * 0.14, 0, Math.PI * 2); ctx.fill(); }
    }
    for (let i = 0; i < 160; i++) {
      const h = hash(i, 233), a = ((h % 3600) / 3600) * Math.PI * 2, d = Math.sqrt(((h >>> 12) % 1000) / 1000) * r;
      ctx.fillStyle = (h >>> 23) % 3 === 0 ? "rgba(255,255,245,0.22)" : sea + "0.22)";
      ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 1);
    }
    const limb = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.7, x - r * 0.1, y - r * 0.1, r * 1.15);
    limb.addColorStop(0, "rgba(40,30,20,0)"); limb.addColorStop(1, `rgba(${mix(40, 90)},${mix(44, 40)},${mix(60, 20)},0.22)`);
    ctx.fillStyle = limb; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
  };

  /* Round 2's shaft sky with today's moon in place of round 2's amber one: the moon is painted between the stars and
     the clouds, as today, so the wisps and the far ridge and pagoda still pass in front of it. */
  M3.sky = function (ctx, W, H, L, camY, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#03050F"); g.addColorStop(0.28, "#081029"); g.addColorStop(0.56, "#122253"); g.addColorStop(0.82, "#1D3471"); g.addColorStop(1, "#2A4584");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = AR.rng(12);
    for (let i = 0; i < 110; i++) {
      const x = r() * W, y = ((r() * H * 2 + camY * 0.1) % (H * 1.2)), b = r();
      ctx.fillStyle = `rgba(232,236,255,${0.25 + b * 0.55})`; ctx.fillRect(x, y, b > 0.9 ? 1.8 : 1.2, b > 0.9 ? 1.8 : 1.2);
    }
    const s = W / 390;
    M3.moon(ctx, W * 0.5, H * 0.34 + camY * 0.06, 62 * s, 0);
    for (let i = 0; i < 4; i++) {
      const cy = ((i * H * 0.31 + camY * 0.25) % (H * 1.3)) - H * 0.1, cx = ((i * 137 + t * 8) % (W + 200)) - 100;
      const cg = ctx.createLinearGradient(0, cy - 10, 0, cy + 10);
      cg.addColorStop(0, "rgba(220,215,200,.20)"); cg.addColorStop(1, "rgba(120,130,190,.10)");
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.3, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    const base = H * 0.95 + camY * 0.45;
    if (base < H + 200) {
      ctx.fillStyle = "#22346A";
      ctx.beginPath(); ctx.moveTo(0, base);
      for (let x = 0; x <= W; x += 10) ctx.lineTo(x, base - 40 - 30 * Math.abs(Math.sin(x * 0.02 + 1)));
      ctx.lineTo(W, H + 400); ctx.lineTo(0, H + 400); ctx.fill();
      M.pagoda(ctx, W * 0.5, base - 30, W * 0.18, "#151A33");
    }
  };
})();
