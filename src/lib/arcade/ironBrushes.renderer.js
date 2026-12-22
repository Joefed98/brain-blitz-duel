// Canvas brushes from the signed Action gallery (#712, claude/action-redesign-gallery): Iron Wall's round-3 field
// (round-3/assets/iron3.js), round 4's subtle weak spot and ruined town (round-4/assets/iron4.js), round 5's far town
// (round-5/assets/iron5.js) and round 4's Iron Wall win and loss finishes (round-4/assets/fin4.js, its Roofbound half
// left out). Display only: Iron Wall's finish (bastion3d.ts's overlay and today's renderer) plays them while the stage
// holds the submit. No gallery clock, DOM or window globals; the palette is the gallery's.
const AR = {};
(function () {
  AR.text = function (ctx, s, x, y, size, o) {
    o = o || {};
    ctx.save();
    ctx.font = `${o.weight || 800} ${size}px Archivo, system-ui, sans-serif`;
    ctx.textAlign = o.align || "center";
    ctx.textBaseline = o.base || "middle";
    if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.blur == null ? 12 : o.blur; }
    if (o.stroke) { ctx.lineWidth = o.strokeW || 4; ctx.strokeStyle = o.stroke; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); }
    ctx.fillStyle = o.color || "#EEF2FF";
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  AR.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  AR.lerp = (a, b, k) => a + (b - a) * k;
  AR.ease = (k) => { k = AR.clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  AR.easeOut = (k) => { k = AR.clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); };
  AR.seg = (t, a, b) => AR.clamp((t - a) / (b - a), 0, 1);
  AR.rng = function (seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  };
  AR.hexA = function (hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  AR.obj = function () {};
  AR.pop = function (ctx, s, x, y, k, o) {
    o = o || {};
    if (k <= 0 || k >= 1) return;
    const a = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
    const sc = k < 0.15 ? 0.7 + 0.3 * (k / 0.15) + 0.12 * Math.sin((k / 0.15) * Math.PI) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y - (o.rise == null ? 18 : o.rise) * k);
    ctx.scale(sc, sc);
    AR.text(ctx, s, 0, 0, o.size || 20, { color: o.color || "#F6D77E", stroke: "rgba(6,8,15,.85)", strokeW: 5, weight: 900, shadow: o.glow || "rgba(246,215,126,.55)", blur: 14 });
    ctx.restore();
  };
})();
/* Iron Wall, round 3. Today's layout exactly, upgraded art. The world is today's 390 x 720 (bastionTank.ts) seen
   through today's view (bastionView.ts): the horizon at 190, every depth scale s drawn as S = s^P (P = 350/410), the
   ground at y = 190 + 410 S, a lane at x = 195 + laneX S. Lanes: three at Normal (BT2_LANE_X -128, 0, 128), four from
   Hard (BT5_LANE_X -144, -48, 48, 144); the road's half width 192. Tanks are drawn inside their own hull and turret
   rectangles (BT2_HULL_W/H, BT2_TUR_W/H at S), the weak spot on its own rectangle (BT2_WEAK_X/UP, 14 px x the level's
   weakPct). The ruined buildings and the rest of the roadside stand where BT_SCENERY puts them. The wall is at 600, the
   bottom panel from 628, the gun at (195, 660), as today. */
(function () {
  "use strict";
  
  const I3 = (AR.iron3 = {});
  const HY = 190, WALL = 600, PANEL = 628, VPX = 195, P = 350 / 410, K = 320;
  const HULL_W = [64, 78, 94], HULL_H = [30, 36, 42], TUR_W = [30, 38, 46], TUR_H = [15, 18, 22];
  const WEAK_X = [0, -24, 14], WEAK_UP = [6, 13, 36];
  I3.LANES3 = [-128, 0, 128];
  I3.LANES4 = [-144, -48, 48, 144];
  const S = (z) => Math.pow(K / (K + Math.max(0, z)), P);
  const GY = (s) => HY + (WALL - HY) * s;
  I3.S = S; I3.GY = GY;
  // today's BT_SCENERY: side, out, z, kind
  const SCENERY = [
    [-1, 236, 70, "wall"], [1, 230, 110, "trap"], [1, 300, 40, "rock"], [-1, 262, 260, "scrub"], [1, 250, 300, "wreck"],
    [-1, 224, 420, "trap"], [-1, 330, 520, "rock"], [1, 236, 560, "scrub"], [-1, 270, 700, "wreck"], [1, 226, 760, "trap"],
    [1, 300, 900, "wall"], [-1, 230, 980, "rock"], [-1, 250, 1160, "scrub"], [1, 240, 1240, "rock"], [-1, 420, 180, "rock"],
    [1, 440, 220, "scrub"], [-1, 480, 620, "wall"], [1, 470, 640, "trap"], [-1, 560, 120, "scrub"], [1, 600, 90, "wall"],
    [-1, 640, 380, "trap"], [1, 620, 460, "rock"],
    [-1, 300, 150, "ruin"], [1, 330, 340, "ruin"], [-1, 360, 820, "ruin"], [1, 280, 1080, "ruin"], [-1, 520, 300, "ruin"], [1, 540, 760, "ruin"],
  ];

  /* The world box on a phone: today's fit (largest uniform scale, centred, top-anchored). */
  I3.view = function (W, H) {
    const sc = Math.min(W / 390, H / 720);
    const ox = (W - 390 * sc) / 2;
    return { W, H, sc, ox, x0: -ox / sc, x1: (W - ox) / sc, y1: H / sc };
  };

  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const shade = (h, k) => { const c = rgb(h); return `rgb(${c.map((x) => Math.max(0, Math.min(255, Math.round(x * k)))).join(",")})`; };
  function hash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------------------------------------------------------------- sky, ranges, fort line */
  I3.sky = function (ctx, v, t) {
    const g = ctx.createLinearGradient(0, -80, 0, HY + 4);
    g.addColorStop(0, "#1B2340"); g.addColorStop(0.35, "#4B3A4E"); g.addColorStop(0.62, "#B56A45"); g.addColorStop(0.86, "#E8A35E"); g.addColorStop(1, "#F2C27C");
    ctx.fillStyle = g; ctx.fillRect(v.x0, -80, v.x1 - v.x0, HY + 84);
    // the low sun, where today's is, with a hot bloom
    const sx = 112, sy = 112;
    const bloom = ctx.createRadialGradient(sx, sy, 0, sx, sy, 190);
    bloom.addColorStop(0, "rgba(255,230,170,.75)"); bloom.addColorStop(0.18, "rgba(255,190,110,.35)"); bloom.addColorStop(1, "rgba(255,150,80,0)");
    ctx.fillStyle = bloom; ctx.fillRect(v.x0, -80, v.x1 - v.x0, HY + 84);
    const disc = ctx.createRadialGradient(sx - 4, sy - 4, 2, sx, sy, 22);
    disc.addColorStop(0, "#FFF8E4"); disc.addColorStop(0.7, "#FFE2A6"); disc.addColorStop(1, "rgba(255,214,150,.0)");
    ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill();
    // long thin clouds lit from below
    for (let i = 0; i < 6; i++) {
      const y = 30 + i * 22 + hash(i) * 10, x = v.x0 + ((hash(i + 9) * 520 + t * (3 + i)) % 560) - 80, w = 90 + hash(i + 3) * 120;
      const cg = ctx.createLinearGradient(0, y - 4, 0, y + 5);
      cg.addColorStop(0, "rgba(70,50,70,.0)"); cg.addColorStop(0.5, "rgba(90,60,70,.35)"); cg.addColorStop(1, "rgba(255,190,120,.45)");
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(x, y, w / 2, 3.5 + hash(i + 5) * 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    // distant smoke columns rising from the battle
    for (const [x, k] of [[300, 0], [44, 1], [360, 2]]) {
      for (let j = 0; j < 9; j++) {
        const u = ((t * 0.05 + j / 9 + k * 0.3) % 1);
        const r = 6 + u * 26, y = HY - 6 - u * 120;
        ctx.fillStyle = `rgba(48,38,40,${0.26 * (1 - u)})`;
        ctx.beginPath(); ctx.arc(x + Math.sin(u * 4 + k) * 10 + u * 22, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  };
  I3.ranges = function (ctx, v) {
    const layer = (base, amp, col, seed, lit) => {
      ctx.beginPath(); ctx.moveTo(v.x0 - 10, HY + 2);
      for (let x = v.x0 - 10; x <= v.x1 + 10; x += 6) {
        const y = base - amp * (0.55 + 0.45 * Math.sin(x * 0.021 + seed) * Math.sin(x * 0.007 + seed * 2)) - amp * 0.25 * Math.abs(Math.sin(x * 0.06 + seed));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(v.x1 + 10, HY + 2); ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
      if (lit) { ctx.strokeStyle = lit; ctx.lineWidth = 1; ctx.stroke(); }
    };
    layer(HY - 6, 46, "rgba(150,96,92,.55)", 1.3);
    layer(HY - 2, 30, "rgba(118,74,66,.8)", 4.1, "rgba(255,200,140,.35)");
    // today's fort line: a long rampart with towers on the horizon
    ctx.fillStyle = "#6B4636";
    ctx.fillRect(v.x0, HY - 10, v.x1 - v.x0, 12);
    for (const [x, h, w] of [[30, 36, 12], [96, 30, 10], [262, 34, 12], [318, 40, 12], [-30, 30, 10], [420, 32, 12]]) {
      ctx.fillStyle = "#5C3B2E"; ctx.fillRect(x - w / 2, HY - 10 - h, w, h);
      ctx.fillStyle = "rgba(255,196,130,.5)"; ctx.fillRect(x - w / 2, HY - 10 - h, 2, h);
      for (let c = 0; c < 3; c++) { ctx.fillStyle = "#5C3B2E"; ctx.fillRect(x - w / 2 + c * (w / 3) + 0.5, HY - 14 - h, w / 3 - 1.5, 4); }
      ctx.fillStyle = "rgba(20,10,8,.7)"; ctx.fillRect(x - 1.5, HY - h, 3, 5);
    }
    // crenellations and a lit top edge along the rampart
    ctx.fillStyle = "#5C3B2E";
    for (let x = Math.floor(v.x0 / 8) * 8; x < v.x1; x += 8) ctx.fillRect(x, HY - 13, 5, 3);
    ctx.fillStyle = "rgba(255,200,140,.4)"; ctx.fillRect(v.x0, HY - 10, v.x1 - v.x0, 1);
    // haze at the horizon
    const hz = ctx.createLinearGradient(0, HY - 30, 0, HY + 16);
    hz.addColorStop(0, "rgba(242,190,130,0)"); hz.addColorStop(0.6, "rgba(242,190,130,.4)"); hz.addColorStop(1, "rgba(242,190,130,0)");
    ctx.fillStyle = hz; ctx.fillRect(v.x0, HY - 30, v.x1 - v.x0, 46);
  };

  /* ---------------------------------------------------------------- the desert and today's road */
  I3.ground = function (ctx, v, lanes, t) {
    const g = ctx.createLinearGradient(0, HY, 0, WALL);
    g.addColorStop(0, "#D9A874"); g.addColorStop(0.3, "#C89462"); g.addColorStop(1, "#A9764B");
    ctx.fillStyle = g; ctx.fillRect(v.x0, HY, v.x1 - v.x0, WALL - HY);
    // dunes: lit crests towards the sun, shade on the near side, long and low
    for (let i = 0; i < 30; i++) {
      const z = 40 + hash(i) * 1200, s = S(z), y = GY(s), side = hash(i + 50) < 0.5 ? -1 : 1;
      const x = VPX + side * (210 + hash(i + 7) * 420) * s;
      const w = (70 + hash(i + 3) * 120) * s, h = (6 + hash(i + 4) * 10) * s;
      ctx.fillStyle = "rgba(120,74,40,.28)"; ctx.beginPath(); ctx.ellipse(x + w * 0.1, y + h * 0.3, w, h * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      const dg = ctx.createLinearGradient(0, y - h, 0, y + h * 0.4);
      dg.addColorStop(0, "rgba(255,222,170,.55)"); dg.addColorStop(1, "rgba(200,140,90,0)");
      ctx.fillStyle = dg; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, Math.PI, 0); ctx.fill();
    }
    // ground grain
    for (let i = 0; i < 260; i++) {
      const z = hash(i + 900) * 1200, s = S(z), y = GY(s), x = VPX + (hash(i + 700) * 2 - 1) * 900 * s;
      ctx.fillStyle = hash(i + 33) < 0.5 ? "rgba(100,62,34,.35)" : "rgba(255,226,180,.3)";
      ctx.fillRect(x, y, Math.max(0.8, 2.4 * s), Math.max(0.6, 1.2 * s));
    }
    // the road: asphalt into today's vanishing point, half width 192
    const half = 192;
    const rg = ctx.createLinearGradient(0, HY, 0, WALL);
    rg.addColorStop(0, "#8B8378"); rg.addColorStop(0.25, "#6C665F"); rg.addColorStop(1, "#4D4A47");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(VPX - 1, HY); ctx.lineTo(VPX + 1, HY); ctx.lineTo(VPX + half, WALL); ctx.lineTo(VPX - half, WALL); ctx.closePath(); ctx.fill();
    // sand blown across the road edges and the sun's sheen down its middle
    ctx.save(); ctx.clip();
    const sheen = ctx.createLinearGradient(VPX - 120, 0, VPX + 120, 0);
    sheen.addColorStop(0, "rgba(255,210,150,0)"); sheen.addColorStop(0.5, "rgba(255,210,150,.12)"); sheen.addColorStop(1, "rgba(255,210,150,0)");
    ctx.fillStyle = sheen; ctx.fillRect(VPX - 200, HY, 400, WALL - HY);
    for (const side of [-1, 1]) {
      const sg = ctx.createLinearGradient(VPX + side * half, 0, VPX + side * (half - 60), 0);
      sg.addColorStop(0, "rgba(204,152,100,.55)"); sg.addColorStop(1, "rgba(204,152,100,0)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.moveTo(VPX, HY); ctx.lineTo(VPX + side * half, WALL); ctx.lineTo(VPX + side * (half - 70), WALL); ctx.closePath(); ctx.fill();
    }
    // cracks, patches and tread stains on the asphalt
    for (let i = 0; i < 46; i++) {
      const z = hash(i + 300) * 1100, s = S(z), y = GY(s), x = VPX + (hash(i + 400) * 2 - 1) * 170 * s;
      if (i % 3 === 0) { ctx.fillStyle = "rgba(40,38,36,.28)"; ctx.fillRect(x - 12 * s, y - 2 * s, 24 * s, 4 * s); }
      ctx.strokeStyle = "rgba(28,26,24,.45)"; ctx.lineWidth = Math.max(0.5, 0.9 * s);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8 * s, y + 2 * s); ctx.lineTo(x + 12 * s, y - 1 * s); ctx.lineTo(x + 20 * s, y + 1.5 * s); ctx.stroke();
    }
    // two dark tread stains down every lane
    for (const lx of lanes) for (const off of [-22, 22]) {
      ctx.strokeStyle = "rgba(30,28,26,.18)"; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(VPX, HY); ctx.lineTo(VPX + (lx + off), WALL); ctx.stroke();
    }
    ctx.restore();
    // the road's edge lines, and today's dashed lane lines between the lanes
    ctx.strokeStyle = "rgba(236,226,206,.75)"; ctx.lineWidth = 2.2;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(VPX, HY); ctx.lineTo(VPX + side * (half - 8), WALL); ctx.stroke(); }
    const seps = [];
    for (let i = 0; i < lanes.length - 1; i++) seps.push((lanes[i] + lanes[i + 1]) / 2);
    const scroll = (t * 60) % 80;
    for (const lx of seps) {
      for (let z = -scroll; z < 1300; z += 80) {
        const a = S(Math.max(0, z)), b = S(Math.max(0, z + 36));
        ctx.strokeStyle = "rgba(240,232,214,.82)"; ctx.lineWidth = Math.max(1, 4.6 * a);
        ctx.beginPath(); ctx.moveTo(VPX + lx * a, GY(a)); ctx.lineTo(VPX + lx * b, GY(b)); ctx.stroke();
      }
    }
  };

  /* ---------------------------------------------------------------- the roadside */
  function ruin(ctx, x, y, s, side, z, t) {
    const storeys = z % 3 === 0 ? 3 : 2;
    const w = 52 * s + 3, h = (28 + 18 * storeys) * s + 3, x0 = x - w / 2;
    // the cast shadow, away from the sun
    ctx.fillStyle = "rgba(60,34,20,.35)"; ctx.beginPath(); ctx.ellipse(x + w * 0.25, y + 1, w * 0.8, h * 0.08 + 1, 0, 0, Math.PI * 2); ctx.fill();
    const outline = () => {
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0, y - h * 0.86); ctx.lineTo(x0 + w * 0.16, y - h); ctx.lineTo(x0 + w * 0.3, y - h * 0.9);
      ctx.lineTo(x0 + w * 0.46, y - h * 0.96); ctx.lineTo(x0 + w * 0.6, y - h * 0.62); ctx.lineTo(x0 + w * 0.78, y - h * 0.7); ctx.lineTo(x0 + w, y - h * 0.48); ctx.lineTo(x0 + w, y); ctx.closePath();
    };
    // the side wall in depth (the face turned away from the road)
    const dw = w * 0.22 * (side < 0 ? -1 : 1);
    ctx.fillStyle = "#5B4A40";
    ctx.beginPath(); ctx.moveTo(side < 0 ? x0 : x0 + w, y); ctx.lineTo(side < 0 ? x0 : x0 + w, y - h * (side < 0 ? 0.86 : 0.48)); ctx.lineTo((side < 0 ? x0 : x0 + w) + dw, y - h * (side < 0 ? 0.8 : 0.44) - 2 * s); ctx.lineTo((side < 0 ? x0 : x0 + w) + dw, y - 2 * s); ctx.closePath(); ctx.fill();
    // the front face: sun-warmed concrete
    const fg = ctx.createLinearGradient(x0, y - h, x0 + w, y);
    fg.addColorStop(0, "#A08470"); fg.addColorStop(0.5, "#86705F"); fg.addColorStop(1, "#6E5C4F");
    ctx.fillStyle = fg; outline(); ctx.fill();
    ctx.save(); outline(); ctx.clip();
    // floors, empty windows with the dark interior, a lit sill on each
    for (let k = 1; k <= storeys; k++) {
      const yy = y - (h * k) / (storeys + 0.6);
      ctx.fillStyle = "rgba(40,30,24,.6)"; ctx.fillRect(x0, yy - Math.max(0.8, 1.6 * s), w, Math.max(0.8, 1.6 * s));
    }
    for (let k = 0; k < storeys; k++) {
      const yy = y - (h * (k + 0.68)) / (storeys + 0.6);
      for (let c = 0; c < 3; c++) {
        const wx = x0 + w * (0.14 + c * 0.28), ww = w * 0.15, wh = h * 0.13;
        ctx.fillStyle = "#1E1612"; ctx.fillRect(wx, yy, ww, wh);
        if ((k + c + z) % 4 === 0) { const fl = 0.6 + 0.4 * Math.sin(t * 9 + c + z); ctx.fillStyle = `rgba(255,140,50,${0.5 * fl})`; ctx.fillRect(wx + ww * 0.1, yy + wh * 0.4, ww * 0.8, wh * 0.6); }
        ctx.fillStyle = "rgba(255,214,160,.35)"; ctx.fillRect(wx - 0.5, yy + wh, ww + 1, Math.max(0.6, s));
      }
    }
    // shell holes, cracks and scorch
    ctx.fillStyle = "#2A201A";
    ctx.beginPath(); ctx.ellipse(x0 + w * 0.68, y - h * 0.32, w * 0.1, h * 0.08, 0.4, 0, Math.PI * 2); ctx.fill();
    const sg = ctx.createLinearGradient(0, y, 0, y - h * 0.7);
    sg.addColorStop(0, "rgba(24,16,12,.55)"); sg.addColorStop(1, "rgba(24,16,12,0)");
    ctx.fillStyle = sg; ctx.fillRect(x0 + w * 0.36, y - h * 0.7, w * 0.3, h * 0.7);
    ctx.restore();
    // rebar sticking out of the broken top, and the sun on the broken edge
    ctx.strokeStyle = "rgba(70,40,30,.9)"; ctx.lineWidth = Math.max(0.5, 0.8 * s);
    for (let k = 0; k < 4; k++) { const bx = x0 + w * (0.5 + k * 0.08); ctx.beginPath(); ctx.moveTo(bx, y - h * 0.62 - k * 0.02 * h); ctx.lineTo(bx + 2 * s, y - h * 0.74 - k * 0.03 * h); ctx.stroke(); }
    ctx.strokeStyle = "rgba(255,212,160,.55)"; ctx.lineWidth = Math.max(0.6, 1.1 * s);
    ctx.beginPath(); ctx.moveTo(x0, y - h * 0.86); ctx.lineTo(x0 + w * 0.16, y - h); ctx.lineTo(x0 + w * 0.3, y - h * 0.9); ctx.lineTo(x0 + w * 0.46, y - h * 0.96); ctx.stroke();
    // rubble at its foot
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? "#7C6656" : "#5E4D42"; ctx.beginPath(); ctx.ellipse(x0 + w * (0.05 + k * 0.18), y, (4 + hash(k + z) * 4) * s, (2 + hash(k + z + 1) * 2) * s, 0, Math.PI, 0); ctx.fill(); }
  }
  function rock(ctx, x, y, s) {
    ctx.fillStyle = "rgba(70,40,24,.35)"; ctx.beginPath(); ctx.ellipse(x + 6 * s, y + 1, 18 * s, 3 * s + 0.5, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(x - 12 * s, y - 14 * s, x + 12 * s, y);
    g.addColorStop(0, "#C49A74"); g.addColorStop(0.5, "#8C6A50"); g.addColorStop(1, "#5C4636");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - 14 * s, y); ctx.lineTo(x - 10 * s, y - 9 * s); ctx.lineTo(x - 2 * s, y - 14 * s); ctx.lineTo(x + 8 * s, y - 10 * s); ctx.lineTo(x + 14 * s, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(60,40,28,.5)"; ctx.lineWidth = Math.max(0.5, 0.7 * s);
    ctx.beginPath(); ctx.moveTo(x - 2 * s, y - 14 * s); ctx.lineTo(x, y - 4 * s); ctx.lineTo(x + 6 * s, y); ctx.stroke();
  }
  function scrub(ctx, x, y, s) {
    ctx.strokeStyle = "#6B6A3A"; ctx.lineWidth = Math.max(0.6, 1.1 * s);
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + k * 2.5 * s, y - 6 * s, x + k * 4.2 * s, y - (8 - Math.abs(k)) * s); ctx.stroke(); }
    ctx.strokeStyle = "rgba(255,220,150,.45)"; ctx.lineWidth = Math.max(0.4, 0.6 * s);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 3 * s, y - 6 * s, x - 8 * s, y - 6 * s); ctx.stroke();
  }
  function trap(ctx, x, y, s) {
    // a steel hedgehog: three crossed girders, rust, the sun on their top edges
    ctx.fillStyle = "rgba(60,36,20,.35)"; ctx.beginPath(); ctx.ellipse(x + 4 * s, y + 0.5, 12 * s, 2.5 * s + 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = "butt";
    for (const [a, b, c, d] of [[-10, 0, 9, -16], [10, 0, -9, -16], [-12, -6, 12, -8]]) {
      ctx.strokeStyle = "#3A2C26"; ctx.lineWidth = Math.max(1, 3.2 * s);
      ctx.beginPath(); ctx.moveTo(x + a * s, y + b * s); ctx.lineTo(x + c * s, y + d * s); ctx.stroke();
      ctx.strokeStyle = "rgba(196,120,70,.7)"; ctx.lineWidth = Math.max(0.5, 1 * s);
      ctx.beginPath(); ctx.moveTo(x + a * s, y + b * s - s); ctx.lineTo(x + c * s, y + d * s - s); ctx.stroke();
    }
  }
  function brokenWall(ctx, x, y, s) {
    const w = 40 * s, h = 14 * s;
    ctx.fillStyle = "rgba(60,36,20,.3)"; ctx.fillRect(x - w / 2 + 4 * s, y - 1, w, 2.5 * s);
    const g = ctx.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, "#B49478"); g.addColorStop(1, "#7A6250");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h * 0.8); ctx.lineTo(x - w * 0.2, y - h); ctx.lineTo(x, y - h * 0.5); ctx.lineTo(x + w * 0.2, y - h * 0.7); ctx.lineTo(x + w / 2, y - h * 0.3); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(70,50,40,.5)"; ctx.lineWidth = Math.max(0.5, 0.6 * s);
    for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x - w / 2, y - h * k / 3); ctx.lineTo(x + w / 2, y - h * k / 3); ctx.stroke(); }
  }
  function wreck(ctx, x, y, s, side, t, z) {
    // a burnt-out tank hull, turret blown off beside it, still smoking
    const w = 60 * s, h = 20 * s;
    ctx.fillStyle = "rgba(30,20,14,.45)"; ctx.beginPath(); ctx.ellipse(x + 5 * s, y + 1, w * 0.62, 3 * s + 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1E1A18"; ctx.fillRect(x - w / 2, y - h * 0.4, w, h * 0.4);
    const g = ctx.createLinearGradient(0, y - h, 0, y - h * 0.4);
    g.addColorStop(0, "#4A3A30"); g.addColorStop(1, "#2C2420");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - w * 0.46, y - h * 0.4); ctx.lineTo(x - w * 0.38, y - h); ctx.lineTo(x + w * 0.4, y - h); ctx.lineTo(x + w * 0.46, y - h * 0.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,150,70,.35)"; ctx.fillRect(x - w * 0.38, y - h, w * 0.78, Math.max(0.6, s));
    ctx.fillStyle = "#2A221E"; ctx.beginPath(); ctx.ellipse(x + side * w * 0.62, y - 3 * s, 9 * s, 4 * s, 0.3 * side, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2A221E"; ctx.lineWidth = Math.max(1, 2.4 * s); ctx.beginPath(); ctx.moveTo(x + side * w * 0.62, y - 3 * s); ctx.lineTo(x + side * w * 0.95, y - 10 * s); ctx.stroke();
    // embers and its smoke column
    const em = 0.5 + 0.5 * Math.sin(t * 7 + z);
    ctx.fillStyle = `rgba(255,120,40,${0.55 * em})`; ctx.beginPath(); ctx.arc(x - w * 0.1, y - h * 0.55, 2.4 * s, 0, Math.PI * 2); ctx.fill();
    I3.smoke(ctx, x - w * 0.1, y - h, s, t + z * 0.01, 0.55);
  }

  I3.smoke = function (ctx, x, y, s, t, a, warm) {
    for (let j = 0; j < 10; j++) {
      const u = ((t * 0.22 + j / 10) % 1);
      const r = (5 + u * 22) * s + 1, yy = y - u * 90 * s, xx = x + Math.sin(u * 3 + j) * 6 * s + u * 26 * s;
      ctx.fillStyle = warm && u < 0.2 ? `rgba(120,70,40,${a * (1 - u)})` : `rgba(${46 + u * 40},${40 + u * 34},${40 + u * 30},${a * (1 - u) * 0.8})`;
      ctx.beginPath(); ctx.arc(xx, yy, r, 0, Math.PI * 2); ctx.fill();
    }
  };

  /* Scenery at today's places, far first; cb(z) lets tanks be drawn between them by depth. */
  I3.sceneryItems = function (v, t) {
    return SCENERY.map(([side, out, z, kind]) => ({ z, f: (ctx) => {
      const s = S(z), y = GY(s), x = VPX + side * out * s;
      if (x < v.x0 - 140 * s || x > v.x1 + 140 * s) return;
      if (kind === "ruin") ruin(ctx, x, y, s, side, z, t);
      else if (kind === "rock") rock(ctx, x, y, s);
      else if (kind === "scrub") scrub(ctx, x, y, s);
      else if (kind === "trap") trap(ctx, x, y, s);
      else if (kind === "wall") brokenWall(ctx, x, y, s);
      else wreck(ctx, x, y, s, side, t, z);
    } }));
  };

  /* ---------------------------------------------------------------- the tanks */
  const LIVERY = [
    { base: "#6E7650", dark: "#3E4530", camo: "#8C8560", name: "Scout" },
    { base: "#55623F", dark: "#2E3624", camo: "#7A7450", name: "Medium" },
    { base: "#8A4E3A", dark: "#4A2A20", camo: "#A87458", name: "Heavy" },
  ];
  /* A tank's rectangles at depth z in lane x (today's bastionTankRects, in the view). */
  I3.rects = function (kind, laneX, z, weakPct) {
    const s = S(z), g = GY(s), cx = VPX + laneX * s;
    const hw = HULL_W[kind] * s, hh = HULL_H[kind] * s, tw = TUR_W[kind] * s, th = TUR_H[kind] * s;
    const ww = 14 * (weakPct / 100) * s, wh = ww;
    const wx = cx + WEAK_X[kind] * s - ww / 2, wy1 = g - WEAK_UP[kind] * s;
    return { s, cx, g, hull: [cx - hw / 2, g - hh, cx + hw / 2, g], turret: [cx - tw / 2, g - hh - th, cx + tw / 2, g - hh], weak: [wx, wy1 - wh, wx + ww, wy1], hw, hh, tw, th };
  };

  /* Dust thrown up behind the tracks of a moving tank. */
  I3.dust = function (ctx, r, t, k) {
    const { hull, s } = r;
    for (const side of [0, 1]) {
      const x = side ? hull[2] - r.hw * 0.1 : hull[0] + r.hw * 0.1;
      for (let j = 0; j < 7; j++) {
        const u = ((t * 1.2 + j / 7 + side * 0.5) % 1);
        const rr = (4 + u * 18) * s;
        ctx.fillStyle = `rgba(214,170,120,${0.32 * (1 - u) * k})`;
        ctx.beginPath(); ctx.arc(x + (side ? 1 : -1) * u * 16 * s, hull[3] - 3 * s - u * 16 * s, rr, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  /* One tank, front on, inside its rectangles. o: {kind, laneX, z, weakPct, open, hp, hpMax, burn, recoil, t, fire} */
  I3.tank = function (ctx, o) {
    const r = I3.rects(o.kind, o.laneX, o.z, o.weakPct);
    const L = LIVERY[o.kind], s = r.s, t = o.t || 0;
    const [hx0, hy0, hx1, hy1] = r.hull, [tx0, ty0, tx1, ty1] = r.turret;
    const hw = r.hw, hh = r.hh, tw = r.tw, th = r.th;
    const burnt = o.burn || 0;
    // the shadow falls towards us: the sun is behind the tanks
    const sh = ctx.createRadialGradient(r.cx, hy1 + 2 * s, 0, r.cx, hy1 + 2 * s, hw * 0.75);
    sh.addColorStop(0, "rgba(30,18,10,.55)"); sh.addColorStop(1, "rgba(30,18,10,0)");
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(r.cx, hy1 + 4 * s, hw * 0.72, 9 * s + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    const col = (c) => (burnt > 0 ? mixHex(c, "#1C1714", burnt * 0.85) : c);
    // a dark silhouette a hair outside the art gives every tank its weight against the road
    const ol = Math.max(0.6, 1.1 * s);
    ctx.fillStyle = "rgba(14,12,10,.85)";
    rr(ctx, hx0 - ol * 0.6, hy0 + hh * 0.14 - ol, hw + ol * 1.2, hh * 0.86 + ol, Math.min(hw * 0.21, hh) * 0.3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx0 + hw * 0.26 - ol, hy0 - ol); ctx.lineTo(hx1 - hw * 0.26 + ol, hy0 - ol); ctx.lineTo(hx1 - hw * 0.2, hy0 + hh * 0.3); ctx.lineTo(hx0 + hw * 0.2, hy0 + hh * 0.3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tx0 - ol, ty1 + ol); ctx.lineTo(tx0 + tw * 0.04 - ol, ty0 + th * 0.3); ctx.lineTo(tx0 + tw * 0.22, ty0 - ol); ctx.lineTo(tx1 - tw * 0.22, ty0 - ol); ctx.lineTo(tx1 - tw * 0.04 + ol, ty0 + th * 0.3); ctx.lineTo(tx1 + ol, ty1 + ol); ctx.fill();
    // ---- the tracks, head on, either side: rubber pads with chevron treads rolling towards us
    const trW = hw * 0.21, skTop = hy0 + hh * 0.14, trTop = hy0 + hh * 0.42;
    for (const side of [0, 1]) {
      const x0 = side ? hx1 - trW : hx0;
      const tg = ctx.createLinearGradient(x0, 0, x0 + trW, 0);
      tg.addColorStop(0, col("#141416")); tg.addColorStop(0.5, col("#3A3B40")); tg.addColorStop(1, col("#141416"));
      ctx.fillStyle = tg; rr(ctx, x0, trTop, trW, hy1 - trTop, trW * 0.3); ctx.fill();
      const n = Math.max(3, Math.round((hy1 - trTop) / Math.max(2.2, 3.2 * s)));
      const ph = (t * 5) % 1;
      ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = Math.max(0.5, 0.9 * s);
      for (let i = 0; i < n; i++) {
        const y = trTop + ((i + ph) / n) * (hy1 - trTop);
        ctx.beginPath(); ctx.moveTo(x0 + trW * 0.12, y); ctx.lineTo(x0 + trW * 0.5, y + 1.2 * s); ctx.lineTo(x0 + trW * 0.88, y); ctx.stroke();
      }
      ctx.fillStyle = "rgba(196,156,110,.45)"; ctx.fillRect(x0, hy1 - (hy1 - trTop) * 0.28, trW, (hy1 - trTop) * 0.28);
      // the side skirt over it: an armour panel with bolts, its top catching the sun
      const sg = ctx.createLinearGradient(0, skTop, 0, trTop + hh * 0.06);
      sg.addColorStop(0, col(shade(L.base, 1.2))); sg.addColorStop(1, col(shade(L.base, 0.78)));
      ctx.fillStyle = sg; ctx.fillRect(x0 - hw * 0.005, skTop, trW + hw * 0.01, trTop - skTop + hh * 0.06);
      ctx.fillStyle = "rgba(255,232,190,.6)"; ctx.fillRect(x0, skTop, trW, Math.max(0.6, 1.1 * s));
      if (hw > 26) { ctx.fillStyle = "rgba(20,18,12,.5)"; for (const bx of [0.25, 0.75]) { ctx.beginPath(); ctx.arc(x0 + trW * bx, skTop + (trTop - skTop) * 0.6, Math.max(0.4, 0.8 * s), 0, Math.PI * 2); ctx.fill(); } }
      // a headlight in its guard on the skirt's inner corner
      const lx = side ? x0 + trW * 0.15 : x0 + trW * 0.85, ly = skTop + (trTop - skTop) * 0.5, lr = Math.max(0.7, hw * 0.022);
      ctx.fillStyle = "#0E0F10"; ctx.beginPath(); ctx.arc(lx, ly, lr * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = burnt ? "#2A2622" : "rgba(255,240,200,.95)"; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
      if (!burnt && hw > 26) { const hg = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr * 5); hg.addColorStop(0, "rgba(255,230,170,.32)"); hg.addColorStop(1, "rgba(255,230,170,0)"); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(lx, ly, lr * 5, 0, Math.PI * 2); ctx.fill(); }
    }
    // ---- between the tracks: the upper glacis sloping away (narrower at its far edge, lit by the sky), then the
    // near-vertical lower plate in shade
    const gx0 = hx0 + trW, gx1 = hx1 - trW, gTop = hy0, gMid = hy0 + hh * 0.5;
    const glacis = ctx.createLinearGradient(0, gTop, 0, gMid);
    glacis.addColorStop(0, col(shade(L.base, 1.38))); glacis.addColorStop(1, col(shade(L.base, 1.0)));
    ctx.fillStyle = glacis;
    ctx.beginPath(); ctx.moveTo(gx0 + hw * 0.05, gTop); ctx.lineTo(gx1 - hw * 0.05, gTop); ctx.lineTo(gx1, gMid); ctx.lineTo(gx0, gMid); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    if (hw > 22 && !burnt) {
      ctx.fillStyle = AR.hexA(L.camo, 0.6);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(gx0 + (gx1 - gx0) * (0.2 + k * 0.32), gTop + hh * (0.14 + (k % 2) * 0.18), hw * 0.09, hh * 0.08, k * 0.8, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = AR.hexA(L.dark, 0.45);
      ctx.beginPath(); ctx.ellipse(gx0 + (gx1 - gx0) * 0.55, gTop + hh * 0.36, hw * 0.08, hh * 0.05, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    // reactive-armour bricks in two rows
    if (hw > 28) {
      ctx.strokeStyle = "rgba(16,18,10,.5)"; ctx.lineWidth = Math.max(0.5, 0.7 * s);
      for (const [y0, y1] of [[gTop + hh * 0.1, gTop + hh * 0.27], [gTop + hh * 0.29, gTop + hh * 0.46]]) {
        for (let i = 0; i < 6; i++) { const x = gx0 + hw * 0.02 + ((gx1 - gx0 - hw * 0.04) * i) / 6; ctx.strokeRect(x, y0, (gx1 - gx0 - hw * 0.04) / 6 - 0.6, y1 - y0); }
      }
      ctx.fillStyle = "rgba(255,240,210,.18)"; ctx.fillRect(gx0, gTop + hh * 0.1, gx1 - gx0, Math.max(0.5, 0.6 * s));
    }
    ctx.restore();
    ctx.fillStyle = burnt ? "rgba(255,120,60,.25)" : "rgba(255,240,206,.8)";
    ctx.fillRect(gx0 + hw * 0.05, gTop, gx1 - gx0 - hw * 0.1, Math.max(0.7, 1.2 * s));
    const lower = ctx.createLinearGradient(0, gMid, 0, hy1);
    lower.addColorStop(0, col(shade(L.base, 0.66))); lower.addColorStop(1, col(shade(L.base, 0.42)));
    ctx.fillStyle = lower;
    ctx.beginPath(); ctx.moveTo(gx0, gMid); ctx.lineTo(gx1, gMid); ctx.lineTo(gx1 - hw * 0.03, hy1 - hh * 0.05); ctx.lineTo(gx0 + hw * 0.03, hy1 - hh * 0.05); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(gx0, gMid, gx1 - gx0, Math.max(0.6, hh * 0.04));
    // the driver's vision block, tow hooks and a stencilled number on the lower plate
    ctx.fillStyle = "#0B0C0E"; ctx.fillRect(r.cx - hw * 0.08, gTop + hh * 0.06, hw * 0.16, Math.max(0.8, hh * 0.05));
    ctx.fillStyle = "rgba(140,200,255,.45)"; ctx.fillRect(r.cx - hw * 0.07, gTop + hh * 0.06, hw * 0.05, Math.max(0.5, hh * 0.025));
    for (const sx of [-1, 1]) { ctx.fillStyle = "#121314"; ctx.fillRect(r.cx + sx * hw * 0.14 - hw * 0.025, hy1 - hh * 0.2, hw * 0.05, hh * 0.1); }
    if (hw > 40 && !burnt) { ctx.fillStyle = "rgba(240,236,220,.45)"; for (let k = 0; k < 3; k++) ctx.fillRect(r.cx - hw * 0.07 + k * hw * 0.05, gMid + hh * 0.14, hw * 0.035, hh * 0.11); }
    // weathering: dust rising up the lower plate, rust streaks
    const wd = ctx.createLinearGradient(0, hy1 - hh * 0.32, 0, hy1);
    wd.addColorStop(0, "rgba(196,156,110,0)"); wd.addColorStop(1, "rgba(196,156,110,.55)");
    ctx.fillStyle = wd; ctx.fillRect(gx0, hy1 - hh * 0.32, gx1 - gx0, hh * 0.32);
    if (hw > 30) {
      ctx.strokeStyle = "rgba(90,50,26,.3)"; ctx.lineWidth = Math.max(0.5, 0.8 * s);
      for (let k = 0; k < 4; k++) { const x = gx0 + (gx1 - gx0) * (0.15 + k * 0.23); ctx.beginPath(); ctx.moveTo(x, gMid + hh * 0.04); ctx.lineTo(x + 0.6 * s, gMid + hh * 0.26); ctx.stroke(); }
    }
    // the turret's shadow falling on the deck just in front of it
    const ao = ctx.createLinearGradient(0, hy0, 0, hy0 + hh * 0.2);
    ao.addColorStop(0, "rgba(10,10,8,.55)"); ao.addColorStop(1, "rgba(10,10,8,0)");
    ctx.fillStyle = ao; ctx.fillRect(r.cx - tw * 0.55, hy0, tw * 1.1, hh * 0.2);
    // ---- the turret: a wedge of cast and composite armour, its roof receding (seen from just above), the mantlet
    // and the gun foreshortened towards the wall
    const tcx = r.cx, rec = (o.recoil || 0) * 3 * s;
    const roofY = ty0 + th * 0.3;
    const tg2 = ctx.createLinearGradient(tx0, 0, tx1, 0);
    tg2.addColorStop(0, col(shade(L.base, 0.82))); tg2.addColorStop(0.3, col(shade(L.base, 1.15))); tg2.addColorStop(0.7, col(shade(L.base, 1.0))); tg2.addColorStop(1, col(shade(L.base, 0.62)));
    ctx.fillStyle = tg2;
    ctx.beginPath(); ctx.moveTo(tx0, ty1); ctx.lineTo(tx0 + tw * 0.04, roofY); ctx.lineTo(tx1 - tw * 0.04, roofY); ctx.lineTo(tx1, ty1); ctx.closePath(); ctx.fill();
    const roof = ctx.createLinearGradient(0, ty0, 0, roofY);
    roof.addColorStop(0, col(shade(L.base, 1.15))); roof.addColorStop(1, col(shade(L.base, 1.42)));
    ctx.fillStyle = roof;
    ctx.beginPath(); ctx.moveTo(tx0 + tw * 0.04, roofY); ctx.lineTo(tx0 + tw * 0.22, ty0); ctx.lineTo(tx1 - tw * 0.22, ty0); ctx.lineTo(tx1 - tw * 0.04, roofY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = burnt ? "rgba(255,120,60,.2)" : "rgba(255,242,210,.85)";
    ctx.fillRect(tx0 + tw * 0.04, roofY - Math.max(0.3, 0.4 * s), tw * 0.92, Math.max(0.6, 1 * s));
    if (tw > 10) {
      // roof gear: the commander's cupola, a sight box, the loader's hatch
      ctx.fillStyle = col(shade(L.base, 0.55)); rr(ctx, tx1 - tw * 0.36, ty0 - th * 0.02, tw * 0.17, th * 0.26, 1 * s); ctx.fill();
      ctx.fillStyle = "rgba(140,200,255,.5)"; ctx.fillRect(tx1 - tw * 0.34, ty0 + th * 0.07, tw * 0.13, Math.max(0.5, th * 0.05));
      ctx.fillStyle = col(shade(L.base, 0.7)); ctx.beginPath(); ctx.ellipse(tx0 + tw * 0.34, ty0 + th * 0.17, tw * 0.07, th * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      // composite cheek blocks and smoke launchers each side of the mantlet
      ctx.strokeStyle = "rgba(14,16,10,.45)"; ctx.lineWidth = Math.max(0.5, 0.6 * s);
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 2; k++) { const bx = tcx + sx * tw * (0.24 + k * 0.13); ctx.strokeRect(bx - tw * 0.06, roofY + th * 0.1, tw * 0.12, th * 0.5); }
        for (let k = 0; k < 3; k++) { ctx.fillStyle = "#1C2016"; ctx.beginPath(); ctx.arc(tcx + sx * tw * (0.4 + k * 0.035), roofY + th * (0.08 + k * 0.05), Math.max(0.4, tw * 0.028), 0, Math.PI * 2); ctx.fill(); }
      }
      if (!burnt) { ctx.fillStyle = AR.hexA(L.camo, 0.55); ctx.beginPath(); ctx.ellipse(tx0 + tw * 0.2, roofY + th * 0.4, tw * 0.08, th * 0.14, 0.4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(tx0, ty1 - Math.max(0.6, th * 0.08), tw, Math.max(0.6, th * 0.08));
    // mantlet
    const mw = tw * 0.3, mh = (ty1 - roofY) * 0.95;
    const mg = ctx.createLinearGradient(0, ty1 - mh, 0, ty1);
    mg.addColorStop(0, col(shade(L.base, 1.05))); mg.addColorStop(1, col(shade(L.base, 0.5)));
    ctx.fillStyle = mg; rr(ctx, tcx - mw / 2, ty1 - mh, mw, mh, mw * 0.18); ctx.fill();
    // the gun, pointing at us: the tube widening towards its near end, the muzzle a dark bore in a lit ring
    const br0 = Math.max(0.8, tw * 0.06), br1 = Math.max(1.3, tw * 0.1);
    const by = ty1 - mh * 0.55 + rec * 0.3, len = th * 0.75 - rec;
    const bg = ctx.createLinearGradient(tcx - br1, 0, tcx + br1, 0);
    bg.addColorStop(0, col("#23261C")); bg.addColorStop(0.4, col(shade(L.base, 1.2))); bg.addColorStop(1, col("#1C1F17"));
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(tcx - br0, by); ctx.lineTo(tcx + br0, by); ctx.lineTo(tcx + br1, by + len); ctx.lineTo(tcx - br1, by + len); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col("#2A2E22"); ctx.beginPath(); ctx.ellipse(tcx, by + len, br1 * 1.35, br1 * 1.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,232,190,.5)"; ctx.lineWidth = Math.max(0.5, 0.6 * s);
    ctx.beginPath(); ctx.ellipse(tcx, by + len, br1 * 1.35, br1 * 1.05, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = "#030303"; ctx.beginPath(); ctx.ellipse(tcx, by + len + br1 * 0.08, br1 * 0.72, br1 * 0.56, 0, 0, Math.PI * 2); ctx.fill();
    if (burnt > 0) {
      // charred and burning
      const fl = 0.6 + 0.4 * Math.sin(t * 13 + o.laneX);
      const fg = ctx.createRadialGradient(r.cx, hy0, 0, r.cx, hy0, hw * 0.5);
      fg.addColorStop(0, `rgba(255,190,90,${0.8 * burnt * fl})`); fg.addColorStop(0.4, `rgba(255,110,40,${0.5 * burnt})`); fg.addColorStop(1, "rgba(255,80,30,0)");
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = fg; ctx.fillRect(hx0, ty0 - th, hw, hh + th * 2); ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();
    // ---- the weak spot on its own rectangle
    if (!burnt) I3.weak(ctx, r, !!o.open, t, o.aimed);
    // ---- hit points as pips over the turret (as today)
    if (!burnt && o.hpMax) {
      const n = o.hpMax, pw = Math.max(3, 7 * s), gap = Math.max(1, 1.6 * s), wTot = n * pw + (n - 1) * gap;
      const py = ty0 - Math.max(5, 9 * s);
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = "rgba(6,8,15,.7)"; ctx.fillRect(tcx - wTot / 2 + i * (pw + gap) - 0.5, py - 0.5, pw + 1, Math.max(2.5, 3.2 * s) + 1);
        ctx.fillStyle = i < o.hp ? "#FFB347" : "rgba(255,255,255,.18)";
        ctx.fillRect(tcx - wTot / 2 + i * (pw + gap), py, pw, Math.max(2.5, 3.2 * s));
      }
    }
    return r;
  };
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  I3.rr = rr;
  function mixHex(a, b, k) { const A = rgb(a), B = rgb(b); return `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * k)).join(",")})`; }

  /* The weak spot: exposed, a hot vent glowing through a grille, with gold corner brackets round its exact
     rectangle so the target reads at any distance; closed, an armoured shutter (a hit there is a hull hit). */
  I3.weak = function (ctx, r, open, t, aimed) {
    const [x0, y0, x1, y1] = r.weak, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (!open) {
      ctx.fillStyle = "rgba(24,26,20,.75)"; ctx.fillRect(x0 + w * 0.18, y0 + h * 0.18, w * 0.64, h * 0.64);
      ctx.strokeStyle = "rgba(255,230,190,.25)"; ctx.lineWidth = Math.max(0.5, w * 0.04);
      ctx.strokeRect(x0 + w * 0.18, y0 + h * 0.18, w * 0.64, h * 0.64);
      ctx.fillStyle = "rgba(255,230,190,.3)";
      for (const [a, b] of [[0.26, 0.26], [0.74, 0.26], [0.26, 0.74], [0.74, 0.74]]) { ctx.beginPath(); ctx.arc(x0 + w * a, y0 + h * b, Math.max(0.5, w * 0.035), 0, Math.PI * 2); ctx.fill(); }
      return;
    }
    const pulse = 0.75 + 0.25 * Math.sin(t * 8);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 1.1);
    bloom.addColorStop(0, `rgba(255,200,90,${0.7 * pulse})`); bloom.addColorStop(0.5, `rgba(255,120,30,${0.35 * pulse})`); bloom.addColorStop(1, "rgba(255,90,20,0)");
    ctx.fillStyle = bloom; ctx.beginPath(); ctx.arc(cx, cy, w * 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // the vent itself: a dark recess, the core white-hot, grille slats across it
    ctx.fillStyle = "#1A0C06"; ctx.fillRect(x0 + w * 0.14, y0 + h * 0.14, w * 0.72, h * 0.72);
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.42);
    core.addColorStop(0, "#FFFBE6"); core.addColorStop(0.35, "#FFD45A"); core.addColorStop(0.8, `rgba(255,120,30,${pulse})`); core.addColorStop(1, "rgba(255,90,20,.6)");
    ctx.fillStyle = core; ctx.fillRect(x0 + w * 0.16, y0 + h * 0.16, w * 0.68, h * 0.68);
    ctx.fillStyle = "rgba(40,18,8,.75)";
    const n = w > 14 ? 4 : 3;
    for (let i = 1; i < n; i++) ctx.fillRect(x0 + w * 0.16, y0 + h * 0.16 + (h * 0.68 * i) / n - Math.max(0.4, h * 0.03), w * 0.68, Math.max(0.8, h * 0.06));
    // gold brackets on the corners of the exact rectangle
    const k = Math.max(2, w * 0.28), lw = Math.max(1.2, Math.min(2.4, w * 0.08));
    ctx.strokeStyle = aimed ? "#FFFFFF" : `rgba(246,215,126,${0.75 + 0.25 * pulse})`; ctx.lineWidth = lw; ctx.lineCap = "square";
    ctx.shadowColor = "rgba(255,180,60,.9)"; ctx.shadowBlur = 6;
    for (const [ax, ay, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(ax, ay + sy * k); ctx.lineTo(ax, ay); ctx.lineTo(ax + sx * k, ay); ctx.stroke();
    }
    ctx.shadowBlur = 0;
  };

  /* A muzzle flash at the end of a tank's gun, with the blast ring and dust kicked off the road. k 0..1 */
  I3.muzzle = function (ctx, r, k, t) {
    if (k <= 0 || k >= 1) return;
    const s = r.s, mx = r.cx, my = r.turret[3] + r.th * 0.25;
    const a = 1 - k;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const R = (18 + k * 20) * s;
    const fg = ctx.createRadialGradient(mx, my, 0, mx, my, R);
    fg.addColorStop(0, `rgba(255,255,230,${a})`); fg.addColorStop(0.3, `rgba(255,200,90,${0.9 * a})`); fg.addColorStop(1, "rgba(255,110,30,0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2); ctx.fill();
    // the star of the flash
    ctx.fillStyle = `rgba(255,240,200,${a})`;
    for (let i = 0; i < 6; i++) {
      const an = i * Math.PI / 3 + 0.3, L = R * (i % 2 ? 0.9 : 1.4);
      ctx.beginPath(); ctx.moveTo(mx + Math.cos(an) * L, my + Math.sin(an) * L * 0.7);
      ctx.lineTo(mx + Math.cos(an + 0.2) * R * 0.2, my + Math.sin(an + 0.2) * R * 0.14); ctx.lineTo(mx + Math.cos(an - 0.2) * R * 0.2, my + Math.sin(an - 0.2) * R * 0.14); ctx.fill();
    }
    ctx.restore();
    // the shock ring and the dust blown off the road below the gun
    ctx.strokeStyle = `rgba(255,236,200,${0.6 * a})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(mx, my, (10 + k * 60) * s, (5 + k * 26) * s, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const an = (i / 9) * Math.PI, d = (12 + k * 52) * s;
      ctx.fillStyle = `rgba(214,174,126,${0.45 * a})`;
      ctx.beginPath(); ctx.arc(mx + Math.cos(an) * d * 1.4 - d * 0.0, r.g - 2 * s + Math.sin(an) * d * 0.15 - k * 6 * s, (5 + k * 14) * s, 0, Math.PI * 2); ctx.fill();
    }
  };

  /* A hit: the fireball, sparks and debris, then smoke. k 0..1 over about a second. */
  I3.impact = function (ctx, x, y, s, k, big) {
    if (k <= 0 || k >= 1) return;
    const a = 1 - k;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const R = (big ? 36 : 22) * s * (0.4 + k);
    const fg = ctx.createRadialGradient(x, y, 0, x, y, R);
    fg.addColorStop(0, `rgba(255,255,220,${a})`); fg.addColorStop(0.3, `rgba(255,190,80,${0.95 * a})`); fg.addColorStop(0.7, `rgba(255,90,30,${0.6 * a})`); fg.addColorStop(1, "rgba(200,40,10,0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    for (let i = 0; i < 14; i++) {
      const an = hash(i + 70) * Math.PI * 2, d = (10 + hash(i + 71) * 40) * s * k * (big ? 1.4 : 1);
      ctx.fillStyle = i % 3 ? `rgba(255,${180 + i * 4},90,${a})` : `rgba(40,30,24,${a})`;
      ctx.fillRect(x + Math.cos(an) * d, y + Math.sin(an) * d * 0.8 + k * k * 30 * s, Math.max(1, 2 * s), Math.max(1, 2 * s));
    }
    for (let j = 0; j < 6; j++) {
      const u = Math.max(0, k - 0.15), rr2 = (8 + u * 40 + j * 3) * s;
      ctx.fillStyle = `rgba(52,44,40,${0.4 * a})`;
      ctx.beginPath(); ctx.arc(x + Math.sin(j * 2) * 10 * s, y - u * 40 * s - j * 4 * s, rr2, 0, Math.PI * 2); ctx.fill();
    }
  };

  /* A shell in flight from the gun to (x, y), u 0..1: a hot tracer with a smoke thread. */
  I3.shell = function (ctx, from, to, u) {
    if (u <= 0 || u >= 1) return;
    const at = (q) => ({ X: AR.lerp(from.X, to.X, q), Y: AR.lerp(from.Y, to.Y, q) - Math.sin(q * Math.PI) * 18 });
    const a = at(u), b = at(Math.max(0, u - 0.18));
    ctx.save(); ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(220,210,200,.35)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(from.X, from.Y);
    for (let q = 0; q <= u; q += 0.05) { const c = at(q); ctx.lineTo(c.X, c.Y); } ctx.stroke();
    ctx.strokeStyle = "rgba(255,236,190,.95)"; ctx.lineWidth = 3.5 * (1 - u) + 1.4; ctx.shadowColor = "#FFD27A"; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(b.X, b.Y); ctx.lineTo(a.X, a.Y); ctx.stroke();
    ctx.restore();
  };

  /* A drone (today's 24 x 10 rectangle) crossing the sky, rotors blurring, a red light blinking. */
  I3.drone = function (ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "#2A2E36"; rr(ctx, -6, -3, 12, 6, 2); ctx.fill();
    ctx.fillStyle = "rgba(255,226,180,.5)"; ctx.fillRect(-5, -3, 10, 1);
    ctx.strokeStyle = "#1B1E24"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(12, -2); ctx.stroke();
    for (const sx of [-10, 10]) { ctx.fillStyle = "rgba(200,210,220,.35)"; ctx.beginPath(); ctx.ellipse(sx, -4, 5, 1.2 + Math.abs(Math.sin(t * 40)) * 0.4, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = Math.sin(t * 6) > 0 ? "#FF4D4D" : "#5A1A1A"; ctx.beginPath(); ctx.arc(0, 3.6, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  /* ---------------------------------------------------------------- our wall, the home tank's turret, the panel */
  I3.wall = function (ctx, v, t) {
    // the parapet face from the wall line to the panel: cast concrete, joints, chips, sandbags on the lip
    const fg = ctx.createLinearGradient(0, WALL, 0, PANEL);
    fg.addColorStop(0, "#5C5A62"); fg.addColorStop(0.2, "#3D3C44"); fg.addColorStop(1, "#24232A");
    ctx.fillStyle = fg; ctx.fillRect(v.x0, WALL, v.x1 - v.x0, PANEL - WALL);
    ctx.fillStyle = "rgba(0,0,0,.35)";
    for (let x = Math.floor(v.x0 / 64) * 64; x < v.x1; x += 64) ctx.fillRect(x, WALL + 3, 1.5, PANEL - WALL - 3);
    ctx.fillStyle = "rgba(255,214,160,.35)"; ctx.fillRect(v.x0, WALL, v.x1 - v.x0, 1.5);
    for (let i = 0; i < 18; i++) { const x = v.x0 + hash(i + 600) * (v.x1 - v.x0), y = WALL + 5 + hash(i + 601) * 18; ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(x, y, 3 + hash(i) * 4, 1.5); }
    // sandbags along the lip, either side of the gun
    for (let x = v.x0 - 8; x < v.x1 + 8; x += 26) {
      if (Math.abs(x + 13 - VPX) < 74) continue;
      const g = ctx.createLinearGradient(0, WALL - 12, 0, WALL + 2);
      g.addColorStop(0, "#C8AE84"); g.addColorStop(1, "#7E6A4E");
      ctx.fillStyle = g; rr(ctx, x, WALL - 11, 25, 13, 5); ctx.fill();
      ctx.strokeStyle = "rgba(60,46,30,.55)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 4, WALL - 4); ctx.lineTo(x + 21, WALL - 4); ctx.stroke();
    }
  };
  /* The home tank's turret on the wall, seen from behind: a cast turret with its bustle rack and hatches, a long
     barrel with a fume extractor and muzzle brake laid on the crosshair, recoiling and flashing when it fires. */
  I3.gun = function (ctx, aimX, aimY, t, recoil, flash) {
    const GX = VPX, GY0 = 660;
    const ang = Math.atan2(aimY - (GY0 - 40), aimX - GX);
    const rec = recoil * 10;
    // the turret ring's shadow on the wall
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(GX, 620, 74, 12, 0, 0, Math.PI * 2); ctx.fill();
    // the barrel first (it rises from the mantlet behind the turret's roof)
    ctx.save(); ctx.translate(GX, 600); ctx.rotate(ang + Math.PI / 2);
    const L = 112 - rec;
    const bg = ctx.createLinearGradient(-7, 0, 7, 0);
    bg.addColorStop(0, "#1B1D22"); bg.addColorStop(0.35, "#6E737E"); bg.addColorStop(0.55, "#9BA1AC"); bg.addColorStop(1, "#23262C");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-5.2, -L); ctx.lineTo(5.2, -L); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill();
    // the thermal sleeve's bands
    ctx.fillStyle = "rgba(10,10,12,.45)";
    for (let k = 1; k < 7; k++) ctx.fillRect(-7, -k * L / 7.5, 14, 1.4);
    // the fume extractor, a thicker band partway up
    ctx.fillStyle = bg; rr(ctx, -8.4, -L * 0.52, 16.8, 22, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,226,180,.3)"; ctx.fillRect(-8.4, -L * 0.52, 16.8, 1.2);
    // the muzzle brake: a block with baffles
    ctx.fillStyle = "#2A2D33"; rr(ctx, -7.5, -L - 13, 15, 14, 2); ctx.fill();
    ctx.fillStyle = "#101114"; ctx.fillRect(-7.5, -L - 9, 3, 6); ctx.fillRect(4.5, -L - 9, 3, 6);
    ctx.fillStyle = "rgba(255,226,180,.35)"; ctx.fillRect(-7.5, -L - 13, 15, 1);
    if (flash > 0) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const fg = ctx.createRadialGradient(0, -L - 22, 0, 0, -L - 22, 46 * flash);
      fg.addColorStop(0, `rgba(255,255,230,${flash})`); fg.addColorStop(0.35, `rgba(255,190,80,${flash * 0.9})`); fg.addColorStop(1, "rgba(255,100,30,0)");
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, -L - 22, 46 * flash, 0, Math.PI * 2); ctx.fill();
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 16 * flash, -L - 6, 16 * flash, 5 * flash, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
    // the turret: cast armour lit from the sun ahead (its front edge bright, its rear in shade)
    const TW = 138, top = 590 + recoil * 2;
    const tg = ctx.createLinearGradient(0, top, 0, 640);
    tg.addColorStop(0, "#7C8466"); tg.addColorStop(0.25, "#5C6449"); tg.addColorStop(1, "#2E3326");
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(GX - TW / 2, 640); ctx.lineTo(GX - TW / 2 + 6, top + 16); ctx.lineTo(GX - 42, top); ctx.lineTo(GX + 42, top); ctx.lineTo(GX + TW / 2 - 6, top + 16); ctx.lineTo(GX + TW / 2, 640); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,224,170,.7)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(GX - TW / 2 + 6, top + 16); ctx.lineTo(GX - 42, top); ctx.lineTo(GX + 42, top); ctx.lineTo(GX + TW / 2 - 6, top + 16); ctx.stroke();
    // the roof: weld seams, the commander's cupola with periscopes, the loader's hatch, an antenna mount
    ctx.strokeStyle = "rgba(20,24,16,.5)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(GX - 50, top + 14); ctx.lineTo(GX + 50, top + 14); ctx.stroke();
    const cup = (x, y, r) => {
      const cg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r);
      cg.addColorStop(0, "#8A9274"); cg.addColorStop(1, "#3A4030");
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(10,12,8,.6)"; ctx.stroke();
    };
    cup(GX + 34, top + 22, 15);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = "rgba(140,200,255,.55)"; ctx.fillRect(GX + 24 + k * 6, top + 14, 3.5, 2.5); }
    cup(GX - 34, top + 24, 12);
    ctx.fillStyle = "#2A2E22"; ctx.fillRect(GX - 40, top + 22, 12, 3);
    // a stub antenna base and a smoke-grenade rack each side of the front edge
    ctx.fillStyle = "#1A1C16"; ctx.fillRect(GX + 54, top + 6, 4, 6);
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { ctx.fillStyle = "#30362A"; ctx.beginPath(); ctx.arc(GX + sx * (52 + k * 4), top + 12 + k * 2, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "rgba(255,226,180,.35)"; ctx.fillRect(GX + sx * (52 + k * 4) - 1.5, top + 10 + k * 2, 3, 1); }
    // the bustle rack at the rear: mesh, stowed bags and jerry cans
    ctx.fillStyle = "#23271D"; ctx.fillRect(GX - 60, 628, 120, 12);
    ctx.strokeStyle = "rgba(160,170,130,.35)"; ctx.lineWidth = 1;
    for (let x = GX - 58; x < GX + 60; x += 6) { ctx.beginPath(); ctx.moveTo(x, 628); ctx.lineTo(x, 640); ctx.stroke(); }
    for (const [x, w, c] of [[GX - 54, 22, "#6E5E40"], [GX - 28, 16, "#5A6640"], [GX + 30, 14, "#7A3A2A"], [GX + 46, 12, "#7A3A2A"]]) {
      const g = ctx.createLinearGradient(0, 620, 0, 636); g.addColorStop(0, shade(c, 1.3)); g.addColorStop(1, shade(c, 0.7));
      ctx.fillStyle = g; rr(ctx, x, 620, w, 15, 3); ctx.fill();
    }
    // rivets and chips along the front edge, a numbered plate
    ctx.fillStyle = "rgba(20,22,16,.6)";
    for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.arc(GX - 40 + k * 10, top + 4, 1, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "rgba(255,240,210,.25)"; ctx.fillRect(GX - 8, top + 30, 16, 6);
  };

  /* The crosshair: today's ring and centre dot, gold when it sits on an open weak spot. */
  I3.crosshair = function (ctx, x, y, hot, t) {
    ctx.save();
    const c = hot ? "#F6D77E" : "#F2F4F8";
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 4;
    ctx.strokeStyle = c; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(x + dx * 11, y + dy * 11); ctx.lineTo(x + dx * 24, y + dy * 24); ctx.stroke(); }
    ctx.fillStyle = hot ? "#FFFFFF" : "#FF9A3D"; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    if (hot) { ctx.strokeStyle = "rgba(246,215,126,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 22 + Math.sin(t * 10) * 2, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  };
  I3.panel = function (ctx, v) {
    const g = ctx.createLinearGradient(0, PANEL, 0, v.y1);
    g.addColorStop(0, "#151D36"); g.addColorStop(1, "#0A0E1B");
    ctx.fillStyle = g; ctx.fillRect(v.x0, PANEL, v.x1 - v.x0, v.y1 - PANEL);
    ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fillRect(v.x0, PANEL, v.x1 - v.x0, 1);
  };
  I3.PANEL = PANEL; I3.WALL = WALL; I3.HY = HY;
})();

/* Iron Wall, round 4: round 3 exactly (today's lanes, horizon, projection, tanks and the fuller home turret), with
   two changes. The weak spot in play is a smaller, subtler mark on its own rectangle (a glowing ember slot with a
   thin warm outline of the exact rectangle, no bloom); round 3's bright version stays for the close-up panel. And the
   roadside is a ruined town: rows of shelled houses in depth on both sides, compound walls, side streets running off
   between the rows, and rubble, all outside the road (inner edge 232 px from the centre line, the road's half width
   being 192) and inside today's scenery band (BT_SCENERY's 224 to 640 px out, z 40 to 1240). */
(function () {
  "use strict";
  const I3 = AR.iron3;
  const I4 = (AR.iron4 = {});
  const VPX = 195, S = I3.S, GY = I3.GY;
  const H = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const R3_WEAK = I3.weak;
  I4.weakR3 = R3_WEAK;

  /* The in-play weak spot: exposed, a dark slot with an ember glow and two slats, a thin warm outline on the exact
     rectangle; closed, round 3's shutter. Aimed, the outline turns white. */
  I4.weak = function (ctx, r, open, t, aimed) {
    if (!open) return R3_WEAK(ctx, r, false, t, aimed);
    const [x0, y0, x1, y1] = r.weak, w = x1 - x0, h = y1 - y0;
    const pulse = 0.82 + 0.18 * Math.sin(t * 6);
    const ix = x0 + w * 0.22, iy = y0 + h * 0.22, iw = w * 0.56, ih = h * 0.56;
    ctx.fillStyle = "#1A0D07"; ctx.fillRect(ix - w * 0.04, iy - h * 0.04, iw + w * 0.08, ih + h * 0.08);
    const g = ctx.createLinearGradient(0, iy, 0, iy + ih);
    g.addColorStop(0, `rgba(255,170,70,${0.85 * pulse})`); g.addColorStop(1, `rgba(220,90,30,${0.9 * pulse})`);
    ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = "rgba(40,18,8,.8)";
    for (let i = 1; i < 3; i++) ctx.fillRect(ix, iy + (ih * i) / 3 - Math.max(0.3, ih * 0.05), iw, Math.max(0.6, ih * 0.1));
    ctx.strokeStyle = aimed ? "rgba(255,255,255,.95)" : `rgba(255,196,110,${0.55 + 0.2 * pulse})`;
    ctx.lineWidth = Math.max(0.6, Math.min(1.3, w * 0.05));
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  };
  /* Play draws with the subtle mark; the close-up panel with round 3's. */
  I4.subtle = function (on) { I3.weak = on ? I4.weak : R3_WEAK; };

  /* ---------------------------------------------------------------- the ruined town */
  // side streets: side, z centre, half width in z
  const STREETS = [[-1, 205, 26], [-1, 520, 30], [-1, 930, 34], [1, 360, 26], [1, 700, 30], [1, 1110, 34]];
  const inStreet = (side, z, pad) => STREETS.some(([sd, zc, hw]) => sd === side && Math.abs(z - zc) < hw + pad);
  const P = (side, out, z) => { const s = S(z); return { x: VPX + side * out * s, y: GY(s), s }; };

  /* The streets: packed dirt running off the road between the rows, kerbs, tyre ruts, rubble across them. */
  I4.streets = function (ctx, v) {
    for (const [side, zc, hw] of STREETS) {
      const a = P(side, 196, zc - hw), b = P(side, 700, zc - hw), c = P(side, 700, zc + hw), d = P(side, 196, zc + hw);
      const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      g.addColorStop(0, "#8E7864"); g.addColorStop(1, "#A88E72");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(70,54,42,.55)"; ctx.lineWidth = Math.max(0.5, 1.4 * a.s);
      for (const f of [0.35, 0.65]) {
        const p1 = P(side, 200, zc - hw + 2 * hw * f), p2 = P(side, 700, zc - hw + 2 * hw * f);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,226,180,.45)"; ctx.lineWidth = Math.max(0.5, 1.2 * a.s);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.moveTo(d.x, d.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    }
  };

  // houses: side, inner out, outer out, z0 (front), z1 (back), storeys, tone, roof kind
  const TONES = [["#A48C74", "#7A6552"], ["#958070", "#6C5A4C"], ["#AE9476", "#806A54"], ["#8E8478", "#66605A"], ["#A07E66", "#74584A"]];
  const ROOFS = ["#6A3A2A", "#5A4A40", "#7A4A32", "#4E4440"];
  const HOUSES = [];
  (function build() {
    let n = 0;
    for (const side of [-1, 1]) {
      for (const [o0, o1, step] of [[232, 300, 62], [344, 420, 74], [470, 560, 88], [590, 660, 104]]) {
        for (let z = 48 + (side > 0 ? 24 : 0) + o0 * 0.05; z < 1250; z += step * (0.85 + H(n) * 0.3)) {
          n++;
          const depth = 30 + H(n + 3) * 24;
          if (inStreet(side, z, 8) || inStreet(side, z + depth, 8)) continue;
          if (H(n + 7) < 0.08) continue; // a gap: a flattened lot
          HOUSES.push({ side, o0: o0 + H(n + 1) * 12, o1: o1 - H(n + 2) * 10, z0: z, z1: z + depth, st: 1 + (H(n + 4) < 0.45 ? 1 : 0) + (o0 > 400 && H(n + 5) < 0.3 ? 1 : 0),
            tone: TONES[Math.floor(H(n + 6) * TONES.length)], roof: H(n + 8) < 0.55 ? "gable" : "flat", broken: H(n + 9), id: n });
        }
      }
    }
  })();
  I4.HOUSES = HOUSES;

  function quad(ctx, a, b, c, d) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
  const up = (p, hgt) => ({ x: p.x, y: p.y - hgt * p.s, s: p.s });

  /* A shelled house in depth: the road-facing side wall, the front, a gable or flat roof broken open, empty
     windows (a fire in a few), a shell hole, scorch, rubble spilling out. Sun from the left. */
  function house(ctx, b, t) {
    const { side, o0, o1, z0, z1, st, tone, roof, broken, id } = b;
    const hgt = 22 + st * 20;
    const fi = P(side, o0, z0), fo = P(side, o1, z0), bi = P(side, o0, z1);
    const fiT = up(fi, hgt), foT = up(fo, hgt * (0.9 - broken * 0.35)), biT = up(bi, hgt);
    // shadow on the ground
    ctx.fillStyle = "rgba(60,34,20,.28)"; quad(ctx, fi, fo, P(side, o1 + 14, z1), P(side, o0 + 14, z1));
    // the road-facing side wall: lit on the right-hand side of the road (it faces the sun), shaded on the left
    const lit = side > 0;
    ctx.fillStyle = lit ? tone[0] : tone[1]; quad(ctx, fi, bi, biT, fiT);
    ctx.fillStyle = lit ? "rgba(255,220,170,.12)" : "rgba(30,20,14,.22)"; quad(ctx, fi, bi, biT, fiT);
    // side windows
    for (let k = 0; k < st; k++) for (const u of [0.3, 0.7]) {
      const zz = z0 + (z1 - z0) * u, p = P(side, o0, zz), hh = hgt * (k + 0.45) / (st + 0.3);
      const ww = 7 * p.s, wh = 8 * p.s;
      ctx.fillStyle = "#24190F"; ctx.fillRect(p.x - ww / 2, p.y - hh * p.s - wh, ww, wh);
    }
    // the front face, sun-warmed
    const fg = ctx.createLinearGradient(fiT.x, fiT.y, fo.x, fo.y);
    fg.addColorStop(0, tone[0]); fg.addColorStop(1, tone[1]);
    ctx.fillStyle = fg;
    const cut = (broken > 0.5);
    ctx.beginPath(); ctx.moveTo(fi.x, fi.y); ctx.lineTo(fiT.x, fiT.y);
    if (cut) { const mx = (fiT.x + foT.x) / 2; ctx.lineTo(mx - (fo.x - fi.x) * 0.08, fiT.y + hgt * fi.s * 0.25); ctx.lineTo(mx + (fo.x - fi.x) * 0.1, fiT.y + hgt * fi.s * 0.08); }
    ctx.lineTo(foT.x, foT.y); ctx.lineTo(fo.x, fo.y); ctx.closePath(); ctx.fill();
    const fw = fo.x - fi.x;
    // floors, windows, a door
    ctx.save(); ctx.beginPath(); ctx.moveTo(fi.x, fi.y); ctx.lineTo(fiT.x, fiT.y); ctx.lineTo(foT.x, foT.y); ctx.lineTo(fo.x, fo.y); ctx.closePath(); ctx.clip();
    for (let k = 0; k < st; k++) {
      const yy = fi.y - (hgt * (k + 0.55) / (st + 0.3)) * fi.s;
      for (const u of [0.22, 0.62]) {
        const wx = fi.x + fw * u, ww = Math.abs(fw) * 0.16, wh = 9 * fi.s;
        ctx.fillStyle = "#1E150F"; ctx.fillRect(Math.min(wx, wx + (fw < 0 ? -ww : 0)), yy - wh, ww, wh);
        if ((id + k) % 7 === 0 && u > 0.5) { const fl = 0.6 + 0.4 * Math.sin(t * 9 + id); ctx.fillStyle = `rgba(255,140,50,${0.55 * fl})`; ctx.fillRect(Math.min(wx, wx + (fw < 0 ? -ww : 0)) + ww * 0.1, yy - wh * 0.6, ww * 0.8, wh * 0.6); }
        ctx.fillStyle = "rgba(255,220,170,.3)"; ctx.fillRect(Math.min(wx, wx + (fw < 0 ? -ww : 0)) - 0.4, yy, ww + 0.8, Math.max(0.5, fi.s));
      }
    }
    // the shell hole and scorch running up from it
    const hx = fi.x + fw * (0.3 + (id % 4) * 0.12), hy = fi.y - hgt * fi.s * (0.35 + (id % 3) * 0.12);
    if (id % 3 === 0) {
      const hr = Math.abs(fw) * 0.08;
      ctx.fillStyle = "#20160F"; ctx.beginPath();
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, rr = hr * (0.6 + H(id + k) * 0.6); ctx.lineTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr * 0.8); }
      ctx.closePath(); ctx.fill();
    }
    const sg = ctx.createLinearGradient(0, hy, 0, hy - hgt * fi.s * 0.6);
    sg.addColorStop(0, "rgba(24,16,12,.45)"); sg.addColorStop(1, "rgba(24,16,12,0)");
    ctx.fillStyle = sg; ctx.fillRect(hx - Math.abs(fw) * 0.14, hy - hgt * fi.s * 0.6, Math.abs(fw) * 0.28, hgt * fi.s * 0.6);
    ctx.restore();
    // the roof
    if (roof === "gable") {
      const pk = up(P(side, (o0 + o1) / 2, z0), hgt + 14), pkB = up(P(side, (o0 + o1) / 2, z1), hgt + 14);
      // the roof plane over the road-facing side, broken open by a hit
      ctx.fillStyle = ROOFS[id % 4]; quad(ctx, fiT, biT, pkB, pk);
      if (broken > 0.35) {
        ctx.fillStyle = "#2A1C14";
        const m1 = { x: (fiT.x + pkB.x) / 2, y: (fiT.y + pkB.y) / 2 };
        ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m1.x + (biT.x - fiT.x) * 0.3, m1.y + (biT.y - fiT.y) * 0.3 + 2 * fi.s); ctx.lineTo(m1.x + (pk.x - fiT.x) * 0.25, m1.y + 3 * fi.s); ctx.closePath(); ctx.fill();
        // rafters across the hole
        ctx.strokeStyle = "rgba(70,40,28,.9)"; ctx.lineWidth = Math.max(0.4, 0.8 * fi.s);
        for (let k = 0; k < 3; k++) { const u = 0.3 + k * 0.15; ctx.beginPath(); ctx.moveTo(fiT.x + (biT.x - fiT.x) * u, fiT.y + (biT.y - fiT.y) * u); ctx.lineTo(pk.x + (pkB.x - pk.x) * u, pk.y + (pkB.y - pk.y) * u); ctx.stroke(); }
      }
      // the gable end over the front
      ctx.fillStyle = tone[1]; ctx.beginPath(); ctx.moveTo(fiT.x, fiT.y); ctx.lineTo(pk.x, pk.y); ctx.lineTo(up(fo, hgt).x, up(fo, hgt).y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,214,160,.5)"; ctx.lineWidth = Math.max(0.5, 0.9 * fi.s);
      ctx.beginPath(); ctx.moveTo(fiT.x, fiT.y); ctx.lineTo(pk.x, pk.y); ctx.stroke();
    } else {
      // a flat roof's parapet, its edge broken, rebar out of it
      ctx.fillStyle = tone[1]; quad(ctx, fiT, biT, up(biT, 3), up(fiT, 3));
      ctx.strokeStyle = "rgba(70,40,30,.85)"; ctx.lineWidth = Math.max(0.4, 0.7 * fi.s);
      for (let k = 0; k < 3; k++) { const x = foT.x - fw * (0.1 + k * 0.08); ctx.beginPath(); ctx.moveTo(x, foT.y); ctx.lineTo(x + 2 * fi.s, foT.y - 5 * fi.s); ctx.stroke(); }
      ctx.strokeStyle = "rgba(255,214,160,.5)"; ctx.lineWidth = Math.max(0.5, 0.9 * fi.s);
      ctx.beginPath(); ctx.moveTo(fiT.x, fiT.y); ctx.lineTo(foT.x, foT.y); ctx.stroke();
    }
    // rubble spilling from the front toward the road
    for (let k = 0; k < 5; k++) {
      const rp = P(side, o0 - 4 + H(id + k) * (o1 - o0) * 0.8, z0 - 3 - H(id + k + 9) * 6);
      ctx.fillStyle = k % 2 ? "#7C6656" : "#5E4D42";
      ctx.beginPath(); ctx.ellipse(rp.x, rp.y, (3 + H(id + k + 2) * 4) * rp.s, (1.6 + H(id + k + 3) * 2) * rp.s, 0, Math.PI, 0); ctx.fill();
    }
    // smoke from the burning ones
    if (id % 7 === 0) I3.smoke(ctx, (fiT.x + foT.x) / 2, Math.min(fiT.y, foT.y), fi.s, t + id * 0.13, 0.4);
  }

  /* Compound walls along the front row and rubble heaps at the street corners. */
  function compoundWall(ctx, side, z0, z1, t, id) {
    const a = P(side, 226, z0), b = P(side, 226, z1);
    const h = 9;
    ctx.fillStyle = side > 0 ? "#B49478" : "#8C735E";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    const n = 6;
    for (let k = n; k >= 0; k--) { const p = P(side, 226, z0 + (z1 - z0) * k / n); const hh = h * (k % 3 === 1 && (id + k) % 2 ? 0.35 : 1); ctx.lineTo(p.x, p.y - hh * p.s); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,226,180,.4)"; ctx.lineWidth = Math.max(0.4, 0.8 * a.s);
    ctx.beginPath(); ctx.moveTo(a.x, a.y - h * a.s); ctx.lineTo(b.x, b.y - h * b.s); ctx.stroke();
  }
  function heap(ctx, side, out, z) {
    const p = P(side, out, z), s = p.s;
    ctx.fillStyle = "rgba(60,36,20,.3)"; ctx.beginPath(); ctx.ellipse(p.x + 4 * s, p.y + 0.5, 20 * s, 3 * s, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(0, p.y - 12 * s, 0, p.y);
    g.addColorStop(0, "#B09078"); g.addColorStop(1, "#6E5848");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(p.x - 18 * s, p.y); ctx.quadraticCurveTo(p.x - 6 * s, p.y - 14 * s, p.x + 2 * s, p.y - 11 * s); ctx.quadraticCurveTo(p.x + 12 * s, p.y - 8 * s, p.x + 18 * s, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#4E3E34";
    for (let k = 0; k < 4; k++) ctx.fillRect(p.x + (-10 + k * 6) * s, p.y - (4 + (k % 2) * 4) * s, 4 * s, 2.4 * s);
    ctx.strokeStyle = "rgba(70,40,30,.85)"; ctx.lineWidth = Math.max(0.4, 0.7 * s);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 10 * s); ctx.lineTo(p.x + 5 * s, p.y - 17 * s); ctx.stroke();
  }

  /* Every piece of the town as a depth-sorted item (merged with round 3's scenery and the tanks). */
  I4.townItems = function (v, t) {
    const items = [];
    for (const b of HOUSES) {
      const p = P(b.side, b.o0, b.z0);
      if (p.x < v.x0 - 200 * p.s || p.x > v.x1 + 200 * p.s) continue;
      items.push({ z: (b.z0 + b.z1) / 2, f: (ctx) => house(ctx, b, t) });
    }
    let id = 0;
    for (const side of [-1, 1]) for (let z = 40; z < 1240; z += 90) {
      id++;
      if (inStreet(side, z, 6) || inStreet(side, z + 50, 6) || H(id + 40) < 0.3) continue;
      const zz = z, ii = id;
      items.push({ z: zz + 24, f: (ctx) => compoundWall(ctx, side, zz, zz + 50, t, ii) });
    }
    for (const [side, zc, hw] of STREETS) for (const dz of [-hw - 6, hw + 6]) {
      const zz = zc + dz;
      items.push({ z: zz, f: (ctx) => heap(ctx, side, 238, zz) });
    }
    return items;
  };
})();

/* Iron Wall, round 5: round 4's ruined town carried on up both sides of the road most of the way to the horizon, so
   the middle distance reads as town, not empty sand. The far blocks continue round 4's rows off the road (their
   nearest wall at least 232 px from the centre line, as today's scenery band), growing a little in plot size with
   distance so the rows keep their rhythm, while drawing smaller and smaller towards the horizon. They are added to
   round 4's house list, so round 4's house drawing, sorting and town items do the rest. Display only. */
(function () {
  "use strict";
  const I3 = AR.iron3, I4 = AR.iron4;
  const S = I3.S, VPX = 195;
  const H = (i) => { const x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
  const near = I4.HOUSES.slice();
  const tones = near.map((b) => b.tone);
  const Z0 = 1250, Z1 = 9000;
  // aerial haze: far blocks fade towards the dust-lit sand colour, so the town recedes instead of turning to noise
  const mix = (a, b, k) => "#" + [0, 2, 4].map((i) => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - k) + parseInt(b.slice(1 + i, 3 + i), 16) * k).toString(16).padStart(2, "0")).join("");
  const SAND = "#C9A47F";
  let n = 5000;
  for (const side of [-1, 1]) {
    for (let z = Z0 + (side > 0 ? 40 : 0); z < Z1;) {
      const f = Math.pow(z / 1100, 0.75); // plot scale: a bit bigger with distance, so the rows don't turn to noise
      const maxOut = VPX / S(z) + 40; // as far out as the screen's edge shows at this depth
      let o = 232 + H(n) * 14 * f;
      const depth = (32 + H(n + 1) * 22) * f;
      while (o < maxOut) {
        n++;
        const w = (58 + H(n + 2) * 22) * f;
        if (H(n + 3) > 0.07) {
          HOUSE(side, o, o + w, z + H(n + 4) * 8 * f, depth, n);
        }
        o += w + (10 + H(n + 5) * 14) * f;
      }
      z += (depth + (14 + H(n + 6) * 26) * f);
    }
  }
  function HOUSE(side, o0, o1, z0, depth, id) {
    const f = Math.pow(z0 / 1100, 0.75);
    const hz = Math.min(0.62, Math.pow((z0 - Z0) / (Z1 - Z0), 0.7) * 0.62);
    const base = tones[Math.floor(H(id + 8) * tones.length)];
    I4.HOUSES.push({ side, o0, o1, z0, z1: z0 + depth, st: Math.min(5, Math.round((1 + (H(id + 7) < 0.45 ? 1 : 0)) * f)),
      tone: [mix(base[0], SAND, hz), mix(base[1], SAND, hz * 0.9)], roof: H(id + 9) < 0.55 ? "gable" : "flat", broken: H(id + 10), id });
  }
  AR.iron5 = { farCount: I4.HOUSES.length - near.length };
})();

/* Round 4's finishes for Iron Wall and Roofbound, drawn in their round-4 art: Iron Wall on the desert road through the
   ruined town, with the subtle weak-spot mark and round 3's home turret; Roofbound in round 3's cave with round 4's
   close camera. Each plays its moment from 0 to MOMENT seconds; the page then dims and shows RUN BANKED. */
(function () {
  "use strict";
  
  const FX = (AR.fin4 = {});
  FX.MOMENT = 4.4;
  FX.PERIOD = 7.6;

  function burst(ctx, X, Y, k, n, spread, col, seed, grav) {
    if (k <= 0 || k >= 1) return;
    const r = AR.rng(seed || 3);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, sp = spread * (0.35 + r() * 0.65);
      const x = X + Math.cos(a) * sp * k, y = Y + Math.sin(a) * sp * k + (grav == null ? 60 : grav) * k * k;
      ctx.fillStyle = col.replace("A", String((1 - k) * (0.6 + r() * 0.4)));
      const z = 1.5 + r() * 2; ctx.fillRect(x, y, z, z);
    }
  }

  /* ---------------- Iron Wall ---------------- */
  // the field: sky, ranges, road, the ruined town and the tanks, in world units (390 wide); returns each tank's rects
  function ironField(ctx, v, t, tanks) {
    const I = AR.iron3, I4 = AR.iron4;
    I.sky(ctx, v, t);
    I.ranges(ctx, v);
    I.ground(ctx, v, I.LANES3, t);
    I4.streets(ctx, v);
    const items = I.sceneryItems(v, t).concat(I4.townItems(v, t));
    const rects = [];
    tanks.forEach((k, i) => items.push({ z: k.z, f: (c) => {
      const r0 = I.rects(k.kind, k.laneX, k.z, 240);
      if (k.moving) I.dust(c, r0, t + i * 0.3, 1);
      rects[i] = I.tank(c, Object.assign({ weakPct: 240, t, hpMax: [1, 2, 4][k.kind] }, k));
      if (k.burn > 0) I.smoke(c, r0.cx, r0.turret[1], r0.s * 1.4, t * 1.4 + i, 0.85 * Math.min(1, k.burn * 2), true);
    } }));
    items.sort((a, b) => b.z - a.z).forEach((o) => o.f(ctx));
    return rects;
  }
  const wc = (r) => ({ X: (r.weak[0] + r.weak[2]) / 2, Y: (r.weak[1] + r.weak[3]) / 2 });

  /* `near` (the build, Joe's review round 2 of #762, 19 Dec 2026): the near wall, the gun and the panel as the play view
     draws them (bastionRev 7's brick wall to the bottom, the gun mounted at the bottom), so the finish matches play. */
  FX.iron = function (p, t, win, near) {
    const I = AR.iron3, I4 = AR.iron4, ctx = p.ctx, v = I.view(p.W, p.H);
    const wall = near ? near.wall : I.wall, gun = near ? near.gun : I.gun, panel = near ? near.panel : I.panel;
    I4.subtle(true);
    ctx.save();
    if (win) {
      // the last tank, a heavy, comes up the middle lane with its vent open; one shell into it, it burns, the smoke clears
      const FIRE = 0.75, FLY = 0.4, HIT = FIRE + FLY;
      ctx.translate(v.ox, 0); ctx.scale(v.sc, v.sc);
      const tanks = [
        { kind: 1, laneX: -128, z: 760, hp: 0, burn: 1 },
        { kind: 0, laneX: 128, z: 560, hp: 0, burn: 1 },
        { kind: 2, laneX: 0, z: 190 - 30 * Math.min(t, HIT), open: t < HIT, hp: t < HIT ? 1 : 0, burn: AR.seg(t, HIT, HIT + 0.6), moving: t < HIT },
      ];
      const rects = ironField(ctx, v, t, tanks);
      const r = rects[2], T = wc(r);
      const start = { X: 270, Y: 360 };
      const aim = t < 0.6 ? { X: AR.lerp(start.X, T.X, AR.ease(t / 0.6)), Y: AR.lerp(start.Y, T.Y, AR.ease(t / 0.6)) } : T;
      const ang = Math.atan2(aim.Y - 620, aim.X - 195);
      const muzzle = near ? near.muzzle(aim.X, aim.Y) : { X: 195 + Math.cos(ang) * 124, Y: 600 + Math.sin(ang) * 124 };
      I.shell(ctx, muzzle, T, (t - FIRE) / FLY);
      I.impact(ctx, T.X, T.Y, r.s * 2.2, (t - HIT) / 1.3, true);
      burst(ctx, T.X, T.Y, AR.seg(t, HIT, HIT + 1.4), 30, 90, "rgba(255,190,90,A)", 5, 50);
      // the battle smoke over the whole field thins and clears, the sun coming through
      const haze = 1 - AR.seg(t, 1.3, 3.9);
      if (haze > 0) {
        for (let i = 0; i < 7; i++) I.smoke(ctx, v.x0 + (v.x1 - v.x0) * (i + 0.5) / 7, 330 + (i % 2) * 40, 1.4, t * 0.6 + i * 0.37, 0.6 * haze, false);
        ctx.fillStyle = `rgba(150,128,104,${0.32 * haze})`; ctx.fillRect(v.x0, 0, v.x1 - v.x0, I.WALL);
      }
      const sun = AR.seg(t, 2.2, 4.0);
      if (sun > 0) {
        const g = ctx.createRadialGradient(195, I.HY - 10, 0, 195, I.HY - 10, 300);
        g.addColorStop(0, `rgba(255,226,160,${0.35 * sun})`); g.addColorStop(1, "rgba(255,226,160,0)");
        ctx.fillStyle = g; ctx.fillRect(v.x0, 0, v.x1 - v.x0, I.WALL);
      }
      wall(ctx, v, t);
      const recoil = t > FIRE && t < FIRE + 0.3 ? 1 - (t - FIRE) / 0.3 : 0;
      gun(ctx, aim.X, aim.Y, t, recoil, recoil > 0.5 ? (recoil - 0.5) * 2 : 0);
      panel(ctx, v);
      I.crosshair(ctx, aim.X, aim.Y, t > 0.55 && t < HIT, t);
      AR.pop(ctx, "WEAK SPOT ×2", T.X + 78, T.Y - 24, AR.seg(t, HIT, HIT + 1.2), { size: 14 });
      AR.pop(ctx, "WAVE 5 CLEARED", 195, r.turret[1] - 46, AR.seg(t, 2.1, 4.3), { size: 15 });
      ctx.restore();
      I4.subtle(false);
      AR.obj(p, "tank", r.hw * v.sc);
      return;
    }
    // loss: the heavy fires from the right lane, its round strikes the parapet, the wall cracks and the view shakes
    const FIRE = 0.55, STRIKE = 0.85;
    const sh = AR.seg(t, STRIKE, STRIKE + 1.1);
    if (sh > 0 && sh < 1) ctx.translate(Math.sin(t * 95) * 7 * (1 - sh), Math.cos(t * 77) * 5 * (1 - sh));
    ctx.translate(v.ox, 0); ctx.scale(v.sc, v.sc);
    const tanks = [
      { kind: 0, laneX: -128, z: 520 - 50 * t, open: (t % 1.5) < 1.2, hp: 1, moving: true },
      { kind: 1, laneX: 0, z: 760 - 40 * t, open: false, hp: 2, moving: true },
      { kind: 2, laneX: 128, z: 170 - 30 * Math.min(t, FIRE), open: false, hp: 3, moving: t < FIRE, recoil: t > FIRE ? Math.max(0, 1 - (t - FIRE) / 0.5) : 0 },
    ];
    const rects = ironField(ctx, v, t, tanks);
    const r = rects[2];
    I.muzzle(ctx, r, AR.seg(t, FIRE, FIRE + 0.8), t);
    const ox = 250, oy = I.WALL + 6;
    const es = AR.seg(t, FIRE, STRIKE);
    if (es > 0 && es < 1) {
      const m = { X: r.cx, Y: r.turret[3] + r.th * 0.5 };
      ctx.save(); ctx.strokeStyle = "rgba(255,220,150,.95)"; ctx.lineWidth = 3; ctx.shadowColor = "#FFD27A"; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(AR.lerp(m.X, ox, es * 0.7), AR.lerp(m.Y, oy, es * 0.7)); ctx.lineTo(AR.lerp(m.X, ox, es), AR.lerp(m.Y, oy, es)); ctx.stroke(); ctx.restore();
    }
    wall(ctx, v, t);
    const aimX = 210, aimY = 380;
    gun(ctx, aimX + Math.sin(t * 2) * 4, aimY, t, 0, 0);
    panel(ctx, v);
    if (t > STRIKE) {
      // cracks run out from the strike along and down the parapet, and up through the sandbags
      const k = AR.easeOut(AR.seg(t, STRIKE, STRIKE + 0.9));
      const rnd = AR.rng(13);
      ctx.save(); ctx.lineCap = "round";
      for (let i = 0; i < 11; i++) {
        let x = ox, y = oy, a = (i % 2 ? 0 : Math.PI) + (rnd() - 0.5) * 0.9;
        const len = (90 + rnd() * 140) * k;
        const pts = [[x, y]];
        for (let s = 0; s < 7; s++) { a += (rnd() - 0.5) * 0.8; x += Math.cos(a) * len / 7; y = Math.min(I.PANEL - 2, Math.max(I.WALL - 10, y + Math.sin(a) * len / 14)); pts.push([x, y]); }
        ctx.strokeStyle = "#16120F"; ctx.lineWidth = 2.6 - i * 0.15;
        ctx.beginPath(); pts.forEach(([px, py], n) => n ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke();
        ctx.strokeStyle = "rgba(255,220,180,.28)"; ctx.lineWidth = 0.8; ctx.stroke();
      }
      // the crater in the parapet's face
      ctx.fillStyle = "#1B1714"; ctx.beginPath(); ctx.ellipse(ox, oy + 4, 18 * k, 9 * k, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      I.impact(ctx, ox, oy, 1.3, AR.seg(t, STRIKE, STRIKE + 1.4), true);
      burst(ctx, ox, oy, AR.seg(t, STRIKE, STRIKE + 1.6), 30, 150, "rgba(170,150,126,A)", 7, 220);
      I.smoke(ctx, ox, oy, 1.2, t, 0.7 * (1 - AR.seg(t, STRIKE + 1, STRIKE + 3)), false);
    }
    I.crosshair(ctx, aimX + Math.sin(t * 2) * 4, aimY, false, t);
    AR.pop(ctx, "WALL BREACHED", 250, I.WALL - 48, AR.seg(t, STRIKE + 0.2, STRIKE + 2.4), { size: 15, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    ctx.restore();
    if (t > STRIKE) {
      const red = (1 - AR.seg(t, STRIKE + 0.2, STRIKE + 2.8)) * 0.5;
      const vg = ctx.createRadialGradient(p.W / 2, p.H / 2, p.W * 0.3, p.W / 2, p.H / 2, p.H * 0.7);
      vg.addColorStop(0, "rgba(255,40,40,0)"); vg.addColorStop(1, `rgba(200,20,20,${red})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, p.W, p.H);
    }
    I4.subtle(false);
    AR.obj(p, "tank", r.hw * v.sc);
  };

  
})();

export const ironBrushes = AR;
