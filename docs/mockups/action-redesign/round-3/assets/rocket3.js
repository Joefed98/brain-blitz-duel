/* Orbit, round 3: the rocket redrawn to sit with the realistic planets. Every part is drawn in today's sprite units
   (paintRocket in orbit.renderer.ts: nose at +10, body back to -6, fins to -9 and ±6), so the outline is today's and
   the art stays inside the hit circle (radius 10) plus the 2 px bounds rule. Lit from the planets' key light (upper
   left of the screen and towards the camera), turned into the rocket's own frame, so it shades as it turns.
   Materials: brushed warm-white metal with panel seams and rivets, a gold anodised nose cap, copper fins, a lit blue
   window, and an engine bell in the tail. The exhaust plume is an effect behind the tail, as today's glow. */
(function () {
  "use strict";
  const AR = window.AR;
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
