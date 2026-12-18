/* Iron Wall, round 2: first person from the wall on today's desert road, with tanks built as real 3D meshes (tracks and
   road wheels, sloped hull plates, a faceted turret, cupola, mantlet and barrel with muzzle brake), lit by a low sun,
   weathered with dust and dirt, kicking up dust, trailing exhaust and firing with a muzzle flash. World units are metres;
   the camera stands on the wall 9 m up, looking down the road. */
(function () {
  "use strict";
  const AR = window.AR;
  const I2 = (AR.iron2 = {});

  /* ---------- camera ---------- */
  I2.view = function (W, H) {
    const F = W * 1.42, p = 0.11, cp = Math.cos(p), sp = Math.sin(p), EYE = 9;
    const hy = H * 0.29;
    const H0 = hy + F * Math.tan(p);
    const v = {
      W, H, F, hy, eye: EYE, wallTop: H * 0.8,
      p(x, y, z) {
        const dy = y - EYE;
        const depth = z * cp - dy * sp, vv = dy * cp + z * sp;
        return { X: W / 2 + (F * x) / depth, Y: H0 - (F * vv) / depth, s: F / depth, d: depth };
      },
    };
    return v;
  };

  /* ---------- the tank mesh (local: x across, y up, z along the hull; the front is -z) ---------- */
  function prismX(out, prof, x0, x1, kind, col, part) {
    // prof: [[z, y], ...] round the side profile; extruded from x0 to x1
    const n = prof.length;
    out.push({ pts: prof.map(([z, y]) => [x0, y, z]), kind: kind === "track" ? "trackcap" : kind, col, part });
    out.push({ pts: prof.map(([z, y]) => [x1, y, z]).reverse(), kind: kind === "track" ? "trackcap" : kind, col, part });
    for (let i = 0; i < n; i++) {
      const [z0, y0] = prof[i], [z1, y1] = prof[(i + 1) % n];
      out.push({ pts: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], kind, col, part, band: i });
    }
  }
  function frustumY(out, poly, y0, y1, k, cx, cz, kind, col, part) {
    const top = poly.map(([x, z]) => [cx + x * k, y1, cz + z * k]), bot = poly.map(([x, z]) => [cx + x, y0, cz + z]);
    out.push({ pts: top, kind, col, part, top: true });
    out.push({ pts: bot.slice().reverse(), kind, col, part });
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      out.push({ pts: [bot[i], bot[j], top[j], top[i]], kind, col, part });
    }
  }
  function cylZ(out, x, y, z0, z1, r, sides, kind, col, part) {
    const ring = (z) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });
    const A = ring(z0), B = ring(z1);
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; out.push({ pts: [A[i], A[j], B[j], B[i]], kind, col, part }); }
    out.push({ pts: A.slice().reverse(), kind: kind === "barrel" ? "muzzle" : kind, col, part });
    out.push({ pts: B, kind, col, part });
  }
  function boxP(out, x0, x1, y0, y1, z0, z1, kind, col, part) {
    prismX(out, [[z0, y0], [z0, y1], [z1, y1], [z1, y0]], x0, x1, kind, col, part);
  }
  const KINDS = {
    S: { body: [176, 156, 112], scale: 0.82 },
    M: { body: [138, 136, 94], scale: 1 },
    H: { body: [112, 116, 98], scale: 1.14 },
  };
  function buildTank(kind) {
    const K = KINDS[kind], body = K.body, dark = [44, 42, 36];
    const f = [];
    const trackProf = [[-3.65, 0.5], [-3.25, 0.98], [3.3, 0.98], [3.62, 0.55], [3.3, 0.06], [-3.3, 0.06]];
    prismX(f, trackProf, -1.95, -1.25, "track", dark, "trackL");
    prismX(f, trackProf, 1.25, 1.95, "track", dark, "trackR");
    // side skirts over the upper tracks
    boxP(f, -2.0, -1.92, 0.6, 1.08, -3.1, 3.1, "plate", body, "skirtL");
    boxP(f, 1.92, 2.0, 0.6, 1.08, -3.1, 3.1, "plate", body, "skirtR");
    // hull: lower and upper glacis, deck, rear
    prismX(f, [[-3.55, 0.55], [-3.15, 1.02], [-1.75, 1.5], [3.35, 1.5], [3.6, 1.12], [3.4, 0.55]], -1.9, 1.9, "plate", body, "hull");
    // turret, a faceted frustum set back on the hull
    const tp = [[-1.25, -1.15], [-0.62, -1.95], [0.62, -1.95], [1.25, -1.15], [1.42, 1.1], [1.0, 1.75], [-1.0, 1.75], [-1.42, 1.1]];
    frustumY(f, tp, 1.5, 2.32, 0.84, 0, 0.35, "plate", body.map((c) => c * 1.04), "turret");
    // mantlet and barrel with muzzle brake, pointing at the wall
    boxP(f, -0.5, 0.5, 1.62, 2.12, -1.95, -1.55, "plate", body.map((c) => c * 0.86), "mantlet");
    cylZ(f, 0, 1.88, -6.3, -1.9, 0.13, 8, "barrel", [86, 88, 74], "barrel");
    cylZ(f, 0, 1.88, -6.85, -6.3, 0.21, 8, "barrel", [70, 72, 62], "brake");
    // commander's cupola and a periscope block
    frustumY(f, [[-0.34, -0.14], [-0.14, -0.34], [0.14, -0.34], [0.34, -0.14], [0.34, 0.14], [0.14, 0.34], [-0.14, 0.34], [-0.34, 0.14]], 2.32, 2.6, 0.82, 0.62, 0.55, "plate", body.map((c) => c * 0.94), "cupola");
    boxP(f, -0.75, -0.35, 2.32, 2.45, -0.6, -0.3, "plate", dark, "scope");
    // smoke dischargers on the turret cheeks
    boxP(f, -1.42, -1.12, 1.95, 2.15, -1.2, -0.8, "plate", [60, 62, 52], "smokeL");
    boxP(f, 1.12, 1.42, 1.95, 2.15, -1.2, -0.8, "plate", [60, 62, 52], "smokeR");
    // the weak spot: the engine vent on the turret's top rear
    f.push({ pts: [[-0.75, 2.33, 0.75], [0.15, 2.33, 0.75], [0.15, 2.33, 1.35], [-0.75, 2.33, 1.35]], kind: "vent", col: [40, 34, 28], part: "vent", top: true });
    // each part's centre, so every face's normal can be turned outwards
    const sums = {};
    for (const fc of f) for (const q of fc.pts) { const a = (sums[fc.part] = sums[fc.part] || [0, 0, 0, 0]); a[0] += q[0]; a[1] += q[1]; a[2] += q[2]; a[3]++; }
    const centres = {};
    for (const k in sums) centres[k] = [sums[k][0] / sums[k][3], sums[k][1] / sums[k][3], sums[k][2] / sums[k][3]];
    return { faces: f, K, centres };
  }
  const MESH = { S: buildTank("S"), M: buildTank("M"), H: buildTank("H") };

  const LIGHT = norm([-0.55, 0.72, -0.42]); // towards the sun: left, high, behind us
  function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function hash(n) { let x = (n * 2654435761) >>> 0; x = (x ^ (x >>> 15)) >>> 0; return (x % 1000) / 1000; }

  /* Draws one tank. T: {x, z, yaw, kind, tread, weak 0..1, recoil 0..1, burnt, dmg}. Returns screen points of interest. */
  I2.tank = function (ctx, v, T, t) {
    const M = MESH[T.kind], sc = M.K.scale;
    const cy = Math.cos(T.yaw || 0), sy = Math.sin(T.yaw || 0);
    const W = (p) => {
      let [x, y, z] = p;
      x *= sc; y *= sc; z *= sc;
      return [T.x + x * cy + z * sy, y, T.z - x * sy + z * cy];
    };
    const cam = [0, v.eye, 0];
    // the barrel turns to the wall: forward along the line from the mantlet to the gun on the wall
    const piv = [0, 1.88, -1.9];
    const tw = W(piv);
    const fw = norm([-tw[0], v.eye - 2 - tw[1], -tw[2]]);
    // into local axes (undo the tank's yaw)
    const fl = norm([fw[0] * cy - fw[2] * sy, fw[1], fw[0] * sy + fw[2] * cy]);
    const rgt = norm(cross(fl, [0, 1, 0])), upv = cross(rgt, fl);
    const aimPt = (q, back) => {
      const rx = q[0] - piv[0], ry = q[1] - piv[1], L = -(q[2] - piv[2]) - (back || 0);
      return [piv[0] + fl[0] * L + rgt[0] * rx + upv[0] * ry, piv[1] + fl[1] * L + rgt[1] * rx + upv[1] * ry, piv[2] + fl[2] * L + rgt[2] * rx + upv[2] * ry];
    };
    // ground shadow: the footprint pushed away from the sun
    const sh = [[-2, 0, -3.7], [2, 0, -3.7], [2, 0, 3.7], [-2, 0, 3.7]].map(W);
    const push = 2.6 * sc;
    ctx.save();
    ctx.fillStyle = "rgba(40,24,12,.42)";
    ctx.beginPath();
    const shp = [sh[0], sh[1], [sh[1][0] + push, 0, sh[1][2] + push * 0.8], [sh[2][0] + push, 0, sh[2][2] + push * 0.8], sh[2], sh[3]].map((q) => v.p(q[0], 0.01, q[2]));
    shp.forEach((q, i) => (i ? ctx.lineTo(q.X, q.Y) : ctx.moveTo(q.X, q.Y)));
    ctx.closePath(); ctx.fill();
    ctx.restore();
    const faces = [];
    for (const f of M.faces) {
      let pts = f.pts.map((q) => {
        if (f.part === "barrel" || f.part === "brake") return W(aimPt(q, 0.6 * (T.recoil || 0)));
        return W(q);
      });
      let n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
      const c = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length, a[2] + q[2] / pts.length], [0, 0, 0]);
      const pc = W(M.centres[f.part]);
      if (f.kind !== "vent" && dot(n, sub(c, pc)) < 0) n = [-n[0], -n[1], -n[2]];
      if (f.kind === "vent" && n[1] < 0) n = [-n[0], -n[1], -n[2]];
      if (dot(n, sub(cam, c)) <= 0) continue;
      faces.push({ f, pts, n, c, d: Math.hypot(c[0], c[1] - v.eye, c[2]) });
    }
    faces.sort((a, b) => b.d - a.d);
    const out = {};
    const burnt = T.burnt || 0;
    for (const F of faces) {
      const sp = F.pts.map((q) => v.p(q[0], q[1], q[2]));
      const diff = Math.max(0, dot(F.n, LIGHT));
      const sky = Math.max(0, F.n[1]) * 0.14;
      let sh = 0.34 + 0.78 * diff + sky;
      let [r, g, b] = F.f.col;
      if (burnt) { const k = burnt; r = AR.lerp(r, 30, k); g = AR.lerp(g, 26, k); b = AR.lerp(b, 22, k); }
      ctx.beginPath();
      sp.forEach((q, i) => (i ? ctx.lineTo(q.X, q.Y) : ctx.moveTo(q.X, q.Y)));
      ctx.closePath();
      const scr = sp[0].s;
      const xs0 = sp.map((q) => q.X), ys0 = sp.map((q) => q.Y);
      const bx0 = Math.min(...xs0), bx1 = Math.max(...xs0), by0 = Math.min(...ys0), by1 = Math.max(...ys0);
      const c1 = (k) => `rgb(${Math.min(255, r * sh * k) | 0},${Math.min(255, g * sh * 0.98 * k) | 0},${Math.min(255, b * sh * 0.92 * k) | 0})`;
      if (F.f.kind === "plate" || F.f.kind === "barrel") {
        const gg = ctx.createLinearGradient(bx0, by0, bx1, by1);
        gg.addColorStop(0, c1(1.12)); gg.addColorStop(0.55, c1(0.98)); gg.addColorStop(1, c1(0.8));
        ctx.fillStyle = gg;
      } else ctx.fillStyle = c1(1);
      ctx.fill();
      // desert camouflage blotches and panel lines on the larger plates
      if (F.f.kind === "plate" && !burnt && (bx1 - bx0) * (by1 - by0) > 60) {
        ctx.save(); ctx.clip();
        const seed = F.f.part.length * 17 + (F.f.band || 0) * 5 + F.f.pts.length;
        for (let k = 0; k < 4; k++) {
          const cx = bx0 + hash(seed * 11 + k) * (bx1 - bx0), cyy = by0 + hash(seed * 5 + k * 7) * (by1 - by0);
          ctx.fillStyle = k % 2 ? `rgba(78,66,40,${0.32 * sh})` : `rgba(206,184,136,${0.22 * sh})`;
          ctx.beginPath(); ctx.ellipse(cx, cyy, scr * (0.6 + hash(seed + k) * 0.9), scr * (0.3 + hash(seed * 2 + k) * 0.4), hash(seed * 9 + k) * 3, 0, Math.PI * 2); ctx.fill();
        }
        if ((bx1 - bx0) * (by1 - by0) > 300) {
          for (const u of [0.34, 0.68]) {
            const A0 = sp[0], A1 = sp[1], B0 = sp[sp.length - 1];
            const x0 = AR.lerp(A0.X, B0.X, u), y0 = AR.lerp(A0.Y, B0.Y, u), x1 = x0 + (A1.X - A0.X), y1 = y0 + (A1.Y - A0.Y);
            ctx.strokeStyle = "rgba(30,24,16,.45)"; ctx.lineWidth = Math.max(0.6, scr * 0.025);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
            ctx.strokeStyle = "rgba(255,240,210,.18)"; ctx.beginPath(); ctx.moveTo(x0, y0 + 1); ctx.lineTo(x1, y1 + 1); ctx.stroke();
          }
        }
        ctx.restore();
      }
      // weathering: dirt towards the bottom of upright plates, dust on top plates
      if (F.f.kind === "plate" && !burnt) {
        ctx.save(); ctx.clip();
        const ys = sp.map((q) => q.Y), y0 = Math.min(...ys), y1 = Math.max(...ys);
        if (Math.abs(F.n[1]) < 0.7) {
          const g2 = ctx.createLinearGradient(0, y0, 0, y1);
          g2.addColorStop(0, "rgba(255,238,200,.10)"); g2.addColorStop(0.55, "rgba(90,64,38,0)"); g2.addColorStop(1, "rgba(92,66,40,.45)");
          ctx.fillStyle = g2; ctx.fillRect(Math.min(...sp.map((q) => q.X)) - 2, y0 - 2, 400, y1 - y0 + 4);
        } else {
          ctx.fillStyle = "rgba(214,190,146,.16)"; ctx.fill();
        }
        // rain streaks and chips, seeded per face
        if (scr > 3) {
          const xs = sp.map((q) => q.X), x0 = Math.min(...xs), x1 = Math.max(...xs);
          const seed = F.f.part.length * 31 + F.f.pts.length * 7 + (F.f.band || 0);
          for (let k = 0; k < 5; k++) {
            const hx = x0 + hash(seed * 13 + k) * (x1 - x0), hy = y0 + hash(seed * 7 + k * 3) * (y1 - y0) * 0.6;
            ctx.fillStyle = `rgba(52,40,28,${0.12 + hash(seed + k) * 0.14})`;
            ctx.fillRect(hx, hy, Math.max(0.7, scr * 0.03), (y1 - hy) * (0.3 + hash(seed * 3 + k) * 0.5));
          }
        }
        ctx.restore();
      }
      // track links running round the bands
      if (F.f.kind === "track") {
        ctx.save(); ctx.clip();
        ctx.strokeStyle = "rgba(150,142,120,.55)"; ctx.lineWidth = Math.max(0.6, scr * 0.05);
        const A = F.pts[0], B = F.pts[1], C = F.pts[3];
        const len = Math.hypot(C[0] - A[0], C[1] - A[1], C[2] - A[2]);
        const step = 0.32 * sc, off = ((T.tread || 0) * 1.5) % step;
        for (let s = off; s < len; s += step) {
          const k = s / len;
          const P = [A[0] + (C[0] - A[0]) * k, A[1] + (C[1] - A[1]) * k, A[2] + (C[2] - A[2]) * k];
          const Q = [P[0] + B[0] - A[0], P[1] + B[1] - A[1], P[2] + B[2] - A[2]];
          const p1 = v.p(...P), p2 = v.p(...Q);
          ctx.beginPath(); ctx.moveTo(p1.X, p1.Y); ctx.lineTo(p2.X, p2.Y); ctx.stroke();
        }
        ctx.restore();
      }
      if (F.f.kind === "muzzle") {
        const cc = sp.reduce((a, q) => ({ X: a.X + q.X / sp.length, Y: a.Y + q.Y / sp.length }), { X: 0, Y: 0 });
        const rr = Math.hypot(sp[0].X - cc.X, sp[0].Y - cc.Y) * 0.55;
        ctx.fillStyle = "#050404"; ctx.beginPath(); ctx.arc(cc.X, cc.Y, Math.max(1, rr), 0, Math.PI * 2); ctx.fill();
      }
      // road wheels on a visible track side
      if (F.f.kind === "trackcap" && Math.abs(F.n[0]) > 0.3) {
        const xw = F.pts[0][0];
        for (let k = 0; k < 6; k++) {
          const lz = -2.7 + k * 1.08;
          const ring = [];
          for (let a = 0; a < 14; a++) {
            const an = (a / 14) * Math.PI * 2;
            ring.push(W([xw > T.x ? 1.96 : -1.96, 0.46 + Math.sin(an) * 0.36, lz + Math.cos(an) * 0.36]));
          }
          const rp = ring.map((q) => v.p(q[0], q[1], q[2]));
          ctx.beginPath(); rp.forEach((q, i) => (i ? ctx.lineTo(q.X, q.Y) : ctx.moveTo(q.X, q.Y))); ctx.closePath();
          ctx.fillStyle = burnt ? "#1A1714" : `rgb(${54 * (0.6 + diff) | 0},${54 * (0.6 + diff) | 0},${48 * (0.6 + diff) | 0})`; ctx.fill();
          const hub = rp.map((q, i) => ({ X: AR.lerp(q.X, (rp[0].X + rp[7].X) / 2, 0.6), Y: AR.lerp(q.Y, (rp[3].Y + rp[10].Y) / 2, 0.6) }));
          ctx.beginPath(); hub.forEach((q, i) => (i ? ctx.lineTo(q.X, q.Y) : ctx.moveTo(q.X, q.Y))); ctx.closePath();
          ctx.fillStyle = burnt ? "#2A2622" : "rgba(170,160,128,.75)"; ctx.fill();
        }
      }
      if (F.f.kind === "vent") {
        const k = burnt ? 0 : T.weak || 0;
        ctx.save(); ctx.clip();
        // grille slats always; the glow only while exposed
        ctx.strokeStyle = "rgba(10,8,6,.8)"; ctx.lineWidth = Math.max(0.6, scr * 0.06);
        for (let s = 0; s < 5; s++) {
          const a = v.p(...W([-0.75 + s * 0.2, 2.33, 0.75])), b = v.p(...W([-0.75 + s * 0.2, 2.33, 1.35]));
          ctx.beginPath(); ctx.moveTo(a.X, a.Y); ctx.lineTo(b.X, b.Y); ctx.stroke();
        }
        ctx.restore();
        if (k > 0) {
          const cc = v.p(...W([-0.3, 2.34, 1.05]));
          const R = Math.max(6, scr * 1.1) * (1 + 0.18 * Math.sin(t * 9));
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const g3 = ctx.createRadialGradient(cc.X, cc.Y, 0, cc.X, cc.Y, R * 1.6);
          g3.addColorStop(0, `rgba(255,250,210,${k})`); g3.addColorStop(0.3, `rgba(255,160,50,${0.9 * k})`); g3.addColorStop(1, "rgba(255,90,20,0)");
          ctx.fillStyle = g3; ctx.beginPath(); ctx.arc(cc.X, cc.Y, R * 1.6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          ctx.strokeStyle = `rgba(255,196,96,${0.85 * k})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(cc.X, cc.Y, R * (1.1 + 0.15 * Math.sin(t * 6)), R * 0.55 * (1.1 + 0.15 * Math.sin(t * 6)), 0, 0, Math.PI * 2); ctx.stroke();
        }
        out.vent = v.p(...W([-0.3, 2.34, 1.05]));
      }
      // crisp edges: a dark outline and a sunlit lip (the face's own path again: clips and blotches replaced it)
      ctx.beginPath(); sp.forEach((q, i) => (i ? ctx.lineTo(q.X, q.Y) : ctx.moveTo(q.X, q.Y))); ctx.closePath();
      ctx.lineWidth = Math.max(0.5, scr * 0.022);
      ctx.strokeStyle = "rgba(14,12,9,.55)"; ctx.stroke();
      if (diff > 0.45 && F.f.kind === "plate" && !burnt) {
        ctx.strokeStyle = `rgba(255,236,196,${0.22 * diff})`; ctx.lineWidth = Math.max(0.5, scr * 0.018);
        ctx.beginPath(); ctx.moveTo(sp[0].X, sp[0].Y); ctx.lineTo(sp[1].X, sp[1].Y); ctx.stroke();
      }
    }
    // antenna
    const a0 = v.p(...W([1.05, 2.32, 1.2])), a1 = v.p(...W([1.05 + Math.sin(t * 2.3 + T.x) * 0.15, 4.6, 1.5]));
    ctx.strokeStyle = "rgba(30,28,24,.85)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a0.X, a0.Y); ctx.lineTo(a1.X, a1.Y); ctx.stroke();
    // hit points as pips above
    out.top = v.p(...W([0, 3.3, 0.3]));
    out.muzzleW = W(aimPt([0, 1.88, -6.95], 0.6 * (T.recoil || 0)));
    out.muzzle = v.p(...out.muzzleW);
    out.centre = v.p(...W([0, 1.4, 0]));
    out.width = Math.abs(v.p(...W([2, 0.5, -3.6])).X - v.p(...W([-2, 0.5, -3.6])).X);
    out.rearL = W([-1.6, 0.25, 3.7]); out.rearR = W([1.6, 0.25, 3.7]); out.exhaust = W([0.9, 1.6, 3.5]);
    if (T.hp && !burnt) {
      const n = T.hp, s = out.top.s, pw = Math.max(5, s * 0.55), gap = Math.max(2, s * 0.15), tot = n * pw + (n - 1) * gap;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i < (T.hpLeft == null ? n : T.hpLeft) ? "#F2F0E6" : "rgba(242,240,230,.28)";
        ctx.fillRect(out.top.X - tot / 2 + i * (pw + gap), out.top.Y, pw, Math.max(3, pw * 0.5));
      }
    }
    return out;
  };

  /* ---------- the desert: sky, mountains, dunes, the road, roadside: cached once per size ---------- */
  const bgCache = new Map();
  I2.background = function (ctx, v, t) {
    const { W, H } = v;
    const key = W + "x" + H;
    let c = bgCache.get(key);
    if (!c) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c = document.createElement("canvas"); c.width = W * dpr; c.height = H * dpr;
      const g = c.getContext("2d"); g.scale(dpr, dpr);
      paintDesert(g, v);
      bgCache.set(key, c);
    }
    ctx.drawImage(c, 0, 0, W, H);
    // moving: heat shimmer over the far road, a burning wreck's smoke, drifting dust
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const y = v.hy + 4 + i * 3;
      ctx.fillStyle = `rgba(255,224,180,${0.05 + 0.03 * Math.sin(t * 3 + i)})`;
      ctx.fillRect(0, y + Math.sin(t * 4 + i) * 1.2, W, 2);
    }
    ctx.restore();
    I2.smokeColumn(ctx, v.p(-38, 0, 420), t, 0.5, 26);
    I2.smokeColumn(ctx, v.p(55, 0, 700), t + 3, 0.35, 18);
  };
  function paintDesert(g, v) {
    const { W, H, hy } = v;
    const sky = g.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, "#273A63"); sky.addColorStop(0.5, "#9A6E6A"); sky.addColorStop(0.85, "#E8A874"); sky.addColorStop(1, "#F6C98E");
    g.fillStyle = sky; g.fillRect(0, 0, W, hy + 2);
    // the low sun behind the far range, left of the road
    const sx = W * 0.2, sy = hy - 22;
    const sg = g.createRadialGradient(sx, sy, 0, sx, sy, W * 0.75);
    sg.addColorStop(0, "rgba(255,246,214,1)"); sg.addColorStop(0.05, "rgba(255,222,160,.9)"); sg.addColorStop(0.25, "rgba(255,178,110,.28)"); sg.addColorStop(1, "rgba(255,150,90,0)");
    g.fillStyle = sg; g.fillRect(0, 0, W, hy + 2);
    // high streaky clouds lit from below
    for (let i = 0; i < 7; i++) {
      const y = hy * (0.18 + i * 0.09), x = (i * 97) % W;
      g.fillStyle = `rgba(255,${190 - i * 8},${150 - i * 6},${0.18 - i * 0.015})`;
      g.beginPath(); g.ellipse(x, y, W * (0.3 + (i % 3) * 0.12), 3 + (i % 2) * 2, 0.02, 0, Math.PI * 2); g.fill();
    }
    // three mountain ranges, each nearer one darker and warmer (aerial perspective)
    const ranges = [[0.075, "#8E7488", 0.006, 1.1], [0.055, "#7A5B62", 0.011, 2.7], [0.03, "#6A4A44", 0.02, 4.1]];
    for (const [hh, col, fr, ph] of ranges) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, hy + 1);
      for (let x = 0; x <= W + 8; x += 4) {
        const k = Math.abs(Math.sin(x * fr + ph)) * 0.7 + Math.abs(Math.sin(x * fr * 2.3 + ph * 2)) * 0.3;
        g.lineTo(x, hy - H * hh * k - 2);
      }
      g.lineTo(W, hy + 1); g.fill();
      // sunlit ridges on the left faces
      g.strokeStyle = "rgba(255,200,150,.18)"; g.lineWidth = 1; g.stroke();
      g.save(); g.clip();
      for (let x = 0; x <= W; x += 2) {
        const f1 = (xx) => hy - H * hh * (Math.abs(Math.sin(xx * fr + ph)) * 0.7 + Math.abs(Math.sin(xx * fr * 2.3 + ph * 2)) * 0.3) - 2;
        const y = f1(x), slope = f1(x + 2) - y;
        g.fillStyle = slope < 0 ? "rgba(70,40,60,.18)" : "rgba(255,190,140,.14)";
        g.fillRect(x, y, 2, H * hh * 0.9);
      }
      g.restore();
    }
    // desert floor with dune bands lit from the left
    const gd = g.createLinearGradient(0, hy, 0, H);
    gd.addColorStop(0, "#D9AE7C"); gd.addColorStop(0.25, "#C3925E"); gd.addColorStop(1, "#8A5F3A");
    g.fillStyle = gd; g.fillRect(0, hy, W, H - hy);
    for (let z = 20; z < 900; z *= 1.13) {
      const y = v.p(0, 0, z).Y, h2 = Math.max(1, v.p(0, 0, z).Y - v.p(0, 0, z * 1.06).Y);
      g.fillStyle = `rgba(${Math.sin(z) > 0 ? "255,226,180" : "96,60,34"},${0.07 + 0.05 * Math.abs(Math.sin(z * 0.7))})`;
      g.beginPath();
      for (let x = 0; x <= W; x += 6) g.lineTo(x, y + Math.sin(x * 0.03 + z) * h2 * 0.8);
      g.lineTo(W, y + h2); g.lineTo(0, y + h2); g.fill();
    }
    // sand grain and ripples
    const rs = AR.rng(91);
    for (let i = 0; i < 2600; i++) {
      const y = hy + 2 + Math.pow(rs(), 1.2) * (H - hy), x = rs() * W;
      g.fillStyle = rs() < 0.5 ? `rgba(255,232,190,${0.1 + rs() * 0.14})` : `rgba(110,70,40,${0.08 + rs() * 0.12})`;
      g.fillRect(x, y, 1 + (y - hy) / H * 1.6, 1);
    }
    for (let z = 12; z < 300; z *= 1.07) {
      const p = v.p(0, 0, z);
      g.strokeStyle = `rgba(120,76,44,${0.1 + 0.08 * Math.sin(z * 3)})`; g.lineWidth = Math.max(0.6, p.s * 0.04);
      g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, p.Y + Math.sin(x * 0.05 + z * 1.7) * p.s * 0.12); g.stroke();
    }
    // the road: worn asphalt, gravel shoulders, cracks, tyre stains, centre dashes
    const RW = 4.6;
    const q = (x, z) => v.p(x, 0, z);
    const poly = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.X, p.Y) : g.moveTo(p.X, p.Y))); g.closePath(); g.fillStyle = fill; g.fill(); };
    poly([q(-RW - 1.4, 2000), q(RW + 1.4, 2000), q(RW + 1.4, 6), q(-RW - 1.4, 6)], "#A78158");
    const rg = g.createLinearGradient(0, hy, 0, H);
    rg.addColorStop(0, "#8D8079"); rg.addColorStop(0.4, "#6E625C"); rg.addColorStop(1, "#4F4540");
    poly([q(-RW, 2000), q(RW, 2000), q(RW, 6), q(-RW, 6)], rg);
    const r = AR.rng(17);
    for (let i = 0; i < 260; i++) {
      const x = (r() * 2 - 1) * RW, z = 8 + Math.pow(r(), 2) * 300, p = q(x, z);
      g.fillStyle = r() < 0.5 ? "rgba(30,26,24,.22)" : "rgba(200,190,170,.12)";
      g.fillRect(p.X, p.Y, Math.max(0.6, p.s * 0.08), Math.max(0.6, p.s * 0.03));
    }
    for (const tx of [-2.2, -1.4, 1.4, 2.2]) {
      g.strokeStyle = "rgba(40,32,28,.25)";
      g.beginPath(); for (let z = 7; z < 400; z *= 1.1) { const p = q(tx + Math.sin(z * 0.05) * 0.2, z); g.lineTo(p.X, p.Y); }
      g.lineWidth = 2; g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      // cracks
      let x = (r() * 2 - 1) * RW * 0.9, z = 8 + r() * 60;
      g.strokeStyle = "rgba(24,20,18,.5)"; g.lineWidth = 0.8; g.beginPath();
      let p = q(x, z); g.moveTo(p.X, p.Y);
      for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 0.9; z += (r() - 0.3) * 1.2; p = q(x, z); g.lineTo(p.X, p.Y); }
      g.stroke();
    }
    for (const sd of [-1, 1]) {
      g.strokeStyle = "rgba(240,224,190,.6)";
      g.beginPath(); for (let z = 6; z < 2000; z *= 1.08) { const p = q(sd * (RW - 0.25), z); g.lineTo(p.X, p.Y); }
      g.lineWidth = 1.5; g.stroke();
    }
    for (let z = 7; z < 900; z += 9) {
      const a = q(0, z), b = q(0, z + 4);
      g.strokeStyle = "rgba(246,232,196,.8)"; g.lineWidth = Math.max(0.8, a.s * 0.16);
      g.beginPath(); g.moveTo(a.X, a.Y); g.lineTo(b.X, b.Y); g.stroke();
    }
    // roadside: marker posts, power poles with sagging wire, rocks and scrub, all with long shadows to the right
    for (let z = 10; z < 400; z += 16) for (const sd of [-1, 1]) {
      const a = q(sd * (RW + 1.0), z), b = v.p(sd * (RW + 1.0), 1.0, z);
      g.strokeStyle = "#EDE3D0"; g.lineWidth = Math.max(0.8, a.s * 0.12); g.beginPath(); g.moveTo(a.X, a.Y); g.lineTo(b.X, b.Y); g.stroke();
      g.fillStyle = "#D04A2A"; g.fillRect(b.X - a.s * 0.06, b.Y, Math.max(1, a.s * 0.12), Math.max(1, a.s * 0.2));
    }
    let prevTop = null;
    for (let z = 14; z < 900; z += 48) {
      const a = q(-RW - 6, z), b = v.p(-RW - 6, 8, z);
      g.strokeStyle = "#3A2A20"; g.lineWidth = Math.max(0.8, a.s * 0.25); g.beginPath(); g.moveTo(a.X, a.Y); g.lineTo(b.X, b.Y); g.stroke();
      const cb = v.p(-RW - 6 - 0.8, 7.6, z), cb2 = v.p(-RW - 6 + 0.8, 7.6, z);
      g.lineWidth = Math.max(0.6, a.s * 0.12); g.beginPath(); g.moveTo(cb.X, cb.Y); g.lineTo(cb2.X, cb2.Y); g.stroke();
      if (prevTop) { g.strokeStyle = "rgba(40,30,24,.5)"; g.lineWidth = 0.7; g.beginPath(); g.moveTo(prevTop.X, prevTop.Y); g.quadraticCurveTo((prevTop.X + cb.X) / 2, Math.max(prevTop.Y, cb.Y) + 6, cb.X, cb.Y); g.stroke(); }
      prevTop = cb;
      // the pole's shadow across the sand
      const sh = q(-RW - 6 + 7, z + 5);
      g.strokeStyle = "rgba(70,40,20,.25)"; g.lineWidth = Math.max(0.8, a.s * 0.25); g.beginPath(); g.moveTo(a.X, a.Y); g.lineTo(sh.X, sh.Y); g.stroke();
    }
    for (let i = 0; i < 70; i++) {
      const sd = r() < 0.5 ? -1 : 1, x = sd * (RW + 2 + r() * 40), z = 9 + Math.pow(r(), 1.6) * 500;
      const p = q(x, z), s = p.s * (0.4 + r() * 0.9);
      if (r() < 0.55) {
        // a rock: lit top-left, dark bottom-right, long shadow
        g.fillStyle = "rgba(70,40,20,.3)"; g.beginPath(); g.ellipse(p.X + s * 0.9, p.Y, s * 1.3, s * 0.25, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#7A5A44"; g.beginPath(); g.ellipse(p.X, p.Y - s * 0.3, s * 0.7, s * 0.45, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "rgba(255,220,180,.35)"; g.beginPath(); g.ellipse(p.X - s * 0.2, p.Y - s * 0.45, s * 0.35, s * 0.2, 0, 0, Math.PI * 2); g.fill();
      } else {
        g.strokeStyle = "#5E6B3A"; g.lineWidth = Math.max(0.6, s * 0.12);
        for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(p.X, p.Y); g.lineTo(p.X + (k - 2) * s * 0.3, p.Y - s * (0.5 + (k % 2) * 0.3)); g.stroke(); }
      }
    }
    // a burnt-out wreck far off the road
    const wk = q(-14, 140);
    g.fillStyle = "#2A221E"; g.beginPath(); g.ellipse(wk.X, wk.Y - wk.s * 0.6, wk.s * 2.2, wk.s * 0.9, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(wk.X - wk.s * 0.2, wk.Y - wk.s * 1.6, wk.s * 2.4, wk.s * 0.25);
  }

  /* ---------- particles ---------- */
  I2.puff = function (ctx, X, Y, R, a, col) {
    if (a <= 0 || R <= 0) return;
    const g = ctx.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.6, `rgba(${col},${a * 0.5})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.fill();
  };
  I2.smokeColumn = function (ctx, base, t, a, n) {
    for (let k = 0; k < n; k++) {
      const u = ((t * 0.09 + k / n) % 1);
      const X = base.X + Math.sin(u * 5 + k) * 6 + u * 28, Y = base.Y - u * 140 * (base.s / 3 + 0.4);
      I2.puff(ctx, X, Y, 6 + u * 26, a * (1 - u) * 0.6, "48,40,38");
    }
  };
  /* Dust kicked up behind the tracks and exhaust from the deck. posAt(age) gives the tank's T at that age. */
  I2.trail = function (ctx, v, posAt, t) {
    for (let k = 1; k <= 12; k++) {
      const age = k * 0.11;
      const T = posAt(age);
      if (!T || T.burnt) continue;
      for (const sd of [-1, 1]) {
        const sc = MESH[T.kind].K.scale;
        const x = T.x + sd * 1.6 * sc + Math.sin(k * 3 + sd) * 0.4 * age, z = T.z + 3.7 * sc + age * 1.5, y = 0.3 + age * 1.6;
        const p = v.p(x, y, z);
        I2.puff(ctx, p.X, p.Y, p.s * (0.7 + age * 1.6), 0.5 * (1 - k / 13), "206,170,126");
      }
      const ex = v.p(T.x + 0.9, 1.8 + age * 2.4, T.z + 3.3 + age * 0.6);
      I2.puff(ctx, ex.X, ex.Y, ex.s * (0.35 + age * 0.9), 0.35 * (1 - k / 13), "60,54,50");
    }
  };
  /* The muzzle flash: a hot star, a shock ring, a burst of dust from the ground below and smoke rolling forward. */
  I2.flash = function (ctx, v, Mw, k) {
    if (k <= 0 || k >= 1) return;
    const m = v.p(Mw[0], Mw[1], Mw[2]), s = m.s;
    ctx.save();
    // dust ring kicked from the ground by the blast
    const g0 = v.p(Mw[0], 0.1, Mw[2] + 1);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, R = s * (1 + k * 5);
      I2.puff(ctx, g0.X + Math.cos(a) * R, g0.Y + Math.sin(a) * R * 0.25, s * (0.8 + k * 2.2), 0.55 * (1 - k), "214,180,134");
    }
    // forward smoke
    for (let i = 0; i < 5; i++) {
      const u = k * (0.6 + i * 0.1);
      const p = v.p(Mw[0] + Math.sin(i * 2) * u * 1.5, Mw[1] + u * 0.8, Mw[2] - u * 4);
      I2.puff(ctx, p.X, p.Y, p.s * (0.6 + u * 2.4), 0.6 * (1 - k), "120,110,100");
    }
    if (k < 0.35) {
      const f = 1 - k / 0.35;
      ctx.globalCompositeOperation = "lighter";
      I2.puff(ctx, m.X, m.Y, s * 3.4 * (0.6 + f), f * 0.9, "255,170,70");
      const fg = ctx.createRadialGradient(m.X, m.Y, 0, m.X, m.Y, s * 2.2 * (0.8 + f));
      fg.addColorStop(0, `rgba(255,255,236,${f})`); fg.addColorStop(0.35, `rgba(255,214,120,${f})`); fg.addColorStop(1, "rgba(255,120,40,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.26, R = (i % 2 ? 0.7 : 1.9 + (i % 4 ? 0 : 0.8)) * s * (0.9 + f);
        ctx.lineTo(m.X + Math.cos(a) * R, m.Y + Math.sin(a) * R * 0.75);
      }
      ctx.fill();
      ctx.strokeStyle = `rgba(255,240,210,${0.6 * f})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(m.X, m.Y, s * (1 + k * 4), s * (0.6 + k * 2), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  };
  /* An impact on a tank: fireball, sparks, flying debris, smoke. */
  I2.impact = function (ctx, X, Y, s, k, big) {
    if (k <= 0 || k >= 1) return;
    ctx.save();
    const R = s * (big ? 3.2 : 2.2);
    if (k < 0.25) { ctx.globalCompositeOperation = "lighter"; I2.puff(ctx, X, Y, R * 2.5, 1 - k / 0.25, "255,240,200"); ctx.globalCompositeOperation = "source-over"; }
    I2.puff(ctx, X, Y - k * R, R * (0.7 + k * 1.4), 1 - k, "255,150,50");
    I2.puff(ctx, X, Y - k * R * 1.4, R * (0.5 + k * 2), 0.75 * (1 - k * 0.6), "60,48,40");
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2, d = R * (0.4 + k * 2.6);
      ctx.fillStyle = `rgba(255,${200 - i * 6},90,${1 - k})`;
      ctx.fillRect(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.7 + k * k * R * 2, 2.2, 2.2);
    }
    ctx.restore();
  };

  /* ---------- the wall and our gun ---------- */
  I2.wall = function (ctx, v, aimX, aimY, t, o) {
    o = o || {};
    const { W, H } = v, top = v.wallTop;
    // sandbags along the parapet lip
    const bagH = 15;
    for (let row = 0; row < 2; row++) {
      for (let x = -20 + (row ? 18 : 0); x < W + 20; x += 36) {
        const y = top - bagH * (2 - row) + 4;
        if (Math.abs(x + 18 - W / 2) < W * 0.15 && row === 0) continue;
        const g = ctx.createLinearGradient(0, y, 0, y + bagH);
        g.addColorStop(0, "#C9AE80"); g.addColorStop(0.5, "#A88B5E"); g.addColorStop(1, "#6E5636");
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + 18, y + bagH / 2, 19, bagH / 2 + 1, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(60,44,26,.6)"; ctx.lineWidth = 1; ctx.stroke();
        ctx.strokeStyle = "rgba(80,60,36,.5)"; ctx.beginPath(); ctx.moveTo(x + 6, y + bagH / 2); ctx.lineTo(x + 30, y + bagH / 2); ctx.stroke();
      }
    }
    // concrete parapet face
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, "#8E8172"); g.addColorStop(0.06, "#776A5D"); g.addColorStop(1, "#3A322C");
    ctx.fillStyle = g; ctx.fillRect(0, top, W, H - top);
    ctx.fillStyle = "rgba(255,222,180,.5)"; ctx.fillRect(0, top, W, 2);
    const r = AR.rng(4);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(30,24,20,${0.15 + r() * 0.2})`; ctx.fillRect(r() * W, top + 6 + r() * (H - top - 6), 1 + r() * 3, 1 + r() * 2); }
    for (let x = 60; x < W; x += 96) { ctx.fillStyle = "rgba(20,16,12,.35)"; ctx.fillRect(x, top + 2, 1.5, H - top); }
    // the gun: a heavy barrel from the bottom centre, turning to the aim, with a shield
    const bx = W / 2, by = H + 20;
    const ang = Math.atan2(aimY - by, aimX - bx);
    const recoil = o.recoil || 0;
    ctx.save();
    ctx.translate(bx, by); ctx.rotate(ang);
    const L = (H - top) * 1.45 - recoil * 18;
    const cg = ctx.createLinearGradient(0, -22, 0, 22);
    cg.addColorStop(0, "#1E2227"); cg.addColorStop(0.32, "#8C96A3"); cg.addColorStop(0.5, "#5A626E"); cg.addColorStop(1, "#15181C");
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(0, -W * 0.08); ctx.lineTo(L, -W * 0.04); ctx.lineTo(L, W * 0.04); ctx.lineTo(0, W * 0.08); ctx.fill();
    ctx.fillStyle = "#111417"; ctx.fillRect(L - 16, -W * 0.055, 18, W * 0.11);
    ctx.fillStyle = "rgba(255,226,170,.5)"; ctx.fillRect(L - 14, -W * 0.055, 2, W * 0.11);
    if (o.flash > 0) {
      const f = o.flash;
      ctx.globalCompositeOperation = "lighter";
      I2.puff(ctx, L + 18, 0, 46 * (0.6 + f), f, "255,230,170");
    }
    ctx.restore();
    // gun shield
    ctx.fillStyle = "#2B2F33"; ctx.beginPath();
    ctx.moveTo(W / 2 - W * 0.2, H); ctx.lineTo(W / 2 - W * 0.16, H - (H - top) * 0.75); ctx.lineTo(W / 2 + W * 0.16, H - (H - top) * 0.75); ctx.lineTo(W / 2 + W * 0.2, H); ctx.fill();
    ctx.strokeStyle = "rgba(226,192,122,.5)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fillRect(W / 2 - W * 0.16, H - (H - top) * 0.75, W * 0.32, 3);
  };
  I2.crosshair = function (ctx, X, Y, locked, t) {
    const r = locked ? 19 : 22;
    ctx.save(); ctx.translate(X, Y);
    ctx.shadowColor = "rgba(0,0,0,.75)"; ctx.shadowBlur = 4;
    ctx.strokeStyle = locked ? "#F6D77E" : "#F2F4F8"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(r - 6, 0); ctx.lineTo(r + 8, 0); ctx.stroke(); }
    ctx.fillStyle = locked ? "#F6D77E" : "#F2F4F8"; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    if (locked) { ctx.strokeStyle = `rgba(246,215,126,${0.5 + 0.5 * Math.sin(t * 12)})`; ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  };
})();
