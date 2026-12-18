/* Roofbound, two directions on one course: A, today's side-view cave upgraded; B, a 3D cave runner with the camera
   behind Captain Joulz. Both run the same flips past the same hazards so they can be compared. */
(function () {
  "use strict";
  const AR = window.AR;
  const F = (AR.roof = {});
  F.PERIOD = 6.2;
  F.FLIPS = [0.85, 2.55, 3.65, 5.05]; // up, down, up, down
  F.FLIP_T = 0.28;
  // hazards by the time they pass the Captain: where, from, to
  F.HAZ = [
    { on: "floor", kind: "spikes", a: 1.1, b: 1.55 },
    { on: "roof", kind: "spikes", a: 2.8, b: 3.25 },
    { on: "floor", kind: "lava", a: 3.9, b: 4.8 },
    { on: "roof", kind: "spikes", a: 5.4, b: 5.75 },
  ];
  /* 0 = on the floor, 1 = on the roof, with the flip's progress. */
  F.side = function (t) {
    let s = 0, k = 0, flipping = false;
    for (let i = 0; i < F.FLIPS.length; i++) {
      const f = F.FLIPS[i];
      if (t >= f + F.FLIP_T) s = 1 - s;
      else if (t >= f) { k = (t - f) / F.FLIP_T; flipping = true; return { s, k: AR.ease(k), to: 1 - s, flipping, since: t - f }; }
    }
    const last = F.FLIPS.filter((f) => t >= f + F.FLIP_T).pop();
    return { s, k: 0, to: s, flipping, since: last != null ? t - last - F.FLIP_T : 9 };
  };

  /* ---------- A: the side-view cave ---------- */
  function geoA(W, H, t) {
    const v = W * 0.62, heroX = W * 0.27, camX = t * v;
    const fy = (wx) => H * 0.7 + 14 * Math.sin(wx * 0.006) + 8 * Math.sin(wx * 0.017 + 1);
    const ry = (wx) => H * 0.3 + 12 * Math.sin(wx * 0.005 + 2) + 7 * Math.sin(wx * 0.021);
    return { v, heroX, camX, fy, ry, yFloor: fy(camX + heroX), yRoof: ry(camX + heroX) };
  }
  F.Ageo = (p, t) => geoA(p.W, p.H, t);
  F.A = function (p, t, o) {
    o = o || {};
    const ctx = p.ctx, W = p.W, H = p.H;
    const { v, heroX, camX, fy, ry } = geoA(W, H, t);
    const tOf = (wx) => (wx - heroX) / v; // the time a world x passes the hero
    const haz = (wx, on) => F.HAZ.find((h) => h.on === on && tOf(wx) >= h.a && tOf(wx) <= h.b);
    // far depths (layer 1): warm haze and rock shards drifting at 0.2
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1A0E0C"); g.addColorStop(0.5, "#3A1C12"); g.addColorStop(1, "#1A0B08");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.7, H * 0.55, 0, W * 0.7, H * 0.55, W * 0.9);
    glow.addColorStop(0, "rgba(255,120,40,.28)"); glow.addColorStop(1, "rgba(255,90,30,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    shards(ctx, W, H, camX * 0.2, "#4A2A20", 0.7, 3, 0.5);
    // mid stalactites and stalagmites (layer 2) at 0.5
    shards(ctx, W, H, camX * 0.5, "#2A1610", 0.95, 7, 0.75);
    // embers
    for (let i = 0; i < 26; i++) {
      const a = ((t * 0.35 + i * 0.137) % 1);
      const x = ((i * 53 - camX * 0.6) % W + W) % W, y = H * 0.85 - a * H * 0.7;
      ctx.fillStyle = `rgba(255,${150 + (i % 3) * 30},70,${0.8 * (1 - a)})`;
      ctx.fillRect(x + Math.sin(a * 9 + i) * 6, y, 2, 2);
    }
    // lava river along the bottom, under the floor
    lavaBand(ctx, 0, H * 0.9, W, H * 0.1, t, camX);
    // floor and roof rock, with gaps where the course has lava
    const step = 3;
    // roof
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let x = 0; x <= W + step; x += step) ctx.lineTo(x, ry(camX + x));
    ctx.lineTo(W, 0); ctx.closePath();
    rockFill(ctx, W, H, 0, H * 0.35, camX, true);
    // floor (split at lava gaps)
    let x = 0;
    while (x <= W) {
      const wx = camX + x;
      if (haz(wx, "floor") && haz(wx, "floor").kind === "lava") {
        // the gap: lava glow inside it
        let x2 = x; while (x2 <= W && haz(camX + x2, "floor") && haz(camX + x2, "floor").kind === "lava") x2 += step;
        const top = fy(wx) + 6;
        lavaBand(ctx, x, top + 20, x2 - x, H - top, t, camX);
        const lg = ctx.createLinearGradient(0, top - 70, 0, top + 30);
        lg.addColorStop(0, "rgba(255,120,40,0)"); lg.addColorStop(1, "rgba(255,140,50,.55)");
        ctx.fillStyle = lg; ctx.fillRect(x, top - 70, x2 - x, 100);
        x = x2; continue;
      }
      let x2 = x; while (x2 <= W && !(haz(camX + x2, "floor") && haz(camX + x2, "floor").kind === "lava")) x2 += step;
      ctx.beginPath(); ctx.moveTo(x, H);
      for (let xx = x; xx <= Math.min(x2, W + step); xx += step) ctx.lineTo(xx, fy(camX + xx));
      ctx.lineTo(Math.min(x2, W + step), H * 0.9); ctx.lineTo(x, H * 0.9); ctx.closePath();
      rockFill(ctx, W, H, H * 0.65, H, camX, false);
      // the dressed basalt lip the Captain runs on
      ctx.save(); ctx.lineWidth = 5; ctx.strokeStyle = "#5C5A66";
      ctx.beginPath(); for (let xx = x; xx <= Math.min(x2, W + step); xx += step) ctx.lineTo(xx, fy(camX + xx) + 2); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = "#C9C4D2"; ctx.beginPath(); for (let xx = x; xx <= Math.min(x2, W + step); xx += step) ctx.lineTo(xx, fy(camX + xx)); ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,140,60,.8)"; ctx.beginPath(); for (let xx = x; xx <= Math.min(x2, W + step); xx += step) ctx.lineTo(xx, fy(camX + xx) + 6); ctx.stroke();
      ctx.restore();
      x = x2;
    }
    // roof lip
    ctx.save(); ctx.lineWidth = 5; ctx.strokeStyle = "#5C5A66"; ctx.beginPath(); for (let xx = 0; xx <= W + step; xx += step) ctx.lineTo(xx, ry(camX + xx) - 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = "#C9C4D2"; ctx.beginPath(); for (let xx = 0; xx <= W + step; xx += step) ctx.lineTo(xx, ry(camX + xx)); ctx.stroke(); ctx.restore();
    // spikes
    for (const h of F.HAZ) {
      if (h.kind !== "spikes") continue;
      const wa = heroX + h.a * v, wb = heroX + h.b * v;
      for (let wx = wa + 8; wx < wb; wx += 18) {
        const sx = wx - camX; if (sx < -20 || sx > W + 20) continue;
        if (h.on === "floor") spike(ctx, sx, fy(wx), -1); else spike(ctx, sx, ry(wx), 1);
      }
    }
    if (o.exit > 0) {
      // the cave's exit opening ahead: daylight flooding in from the right
      const ex = W * (1.25 - 0.4 * o.exit), ey = H * 0.5, er = H * (0.2 + 0.35 * o.exit);
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, er * 2.2);
      g.addColorStop(0, "rgba(255,252,236,1)"); g.addColorStop(0.3, "rgba(255,230,170,.85)"); g.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalAlpha = 0.3 * o.exit; ctx.fillStyle = "#FFF4D6";
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(-20, ey - H * 0.5 + i * H * 0.22); ctx.lineTo(-20, ey - H * 0.42 + i * H * 0.22); ctx.fill(); }
      ctx.restore();
    }
    if (o.hero === false) return;
    // the Captain: runs on the floor, upside down on the roof, flips between
    const sd = F.side(t);
    const S = W * 0.3;
    const yFloor = fy(camX + heroX), yRoof = ry(camX + heroX);
    let y, rot;
    if (sd.flipping) {
      const from = sd.s === 0 ? yFloor : yRoof, to = sd.s === 0 ? yRoof : yFloor;
      const c = AR.lerp(from + (sd.s === 0 ? -S / 2 : S / 2), to + (sd.s === 0 ? S / 2 : -S / 2), sd.k);
      y = c; rot = (sd.s === 0 ? 0 : Math.PI) + Math.PI * sd.k;
      // three fading ghosts along the flip
      for (let g = 3; g >= 1; g--) {
        const kg = Math.max(0, sd.k - g * 0.12);
        const yg = AR.lerp(from + (sd.s === 0 ? -S / 2 : S / 2), to + (sd.s === 0 ? S / 2 : -S / 2), kg);
        ctx.save(); ctx.globalAlpha = 0.16 * (4 - g) / 3; ctx.translate(heroX - g * 7, yg); ctx.rotate((sd.s === 0 ? 0 : Math.PI) + Math.PI * kg);
        AR.captain(ctx, 0, 0, S, AR.pose("tuck"), { anchor: "hip", t, wind: 0.6 }); ctx.restore();
      }
      ctx.save(); ctx.translate(heroX, y); ctx.rotate(rot);
      AR.captain(ctx, 0, 0, S, AR.pose("tuck"), { anchor: "hip", t, wind: 0.6 });
      ctx.restore();
    } else {
      const onRoof = sd.s === 1;
      ctx.save(); ctx.translate(heroX, onRoof ? yRoof : yFloor);
      if (onRoof) ctx.scale(1, -1);
      // warm light round the runner
      const lg = ctx.createRadialGradient(0, -S / 2, 0, 0, -S / 2, S);
      lg.addColorStop(0, "rgba(255,210,140,.22)"); lg.addColorStop(1, "rgba(255,210,140,0)");
      ctx.fillStyle = lg; ctx.fillRect(-S, -S * 1.5, S * 2, S * 2);
      AR.captain(ctx, 0, 0, S, AR.pose("run", t * 14), { t, wind: 0.5 });
      ctx.restore();
      if (sd.since < 0.7 && t > 1) AR.pop(ctx, "PERFECT", heroX + 62, (onRoof ? yRoof + 40 : yFloor - 70), AR.seg(sd.since, 0, 0.7), { size: 15 });
    }
    AR.obj(p, "captain", S * 0.45);
  };
  function shards(ctx, W, H, off, col, a, seed, scale) {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col;
    const r = AR.rng(seed);
    for (let i = 0; i < 16; i++) {
      const wx = i * 90 + r() * 40, x = ((wx - off) % 1440 + 1440) % 1440 - 60;
      const h = (60 + r() * 120) * scale * (H / 600);
      const w = 26 + r() * 30;
      if (x > W + 60) continue;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w / 2, h); ctx.lineTo(x + w, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 30, H); ctx.lineTo(x + 30 + w / 2, H - h * 0.9); ctx.lineTo(x + 30 + w, H); ctx.fill();
    }
    ctx.restore();
  }
  function rockFill(ctx, W, H, y0, y1, camX, roof) {
    ctx.save(); ctx.clip();
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    if (roof) { g.addColorStop(0, "#1C1416"); g.addColorStop(1, "#4A3C40"); } else { g.addColorStop(0, "#4A3C40"); g.addColorStop(1, "#1C1416"); }
    ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
    // facets lit from the upper left, scrolling with the cave
    const r = AR.rng(roof ? 5 : 6);
    for (let i = 0; i < 60; i++) {
      const wx = i * 37 + r() * 30, x = ((wx - camX) % 2220 + 2220) % 2220 - 60, y = y0 + r() * (y1 - y0);
      if (x > W + 40) continue;
      const s = 14 + r() * 22;
      ctx.fillStyle = `rgba(${r() < 0.5 ? "255,220,200" : "0,0,0"},${0.04 + r() * 0.08})`;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s * 0.3); ctx.lineTo(x + s * 0.4, y + s); ctx.fill();
    }
    // molten veins
    ctx.strokeStyle = "rgba(255,130,50,.7)"; ctx.lineWidth = 2.2; ctx.shadowColor = "rgba(255,120,40,.9)"; ctx.shadowBlur = 8;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      const yb = roof ? y1 - 30 - k * 40 : y0 + 50 + k * 40;
      for (let x = 0; x <= W; x += 6) ctx.lineTo(x, yb + 10 * Math.sin((x + camX) * 0.012 + k * 2));
      ctx.stroke();
    }
    ctx.restore();
  }
  function lavaBand(ctx, x, y, w, h, t, camX) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "#FFE08A"); g.addColorStop(0.15, "#FF9A3D"); g.addColorStop(0.6, "#E2481E"); g.addColorStop(1, "#7A1A0A");
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    for (let i = 0; i < 12; i++) {
      const bx = x + ((i * 47 - camX * 0.9 + t * 20) % Math.max(40, w) + Math.max(40, w)) % Math.max(40, w), by = y + 6 + (i % 3) * 7;
      ctx.fillStyle = "rgba(255,240,180,.55)"; ctx.beginPath(); ctx.ellipse(bx, by, 7, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function spike(ctx, x, y, dir) {
    const h = 26, w = 15;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y + dir * h); ctx.lineTo(x + w / 2, y); ctx.closePath();
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, "#FF9A5A"); g.addColorStop(0.5, "#C2381E"); g.addColorStop(1, "#5A0E08");
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "#1A0806"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "rgba(255,240,200,.75)"; ctx.fillRect(x - 1.5, y + dir * h * 0.45, 2, 4 * dir);
    ctx.restore();
  }

  /* ---------- B: the 3D cave runner, camera behind the Captain ---------- */
  F.B = function (p, t) {
    const ctx = p.ctx, W = p.W, H = p.H;
    const speed = 9; // units a second
    const Fz = W * 0.95, H0 = H * 0.5, camY = 1.6, roofY = 3.2, halfW = 1.9;
    const heroZ = 2.6;
    const zOfT = (tt) => (tt - t) * speed + heroZ; // where a thing passing the hero at time tt is now
    const proj = (X, Y, z) => ({ x: W / 2 + (Fz * X) / z, y: H0 + (Fz * (camY - Y)) / z, s: Fz / z });
    // the void far ahead: a deep red glow at the vanishing point
    ctx.fillStyle = "#120806"; ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W / 2, H0, 0, W / 2, H0, W * 0.55);
    vg.addColorStop(0, "rgba(255,140,60,.55)"); vg.addColorStop(0.3, "rgba(160,50,20,.3)"); vg.addColorStop(1, "rgba(30,10,6,0)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // tunnel segments from far to near; each a ring of floor, walls and roof
    const seg = 1.2, off = (t * speed) % seg;
    const lavaAt = (z) => F.HAZ.some((h) => h.kind === "lava" && z >= zOfT(h.a) && z <= zOfT(h.b));
    for (let k = 40; k >= 0; k--) {
      const z1 = k * seg - off + 0.4, z2 = z1 + seg;
      if (z1 < 0.35) continue;
      const fog = AR.clamp(1 - z1 / 46, 0, 1);
      const shade = (k % 2 ? 0.9 : 1) * fog;
      const a1 = proj(-halfW, 0, z1), b1 = proj(halfW, 0, z1), c1 = proj(halfW, roofY, z1), d1 = proj(-halfW, roofY, z1);
      const a2 = proj(-halfW, 0, z2), b2 = proj(halfW, 0, z2), c2 = proj(halfW, roofY, z2), d2 = proj(-halfW, roofY, z2);
      const lava = lavaAt((z1 + z2) / 2);
      // floor
      quad(ctx, a1, b1, b2, a2, lava ? `rgba(255,${120 + (k % 2) * 30},40,${0.9 * fog + 0.1})` : rgb(82, 66, 70, shade));
      // roof
      quad(ctx, d1, c1, c2, d2, rgb(58, 46, 52, shade));
      // walls (lit warm from lava nearby)
      const warm = lavaAt(z1 - 3) || lavaAt(z1 + 3) ? 1.3 : 1;
      quad(ctx, a1, d1, d2, a2, rgb(70 * warm, 52, 50, shade * 0.95));
      quad(ctx, b1, c1, c2, b2, rgb(64 * warm, 48, 46, shade * 0.85));
      // edge lines (the dressed lips)
      ctx.strokeStyle = `rgba(201,196,210,${0.5 * fog})`; ctx.lineWidth = Math.max(0.6, 2.5 * a1.s / 60);
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y);
      ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.stroke();
      // molten vein along the walls
      if (k % 3 === 0) {
        ctx.strokeStyle = `rgba(255,130,50,${0.7 * fog})`; ctx.lineWidth = Math.max(0.8, 2 * a1.s / 60);
        const m1 = proj(-halfW, roofY * 0.55, z1), m2 = proj(-halfW, roofY * 0.45, z2), n1 = proj(halfW, roofY * 0.4, z1), n2 = proj(halfW, roofY * 0.55, z2);
        ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.moveTo(n1.x, n1.y); ctx.lineTo(n2.x, n2.y); ctx.stroke();
      }
    }
    // spikes, far first
    const sp = [];
    for (const h of F.HAZ) {
      if (h.kind !== "spikes") continue;
      for (let tt = h.a; tt <= h.b; tt += 0.11) for (const X of [-1.3, -0.45, 0.45, 1.3]) sp.push({ z: zOfT(tt), X, on: h.on });
    }
    sp.sort((a, b) => b.z - a.z).forEach((s) => {
      if (s.z < 0.6 || s.z > 44) return;
      const fog = AR.clamp(1 - s.z / 46, 0, 1);
      const base = proj(s.X, s.on === "floor" ? 0 : roofY, s.z), tip = proj(s.X, s.on === "floor" ? 0.55 : roofY - 0.55, s.z);
      const w = 0.22 * base.s;
      ctx.beginPath(); ctx.moveTo(base.x - w, base.y); ctx.lineTo(tip.x, tip.y); ctx.lineTo(base.x + w, base.y); ctx.closePath();
      ctx.fillStyle = `rgba(${Math.round(210 * fog + 30)},${Math.round(70 * fog + 10)},${Math.round(40 * fog + 8)},1)`; ctx.fill();
      ctx.strokeStyle = `rgba(255,200,140,${0.6 * fog})`; ctx.lineWidth = 1; ctx.stroke();
    });
    // embers flying past
    for (let i = 0; i < 30; i++) {
      const z = ((i * 1.7 - t * speed * 0.9) % 30 + 30) % 30 + 0.8;
      const q = proj(((i * 0.73) % 3.4) - 1.7, (i * 0.41) % 3, z);
      ctx.fillStyle = `rgba(255,${160 + (i % 3) * 25},80,${AR.clamp(1 - z / 30, 0, 0.9)})`;
      ctx.fillRect(q.x, q.y, Math.max(1, q.s * 0.03), Math.max(1, q.s * 0.03));
    }
    // the Captain from behind
    const sd = F.side(t);
    const S = W * 0.38;
    const fl = proj(0, 0, heroZ), rf = proj(0, roofY, heroZ);
    let y, rot = 0;
    if (sd.flipping) {
      const from = sd.s === 0 ? fl.y - S * 0.5 : rf.y + S * 0.5, to = sd.s === 0 ? rf.y + S * 0.5 : fl.y - S * 0.5;
      rot = (sd.s === 0 ? 0 : Math.PI) + Math.PI * sd.k;
      ctx.save(); ctx.translate(W / 2, AR.lerp(from, to, sd.k)); ctx.rotate(rot); ctx.translate(0, S * 0.5);
      AR.captainBack(ctx, 0, 0, S, t * 14, { t });
      ctx.restore();
    } else {
      const onRoof = sd.s === 1;
      ctx.save(); ctx.translate(W / 2, onRoof ? rf.y : fl.y);
      if (onRoof) ctx.scale(1, -1);
      // shadow on its surface
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 0, S * 0.22, S * 0.05, 0, 0, Math.PI * 2); ctx.fill();
      AR.captainBack(ctx, 0, 0, S, t * 14, { t });
      ctx.restore();
      if (sd.since < 0.7 && t > 1) AR.pop(ctx, "PERFECT", W / 2 + S * 0.55, onRoof ? rf.y + S * 0.6 : fl.y - S * 0.9, AR.seg(sd.since, 0, 0.7), { size: 15 });
    }
    AR.obj(p, "captain", S * 0.36);
  };
  function quad(ctx, a, b, c, d, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
  }
  function rgb(r, g, b, k) { return `rgb(${Math.round(Math.min(255, r * k))},${Math.round(g * k)},${Math.round(b * k)})`; }
})();
