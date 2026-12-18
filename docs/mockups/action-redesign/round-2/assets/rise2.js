/* High Rise, round 2: today's look upgraded. The tall tower tapering to its top, the night city and river at its
   foot, the crane's lattice jib with the trolley's light cone on the hanging block. NEXT and the counts sit in a slim
   row above the play area (the page draws it). The tower is drawn closer than today so the block is about 13 % of
   the width. */
(function () {
  "use strict";
  const AR = window.AR;
  const R = (AR.rise2 = {});
  const cache = new Map();

  /* The sky, moon, stars and the two skylines, cached per size; the skylines and river are drawn at the camera. */
  R.sky = function (ctx, W, H, t) {
    const key = W + "x" + H;
    let c = cache.get(key);
    if (!c) {
      c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2;
      const g = c.getContext("2d"); g.scale(2, 2);
      const s = g.createLinearGradient(0, 0, 0, H);
      s.addColorStop(0, "#0B0D2C"); s.addColorStop(0.45, "#1C1F55"); s.addColorStop(0.8, "#3A2F6C"); s.addColorStop(1, "#523E7C");
      g.fillStyle = s; g.fillRect(0, 0, W, H);
      const r = AR.rng(31);
      for (let i = 0; i < 110; i++) {
        const y = r() * H * 0.75, a = 0.25 + r() * 0.6 * (1 - y / H);
        g.fillStyle = `rgba(236,238,255,${a})`; const z = r() < 0.08 ? 2 : 1.2; g.fillRect(r() * W, y, z, z);
      }
      // a faint purple haze band low down, like today's
      const hz = g.createLinearGradient(0, H * 0.55, 0, H);
      hz.addColorStop(0, "rgba(120,90,180,0)"); hz.addColorStop(1, "rgba(130,96,190,.28)");
      g.fillStyle = hz; g.fillRect(0, H * 0.55, W, H * 0.45);
      // the moon with its halo
      const mx = W * 0.82, my = H * 0.17, mr = W * 0.055;
      const mg = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5);
      mg.addColorStop(0, "rgba(255,246,218,.28)"); mg.addColorStop(1, "rgba(255,246,218,0)");
      g.fillStyle = mg; g.fillRect(0, 0, W, H);
      const mm = g.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
      mm.addColorStop(0, "#FFFBEA"); mm.addColorStop(1, "#E8DDB4");
      g.fillStyle = mm; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(170,160,120,.28)";
      for (const [dx, dy, rr] of [[-0.3, 0.1, 0.22], [0.25, -0.2, 0.16], [0.1, 0.35, 0.12]]) { g.beginPath(); g.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, Math.PI * 2); g.fill(); }
      cache.set(key, c);
    }
    ctx.drawImage(c, 0, 0, W, H);
  };

  function skyline(ctx, W, base, hmax, seed, col, win, lit, wave, t) {
    const r = AR.rng(seed);
    let x = -8;
    while (x < W + 8) {
      const bw = 16 + r() * 30, bh = hmax * (0.3 + r() * 0.7);
      const g = ctx.createLinearGradient(x, 0, x + bw, 0);
      g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
      ctx.fillStyle = g; ctx.fillRect(x, base - bh, bw, bh + 600);
      if (r() < 0.25) { ctx.fillRect(x + bw * 0.4, base - bh - 10, 2, 10); if (Math.sin(t * 3 + x) > 0.6) { ctx.fillStyle = "#FF5A6E"; ctx.fillRect(x + bw * 0.4 - 1, base - bh - 12, 4, 3); } }
      for (let wy = base - bh + 5; wy < base + 60; wy += 7) {
        for (let wx = x + 3; wx < x + bw - 4; wx += 5.5) {
          const w = wave == null ? 0 : Math.max(0, Math.min(1, (wave * W * 1.3 - Math.abs(wx - W / 2) * 2) / 50));
          if (r() < lit + w) { ctx.fillStyle = r() < 0.2 ? `rgba(190,215,255,${win})` : `rgba(255,214,140,${win})`; ctx.fillRect(wx, wy, 2.5, 3.5); }
        }
      }
      x += bw + 2;
    }
  }
  /* cam: pixels the world has scrolled down as the tower climbs. lit / wave for the win finish. */
  R.city = function (ctx, W, H, cam, t, o) {
    o = o || {};
    const lit = o.lit == null ? 0.42 : o.lit;
    const water = H * 0.93 + cam;
    skyline(ctx, W, water - 4 + cam * -0.55, H * 0.3, 7, ["#2A2860", "#232153"], 0.35, lit * 0.7, o.wave, t);
    skyline(ctx, W, water, H * 0.2, 12, ["#141434", "#0E0E28"], 0.85, lit, o.wave, t);
    if (water < H) {
      const rg = ctx.createLinearGradient(0, water, 0, H);
      rg.addColorStop(0, "#1D2152"); rg.addColorStop(1, "#090B20");
      ctx.fillStyle = rg; ctx.fillRect(0, water, W, H - water + 2);
      ctx.fillStyle = "rgba(255,214,150,.22)";
      for (let i = 0; i < 26; i++) { const yy = water + 4 + (i % 5) * 4, xx = ((i * 53 + t * 9) % (W + 40)) - 20; ctx.fillRect(xx, yy, 10 + (i % 3) * 6, 1.5); }
      ctx.fillStyle = "rgba(160,170,230,.35)"; ctx.fillRect(0, water, W, 1.5);
    }
  };

  /* The crane: a lattice jib across the top, the trolley over the block, its lamp's cone falling on the block. */
  R.crane = function (ctx, W, y, tx, t, coneTo) {
    ctx.save();
    // the light cone first, behind the jib
    if (coneTo) {
      const g = ctx.createLinearGradient(0, y + 8, 0, coneTo.y);
      g.addColorStop(0, "rgba(255,240,200,.38)"); g.addColorStop(1, "rgba(255,240,200,.05)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(tx - 4, y + 10); ctx.lineTo(tx + 4, y + 10);
      ctx.lineTo(coneTo.x + coneTo.w * 0.9, coneTo.y); ctx.lineTo(coneTo.x - coneTo.w * 0.9, coneTo.y); ctx.closePath(); ctx.fill();
      const p = ctx.createRadialGradient(coneTo.x, coneTo.y, 2, coneTo.x, coneTo.y, coneTo.w * 1.1);
      p.addColorStop(0, "rgba(255,240,200,.22)"); p.addColorStop(1, "rgba(255,240,200,0)");
      ctx.fillStyle = p; ctx.beginPath(); ctx.ellipse(coneTo.x, coneTo.y, coneTo.w * 1.1, coneTo.w * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // the jib: two chords and a zigzag web
    const h = 12;
    ctx.fillStyle = "#3B2A08"; ctx.fillRect(0, y - h / 2 + 1, W, h);
    ctx.strokeStyle = "#F2C23A"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y - h / 2); ctx.lineTo(W, y - h / 2); ctx.moveTo(0, y + h / 2); ctx.lineTo(W, y + h / 2); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = "#D9A422";
    ctx.beginPath();
    for (let x = 0; x < W + 12; x += 12) { ctx.moveTo(x, y - h / 2); ctx.lineTo(x + 6, y + h / 2); ctx.lineTo(x + 12, y - h / 2); }
    ctx.stroke();
    ctx.fillStyle = "rgba(255,250,220,.5)"; ctx.fillRect(0, y - h / 2 - 1, W, 1);
    // the trolley and lamp
    ctx.fillStyle = "#2E3242"; ctx.fillRect(tx - 13, y + h / 2 - 1, 26, 8);
    ctx.fillStyle = "#596079"; ctx.fillRect(tx - 13, y + h / 2 - 1, 26, 2);
    ctx.fillStyle = "#1A1C26"; ctx.beginPath(); ctx.arc(tx - 7, y + h / 2 - 1, 2.5, 0, 7); ctx.arc(tx + 7, y + h / 2 - 1, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#FFF3CF"; ctx.shadowColor = "#FFE7A8"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(tx, y + h / 2 + 8, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    // the jib's warning light
    ctx.fillStyle = Math.sin(t * 6) > 0 ? "#FF3B5C" : "#5A1420"; ctx.beginPath(); ctx.arc(W - 10, y - h / 2 - 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  /* One floor as today draws it: a pale slab, two rows of small lit windows, side shading; gold floors glow. */
  R.block = function (ctx, x, y, w, h, o) {
    o = o || {};
    ctx.save();
    const r = AR.rng(o.seed || 1);
    if (o.gold) {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, "#FFF0C2"); g.addColorStop(0.4, "#EBC66E"); g.addColorStop(0.75, "#C9963D"); g.addColorStop(1, "#F1D894");
      ctx.fillStyle = g; ctx.shadowColor = "rgba(246,215,126,.9)"; ctx.shadowBlur = o.glow ? 18 : 6;
    } else {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "#B9C3DE"); g.addColorStop(0.55, "#8D98BE"); g.addColorStop(1, "#5F6A92");
      ctx.fillStyle = g;
    }
    ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
    // windows: two rows, mixed warm and cool like today's
    const cols = Math.max(3, Math.round(w / 6.5)), cw = (w - 4) / cols;
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < cols; i++) {
        const v = r();
        ctx.fillStyle = o.gold ? (v < 0.85 ? "#FFF8DC" : "#D7A548") : v < 0.42 ? "#FFE08C" : v < 0.78 ? "#CFE2FF" : v < 0.9 ? "#7FA7E6" : "#2A3058";
        ctx.fillRect(x + 2 + i * cw + 0.8, y + 1.6 + row * (h / 2 - 0.6), cw - 1.6, h / 2 - 2.6);
      }
    }
    ctx.fillStyle = o.gold ? "rgba(255,255,240,.8)" : "rgba(235,240,255,.6)"; ctx.fillRect(x, y, w, 1.2);
    ctx.fillStyle = "rgba(10,10,40,.35)"; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 2, y, 2, h);
    if (o.gold && o.sheen != null) {
      const sx = x + ((o.sheen % 1) * (w + 30)) - 15;
      const sg = ctx.createLinearGradient(sx - 10, 0, sx + 10, 0);
      sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,255,.7)"); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = sg; ctx.fillRect(sx - 10, y, 20, h);
    }
    ctx.restore();
  };
  R.flash = function (ctx, x, y, w, k) {
    if (k <= 0 || k >= 1) return;
    ctx.save(); ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = "#F6D77E"; ctx.lineWidth = 2.5; ctx.shadowColor = "#F6D77E"; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.ellipse(x + w / 2, y, w * (0.6 + k * 0.7), 4 + k * 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  };

  /* The run: the old tower (widest at the bottom, tapering), then the drops. */
  R.run = function (W, H, drops) {
    const fh = Math.max(11, Math.round(H * 0.021));
    const wTop = Math.round(W * 0.13);
    const n = Math.ceil((H * 0.62) / fh) + 8;
    const floors = [];
    const r = AR.rng(77);
    let cx = W / 2;
    for (let i = 0; i < n; i++) {
      const k = n - 1 - i; // floors from the top
      const w = Math.round(wTop + k * W * 0.0072 + (r() - 0.5) * 2);
      cx += (r() - 0.5) * 1.6;
      floors.push({ x: cx - w / 2, w, gold: i % 11 === 6, seed: i + 3 });
    }
    return { fh, wTop, floors, drops };
  };
  R.frame = function (run, t) {
    const fl = run.floors.slice();
    let active = null, lastLand = null;
    for (const d of run.drops) {
      if (t >= d.tl) {
        const prev = fl[fl.length - 1];
        const x = prev.x + d.off;
        const nx = Math.max(x, prev.x), nr = Math.min(x + prev.w, prev.x + prev.w);
        fl.push({ x: nx, w: nr - nx, gold: d.gold, seed: fl.length + 5, landT: d.tl, cut: d.off ? { x: d.off > 0 ? prev.x + prev.w : x, w: Math.abs(d.off) } : null, d });
        lastLand = d;
      } else if (t >= d.t0) { active = d; break; } else break;
    }
    const landed = fl.length - run.floors.length;
    let cam = landed;
    if (lastLand && t < lastLand.tl + 0.45) cam = landed - 1 + AR.ease((t - lastLand.tl) / 0.45);
    return { fl, active, cam, landed, lastLand };
  };
})();
