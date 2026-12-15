// Canvas brushes from the signed Action gallery (a62526873). The module owns
// its palette and sprite caches. No gallery clock, DOM overlays or global state.
const AR = {};
  AR.text = function (ctx, s, x, y, size, o) {
    o = o || {};
    ctx.save();
    const w = o.weight || 800;
    const st = o.stretch || "normal";
    ctx.font = `${w} ${size}px Archivo, system-ui, sans-serif`;
    if ("fontStretch" in ctx) ctx.fontStretch = st === "wide" ? "expanded" : "normal";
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
  /* Seeded random so every frame and both phone sizes draw the same world. */
  AR.rng = function (seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  };
  AR.hexA = function (hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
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
/* Captain Joulz for the mockups: the approved figure (public/art/captain-joulz-*.svg) as a jointed canvas drawing.
   Navy suit with gold outlines, the chest bolt, gold gloves and boots, the gold cape, a navy helmet with the cyan visor.
   Units: 1 = soles to the top of the helmet. Angles are from straight down, positive forward. */
(function () {
  "use strict";

  const C = {
    suit: "#141C36", suit2: "#0C1124", line: "#E2C07A", glove: "#F0D38A", glove2: "#B48A45",
    visor: "#22E4FF", helm: "#0E1426", cape: "#D8B25F", cape2: "#8E6D2E",
  };
  AR.CAP = C;
  const L = { thigh: 0.235, shin: 0.235, up: 0.17, fore: 0.16, torso: 0.3, neck: 0.13 };

  function limb(x, y, a1, l1, a2, l2) {
    const ex = x + Math.sin(a1) * l1, ey = y + Math.cos(a1) * l1;
    const b = a1 + a2;
    return [ex, ey, ex + Math.sin(b) * l2, ey + Math.cos(b) * l2];
  }
  /* Named poses; run and climb take a phase. */
  AR.pose = function (name, ph) {
    ph = ph || 0;
    const s = Math.sin(ph), c = Math.cos(ph);
    switch (name) {
      case "run": return { lean: 0.22, a1: -0.9 * s, b1: -1.3, a2: 0.9 * s, b2: -1.3, l1: 0.75 * s + 0.1, k1: 0.15 + 0.9 * Math.max(0, -s), l2: -0.75 * s + 0.1, k2: 0.15 + 0.9 * Math.max(0, s) };
      case "jump": return { lean: 0.1, a1: -2.6, b1: 0.3, a2: 1.1, b2: -0.6, l1: 0.9, k1: 1.3, l2: -0.3, k2: 0.7 };
      case "tuck": return { lean: 0.3, a1: 0.9, b1: -1.6, a2: 0.6, b2: -1.4, l1: 1.5, k1: 2.3, l2: 1.3, k2: 2.2 };
      case "hang": return { lean: -0.05 + 0.1 * s, a1: Math.PI - 0.12, b1: 0.05, a2: Math.PI + 0.12, b2: -0.05, l1: 0.25 + 0.25 * s, k1: 0.5, l2: -0.05 + 0.2 * s, k2: 0.35 };
      case "hang1": return { lean: 0.05, a1: Math.PI - 0.05, b1: 0, a2: 1.4, b2: -0.8, l1: 0.5, k1: 0.9, l2: 0.1, k2: 0.4 };
      case "cling": return { lean: -0.05, a1: 2.6, b1: 0.4, a2: 0.7, b2: -1.9, l1: 0.9, k1: 1.6, l2: 0.4, k2: 1.2 };
      case "climb": return { lean: -0.05, a1: Math.PI - 0.35 + 0.45 * s, b1: 0.35 - 0.3 * s, a2: Math.PI - 0.35 - 0.45 * s, b2: 0.35 + 0.3 * s, l1: 0.7 + 0.45 * s, k1: 1.3 + 0.5 * s, l2: 0.7 - 0.45 * s, k2: 1.3 - 0.5 * s };
      case "slide": return { lean: -0.12, a1: 2.85, b1: 0.15, a2: 2.55, b2: 0.3, l1: 0.55, k1: 1.1, l2: 0.2, k2: 0.6 };
      case "fall": return { lean: -0.3 + 0.2 * s, a1: 2.4 + 0.5 * s, b1: 0.6, a2: -2.2 + 0.5 * c, b2: -0.6, l1: 0.6 + 0.4 * c, k1: 0.9, l2: -0.5 + 0.4 * s, k2: 0.6 };
      case "win": return { lean: 0, a1: Math.PI - 0.55, b1: -0.25, a2: Math.PI + 0.55, b2: 0.25, l1: 0.12, k1: 0.05, l2: -0.12, k2: 0.05 };
      case "brace": return { lean: 0.15, a1: 1.2, b1: -1.0, a2: 0.4, b2: -1.4, l1: 0.45, k1: 0.9, l2: -0.2, k2: 0.5 };
      default: return { lean: 0, a1: 0.18, b1: -0.25, a2: -0.18, b2: -0.25, l1: 0.06, k1: 0.02, l2: -0.06, k2: 0.02 };
    }
  };
  AR.mixPose = function (a, b, k) {
    const o = {};
    for (const key in a) o[key] = a[key] + (b[key] - a[key]) * k;
    return o;
  };

  function joints(p) {
    // hip at origin; y down positive
    const nx = Math.sin(p.lean) * -L.torso, ny = -Math.cos(p.lean) * L.torso;
    const hx = nx + Math.sin(p.lean) * -L.neck * 0.95, hy = ny - Math.cos(p.lean) * L.neck * 0.95;
    const shx = nx + Math.sin(p.lean) * 0.035, shy = ny + Math.cos(p.lean) * 0.035;
    const A1 = limb(shx, shy, p.a1, L.up, p.b1, L.fore);
    const A2 = limb(shx, shy, p.a2, L.up, p.b2, L.fore);
    const G1 = limb(0, 0, p.l1, L.thigh, -p.k1, L.shin);
    const G2 = limb(0, 0, p.l2, L.thigh, -p.k2, L.shin);
    return { nx, ny, hx, hy, shx, shy, A1, A2, G1, G2 };
  }

  let U = 1;
  function stroke2(ctx, pts, w, col, out) {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.strokeStyle = out; ctx.lineWidth = w + 2.4 * U; ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  }

  /* Draw the Captain. x, y: the point named by o.anchor ("feet" = between the soles at the ground, "hip", "hand"
     = the front hand). size: px from soles to helmet top. Returns the front hand's position. */
  AR.captain = function (ctx, x, y, size, pose, o) {
    o = o || {};
    const f = o.face || 1, S = size;
    const J = joints(pose);
    let ox = 0, oy = 0;
    if (o.anchor === "hand") { ox = -J.A1[2]; oy = -J.A1[3]; }
    else if (o.anchor === "hip") { ox = 0; oy = 0; }
    else { const fy = Math.max(J.G1[3], J.G2[3]); ox = -(J.G1[2] + J.G2[2]) / 2; oy = -fy - 0.025; }
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(f * S, S);
    ctx.translate(ox, oy);
    const u = 1 / S; // one css px in body units
    U = u;
    const lw = 0.1, outC = C.line;
    // glow backing for legibility on busy art
    if (o.glow !== false) {
      ctx.save();
      ctx.shadowColor = o.glowColor || "rgba(255,226,150,.45)"; ctx.shadowBlur = 10;
      ctx.fillStyle = "rgba(0,0,0,0)";
      ctx.restore();
    }
    // cape behind
    const wind = o.wind == null ? 0.4 : o.wind, wv = Math.sin((o.t || 0) * 9) * 0.04;
    ctx.beginPath();
    ctx.moveTo(J.shx - 0.08, J.shy - 0.01);
    ctx.lineTo(J.shx + 0.07, J.shy - 0.01);
    ctx.quadraticCurveTo(0.08 - wind * 0.15, 0.08, -0.06 - wind * 0.45 + wv, 0.26 - wind * 0.14);
    ctx.lineTo(-0.24 - wind * 0.32 - wv, 0.16 - wind * 0.07);
    ctx.quadraticCurveTo(-0.2 - wind * 0.08, -0.05, J.shx - 0.08, J.shy - 0.01);
    const cg = ctx.createLinearGradient(0, J.shy, 0, 0.2);
    cg.addColorStop(0, C.cape); cg.addColorStop(1, C.cape2);
    ctx.fillStyle = cg; ctx.fill();
    ctx.lineWidth = 1.2 * u; ctx.strokeStyle = "#F6E2A6"; ctx.stroke();
    // back limbs (darker)
    stroke2(ctx, [J.shx, J.shy, J.A2[0], J.A2[1], J.A2[2], J.A2[3]], lw * 0.92, C.suit2, "#9C7D3E");
    stroke2(ctx, [0, 0, J.G2[0], J.G2[1], J.G2[2], J.G2[3]], lw * 1.05, C.suit2, "#9C7D3E");
    boot(ctx, J.G2, u, true);
    glove(ctx, J.A2[2], J.A2[3], u, true);
    // torso
    stroke2(ctx, [J.nx, J.ny, 0, 0], 0.21, C.suit, outC);
    // chest bolt
    ctx.save();
    ctx.translate(J.nx * 0.55, J.ny * 0.55);
    ctx.rotate(-pose.lean);
    ctx.beginPath();
    ctx.moveTo(0.012, -0.06); ctx.lineTo(-0.03, 0.005); ctx.lineTo(0.0, 0.005); ctx.lineTo(-0.012, 0.06);
    ctx.lineTo(0.035, -0.01); ctx.lineTo(0.004, -0.01); ctx.closePath();
    ctx.fillStyle = "#F3D27C"; ctx.fill();
    ctx.restore();
    // belt
    ctx.save(); ctx.translate(J.nx * 0.1, J.ny * 0.1); ctx.rotate(-pose.lean);
    ctx.fillStyle = "#C9A253"; ctx.fillRect(-0.085, -0.012, 0.17, 0.024); ctx.restore();
    // front leg
    stroke2(ctx, [0, 0, J.G1[0], J.G1[1], J.G1[2], J.G1[3]], lw * 1.05, C.suit, outC);
    boot(ctx, J.G1, u, false);
    // head
    ctx.save();
    ctx.translate(J.hx, J.hy);
    ctx.rotate(-pose.lean * 0.6);
    ctx.beginPath(); ctx.arc(0, 0, 0.125, 0, Math.PI * 2);
    ctx.fillStyle = C.helm; ctx.fill();
    ctx.lineWidth = 2.2 * u; ctx.strokeStyle = outC; ctx.stroke();
    // visor (faces forward)
    ctx.beginPath();
    ctx.moveTo(-0.03, -0.035); ctx.lineTo(0.12, -0.04); ctx.quadraticCurveTo(0.125, 0.012, 0.105, 0.03); ctx.lineTo(-0.03, 0.024); ctx.closePath();
    const vg = ctx.createLinearGradient(0, -0.03, 0, 0.03);
    vg.addColorStop(0, "#B9F6FF"); vg.addColorStop(0.5, C.visor); vg.addColorStop(1, "#0B8DB0");
    ctx.fillStyle = vg; ctx.shadowColor = "rgba(34,228,255,.8)"; ctx.shadowBlur = 6; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
    // front arm
    stroke2(ctx, [J.shx, J.shy, J.A1[0], J.A1[1], J.A1[2], J.A1[3]], lw * 0.92, C.suit, outC);
    glove(ctx, J.A1[2], J.A1[3], u, false);
    ctx.restore();
    // front hand in canvas px
    const hx = x + f * S * (J.A1[2] + ox), hy = y + S * (J.A1[3] + oy);
    return { hx, hy };
  };
  function glove(ctx, x, y, u, back) {
    ctx.beginPath(); ctx.arc(x, y, 0.068, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(x - 0.02, y - 0.02, 0.005, x, y, 0.075);
    g.addColorStop(0, back ? "#D8B870" : "#FFF0C4"); g.addColorStop(1, back ? "#8E6C30" : C.glove2);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1 * u; ctx.strokeStyle = "#5E4719"; ctx.stroke();
  }
  function boot(ctx, G, u, back) {
    const kx = G[0], ky = G[1], fx = G[2], fy = G[3];
    const a = Math.atan2(fy - ky, fx - kx);
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(a - Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(-0.045, -0.08); ctx.lineTo(0.045, -0.08); ctx.lineTo(0.05, 0.02); ctx.quadraticCurveTo(0.05, 0.035, 0.03, 0.035);
    ctx.lineTo(-0.05, 0.035); ctx.lineTo(-0.05, 0.0); ctx.closePath();
    ctx.rotate(0);
    ctx.restore();
    // simple boot: a gold capsule along the shin's last part plus the foot
    const bx = kx + (fx - kx) * 0.55, by = ky + (fy - ky) * 0.55;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(fx, fy);
    ctx.strokeStyle = "#5E4719"; ctx.lineWidth = 0.125; ctx.stroke();
    ctx.strokeStyle = back ? "#B8964F" : C.glove; ctx.lineWidth = 0.1; ctx.stroke();
    // toe
    const dir = Math.cos(a) >= 0 ? 1 : 1;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 0.075 * dir, fy + 0.005);
    ctx.strokeStyle = "#5E4719"; ctx.lineWidth = 0.1; ctx.stroke();
    ctx.strokeStyle = back ? "#B8964F" : C.glove; ctx.lineWidth = 0.075; ctx.stroke();
  }

  /* The Captain seen from behind (Roofbound B): the cape over the back, the helmet's back, legs running. */
  AR.captainBack = function (ctx, x, y, size, ph, o) {
    o = o || {};
    const S = size;
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(S, S);
    const u = 1 / S;
    U = u;
    const s = Math.sin(ph);
    // legs (alternating lift: the lifted foot rises and shortens)
    for (const side of [-1, 1]) {
      const lift = Math.max(0, side * s);
      const fx = side * 0.075, fy = -0.02 - lift * 0.12, kx = side * 0.08, ky = -0.25 - lift * 0.05;
      stroke2(ctx, [side * 0.06, -0.46, kx, ky, fx, fy], 0.085, C.suit, C.line);
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(kx + (fx - kx) * 0.5, ky + (fy - ky) * 0.5); ctx.lineTo(fx, fy);
      ctx.strokeStyle = "#5E4719"; ctx.lineWidth = 0.1; ctx.stroke();
      ctx.strokeStyle = C.glove; ctx.lineWidth = 0.08; ctx.stroke();
    }
    // arms swinging
    for (const side of [-1, 1]) {
      const sw = side * s * 0.09;
      stroke2(ctx, [side * 0.1, -0.72, side * 0.15, -0.6 + sw, side * 0.14, -0.48 + sw * 1.4], 0.07, C.suit, C.line);
      ctx.beginPath(); ctx.arc(side * 0.14, -0.48 + sw * 1.4, 0.05, 0, Math.PI * 2);
      ctx.fillStyle = C.glove; ctx.fill(); ctx.lineWidth = u; ctx.strokeStyle = "#5E4719"; ctx.stroke();
    }
    // torso
    stroke2(ctx, [0, -0.74, 0, -0.46], 0.2, C.suit, C.line);
    // cape over the back, fluttering
    const fl = Math.sin((o.t || 0) * 11) * 0.03;
    ctx.beginPath();
    ctx.moveTo(-0.11, -0.76); ctx.lineTo(0.11, -0.76);
    ctx.quadraticCurveTo(0.17, -0.5, 0.15 + fl, -0.3);
    ctx.lineTo(0.05, -0.33 + fl); ctx.lineTo(-0.02, -0.29); ctx.lineTo(-0.09, -0.33 - fl);
    ctx.lineTo(-0.15 - fl, -0.3);
    ctx.quadraticCurveTo(-0.17, -0.5, -0.11, -0.76);
    const cg = ctx.createLinearGradient(-0.15, -0.76, 0.15, -0.3);
    cg.addColorStop(0, "#F1D184"); cg.addColorStop(0.55, C.cape); cg.addColorStop(1, C.cape2);
    ctx.fillStyle = cg; ctx.fill(); ctx.lineWidth = 1.2 * u; ctx.strokeStyle = "#F6E2A6"; ctx.stroke();
    // bolt on the cape
    ctx.beginPath();
    ctx.moveTo(0.012, -0.64); ctx.lineTo(-0.035, -0.56); ctx.lineTo(0.0, -0.56); ctx.lineTo(-0.015, -0.48);
    ctx.lineTo(0.04, -0.575); ctx.lineTo(0.005, -0.575); ctx.closePath();
    ctx.fillStyle = "#7A5B22"; ctx.fill();
    // helmet back
    ctx.beginPath(); ctx.arc(0, -0.87, 0.105, 0, Math.PI * 2);
    ctx.fillStyle = C.helm; ctx.fill(); ctx.lineWidth = 2 * u; ctx.strokeStyle = C.line; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -0.87, 0.07, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = "rgba(226,192,122,.5)"; ctx.lineWidth = 1.2 * u; ctx.stroke();
    ctx.restore();
  };
})();
/* Moon Climb, redesigned: the two temple walls run from the screen's edges to the shaft, so there are no dead bands.
   Moss is replaced by hanging vines he grabs, slides down and climbs up. Ice reads as ice: glassy, faceted, frosted,
   with icicles and a moving sheen. The ninja is drawn inside its hit box. */
(function () {
  "use strict";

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

  // Roots follow the same 26px mortar courses as M.walls, even while scrolling.
  M.vines = function (ctx, L, side, y0, y1, t, held, cam = 0) {
    const h = y1 - y0, joint = ((cam - y0) % 26 + 26) % 26;
    const rand = AR.rng(1 + Math.abs(Math.round(cam - y0)) * 3 + side);
    ctx.save();
    ctx.translate(side < 0 ? L.xL : L.xR, y0);
    ctx.scale(-side, 1);
    ctx.lineCap = "round";
    for (let y = joint; y < h; y += 52) {
      const root = -12 - rand() * 17;
      ctx.strokeStyle = "#171c31"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(root - 6, y - 9); ctx.lineTo(root, y - 6);
      ctx.lineTo(root - 2, y - 3); ctx.lineTo(root + 4, y); ctx.lineTo(1, y); ctx.stroke();
      ctx.strokeStyle = "#497436"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(root + 4, y);
      ctx.bezierCurveTo(-4, y, -8, y - 5, 6, y + 8); ctx.stroke();
    }
    const sway = Math.sin(t * (held ? 4 : 1)) * (held ? 2 : 0.6);
    for (let i = 0; i < 2; i++) {
      const vine = y => 3 + i * 7 + Math.sin(0.066 * y + i * 2) * 4 + sway * i;
      ctx.lineWidth = 3 - i; ctx.strokeStyle = i ? "#80a948" : "#36582b";
      ctx.beginPath();
      for (let y = 0; y < h + 4; y += 3) ctx.lineTo(vine(y), y);
      ctx.stroke();
      for (let y = 3 + i * 6; y < h; y += 9 + rand() * 10) {
        const x = vine(y), dir = rand() < (i ? 0.24 : 0.72) ? -1 : 1;
        const len = 6 + rand() * 6, rise = rand() * 10 - 6;
        ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
        ctx.strokeStyle = "#699e40"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, rise - 2, 5, rise); ctx.stroke();
        ctx.translate(4, rise); ctx.rotate(rand() * 1.8 - 0.65 + sway * 0.06);
        ctx.fillStyle = ["#488343","#72ad46","#94c555","#42854b"][Math.floor(rand()*4)];
        ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(2,-7,len,0);
        ctx.quadraticCurveTo(3,8,0,0); ctx.fill();
        ctx.strokeStyle = "rgba(229,254,145,.52)"; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(len*0.72,0); ctx.stroke();
        if (rand() < 0.12) {
          ctx.fillStyle = "#ffd3d6"; ctx.beginPath(); ctx.arc(0,-2,2,0,7); ctx.fill();
        }
        ctx.restore();
      }
    }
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
  M.lantern = function (ctx, x, y, t, s, registered = false) {
    s = s || 1;
    ctx.save(); ctx.translate(x, registered ? y : y + Math.sin(t * 2 + x) * 3);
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
/* Round 5: Captain Joulz from behind in his real lit look (public/art/captain-joulz-*.svg): an obsidian suit with
   metal sheen and gold piping, gold shoulder rings, collar and belt, polished gold boots and gloves with their bands,
   the gold cape with its sheen streak, notched hem and embossed bolt, the ridged helmet with the cyan visor wrapping
   round to both sides, and a warm rim light from the lava below and either side. The same jointed figure, size and
   anchor as AR.captainBack (soles at y, size = soles to helmet top), so it sits exactly where round 4's did. */
(function () {
  "use strict";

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
  const bootWidth = 0.128;
  function boot(ctx, kx, ky, fx, fy, back) {
    const bx = kx + (fx - kx) * 0.45, by = ky + (fy - ky) * 0.45;
    line(ctx, [bx, by, fx, fy], bootWidth, INK);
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
      // The rounded stroke ends half a boot width below its centre.
      const fx = side * 0.075, fy = -bootWidth / 2 - lift * 0.12, kx = side * 0.08, ky = -0.25 - lift * 0.05;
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
    ctx.shadowColor = `rgba(255,120,40,${0.8 * rim})`; ctx.shadowBlur = 3;
    ctx.drawImage(off, 0, 0, pw, ph2, (-BW / 2) * S, -BT * S, pw / k, ph2 / k);
    ctx.restore();
  };
})();
/* Roofbound, round 4: round 3's cave, lava and light exactly, with the camera brought in close: just behind Captain
   Joulz and slightly above his head, on the corridor's axis, so he sits low in the frame and large, with the corridor
   ahead (and the hazards coming down it) filling the frame above him. Display only. Round 3's notes follow.
   Round 3: round 2's 3D cave corridor on four walls (the same moves, hazards and camera roll), with the art
   pushed further. Dark basalt in today's palette, each plate shaded across its width by the lava light; two lava
   gutters running the length of the floor's corners that light the floor and walls from below; lava pools with a
   drifting crust; obsidian spikes with hot tips; stalactites and teal crystal clusters on the upper corners, the
   crystals lighting the rock round them; a bloom pass over everything molten, deep warm fog, rising embers with
   streaks, heat haze and a vignette. Captain Joulz is drawn closer to the camera (display only: his place in the run,
   the hazards' timing and his hit box are round 2's). */
(function () {
  "use strict";

  const R = (AR.roof4 = {});
  const S_ = 1.6, CH = 0.55; // the corridor's half-size and corner chamfer
  const SEG = 1.1, SPEED = 9, HERO_Z = 2.5, ZMAX = 21;
  R.PERIOD = 6.2;

  /* Walls: 0 floor, 1 right wall, 2 roof, 3 left wall. Each move: at, from, to. */
  R.MOVES = [
    { at: 1.55, to: 3, kind: "side" },
    { at: 3.6, to: 0, kind: "side" },
  ];
  R.MOVE_T = 19 / 60; R.CAM_T = 19 / 60; // the camera rolls with him, no lag
  /* Hazards by the time they pass the Captain. wall: 0..3; kind: spikes or lava (floor only). */
  R.HAZ = [
    { wall: 0, kind: "spikes", a: 1.95, b: 2.2 },
    { wall: 0, kind: "lava", a: 2.3, b: 3.3 },
    { wall: 1, kind: "spikes", a: 2.6, b: 2.85 },
    { wall: 3, kind: "spikes", a: 4.6, b: 4.85 },
    { wall: 1, kind: "spikes", a: 5.1, b: 5.35 },
    { wall: 2, kind: "spikes", a: 5.7, b: 5.9 },
  ];
  const ANG = (w) => w * Math.PI / 2; // turns the floor's down onto wall w's down

  /* The Captain's wall and roll at time t; cam lags the hero a little. */
  R.state = function (t, moves) {
    moves = moves || R.MOVES;
    let wall = 0, th = 0, thC = 0, k = -1, kind = null, from = 0, since = 9, thAbs = 0;
    for (const m of moves) {
      const d = m.kind === "flip" ? -Math.PI : -Math.PI / 2 * (((m.to - wall + 4) % 4) === 1 ? 1 : -1);
      if (t >= m.at + R.MOVE_T) { from = wall; wall = m.to; thAbs += d; since = t - m.at - R.MOVE_T; }
      else if (t >= m.at) { k = AR.ease((t - m.at) / R.MOVE_T); kind = m.kind; from = wall; th = thAbs + d * k; thC = thAbs + d * AR.ease(AR.clamp((t - m.at) / R.CAM_T, 0, 1)); return { wall, to: m.to, from, k, progress: (t - m.at) / R.MOVE_T, kind, th, thC, since: 0, moving: true, d }; }
      else break;
    }
    thC = thAbs;
    return { wall, th: thAbs, thC, k: -1, since, moving: false };
  };
  // exact camera roll with the lag, from the move list
  function camRoll(t, moves) {
    let th = 0, wall = 0;
    for (const m of moves) {
      if (t < m.at) break;
      const d = m.kind === "flip" ? -Math.PI : -Math.PI / 2 * (((m.to - wall + 4) % 4) === 1 ? 1 : -1);
      th += d * AR.ease(AR.clamp((t - m.at) / R.CAM_T, 0, 1));
      wall = m.to;
    }
    return th;
  }
  R.camRoll = camRoll;

  function hash(a, b, c) {
    let x = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    x = (x ^ (x >>> 16)) >>> 0;
    return x / 4294967296;
  }
  /* The cross-section's eight corners for ring j (jittered by the ring's place in the world). */
  function ring(j) {
    const a = S_, c = CH;
    const base = [[-a + c, -a], [a - c, -a], [a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c]];
    return base.map(([x, y], i) => {
      const jx = (hash(j, i, 1) - 0.5) * 0.22, jy = (hash(j, i, 2) - 0.5) * 0.22;
      // running faces stay flat: keep the axis the face lies along
      return [x + (Math.abs(x) > a - 0.01 ? 0 : jx), y + (Math.abs(y) > a - 0.01 ? 0 : jy)];
    });
  }
  // face i runs from corner i to i+1: 0 floor, 1 lower-right corner, 2 right wall, 3 upper-right, 4 roof, 5, 6 left wall, 7
  const FACE_WALL = { 0: 0, 2: 1, 4: 2, 6: 3 };
  const BASE = { 0: [44, 35, 36], 2: [50, 39, 42], 4: [38, 31, 36], 6: [50, 39, 42], c: [36, 29, 32] };
  const FOG = [62, 19, 10];
  const GUT = [[1.6 - 0.55 / 2, -1.6 + 0.55 / 2], [-1.6 + 0.55 / 2, -1.6 + 0.55 / 2]]; // the gutters' centre lines

  /* The scene. o: { moves, haz, mouth: world z of a corridor's end (rings stop there), backdrop(ctx, vx, vy, th) } */
  R.scene = function (p, t, o) {
    o = o || {};
    const ctx = p.ctx, W = p.W, H = p.H;
    const moves = o.moves || R.MOVES, HAZ = o.haz || R.HAZ;
    const zc = (o.camT != null ? o.camT : t) * SPEED; // camera's place along the corridor
    const thC = camRoll(t, moves);
    const st = R.state(t, moves);
    const Fz = W * 0.92, H0 = H * 0.3;
    // the Captain's depth: his feet land at 0.9 H on every phone (camera 1.6 above the floor, on the axis)
    const HZ = (Fz * 1.6) / (0.6 * H);
    // camera sits between the axis and the Captain's wall, rolled with it
    const cs = Math.cos(thC), sn = Math.sin(thC);
    const camOff = 0; // on the axis: 1.6 above his wall, his head at about 1.0
    // the camera's world offset: the down direction of the rolled view times camOff
    const dn = rot([0, -1], -thC);
    const cX = dn[0] * camOff, cY = dn[1] * camOff;
    const shake = o.shake ? o.shake : 0;
    const P = (X, Y, z) => {
      const x = X - cX, y = Y - cY;
      const xr = x * cs - y * sn, yr = x * sn + y * cs;
      return { x: W / 2 + (Fz * xr) / z + shake * Math.sin(t * 70), y: H0 - (Fz * yr) / z + shake * Math.cos(t * 63), s: Fz / z };
    };
    const zw = (tt) => (tt - (o.camT != null ? o.camT : t)) * SPEED + HZ; // relative z of a thing passing the hero at tt
    const lavaZ = HAZ.filter((h) => h.kind === "lava").map((h) => [zw(h.a), zw(h.b)]);
    const poolLight = (z) => {
      let v = 0;
      for (const [a, b] of lavaZ) { const d = z < a ? a - z : z > b ? z - b : 0; v += Math.exp(-d / 2.2); }
      return v;
    };
    // the depth: a warm glow at the vanishing point, or the backdrop past the corridor's mouth
    const vp = { x: W / 2, y: H0 };
    if (o.backdrop) o.backdrop(ctx, vp.x, vp.y, thC, t);
    else {
      ctx.fillStyle = "#120504"; ctx.fillRect(0, 0, W, H + (o.bleed || 0));
      const vg = ctx.createRadialGradient(vp.x, vp.y, 0, vp.x, vp.y, W * 0.6);
      vg.addColorStop(0, "rgba(255,170,80,.9)"); vg.addColorStop(0.12, "rgba(230,90,30,.55)"); vg.addColorStop(0.45, "rgba(110,30,12,.25)"); vg.addColorStop(1, "rgba(30,8,5,0)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H + (o.bleed || 0));
    }
    const j0 = Math.floor((zc - 0.5) / SEG), jEnd = o.mouth != null ? Math.floor((o.mouth + 0) / SEG) : Infinity;
    const items = [];
    for (const h of HAZ) if (!o.play && h.kind === "spikes") {
      for (let tt = h.a; tt <= h.b + 1e-6; tt += 0.12) for (const u of [-0.75, -0.25, 0.25, 0.75]) items.push({ z: zw(tt) + (hash(Math.round(tt * 100), u * 10, 3) - 0.5) * 0.3, u: u + (hash(Math.round(tt * 100), u * 10, 4) - 0.5) * 0.18, wall: h.wall, hgt: 0.45 + hash(Math.round(tt * 100), u * 10, 5) * 0.3 });
    }
    items.sort((a, b) => b.z - a.z);
    let ii = 0;
    for (let j = Math.min(jEnd - 1, j0 + Math.ceil(ZMAX / SEG)); j >= j0; j--) {
      const z1 = j * SEG - zc, z2 = z1 + SEG;
      if (z2 < 0.3) continue;
      const za = Math.max(0.3, z1);
      const r1 = ring(j), r2 = ring(j + 1);
      const fogK = Math.pow(AR.clamp(za / ZMAX, 0, 1), 0.75);
      const pl = poolLight((z1 + z2) / 2);
      // spikes further than this segment first
      while (ii < items.length && items[ii].z > z2) { spike(ctx, P, items[ii], poolLight(items[ii].z), t); ii++; }
      for (let f = 0; f < 8; f++) {
        const A1 = r1[f], B1 = r1[(f + 1) % 8], A2 = r2[f], B2 = r2[(f + 1) % 8];
        const base = FACE_WALL[f] != null ? BASE[f] : BASE.c;
        const isFloor = f === 0 || f === 1 || f === 7;
        const inLava = !o.play && isFloor && lavaZ.some(([a, b]) => (z1 + z2) / 2 > a && (z1 + z2) / 2 < b);
        if (!inLava && (f === 1 || f === 7)) { gutter(ctx, P, A1, B1, A2, B2, za, z2, t, j, fogK); continue; }
        // two plates across the face
        for (let q = 0; q < 2; q++) {
          const u0 = q / 2, u1 = (q + 1) / 2;
          const a1 = mix2(A1, B1, u0), b1 = mix2(A1, B1, u1), a2 = mix2(A2, B2, u0), b2 = mix2(A2, B2, u1);
          const pa1 = P(a1[0], a1[1], za), pb1 = P(b1[0], b1[1], za), pb2 = P(b2[0], b2[1], z2), pa2 = P(a2[0], a2[1], z2);
          if (inLava) { lavaQuad(ctx, pa1, pb1, pb2, pa2, t, j, f * 2 + q, fogK, za); continue; }
          const n = hash(j, f, q);
          const amb = 0.36 + (n - 0.5) * 0.24 + (j % 3 === 0 ? -0.05 : 0);
          const cry = crystalLight(j, f);
          const col = (pt) => {
            const lav = 0.55 * Math.exp(-(pt[1] + S_) / 0.8) + gutLight(pt) + 1.25 * (o.poolK == null ? 1 : o.poolK) * pl * (f === 0 ? 0.3 : 1);
            return fogMix(base[0] * (amb + lav * 1.5) + cry * 18, base[1] * (amb + lav * 0.62) + cry * 58, base[2] * (amb + lav * 0.2) + cry * 66, fogK);
          };
          const gA = P(...mix2(a1, a2, 0.5), (za + z2) / 2), gB = P(...mix2(b1, b2, 0.5), (za + z2) / 2);
          const lg = ctx.createLinearGradient(gA.x, gA.y, gB.x + 0.01, gB.y + 0.01);
          lg.addColorStop(0, col(a1)); lg.addColorStop(1, col(b1));
          ctx.fillStyle = lg;
          quad(ctx, pa1, pb1, pb2, pa2);
          if (za < 16) texture(ctx, pa1, pb1, pb2, pa2, j, f * 2 + q, fogK, gutLight(mix2(a1, b1, 0.5)) + pl);
        }
        if (inLava) continue;
        // strata and plate seams
        const sw = Math.max(0.5, 1.6 * P(0, 0, za).s / 90);
        ctx.strokeStyle = `rgba(14,8,8,${0.55 * (1 - fogK)})`; ctx.lineWidth = sw;
        const p1 = P(A1[0], A1[1], za), p2 = P(B1[0], B1[1], za);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        if (hash(j, f, 9) < 0.35) {
          // a crack across the plate
          const u = 0.2 + hash(j, f, 10) * 0.6, c1 = P(...mix2(A1, B1, u), za), c2 = P(...mix2(A2, B2, u + 0.15), z2);
          ctx.strokeStyle = `rgba(10,6,6,${0.6 * (1 - fogK)})`; ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo((c1.x + c2.x) / 2 + 2, (c1.y + c2.y) / 2); ctx.lineTo(c2.x, c2.y); ctx.stroke();
        }
        // molten veins on the walls
        if ((f === 2 || f === 6) && za > 1.6 && hash(j, f, 11) < 0.3) {
          const v1 = P(...mix2(A1, B1, 0.25 + hash(j, f, 12) * 0.2), za), v2 = P(...mix2(A2, B2, 0.45 + hash(j, f, 13) * 0.3), z2);
          ctx.strokeStyle = `rgba(255,${120 + Math.round(60 * Math.sin(t * 3 + j))},40,${0.85 * (1 - fogK)})`; ctx.lineWidth = sw * 1.3;
          ctx.shadowColor = "rgba(255,120,40,.9)"; ctx.shadowBlur = 3;
          ctx.beginPath(); ctx.moveTo(v1.x, v1.y); ctx.lineTo(v2.x, v2.y); ctx.stroke(); ctx.shadowBlur = 0;
        }
      }
      // crystals on the upper corners now and then
      if (j % 5 === 3) crystal(ctx, P, r1, j % 2 ? 3 : 5, za, fogK, t);
      if (j % 4 === 1 && za > 0.8) stalactite(ctx, P, r1, (j >> 2) % 2 ? 3 : 5, za, fogK, j);
      // the mouth's rim on the last ring
      if (j === jEnd - 1) rim(ctx, P, r2, z2);
    }
    while (ii < items.length) { if (items[ii].z > 0.4) spike(ctx, P, items[ii], poolLight(items[ii].z), t); ii++; }
    // bloom: everything molten glows past its own edge
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let j = j0 + 1; j < Math.min(jEnd, j0 + 17); j += 2) {
      const z = j * SEG - zc + SEG / 2;
      if (z < 0.6) continue;
      const fk = Math.pow(AR.clamp(z / ZMAX, 0, 1), 0.75);
      for (const g of GUT) {
        const q = P(g[0], g[1], z), r = q.s * 0.85;
        const bg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        bg.addColorStop(0, `rgba(255,120,40,${0.2 * (1 - fk)})`); bg.addColorStop(1, "rgba(255,80,20,0)");
        ctx.fillStyle = bg; ctx.fillRect(q.x - r, q.y - r, 2 * r, 2 * r);
      }
      const pk = poolLight(z);
      if (pk > 0.4) {
        const q = P(0, -S_, z), r = q.s * 2.2;
        const bg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        bg.addColorStop(0, `rgba(255,140,50,${0.22 * Math.min(1, pk) * (1 - fk)})`); bg.addColorStop(1, "rgba(255,90,20,0)");
        ctx.fillStyle = bg; ctx.fillRect(q.x - r, q.y - r, 2 * r, 2 * r);
      }
    }
    const vg2 = ctx.createRadialGradient(vp.x, vp.y, 0, vp.x, vp.y, W * 0.32);
    vg2.addColorStop(0, "rgba(255,150,70,.32)"); vg2.addColorStop(1, "rgba(255,90,30,0)");
    ctx.fillStyle = vg2; ctx.fillRect(0, 0, W, H + (o.bleed || 0));
    ctx.restore();
    // Live hazards occupy the same depth interval as the sim. Paint the
    // whole contact face, with the teeth inside its leading and trailing edges.
    if (o.play) for (const h of HAZ.slice().reverse()) {
      const a = Math.max(0.4, zw(h.a)), b = zw(h.b);
      if (a >= b || a > ZMAX) continue;
      const edge = (u,z) => P(...rot([u,-S_],ANG(h.wall)),z);
      const l=edge(-1.3,a), r=edge(1.3,a), L=edge(-1.3,b), Rr=edge(1.3,b);
      if (h.kind === "lava") {
        lavaQuad(ctx,l,r,Rr,L,t,Math.floor(h.a*60),0,a/ZMAX,a);
      } else {
        ctx.fillStyle = "rgba(80,29,24,.94)";
        quad(ctx,l,r,Rr,L);
        for (const u of [-0.65,-0.32,0,0.32,0.65]) {
          for (const z of [b-0.22,(a+b)/2,a]) if (z>=a && z+0.22<=b)
            spike(ctx,P,{wall:h.wall,z,u,hgt:0.61},poolLight(z),t);
        }
      }
      ctx.lineWidth=1.5;
      ctx.strokeStyle="#ffa25d";
      ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(r.x,r.y);ctx.stroke();
    }
    // Two inlaid chevrons on the one unobstructed face of the approaching gate.
    if (o.route && t * 60 < o.route.at) {
      const z = zw((o.route.at + o.route.until) / 120);
      if (z < ZMAX) {
        const mark = (x, depth) => P(...rot([x,-S_], ANG(o.route.open)), depth);
        ctx.save();
        ctx.lineJoin = "round";
        for (const d of [z, z + 0.44]) {
          const a = mark(-0.4,d), b = mark(0,d+0.32), c = mark(0.4,d);
          ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y);
          ctx.lineWidth = 7; ctx.strokeStyle = "#114234"; ctx.stroke();
          ctx.lineWidth = 3.5; ctx.strokeStyle = "#91ffda"; ctx.stroke();
        }
        ctx.restore();
      }
    }
    // speed: faint streaks rushing out from the vanishing point
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 14; i++) {
      const ang = hash(i, 3, 7) * Math.PI * 2, ph = ((t * 2.2 + hash(i, 4, 7)) % 1);
      const r0 = W * (0.15 + ph * 0.7), r1 = r0 + W * 0.18;
      ctx.strokeStyle = `rgba(255,190,130,${0.10 * Math.sin(ph * Math.PI)})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(vp.x + Math.cos(ang) * r0, vp.y + Math.sin(ang) * r0); ctx.lineTo(vp.x + Math.cos(ang) * r1, vp.y + Math.sin(ang) * r1); ctx.stroke();
    }
    ctx.restore();
    // depth haze: the fog thickening towards the vanishing point
    const hz = ctx.createRadialGradient(vp.x, vp.y, 0, vp.x, vp.y, W * 0.5);
    hz.addColorStop(0, "rgba(120,40,18,.35)"); hz.addColorStop(0.6, "rgba(80,24,12,.1)"); hz.addColorStop(1, "rgba(60,18,10,0)");
    ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H + (o.bleed || 0));
    // embers rising off the lava (up in the world), streaming past with streaks
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 80; i++) {
      const z = (((i * 1.37 - t * SPEED * 0.85) % 34) + 34) % 34 + 0.7;
      const X = ((i * 0.613) % 2.8) - 1.4, Y = -S_ + ((i * 0.37 + t * 0.6) % 3.0);
      const q = P(X, Y, z), q2 = P(X, Y - 0.06, z + 0.5);
      const a = AR.clamp(1 - z / 34, 0, 1) * (0.55 + 0.45 * Math.sin(t * 9 + i));
      ctx.strokeStyle = `rgba(255,${150 + (i % 3) * 30},70,${a})`;
      ctx.lineWidth = Math.max(1, q.s * 0.02); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(q2.x, q2.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
    ctx.restore();
    // fine rock grain over the frame (a noise tile, soft-light)
    if (!R._grain) {
      const g = document.createElement("canvas"); g.width = g.height = 160; const gx = g.getContext("2d");
      const id = gx.createImageData(160, 160);
      for (let i = 0; i < id.data.length; i += 4) { const v = (hash(i, 9, 9) * 255) | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      gx.putImageData(id, 0, 0); R._grain = g;
    }
    ctx.save(); ctx.globalAlpha = 0.035;
    ctx.fillStyle = ctx.createPattern(R._grain, "repeat"); ctx.fillRect(0, 0, W, H + (o.bleed || 0)); ctx.restore();
    // heat shimmer low in the frame and the vignette
    const hs = ctx.createLinearGradient(0, H * 0.7, 0, H);
    hs.addColorStop(0, "rgba(255,110,40,0)"); hs.addColorStop(1, "rgba(255,110,40,.10)");
    ctx.fillStyle = hs; ctx.fillRect(0, H * 0.7, W, H * 0.3 + (o.bleed || 0));
    const vig = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.42, W / 2, H * 0.48, Math.max(W, H) * 0.75);
    vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(6,2,2,.55)");
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H + (o.bleed || 0));
    return { P, st, thC, H0, Fz, zw, poolLight, HZ };
  };

  /* The Captain on his wall (or between walls) with boot sparks. */
  R.hero = function (p, t, sc, o) {
    o = o || {};
    const ctx = p.ctx, W = p.W;
    const st = sc.st, S = W * 0.36;
    // his place: on his wall under the camera; mid-move he lifts off it and the world rolls round him
    const th = st.th;
    let lift = 0, tilt = 0;
    if (st.moving) { lift = (st.kind === "flip" ? 0.98 : 0.45) * Math.sin(Math.PI * (st.progress ?? st.k)); tilt = -0.3 * Math.sin(Math.PI * (st.progress ?? st.k)) * Math.sign(st.d || 1); }
    let pos = rot([0, -(S_ - lift)], -th);
    if (o.pos) pos = o.pos;
    const z = o.z || sc.HZ;
    const k = HERO_Z / z;
    const q0 = sc.P(pos[0], pos[1], z);
    const q = { x: q0.x, y: q0.y, s: q0.s };
    const rotS = sc.thC - th + tilt; // the hero's tilt on screen
    // shadow on the wall under him
    if (!st.moving && !o.noShadow) {
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(q.x, q.y, S * 0.2 * k, S * 0.045 * k, rotS, 0, Math.PI * 2); ctx.fill();
    }
    if (o.draw) o.draw(ctx, q, S * k, rotS);
    else {
      // lava light from below: a warm rim glow round him
      ctx.save(); ctx.shadowColor = "rgba(255,120,40,.85)"; ctx.shadowBlur = 4;
      AR.captainBack(ctx, q.x, q.y, S * k, t * 14, { t, rot: -rotS });
      ctx.restore();
    }
    // boot sparks trailing back toward the camera
    if (!st.moving && !o.noSparks) {
      for (let i = 0; i < 10; i++) {
        const u = ((t * 3.2 + i * 0.13) % 1);
        const sx = q.x + Math.cos(-rotS + Math.PI / 2) * 0 + (hash(i, 1, Math.floor(t * 3.2 + i * 0.13)) - 0.5) * S * 0.5 * u;
        const sy = q.y + u * S * 0.35;
        ctx.fillStyle = `rgba(255,${200 - i * 6},120,${(1 - u) * 0.9})`;
        ctx.fillRect(sx, sy - u * u * S * 0.25, 2, 2);
      }
    }
    return { q, S: S * k, rotS };
  };

  function spike(ctx, P, it, pl, t) {
    const z = it.z;
    if (z < 0.5 || z > ZMAX) return;
    const fogK = Math.pow(AR.clamp(z / ZMAX, 0, 1), 0.75);
    const w = it.wall, n = rot([0, 1], ANG(w)), along = rot([1, 0], ANG(w)), base = rot([0, -S_], ANG(w));
    const bx = base[0] + along[0] * it.u * S_, by = base[1] + along[1] * it.u * S_;
    const hw = 0.17;
    const L = P(bx - along[0] * hw, by - along[1] * hw, z), Rr = P(bx + along[0] * hw, by + along[1] * hw, z);
    const B = P(bx, by, z + 0.22), T = P(bx + n[0] * it.hgt, by + n[1] * it.hgt, z);
    // the dark side and the lit side, a glowing tip
    ctx.fillStyle = fogMix(36 + pl * 40, 26, 30, fogK);
    ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(T.x, T.y); ctx.lineTo(B.x, B.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = fogMix(92 + pl * 90, 60 + pl * 20, 58, fogK);
    ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(T.x, T.y); ctx.lineTo(Rr.x, Rr.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(255,120,60,${0.75 * (1 - fogK)})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(T.x, T.y); ctx.lineTo(Rr.x, Rr.y); ctx.stroke();
    ctx.fillStyle = `rgba(255,210,150,${0.9 * (1 - fogK)})`; ctx.beginPath(); ctx.arc(T.x, T.y, Math.max(0.8, 0.035 * T.s), 0, Math.PI * 2); ctx.fill();
  }
  function crystal(ctx, P, r, f, z, fogK, t) {
    const a = r[f], b = r[(f + 1) % 8], m = mix2(a, b, 0.5);
    const q = P(m[0], m[1], z);
    const glow = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.s * 0.9);
    const pulse = 0.7 + 0.3 * Math.sin(t * 2 + z);
    glow.addColorStop(0, `rgba(110,235,240,${0.6 * pulse * (1 - fogK)})`); glow.addColorStop(1, "rgba(120,230,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(q.x, q.y, q.s * 0.9, 0, Math.PI * 2); ctx.fill();
    const cdir = Math.atan2(-m[1], m[0]) + Math.PI; // pointing inward-ish on screen is fine at this size
    for (let i = 0; i < 5; i++) {
      const ang = cdir + (i - 1.5) * 0.35, len = q.s * (0.3 + (i % 2) * 0.16), wd = q.s * 0.065;
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang);
      ctx.fillStyle = `rgba(${150 + i * 20},235,255,${0.9 * (1 - fogK)})`;
      ctx.beginPath(); ctx.moveTo(-wd, 0); ctx.lineTo(0, -len); ctx.lineTo(wd, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  /* Light from the two gutters at a point of the cross-section (0..~1.2). */
  function gutLight(pt) {
    let v = 0;
    for (const g of GUT) { const d = Math.hypot(pt[0] - g[0], pt[1] - g[1]); v += 0.95 * Math.exp(-d / 0.5); }
    return v;
  }
  /* Teal light from a crystal cluster on the rings either side of it (faces next to its corner). */
  function crystalLight(j, f) {
    for (let d = -1; d <= 1; d++) {
      const jc = j + d;
      if (((jc % 5) + 5) % 5 !== 3) continue;
      const fc = jc % 2 ? 3 : 5;
      const df = Math.min(Math.abs(f - fc), 8 - Math.abs(f - fc));
      if (df <= 1) return (df ? 0.55 : 1) * (d ? 0.6 : 1);
    }
    return 0;
  }
  /* Pocks, grain and a lit lip on a near plate. */
  function texture(ctx, a, b, c, d, j, s, fogK, lit) {
    const k = 1 - fogK;
    const np = hash(j, s, 39) < 0.5 ? 1 : 2;
    for (let i = 0; i < np; i++) {
      const u = 0.15 + hash(j, s, 40 + i) * 0.7, v = 0.15 + hash(j, s, 50 + i) * 0.7;
      const x = a.x + (b.x - a.x) * u + (d.x - a.x) * v, y = a.y + (b.y - a.y) * u + (d.y - a.y) * v;
      const rr = Math.max(0.6, Math.hypot(b.x - a.x, b.y - a.y) * (0.03 + hash(j, s, 60 + i) * 0.05));
      ctx.fillStyle = `rgba(8,4,4,${0.3 * k})`; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,150,80,${Math.min(0.5, 0.25 * lit) * k})`; ctx.beginPath(); ctx.ellipse(x, y + rr * 0.45, rr * 0.8, rr * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = `rgba(255,150,80,${Math.min(0.55, 0.3 * lit) * k})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    // near plates: a branching crack network, lava showing in the deeper ones
    const span = Math.hypot(b.x - a.x, b.y - a.y);
    if (span > 120) {
      const at = (u, v) => ({ x: a.x + (b.x - a.x) * u + (d.x - a.x) * v, y: a.y + (b.y - a.y) * u + (d.y - a.y) * v });
      for (let c = 0; c < 2; c++) {
        let u = 0.1 + hash(j, s, 70 + c) * 0.8, v = 0.05;
        const pts = [at(u, v)];
        for (let st = 0; st < 5; st++) { u += (hash(j, s, 80 + c * 7 + st) - 0.5) * 0.25; v += 0.18; pts.push(at(AR.clamp(u, 0.02, 0.98), Math.min(0.98, v))); }
        const hot = hash(j, s, 90 + c) < 0.4;
        ctx.lineJoin = "round";
        ctx.strokeStyle = `rgba(6,3,3,${0.7 * k})`; ctx.lineWidth = Math.max(1, span / 160);
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
        if (hot) {
          ctx.strokeStyle = `rgba(255,${120 + (hash(j, s, 95) * 60 | 0)},40,${0.75 * k})`; ctx.lineWidth = Math.max(0.6, span / 400);
          ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
        }
        // a side branch
        const m = pts[2], e = at(AR.clamp(u + 0.2, 0, 1), 0.55);
        ctx.strokeStyle = `rgba(6,3,3,${0.55 * k})`; ctx.lineWidth = Math.max(0.8, span / 260);
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(e.x, e.y); ctx.stroke();
      }
    }
  }
  /* A lava gutter along a lower corner: a sunken molten channel with a drifting crust and glowing lips. */
  function gutter(ctx, P, A1, B1, A2, B2, za, z2, t, j, fogK) {
    // the chamfer's outer thirds are the channel's rock lips, lit hot from the lava between them
    const U = [0, 0.3, 0.7, 1];
    const pt = (A, B, u, z) => { const m = mix2(A, B, u); return P(m[0], m[1], z); };
    for (const [u0, u1, inner] of [[0, 0.3, 1], [0.7, 1, 0]]) {
      const a1 = pt(A1, B1, u0, za), b1 = pt(A1, B1, u1, za), b2 = pt(A2, B2, u1, z2), a2 = pt(A2, B2, u0, z2);
      const lg = ctx.createLinearGradient(inner ? a1.x : b1.x, inner ? a1.y : b1.y, inner ? b1.x : a1.x, inner ? b1.y : a1.y);
      lg.addColorStop(0, fogMix(70, 34, 26, fogK)); lg.addColorStop(1, fogMix(170, 70, 34, fogK));
      ctx.fillStyle = lg; quad(ctx, a1, b1, b2, a2);
    }
    const pa1 = pt(A1, B1, U[1], za), pb1 = pt(A1, B1, U[2], za), pb2 = pt(A2, B2, U[2], z2), pa2 = pt(A2, B2, U[1], z2);
    const ph = Math.sin(t * 3 + j * 0.8);
    const g = ctx.createLinearGradient(pa1.x, pa1.y, pb1.x, pb1.y);
    g.addColorStop(0, `rgb(220,${80 + 20 * ph | 0},24)`); g.addColorStop(0.5, `rgb(255,${200 + 40 * ph | 0},110)`); g.addColorStop(1, `rgb(220,${80 + 20 * ph | 0},24)`);
    ctx.fillStyle = g; quad(ctx, pa1, pb1, pb2, pa2);
    // thin crust streaks flowing toward the camera
    if (za > 0.8) {
      const fl = (t * 1.4 + hash(j, 7, 1)) % 1;
      const m = (u, v) => ({ x: pa1.x + (pb1.x - pa1.x) * u + (pa2.x - pa1.x) * v, y: pa1.y + (pb1.y - pa1.y) * u + (pa2.y - pa1.y) * v });
      ctx.strokeStyle = `rgba(90,22,8,${0.7 * (1 - fogK)})`; ctx.lineWidth = Math.max(0.6, 1.4 * pa1.s / 90);
      for (const c0 of [0.25 + hash(j, 7, 2) * 0.2, 0.6 + hash(j, 7, 3) * 0.2]) {
        const q1 = m(c0, fl * 0.5), q2 = m(c0 + 0.08, fl * 0.5 + 0.4);
        ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      }
    }
    ctx.save(); ctx.shadowColor = "rgba(255,110,30,1)"; ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(255,220,150,${0.7 * (1 - fogK * 0.6)})`; ctx.lineWidth = Math.max(0.8, 1.5 * pa1.s / 90);
    ctx.beginPath(); ctx.moveTo(pa1.x, pa1.y); ctx.lineTo(pa2.x, pa2.y); ctx.moveTo(pb1.x, pb1.y); ctx.lineTo(pb2.x, pb2.y); ctx.stroke();
    ctx.restore();
  }
  /* A stalactite hanging from an upper corner, lit from below by the lava. */
  function stalactite(ctx, P, r, f, z, fogK, j) {
    const m = mix2(r[f], r[(f + 1) % 8], 0.3 + hash(j, 3, 1) * 0.4);
    const len = 0.45 + hash(j, 3, 2) * 0.5, w = 0.11 + hash(j, 3, 3) * 0.06;
    const inx = -Math.sign(m[0]) * 0.12;
    const L = P(m[0] - w, m[1], z), Rr = P(m[0] + w, m[1], z), T = P(m[0] + inx, m[1] - len, z), B = P(m[0], m[1], z + 0.18);
    ctx.fillStyle = fogMix(30, 22, 24, fogK);
    ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(B.x, B.y); ctx.lineTo(Rr.x, Rr.y); ctx.lineTo(T.x, T.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(255,130,60,${0.55 * (1 - fogK)})`; ctx.lineWidth = Math.max(0.8, 1.6 * T.s / 90);
    ctx.beginPath(); ctx.moveTo(Math.sign(m[0]) > 0 ? L.x : Rr.x, Math.sign(m[0]) > 0 ? L.y : Rr.y); ctx.lineTo(T.x, T.y); ctx.stroke();
    ctx.fillStyle = `rgba(255,190,120,${0.6 * (1 - fogK)})`; ctx.beginPath(); ctx.arc(T.x, T.y + 2, Math.max(0.6, T.s * 0.012), 0, Math.PI * 2); ctx.fill();
  }
  function rim(ctx, P, r, z) {
    if (z < 0.3) return;
    ctx.strokeStyle = "rgba(255,200,120,.55)"; ctx.lineWidth = Math.max(1, 3 * P(0, 0, z).s / 90);
    ctx.beginPath(); r.forEach(([x, y], i) => { const q = P(x, y, z); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.stroke();
  }
  function lavaQuad(ctx, a, b, c, d, t, j, s, fogK, za) {
    const g = ctx.createLinearGradient(a.x, a.y, d.x, d.y);
    const ph = Math.sin(t * 2.4 + j * 0.9 + s);
    g.addColorStop(0, `rgb(255,${Math.round(150 + 50 * ph)},60)`); g.addColorStop(1, `rgb(240,${Math.round(90 + 30 * ph)},30)`);
    ctx.fillStyle = g; quad(ctx, a, b, c, d);
    // dark crust islands drifting on it
    // laid in the pool's own plane, so close up they lie flat on it instead of reading as holes (round 4's closer camera)
    if (za > 1.2 && hash(j, s, 21) < 0.75) {
      const pt = (u, v) => { const x1 = a.x + (b.x - a.x) * u, y1 = a.y + (b.y - a.y) * u, x2 = d.x + (c.x - d.x) * u, y2 = d.y + (c.y - d.y) * u; return [x1 + (x2 - x1) * v, y1 + (y2 - y1) * v]; };
      const u0 = 0.15 + hash(j, s, 22) * 0.45, v0 = 0.1 + hash(j, s, 23) * 0.5, du = 0.22 + hash(j, s, 24) * 0.15, dv = 0.2 + hash(j, s, 26) * 0.15;
      const ring6 = [[0.1, 0], [0.7, 0.05], [1, 0.45], [0.8, 1], [0.25, 0.9], [0, 0.4]].map(([x, y]) => pt(u0 + x * du, v0 + y * dv));
      ctx.fillStyle = `rgba(70,20,10,${0.75 * (1 - fogK)})`; ctx.beginPath(); ring6.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(255,210,120,${0.65 * (1 - fogK)})`; ctx.lineWidth = 1.2; ctx.stroke();
      // a bubble swelling and bursting beside it
      const bp = (t * 0.9 + hash(j, s, 25)) % 1, bq = pt(u0 + du * 1.4, v0 + dv * 0.5);
      const rr = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y) * 0.05);
      ctx.strokeStyle = `rgba(255,240,180,${(1 - bp) * 0.8 * (1 - fogK)})`;
      ctx.beginPath(); ctx.arc(bq[0], bq[1], Math.max(0.8, rr * bp), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,240,190,${0.18 + 0.12 * ph})`; quad(ctx, a, b, c, d);
  }
  function quad(ctx, a, b, c, d) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
  function mix2(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  function rot(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }
  function fogMix(r, g, b, k) {
    r = Math.min(255, r); g = Math.min(255, g); b = Math.min(255, b);
    return `rgb(${Math.round(r + (FOG[0] - r) * k)},${Math.round(g + (FOG[1] - g) * k)},${Math.round(b + (FOG[2] - b) * k)})`;
  }
  R.rot = rot; R.HERO_Z = HERO_Z; R.SPEED = SPEED; R.S = S_;
})();
/* High Rise, round 2: today's look upgraded. The tall tower tapering to its top, the night city and river at its
   foot, the crane's lattice jib with the trolley's light cone on the hanging block. NEXT and the counts sit in a slim
   row above the play area (the page draws it). The tower is drawn closer than today so the block is about 13 % of
   the width. */
(function () {
  "use strict";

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
      if (cache.size >= 4) cache.clear(); cache.set(key, c);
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
    const water = o.ground ?? H * 0.93 + cam;
    skyline(ctx, W, water - 4 + cam * -0.55, H * 0.3, 7, ["#2A2860", "#232153"], 0.35, lit * 0.7, o.wave, t);
    skyline(ctx, W, water, H * 0.2, 12, ["#141434", "#0E0E28"], 0.85, lit, o.wave, t);
    if (o.ground == null && water < H) {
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
/* Grappler, round 2: round 1's zoom and camera in today's darker jungle (deep greens, moonlit mist, warm lantern pools).
   Round 1: a lit prehistoric jungle, zoomed in so Captain Joulz is big. The camera holds still while
   he swings a stretch and moves on only once he lands on its platform. Grabbable vines glow; a sliding vine rides a
   track with end stops. */
(function () {
  "use strict";

  const G = (AR.grap = {});

  G.layout = function (W, H) {
    const D = W * 0.8;
    return {
      D, W, H,
      hero: W * 0.31,
      plat: H * 0.68, water: H * 0.84, canopy: H * 0.13,
      x0: W * 0.13,
      v1: { x: W * 0.43, L: H * 0.31 },
      v2: { x0: W * 0.62, x1: W * 0.84, L: H * 0.28 },
      gate: { x: W * 0.6, y: H * 0.36 },
    };
  };

  /* Background layers, drawn in screen space with parallax on the camera x. */
  G.back = function (ctx, W, H, camX, t, o) {
    o = o || {};
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0B2A22"); sky.addColorStop(0.35, "#0E3A2E"); sky.addColorStop(0.7, "#0A2C25"); sky.addColorStop(1, "#061A17");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // a cool moon glow high in the canopy and faint shafts through the mist
    const sx = W * 0.72, sy = H * 0.04;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.9);
    sg.addColorStop(0, "rgba(190,236,210,.32)"); sg.addColorStop(0.25, "rgba(120,200,170,.1)"); sg.addColorStop(1, "rgba(120,200,170,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const a = 0.3 + i * 0.13 + Math.sin(t * 0.3 + i) * 0.02;
      ctx.fillStyle = `rgba(160,230,200,${0.025 + (i % 2) * 0.02})`;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx - Math.sin(a) * H * 1.4 - 20, sy + Math.cos(a) * H * 1.4);
      ctx.lineTo(sx - Math.sin(a + 0.05) * H * 1.4 + 20, sy + Math.cos(a + 0.05) * H * 1.4);
      ctx.fill();
    }
    ctx.restore();
    // far jungle silhouettes (layer 1), far trunks, mid trunks and hanging roots (layers 2 and 3)
    layerTrunks(ctx, W, H, camX * 0.18, ["rgba(16,58,46,.9)", "rgba(30,84,66,.8)", "rgba(12,48,38,.9)"], 23, 9, 0.84);
    layerTrees(ctx, W, H, camX * 0.25, H * 0.5, "#14453A", 0.85, 3, 80);
    layerTrunks(ctx, W, H, camX * 0.5, ["rgba(8,30,24,.95)", "rgba(34,80,58,.9)", "rgba(6,24,20,.95)"], 11, 22, 0.86);
    layerTrees(ctx, W, H, camX * 0.5, H * 0.66, "#0D3329", 0.95, 5, 64);
    roots(ctx, W, H, camX * 0.6, t);
    // mist banks low down
    for (let k = 0; k < 3; k++) {
      const y = H * (0.6 + k * 0.08);
      const mg = ctx.createLinearGradient(0, y - 30, 0, y + 30);
      mg.addColorStop(0, "rgba(150,210,190,0)"); mg.addColorStop(0.5, `rgba(150,210,190,${0.06 + k * 0.02})`); mg.addColorStop(1, "rgba(150,210,190,0)");
      ctx.fillStyle = mg; ctx.fillRect(0, y - 30, W, 60);
    }
  };
  function roots(ctx, W, H, off, t) {
    const r = AR.rng(77);
    ctx.save(); ctx.lineCap = "round";
    for (let i = 0; i < 16; i++) {
      const wx = i * 90 + r() * 40, x = ((wx - off) % 1440 + 1440) % 1440 - 40, len = H * (0.15 + r() * 0.3);
      if (x > W + 40) continue;
      ctx.strokeStyle = "rgba(20,60,40,.8)"; ctx.lineWidth = 2 + r() * 2;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + Math.sin(t * 0.7 + i) * 8, len * 0.6, x + Math.sin(t * 0.5 + i) * 4, len); ctx.stroke();
    }
    ctx.restore();
  }
  function layerTrees(ctx, W, H, off, base, col, a, seed, step) {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, H);
    const span = 2000;
    for (let x = -step; x <= W + step; x += step / 4) {
      const wx = x + off;
      const h = 40 + 30 * Math.sin(wx * 0.011 + seed) + 22 * Math.sin(wx * 0.031 + seed * 2) + 14 * Math.abs(Math.sin(wx * 0.07));
      ctx.lineTo(x, base - h);
    }
    ctx.lineTo(W + step, H); ctx.fill(); ctx.restore();
  }
  function layerTrunks(ctx, W, H, off, cols, seed, wmax, bottom) {
    const r = AR.rng(seed);
    const n = 14;
    for (let i = 0; i < n; i++) {
      const wx = i * 150 + r() * 60;
      let x = ((wx - off) % (n * 150) + n * 150) % (n * 150) - 60;
      if (x > W + 60) continue;
      const w = 10 + r() * wmax;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, cols[0]); g.addColorStop(0.35, cols[1]); g.addColorStop(1, cols[2]);
      ctx.fillStyle = g; ctx.fillRect(x, 0, w, H * bottom);
      // moss rings and bark lines
      ctx.fillStyle = "rgba(90,150,90,.12)";
      for (let k = 0; k < 6; k++) ctx.fillRect(x, H * (0.12 + k * 0.13), w, 3);
    }
  }

  /* The canopy branch along the top, the water at the bottom (moving), platforms, gates, vines: world space. */
  G.canopy = function (ctx, W, H, camX, L, t) {
    // thick mossy branch
    ctx.save();
    ctx.translate(-camX, 0);
    const x0 = Math.floor(camX / 40) * 40 - 80, x1 = camX + W + 80;
    ctx.fillStyle = "#24180F";
    ctx.beginPath(); ctx.moveTo(x0, L.canopy - 14);
    for (let x = x0; x <= x1; x += 40) ctx.lineTo(x, L.canopy - 14 + Math.sin(x * 0.02) * 4);
    for (let x = x1; x >= x0; x -= 40) ctx.lineTo(x, L.canopy + 12 + Math.sin(x * 0.02) * 4);
    ctx.fill();
    ctx.fillStyle = "rgba(190,236,210,.18)"; ctx.fillRect(x0, L.canopy - 14, x1 - x0, 3);
    // leaves on the branch
    const r = AR.rng(3);
    for (let x = x0; x <= x1; x += 22) {
      const k = Math.sin(x * 0.37) * 0.5 + 0.5;
      ctx.fillStyle = k > 0.5 ? "#1F5A34" : "#17482B";
      ctx.beginPath(); ctx.ellipse(x, L.canopy - 18 + Math.sin(x) * 6, 22, 11, Math.sin(x * 3) * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(170,230,190,.18)";
      ctx.beginPath(); ctx.ellipse(x - 4, L.canopy - 22 + Math.sin(x) * 6, 12, 4, Math.sin(x * 3) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };
  G.water = function (ctx, W, H, camX, L, t) {
    const y = L.water;
    const g = ctx.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, "#1C5A56"); g.addColorStop(0.3, "#0F3B3D"); g.addColorStop(1, "#061C21");
    ctx.fillStyle = g; ctx.fillRect(0, y, W, H - y);
    // surface line and ripples moving downstream
    ctx.strokeStyle = "rgba(170,236,220,.45)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, y + Math.sin((x + camX) * 0.05 + t * 2.4) * 2.2);
    ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const rx = (((i * 97 + camX * 0.0) - t * 22) % (W + 60) + W + 60) % (W + 60) - 30;
      const ry = y + 14 + ((i * 37) % Math.max(20, H - y - 24));
      ctx.fillStyle = `rgba(200,250,240,${0.12 + (i % 3) * 0.05})`;
      ctx.fillRect(rx, ry, 14 + (i % 4) * 6, 1.6);
    }
  };
  G.platform = function (ctx, x, top, H, L) {
    const w = L.W * 0.27;
    // the post down into the water
    const pg = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    pg.addColorStop(0, "#3B2616"); pg.addColorStop(0.4, "#7A5532"); pg.addColorStop(1, "#2E1D11");
    ctx.fillStyle = pg; ctx.fillRect(x - 15, top, 30, H - top);
    // plank top
    ctx.fillStyle = "#8C6238"; ctx.fillRect(x - w / 2, top, w, 12);
    ctx.fillStyle = "#C4945D"; ctx.fillRect(x - w / 2, top, w, 3);
    ctx.fillStyle = "#4E8F3E"; ctx.fillRect(x - w / 2, top + 10, w, 4);
    for (let k = -2; k <= 2; k++) { ctx.fillStyle = "rgba(40,24,12,.5)"; ctx.fillRect(x + k * w * 0.18, top + 2, 1.5, 9); }
    // a lantern so the target reads
    ctx.save(); ctx.shadowColor = "rgba(255,210,120,.9)"; ctx.shadowBlur = 12;
    ctx.fillStyle = "#FFD98A"; ctx.beginPath(); ctx.arc(x + w * 0.42, top - 12, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#3B2616"; ctx.fillRect(x + w * 0.42 - 1, top - 8, 2, 8);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const lg = ctx.createRadialGradient(x + w * 0.42, top - 12, 0, x + w * 0.42, top - 12, w * 0.9);
    lg.addColorStop(0, "rgba(255,200,110,.32)"); lg.addColorStop(1, "rgba(255,180,90,0)");
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x + w * 0.42, top - 12, w * 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  /* A vine from an anchor to its grab ring. glow: 0..1 (grabbable). */
  G.vine = function (ctx, ax, ay, rx, ry, glow, t, held) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2F5E22"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(ax, ay);
    const mx = (ax + rx) / 2 + (held ? 0 : Math.sin(t * 1.3) * 6), my = (ay + ry) / 2;
    ctx.quadraticCurveTo(mx, my, rx, ry); ctx.stroke();
    ctx.strokeStyle = "#6DAE45"; ctx.lineWidth = 2.2; ctx.stroke();
    // leaves along it
    for (let k = 1; k < 6; k++) {
      const u = k / 6, x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * rx, y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * ry;
      ctx.fillStyle = "#4C9A3A"; ctx.beginPath(); ctx.ellipse(x + (k % 2 ? 6 : -6), y, 6, 3, k % 2 ? 0.6 : -0.6, 0, Math.PI * 2); ctx.fill();
    }
    if (!held) {
      // the grab loop
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      if (glow > 0) {
        ctx.shadowColor = `rgba(255,224,120,${glow})`; ctx.shadowBlur = 18 + pulse * 10;
        ctx.strokeStyle = `rgba(255,232,150,${0.35 * glow})`; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(rx, ry + 9, 12 + pulse * 3, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.shadowBlur = glow > 0 ? 10 : 0;
      ctx.strokeStyle = glow > 0 ? "#FFE08A" : "rgba(160,190,140,.6)"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(rx, ry + 9, 11, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  };
  /* The sliding vine's track: a bamboo rail under the branch with stops at both ends and the trolley. */
  G.track = function (ctx, x0, x1, y, ax) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2B1A0E"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(x0 - 10, y); ctx.lineTo(x1 + 10, y); ctx.stroke();
    ctx.strokeStyle = "#C9A35E"; ctx.lineWidth = 5; ctx.stroke();
    // the travel line itself, bright and dashed, so the path is obvious
    ctx.setLineDash([6, 5]); ctx.strokeStyle = "#FFF2C4"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
    for (const x of [x0 - 10, x1 + 10]) {
      ctx.fillStyle = "#2B1A0E"; ctx.fillRect(x - 4, y - 11, 8, 22);
      ctx.fillStyle = "#E2C07A"; ctx.fillRect(x - 2, y - 9, 4, 18);
    }
    // trolley
    ctx.fillStyle = "#3A3F47"; ctx.fillRect(ax - 9, y - 7, 18, 12);
    ctx.fillStyle = "#E2C07A"; ctx.beginPath(); ctx.arc(ax - 5, y - 6, 3, 0, Math.PI * 2); ctx.arc(ax + 5, y - 6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  G.gate = function (ctx, x, y, passed, t) {
    ctx.save();
    ctx.strokeStyle = passed ? "rgba(255,236,170,.25)" : "#F6D77E"; ctx.lineWidth = 4;
    ctx.shadowColor = "rgba(246,215,126,.8)"; ctx.shadowBlur = passed ? 0 : 12;
    ctx.beginPath(); ctx.ellipse(x, y, 9, 26, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  };
  /* Fireflies and pollen in front (layer 3). */
  G.motes = function (ctx, W, H, t) {
    const r = AR.rng(41);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 22; i++) {
      const x = (r() * W + Math.sin(t * 0.6 + i) * 14), y = H * (0.2 + r() * 0.6) + Math.cos(t * 0.8 + i * 2) * 10;
      const a = 0.35 + 0.4 * Math.sin(t * 3 + i);
      if (a <= 0) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
      g.addColorStop(0, `rgba(230,255,150,${a})`); g.addColorStop(1, "rgba(200,255,120,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  /* A pterodactyl (side on), wings by phase. */
  G.ptero = function (ctx, x, y, s, ph, face) {
    ctx.save(); ctx.translate(x, y); ctx.scale(face || 1, 1);
    const fl = Math.sin(ph);
    ctx.fillStyle = "#5A3A3A";
    ctx.beginPath(); ctx.moveTo(-10 * s, 0); ctx.quadraticCurveTo(-34 * s, -26 * s * fl - 4 * s, -60 * s, -6 * s * fl + 4 * s); ctx.lineTo(-16 * s, 6 * s); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.quadraticCurveTo(34 * s, -26 * s * fl - 4 * s, 60 * s, -6 * s * fl + 4 * s); ctx.lineTo(16 * s, 6 * s); ctx.fill();
    ctx.fillStyle = "#7A4E44"; ctx.beginPath(); ctx.ellipse(0, 2 * s, 18 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    // head and crest
    ctx.beginPath(); ctx.moveTo(14 * s, -2 * s); ctx.lineTo(40 * s, 2 * s); ctx.lineTo(16 * s, 6 * s); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14 * s, -2 * s); ctx.lineTo(4 * s, -14 * s); ctx.lineTo(18 * s, 2 * s); ctx.fill();
    ctx.fillStyle = "#FFD27A"; ctx.beginPath(); ctx.arc(20 * s, 0, 1.8 * s, 0, Math.PI * 2); ctx.fill();
    // talons
    ctx.strokeStyle = "#3A2420"; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(-4 * s, 9 * s); ctx.lineTo(-6 * s, 18 * s); ctx.moveTo(4 * s, 9 * s); ctx.lineTo(4 * s, 18 * s); ctx.stroke();
    ctx.restore();
  };


})();
/* Grappler, round 3: round 2's dark jungle art and lighting, drawn at today's zoom. Today's world is 390 x 730 (swingRev
   9 onwards) fitted to the box, so a screen px is about a world px: the hero is about 24 px tall, vines hang about 300
   px from the canopy, the water runs along the bottom. Round 3 keeps that scale (the hero 36 px, a touch bigger so the
   new art reads) so the size of the map and the length of every swing come back. The camera still holds while he
   swings a stretch and moves on once he lands. Builds on round 2's AR.grap (backdrop layers, canopy, water, motes). */
(function () {
  "use strict";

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
    const w = L.W * 0.17, h = L.thickness ?? 8.5;
    const pg = ctx.createLinearGradient(x - 6, 0, x + 6, 0);
    pg.addColorStop(0, "#2E1D11"); pg.addColorStop(0.4, "#6A4A2C"); pg.addColorStop(1, "#24170D");
    ctx.fillStyle = pg; ctx.fillRect(x - 7, top, 14, H - top);
    // bands of moss and rope up the post
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? "rgba(90,150,90,.22)" : "rgba(200,170,110,.25)"; ctx.fillRect(x - 7, top + 18 + k * 34, 14, 3); }
    ctx.fillStyle = "#7C5631"; ctx.fillRect(x - w / 2, top, w, h-1.5);
    ctx.fillStyle = "#C4945D"; ctx.fillRect(x - w / 2, top, w, 2);
    ctx.fillStyle = "#3F7A34"; ctx.fillRect(x - w / 2, top + h-2.5, w, 2.5);
    for (let k = -2; k <= 2; k++) { ctx.fillStyle = "rgba(40,24,12,.5)"; ctx.fillRect(x + k * w * 0.18, top + 1.5, 1, h-3.5); }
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

})();
(function () {
  "use strict";

  const FX = (AR.fin = {});
  FX.MOMENT = 4.4;
  FX.PERIOD = 7.6;

  /* A gentle camera shake, the same on every frame for the same t. */
  function shake(ctx, amt, t) {
    if (amt <= 0) return;
    ctx.translate(Math.sin(t * 91) * amt + Math.sin(t * 37) * amt * 0.5, Math.cos(t * 83) * amt * 0.7);
  }
  function sparks(ctx, X, Y, k, n, spread, col, seed) {
    if (k <= 0 || k >= 1) return;
    const r = AR.rng(seed || 3);
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, sp = spread * (0.4 + r() * 0.6);
      const x = X + Math.cos(a) * sp * k, y = Y + Math.sin(a) * sp * k + 60 * k * k;
      ctx.fillStyle = col.replace("A", String(1 - k));
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    ctx.restore();
  }

  /* ---------------- Grappler ---------------- */
  FX.grap = function (p, t, win) {
    const G = AR.grap, ctx = p.ctx, W = p.W, H = p.H;
    const L = G.layout(W, H);
    G.back(ctx, W, H, 0, t);
    G.canopy(ctx, W, H, 0, L, t);
    G.water(ctx, W, H, 0, L, t);
    const S = L.hero;
    const ax = W * 0.42, ay = L.canopy, len = H * 0.33;
    if (win) {
      // the last swing, then the landing on the final platform with the flag
      const px = W * 0.76;
      G.platform(ctx, px, L.plat, H, L);
      // the finish flag
      ctx.fillStyle = "#3B2616"; ctx.fillRect(px + W * 0.08, L.plat - 64, 3, 64);
      ctx.fillStyle = "#F6D77E"; ctx.beginPath(); ctx.moveTo(px + W * 0.08 + 3, L.plat - 64); ctx.lineTo(px + W * 0.08 + 30 + Math.sin(t * 6) * 3, L.plat - 56); ctx.lineTo(px + W * 0.08 + 3, L.plat - 48); ctx.fill();
      G.platform(ctx, W * 0.1, L.plat, H, L);
      let hx, hy, pose, held = t < 1.0;
      const ph = -0.75 + AR.ease(Math.min(t, 1.0)) * 1.25;
      const rx = ax + Math.sin(ph) * len, ry = ay + Math.cos(ph) * len;
      G.vine(ctx, ax, ay, held ? rx : ax + Math.sin(Math.sin(t * 2) * 0.3) * len, held ? ry : ay + len, held ? 0 : 0.6, t, held);
      if (held) { hx = rx; hy = ry; pose = AR.pose("hang"); AR.captain(ctx, hx, hy, S, pose, { anchor: "hand", t, wind: 0.5 }); }
      else {
        const k = AR.seg(t, 1.0, 1.7);
        const sx = rx, sy = ry + S * 0.95, ex = px, ey = L.plat;
        hx = AR.lerp(sx, ex, k); hy = AR.lerp(sy, ey, k) - Math.sin(k * Math.PI) * H * 0.12;
        pose = k < 1 ? AR.pose("jump") : AR.mixPose(AR.pose("stand"), AR.pose("win"), AR.seg(t, 1.8, 2.2));
        AR.captain(ctx, hx, hy, S, pose, { t, wind: 0.4 });
        if (k >= 1) {
          const kk = AR.seg(t, 1.7, 3.2);
          sparks(ctx, ex, ey - S * 0.5, kk, 40, W * 0.4, "rgba(246,215,126,A)", 5);
          AR.pop(ctx, "COURSE CLEAR", W * 0.5, H * 0.3, AR.seg(t, 1.9, 3.8), { size: 18 });
        }
      }

      G.motes(ctx, W, H, t);
      return;
    }
    // loss: the pterodactyl swoops in and snatches him off the vine
    G.platform(ctx, W * 0.1, L.plat, H, L);
    const grab = 1.5;
    const ph = Math.sin(t * 2.2) * 0.55;
    const rx = ax + Math.sin(ph) * len, ry = ay + Math.cos(ph) * len;
    const pteroPath = (tt) => {
      if (tt < grab) { const k = AR.ease(tt / grab); return { x: AR.lerp(W * 1.3, rx, k), y: AR.lerp(-H * 0.05, ry - S * 0.3, k) }; }
      const k = AR.seg(tt, grab, grab + 3.4);
      return { x: AR.lerp(rx, -W * 0.3, k * k), y: AR.lerp(ry - S * 0.3, H * 0.02, Math.sqrt(k)) };
    };
    const pt = pteroPath(t);
    const gx = t < grab ? rx : rx, gy = t < grab ? ry : ry;
    G.vine(ctx, ax, ay, t < grab ? rx : ax + Math.sin(Math.sin(t * 4) * 0.4) * len, t < grab ? ry : ay + len, 0.4, t, t < grab);
    // the shadow sweeping over him first
    if (t > 0.6 && t < grab) { ctx.fillStyle = `rgba(0,0,0,${0.2 * AR.seg(t, 0.6, grab)})`; ctx.beginPath(); ctx.ellipse(pt.x, L.plat + 20, 70, 12, 0, 0, Math.PI * 2); ctx.fill(); }
    const sz = W / 260;
    G.ptero(ctx, pt.x, pt.y, sz, t * 9, t < grab ? -1 : -1);
    if (t < grab) AR.captain(ctx, gx, gy, S, AR.pose("hang"), { anchor: "hand", t, wind: 0.5 });
    else AR.captain(ctx, pt.x + 4 * sz, pt.y + 14 * sz, S, AR.pose("fall"), { anchor: "hand", t, wind: 0.9, rot: Math.sin(t * 6) * 0.2 });

    if (t > grab) for (let i = 0; i < 8; i++) { const u = AR.seg(t, grab + i * 0.05, grab + 1.3); if (u > 0 && u < 1) { ctx.fillStyle = `rgba(90,170,70,${1 - u})`; ctx.fillRect(rx + Math.sin(i * 3) * 30 * u, ry + u * 120, 5, 3); } }
    AR.pop(ctx, "SNATCHED", W * 0.62, H * 0.5, AR.seg(t, grab + 0.1, grab + 1.7), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
    G.motes(ctx, W, H, t);
  };

  /* ---------------- Moon Climb ---------------- */
  FX.moon = function (p, t, win) {
    const M = AR.moon, ctx = p.ctx, W = p.W, H = p.H;
    const L = M.layout(W, H);
    const bw = L.bw, bh = L.bh;
    if (win) {
      // the walls fall away below; lanterns rise round him to the full moon
      const k = AR.ease(AR.seg(t, 0, 3.4));
      const camY = k * H * 1.2;
      M.sky(ctx, W, H, L, camY, t, { moonY: -H * 0.05 + k * H * 0.05, moonR: W * (0.2 + 0.16 * k) });
      ctx.save(); ctx.translate(0, camY); M.walls(ctx, L, camY, t); ctx.restore();
      const r = AR.rng(6);
      for (let i = 0; i < 18; i++) {
        const x = W * (0.08 + r() * 0.84), base = H * (0.6 + r() * 0.8), sp = 60 + r() * 60;
        const y = base - (t + 1) * sp + k * H * 0.3;
        if (y < -20 || y > H + 20) continue;
        M.lantern(ctx, x, y, t, 0.8 + r() * 0.7);
      }
      // he rides the last lantern up and stands in front of the moon
      const hx = W * 0.5, hy = AR.lerp(H * 0.86, H * 0.58, k);
      M.lantern(ctx, hx, hy - bh - 14, t, 1.6);
      ctx.strokeStyle = "rgba(60,34,16,.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx, hy - bh - 2); ctx.lineTo(hx, hy - bh); ctx.stroke();
      const pose = t < 3.4 ? AR.pose("hang") : AR.mixPose(AR.pose("hang"), AR.pose("win"), AR.seg(t, 3.4, 3.8));
      M.ninja(ctx, { x: hx - bw / 2, y: hy - bh, w: bw, h: bh }, pose, 1, t, { showBox: false });

      AR.pop(ctx, "MOON REACHED", W / 2, H * 0.2, AR.seg(t, 3.0, 4.6), { size: 18 });
      return;
    }
    // loss: struck off the wall, he falls past the camera while the walls rush up
    const fallK = AR.seg(t, 0.8, 4.2);
    const camY = -fallK * fallK * H * 1.6;
    M.sky(ctx, W, H, L, camY, t);
    M.walls(ctx, L, camY, t);
    // speed streaks
    if (fallK > 0) { ctx.strokeStyle = `rgba(220,230,255,${0.25 * fallK})`; ctx.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const x = L.xL + ((i * 37) % (L.xR - L.xL)); const y = ((i * 97 - camY * 2) % H + H) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40 * fallK); ctx.stroke(); } }
    // the blade that struck him
    if (t < 1.4) M.katana(ctx, L, 1, H * 0.42);
    const scale = 1 + fallK * fallK * 2.2;
    const hx = L.xR - bw * 0.6 - fallK * W * 0.28, hy = H * 0.5 + fallK * H * 0.3;
    const box = { x: hx - (bw * scale) / 2, y: hy - bh * scale, w: bw * scale, h: bh * scale };
    if (t < 0.8) M.ninja(ctx, { x: L.xR - bw - 2, y: H * 0.5 - bh, w: bw, h: bh }, AR.pose("cling"), -1, t, { showBox: false });
    else {
      ctx.save(); ctx.globalAlpha = 1 - AR.seg(t, 3.8, 4.4);
      ctx.translate(box.x + box.w / 2, box.y + box.h / 2); ctx.rotate((t - 0.8) * 1.6);
      M.ninja(ctx, { x: -box.w / 2, y: -box.h / 2, w: box.w, h: box.h }, AR.pose("fall"), -1, t, { showBox: false });
      ctx.restore();
    }
    if (t > 0.75 && t < 1.1) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - AR.seg(t, 0.75, 1.1))})`; ctx.fillRect(0, 0, W, H); }

    AR.pop(ctx, "KNOCKED OFF", W * 0.5, H * 0.84, AR.seg(t, 0.9, 2.6), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });
  };


})();
(function () {
  "use strict";
  const FX = AR.fin;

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

  /* ---------------- Grappler, in the dark jungle: a proper win ---------------- */
  const grapLoss = FX.grap;
  FX.grap = function (p, t, win) {
    if (!win) return grapLoss(p, t, false);
    const G = AR.grap, ctx = p.ctx, W = p.W, H = p.H;
    const L = G.layout(W, H);
    G.back(ctx, W, H, 0, t);
    G.canopy(ctx, W, H, 0, L, t);
    G.water(ctx, W, H, 0, L, t);
    const S = L.hero;
    const ax = W * 0.36, ay = L.canopy, len = H * 0.33;
    const px = W * 0.76, land = 1.7;
    G.platform(ctx, W * 0.08, L.plat, H, L);
    G.platform(ctx, px, L.plat, H, L);
    // the finish deck: two posts, a garland of lanterns that light one by one, a gold pennant
    const pw = W * 0.34, postH = S * 1.7;
    const lx = px - pw * 0.55, rx = px + pw * 0.55;
    for (const x of [lx, rx]) {
      ctx.fillStyle = "#2B1B10"; ctx.fillRect(x - 3, L.plat - postH, 6, postH);
      ctx.fillStyle = "#5A3A20"; ctx.fillRect(x - 3, L.plat - postH, 2, postH);
    }
    ctx.strokeStyle = "#3E5A2A"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, L.plat - postH); ctx.quadraticCurveTo(px, L.plat - postH + 40, rx, L.plat - postH); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.5) / 5, x = AR.lerp(lx, rx, u), y = L.plat - postH + 40 * 2 * u * (1 - u) + 6;
      const on = AR.seg(t, land + 0.15 * i, land + 0.15 * i + 0.25);
      if (on > 0) { const g = ctx.createRadialGradient(x, y, 0, x, y, 28); g.addColorStop(0, `rgba(255,200,110,${0.5 * on})`); g.addColorStop(1, "rgba(255,200,110,0)"); ctx.fillStyle = g; ctx.fillRect(x - 28, y - 28, 56, 56); }
      ctx.fillStyle = on > 0 ? `rgb(255,${190 + 40 * on},${110 + 60 * on})` : "#5A3D22";
      ctx.beginPath(); ctx.ellipse(x, y, 4, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2B1B10"; ctx.fillRect(x - 3, y - 7, 6, 2);
    }
    ctx.fillStyle = "#2B1B10"; ctx.fillRect(rx + 10, L.plat - postH - 30, 3, postH + 30);
    ctx.fillStyle = "#F2C75C"; ctx.beginPath(); ctx.moveTo(rx + 13, L.plat - postH - 30); ctx.lineTo(rx + 42 + Math.sin(t * 6) * 3, L.plat - postH - 22); ctx.lineTo(rx + 13, L.plat - postH - 14); ctx.fill();
    // the deck's light pool grows once he lands
    const glow = AR.seg(t, land, land + 1.2);
    if (glow > 0) {
      const g = ctx.createRadialGradient(px, L.plat - S * 0.4, 0, px, L.plat - S * 0.4, W * 0.55);
      g.addColorStop(0, `rgba(255,205,120,${0.35 * glow})`); g.addColorStop(1, "rgba(255,205,120,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // the last swing and the leap
    const held = t < 1.0;
    const ph = -0.75 + AR.ease(Math.min(t, 1.0)) * 1.25;
    const vx = ax + Math.sin(ph) * len, vy = ay + Math.cos(ph) * len;
    G.vine(ctx, ax, ay, held ? vx : ax + Math.sin(Math.sin(t * 2) * 0.3) * len, held ? vy : ay + len, held ? 1 : 0.3, t, held);
    if (held) AR.captain(ctx, vx, vy, S, AR.pose("hang"), { anchor: "hand", t, wind: 0.5 });
    else {
      const k = AR.seg(t, 1.0, land);
      const hx = AR.lerp(vx, px, k), hy = AR.lerp(vy + S * 0.95, L.plat, k) - Math.sin(k * Math.PI) * H * 0.14;
      const pose = k < 1 ? AR.pose("tuck") : AR.mixPose(AR.pose("brace"), AR.pose("win"), AR.seg(t, land + 0.1, land + 0.5));
      AR.captain(ctx, hx, hy, S, pose, { t, wind: 0.4 });
      if (k >= 1) {
        // fireflies gather into a swirl round him, then burst gold
        const sw = AR.seg(t, land, land + 1.4);
        for (let i = 0; i < 26; i++) {
          const a = i / 26 * Math.PI * 2 + t * 2.2, rr = S * (1.6 - sw * 0.9) + Math.sin(i * 3) * 8;
          const x = px + Math.cos(a) * rr, y = L.plat - S * 0.55 + Math.sin(a) * rr * 0.55;
          ctx.fillStyle = `rgba(220,255,150,${0.8 * (1 - AR.seg(t, land + 1.4, land + 1.8))})`; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
        }
        burst(ctx, px, L.plat - S * 0.55, AR.seg(t, land + 1.4, land + 2.8), 46, W * 0.42, "rgba(246,215,126,A)", 5, 40);
        AR.pop(ctx, "LANDED", px - S * 0.9, L.plat - S * 1.3, AR.seg(t, land, land + 1.1), { size: 15, color: "#FFFFFF", glow: "rgba(255,255,255,.5)" });
        AR.pop(ctx, "COURSE CLEAR", W * 0.5, H * 0.26, AR.seg(t, land + 1.3, land + 2.9), { size: 18 });
      }
    }

    G.motes(ctx, W, H, t);
  };

  /* ---------------- High Rise, today's tower upgraded ---------------- */
  FX.rise = function (p, t, win) {
    const R = AR.rise2, ctx = p.ctx, W = p.W, H = p.H;
    if (!p.finRun) p.finRun = R.run(W, H, []);
    const run = p.finRun, fh = run.fh, n0 = run.floors.length, topY = H * 0.42;
    const landT = 0.8;
    const cam = win ? AR.ease(AR.seg(t, landT, landT + 0.45)) : 0;
    const camPx = cam * fh + (win ? AR.ease(AR.seg(t, 1.4, 3.6)) * H * 0.08 : 0);
    R.sky(ctx, W, H, t);
    const wave = win ? AR.seg(t, 1.3, 3.6) : null;
    R.city(ctx, W, H, camPx, t, win ? { lit: 0.42 + 0.5 * wave, wave } : { lit: 0.3 });
    const water = H * 0.93 + camPx;
    const Y = (i) => topY + (n0 - 1 + cam - i) * fh + (camPx - cam * fh);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, water); ctx.clip();
    for (let i = 0; i < n0; i++) {
      const f = run.floors[i], y = Y(i);
      if (y > water || y < -fh) continue;
      const lit = win && wave > 0 ? Math.min(1, 0.7 + wave * 0.6) : 0.7;
      R.block(ctx, f.x, y, f.w, fh, { gold: f.gold, seed: f.seed + (win && wave > (n0 - i) / n0 ? 100 : 0), glow: win && f.gold && wave > 0.3 });
      void lit;
    }
    ctx.restore();
    const top = run.floors[n0 - 1];
    const bw = top.w;
    if (win) {
      const k = AR.seg(t, 0.15, landT);
      const y = AR.lerp(topY - fh * 7, Y(n0), k * k);
      R.crane(ctx, W, 16, top.x + bw / 2, t, k < 1 ? { x: top.x + bw / 2, y: y + fh, w: bw * 0.75 } : null);
      R.block(ctx, top.x, y, bw, fh, { gold: true, seed: 50, glow: true, sheen: t * 0.6 });
      if (k >= 1) R.flash(ctx, top.x, Y(n0) + fh, bw, (t - landT) / 0.7);
      if (wave > 0) {
        const g = ctx.createRadialGradient(W / 2, Y(n0), 0, W / 2, Y(n0), W * (0.2 + wave));
        g.addColorStop(0, `rgba(255,214,140,${0.28 * wave})`); g.addColorStop(1, "rgba(255,214,140,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // beams from the tower's crown sweeping the sky
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        for (const s of [-1, 1]) {
          const a = -Math.PI / 2 + s * (0.3 + 0.25 * Math.sin(t * 1.3 + s));
          const bx = W / 2, by = Y(n0);
          const g2 = ctx.createLinearGradient(bx, by, bx + Math.cos(a) * H, by + Math.sin(a) * H);
          g2.addColorStop(0, `rgba(255,230,170,${0.3 * wave})`); g2.addColorStop(1, "rgba(255,230,170,0)");
          ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.05) * H, by + Math.sin(a - 0.05) * H); ctx.lineTo(bx + Math.cos(a + 0.05) * H, by + Math.sin(a + 0.05) * H); ctx.fill();
        }
        ctx.restore();
      }
      AR.pop(ctx, "PERFECT", Math.min(W - 56, top.x + bw + 58), Y(n0) + fh / 2, AR.seg(t, landT, landT + 1.2), { size: 15, color: "#FFFFFF", glow: "rgba(255,255,255,.5)" });
      AR.pop(ctx, "SKYLINE LIT", W / 2, H * 0.2, AR.seg(t, 2.0, 3.9), { size: 18 });

      return;
    }
    // loss: the top block lands far over the edge, tips and falls past the floors
    const off = bw * 0.66, lx = top.x + off;
    const k = AR.seg(t, 0.15, landT);
    if (t < landT) {
      const y = AR.lerp(topY - fh * 7, Y(n0), k * k);
      R.crane(ctx, W, 16, lx + bw / 2, t, { x: lx + bw / 2, y: y + fh, w: bw * 0.75 });
      R.block(ctx, lx, y, bw, fh, { seed: 51 });
    } else {
      R.crane(ctx, W, 16, lx + bw / 2, t, null);
      const u = (t - landT) * 0.6;
      const pivotX = top.x + bw, pivotY = Y(n0) + fh;
      const ang = Math.min(Math.PI * 0.6, u * u * 3.4);
      const drop = u > 0.5 ? (u - 0.5) * (u - 0.5) * H * 1.8 : 0;
      ctx.save(); ctx.translate(pivotX + (u > 0.5 ? (u - 0.5) * 50 : 0), pivotY + drop); ctx.rotate(ang + (u > 0.5 ? (u - 0.5) * 2.2 : 0));
      R.block(ctx, lx - pivotX, -fh, bw, fh, { seed: 51 }); ctx.restore();
      if (t > landT + 0.05 && t < landT + 0.6) { ctx.fillStyle = `rgba(255,120,100,${0.6 * (1 - (t - landT) / 0.6)})`; ctx.fillRect(top.x, pivotY - 2, bw, 3); }
      const wob = Math.sin(t * 20) * 2 * (1 - AR.seg(t, landT, landT + 1.2));
      void wob;
      // the falling block's dust on the river far below
      const splashT = landT + 2.0;
      if (t > splashT && t < splashT + 1.2) { const q = (t - splashT) / 1.2; ctx.strokeStyle = `rgba(200,210,255,${0.6 * (1 - q)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(pivotX + 60, water + 6, 10 + q * 40, 3 + q * 6, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
    AR.pop(ctx, "TOPPLED", Math.max(56, top.x - 60), Y(n0) - 10, AR.seg(t, landT + 0.4, landT + 2.4), { size: 17, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });

  };


})();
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

  /* ---------------- Roofbound, with round 4's close camera ---------------- */
  FX.roof = function (p, t, win) {
    const R = AR.roof4, ctx = p.ctx, W = p.W, H = p.H;
    const Fz = W * 0.92, H0 = H * 0.3;
    if (win) {
      // the corridor ends at a mouth over a lava cavern; the camera stops at the mouth and he runs on, out onto the
      // ledge, turns to face us with the lit exit behind him, arms up
      const STOP = 1.0;
      const camT = Math.min(t, STOP);
      const mouth = STOP * R.SPEED + 2.0;
      const PP = (X, Y, z) => ({ x: W / 2 + (Fz * X) / z, y: H0 - (Fz * Y) / z, s: Fz / z });
      const zRel = mouth - camT * R.SPEED;
      const sc = R.scene(p, t, { moves: [], haz: [], camT, mouth, backdrop: (c, vx, vy) => cavern(c, W, H, vx, vy, t, PP, zRel) });
      const run = AR.easeOut(AR.seg(t, STOP, STOP + 1.2));
      const hz = sc.HZ + run * 2.2;
      const turned = t > 2.3;
      const hr = R.hero(p, t, sc, { z: hz, noShadow: true, noSparks: t > 2.0,
        draw: (c, q, S2) => {
          if (!turned) AR.captainBack(c, q.x, q.y, S2, t < 2.2 ? t * 14 : 0, { t });
          else AR.captain(c, q.x, q.y, S2 * 0.95, AR.mixPose(AR.pose("stand"), AR.pose("win"), AR.seg(t, 2.3, 2.7)), { t, wind: 0.6 });
        } });
      burst(ctx, hr.q.x, hr.q.y - hr.S * 0.6, AR.seg(t, 2.5, 3.9), 44, W * 0.4, "rgba(246,215,126,A)", 9, 30);
      AR.pop(ctx, "CAVE EXIT", Math.min(W - 64, hr.q.x + hr.S * 0.75), hr.q.y - hr.S * 0.75, AR.seg(t, 2.4, 4.3), { size: 16 });

      return;
    }
    // loss: lava fills the floor ahead and spikes line both side walls: he runs in and sinks
    const IN = 0.9;
    const camT = Math.min(t, IN + 0.1);
    const shake = t > IN ? 5 * (1 - AR.seg(t, IN, IN + 1.4)) : 0;
    const sc = R.scene(p, t, { moves: [], haz: [{ wall: 0, kind: "lava", a: IN - 0.05, b: 3.2 }, { wall: 1, kind: "spikes", a: 0.7, b: 1.3 }, { wall: 3, kind: "spikes", a: 0.7, b: 1.3 }, { wall: 2, kind: "spikes", a: 0.8, b: 1.2 }], camT, shake, poolK: 0.45 });
    const sink = 0.6 * AR.ease(AR.seg(t, IN, IN + 3.2));
    const hr = R.hero(p, t, sc, { noShadow: t > IN, noSparks: t > IN,
      draw: (c, q, S2) => {
        c.save(); c.beginPath(); c.rect(0, 0, W, q.y - S2 * 0.04); c.clip();
        AR.captainBack(c, q.x, q.y + sink * S2 * 0.95, S2, t < IN ? t * 14 : IN * 14 + Math.sin(t * 7) * 0.4, { t });
        c.restore();
        if (t > IN) {
          // the lava closes over him: a bright ring, bubbles, embers thrown up
          const k = AR.seg(t, IN, IN + 2.6);
          c.fillStyle = `rgba(255,236,170,${0.75 * (1 - k)})`; c.beginPath(); c.ellipse(q.x, q.y - S2 * 0.04, S2 * (0.22 + k * 0.3), S2 * 0.05, 0, 0, Math.PI * 2); c.fill();
          for (let i = 0; i < 8; i++) { const bk = ((t * 1.3 + i / 8) % 1); c.fillStyle = `rgba(255,${180 - i * 8},90,${1 - bk})`; c.beginPath(); c.arc(q.x + Math.sin(i * 2.4) * S2 * 0.28, q.y - S2 * 0.04 - bk * 10, 2 + bk * 5, 0, Math.PI * 2); c.fill(); }
          burst(c, q.x, q.y - S2 * 0.1, AR.seg(t, IN, IN + 1.5), 40, W * 0.32, "rgba(255,170,70,A)", 4, 140);
        }
      } });
    if (t > IN) {
      const red = 0.45 * (1 - AR.seg(t, IN + 0.5, IN + 3));
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.7);
      vg.addColorStop(0, "rgba(255,60,20,0)"); vg.addColorStop(1, `rgba(220,50,10,${red})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    AR.pop(ctx, "INTO THE LAVA", W / 2, hr.q.y - hr.S * 1.15, AR.seg(t, IN + 0.3, IN + 2.4), { size: 15, color: "#FF8A7A", glow: "rgba(255,90,80,.6)" });

  };

  /* The cavern past the corridor (round 2's): far walls, a lava lake, a stone ledge and a lit exit arch. */
  function cavern(ctx, W, H, vx, vy, t, PP, zMouth) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1A0806"); g.addColorStop(0.3, "#3A120A"); g.addColorStop(0.45, "#7A2A10"); g.addColorStop(1, "#2A0C06");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const ax = vx, ay = vy - H * 0.035, aw = W * 0.12, ah = H * 0.12;
    const glow = ctx.createRadialGradient(ax, ay, 0, ax, ay, W * 0.6);
    glow.addColorStop(0, "rgba(255,236,180,.85)"); glow.addColorStop(0.2, "rgba(255,200,120,.35)"); glow.addColorStop(1, "rgba(255,160,80,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    for (const [col, k, seed] of [["#2C0F0A", 0.55, 3], ["#1A0806", 0.85, 8]]) {
      const r = AR.rng(seed);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0);
      for (let x = 0; x <= W; x += W / 14) ctx.lineTo(x, H * (0.03 + r() * 0.08 * k));
      ctx.lineTo(W, 0); ctx.fill();
      for (let i = 0; i < 9; i++) { const x = r() * W, l = H * (0.04 + r() * 0.1) * k; ctx.beginPath(); ctx.moveTo(x - 8, H * 0.06); ctx.lineTo(x, H * 0.06 + l); ctx.lineTo(x + 8, H * 0.06); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(0, H * 0.06); ctx.lineTo(W * (0.22 * k), vy - H * 0.05); ctx.lineTo(W * 0.3 * k, vy + H * 0.05); ctx.lineTo(0, vy + H * 0.1); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W, H * 0.06); ctx.lineTo(W - W * 0.22 * k, vy - H * 0.05); ctx.lineTo(W - W * 0.3 * k, vy + H * 0.05); ctx.lineTo(W, vy + H * 0.1); ctx.fill();
    }
    ctx.fillStyle = "#FFF1C8"; ctx.beginPath(); ctx.moveTo(ax - aw / 2, ay + ah / 2); ctx.lineTo(ax - aw / 2, ay - ah / 6); ctx.quadraticCurveTo(ax, ay - ah * 0.75, ax + aw / 2, ay - ah / 6); ctx.lineTo(ax + aw / 2, ay + ah / 2); ctx.fill();
    ctx.strokeStyle = "#3A1A0C"; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI / 2 + i * 0.18 + Math.sin(t * 0.8 + i) * 0.02;
      const sg = ctx.createLinearGradient(ax, ay, ax + Math.cos(a) * H * 0.7, ay + Math.sin(a) * H * 0.7);
      sg.addColorStop(0, "rgba(255,230,170,.22)"); sg.addColorStop(1, "rgba(255,230,170,0)");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(ax - aw * 0.3, ay); ctx.lineTo(ax + Math.cos(a - 0.06) * H * 0.7, ay + Math.sin(a - 0.06) * H * 0.7); ctx.lineTo(ax + Math.cos(a + 0.06) * H * 0.7, ay + Math.sin(a + 0.06) * H * 0.7); ctx.lineTo(ax + aw * 0.3, ay); ctx.fill();
    }
    ctx.restore();
    const lakeY = vy + H * 0.04;
    const lg = ctx.createLinearGradient(0, lakeY, 0, H);
    lg.addColorStop(0, "#FFB24A"); lg.addColorStop(0.3, "#F06A1E"); lg.addColorStop(1, "#7A1E08");
    ctx.fillStyle = lg; ctx.fillRect(0, lakeY, W, H - lakeY);
    const r = AR.rng(17);
    for (let i = 0; i < 46; i++) {
      const y = lakeY + Math.pow(r(), 1.6) * (H - lakeY), x = (r() * W + t * 8 * (1 + y / H)) % W, s = 3 + (y - lakeY) / H * 30;
      ctx.fillStyle = `rgba(90,22,8,${0.35 + r() * 0.3})`; ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,240,190,.35)"; ctx.fillRect(0, lakeY, W, 2);
    // the stone ledge from the mouth toward the arch
    const z0 = Math.max(0.6, zMouth - 0.4), z1 = 40;
    const a0 = PP(-1.1, -1.6, z0), b0 = PP(1.1, -1.6, z0), a1 = PP(-0.35, -1.6, z1), b1 = PP(0.35, -1.6, z1);
    const sg2 = ctx.createLinearGradient(0, a0.y, 0, a1.y);
    sg2.addColorStop(0, "#4A2A22"); sg2.addColorStop(1, "#8A4A2A");
    ctx.fillStyle = sg2; ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(b0.x, b0.y); ctx.fill();
    ctx.fillStyle = "#2A120C"; ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.lineTo(a1.x, a1.y + 4); ctx.lineTo(a0.x, a0.y + H * 0.1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(b1.x, b1.y + 4); ctx.lineTo(b0.x, b0.y + H * 0.1); ctx.fill();
    ctx.strokeStyle = "rgba(255,190,110,.6)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
    for (let i = 0; i < 30; i++) { const x = (i * 53.7) % W, y = H - ((t * 40 + i * 37) % (H - lakeY + 40)); ctx.fillStyle = `rgba(255,190,100,${0.4 + (i % 3) * 0.2})`; ctx.fillRect(x, y, 2, 3); }
  }
})();

export const brushes = AR;
