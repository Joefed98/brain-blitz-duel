/* The Storm, gallery round (mockups only; nothing here is the game). Draws the upgraded play screen, the win and loss
   finishes and the reveal on canvas, at any phone size, from hand-placed moments in the game's own 390 × 780 world
   (the same lanes, rings, sparks and gold cells as stormRev 1; every threat drawn on the shape it collides with).
   window.__freeze(t) draws every phone at time t (seconds); ?t=<s> in the address does the same. */
(function () {
  "use strict";
  const SG = (window.SG = {});
  const W = 390, H = 780, TOP = 60;
  const GOLD = "#F2C75C", GOLD_PALE = "#FFF3CF", CYAN = "#4FE3FF", RED = "#FF4D5E", ORANGE = "#FF7A3C", WHITE = "#FFFFFF";
  const FONT = "Archivo, system-ui, sans-serif";
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  function hash(a, b) {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const colBand = (i) => [i * 65, (i + 1) * 65];
  const rowBand = (i) => [TOP + i * 120, TOP + (i + 1) * 120];
  SG.const = { W, H, TOP, GOLD, CYAN, RED, ORANGE };

  /* ============================== The world's scenery ============================== */

  /* Seeded scenery placed once: slabs, circuit runs, puddles, cracks. */
  const PUDDLES = [ [70, 250, 34, 15, 0.3], [300, 470, 46, 18, -0.2], [150, 690, 40, 14, 0.15], [330, 160, 24, 10, 0.4], [40, 560, 22, 9, 0] ];
  const TRACES = (function () {
    // Gold circuit runs along the slab seams: each a list of grid points (seams every 65 px across, 60 px down).
    const runs = [];
    for (let r = 0; r < 9; r++) {
      let cx = Math.floor(hash(r, 1) * 7), cy = 2 + Math.floor(hash(r, 2) * 11);
      const pts = [[cx, cy]];
      for (let k = 0; k < 5; k++) {
        if (hash(r, k + 9) < 0.5) cx = clamp(cx + (hash(r, k + 20) < 0.5 ? -1 : 1), 0, 6);
        else cy = clamp(cy + (hash(r, k + 30) < 0.5 ? -1 : 1), 1, 13);
        pts.push([cx, cy]);
      }
      runs.push(pts);
    }
    return runs;
  })();

  /** The ground (world px; x0..x1 may run past the world into the scene round it). */
  function paintGround(c, x0, x1, y1, warm, t, lit) {
    const g = c.createLinearGradient(0, 0, 0, y1);
    g.addColorStop(0, `rgb(${16 + warm * 22},${16 + warm * 4},${30 - warm * 10})`);
    g.addColorStop(0.5, `rgb(${11 + warm * 14},${13},${24 - warm * 8})`);
    g.addColorStop(1, `rgb(${8 + warm * 8},10,18)`);
    c.fillStyle = g;
    c.fillRect(x0, 0, x1 - x0, y1);
    // Slabs: 65 × 60, on the six column lanes and every half row lane (the lanes read before they light).
    const sx0 = Math.floor(x0 / 65) - 1, sx1 = Math.ceil(x1 / 65) + 1;
    for (let i = sx0; i < sx1; i++) {
      for (let j = 1; j * 60 < y1 + 60; j++) {
        const x = i * 65, y = j * 60;
        const v = hash(i + 40, j);
        c.fillStyle = `rgba(${150 + warm * 60},${160},${210 - warm * 80},${0.018 + v * 0.03})`;
        c.fillRect(x + 1.5, y + 1.5, 62, 57);
        c.fillStyle = "rgba(255,255,255,0.025)";
        c.fillRect(x + 1.5, y + 1.5, 62, 1);
        c.fillStyle = "rgba(0,0,0,0.35)";
        c.fillRect(x, y, 65, 1.5);
        c.fillRect(x, y, 1.5, 60);
        if (v > 0.82) {
          // A hairline crack in the slab.
          c.strokeStyle = "rgba(0,0,0,0.4)";
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x + 8 + v * 20, y + 6);
          c.lineTo(x + 20 + v * 14, y + 24);
          c.lineTo(x + 14 + v * 30, y + 40);
          c.stroke();
        }
      }
    }
    // Puddles holding the sky's light.
    for (const [px, py, rx, ry, rot] of PUDDLES) {
      c.save();
      c.translate(px, py);
      c.rotate(rot);
      const pg = c.createRadialGradient(-rx * 0.3, -ry * 0.3, 1, 0, 0, rx);
      pg.addColorStop(0, `rgba(${90 + warm * 80},${110 - warm * 30},${170 - warm * 80},0.22)`);
      pg.addColorStop(1, "rgba(20,26,48,0.12)");
      c.fillStyle = pg;
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(160,190,255,0.10)";
      c.lineWidth = 1;
      c.stroke();
      // Rain rings on it.
      for (let k = 0; k < 2; k++) {
        const ph = (t * 0.9 + hash(px, k) * 3) % 1;
        c.strokeStyle = `rgba(200,220,255,${0.16 * (1 - ph)})`;
        c.beginPath();
        c.ellipse((hash(py, k) - 0.5) * rx, (hash(px, k + 3) - 0.5) * ry, 2 + ph * 9, 1 + ph * 4, 0, 0, TAU);
        c.stroke();
      }
      c.restore();
    }
    // Circuit runs: thin gold traces with nodes, a pulse of current running along each.
    for (let r = 0; r < TRACES.length; r++) {
      const pts = TRACES[r].map(([a, b]) => [a * 65, b * 60]);
      c.strokeStyle = lit ? `rgba(255,214,110,${0.55 * lit})` : "rgba(242,199,92,0.2)";
      c.lineWidth = lit ? 2 : 1.2;
      c.beginPath();
      pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
      for (const [x, y] of [pts[0], pts[pts.length - 1]]) {
        c.fillStyle = lit ? `rgba(255,230,160,${0.8 * lit})` : "rgba(242,199,92,0.38)";
        c.beginPath();
        c.arc(x, y, 2.6, 0, TAU);
        c.fill();
      }
      if (!lit) {
        const seg = (t * 0.55 + hash(r, 99)) % 1 * (pts.length - 1);
        const k = Math.floor(seg), f = seg - k;
        const x = lerp(pts[k][0], pts[k + 1][0], f), y = lerp(pts[k][1], pts[k + 1][1], f);
        const pg = c.createRadialGradient(x, y, 0, x, y, 9);
        pg.addColorStop(0, "rgba(255,230,150,0.75)");
        pg.addColorStop(1, "rgba(255,226,140,0)");
        c.fillStyle = pg;
        c.fillRect(x - 9, y - 9, 18, 18);
      }
    }
  }

  /** Cloud shadows drifting over the ground, rain and charge motes in the air (all quiet, all under the threats). */
  function paintAir(c, x0, x1, y1, t, quiet, warm) {
    for (let k = 0; k < 3; k++) {
      const x = ((hash(k, 5) * 500 + t * 9) % 620) - 115;
      const y = ((hash(k, 6) * 700 + t * 14) % 900) - 60;
      const r = 120 + hash(k, 7) * 70;
      const g = c.createRadialGradient(x, y, 10, x, y, r);
      g.addColorStop(0, `rgba(0,0,6,${0.26 * quiet})`);
      g.addColorStop(1, "rgba(0,0,6,0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Charge motes rising in the air.
    for (let k = 0; k < 34; k++) {
      const x = x0 + hash(k, 11) * (x1 - x0) + Math.sin(t * 0.8 + k) * 6;
      const y = TOP + ((hash(k, 12) * (y1 - TOP) - t * (8 + hash(k, 13) * 10)) % (y1 - TOP) + (y1 - TOP)) % (y1 - TOP);
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + k * 1.7);
      c.fillStyle = k % 3 === 0 ? `rgba(79,227,255,${0.28 * tw * quiet})` : `rgba(255,${210 - warm * 60},120,${0.3 * tw * quiet})`;
      c.beginPath();
      c.arc(x, y, 1 + hash(k, 14) * 0.9, 0, TAU);
      c.fill();
    }
  }

  function paintRain(c, x0, x1, y1, t, amount) {
    c.strokeStyle = `rgba(190,205,255,${0.09 * amount})`;
    c.lineWidth = 1;
    c.beginPath();
    const n = Math.round(70 * amount);
    for (let k = 0; k < n; k++) {
      const x = x0 + ((hash(k, 21) * (x1 - x0 + 80) + t * 60) % (x1 - x0 + 80)) - 40;
      const y = (hash(k, 22) * (y1 + 40) + t * 520) % (y1 + 40) - 20;
      c.moveTo(x, y);
      c.lineTo(x - 4, y + 15);
    }
    c.stroke();
  }

  /** The storm front: cloud banks over the top band (the slim HUD sits on it), lit from inside by sheet lightning. */
  function paintFront(c, x0, x1, t, warm, part, flashOn) {
    part = part || 0; // 0 closed, 1 parted (the win)
    const base = c.createLinearGradient(0, 0, 0, 92);
    base.addColorStop(0, `rgba(${20 + warm * 40},${16 + warm * 6},${40 - warm * 18},${0.98 - part * 0.6})`);
    base.addColorStop(0.62, `rgba(${26 + warm * 40},${20 + warm * 6},${48 - warm * 18},${0.9 - part * 0.6})`);
    base.addColorStop(1, "rgba(10,10,20,0)");
    c.fillStyle = base;
    c.fillRect(x0, 0, x1 - x0, 92);
    // Lobes, back to front: deep violet clouds, warming as the storm rises, lit from above.
    for (let layer = 0; layer < 4; layer++) {
      const n = 8 + layer;
      const span = (x1 - x0) / n;
      for (let k = -1; k < n + 1; k++) {
        let x = x0 + (k + 0.5) * span + ((t * (3 + layer * 2.5) + hash(k, layer) * 40) % span);
        const dir = x < (x0 + x1) / 2 ? -1 : 1;
        x += dir * part * (160 + layer * 40);
        const y = 6 + layer * 16 + hash(k, layer + 7) * 12;
        const r = 26 + hash(k, layer + 3) * 20 + (3 - layer) * 4;
        const R = 30 + layer * 9 + warm * 46, G = 26 + layer * 6 - warm * 4, B = 58 + layer * 10 - warm * 26;
        const g = c.createRadialGradient(x - r * 0.15, y - r * 0.55, 1, x, y + r * 0.1, r);
        g.addColorStop(0, `rgba(${R + 62},${G + 50},${B + 70},${0.95 - part * 0.55})`);
        g.addColorStop(0.28, `rgba(${R + 14},${G + 8},${B + 18},${0.95 - part * 0.55})`);
        g.addColorStop(0.75, `rgba(${R * 0.7},${G * 0.7},${B * 0.75},${0.9 - part * 0.55})`);
        g.addColorStop(1, `rgba(${R * 0.3},${G * 0.3},${B * 0.4},0)`);
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
      }
    }
    // Forks of lightning inside the front, short and high (never reaching the arena, so never read as a strike).
    for (let f = 0; f < 2; f++) {
      const cyc = 2.3 + f * 1.4;
      const ph = (t + f * 0.9) % cyc;
      if (ph > 0.12) continue;
      const fx = x0 + hash(Math.floor((t + f * 0.9) / cyc), f + 40) * (x1 - x0);
      c.strokeStyle = `rgba(230,220,255,${0.9 * (1 - ph / 0.12)})`;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(fx, 4);
      let fy = 4, xx = fx;
      for (let s2 = 0; s2 < 5; s2++) { xx += (hash(f, s2 + Math.floor(t)) - 0.5) * 22; fy += 9; c.lineTo(xx, fy); }
      c.stroke();
    }
    // Sheet lightning inside the front (never in the arena: it must not look like a strike).
    const fl = flashOn != null ? flashOn : (t % 3.7) < 0.16 ? 1 - (t % 3.7) / 0.16 : 0;
    if (fl > 0) {
      const fx = x0 + hash(Math.floor(t / 3.7), 1) * (x1 - x0);
      const g = c.createRadialGradient(fx, 30, 4, fx, 30, 130);
      g.addColorStop(0, `rgba(200,190,255,${0.42 * fl})`);
      g.addColorStop(1, "rgba(200,190,255,0)");
      c.fillStyle = g;
      c.fillRect(fx - 130, 0, 260, 90);
    }
    // The front's lit underside: a thin warm rim where it meets the plain.
    c.fillStyle = `rgba(${242},${150 + (1 - warm) * 49},${92 - warm * 30},${0.16 - part * 0.1})`;
    c.fillRect(x0, 64, x1 - x0, 1.5);
  }

  /* ============================== Threats, gold, the spark ============================== */

  function jag(c, x, y0, y1, reach, seed, horiz) {
    const n = Math.max(6, Math.floor(Math.abs(y1 - y0) / 26));
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const off = i === 0 || i === n ? 0 : (hash(seed, i) * 2 - 1) * reach;
      const y = y0 + ((y1 - y0) * i) / n;
      if (horiz) i ? c.lineTo(y, x + off) : c.moveTo(y, x + off);
      else i ? c.lineTo(x + off, y) : c.moveTo(x + off, y);
    }
    c.stroke();
  }

  function laneRect(rows, i) {
    if (rows) { const [a, b] = rowBand(i); return [0, a, W, b - a]; }
    const [a, b] = colBand(i);
    return [a, TOP, b - a, H - TOP];
  }

  /** A lane pattern's warning: lit lanes charge (gold, hatched, flickering faster as the strike nears); safe lanes
   * outlined in cyan with SAFE. k: 0 at the warning's start, 1 at the strike. */
  function drawLaneWarn(c, L, t) {
    const k = L.k;
    const rate = 4 + k * 14;
    const flick = 0.5 + 0.5 * Math.sin(t * rate * TAU * 0.5);
    for (let i = 0; i < 6; i++) {
      const [x, y, w, h] = laneRect(L.rows, i);
      if (L.mask & (1 << i)) {
        c.fillStyle = `rgba(242,199,92,${0.10 + 0.14 * k + 0.08 * flick})`;
        c.fillRect(x, y, w, h);
        // Hatching that streams towards the ground the strike will hit.
        c.save();
        c.beginPath();
        c.rect(x, y, w, h);
        c.clip();
        c.strokeStyle = `rgba(255,220,130,${0.16 + 0.12 * k})`;
        c.lineWidth = 2;
        c.beginPath();
        const off = (t * 40) % 22;
        if (L.rows) for (let s = -h; s < w + h; s += 22) { c.moveTo(x + s + off, y); c.lineTo(x + s + off - h, y + h); }
        else for (let s = -w; s < h + w; s += 22) { c.moveTo(x, y + s + off); c.lineTo(x + w, y + s + off - w); }
        c.stroke();
        c.restore();
        // Dashed edges on the exact band.
        c.setLineDash([7, 5]);
        c.strokeStyle = `rgba(255,214,110,${0.55 + 0.35 * flick})`;
        c.lineWidth = 2;
        c.strokeRect(x + 1, y + 1, w - 2, h - 2);
        c.setLineDash([]);
        // The charge gathering where the strike will come from.
        const nx = L.rows ? 6 : x + w / 2, ny = L.rows ? y + h / 2 : TOP - 4;
        const r = 7 + k * 9 + flick * 2;
        const g = c.createRadialGradient(nx, ny, 0, nx, ny, r * 2.2);
        g.addColorStop(0, "rgba(255,248,220,0.95)");
        g.addColorStop(0.35, "rgba(242,199,92,0.7)");
        g.addColorStop(1, "rgba(242,199,92,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(nx, ny, r * 2.2, 0, TAU);
        c.fill();
        // The fuse: how near the strike is, along the lane's leading edge.
        c.fillStyle = "rgba(255,236,180,0.9)";
        if (L.rows) c.fillRect(x, y, 4, h * k);
        else c.fillRect(x, y, w * k, 4);
      } else {
        c.fillStyle = "rgba(79,227,255,0.05)";
        c.fillRect(x, y, w, h);
        c.strokeStyle = "rgba(79,227,255,0.85)";
        c.lineWidth = 2.5;
        c.strokeRect(x + 3, y + 3, w - 6, h - 6);
        // Chevrons pointing in, and the word.
        c.fillStyle = CYAN;
        const mx = x + w / 2, my = y + h / 2;
        const ch = (cx, cy, dir) => {
          c.beginPath();
          if (L.rows) { c.moveTo(cx, cy - 7 * dir); c.lineTo(cx - 7, cy - 13 * dir); c.lineTo(cx + 7, cy - 13 * dir); }
          else { c.moveTo(cx - 7 * dir, cy); c.lineTo(cx - 13 * dir, cy - 7); c.lineTo(cx - 13 * dir, cy + 7); }
          c.closePath();
          c.fill();
        };
        if (L.rows) for (const sx of [40, W - 40]) { ch(sx, y + 18, -1); ch(sx, y + h - 18, 1); }
        else for (const sy of [TOP + 150, H - 150]) { ch(x + 12, sy, -1); ch(x + w - 12, sy, 1); }
        label(c, "SAFE", L.rows ? W / 2 : mx, L.rows ? my : L.labelY || H - 52, 13, CYAN);
      }
    }
  }

  /** A lane pattern striking: every lit lane is a sheet of lightning, white-hot in the core. */
  function drawLaneStrike(c, L, t, seed) {
    for (let i = 0; i < 6; i++) {
      if (!(L.mask & (1 << i))) continue;
      const [x, y, w, h] = laneRect(L.rows, i);
      const g = L.rows ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "rgba(40,170,210,0.92)");
      g.addColorStop(0.5, "rgba(215,248,255,0.96)");
      g.addColorStop(1, "rgba(40,170,210,0.92)");
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.shadowColor = CYAN;
      c.shadowBlur = 14;
      for (let b = 0; b < 3; b++) {
        c.strokeStyle = b === 1 ? WHITE : "rgba(255,255,255,0.75)";
        c.lineWidth = b === 1 ? 3.2 : 1.6;
        const s = seed * 13 + i * 7 + b + Math.floor(t * 30);
        if (L.rows) jag(c, y + h * (0.25 + b * 0.25), x, x + w, h * 0.16, s, true);
        else jag(c, x + w * (0.25 + b * 0.25), y, y + h, w * 0.16, s, false);
      }
      c.restore();
      c.strokeStyle = WHITE;
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  /** A closing ring: the doomed ground washed red, the dashed ring (a solid band once it closes), arrows in, the
   * gold SAFE pocket. */
  function drawClosing(c, R, t) {
    const closing = R.phase === "close";
    c.save();
    c.beginPath();
    c.arc(R.x, R.y, R.r, 0, TAU);
    c.arc(R.x, R.y, R.pocket, 0, TAU, true);
    c.fillStyle = `rgba(255,77,94,${closing ? 0.16 : 0.10})`;
    c.fill("evenodd");
    c.restore();
    if (closing) {
      c.shadowColor = RED;
      c.shadowBlur = 18;
      c.strokeStyle = RED;
      c.lineWidth = 8;
      c.beginPath();
      c.arc(R.x, R.y, R.r, 0, TAU);
      c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = "rgba(255,220,225,0.9)";
      c.lineWidth = 2;
      c.stroke();
    } else {
      c.setLineDash([12, 8]);
      c.strokeStyle = RED;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(R.x, R.y, R.r, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    // Arrows pointing in, on the ring.
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * TAU + 0.2;
      const rr = R.r - 18 - ((t * 24) % 14);
      const x = R.x + Math.cos(ang) * rr, y = R.y + Math.sin(ang) * rr;
      if (y < TOP + 8 || y > H - 8 || x < 8 || x > W - 8) continue;
      c.save();
      c.translate(x, y);
      c.rotate(ang + Math.PI);
      c.fillStyle = "rgba(255,120,132,0.9)";
      c.beginPath();
      c.moveTo(10, 0);
      c.lineTo(-6, -7);
      c.lineTo(-2, 0);
      c.lineTo(-6, 7);
      c.closePath();
      c.fill();
      c.restore();
    }
    // The pocket.
    const pg = c.createRadialGradient(R.x, R.y, 0, R.x, R.y, R.pocket);
    pg.addColorStop(0, "rgba(242,199,92,0.22)");
    pg.addColorStop(1, "rgba(242,199,92,0.08)");
    c.fillStyle = pg;
    c.beginPath();
    c.arc(R.x, R.y, R.pocket, 0, TAU);
    c.fill();
    c.setLineDash([6, 4]);
    c.strokeStyle = GOLD;
    c.lineWidth = 2.5;
    c.stroke();
    c.setLineDash([]);
    label(c, "SAFE", R.x, R.y - R.pocket + 16, 13, GOLD);
  }

  function drawOrb(c, o, t) {
    const len = 26;
    const m = Math.hypot(o.vx, o.vy) || 1;
    const tx = o.x - (o.vx / m) * len, ty = o.y - (o.vy / m) * len;
    const g = c.createLinearGradient(tx, ty, o.x, o.y);
    g.addColorStop(0, "rgba(255,122,60,0)");
    g.addColorStop(1, "rgba(255,122,60,0.75)");
    c.strokeStyle = g;
    c.lineWidth = 7;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(tx, ty);
    c.lineTo(o.x, o.y);
    c.stroke();
    c.lineCap = "butt";
    const gl = c.createRadialGradient(o.x, o.y, 2, o.x, o.y, 20);
    gl.addColorStop(0, "rgba(255,122,60,0.5)");
    gl.addColorStop(1, "rgba(255,122,60,0)");
    c.fillStyle = gl;
    c.fillRect(o.x - 20, o.y - 20, 40, 40);
    c.fillStyle = ORANGE;
    c.beginPath();
    c.arc(o.x, o.y, 8, 0, TAU);
    c.fill();
    c.fillStyle = "#FFE2C8";
    c.beginPath();
    c.arc(o.x - 1.5, o.y - 1.5, 3.4, 0, TAU);
    c.fill();
    // A flicker of sparks off it.
    c.strokeStyle = "rgba(255,190,120,0.8)";
    c.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) {
      const a = hash(Math.floor(t * 20), k + o.x) * TAU;
      c.beginPath();
      c.moveTo(o.x + Math.cos(a) * 9, o.y + Math.sin(a) * 9);
      c.lineTo(o.x + Math.cos(a) * 14, o.y + Math.sin(a) * 14);
      c.stroke();
    }
  }

  /** An orange spark's warning: an arrow just inside the edge it will come in from. */
  function drawWarnArrow(c, a, t) {
    const pulse = 0.6 + 0.4 * Math.sin(t * 14);
    c.save();
    c.translate(a.x, a.y);
    c.rotate(a.ang);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 22);
    g.addColorStop(0, `rgba(255,122,60,${0.4 * pulse})`);
    g.addColorStop(1, "rgba(255,122,60,0)");
    c.fillStyle = g;
    c.fillRect(-22, -22, 44, 44);
    c.fillStyle = ORANGE;
    c.globalAlpha = 0.6 + 0.4 * pulse;
    c.beginPath();
    c.moveTo(12, 0);
    c.lineTo(-7, -9);
    c.lineTo(-3, 0);
    c.lineTo(-7, 9);
    c.closePath();
    c.fill();
    c.restore();
  }

  /** A gold cell: a lit hexagonal cell with the bolt inside its pickup circle, and a ring of life left. */
  function drawCell(c, cell, t) {
    const { x, y } = cell;
    const glow = c.createRadialGradient(x, y, 2, x, y, 26);
    glow.addColorStop(0, `rgba(242,199,92,${0.45 + 0.15 * Math.sin(t * 4)})`);
    glow.addColorStop(1, "rgba(242,199,92,0)");
    c.fillStyle = glow;
    c.fillRect(x - 26, y - 26, 52, 52);
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + Math.PI / 6;
      const px = x + Math.cos(a) * 10, py = y + Math.sin(a) * 10;
      k ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
    const fg = c.createLinearGradient(x - 8, y - 10, x + 8, y + 10);
    fg.addColorStop(0, "#FFF0B8");
    fg.addColorStop(0.5, GOLD);
    fg.addColorStop(1, "#B88A2C");
    c.fillStyle = fg;
    c.fill();
    c.strokeStyle = "#FFF6D8";
    c.lineWidth = 1.2;
    c.stroke();
    c.fillStyle = "#3A2A08";
    c.beginPath();
    c.moveTo(x + 1.5, y - 7);
    c.lineTo(x - 4, y + 1);
    c.lineTo(x, y + 1);
    c.lineTo(x - 2, y + 7);
    c.lineTo(x + 4.5, y - 2);
    c.lineTo(x + 0.5, y - 2);
    c.closePath();
    c.fill();
    const life = cell.life == null ? 0.7 : cell.life;
    c.strokeStyle = "rgba(255,236,180,0.85)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * life);
    c.stroke();
  }

  /** The spark: a white-hot core in a gold rim at its collision radius (9), crackling, with an afterglow trail. */
  function drawSpark(c, s, t, opts) {
    opts = opts || {};
    const trail = s.trail || [];
    trail.forEach(([x, y], i) => {
      const k = (i + 1) / (trail.length + 1);
      c.fillStyle = `rgba(242,199,92,${0.22 * k})`;
      c.beginPath();
      c.arc(x, y, 3 + 5 * k, 0, TAU);
      c.fill();
    });
    const big = opts.big || 1;
    const g = c.createRadialGradient(s.x, s.y, 3, s.x, s.y, 34 * big);
    g.addColorStop(0, "rgba(255,240,190,0.55)");
    g.addColorStop(1, "rgba(242,199,92,0)");
    c.fillStyle = g;
    c.fillRect(s.x - 34 * big, s.y - 34 * big, 68 * big, 68 * big);
    // Crackle.
    c.strokeStyle = "rgba(160,240,255,0.95)";
    c.lineWidth = 1.4;
    for (let k = 0; k < 4; k++) {
      const a = hash(Math.floor(t * 18), k) * TAU;
      const r0 = 10, r1 = 15 + hash(Math.floor(t * 18), k + 5) * 6;
      c.beginPath();
      c.moveTo(s.x + Math.cos(a) * r0, s.y + Math.sin(a) * r0);
      c.lineTo(s.x + Math.cos(a + 0.25) * (r0 + r1) / 2, s.y + Math.sin(a + 0.25) * (r0 + r1) / 2);
      c.lineTo(s.x + Math.cos(a - 0.1) * r1, s.y + Math.sin(a - 0.1) * r1);
      c.stroke();
    }
    c.fillStyle = WHITE;
    c.beginPath();
    c.arc(s.x, s.y, 6.5, 0, TAU);
    c.fill();
    c.strokeStyle = GOLD;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(s.x, s.y, 7.5, 0, TAU);
    c.stroke();
  }

  function label(c, s, x, y, size, colour) {
    c.font = `900 ${size}px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 4;
    c.strokeStyle = "rgba(4,5,10,0.85)";
    c.strokeText(s, x, y);
    c.fillStyle = colour;
    c.fillText(s, x, y);
  }

  /* ============================== The HUD (one big figure) ============================== */

  function bolt(c, x, y, s, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(x + 2 * s, y - 11 * s);
    c.lineTo(x - 6 * s, y + 2 * s);
    c.lineTo(x, y + 2 * s);
    c.lineTo(x - 3 * s, y + 11 * s);
    c.lineTo(x + 7 * s, y - 3 * s);
    c.lineTo(x + 1 * s, y - 3 * s);
    c.closePath();
    c.fill();
  }
  const STAGE_COLS = ["#FFE9A8", "#F9D27A", "#F6B25A", "#F98C48", "#FF5F44"];

  /** The slim HUD on the storm front, in screen px: hits left (three bolts), seconds survived (the one big figure),
   * the storm's stage. */
  function paintHud(c, bw, st, t) {
    const shade = c.createLinearGradient(0, 0, 0, 58);
    shade.addColorStop(0, "rgba(4,5,10,0.55)");
    shade.addColorStop(1, "rgba(4,5,10,0)");
    c.fillStyle = shade;
    c.fillRect(0, 0, bw, 58);
    // Hits left.
    for (let i = 0; i < 3; i++) {
      const on = i < st.hitsLeft;
      const broken = st.breaking && i === st.hitsLeft;
      const x = 22 + i * 21;
      if (on) {
        c.shadowColor = GOLD;
        c.shadowBlur = 8;
      }
      bolt(c, x, 26, 0.95, on ? GOLD : broken ? RED : "rgba(150,150,170,0.28)");
      c.shadowBlur = 0;
    }
    // Seconds survived.
    const secs = st.secs.toFixed(1);
    c.font = `900 40px ${FONT}`;
    const nw = c.measureText(secs).width;
    c.font = `800 18px ${FONT}`;
    const sw = c.measureText("s").width;
    const x0 = bw / 2 - (nw + 3 + sw) / 2;
    c.textBaseline = "alphabetic";
    c.textAlign = "left";
    c.font = `900 40px ${FONT}`;
    c.lineJoin = "round";
    c.lineWidth = 5;
    c.strokeStyle = "rgba(4,5,10,0.7)";
    c.strokeText(secs, x0, 42);
    c.shadowColor = "rgba(242,199,92,0.65)";
    c.shadowBlur = 14;
    c.fillStyle = st.secsColour || GOLD_PALE;
    c.fillText(secs, x0, 42);
    c.shadowBlur = 0;
    c.font = `800 18px ${FONT}`;
    c.fillStyle = "rgba(255,243,207,0.8)";
    c.fillText("s", x0 + nw + 3, 42);
    // The storm's stage: a chip with five pips.
    c.font = `800 12px ${FONT}`;
    const lw = c.measureText("STORM").width;
    const cw = 10 + lw + 8 + 5 * 6.4 + 8, ch = 26, cx = bw - 12 - cw, cy = 13;
    c.fillStyle = "rgba(6,8,16,0.72)";
    roundRect(c, cx, cy, cw, ch, 13);
    c.fill();
    c.strokeStyle = "rgba(242,199,92,0.28)";
    c.lineWidth = 1;
    c.stroke();
    c.font = `800 12px ${FONT}`;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillStyle = "#EEF2FF";
    c.fillText("STORM", cx + 10, cy + ch / 2 + 0.5);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i < st.stage ? STAGE_COLS[i] : "rgba(150,150,170,0.25)";
      roundRect(c, cx + 10 + lw + 8 + i * 6.4, cy + 8, 4.2, 10, 2);
      c.fill();
    }
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* ============================== One frame of play ============================== */

  /** Draw a moment into a play box of bw × bh CSS px. */
  function drawPlay(c, bw, bh, st, t) {
    const s = Math.min(bw / W, bh / H);
    const ox = (bw - W * s) / 2;
    const wx0 = -ox / s, wx1 = (bw - ox) / s, wy1 = bh / s;
    const warm = st.warm || 0;
    c.save();
    c.translate(ox, 0);
    c.scale(s, s);
    const busy = st.lanes || st.closing || st.lanes2;
    const lit = st.lit || 0;
    paintGround(c, wx0, wx1, wy1, warm, t, lit);
    paintAir(c, wx0, wx1, wy1, t, busy ? 0.45 : 1, warm);
    for (const sc of st.scorch || []) {
      const g = c.createRadialGradient(sc.x, sc.y, 2, sc.x, sc.y, sc.r);
      g.addColorStop(0, "rgba(0,0,0,0.55)");
      g.addColorStop(0.6, "rgba(40,20,10,0.3)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(sc.x, sc.y, sc.r, 0, TAU);
      c.fill();
    }
    if (st.lanesScorch) {
      // The strike's burn along the lanes it hit.
      for (let i = 0; i < 6; i++) if (st.lanesScorch.mask & (1 << i)) {
        const [x, y, w, h] = laneRect(st.lanesScorch.rows, i);
        c.fillStyle = "rgba(0,0,0,0.42)";
        c.fillRect(x, y, w, h);
        c.strokeStyle = "rgba(255,120,60,0.25)";
        c.lineWidth = 1.5;
        jag(c, x + w / 2, y, y + h, w * 0.2, i * 31 + 4, false);
      }
    }
    // The storm takes the light while a big threat is on: a veil under every warning, so the warning is the clearest
    // thing on screen.
    if (busy) {
      c.fillStyle = "rgba(3,4,9,0.42)";
      c.fillRect(wx0, TOP, wx1 - wx0, wy1 - TOP);
    }
    if (st.lit) {
      const g = c.createRadialGradient(st.spark.x, st.spark.y, 10, st.spark.x, st.spark.y, 520 * st.lit);
      g.addColorStop(0, `rgba(255,214,110,${0.22 * st.lit})`);
      g.addColorStop(1, "rgba(255,214,110,0)");
      c.fillStyle = g;
      c.fillRect(wx0, 0, wx1 - wx0, wy1);
    }
    if (st.spark && !st.shattered) {
      // The spark lights the wet ground round it.
      const g = c.createRadialGradient(st.spark.x, st.spark.y, 4, st.spark.x, st.spark.y, 120);
      g.addColorStop(0, "rgba(255,214,120,0.16)");
      g.addColorStop(1, "rgba(255,214,120,0)");
      c.fillStyle = g;
      c.fillRect(st.spark.x - 120, st.spark.y - 120, 240, 240);
    }
    paintRain(c, wx0, wx1, wy1, t, st.rain == null ? 1 : st.rain);
    {
      // Depth: the plain falls into shadow towards the edges (under every threat, so none is dimmed).
      const v = c.createRadialGradient(195, 440, 160, 195, 440, 560);
      v.addColorStop(0, "rgba(0,0,4,0)");
      v.addColorStop(1, "rgba(0,0,4,0.5)");
      c.fillStyle = v;
      c.fillRect(wx0, 0, wx1 - wx0, wy1);
    }
    // Arena edges where the scene runs on past the world (narrower phones): a faint storm fence.
    if (ox > 1) {
      for (const ex of [0, W]) {
        const g = c.createLinearGradient(ex - 10, 0, ex + 10, 0);
        g.addColorStop(0, "rgba(79,227,255,0)");
        g.addColorStop(0.5, "rgba(79,227,255,0.16)");
        g.addColorStop(1, "rgba(79,227,255,0)");
        c.fillStyle = g;
        c.fillRect(ex - 10, TOP, 20, wy1 - TOP);
        c.fillStyle = "rgba(79,227,255,0.35)";
        c.fillRect(ex - 0.5, TOP, 1, wy1 - TOP);
        for (let y = TOP + 40; y < wy1; y += 120) {
          c.fillStyle = "rgba(160,190,220,0.35)";
          c.fillRect(ex - 2.5, y, 5, 12);
        }
      }
      c.fillStyle = "rgba(2,3,8,0.35)";
      c.fillRect(wx0, TOP, -wx0, wy1 - TOP);
      c.fillRect(W, TOP, wx1 - W, wy1 - TOP);
    }
    paintFront(c, wx0, wx1, t, warm, st.part || 0, st.flash);
    if (st.lanes && st.lanes.phase === "warn") drawLaneWarn(c, st.lanes, t);
    if (st.lanes2 && st.lanes2.phase === "warn") drawLaneWarn(c, st.lanes2, t);
    if (st.closing) drawClosing(c, st.closing, t);
    for (const a of st.arrows || []) drawWarnArrow(c, a, t);
    for (const cell of st.cells || []) drawCell(c, cell, t);
    for (const o of st.orbs || []) drawOrb(c, o, t);
    if (st.fizz) for (const f of st.fizz) {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU + f.x;
        const r = 6 + f.k * 18;
        c.strokeStyle = `rgba(255,200,140,${0.8 * (1 - f.k)})`;
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(f.x + Math.cos(a) * r * 0.5, f.y + Math.sin(a) * r * 0.5);
        c.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r);
        c.stroke();
      }
    }
    if (st.spark && !st.shattered) drawSpark(c, st.spark, t, { big: st.sparkBig });
    if (st.lanes && st.lanes.phase === "strike") drawLaneStrike(c, st.lanes, t, 3);
    if (st.lanes2 && st.lanes2.phase === "strike") drawLaneStrike(c, st.lanes2, t, 5);
    if (st.close) {
      const { x, y, age } = st.close;
      for (let k = 0; k < 2; k++) {
        const r = 16 + age * 34 + k * 10;
        c.strokeStyle = `rgba(79,227,255,${(0.95 - age * 0.6) * (1 - k * 0.45)})`;
        c.lineWidth = 3 - k;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.stroke();
      }
      label(c, "CLOSE +4", x + (x > W - 80 ? -48 : x < 80 ? 48 : 0), y - 42 - age * 10, 17, CYAN);
    }
    for (const p of st.pops || []) label(c, p.s, p.x, p.y, p.size || 15, p.c || GOLD);
    if (st.extra) st.extra(c, t, { wx0, wx1, wy1, quiet: st.quiet });
    c.restore();
    if (st.edge) {
      const col = st.edge === "red" ? "255,77,94" : "79,227,255";
      const ew = Math.max(bw, bh) * 0.08;
      for (const [x, y, w, h, gx0, gy0, gx1, gy1] of [[0, 0, ew, bh, 0, 0, ew, 0], [bw - ew, 0, ew, bh, bw, 0, bw - ew, 0], [0, bh - ew, bw, ew, 0, bh, 0, bh - ew]]) {
        const g = c.createLinearGradient(gx0, gy0, gx1, gy1);
        g.addColorStop(0, `rgba(${col},${st.edgeA || 0.45})`);
        g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g;
        c.fillRect(x, y, w, h);
      }
    }
    if (!st.noHud) paintHud(c, bw, st, t);
    if (st.dim) {
      c.fillStyle = `rgba(3,4,9,${st.dim})`;
      c.fillRect(0, 0, bw, bh);
    }
  }
  SG.drawPlay = drawPlay;

  /* ============================== The moments ============================== */

  const trailFrom = (x, y, dx, dy, n = 6) => Array.from({ length: n }, (_, i) => [x - dx * (n - i) * 1.7, y - dy * (n - i) * 1.7]);

  const M = (SG.moments = {});
  M.start = (t) => ({
    secs: 2.4, score: 5, hitsLeft: 3, stage: 1, warm: 0,
    spark: { x: 190, y: 560, trail: trailFrom(190, 560, -3, 4, 6) },
    cells: [{ x: 118, y: 430, life: 0.85 }],
    arrows: [{ x: 372, y: 250, ang: Math.PI }],
    pops: [],
  });
  M["lane-warning"] = (t) => ({
    secs: 11.5, score: 31, hitsLeft: 3, stage: 1, warm: 0.05,
    lanes: { rows: false, mask: 0b110111, phase: "warn", k: 0.68 },
    spark: { x: 214, y: 600, trail: trailFrom(214, 600, 6, -1, 6) },
    cells: [{ x: 300, y: 300, life: 0.4 }],
    orbs: [{ x: 70, y: 210, vx: 1.6, vy: 2.4 }],
  });
  M.strike = (t) => ({
    secs: 12.0, score: 35, hitsLeft: 3, stage: 1, warm: 0.05,
    lanes: { rows: false, mask: 0b110111, phase: "strike" },
    spark: { x: 228, y: 596, trail: trailFrom(228, 596, 6, -0.5, 6) },
    close: { x: 228, y: 596, age: 0.25 },
    orbs: [{ x: 96, y: 250, vx: 1.6, vy: 2.4 }],
    edge: "cyan", edgeA: 0.35,
    flash: 0.6,
  });
  M["closing-ring"] = (t) => ({
    secs: 21.5, score: 71, hitsLeft: 3, stage: 2, warm: 0.22,
    closing: { x: 193, y: 420, r: 214, pocket: 46, phase: "close" },
    spark: { x: 206, y: 452, trail: trailFrom(206, 452, -5, -7, 6) },
    orbs: [{ x: 342, y: 180, vx: -1.4, vy: 2.6 }, { x: 64, y: 690, vx: 2.4, vy: -1.2 }],
    cells: [{ x: 300, y: 690, life: 0.55 }],
    pops: [{ s: "+2 GOLD", x: 120, y: 560, size: 15 }],
    scorch: [{ x: 120, y: 560, r: 18 }],
  });
  M.storm5 = (t) => ({
    secs: 80.2, score: 168, hitsLeft: 2, stage: 5, warm: 0.9, rain: 1.7,
    lanes: { rows: true, mask: 0b101011, phase: "strike" },
    lanes2: { rows: false, mask: 0b111011, phase: "warn", k: 0.3, labelY: 600 },
    spark: { x: 166, y: 352, trail: trailFrom(166, 352, 5, 2, 6) },
    orbs: [{ x: 320, y: 140, vx: -2, vy: 2 }, { x: 40, y: 700, vx: 2.6, vy: -0.6 }, { x: 290, y: 610, vx: -2.6, vy: -0.4 }],
    arrows: [{ x: 18, y: 330, ang: 0 }],
    edge: "cyan", edgeA: 0.3,
    flash: 0.5,
  });

  /* The win: the storm outlasted. */
  const winBase = () => ({
    secs: 90.0, score: 196, hitsLeft: 3, stage: 5, warm: 0.6, rain: 0.4,
    spark: { x: 196, y: 500, trail: [] },
    secsColour: GOLD,
  });
  M["win-moment"] = (t) => Object.assign(winBase(), {
    part: 0.45, rain: 0.5,
    fizz: [{ x: 300, y: 260, k: 0.5 }, { x: 80, y: 640, k: 0.35 }, { x: 330, y: 610, k: 0.7 }],
    spark: { x: 196, y: 500, trail: [] }, sparkBig: 1.4,
    extra: (c, t2, b) => {
      dawn(c, b, 0.6);
      // The last lane warning dies out before it strikes: its lanes fade and their charge drains up into the front.
      for (const i of [0, 1, 4, 5]) {
        const [x, , w] = laneRect(false, i);
        c.fillStyle = "rgba(242,199,92,0.07)";
        c.fillRect(x, TOP, w, H - TOP);
        c.setLineDash([7, 5]);
        c.strokeStyle = "rgba(255,214,110,0.22)";
        c.lineWidth = 1.5;
        c.strokeRect(x + 1, TOP + 1, w - 2, H - TOP - 2);
        c.setLineDash([]);
        for (let k = 0; k < 5; k++) {
          const y = H - ((t2 * 160 + k * 150 + i * 37) % (H - TOP));
          c.fillStyle = "rgba(255,226,140,0.55)";
          c.fillRect(x + w / 2 - 1, y, 2, 14);
        }
      }
    },
  });
  M["win-payoff"] = (t) => Object.assign(winBase(), {
    part: 1, rain: 0, lit: 1, sparkBig: 2.2, score: 200, warm: 0.3,
    extra: (c, t2, b) => {
      dawn(c, b, 1);
      // The charge wave rolling out over the plain from the spark.
      for (let k = 0; k < 3; k++) {
        const r = 70 + k * 120 + ((t2 * 60) % 120);
        c.strokeStyle = `rgba(255,226,140,${0.5 - k * 0.14})`;
        c.lineWidth = 3 - k * 0.6;
        c.beginPath();
        c.arc(196, 500, r, 0, TAU);
        c.stroke();
      }
      // Rays off the spark.
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU + t2 * 0.3;
        const g = c.createLinearGradient(196, 500, 196 + Math.cos(a) * 90, 500 + Math.sin(a) * 90);
        g.addColorStop(0, "rgba(255,240,190,0.7)");
        g.addColorStop(1, "rgba(255,240,190,0)");
        c.strokeStyle = g;
        c.lineWidth = k % 2 ? 2 : 4;
        c.beginPath();
        c.moveTo(196, 500);
        c.lineTo(196 + Math.cos(a) * 90, 500 + Math.sin(a) * 90);
        c.stroke();
      }
      // Gold rising off the plain.
      for (let k = 0; k < 26; k++) {
        const x = hash(k, 70) * 390, y = 760 - ((hash(k, 71) * 700 + t2 * 70) % 700);
        c.fillStyle = `rgba(255,214,110,${0.7 * hash(k, 72)})`;
        c.beginPath();
        c.arc(x, y, 1.5 + hash(k, 73) * 1.5, 0, TAU);
        c.fill();
      }
      if (!b.quiet) label(c, "STORM OUTLASTED", 196, 418, 22, GOLD);
    },
  });
  M["win-banked"] = (t) => Object.assign(M["win-payoff"](t), { dim: 0.5, banked: "win", quiet: true });

  function dawn(c, b, k) {
    // Gold light through the parted front, in shafts down onto the plain.
    const g = c.createRadialGradient(195, -30, 10, 195, -30, 420);
    g.addColorStop(0, `rgba(255,224,150,${0.55 * k})`);
    g.addColorStop(1, "rgba(255,224,150,0)");
    c.fillStyle = g;
    c.fillRect(b.wx0, 0, b.wx1 - b.wx0, b.wy1);
    for (let s = 0; s < 4; s++) {
      const x = 90 + s * 75;
      c.fillStyle = `rgba(255,230,170,${0.07 * k})`;
      c.beginPath();
      c.moveTo(x - 14, 0);
      c.lineTo(x + 14, 0);
      c.lineTo(x + 70 + s * 8, b.wy1);
      c.lineTo(x + 10 + s * 8, b.wy1);
      c.closePath();
      c.fill();
    }
  }

  /* The loss: struck down. */
  M["loss-moment"] = (t) => ({
    secs: 19.3, score: 31, hitsLeft: 0, breaking: true, stage: 2, warm: 0.2,
    lanes: { rows: false, mask: 0b011101, phase: "strike" },
    spark: { x: 160, y: 520, trail: [] },
    edge: "red", edgeA: 0.55, flash: 0.8,
    extra: (c, t2) => {
      // The strike lands on the spark: its lane flares red-white round it, a white-hot burst where it stood.
      c.fillStyle = "rgba(255,77,94,0.35)";
      c.fillRect(130, TOP, 65, H - TOP);
      const g = c.createRadialGradient(160, 520, 4, 160, 520, 110);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.22, "rgba(255,225,230,0.95)");
      g.addColorStop(0.55, "rgba(255,77,94,0.5)");
      g.addColorStop(1, "rgba(255,77,94,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(160, 520, 110, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(255,255,255,0.95)";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(160, 520, 54, 0, TAU);
      c.stroke();
      c.strokeStyle = RED;
      c.lineWidth = 3;
      for (let k = 0; k < 12; k++) {
        const a2 = (k / 12) * TAU + 0.2;
        const r1 = 62 + hash(k, 9) * 26;
        c.beginPath();
        c.moveTo(160 + Math.cos(a2) * 58, 520 + Math.sin(a2) * 58);
        c.lineTo(160 + Math.cos(a2) * r1, 520 + Math.sin(a2) * r1);
        c.stroke();
      }
      // The bolt itself, dead centre on the spark.
      c.shadowColor = WHITE;
      c.shadowBlur = 16;
      c.strokeStyle = WHITE;
      c.lineWidth = 5;
      jag(c, 160, TOP, 520, 14, 77, false);
      c.shadowBlur = 0;
    },
  });
  M["loss-payoff"] = (t) => ({
    secs: 19.3, score: 31, hitsLeft: 0, stage: 2, warm: 0.55, rain: 1.4,
    secsColour: "#FFB3BC",
    spark: { x: 160, y: 520, trail: [] }, shattered: true,
    lanesScorch: { rows: false, mask: 0b011101 },
    edge: "red", edgeA: 0.3,
    extra: (c, t2, b) => {
      // A scorched crater where the spark stood, its rim still hot, and the spark scattered into embers.
      const cg = c.createRadialGradient(160, 520, 4, 160, 520, 46);
      cg.addColorStop(0, "rgba(0,0,0,0.85)");
      cg.addColorStop(0.6, "rgba(30,10,8,0.6)");
      cg.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = cg;
      c.beginPath();
      c.arc(160, 520, 46, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(255,110,70,0.7)";
      c.lineWidth = 2;
      c.beginPath();
      for (let k = 0; k <= 20; k++) {
        const a2 = (k / 20) * TAU, r = 20 + hash(k % 20, 51) * 7;
        k ? c.lineTo(160 + Math.cos(a2) * r, 520 + Math.sin(a2) * r) : c.moveTo(160 + Math.cos(a2) * r, 520 + Math.sin(a2) * r);
      }
      c.stroke();
      for (let k = 0; k < 26; k++) {
        const a2 = hash(k, 80) * TAU;
        const r = 26 + hash(k, 81) * 80;
        const x = 160 + Math.cos(a2) * r, y = 520 + Math.sin(a2) * r * 0.75 + hash(k, 82) * 40;
        const lk = hash(k, 83);
        const eg = c.createRadialGradient(x, y, 0, x, y, 5 + lk * 4);
        eg.addColorStop(0, `rgba(255,${150 + lk * 90},${80 + lk * 60},${0.5 + 0.5 * lk})`);
        eg.addColorStop(1, "rgba(255,90,60,0)");
        c.fillStyle = eg;
        c.fillRect(x - 9, y - 9, 18, 18);
      }
      if (!b.quiet) label(c, "STRUCK DOWN · 19.3 s", 195, 440, 20, "#FF8A96");
    },
  });
  M["loss-banked"] = (t) => Object.assign(M["loss-payoff"](t), { dim: 0.5, banked: "loss", quiet: true });

  /* ============================== Phones and pages ============================== */

  const C = 2 * Math.PI * 21;
  const TIMER = ["--jz-timer-1", "--jz-timer-2", "--jz-timer-3", "--jz-timer-4", "--jz-timer-5"];
  const phones = [];

  const BANKED = {
    win: { k: "The Storm · Outlasted", rows: [["Survived", "90.0 s"], ["Gold cells", "20 / 20"], ["Close calls", "12"], ["Hits", "0 · untouched"]], score: 200 },
    loss: { k: "The Storm · Struck down", rows: [["Survived", "19.3 s"], ["Gold cells", "5 / 20"], ["Close calls", "0"], ["Hits", "3"]], score: 31 },
  };

  /** A phone at w × h showing a moment (or the reveal). */
  SG.phone = function (mount, o) {
    const el = document.createElement("div");
    el.className = "phone";
    el.style.width = o.w + "px";
    el.style.height = o.h + "px";
    mount.appendChild(el);
    if (o.moment.startsWith("reveal")) {
      SG.reveal(el, o);
      return el;
    }
    const st0 = M[o.moment](0);
    el.innerHTML = `<div class="gf"><div class="gf-l"><div class="gf-name">The Storm</div><div class="gf-sub"><span class="gf-dot"></span>Joulz · Round 6 of 6</div></div>` +
      `<svg class="gf-ring" viewBox="0 0 48 48" role="img" aria-label="Time left"><circle class="trk" cx="24" cy="24" r="21"/><circle class="run" cx="24" cy="24" r="21" stroke-dasharray="${C}"/></svg>` +
      `<div class="gf-r"><div class="gf-score"><small>Score</small><b data-score>${st0.score}</b></div><div class="gf-menu" aria-label="Menu"><i></i><i></i><i></i></div></div></div>`;
    const k = clamp(1 - st0.secs / 90, 0, 1);
    const ring = el.querySelector(".run");
    const secs = k * 90;
    const col = secs <= 10 ? 4 : k > 0.75 ? 0 : k > 0.5 ? 1 : k > 0.25 ? 2 : 3;
    ring.style.strokeDasharray = `${C}`;
    ring.style.strokeDashoffset = String(C * (1 - k));
    ring.style.stroke = `var(${TIMER[col]})`;
    if (k <= 0) ring.style.opacity = "0";
    const cv = document.createElement("canvas");
    const bw = o.w, bh = o.h - 60;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(bw * dpr);
    cv.height = Math.round(bh * dpr);
    cv.style.width = bw + "px";
    cv.style.height = bh + "px";
    cv.style.top = "60px";
    el.appendChild(cv);
    if (st0.banked) {
      const b = BANKED[st0.banked];
      const card = document.createElement("div");
      card.className = "banked";
      card.style.top = Math.round(60 + bh * (o.h < 700 ? 0.17 : 0.24)) + "px";
      card.innerHTML = `<div class="k">${b.k}</div><div class="t">RUN BANKED</div>` +
        b.rows.map(([a, v]) => `<div class="row"><span>${a}</span><b>${v}</b></div>`).join("") +
        `<div class="sc"><span>Score</span><b>${b.score}</b></div>`;
      el.appendChild(card);
    }
    const ctx = cv.getContext("2d");
    phones.push((t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, bw, bh);
      drawPlay(ctx, bw, bh, M[o.moment](t), t);
    });
    return el;
  };

  /* ============================== The reveal ============================== */

  /** A run's picture data, made up for the mockup (a seeded wander through the arena). */
  function runData(kind) {
    const win = kind === "win";
    const n = win ? 270 : 58;
    let x = 195, y = 540, vx = 0, vy = 0;
    const path = [];
    for (let i = 0; i < n; i++) {
      const tx = 30 + hash(Math.floor(i / 7), win ? 3 : 4) * 330, ty = 90 + hash(Math.floor(i / 7), win ? 5 : 6) * 660;
      vx = vx * 0.7 + (tx - x) * 0.08;
      vy = vy * 0.7 + (ty - y) * 0.08;
      x = clamp(x + vx, 14, 376);
      y = clamp(y + vy, 74, 766);
      path.push([x, y]);
    }
    const at = (i) => path[clamp(Math.round(i), 0, n - 1)];
    const cells = [];
    const dealt = win ? 20 : 7;
    for (let k = 0; k < dealt; k++) {
      const i = Math.round(((k + 0.6) / dealt) * (n - 1) * (win ? 1 : 0.98));
      const taken = win || k % 4 !== 3;
      const p = at(i);
      cells.push({ x: taken ? p[0] : clamp(p[0] + 60, 30, 360), y: taken ? p[1] : clamp(p[1] - 50, 90, 750), taken, i });
    }
    const closes = win ? [0.05, 0.08, 0.13, 0.2, 0.27, 0.34, 0.41, 0.5, 0.62, 0.71, 0.83, 0.92].map((f) => ({ i: f * (n - 1), p: at(f * (n - 1)) })) : [];
    const hits = win ? [] : [0.3, 0.62, 1].map((f) => ({ i: f * (n - 1), p: at(f * (n - 1)) }));
    return { path, cells, closes, hits, win, n, secs: win ? 90 : 19.3 };
  }

  const STAGE_PATH = ["#FFF3CF", "#FFE08A", "#F9C25E", "#FA9B4E", "#FF6A4A"];

  function drawPicture(c, pw, ph, d) {
    const s = Math.min(pw / W, ph / (H - TOP));
    const ox = (pw - W * s) / 2, oy = (ph - (H - TOP) * s) / 2;
    c.save();
    c.translate(ox, oy);
    c.scale(s, s);
    c.translate(0, -TOP);
    c.beginPath();
    c.rect(0, TOP, W, H - TOP);
    c.clip();
    paintGround(c, 0, W, H, d.win ? 0.5 : 0.25, 0, 0);
    c.fillStyle = "rgba(3,4,9,0.45)";
    c.fillRect(0, TOP, W, H - TOP);
    // The path, coloured by the storm's stage it was run in.
    c.lineJoin = "round";
    c.lineCap = "round";
    for (let i = 1; i < d.n; i++) {
      const stage = Math.min(4, Math.floor(((i / d.n) * d.secs) / 18));
      c.strokeStyle = STAGE_PATH[stage];
      c.globalAlpha = 0.75;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(d.path[i - 1][0], d.path[i - 1][1]);
      c.lineTo(d.path[i][0], d.path[i][1]);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (const cell of d.cells) {
      if (cell.taken) {
        c.save();
        c.translate(cell.x, cell.y);
        c.rotate(Math.PI / 4);
        c.fillStyle = GOLD;
        c.shadowColor = GOLD;
        c.shadowBlur = 10;
        c.fillRect(-8, -8, 16, 16);
        c.restore();
      } else {
        c.save();
        c.translate(cell.x, cell.y);
        c.rotate(Math.PI / 4);
        c.strokeStyle = "rgba(242,199,92,0.6)";
        c.setLineDash([4, 3]);
        c.lineWidth = 2;
        c.strokeRect(-8, -8, 16, 16);
        c.restore();
      }
    }
    for (const cl of d.closes) {
      c.strokeStyle = CYAN;
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(cl.p[0], cl.p[1], 13, 0, TAU);
      c.stroke();
    }
    d.hits.forEach((h, k) => {
      const [x, y] = h.p;
      c.fillStyle = RED;
      c.beginPath();
      for (let j = 0; j < 16; j++) {
        const r = j % 2 ? 9 : 19;
        const a = (j / 16) * TAU;
        j ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      c.closePath();
      c.fill();
      c.font = `900 17px ${FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = WHITE;
      c.fillText(String(k + 1), x, y + 1);
    });
    // Start and end.
    const [sx, sy] = d.path[0];
    c.strokeStyle = "rgba(255,255,255,0.8)";
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(sx, sy, 8, 0, TAU);
    c.stroke();
    if (d.win) {
      const [ex, ey] = d.path[d.n - 1];
      const g = c.createRadialGradient(ex, ey, 2, ex, ey, 34);
      g.addColorStop(0, "rgba(255,240,190,0.9)");
      g.addColorStop(1, "rgba(242,199,92,0)");
      c.fillStyle = g;
      c.fillRect(ex - 34, ey - 34, 68, 68);
      c.fillStyle = WHITE;
      c.beginPath();
      c.arc(ex, ey, 8, 0, TAU);
      c.fill();
    }
    c.restore();
    c.strokeStyle = "rgba(242,199,92,0.4)";
    c.lineWidth = 1;
    c.strokeRect(ox + 0.5, oy + 0.5, W * s - 1, (H - TOP) * s - 1);
    return { w: W * s, h: (H - TOP) * s };
  }

  /** The run's timeline: the 90 s in its five storm stages, with every gold cell, close call and hit on it. */
  function drawTimeline(c, tw, d) {
    const y0 = 20, bh = 12;
    c.font = `700 11px ${FONT}`;
    c.textBaseline = "alphabetic";
    c.textAlign = "center";
    for (let i = 0; i < 5; i++) {
      const x = (i / 5) * tw, w = tw / 5;
      const reached = i * 18 < d.secs;
      c.fillStyle = STAGE_PATH[i];
      c.globalAlpha = reached ? 0.5 : 0.12;
      c.fillRect(x + 1, y0, w - 2, bh);
      c.globalAlpha = 1;
      c.fillStyle = reached ? "#D6DEEE" : "#6E7896";
      c.fillText(`STORM ${i + 1}`, x + w / 2, 12);
    }
    const end = (d.secs / 90) * tw;
    c.fillStyle = "rgba(255,255,255,0.85)";
    c.fillRect(0, y0 + bh / 2 - 1.5, end, 3);
    const tx = (i) => (i / (d.n - 1)) * end;
    for (const cell of d.cells) {
      c.save();
      c.translate(tx(cell.i), y0 + bh / 2);
      c.rotate(Math.PI / 4);
      c.fillStyle = cell.taken ? GOLD : "rgba(242,199,92,0.35)";
      c.strokeStyle = "rgba(4,5,10,0.8)";
      c.lineWidth = 1;
      c.fillRect(-3.5, -3.5, 7, 7);
      c.strokeRect(-3.5, -3.5, 7, 7);
      c.restore();
    }
    for (const cl of d.closes) {
      c.strokeStyle = CYAN;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(tx(cl.i), y0 + bh + 9, 4, 0, TAU);
      c.stroke();
    }
    for (const h of d.hits) {
      c.fillStyle = RED;
      c.beginPath();
      c.arc(tx(h.i), y0 + bh + 9, 5, 0, TAU);
      c.fill();
    }
    c.fillStyle = d.win ? GOLD_PALE : RED;
    c.fillRect(end - 2, y0 - 3, 4, bh + 6);
  }

  SG.reveal = function (el, o) {
    const d = runData(o.moment === "reveal-win" ? "win" : "loss");
    const win = d.win;
    const score = win ? 200 : 31;
    el.innerHTML = `<div class="rv"><div class="rv-h"><div class="n">The Storm<small>Joulz · Practice</small></div><div class="rv-spk" aria-label="Sound"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EEF2FF" stroke-width="2"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg></div></div>` +
      `<div class="rv-top"><div class="rv-arc"><canvas data-arc></canvas><b>${score}</b></div><div class="rv-verdict"><div class="v">${win ? "Outlasted the storm" : "Struck down"}</div><div class="s">${win ? "No hits, every gold cell" : "At 19.3 s, in STORM 2"}</div></div></div>` +
      `<div class="rv-card"><div class="rv-pic"><canvas data-pic></canvas><div class="rv-nums">` +
      `<div class="rv-num" style="--c:${GOLD_PALE}"><b>${win ? "90.0 s" : "19.3 s"}</b><small>Survived</small></div>` +
      `<div class="rv-num" style="--c:${GOLD}"><b>${win ? "20/20" : "5/20"}</b><small>Gold cells</small></div>` +
      `<div class="rv-num" style="--c:${CYAN}"><b>${win ? 12 : 0}</b><small>Close calls</small></div>` +
      `<div class="rv-num" style="--c:${RED}"><b>${win ? 0 : 3}</b><small>${win ? "Hits · untouched" : "Hits · struck down"}</small></div>` +
      `</div></div><canvas class="rv-tl" data-tl></canvas>` +
      `<div class="rv-leg"><span><i style="background:${STAGE_PATH[2]};height:3px;vertical-align:3px"></i>Your path</span><span><i style="background:${GOLD};transform:rotate(45deg) scale(0.8)"></i>Gold</span><span><i style="border:2px solid ${CYAN};border-radius:50%;box-sizing:border-box"></i>Close call</span><span><i style="background:${RED};border-radius:50%"></i>Hit</span></div></div>` +
      `<div class="rv-parts"><div>Survived<b>${win ? "100/100" : "21/100"}</b></div><div>Gold cells<b>${win ? "40/40" : "10/40"}</b></div><div>Close calls<b>${win ? "40/40" : "0/40"}</b></div><div>Untouched<b>${win ? "20/20" : "0/20"}</b></div></div>` +
      `<div class="rv-btns"><span class="q">Back</span><span class="g">Play again</span></div></div>`;
    const dpr = window.devicePixelRatio || 1;
    const size = (cv, w, h) => {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + "px";
      cv.style.height = h + "px";
      const ctx = cv.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return ctx;
    };
    const arcD = o.h < 700 ? 92 : 112;
    const arc = size(el.querySelector("[data-arc]"), arcD, arcD);
    // The reveal meter: a fine 270° gold arc on 0–200 drawn to the score.
    const r = arcD / 2 - 6;
    arc.lineCap = "round";
    arc.strokeStyle = "rgba(255,255,255,0.12)";
    arc.lineWidth = 6;
    arc.beginPath();
    arc.arc(arcD / 2, arcD / 2, r, Math.PI * 0.75, Math.PI * 2.25);
    arc.stroke();
    arc.strokeStyle = GOLD;
    arc.shadowColor = GOLD;
    arc.shadowBlur = 8;
    arc.beginPath();
    arc.arc(arcD / 2, arcD / 2, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * (score / 200));
    arc.stroke();
    el.querySelector(".rv-arc b").style.fontSize = (o.h < 700 ? 30 : 36) + "px";
    requestAnimationFrame(() => layout());
    const card = el.querySelector(".rv-card");
    size(el.querySelector("[data-tl]"), 10, 46);
    size(el.querySelector("[data-pic]"), 0, 0);
    function layout() {
      const tl = size(el.querySelector("[data-tl]"), card.clientWidth - 20, 46);
      drawTimeline(tl, card.clientWidth - 20, d);
      const pic = el.querySelector(".rv-pic");
      size(el.querySelector("[data-pic]"), 0, 0);
      const ph = pic.clientHeight;
      const pw = Math.min(ph * (W / (H - TOP)), pic.clientWidth * 0.62);
      const pc = size(el.querySelector("[data-pic]"), pw, ph);
      drawPicture(pc, pw, ph, d);
    }
    SG.relayout = SG.relayout || [];
    SG.relayout.push(layout);
  };

  /* A sheet: today and the mockup at 390 × 844, then today and the mockup at 375 × 667. */
  SG.sheet = function (mountId, o) {
    const mount = document.getElementById(mountId);
    const s = document.createElement("div");
    s.className = "sheet";
    s.id = o.id || o.moment;
    mount.appendChild(s);
    const cols = [
      ["Today", "390 × 844", o.today && `today/${o.today}-390x844.webp`, 390, 844],
      ["Mockup", "390 × 844", null, 390, 844],
      ["Today", "375 × 667", o.today && `today/${o.today}-375x667.webp`, 375, 667],
      ["Mockup", "375 × 667", null, 375, 667],
    ];
    for (const [name, sizeLabel, img, w, h] of cols) {
      const d = document.createElement("div");
      d.innerHTML = `<div class="dev-label">${name}<span>${sizeLabel}${img && o.todayNote ? " · " + o.todayNote : ""}</span></div>`;
      s.appendChild(d);
      if (img) {
        const t = document.createElement("div");
        t.className = "today";
        t.style.width = w + "px";
        t.style.height = h + "px";
        t.innerHTML = `<img src="${img}" alt="The Storm today, ${sizeLabel}">`;
        d.appendChild(t);
      } else SG.phone(d, { w, h, moment: o.moment });
    }
  };

  /* The clock: animate, or freeze at ?t=<s> / window.__freeze(t). */
  let frozen = null;
  const q = new URLSearchParams(location.search);
  if (q.has("t")) frozen = Number(q.get("t"));
  window.__freeze = (t) => {
    frozen = t;
    phones.forEach((f) => f(t));
  };
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  SG.start = function () {
    (SG.relayout || []).forEach((f) => f());
    const t0 = performance.now();
    const loop = (now) => {
      const t = frozen != null ? frozen : reduce ? 1.2 : (now - t0) / 1000;
      phones.forEach((f) => f(t));
      if (frozen == null && !reduce) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
})();
