/* Captain Joulz for the mockups: the approved figure (public/art/captain-joulz-*.svg) as a jointed canvas drawing.
   Navy suit with gold outlines, the chest bolt, gold gloves and boots, the gold cape, a navy helmet with the cyan visor.
   Units: 1 = soles to the top of the helmet. Angles are from straight down, positive forward. */
(function () {
  "use strict";
  const AR = (window.AR = window.AR || {});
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
