/* Grappler, round 3: round 2's dark jungle art and lighting, drawn at today's zoom. Today's world is 390 x 730 (swingRev
   9 onwards) fitted to the box, so a screen px is about a world px: the hero is about 24 px tall, vines hang about 300
   px from the canopy, the water runs along the bottom. Round 3 keeps that scale (the hero 36 px, a touch bigger so the
   new art reads) so the size of the map and the length of every swing come back. The camera still holds while he
   swings a stretch and moves on once he lands. Builds on round 2's AR.grap (backdrop layers, canopy, water, motes). */
(function () {
  "use strict";
  const AR = window.AR;
  const G = AR.grap;
  const G3 = (AR.grap3 = {});

  G3.layout = function (W, H) {
    const D = W * 0.8;
    return {
      D, W, H,
      hero: Math.round(H * 0.046),
      canopy: H * 0.075, plat: H * 0.6, water: H * 0.885,
      x0: W * 0.1,
      v1: { x: W * 0.34, L: H * 0.39 },
      v2: { x0: W * 0.54, x1: W * 0.7, L: H * 0.36 },
      gate: { x: W * 0.47, y: H * 0.43 },
      lift: H * 0.07,
    };
  };

  /* Platforms at today's scale: a plank ledge on a post into the water, a lantern on it. */
  G3.platform = function (ctx, x, top, H, L, lit) {
    const w = L.W * 0.17;
    const pg = ctx.createLinearGradient(x - 6, 0, x + 6, 0);
    pg.addColorStop(0, "#2E1D11"); pg.addColorStop(0.4, "#6A4A2C"); pg.addColorStop(1, "#24170D");
    ctx.fillStyle = pg; ctx.fillRect(x - 7, top, 14, H - top);
    // bands of moss and rope up the post
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? "rgba(90,150,90,.22)" : "rgba(200,170,110,.25)"; ctx.fillRect(x - 7, top + 18 + k * 34, 14, 3); }
    ctx.fillStyle = "#7C5631"; ctx.fillRect(x - w / 2, top, w, 7);
    ctx.fillStyle = "#C4945D"; ctx.fillRect(x - w / 2, top, w, 2);
    ctx.fillStyle = "#3F7A34"; ctx.fillRect(x - w / 2, top + 6, w, 2.5);
    for (let k = -2; k <= 2; k++) { ctx.fillStyle = "rgba(40,24,12,.5)"; ctx.fillRect(x + k * w * 0.18, top + 1.5, 1, 5); }
    // a lantern so the target reads in the dark
    const lx = x + w * 0.38, ly = top - 9;
    ctx.fillStyle = "#3B2616"; ctx.fillRect(lx - 0.75, ly + 3, 1.5, 6);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, w * (lit ? 1.4 : 0.9));
    lg.addColorStop(0, `rgba(255,200,110,${lit ? 0.45 : 0.28})`); lg.addColorStop(1, "rgba(255,180,90,0)");
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, w * (lit ? 1.4 : 0.9), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.shadowColor = "rgba(255,210,120,.9)"; ctx.shadowBlur = 8;
    ctx.fillStyle = "#FFD98A"; ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    // the warm pool it throws on the planks
    ctx.fillStyle = "rgba(255,200,120,.18)"; ctx.fillRect(x - w / 2, top, w, 2);
  };

  /* A vine at today's scale: a twisted liana with leaves, the hook ring glowing when it can be grabbed. */
  G3.vine = function (ctx, ax, ay, rx, ry, glow, t, held) {
    ctx.save(); ctx.lineCap = "round";
    const mx = (ax + rx) / 2 + (held ? 0 : Math.sin(t * 1.3) * 4), my = (ay + ry) / 2;
    ctx.strokeStyle = "#1F4417"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, rx, ry); ctx.stroke();
    ctx.strokeStyle = "#5E9E3C"; ctx.lineWidth = 1.4; ctx.stroke();
    // the twist: a thin second strand spiralling down it
    ctx.strokeStyle = "rgba(150,200,110,.55)"; ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const u = k / 40, x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * rx, y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * ry;
      const o = Math.sin(u * 60) * 1.6;
      if (k === 0) ctx.moveTo(x + o, y); else ctx.lineTo(x + o, y);
    }
    ctx.stroke();
    for (let k = 1; k < 9; k++) {
      const u = k / 9, x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * rx, y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * ry;
      ctx.fillStyle = k % 3 ? "#3F8A31" : "#2D6A24"; ctx.beginPath(); ctx.ellipse(x + (k % 2 ? 4 : -4), y, 4, 2, k % 2 ? 0.6 : -0.6, 0, Math.PI * 2); ctx.fill();
    }
    if (!held) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      if (glow > 0) {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(rx, ry + 6, 0, rx, ry + 6, 22 + pulse * 6);
        g.addColorStop(0, `rgba(255,224,120,${0.55 * glow})`); g.addColorStop(1, "rgba(255,210,100,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(rx, ry + 6, 22 + pulse * 6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.shadowColor = glow > 0 ? "rgba(255,224,120,.9)" : "transparent"; ctx.shadowBlur = glow > 0 ? 8 : 0;
      ctx.strokeStyle = glow > 0 ? "#FFE08A" : "rgba(150,180,130,.55)"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(rx, ry + 6, 6.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  };
  /* The sliding vine's rail at today's scale, with its travel line and end stops. */
  G3.track = function (ctx, x0, x1, y, ax) {
    ctx.save(); ctx.lineCap = "round";
    ctx.strokeStyle = "#2B1A0E"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 - 7, y); ctx.lineTo(x1 + 7, y); ctx.stroke();
    ctx.strokeStyle = "#B8924F"; ctx.lineWidth = 3; ctx.stroke();
    ctx.setLineDash([4, 4]); ctx.strokeStyle = "#FFF2C4"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
    for (const x of [x0 - 7, x1 + 7]) { ctx.fillStyle = "#2B1A0E"; ctx.fillRect(x - 3, y - 7, 6, 14); ctx.fillStyle = "#E2C07A"; ctx.fillRect(x - 1.5, y - 5.5, 3, 11); }
    ctx.fillStyle = "#3A3F47"; ctx.fillRect(ax - 6, y - 5, 12, 8);
    ctx.fillStyle = "#E2C07A"; ctx.beginPath(); ctx.arc(ax - 3.5, y - 4, 2, 0, Math.PI * 2); ctx.arc(ax + 3.5, y - 4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  G3.gate = function (ctx, x, y, passed) {
    ctx.save();
    ctx.strokeStyle = passed ? "rgba(255,236,170,.25)" : "#F6D77E"; ctx.lineWidth = 2.6;
    ctx.shadowColor = "rgba(246,215,126,.8)"; ctx.shadowBlur = passed ? 0 : 10;
    ctx.beginPath(); ctx.ellipse(x, y, 6, 17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  };
  /* The nearest trunks of the backdrop, with glow fungus: drawn behind the play so nothing hides a vine or the hero. */
  G3.near = function (ctx, W, H, camX, t) {
    const r = AR.rng(91);
    for (let i = 0; i < 8; i++) {
      const wx = i * 210 + r() * 80;
      const x = ((wx - camX * 1.15) % 1680 + 1680) % 1680 - 60;
      if (x > W + 60) continue;
      const w = 18 + r() * 14;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "rgba(4,16,12,.96)"); g.addColorStop(0.35, "rgba(22,54,40,.96)"); g.addColorStop(1, "rgba(3,12,10,.96)");
      ctx.fillStyle = g; ctx.fillRect(x, 0, w, H);
      for (let k = 0; k < 5; k++) {
        const y = H * (0.18 + k * 0.17 + r() * 0.05);
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const fg = ctx.createRadialGradient(x + w, y, 0, x + w, y, 9);
        fg.addColorStop(0, `rgba(120,255,200,${0.35 + 0.15 * Math.sin(t * 2 + k + i)})`); fg.addColorStop(1, "rgba(120,255,200,0)");
        ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(x + w, y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#8FF0C4"; ctx.beginPath(); ctx.ellipse(x + w + 1, y, 3, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  /* One stretch: stand, leap to the first vine, swing, let go through the gate, catch the sliding vine, land. */
  G3.SEC = 3.6;
  G3.state = function (L, u, secX) {
    const a1 = { x: secX + L.v1.x, y: L.canopy };
    const tri = (v) => { const f = (v % 1 + 1) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };
    const GRAB2 = 2.25;
    const slideU = (uu) => tri((Math.min(uu, GRAB2) + 0.35) / 1.6);
    const a2 = { x: secX + L.v2.x0 + (L.v2.x1 - L.v2.x0) * slideU(u), y: L.canopy + 18 };
    const ring = (a, Lv, ph) => ({ x: a.x + Lv * Math.sin(ph), y: a.y + Lv * Math.cos(ph) });
    const startFoot = { x: secX + L.x0, y: L.plat }, landFoot = { x: secX + L.D + L.x0, y: L.plat };
    const S = L.hero;
    const handUp = (f) => ({ x: f.x + S * 0.1, y: f.y - S * 0.98 });
    const ph1 = (k) => -0.36 + 0.95 * AR.ease(k), ph2 = (k) => -0.34 + 0.86 * AR.ease(k);
    let hero;
    if (u < 0.45) hero = { mode: "stand", foot: startFoot, pose: AR.mixPose(AR.pose("stand"), AR.pose("brace"), AR.seg(u, 0.1, 0.45)) };
    else if (u < 0.9) { const k = (u - 0.45) / 0.45; hero = { mode: "hand", hand: arc(handUp(startFoot), ring(a1, L.v1.L, ph1(0)), k, L.lift), pose: AR.pose("jump") }; }
    else if (u < 1.85) { const k = (u - 0.9) / 0.95, ph = ph1(k); hero = { mode: "hand", hand: ring(a1, L.v1.L, ph), pose: AR.pose("hang", u * 3), rot: -ph * 0.9, held: 1 }; }
    else if (u < GRAB2) { const k = (u - 1.85) / (GRAB2 - 1.85); hero = { mode: "hand", hand: arc(ring(a1, L.v1.L, ph1(1)), ring(a2, L.v2.L, ph2(0)), k, L.lift * 0.8), pose: AR.pose("tuck"), rot: 0.4 * Math.sin(k * Math.PI) }; }
    else if (u < 2.95) { const k = (u - GRAB2) / (2.95 - GRAB2), ph = ph2(k); hero = { mode: "hand", hand: ring(a2, L.v2.L, ph), pose: AR.pose("hang", u * 3), rot: -ph * 0.9, held: 2 }; }
    else if (u < 3.25) { const k = (u - 2.95) / 0.3; hero = { mode: "hand", hand: arc(ring(a2, L.v2.L, ph2(1)), handUp(landFoot), k, L.lift * 0.6), pose: AR.mixPose(AR.pose("jump"), AR.pose("brace"), k) }; }
    else hero = { mode: "stand", foot: landFoot, pose: AR.mixPose(AR.pose("brace"), AR.pose("stand"), AR.seg(u, 3.25, 3.5)) };
    return { a1, a2, hero, ph1, ph2, ring, GRAB2 };
  };
  function arc(A, B, k, lift) { k = AR.clamp(k, 0, 1); return { x: AR.lerp(A.x, B.x, k), y: AR.lerp(A.y, B.y, k) - Math.sin(k * Math.PI) * lift }; }

  /* The hero with a soft gold rim of light so a 36 px figure reads against the dark jungle. */
  G3.hero = function (ctx, hr, S, t) {
    const at = hr.mode === "stand" ? { x: hr.foot.x, y: hr.foot.y - S * 0.5 } : { x: hr.hand.x, y: hr.hand.y + S * 0.5 };
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, S * 0.9);
    g.addColorStop(0, "rgba(255,214,130,.28)"); g.addColorStop(1, "rgba(255,200,110,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(at.x, at.y, S * 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (hr.mode === "stand") AR.captain(ctx, hr.foot.x, hr.foot.y, S, hr.pose, { t, wind: 0.15 });
    else AR.captain(ctx, hr.hand.x, hr.hand.y, S, hr.pose, { anchor: "hand", rot: hr.rot || 0, t, wind: hr.held ? 0.3 : 0.6 });
  };

  /* The whole frame at time t: two stretches a period. Returns the stretch state for the HUD. */
  G3.frame = function (ctx, W, H, t) {
    const L = G3.layout(W, H);
    const n = Math.floor(t / G3.SEC), u = t - n * G3.SEC;
    const pan = AR.ease(AR.seg(u, 3.2, 3.6));
    const camX = (n + pan) * L.D;
    G.back(ctx, W, H, camX, t);
    G3.near(ctx, W, H, camX, t);
    G.canopy(ctx, W, H, camX, L, t);
    const st = G3.state(L, u, n * L.D);
    ctx.save(); ctx.translate(-camX, 0);
    for (let k = n - 1; k <= n + 2; k++) G3.platform(ctx, k * L.D + L.x0, L.plat, H, L, k === n + 1 && u > 3.0);
    // neighbouring stretches' vines at rest, unlit (the next stretch shows ahead: the map runs on)
    for (const k of [n - 1, n + 1, n + 2]) {
      const s2 = G3.state(L, 0, k * L.D);
      const r1 = s2.ring(s2.a1, L.v1.L, Math.sin(t * 1.1 + k) * 0.04), r2 = s2.ring(s2.a2, L.v2.L, 0);
      G3.track(ctx, k * L.D + L.v2.x0, k * L.D + L.v2.x1, L.canopy + 18, s2.a2.x);
      G3.vine(ctx, s2.a1.x, s2.a1.y, r1.x, r1.y, 0, t);
      G3.vine(ctx, s2.a2.x, s2.a2.y, r2.x, r2.y, 0, t);
    }
    const hr = st.hero;
    G3.gate(ctx, n * L.D + L.gate.x, L.gate.y, u > 2.05);
    G3.track(ctx, n * L.D + L.v2.x0, n * L.D + L.v2.x1, L.canopy + 18, st.a2.x);
    const glow1 = u < 0.9 ? 1 : 0, glow2 = u < st.GRAB2 ? (u < 0.9 ? 0.55 : 1) : 0;
    if (hr.held === 1) G3.vine(ctx, st.a1.x, st.a1.y, hr.hand.x, hr.hand.y, 0, t, true);
    else { const r = st.ring(st.a1, L.v1.L, Math.sin(t * 1.4) * 0.06); G3.vine(ctx, st.a1.x, st.a1.y, r.x, r.y, glow1, t); }
    if (hr.held === 2) G3.vine(ctx, st.a2.x, st.a2.y, hr.hand.x, hr.hand.y, 0, t, true);
    else { const r = st.ring(st.a2, L.v2.L, Math.sin(t * 1.2 + 1) * 0.05); G3.vine(ctx, st.a2.x, st.a2.y, r.x, r.y, glow2, t); }
    // the swing's arc, faint, while he holds a vine: the length of the swing reads
    if (hr.held) {
      const a = hr.held === 1 ? st.a1 : st.a2, Lv = hr.held === 1 ? L.v1.L : L.v2.L;
      ctx.save(); ctx.setLineDash([2, 6]); ctx.strokeStyle = "rgba(255,232,170,.28)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(a.x, a.y, Lv, Math.PI / 2 - 0.55, Math.PI / 2 + 0.45); ctx.stroke(); ctx.restore();
    }
    G3.hero(ctx, hr, L.hero, t);
    if (u > 0.9 && u < 1.6 && hr.hand) AR.pop(ctx, "GRAB", hr.hand.x + 34, hr.hand.y - 8, AR.seg(u, 0.9, 1.6), { size: 14 });
    if (u > 2.05 && u < 2.8) AR.pop(ctx, "GATE +2", n * L.D + L.gate.x + 34, L.gate.y - 26, AR.seg(u, 2.05, 2.8), { size: 14 });
    if (u > 2.25 && u < 2.9 && hr.hand) AR.pop(ctx, "GRAB", hr.hand.x + 34, hr.hand.y - 8, AR.seg(u, 2.25, 2.9), { size: 14 });
    ctx.restore();
    G.water(ctx, W, H, camX, L, t);
    G.motes(ctx, W, H, t);
    return { L, n, u, st };
  };
})();
