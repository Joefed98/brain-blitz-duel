/* Iron Wall, round 4: round 3 exactly (today's lanes, horizon, projection, tanks and the fuller home turret), with
   two changes. The weak spot in play is a smaller, subtler mark on its own rectangle (a glowing ember slot with a
   thin warm outline of the exact rectangle, no bloom); round 3's bright version stays for the close-up panel. And the
   roadside is a ruined town: rows of shelled houses in depth on both sides, compound walls, side streets running off
   between the rows, and rubble, all outside the road (inner edge 232 px from the centre line, the road's half width
   being 192) and inside today's scenery band (BT_SCENERY's 224 to 640 px out, z 40 to 1240). */
(function () {
  "use strict";
  const AR = window.AR, I3 = AR.iron3;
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
