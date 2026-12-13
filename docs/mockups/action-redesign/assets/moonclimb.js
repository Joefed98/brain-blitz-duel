/* Moon Climb, redesigned: the two temple walls run from the screen's edges to the shaft, so there are no dead bands.
   Moss is replaced by hanging vines he grabs, slides down and climbs up. Ice reads as ice: glassy, faceted, frosted,
   with icicles and a moving sheen. The ninja is drawn inside its hit box. */
(function () {
  "use strict";
  const AR = window.AR;
  const M = (AR.moon = {});

  M.layout = function (W, H) {
    const wall = Math.round(W * 0.16);
    const bw = W * 0.1, bh = bw * 2;
    return { W, H, wall, xL: wall, xR: W - wall, bw, bh };
  };

  /* Shaft background: night sky, the moon, clouds and far pagodas (parallax at 0.2 and 0.45 of the climb). */
  M.sky = function (ctx, W, H, L, camY, t, o) {
    o = o || {};
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0B1233"); g.addColorStop(0.55, "#1D2A5A"); g.addColorStop(1, "#38406E");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = AR.rng(12);
    for (let i = 0; i < 90; i++) {
      const x = r() * W, y = ((r() * H * 2 + camY * 0.1) % (H * 1.2));
      ctx.fillStyle = `rgba(240,240,255,${0.3 + r() * 0.5})`; ctx.fillRect(x, y, 1.3, 1.3);
    }
    // the moon, rising slowly against the climb
    const mx = W * 0.5, my = H * 0.36 + (o.moonY || 0) + camY * 0.06, mr = (o.moonR || W * 0.2);
    const halo = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 3);
    halo.addColorStop(0, "rgba(255,236,190,.35)"); halo.addColorStop(1, "rgba(255,236,190,0)");
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
    const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
    mg.addColorStop(0, "#FFF8E2"); mg.addColorStop(0.7, "#F4DFAE"); mg.addColorStop(1, "#D8BD84");
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(170,140,90,.28)";
    for (const [dx, dy, s] of [[-0.3, -0.1, 0.18], [0.25, 0.2, 0.22], [0.05, -0.4, 0.12], [0.35, -0.25, 0.1], [-0.2, 0.4, 0.14]]) {
      ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, s * mr, 0, Math.PI * 2); ctx.fill();
    }
    // clouds (layer 2)
    for (let i = 0; i < 4; i++) {
      const cy = ((i * H * 0.31 + camY * 0.25) % (H * 1.3)) - H * 0.1, cx = ((i * 137 + t * 8) % (W + 200)) - 100;
      ctx.fillStyle = "rgba(160,170,215,.16)";
      ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.3, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    // far pagodas and mountains (layer 3), slipping down as he climbs
    const base = H * 0.95 + camY * 0.45;
    if (base < H + 200) {
      ctx.fillStyle = "#2A3460";
      ctx.beginPath(); ctx.moveTo(0, base);
      for (let x = 0; x <= W; x += 10) ctx.lineTo(x, base - 40 - 30 * Math.abs(Math.sin(x * 0.02 + 1)));
      ctx.lineTo(W, H + 400); ctx.lineTo(0, H + 400); ctx.fill();
      M.pagoda(ctx, W * 0.5, base - 30, W * 0.18, "#1A2148");
    }
  };
  M.pagoda = function (ctx, x, y, w, col) {
    ctx.fillStyle = col;
    for (let k = 0; k < 4; k++) {
      const ww = w * (1 - k * 0.2), yy = y - k * w * 0.32;
      ctx.beginPath(); ctx.moveTo(x - ww * 0.62, yy); ctx.quadraticCurveTo(x, yy - w * 0.1, x + ww * 0.62, yy); ctx.lineTo(x + ww * 0.35, yy - w * 0.08); ctx.lineTo(x - ww * 0.35, yy - w * 0.08); ctx.fill();
      ctx.fillRect(x - ww * 0.28, yy, ww * 0.56, w * 0.24);
      ctx.fillStyle = "rgba(255,200,110,.7)"; ctx.fillRect(x - ww * 0.12, yy + w * 0.06, ww * 0.08, w * 0.1); ctx.fillRect(x + ww * 0.04, yy + w * 0.06, ww * 0.08, w * 0.1);
      ctx.fillStyle = col;
    }
  };

  /* The walls, flush to the screen edges: carved slate blocks lit by the moon on their inner faces. */
  M.walls = function (ctx, L, camY, t) {
    const { W, H, wall } = L;
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 0 : W - wall;
      const g = ctx.createLinearGradient(x0, 0, x0 + wall, 0);
      if (side < 0) { g.addColorStop(0, "#1F2540"); g.addColorStop(0.75, "#3C4466"); g.addColorStop(1, "#6A7398"); }
      else { g.addColorStop(0, "#6A7398"); g.addColorStop(0.25, "#3C4466"); g.addColorStop(1, "#1F2540"); }
      ctx.fillStyle = g; ctx.fillRect(x0, 0, wall, H);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, wall, H); ctx.clip();
      // blocks scroll with the climb
      const rowH = 26, off = ((camY % rowH) + rowH) % rowH;
      ctx.strokeStyle = "rgba(10,12,26,.55)"; ctx.lineWidth = 1.5;
      for (let y = -rowH + off; y < H + rowH; y += rowH) {
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + wall, y); ctx.stroke();
        const row = Math.round((y - off - camY) / rowH);
        const sh = (row % 2 ? 0.5 : 0) * wall * 0.55;
        for (let bx = x0 - wall + sh; bx < x0 + wall; bx += wall * 0.55) {
          ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx, y + rowH); ctx.stroke();
        }
        ctx.fillStyle = "rgba(200,210,255,.06)"; ctx.fillRect(x0, y + 1, wall, 2);
      }
      ctx.restore();
      // the lit edge where the wall meets the shaft
      const ex = side < 0 ? wall : W - wall;
      ctx.fillStyle = "rgba(220,228,255,.45)"; ctx.fillRect(ex - (side < 0 ? 2 : 0), 0, 2, H);
    }
  };

  /* A vine patch on a wall face: thick hanging vines with leaves and a few flowers; held: the vine he's on sways. */
  M.vines = function (ctx, L, side, y0, y1, t, held) {
    const x = side < 0 ? L.xL : L.xR, dir = side < 0 ? 1 : -1;
    ctx.save();
    // dark backing so the patch reads against the stone
    ctx.fillStyle = "rgba(10,30,16,.45)";
    ctx.fillRect(side < 0 ? x - 14 : x - 14, y0, 28, y1 - y0);
    for (let k = 0; k < 3; k++) {
      const vx = x + dir * (3 + k * 7) - (side < 0 ? 0 : 0);
      ctx.strokeStyle = k === 1 ? "#3E7A2E" : "#2E6024"; ctx.lineWidth = 4 - k * 0.6;
      ctx.beginPath();
      for (let y = y0 - 10; y <= y1 + 14; y += 6) ctx.lineTo(vx + Math.sin(y * 0.08 + k * 2 + t * (held ? 3 : 1)) * 2.5, y);
      ctx.stroke();
    }
    for (let y = y0; y <= y1; y += 9) {
      const lx = x + dir * (4 + ((y * 7) % 14));
      ctx.fillStyle = (y / 9) % 3 < 1 ? "#5FAE45" : "#478F36";
      ctx.beginPath(); ctx.ellipse(lx, y, 6, 3.2, dir * (0.5 + Math.sin(y + t) * 0.2), 0, Math.PI * 2); ctx.fill();
      if ((y / 9) % 5 < 1) { ctx.fillStyle = "#F7C9E0"; ctx.beginPath(); ctx.arc(lx + dir * 3, y + 3, 2.2, 0, Math.PI * 2); ctx.fill(); }
    }
    // a soft green-gold edge glow: grabbable
    ctx.shadowColor = "rgba(160,255,140,.65)"; ctx.shadowBlur = 10;
    ctx.strokeStyle = "rgba(190,255,160,.55)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + dir * 22, y0); ctx.lineTo(x + dir * 22, y1); ctx.stroke();
    ctx.restore();
  };

  /* An ice patch: a glassy slab proud of the wall with facets, a frost crust, cracks, icicles and a sheen. */
  M.ice = function (ctx, L, side, y0, y1, t) {
    const x = side < 0 ? L.xL : L.xR, dir = side < 0 ? 1 : -1, d = 20;
    ctx.save();
    const xa = x, xb = x + dir * d;
    const g = ctx.createLinearGradient(xa, 0, xb, 0);
    g.addColorStop(0, "rgba(120,190,235,.85)"); g.addColorStop(0.6, "rgba(190,235,255,.9)"); g.addColorStop(1, "rgba(235,250,255,.95)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(xa, y0 - 6); ctx.lineTo(xb, y0); ctx.lineTo(xb + dir * 2, (y0 + y1) / 2); ctx.lineTo(xb, y1); ctx.lineTo(xa, y1 + 4); ctx.closePath(); ctx.fill();
    // facets
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1;
    for (let y = y0 + 10; y < y1; y += 22) { ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y + 9); ctx.lineTo(xa + dir * d * 0.4, y + 18); ctx.stroke(); }
    // cracks
    ctx.strokeStyle = "rgba(60,120,170,.5)";
    ctx.beginPath(); ctx.moveTo(xa + dir * 4, y0 + 20); ctx.lineTo(xa + dir * 9, y0 + 34); ctx.lineTo(xa + dir * 5, y0 + 46); ctx.stroke();
    // frost crust on the top and the outer edge
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(xa + dir * (k * 2.6), y0 - 4 + (k % 2) * 2, 2.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillRect(Math.min(xb, xb - dir * 1.5), y0, 1.5, y1 - y0);
    // icicles under it
    for (let k = 0; k < 4; k++) {
      const ix = xa + dir * (2 + k * 3.6), len = 8 + ((k * 7) % 11);
      const ig = ctx.createLinearGradient(0, y1, 0, y1 + len);
      ig.addColorStop(0, "rgba(220,245,255,.95)"); ig.addColorStop(1, "rgba(220,245,255,0)");
      ctx.fillStyle = ig; ctx.beginPath(); ctx.moveTo(ix - 2, y1); ctx.lineTo(ix + 2, y1); ctx.lineTo(ix, y1 + len); ctx.fill();
    }
    // a sheen sweeping down it, the moon catching the glass
    const sy = y0 + ((t * 70) % (y1 - y0 + 60)) - 30;
    const sg = ctx.createLinearGradient(0, sy - 18, 0, sy + 18);
    sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,255,.75)"); sg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save(); ctx.beginPath(); ctx.moveTo(xa, y0 - 6); ctx.lineTo(xb, y0); ctx.lineTo(xb + dir * 2, (y0 + y1) / 2); ctx.lineTo(xb, y1); ctx.lineTo(xa, y1 + 4); ctx.closePath(); ctx.clip();
    ctx.fillStyle = sg; ctx.fillRect(Math.min(xa, xb) - 2, sy - 18, d + 6, 36); ctx.restore();
    // a cold glow off it
    ctx.shadowColor = "rgba(150,220,255,.8)"; ctx.shadowBlur = 12;
    ctx.strokeStyle = "rgba(200,240,255,.6)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(xb, y0); ctx.lineTo(xb + dir * 2, (y0 + y1) / 2); ctx.lineTo(xb, y1); ctx.stroke();
    ctx.restore();
  };

  /* A katana stuck in the wall (a hazard). */
  M.katana = function (ctx, L, side, y) {
    const x = side < 0 ? L.xL : L.xR, dir = side < 0 ? 1 : -1;
    ctx.save();
    ctx.fillStyle = "#C8A04E"; ctx.fillRect(Math.min(x, x + dir * 6), y - 4, 6, 8);
    const bg = ctx.createLinearGradient(0, y - 2, 0, y + 2);
    bg.addColorStop(0, "#FFFFFF"); bg.addColorStop(1, "#8D99B5");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(x + dir * 6, y - 2); ctx.lineTo(x + dir * 40, y - 1); ctx.lineTo(x + dir * 46, y + 2); ctx.lineTo(x + dir * 6, y + 2); ctx.fill();
    ctx.restore();
  };
  M.lantern = function (ctx, x, y, t, s) {
    s = s || 1;
    ctx.save(); ctx.translate(x, y + Math.sin(t * 2 + x) * 3);
    ctx.shadowColor = "rgba(255,170,70,.9)"; ctx.shadowBlur = 16;
    const g = ctx.createLinearGradient(0, -9 * s, 0, 9 * s);
    g.addColorStop(0, "#FFB25A"); g.addColorStop(1, "#E0602C");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 7 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#3A2210"; ctx.fillRect(-4 * s, -11 * s, 8 * s, 3 * s); ctx.fillRect(-4 * s, 8 * s, 8 * s, 3 * s);
    ctx.restore();
  };

  /* The ninja inside its hit box: Captain Joulz with the red ninja band, clipped to the box. box: {x, y, w, h}
     (top left). face: 1 faces right. */
  M.ninja = function (ctx, box, pose, face, t, o) {
    o = o || {};
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x - 0.5, box.y - 0.5, box.w + 1, box.h + 1); ctx.clip();
    const S = box.h * 0.97;
    AR.captain(ctx, box.x + box.w / 2, box.y + box.h - 1, S, pose, { face, t, wind: 0.12 });
    // the ninja band across the helmet
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x - 0.5, box.y - 0.5, box.w + 1, box.h + 1); ctx.clip();
    ctx.fillStyle = "#E23B45";
    const hy = box.y + box.h * 0.1;
    ctx.fillRect(box.x + box.w * 0.2, hy - 2, box.w * 0.6, 3.5);
    ctx.beginPath(); ctx.moveTo(box.x + box.w / 2 - face * box.w * 0.25, hy);
    ctx.lineTo(box.x + box.w / 2 - face * box.w * 0.5, hy + 6 + Math.sin(t * 12) * 2); ctx.lineTo(box.x + box.w / 2 - face * box.w * 0.45, hy + 1); ctx.fill();
    ctx.restore();
    if (o.showBox !== false) {
      ctx.save();
      ctx.setLineDash([4, 3]); ctx.strokeStyle = "rgba(34,228,255,.75)"; ctx.lineWidth = 1.2;
      ctx.strokeRect(box.x, box.y, box.w, box.h);
      ctx.restore();
    }
  };
})();
