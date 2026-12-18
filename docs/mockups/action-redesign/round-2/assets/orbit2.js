/* Orbit, round 2. A real chase camera: low behind the rocket, pitched down about 20°, turning with the course, so the
   planets ahead stand on a tilted plane and run off towards the sun on the horizon. The planets are today's baked
   surfaces (public/orbit/planets, rendered in Blender) wrapped onto true spheres that turn, lit from the upper left with a
   warm rim from the sun. Round 1's solar-system backdrop (nebula, stars, sun) is kept. The sim stays the same 2D course. */
(function () {
  "use strict";
  const AR = window.AR;
  const O = AR.orbit;
  const O2 = (AR.orbit2 = {});

  /* Planet looks: today's map names and tints (tone maps are greyscale, tinted through a ramp). */
  const LOOKS = [
    { map: "terran", tint: "#5AA8FF" },
    { map: "lava", tint: "#FF7A3A" },
    { map: "gas-a", tint: "#E0A75E", tone: true },
    { map: "ice-a", tint: "#BFE6FF" },
    { map: "desert", tint: "#F2A36B" },
    { map: "marble", tint: "#A57CFF", tone: true },
    { map: "gas-b", tint: "#5FB7FF", tone: true },
    { map: "moon", tint: "#C9C9D6", tone: true },
    { map: "ice-b", tint: "#9EE6E0" },
  ];
  O2.LOOKS = LOOKS;

  /* Texture pixels, decoded once from the data URLs (data URLs never taint a canvas). */
  const tex = {};
  O2.ready = new Promise((res) => {
    const names = Object.keys(window.PLANET_MAPS);
    let left = names.length;
    for (const n of names) {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.width; c.height = img.height;
        const x = c.getContext("2d");
        x.drawImage(img, 0, 0);
        tex[n] = { w: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data };
        if (--left === 0) res();
      };
      img.src = window.PLANET_MAPS[n];
    }
  });
  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const ramps = {};
  function rampOf(L) {
    if (ramps[L.tint]) return ramps[L.tint];
    const [r, g, b] = rgb(L.tint), out = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const k = i / 255;
      let c;
      if (k < 0.55) { const u = k / 0.55; c = [r * (0.18 + 0.82 * u), g * (0.18 + 0.82 * u), b * (0.22 + 0.78 * u)]; }
      else { const u = (k - 0.55) / 0.45; c = [r + (255 - r) * u * 0.7, g + (250 - g) * u * 0.7, b + (240 - b) * u * 0.7]; }
      out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2];
    }
    return (ramps[L.tint] = out);
  }

  /* A lit, turning sphere. R in CSS px; the surface is sampled per device pixel. */
  const scratch = document.createElement("canvas");
  O2.sphere = function (ctx, X, Y, R, L, rot, o) {
    o = o || {};
    const T = tex[L.map];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const n = Math.max(4, Math.min(240, Math.ceil(R * 2 * dpr)));
    // atmosphere just outside the limb
    const [tr, tg, tb] = rgb(L.tint);
    const ag = ctx.createRadialGradient(X, Y, R * 0.92, X, Y, R * 1.32);
    ag.addColorStop(0, `rgba(${tr},${tg},${tb},.38)`); ag.addColorStop(1, `rgba(${tr},${tg},${tb},0)`);
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(X, Y, R * 1.32, 0, Math.PI * 2); ctx.fill();
    if (!T) { ctx.fillStyle = L.tint; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.fill(); return; }
    if (scratch.width < n || scratch.height < n) { scratch.width = Math.max(n, scratch.width); scratch.height = Math.max(n, scratch.height); }
    const sx = scratch.getContext("2d");
    const img = sx.createImageData(n, n), px = img.data;
    const ramp = L.tone ? rampOf(L) : null;
    const pitch = o.pitch == null ? 0.38 : o.pitch, cp = Math.cos(pitch), sp = Math.sin(pitch);
    const tilt = o.tilt || 0, ct = Math.cos(tilt), st = Math.sin(tilt);
    // key light from the upper left and in front; warm rim from the sun, ahead and above
    const Lx = -0.55, Ly = 0.62, Lz = 0.56;
    for (let j = 0; j < n; j++) {
      const ny = 1 - ((j + 0.5) / n) * 2;
      for (let i = 0; i < n; i++) {
        const nx = ((i + 0.5) / n) * 2 - 1;
        const d2 = nx * nx + ny * ny;
        if (d2 > 1) continue;
        const nz = Math.sqrt(1 - d2);
        // seen from above: tip the sphere towards us, then the planet's own axial tilt
        const y1 = ny * cp + nz * sp, z1 = -ny * sp + nz * cp;
        const x2 = nx * ct - y1 * st, y2 = nx * st + y1 * ct;
        const lat = Math.asin(Math.max(-1, Math.min(1, y2))), lon = Math.atan2(x2, z1);
        let u = lon / (Math.PI * 2) + 0.5 + rot; u -= Math.floor(u);
        const v = 0.5 - lat / Math.PI;
        const ti = ((Math.min(T.h - 1, (v * T.h) | 0) * T.w + Math.min(T.w - 1, (u * T.w) | 0)) * 4);
        let r, g, b;
        if (ramp) { const k = T.d[ti] * 3; r = ramp[k]; g = ramp[k + 1]; b = ramp[k + 2]; }
        else { r = T.d[ti]; g = T.d[ti + 1]; b = T.d[ti + 2]; }
        const diff = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
        const lit = 0.07 + 1.05 * diff;
        const rim = Math.pow(1 - nz, 2.6) * Math.max(0, 0.35 + ny * 0.65);
        const spec = L.map === "terran" || L.map.startsWith("ice") ? Math.pow(Math.max(0, nx * -0.33 + ny * 0.42 + nz * 0.84), 40) * 0.6 : 0;
        const edge = d2 > 0.96 ? (1 - (d2 - 0.96) / 0.04) : 1;
        const p = (j * n + i) * 4;
        px[p] = r * lit + 255 * (rim * 0.85 + spec);
        px[p + 1] = g * lit + 205 * rim * 0.85 + 255 * spec;
        px[p + 2] = b * lit + 120 * rim * 0.85 + 255 * spec;
        px[p + 3] = 255 * Math.max(0, edge);
      }
    }
    sx.putImageData(img, 0, 0);
    ctx.drawImage(scratch, 0, 0, n, n, X - R, Y - R, R * 2, R * 2);
  };

  /* The chase camera. fx, fy: where it looks (world); yaw: the course direction (0 = straight ahead, +y). */
  O2.camera = function (W, H, fx, fy, yaw) {
    const pitch = 0.33, back = 150, high = 78;
    const F = W * 1.1, H0 = H * 0.62;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const fxv = Math.sin(yaw), fyv = Math.cos(yaw), rx = Math.cos(yaw), ry = -Math.sin(yaw);
    return {
      F, H0, pitch, horizon: H0 - F * Math.tan(pitch),
      p(x, y, z) {
        const dx = x - fx, dy = y - fy;
        const lx = dx * rx + dy * ry, ly = dx * fxv + dy * fyv;
        const dyc = ly + back, dz = z - high;
        const depth = dyc * cp - dz * sp, sy = dyc * sp + dz * cp;
        return { X: W / 2 + (F * lx) / depth, Y: H0 - (F * sy) / depth, s: F / depth, d: depth };
      },
    };
  };
  /* Where the camera looks and which way: averaged over the last second so it glides. */
  O2.view = function (pl, route, t) {
    let fx = 0, fy = 0, yaw = 0;
    const N = 10;
    for (let k = 0; k < N; k++) {
      const tt = Math.max(0, t - k * 0.1);
      const q = O.at(pl, route, tt);
      // in orbit the camera holds the planet; in flight it follows the rocket
      const c = q.fly ? q : pl[q.planet];
      fx += c.x; fy += c.y;
      const a = pl[q.planet], b = pl[Math.min(pl.length - 1, q.planet + 1)];
      yaw += Math.atan2(b.x - a.x, b.y - a.y) * 0.6;
    }
    return [fx / N, fy / N + 30, yaw / N];
  };

  O2.scene = function (p, t, st) {
    const ctx = p.ctx, W = p.W, H = p.H;
    const pl = st.pl, route = st.route;
    const q = O.at(pl, route, t);
    const [fx, fy, yaw] = O2.view(pl, route, t);
    const cam = O2.camera(W, H, fx, fy, yaw);
    const S = { x: 0, y: pl[pl.length - 1].y + 2600, r: 300 };
    O.background(ctx, W, H, cam, t, { sun: S });
    // a faint lane on the plane so the course reads in depth: dotted flight lines between planets ahead
    ctx.save(); ctx.setLineDash([2, 7]); ctx.lineWidth = 1.2;
    for (let i = Math.max(0, q.planet); i < pl.length - 1; i++) {
      const a = cam.p(pl[i].x, pl[i].y, 0), b = cam.p(pl[i + 1].x, pl[i + 1].y, 0);
      if (a.d < 20 || b.d < 20) continue;
      ctx.strokeStyle = `rgba(190,205,255,${0.28 * AR.clamp(1 - a.d / 1600, 0, 1)})`;
      ctx.beginPath(); ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); ctx.stroke();
    }
    ctx.restore();
    const draw = [];
    pl.forEach((P, i) => draw.push({ d: cam.p(P.x, P.y, 0).d, f: () => {
      const c = cam.p(P.x, P.y, 0);
      if (c.d < 30 || c.Y < cam.horizon - 4) return;
      const held = !q.fly && i === q.planet, target = i === q.planet + 1;
      const col = held ? "rgba(246,215,126,.9)" : target ? "rgba(34,228,255,.95)" : AR.hexA(P.k.tint, 0.35);
      const fog = AR.clamp(1 - (c.d - 400) / 1400, 0.25, 1);
      ctx.save(); ctx.globalAlpha = fog;
      O.ring(ctx, cam, P, "back", { color: col, w: held || target ? 2.4 : 1.4, solid: held, glow: held || target });
      O2.sphere(ctx, c.X, c.Y, Math.max(2, P.r * 1.12 * c.s), LOOKS[i % LOOKS.length], t * P.spin * 0.16 + i * 0.37, { tilt: P.tilt, pitch: cam.pitch + 0.05 });
      O.ring(ctx, cam, P, "front", { color: col, w: held || target ? 2.4 : 1.4, solid: held, glow: held || target });
      ctx.restore();
    } }));
    // stardust ahead on the flight lines
    route.legs.forEach((L) => {
      const a = pl[L.i];
      const px = a.x + O.R_ORBIT * Math.cos(L.rel), py = a.y + O.R_ORBIT * Math.sin(L.rel);
      for (let k = 1; k <= 3; k++) {
        const s = (L.dist * k) / 4, tt = L.t0 + L.orbitT + s / 135;
        if (t >= tt) continue;
        const x = px + L.dir[0] * s, y = py + L.dir[1] * s;
        draw.push({ d: cam.p(x, y, 0).d, f: () => {
          const c = cam.p(x, y, 0);
          if (c.d < 30) return;
          const sz = Math.max(1.5, 3.4 * c.s);
          ctx.save(); ctx.translate(c.X, c.Y); ctx.rotate(t * 1.6);
          ctx.fillStyle = "rgba(255,235,170,.95)"; ctx.shadowColor = "rgba(255,220,140,.9)"; ctx.shadowBlur = 8;
          for (let m = 0; m < 4; m++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sz * 0.35, sz * 0.35); ctx.lineTo(0, sz * 1.6); ctx.lineTo(-sz * 0.35, sz * 0.35); ctx.fill(); }
          ctx.restore();
        } });
      }
    });
    const rc = cam.p(q.x, q.y, 0);
    const ah = cam.p(q.x + q.hx * 6, q.y + q.hy * 6, 0);
    const ang = Math.atan2(ah.Y - rc.Y, ah.X - rc.X);
    const len = 21 * rc.s;
    draw.push({ d: rc.d - 0.01, f: () => {
      ctx.save(); ctx.lineCap = "round";
      for (let k = 1; k < 16; k++) {
        const a = O.at(pl, route, Math.max(0, t - k * 0.035)), b = O.at(pl, route, Math.max(0, t - (k - 1) * 0.035));
        const A = cam.p(a.x, a.y, 0), B = cam.p(b.x, b.y, 0);
        ctx.strokeStyle = `rgba(255,205,120,${0.55 * (1 - k / 16)})`;
        ctx.lineWidth = Math.max(1, 5 * A.s * (1 - k / 16));
        ctx.beginPath(); ctx.moveTo(A.X, A.Y); ctx.lineTo(B.X, B.Y); ctx.stroke();
      }
      ctx.restore();
      // a soft shadow-glow under the rocket on the plane, so it sits in the scene
      const gg = ctx.createRadialGradient(rc.X, rc.Y + len * 0.2, 0, rc.X, rc.Y + len * 0.2, len * 0.9);
      gg.addColorStop(0, "rgba(255,200,120,.18)"); gg.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = gg; ctx.fillRect(rc.X - len, rc.Y - len, len * 2, len * 2);
      O.rocket(ctx, rc.X, rc.Y, ang, len, { flame: q.fly, t });
    } });
    draw.sort((a, b) => b.d - a.d).forEach((o) => o.f());
    AR.obj(p, "rocket", len);
    if (!q.fly && q.leg && q.planet > 0) {
      const since = t - q.leg.t0;
      if (since < 0.5) {
        const P = pl[q.planet], c = cam.p(P.x, P.y, 0);
        ctx.save(); ctx.globalAlpha = 1 - since / 0.5;
        ctx.strokeStyle = "#F6D77E"; ctx.lineWidth = 3; ctx.shadowColor = "#F6D77E"; ctx.shadowBlur = 16;
        const e = cam.p(P.x + O.R_ORBIT, P.y, 0), f = cam.p(P.x, P.y + O.R_ORBIT, 0);
        ctx.beginPath(); ctx.ellipse(c.X, c.Y, Math.abs(e.X - c.X) * (1 + since * 0.4) + 2, Math.abs(f.Y - c.Y) * (1 + since * 0.4) + 2, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        AR.pop(ctx, "CATCH", c.X + 60, c.Y - 30, AR.seg(since, 0, 0.9), { size: 14 });
      }
    }
    return { q, cam, rc };
  };
})();
