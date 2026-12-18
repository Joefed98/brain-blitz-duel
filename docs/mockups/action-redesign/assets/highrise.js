/* High Rise, redesigned: the crane, the tower and the night city fill the play area; NEXT and the counts live in a
   slim row above it. A gold block counts on any landing; a perfect one adds a bonus. */
(function () {
  "use strict";
  const AR = window.AR;
  const R = (AR.rise = {});

  R.sky = function (ctx, W, H, cam, t, o) {
    o = o || {};
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0A0E2A"); g.addColorStop(0.6, "#22285A"); g.addColorStop(1, "#4A3E74");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = AR.rng(8);
    for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(240,240,255,${0.25 + r() * 0.5})`; ctx.fillRect(r() * W, r() * H * 0.7, 1.2, 1.2); }
    const mx = W * 0.8, my = H * 0.16, mr = W * 0.06;
    const mg = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    mg.addColorStop(0, "rgba(255,244,214,.3)"); mg.addColorStop(1, "rgba(255,244,214,0)");
    ctx.fillStyle = mg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#FFF5DA"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  };
  /* Far and near skylines: they sink slowly as the tower rises (cam: floors climbed). lit: 0..1 for the win. */
  R.city = function (ctx, W, H, cam, t, o) {
    o = o || {};
    const lit = o.lit == null ? 0.35 : o.lit;
    const layers = [{ base: H * 0.86 + cam * 2.2, col: "#1C2050", hmax: H * 0.22, seed: 4, win: 0.5 }, { base: H * 0.98 + cam * 4, col: "#121536", hmax: H * 0.16, seed: 9, win: 1 }];
    for (const Lr of layers) {
      if (Lr.base - Lr.hmax > H) continue;
      const r = AR.rng(Lr.seed);
      let x = -10;
      while (x < W + 10) {
        const bw = 22 + r() * 34, bh = Lr.hmax * (0.35 + r() * 0.65);
        ctx.fillStyle = Lr.col; ctx.fillRect(x, Lr.base - bh, bw, bh + 400);
        for (let wy = Lr.base - bh + 6; wy < Math.min(H, Lr.base); wy += 8) {
          for (let wx = x + 4; wx < x + bw - 4; wx += 7) {
            const on = r() < lit + (o.wave ? Math.max(0, Math.min(1, (o.wave * W * 1.4 - Math.abs(wx - W / 2) * 2) / 60)) : 0);
            if (on) { ctx.fillStyle = `rgba(255,214,140,${0.55 * Lr.win + 0.25})`; ctx.fillRect(wx, wy, 3, 4); }
          }
        }
        x += bw + 3;
      }
    }
    // the river and its reflection at the very bottom
    const ry = H * 0.97 + cam * 4;
    if (ry < H) {
      const rg = ctx.createLinearGradient(0, ry, 0, H);
      rg.addColorStop(0, "#1A2350"); rg.addColorStop(1, "#0A0E24");
      ctx.fillStyle = rg; ctx.fillRect(0, ry, W, H - ry);
    }
  };
  /* The crane's jib along the top and the trolley over the block. */
  R.crane = function (ctx, W, y, tx, t) {
    ctx.save();
    ctx.fillStyle = "#E8B53A"; ctx.fillRect(0, y - 5, W, 10);
    ctx.strokeStyle = "#8C6614"; ctx.lineWidth = 1.5;
    for (let x = 0; x < W; x += 16) { ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 8, y + 5); ctx.lineTo(x + 16, y - 5); ctx.stroke(); }
    ctx.fillStyle = "#2B2F3A"; ctx.fillRect(tx - 12, y + 3, 24, 9);
    ctx.fillStyle = Math.sin(t * 6) > 0 ? "#FF3B5C" : "#5A1420"; ctx.beginPath(); ctx.arc(W - 10, y - 9, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  /* One floor: a concrete slab with a row of lit windows; gold: a gold block. */
  R.block = function (ctx, x, y, w, h, o) {
    o = o || {};
    ctx.save();
    if (o.gold) {
      const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h * 1.6);
      g.addColorStop(0, "#FBEDC4"); g.addColorStop(0.34, "#E6C67E"); g.addColorStop(0.7, "#C79A47"); g.addColorStop(1, "#EED79C");
      ctx.fillStyle = g;
      ctx.shadowColor = "rgba(246,215,126,.8)"; ctx.shadowBlur = o.glow ? 16 : 6;
    } else {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "#56658E"); g.addColorStop(0.5, "#3D4A70"); g.addColorStop(1, "#2C3656");
      ctx.fillStyle = g;
    }
    ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
    ctx.fillStyle = o.gold ? "rgba(255,255,240,.6)" : "rgba(200,215,255,.35)"; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(x, y + h - 2, w, 2);
    const r = AR.rng(o.seed || 1);
    const n = Math.max(3, Math.floor(w / 11));
    const ww = (w - 8) / n;
    for (let i = 0; i < n; i++) {
      const on = o.gold ? true : r() < (o.lit == null ? 0.7 : o.lit);
      ctx.fillStyle = o.gold ? "rgba(255,250,225,.95)" : on ? "#FFD88A" : "#1C2240";
      ctx.fillRect(x + 4 + i * ww + 1.5, y + h * 0.3, ww - 3, h * 0.42);
    }
    if (o.gold && o.sheen != null) {
      const sx = x + ((o.sheen % 1) * (w + 40)) - 20;
      const sg = ctx.createLinearGradient(sx - 14, 0, sx + 14, 0);
      sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,255,.65)"); sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.fillStyle = sg; ctx.fillRect(sx - 14, y, 28, h);
    }
    ctx.restore();
  };
  /* A perfect-drop ring (a thin gold flash along the landing). */
  R.flash = function (ctx, x, y, w, k) {
    if (k <= 0 || k >= 1) return;
    ctx.save(); ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = "#F6D77E"; ctx.lineWidth = 3; ctx.shadowColor = "#F6D77E"; ctx.shadowBlur = 14;
    ctx.strokeRect(x - k * 10, y - k * 6, w + k * 20, k * 12 + 2);
    ctx.restore();
  };

  /* The run: a seeded old tower plus a list of drops. Returns everything a frame needs. */
  R.run = function (W, H, drops) {
    const fh = Math.round(W * 0.075), w0 = Math.round(W * 0.38);
    const floors = [];
    const r = AR.rng(21);
    let cx = W / 2;
    for (let i = 0; i < 40; i++) floors.push({ x: cx - w0 / 2 + (r() - 0.5) * 2, w: w0, gold: i % 9 === 4, seed: i + 3 });
    return { fh, w0, floors, drops };
  };
  R.frame = function (run, W, H, t) {
    const fl = run.floors.slice();
    let w = run.w0, top = fl[fl.length - 1];
    let active = null, landedAt = -1, lastLand = null;
    for (const d of run.drops) {
      if (t >= d.tl) {
        const prev = fl[fl.length - 1];
        const x = prev.x + d.off;
        const nx = Math.max(x, prev.x), nr = Math.min(x + prev.w, prev.x + prev.w);
        fl.push({ x: nx, w: nr - nx, gold: d.gold, seed: fl.length + 5, landT: d.tl, cut: x < prev.x ? { x, w: prev.x - x } : x + prev.w > prev.x + prev.w ? { x: prev.x + prev.w, w: x + prev.w - (prev.x + prev.w) } : null, d });
        lastLand = d;
      } else if (t >= d.t0) { active = d; break; } else break;
    }
    const landed = fl.length - run.floors.length;
    // camera: floors climbed, easing up over 0.45 s after each landing
    let cam = landed;
    if (lastLand && t < lastLand.tl + 0.45) cam = landed - 1 + AR.ease((t - lastLand.tl) / 0.45);
    return { fl, active, cam, landed, lastLand };
  };
})();
