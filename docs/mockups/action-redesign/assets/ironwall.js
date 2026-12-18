/* Iron Wall, redesigned: first person from the wall. The road runs from our parapet to the horizon; tanks come up it
   face on. The parapet in the foreground carries the shell and reload gauges, so nothing covers the road. */
(function () {
  "use strict";
  const AR = window.AR;
  const I = (AR.iron = {});

  I.view = function (W, H) {
    const hy = H * 0.3, wallTop = H * 0.8, near = 110;
    const K = (wallTop - hy) * near;
    const S = W * 1.15;
    return {
      hy, wallTop, K, S,
      y: (d) => hy + K / d,
      s: (d) => S / d,
      x: (lx, d) => W / 2 + (lx * S) / d,
    };
  };

  /* Sky, sun, distant mesas, city skyline we defend (behind us, not shown), desert, road, battle smoke. */
  I.world = function (ctx, W, H, v, t, o) {
    o = o || {};
    const sky = ctx.createLinearGradient(0, 0, 0, v.hy);
    sky.addColorStop(0, "#2A3B66"); sky.addColorStop(0.55, "#C7835A"); sky.addColorStop(1, "#F0B57A");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, v.hy + 2);
    // low sun
    const sx = W * 0.72, sy = v.hy - H * 0.05;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.6);
    sg.addColorStop(0, "rgba(255,236,190,.95)"); sg.addColorStop(0.06, "rgba(255,214,150,.7)"); sg.addColorStop(0.3, "rgba(255,170,100,.18)"); sg.addColorStop(1, "rgba(255,150,90,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, v.hy + 2);
    // far mesas (layer 1) and near ridges (layer 2)
    const r = AR.rng(5);
    ctx.fillStyle = "#8C6A6A";
    ctx.beginPath(); ctx.moveTo(0, v.hy);
    for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, v.hy - 10 - 18 * Math.abs(Math.sin(x * 0.013 + 1.2)) - (x > W * 0.15 && x < W * 0.32 ? 16 : 0));
    ctx.lineTo(W, v.hy); ctx.fill();
    ctx.fillStyle = "#6E4F4C";
    ctx.beginPath(); ctx.moveTo(0, v.hy + 1);
    for (let x = 0; x <= W + 16; x += 16) ctx.lineTo(x, v.hy - 4 - 9 * Math.abs(Math.sin(x * 0.03 + 0.4)) * (1 + r() * 0.3));
    ctx.lineTo(W, v.hy + 1); ctx.fill();
    // desert floor with perspective bands
    const gd = ctx.createLinearGradient(0, v.hy, 0, H);
    gd.addColorStop(0, "#C99868"); gd.addColorStop(0.4, "#A97A50"); gd.addColorStop(1, "#7A5536");
    ctx.fillStyle = gd; ctx.fillRect(0, v.hy, W, H - v.hy);
    for (let d = 140; d < 4000; d *= 1.22) {
      const y = v.y(d);
      ctx.fillStyle = `rgba(90,56,30,${0.08 + 0.05 * Math.sin(d)})`;
      ctx.fillRect(0, y, W, Math.max(1, (v.K / d) * 0.06));
    }
    // scrub and rocks off the road (seeded, fixed)
    const r2 = AR.rng(9);
    for (let i = 0; i < 40; i++) {
      const d = 150 + r2() * 1800, side = r2() < 0.5 ? -1 : 1, lx = side * (75 + r2() * 260);
      const X = v.x(lx, d), Y = v.y(d), s = v.s(d);
      ctx.fillStyle = r2() < 0.5 ? "rgba(70,46,30,.55)" : "rgba(84,92,58,.55)";
      ctx.beginPath(); ctx.ellipse(X, Y, 5 * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    // the road
    const hw = 46;
    const a = v.x(-hw, 4000), b = v.x(hw, 4000), c = v.x(hw, 100), dd = v.x(-hw, 100);
    const rg = ctx.createLinearGradient(0, v.hy, 0, H);
    rg.addColorStop(0, "#7D7168"); rg.addColorStop(1, "#4D4542");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(a, v.y(4000)); ctx.lineTo(b, v.y(4000)); ctx.lineTo(c, v.y(100)); ctx.lineTo(dd, v.y(100)); ctx.fill();
    ctx.strokeStyle = "rgba(238,224,200,.55)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(v.x(-hw + 3, 4000), v.y(4000)); ctx.lineTo(v.x(-hw + 3, 100), v.y(100));
    ctx.moveTo(v.x(hw - 3, 4000), v.y(4000)); ctx.lineTo(v.x(hw - 3, 100), v.y(100)); ctx.stroke();
    // centre dashes
    for (let d = 120; d < 3000; d += 70) {
      const d2 = d + 30;
      ctx.strokeStyle = "rgba(245,232,200,.7)"; ctx.lineWidth = Math.max(1, 2.4 * v.s(d) * 0.55);
      ctx.beginPath(); ctx.moveTo(v.x(0, d), v.y(d)); ctx.lineTo(v.x(0, d2), v.y(d2)); ctx.stroke();
    }
    // heat haze over the horizon
    const hz = ctx.createLinearGradient(0, v.hy - 8, 0, v.hy + 30);
    hz.addColorStop(0, "rgba(255,210,170,0)"); hz.addColorStop(0.5, "rgba(255,210,170,.28)"); hz.addColorStop(1, "rgba(255,210,170,0)");
    ctx.fillStyle = hz; ctx.fillRect(0, v.hy - 8, W, 38);
    // battle smoke columns far off (layer 3, drifting)
    for (const [fx, base, ph] of [[0.16, 0.02, 0], [0.86, 0.0, 2.1], [0.42, -0.01, 4.2]]) I.smoke(ctx, W * fx, v.hy + base * H, H * 0.22, t + ph, 0.5, W);
  };

  I.smoke = function (ctx, x, y, h, t, alpha, W) {
    for (let k = 0; k < 9; k++) {
      const u = ((t * 0.12 + k / 9) % 1);
      const px = x + Math.sin(u * 4 + k) * W * 0.02 + u * W * 0.05, py = y - u * h;
      const rad = W * (0.018 + u * 0.06);
      const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, `rgba(54,46,46,${alpha * (1 - u) * 0.9})`); g.addColorStop(1, "rgba(54,46,46,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    }
  };

  /* A tank, face on, at road position (lx, d). hp: dots above; weak: 0..1 glow on its exposed vent. */
  I.tank = function (ctx, v, lx, d, o) {
    o = o || {};
    const X = v.x(lx, d), Y = v.y(d), s = v.s(d) * (o.big || 1);
    const w = 34 * s, h = 22 * s;
    ctx.save();
    ctx.translate(X, Y);
    // shadow
    ctx.fillStyle = "rgba(30,18,10,.35)"; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.62, h * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    const body = o.burnt ? "#2A2622" : o.kind === "H" ? "#5C6247" : o.kind === "S" ? "#7E7A55" : "#6B6A4C";
    const dark = o.burnt ? "#141210" : "#3A3B2C";
    // tracks
    for (const sd of [-1, 1]) {
      ctx.fillStyle = dark;
      ctx.fillRect(sd * w * 0.5 - (sd > 0 ? w * 0.2 : 0), -h * 0.62, w * 0.2, h * 0.62);
      ctx.fillStyle = "rgba(255,255,255,.08)";
      for (let k = 0; k < 4; k++) ctx.fillRect(sd * w * 0.5 - (sd > 0 ? w * 0.2 : 0), -h * 0.62 + (k + ((o.tread || 0) % 1)) * h * 0.155, w * 0.2, Math.max(1, h * 0.04));
    }
    // hull: front glacis as a trapezoid
    const hg = ctx.createLinearGradient(0, -h * 0.75, 0, 0);
    hg.addColorStop(0, o.burnt ? "#3A332C" : "#9C9A74"); hg.addColorStop(1, body);
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.moveTo(-w * 0.32, -h * 0.74); ctx.lineTo(w * 0.32, -h * 0.74); ctx.lineTo(w * 0.3, -h * 0.08); ctx.lineTo(-w * 0.3, -h * 0.08); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(20,16,10,.6)"; ctx.lineWidth = Math.max(0.8, s * 0.8); ctx.stroke();
    // headlights / bolts
    ctx.fillStyle = o.burnt ? "#000" : "rgba(255,240,200,.9)";
    ctx.fillRect(-w * 0.24, -h * 0.25, w * 0.07, h * 0.08); ctx.fillRect(w * 0.17, -h * 0.25, w * 0.07, h * 0.08);
    // turret
    ctx.fillStyle = o.burnt ? "#2C2722" : body;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.82, w * 0.24, h * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,16,10,.6)"; ctx.stroke();
    // barrel pointing at us: a foreshortened tube and its dark muzzle
    ctx.fillStyle = o.burnt ? "#1C1915" : "#4A4A38";
    ctx.fillRect(-w * 0.05, -h * 0.8, w * 0.1, h * 0.32);
    ctx.fillStyle = "#0B0906"; ctx.beginPath(); ctx.arc(0, -h * 0.47, w * 0.06, 0, Math.PI * 2); ctx.fill();
    // weak spot: a glowing engine vent on the turret's top
    if (o.weak > 0 && !o.burnt) {
      const k = o.weak;
      const vx = 0, vy = -h * 0.98;
      ctx.save();
      ctx.shadowColor = "rgba(255,150,40,1)"; ctx.shadowBlur = 14 * k + 4;
      const vg = ctx.createRadialGradient(vx, vy, 0, vx, vy, w * 0.16);
      vg.addColorStop(0, `rgba(255,250,200,${k})`); vg.addColorStop(0.45, `rgba(255,150,40,${0.95 * k})`); vg.addColorStop(1, "rgba(255,90,20,0)");
      ctx.fillStyle = vg; ctx.beginPath(); ctx.ellipse(vx, vy, w * 0.16, h * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // a pulsing ring so it reads at any size
      ctx.strokeStyle = `rgba(255,190,90,${0.8 * k})`; ctx.lineWidth = Math.max(1.2, s * 1.1);
      ctx.beginPath(); ctx.ellipse(vx, vy, w * (0.2 + 0.06 * (o.pulse || 0)), h * (0.16 + 0.05 * (o.pulse || 0)), 0, 0, Math.PI * 2); ctx.stroke();
    }
    // hit points as pips above
    if (o.hp && !o.burnt) {
      const n = o.hp, pw = Math.max(5, 4 * s), gap = Math.max(2, s);
      const tot = n * pw + (n - 1) * gap;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i < (o.hpLeft == null ? n : o.hpLeft) ? "#F2F0E6" : "rgba(242,240,230,.25)";
        ctx.fillRect(-tot / 2 + i * (pw + gap), -h * 1.32, pw, Math.max(3, pw * 0.55));
      }
    }
    if (o.burnt) {
      ctx.fillStyle = "rgba(255,120,40,.75)";
      ctx.beginPath(); ctx.ellipse(0, -h * 0.85, w * 0.1, h * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return { X, Y: Y - h * 0.98, w };
  };

  /* Explosion: flash, fireball, sparks, smoke. k: 0..1 over about 0.9 s. */
  I.boom = function (ctx, X, Y, size, k) {
    if (k <= 0 || k >= 1) return;
    ctx.save();
    if (k < 0.2) {
      const f = 1 - k / 0.2;
      const g = ctx.createRadialGradient(X, Y, 0, X, Y, size * 3);
      g.addColorStop(0, `rgba(255,255,230,${f})`); g.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, size * 3, 0, Math.PI * 2); ctx.fill();
    }
    const fr = size * (0.6 + k * 1.5);
    const fg = ctx.createRadialGradient(X, Y - k * size, 0, X, Y - k * size, fr);
    fg.addColorStop(0, `rgba(255,240,180,${1 - k})`); fg.addColorStop(0.4, `rgba(255,140,40,${0.9 * (1 - k)})`); fg.addColorStop(1, "rgba(120,40,20,0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(X, Y - k * size, fr, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, dist = size * (0.5 + 2.2 * k);
      ctx.fillStyle = `rgba(255,210,120,${1 - k})`;
      ctx.fillRect(X + Math.cos(a) * dist, Y + Math.sin(a) * dist * 0.6 - k * size, 2, 2);
    }
    ctx.restore();
  };

  /* The parapet we stand on: stone blocks lit by the low sun, a merlon on each side and the cannon. */
  I.wall = function (ctx, W, H, v, aimX, aimY, t, o) {
    o = o || {};
    const top = v.wallTop;
    // merlons framing the view
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 0 : W - W * 0.14;
      ctx.fillStyle = "#6B5A4A";
      ctx.fillRect(x0, top - H * 0.09, W * 0.14, H * 0.1);
      I.stones(ctx, x0, top - H * 0.09, W * 0.14, H * 0.1, 7);
    }
    // parapet face
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, "#8A735C"); g.addColorStop(0.08, "#6E5B49"); g.addColorStop(1, "#3B3129");
    ctx.fillStyle = g; ctx.fillRect(0, top, W, H - top);
    I.stones(ctx, 0, top, W, H - top, 3);
    // lit top edge
    ctx.fillStyle = "rgba(255,214,160,.55)"; ctx.fillRect(0, top, W, 2);
    // cannon: from the bottom centre toward the crosshair
    const bx = W / 2, by = H + 10;
    const ang = Math.atan2(aimY - by, aimX - bx);
    const recoil = o.recoil || 0;
    ctx.save();
    ctx.translate(bx, by); ctx.rotate(ang);
    const L = (H - top) * 1.15 - recoil * 14;
    const cg = ctx.createLinearGradient(0, -16, 0, 16);
    cg.addColorStop(0, "#2B2F36"); cg.addColorStop(0.35, "#8D96A4"); cg.addColorStop(0.6, "#4A505B"); cg.addColorStop(1, "#1A1D22");
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(0, -W * 0.075); ctx.lineTo(L, -W * 0.042); ctx.lineTo(L, W * 0.042); ctx.lineTo(0, W * 0.075); ctx.fill();
    ctx.fillStyle = "#1B1E23"; ctx.fillRect(L - 12, -W * 0.05, 14, W * 0.1);
    ctx.fillStyle = "rgba(226,192,122,.8)"; ctx.fillRect(L * 0.45, -W * 0.04, 4, W * 0.08);
    if (o.flash > 0) {
      const f = o.flash;
      const mg = ctx.createRadialGradient(L + 12, 0, 0, L + 12, 0, 40);
      mg.addColorStop(0, `rgba(255,250,220,${f})`); mg.addColorStop(0.5, `rgba(255,170,60,${0.8 * f})`); mg.addColorStop(1, "rgba(255,120,40,0)");
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(L + 12, 0, 40, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // the cannon's housing on the parapet
    ctx.fillStyle = "#2E2A27"; ctx.beginPath(); ctx.ellipse(W / 2, H, W * 0.16, (H - top) * 0.5, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = "rgba(226,192,122,.55)"; ctx.lineWidth = 2; ctx.stroke();
  };
  I.stones = function (ctx, x, y, w, h, seed) {
    const r = AR.rng(seed);
    const rowH = 22;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    for (let row = 0; row * rowH < h; row++) {
      let cx = x - r() * 40;
      while (cx < x + w) {
        const bw = 34 + r() * 30;
        ctx.strokeStyle = "rgba(30,22,16,.55)"; ctx.lineWidth = 1.5;
        ctx.strokeRect(cx, y + row * rowH, bw, rowH);
        ctx.fillStyle = `rgba(255,230,200,${0.03 + r() * 0.06})`;
        ctx.fillRect(cx + 1, y + row * rowH + 1, bw - 2, 3);
        cx += bw;
      }
    }
    ctx.restore();
  };

  /* Crosshair: a ring with ticks; locked = over a weak spot (gold and tighter). */
  I.crosshair = function (ctx, X, Y, locked, t) {
    const r = locked ? 19 : 22;
    ctx.save();
    ctx.translate(X, Y);
    ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 4;
    ctx.strokeStyle = locked ? "#F6D77E" : "#F2F4F8"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(r - 6, 0); ctx.lineTo(r + 7, 0); ctx.stroke(); }
    ctx.fillStyle = locked ? "#F6D77E" : "#F2F4F8"; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    if (locked) { ctx.strokeStyle = `rgba(246,215,126,${0.5 + 0.5 * Math.sin(t * 12)})`; ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  };
  /* The thumb's ghost and the tether up to the crosshair. */
  I.thumb = function (ctx, X, Y, cy) {
    ctx.save();
    ctx.setLineDash([3, 5]); ctx.strokeStyle = "rgba(242,244,248,.45)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(X, Y - 26); ctx.lineTo(X, cy + 30); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(242,244,248,.14)"; ctx.beginPath(); ctx.ellipse(X, Y, 24, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(242,244,248,.4)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  };

  /* A drone crossing the sky. */
  I.drone = function (ctx, X, Y, s, t) {
    ctx.save(); ctx.translate(X, Y);
    ctx.fillStyle = "#23262C"; ctx.fillRect(-12 * s, -3 * s, 24 * s, 6 * s);
    ctx.fillStyle = "rgba(220,230,240,.45)";
    for (const dx of [-11, 11]) { ctx.beginPath(); ctx.ellipse(dx * s, -5 * s, 8 * s * Math.abs(Math.sin(t * 40)) + 2, 1.4 * s, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = Math.sin(t * 8) > 0 ? "#FF3B5C" : "#5A1420"; ctx.beginPath(); ctx.arc(0, 3 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
})();
