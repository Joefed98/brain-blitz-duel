/* Round 5: Captain Joulz from behind in his real lit look (public/art/captain-joulz-*.svg): an obsidian suit with
   metal sheen and gold piping, gold shoulder rings, collar and belt, polished gold boots and gloves with their bands,
   the gold cape with its sheen streak, notched hem and embossed bolt, the ridged helmet with the cyan visor wrapping
   round to both sides, and a warm rim light from the lava below and either side. The same jointed figure, size and
   anchor as AR.captainBack (soles at y, size = soles to helmet top), so it sits exactly where round 4's did. */
(function () {
  "use strict";
  const AR = window.AR;
  const INK = "#07080F";
  const GOLD = [[0, "#FBEDC4"], [0.34, "#E6C67E"], [0.7, "#B88E46"], [1, "#EED79C"]];
  const OBS = [[0, "#4A5680"], [0.34, "#1E2640"], [0.7, "#0B0F1C"], [1, "#36406A"]];

  function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
  function line(ctx, pts, w, style) {
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = w; ctx.strokeStyle = style;
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke();
  }
  // a suit limb: ink outline, gold piping, obsidian with a cool sheen down its lit edge
  function limb(ctx, pts, w, back) {
    const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1);
    line(ctx, pts, w + 0.034, INK);
    line(ctx, pts, w + 0.016, back ? "#9C7D3E" : "#E2C07A");
    line(ctx, pts, w, lin(ctx, Math.min(...xs) - w / 2, Math.min(...ys), Math.max(...xs) + w / 2, Math.max(...ys), OBS));
    ctx.save(); ctx.translate(-w * 0.22, 0);
    line(ctx, pts, w * 0.16, "rgba(150,170,230,.45)");
    ctx.restore();
  }
  function boot(ctx, kx, ky, fx, fy, back) {
    const bx = kx + (fx - kx) * 0.45, by = ky + (fy - ky) * 0.45;
    line(ctx, [bx, by, fx, fy], 0.128, INK);
    line(ctx, [bx, by, fx, fy], 0.104, lin(ctx, fx - 0.06, by, fx + 0.06, fy, back ? GOLD.map(([o, c], i) => [o, i === 0 ? "#D8BF86" : c]) : GOLD));
    // the band round the boot top and a sole
    const mx = bx + (fx - bx) * 0.3, my = by + (fy - by) * 0.3;
    line(ctx, [mx - 0.05, my, mx + 0.05, my + 0.004], 0.016, "#8A6526");
    line(ctx, [fx - 0.05, fy + 0.012, fx + 0.05, fy + 0.012], 0.022, INK);
    // the polish: a white streak down the boot
    line(ctx, [bx - 0.022, by + 0.02, fx - 0.024, fy - 0.03], 0.014, "rgba(255,255,255,.6)");
  }
  function glove(ctx, x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r + 0.013, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, "#FFF4D2"); g.addColorStop(0.5, "#E6C67E"); g.addColorStop(1, "#9A7030"); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, Math.PI * 2); ctx.fillStyle = "#141C36"; ctx.fill();
  }
  function bolt(ctx, cx, cy, s, fill) {
    ctx.beginPath();
    ctx.moveTo(cx + 0.2 * s, cy - 1 * s); ctx.lineTo(cx - 0.55 * s, cy + 0.1 * s); ctx.lineTo(cx, cy + 0.1 * s); ctx.lineTo(cx - 0.25 * s, cy + 1 * s);
    ctx.lineTo(cx + 0.62 * s, cy - 0.15 * s); ctx.lineTo(cx + 0.08 * s, cy - 0.15 * s); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
  }

  /* The figure in body units (soles at 0, helmet top at -0.98), drawn into ctx already scaled. */
  function figure(ctx, ph, t) {
    const s = Math.sin(ph);
    // legs
    for (const side of [-1, 1]) {
      const lift = Math.max(0, side * s);
      const fx = side * 0.075, fy = -0.03 - lift * 0.12, kx = side * 0.08, ky = -0.25 - lift * 0.05;
      limb(ctx, [side * 0.06, -0.47, kx, ky, fx, fy], 0.088, lift > 0.3);
      boot(ctx, kx, ky, fx, fy, lift > 0.3);
    }
    // belt
    ctx.fillStyle = INK; ctx.fillRect(-0.105, -0.5, 0.21, 0.05);
    ctx.fillStyle = lin(ctx, -0.1, -0.49, 0.1, -0.46, GOLD); ctx.fillRect(-0.095, -0.493, 0.19, 0.034);
    // arms swinging
    for (const side of [-1, 1]) {
      const sw = side * s * 0.09;
      const hx = side * 0.145, hy = -0.48 + sw * 1.4;
      limb(ctx, [side * 0.1, -0.72, side * 0.155, -0.6 + sw, hx, hy], 0.07, false);
      glove(ctx, hx, hy, 0.048);
    }
    // torso under the cape, with gold shoulder rings
    line(ctx, [0, -0.745, 0, -0.47], 0.25, INK);
    line(ctx, [0, -0.745, 0, -0.47], 0.215, lin(ctx, -0.1, -0.75, 0.1, -0.47, OBS));
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(side * 0.112, -0.728, 0.058, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.arc(side * 0.112, -0.728, 0.046, 0, Math.PI * 2); ctx.fillStyle = lin(ctx, side * 0.07, -0.77, side * 0.15, -0.69, GOLD); ctx.fill();
      ctx.beginPath(); ctx.arc(side * 0.112, -0.728, 0.03, 0, Math.PI * 2); ctx.fillStyle = lin(ctx, 0, -0.76, 0, -0.7, OBS); ctx.fill();
    }
    // the cape: polished gold, a notched hem, a sheen streak, the embossed bolt
    const fl = Math.sin((t || 0) * 11) * 0.03;
    const cape = () => {
      ctx.beginPath();
      ctx.moveTo(-0.1, -0.77); ctx.lineTo(0.1, -0.77);
      ctx.quadraticCurveTo(0.175, -0.52, 0.16 + fl, -0.29);
      ctx.lineTo(0.105, -0.325 + fl * 0.5); ctx.lineTo(0.055, -0.285); ctx.lineTo(0, -0.33); ctx.lineTo(-0.055, -0.285);
      ctx.lineTo(-0.105, -0.325 - fl * 0.5); ctx.lineTo(-0.16 - fl, -0.29);
      ctx.quadraticCurveTo(-0.175, -0.52, -0.1, -0.77); ctx.closePath();
    };
    cape(); ctx.lineWidth = 0.03; ctx.lineJoin = "round"; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = lin(ctx, -0.17, -0.77, 0.17, -0.29, [[0, "#FBEDC4"], [0.28, "#E6C67E"], [0.62, "#B08640"], [0.85, "#D8B468"], [1, "#EED79C"]]); ctx.fill();
    ctx.save(); cape(); ctx.clip();
    // the sheen: a bright diagonal band that drifts a little as the cape moves
    const sx = -0.06 + fl * 1.5;
    ctx.fillStyle = lin(ctx, sx - 0.12, -0.75, sx + 0.12, -0.35, [[0.3, "rgba(255,255,255,0)"], [0.47, "rgba(255,255,255,.55)"], [0.56, "rgba(255,255,255,0)"]]);
    ctx.fillRect(-0.2, -0.8, 0.4, 0.55);
    // folds
    for (const fx of [-0.07, 0.065]) { ctx.strokeStyle = "rgba(110,76,26,.45)"; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(fx * 0.4, -0.74); ctx.quadraticCurveTo(fx * 1.1, -0.55, fx * 1.5, -0.31); ctx.stroke(); }
    ctx.restore();
    ctx.lineWidth = 0.008; ctx.strokeStyle = "rgba(255,244,210,.8)"; ctx.beginPath(); ctx.moveTo(-0.098, -0.765); ctx.lineTo(0.098, -0.765); ctx.stroke();
    bolt(ctx, 0.004, -0.565, 0.08, "#8A6526");
    bolt(ctx, -0.004, -0.571, 0.08, "rgba(255,240,200,.55)");
    bolt(ctx, 0, -0.568, 0.072, "#B8913F");
    // gold collar
    ctx.beginPath(); ctx.ellipse(0, -0.78, 0.075, 0.026, 0, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -0.782, 0.064, 0.018, 0, 0, Math.PI * 2); ctx.fillStyle = lin(ctx, -0.06, -0.79, 0.06, -0.77, GOLD); ctx.fill();
    // helmet: obsidian with a specular highlight, ridges, the visor wrapping round both sides
    const hy = -0.87, hr = 0.108;
    ctx.beginPath(); ctx.arc(0, hy, hr + 0.015, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    // the visor's ends, glowing either side of the helmet
    ctx.save(); ctx.shadowColor = "rgba(34,228,255,.95)"; ctx.shadowBlur = 8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * (hr - 0.004), hy - 0.03); ctx.quadraticCurveTo(side * (hr + 0.03), hy - 0.005, side * (hr + 0.006), hy + 0.03);
      ctx.lineTo(side * (hr - 0.03), hy + 0.022); ctx.quadraticCurveTo(side * (hr - 0.012), hy, side * (hr - 0.03), hy - 0.024); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, hy - 0.03, 0, hy + 0.03, [[0, "#B9F6FF"], [0.5, "#22E4FF"], [1, "#0B8DB0"]]); ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2);
    const hg = ctx.createRadialGradient(-0.04, hy - 0.05, 0.005, 0, hy, hr * 1.05);
    hg.addColorStop(0, "#6E7CAA"); hg.addColorStop(0.35, "#2A3456"); hg.addColorStop(0.8, "#0D1222"); hg.addColorStop(1, "#262E4C");
    ctx.fillStyle = hg; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = "rgba(34,150,190,.45)"; ctx.lineWidth = 0.009;
    for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(k * 0.05, hy - hr); ctx.quadraticCurveTo(k * 0.1, hy - 0.02, k * 0.09, hy + 0.04); ctx.stroke(); }
    // the visor band seen through the back: a dark cyan seam round the helmet
    ctx.strokeStyle = "rgba(34,228,255,.2)"; ctx.lineWidth = 0.01;
    ctx.beginPath(); ctx.moveTo(-hr, hy - 0.004); ctx.quadraticCurveTo(0, hy + 0.035, hr, hy - 0.004); ctx.stroke();
    // the gold neck guard at the helmet's rim
    ctx.fillStyle = lin(ctx, -0.1, hy + 0.06, 0.1, hy + 0.1, GOLD);
    ctx.beginPath(); ctx.ellipse(0, hy + hr + 0.012, hr * 0.92, 0.05, 0, Math.PI, 0); ctx.fill();
    ctx.restore();
    // specular glint
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(-0.045, hy - 0.06, 0.022, 0.012, -0.6, 0, Math.PI * 2); ctx.fill();
  }

  let off = null;
  /* Same call as AR.captainBack: soles at (x, y), size px soles to helmet top, ph the run phase, o.rot, o.t.
     o.rim: lava rim light strength (default 1). */
  AR.captainBackLit = function (ctx, x, y, size, ph, o) {
    o = o || {};
    const S = size, k = Math.max(1, Math.abs(ctx.getTransform().a));
    const BW = 0.62, BT = 1.06, BB = 0.06; // the figure's box in body units: ±BW/2 wide, BT above the soles, BB below
    const pw = Math.ceil(S * BW * k), ph2 = Math.ceil(S * (BT + BB) * k);
    if (!off) off = document.createElement("canvas");
    if (off.width < pw || off.height < ph2) { off.width = Math.max(off.width, pw); off.height = Math.max(off.height, ph2); }
    const g = off.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, off.width, off.height);
    g.setTransform(S * k, 0, 0, S * k, (BW / 2) * S * k, BT * S * k);
    figure(g, ph, o.t || 0);
    // the lava's warm rim light: from below and from the gutters either side, laid only on the figure
    const rim = o.rim == null ? 1 : o.rim;
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = lin(g, 0, 0.04, 0, -0.75, [[0, `rgba(255,120,40,${0.42 * rim})`], [0.45, `rgba(255,120,40,${0.12 * rim})`], [1, "rgba(255,120,40,0)"]]);
    g.fillRect(-BW / 2, -BT, BW, BT + BB);
    g.fillStyle = lin(g, -0.2, 0, 0.2, 0, [[0, `rgba(255,150,70,${0.5 * rim})`], [0.2, "rgba(255,150,70,0)"], [0.8, "rgba(255,150,70,0)"], [1, `rgba(255,150,70,${0.5 * rim})`]]);
    g.fillRect(-BW / 2, -BT, BW, BT + BB);
    g.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    // the warm glow round the silhouette
    ctx.shadowColor = `rgba(255,120,40,${0.8 * rim})`; ctx.shadowBlur = S * 0.07;
    ctx.drawImage(off, 0, 0, pw, ph2, (-BW / 2) * S, -BT * S, pw / k, ph2 / k);
    ctx.restore();
  };
})();
