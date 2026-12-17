/* Night Shift gallery (mockups only), round 2: the new look drawn on a canvas from the first half's own sim output
   (data.js: seed 428011710 at Normal, the deal today's pictures use). Each frame is a run at a tick: the floor, the
   guards, the exact lit tiles and the player come from the trace, so a frame shows the same moment as the TODAY
   beside it. Round 2 zooms the camera in (six tiles across the screen, twice round 1's tiles): the floor no longer
   fits, so the camera follows the thief and the floor scrolls under it, inside the play area below the HUD.
   Display only: nothing here decides anything; the rules, the sim and the proof are unchanged. */
(function () {
  "use strict";
  const AR = window.AR,
    D = window.NSDATA;
  const COLS = 12,
    ROWS = 19,
    BEAT = 8,
    TPS = 60;
  const HUD = 40,
    FOOT = 14,
    ACROSS = 6; // tiles across the screen
  const NS = (window.NS = {});
  NS.MOMENT = 3.6;
  NS.PERIOD = 7.6;
  NS.ACROSS = ACROSS;

  /* Palettes per floor (game art, exempt from tokens): cool slate, then green-grey, then plum. */
  const FLOORS = [
    {
      floor: [30, 39, 57],
      seam: [17, 22, 34],
      wallTop: [66, 77, 102],
      wallFace: [33, 39, 56],
      trim: [96, 108, 140],
    },
    {
      floor: [28, 43, 46],
      seam: [15, 25, 27],
      wallTop: [60, 83, 85],
      wallFace: [29, 43, 45],
      trim: [90, 120, 122],
    },
    {
      floor: [39, 33, 54],
      seam: [22, 18, 32],
      wallTop: [80, 68, 105],
      wallFace: [40, 33, 56],
      trim: [116, 100, 146],
    },
  ];
  const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a == null ? 1 : a})`;
  const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  const TORCH = [255, 206, 118],
    MOON = [150, 182, 255],
    DAWN = [255, 168, 120];
  const GOLD = "#F2C75C",
    CYAN = "#3BD9F0",
    RED = "#E5484D",
    GREEN = "#3DD68C";

  /* ---------------- The run at a tick ---------------- */
  function beatAt(trace, T) {
    const bs = trace.beats;
    let lo = 0,
      hi = bs.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (bs[m].tick <= T) lo = m;
      else hi = m - 1;
    }
    return lo;
  }
  function stateAt(trace, T) {
    const bs = trace.beats,
      i = beatAt(trace, T),
      b = bs[i],
      n = bs[Math.min(i + 1, bs.length - 1)];
    const span = Math.max(1, n.tick - b.tick);
    const k = AR.clamp((T - b.tick) / span, 0, 1);
    const same = n !== b && n.fi === b.fi && n.seen === b.seen && span === BEAT;
    const step = (a, c) => [(c % COLS) - (a % COLS), Math.floor(c / COLS) - Math.floor(a / COLS)];
    let dir = [0, -1];
    for (let j = i; j > 0; j--) {
      const a = bs[j - 1],
        c = bs[j];
      if (a.fi === c.fi && a.pos !== c.pos && c.seen === a.seen) {
        dir = step(a.pos, c.pos);
        break;
      }
    }
    if (same && n.pos !== b.pos) dir = step(b.pos, n.pos);
    let batTick = -1;
    if (b.bat) for (let j = i; j >= 0 && bs[j].bat && bs[j].fi === b.fi; j--) batTick = bs[j].tick;
    return { T, i, b, n, k: same ? k : 0, dir, batTick, fi: Math.min(b.fi, 2) };
  }
  NS.stateAt = stateAt;

  /* ---------------- Geometry: world coordinates, and the camera's view under the HUD ---------------- */
  function geo(p) {
    const tw = p.W / ACROSS,
      th = tw;
    return {
      tw,
      th,
      worldW: COLS * tw,
      worldH: ROWS * th,
      viewY: HUD,
      viewH: p.H - HUD - FOOT,
      x: (t) => (t % COLS) * tw,
      y: (t) => Math.floor(t / COLS) * th,
      cx: (t) => ((t % COLS) + 0.5) * tw,
      cy: (t) => (Math.floor(t / COLS) + 0.5) * th,
    };
  }
  const lerpTile = (g, a, b, k) => [AR.lerp(g.cx(a), g.cx(b), k), AR.lerp(g.cy(a), g.cy(b), k)];
  /** The camera's top-left in world coordinates: centred on the target, clamped to the floor's edges. */
  function camera(p, g, tx, ty) {
    return {
      x: AR.clamp(tx - p.W / 2, 0, g.worldW - p.W),
      y: AR.clamp(ty - g.viewH / 2, 0, g.worldH - g.viewH),
    };
  }

  /* ---------------- The static floor art, drawn once per phone and floor, at world size ---------------- */
  function floorArt(p, g, fi) {
    p.art = p.art || {};
    if (p.art[fi]) return p.art[fi];
    const F = D.floors[fi],
      P = FLOORS[fi],
      grid = F.grid;
    const cv = document.createElement("canvas");
    cv.width = Math.round(g.worldW * p.dpr);
    cv.height = Math.round(g.worldH * p.dpr);
    const c = cv.getContext("2d");
    c.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
    const rnd = AR.rng(9001 + fi * 77);
    const u = g.tw / 32.5; // the art's scale against round 1's tile
    const wall = (t) => t < 0 || t >= COLS * ROWS || grid[t] === 1;
    let gr;
    // Floor: big slabs (two tiles a side), seams, scuffs and grain.
    for (let t = 0; t < COLS * ROWS; t++) {
      if (wall(t)) continue;
      const x = g.x(t),
        y = g.y(t),
        col = t % COLS,
        row = Math.floor(t / COLS);
      const slab = ((col >> 1) + (row >> 1)) % 2 ? 1.0 : 0.93;
      c.fillStyle = rgb(shade(P.floor, slab * (0.94 + rnd() * 0.1)));
      c.fillRect(x, y, g.tw + 0.5, g.th + 0.5);
      c.fillStyle = rgb(P.seam, 0.55);
      if (col % 2 === 0) c.fillRect(x, y, 1.5, g.th);
      if (row % 2 === 0) c.fillRect(x, y, g.tw, 1.5);
      for (let s = 0; s < 6; s++) {
        c.fillStyle = `rgba(255,255,255,${0.015 + rnd() * 0.03})`;
        c.fillRect(x + rnd() * g.tw, y + rnd() * g.th, (1 + rnd() * 5) * u, u);
      }
      if (rnd() < 0.16) {
        c.strokeStyle = "rgba(0,0,0,.2)";
        c.lineWidth = 1.2;
        c.beginPath();
        const sx = x + rnd() * g.tw * 0.7,
          sy = y + rnd() * g.th * 0.7;
        c.moveTo(sx, sy);
        c.quadraticCurveTo(sx + 6 * u, sy + 4 * u, sx + (10 + rnd() * 6) * u, sy + rnd() * 6 * u);
        c.stroke();
      }
    }
    // Cast shadows: every wall and crate darkens the floor below and to its right.
    for (let t = 0; t < COLS * ROWS; t++) {
      if (grid[t] === 0) continue;
      const x = g.x(t),
        y = g.y(t);
      const sh = grid[t] === 1 ? 0.42 : 0.34;
      if (!wall(t + COLS) && grid[t + COLS] !== 2) {
        gr = c.createLinearGradient(x, y + g.th, x, y + g.th * 1.5);
        gr.addColorStop(0, `rgba(0,0,0,${sh})`);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = gr;
        c.fillRect(x + g.tw * 0.18, y + g.th, g.tw, g.th * 0.5);
      }
      if (t % COLS < COLS - 1 && grid[t + 1] === 0) {
        gr = c.createLinearGradient(x + g.tw, y, x + g.tw * 1.3, y);
        gr.addColorStop(0, `rgba(0,0,0,${sh * 0.8})`);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = gr;
        c.fillRect(x + g.tw, y + g.th * 0.2, g.tw * 0.3, g.th);
      }
    }
    // Walls: a lit top face with a trim line, and a darker front face wherever the floor shows below.
    for (let t = 0; t < COLS * ROWS; t++) {
      if (!wall(t)) continue;
      const x = g.x(t),
        y = g.y(t),
        open = !wall(t + COLS) && Math.floor(t / COLS) < ROWS - 1;
      const face = open ? g.th * 0.34 : 0;
      gr = c.createLinearGradient(x, y, x, y + g.th - face);
      gr.addColorStop(0, rgb(shade(P.wallTop, 1.12)));
      gr.addColorStop(1, rgb(P.wallTop));
      c.fillStyle = gr;
      c.fillRect(x, y, g.tw + 0.5, g.th - face + 0.5);
      // Brickwork on the top face.
      c.fillStyle = "rgba(0,0,0,.08)";
      for (let k = 1; k < 3; k++) c.fillRect(x, y + ((g.th - face) * k) / 3, g.tw, 1);
      if (!wall(t - COLS)) {
        c.fillStyle = rgb(P.trim, 0.9);
        c.fillRect(x, y, g.tw + 0.5, 3 * u);
      }
      if (t % COLS > 0 && !wall(t - 1)) {
        c.fillStyle = rgb(P.trim, 0.5);
        c.fillRect(x, y, 2 * u, g.th - face);
      }
      if (face) {
        gr = c.createLinearGradient(x, y + g.th - face, x, y + g.th);
        gr.addColorStop(0, rgb(P.wallFace));
        gr.addColorStop(1, rgb(shade(P.wallFace, 0.6)));
        c.fillStyle = gr;
        c.fillRect(x, y + g.th - face, g.tw + 0.5, face + 0.5);
        c.fillStyle = "rgba(255,255,255,.07)";
        c.fillRect(x, y + g.th - face, g.tw + 0.5, 1.5);
        for (let k = 1; k < 3; k++) {
          c.fillStyle = "rgba(0,0,0,.16)";
          c.fillRect(x, y + g.th - face + (face * k) / 3, g.tw, 1.5);
        }
      }
    }
    // Windows in the outer top wall (moonlight comes in through them).
    p.windows = p.windows || {};
    p.windows[fi] = [];
    for (let col = 2; col < COLS - 1; col += 3) {
      const x = g.x(col) + g.tw * 0.14,
        y = g.y(col) + g.th * 0.16,
        w = g.tw * 0.72,
        h = g.th * 0.46;
      c.fillStyle = "#0b1020";
      c.fillRect(x - 2, y - 2, w + 4, h + 4);
      gr = c.createLinearGradient(x, y, x, y + h);
      gr.addColorStop(0, "#36508a");
      gr.addColorStop(1, "#18264a");
      c.fillStyle = gr;
      c.fillRect(x, y, w, h);
      c.fillStyle = "rgba(0,0,0,.5)";
      c.fillRect(x + w / 2 - 1, y, 2, h);
      c.fillRect(x, y + h / 2 - 1, w, 2);
      c.fillStyle = "rgba(200,220,255,.25)";
      c.fillRect(x + 3, y + 3, w * 0.18, h * 0.3);
      p.windows[fi].push({ x: x + w / 2, y: y + h, w });
    }
    // Crates: a lit lid with planks, banded sides and a front face.
    for (let t = 0; t < COLS * ROWS; t++) {
      if (grid[t] !== 2) continue;
      const x = g.x(t) + 3 * u,
        y = g.y(t) + 3 * u,
        w = g.tw - 6 * u,
        h = g.th - 6 * u,
        face = h * 0.28;
      c.fillStyle = "rgba(0,0,0,.35)";
      c.fillRect(x + 4 * u, y + 5 * u, w, h);
      gr = c.createLinearGradient(x, y, x + w, y + h - face);
      gr.addColorStop(0, "#bf8a4e");
      gr.addColorStop(1, "#8a5f33");
      c.fillStyle = gr;
      c.fillRect(x, y, w, h - face);
      c.fillStyle = "rgba(70,42,18,.45)";
      for (let k = 1; k < 4; k++) c.fillRect(x, y + ((h - face) * k) / 4, w, 1.2);
      c.strokeStyle = "rgba(60,36,16,.8)";
      c.lineWidth = 2 * u;
      c.strokeRect(x + 2 * u, y + 2 * u, w - 4 * u, h - face - 4 * u);
      c.beginPath();
      c.moveTo(x + 3 * u, y + 3 * u);
      c.lineTo(x + w - 3 * u, y + h - face - 3 * u);
      c.stroke();
      c.fillStyle = "rgba(200,200,210,.5)";
      for (const [nx, ny] of [
        [x + 4 * u, y + 4 * u],
        [x + w - 6 * u, y + 4 * u],
        [x + 4 * u, y + h - face - 6 * u],
        [x + w - 6 * u, y + h - face - 6 * u],
      ])
        c.fillRect(nx, ny, 2 * u, 2 * u);
      gr = c.createLinearGradient(x, y + h - face, x, y + h);
      gr.addColorStop(0, "#6a4626");
      gr.addColorStop(1, "#4a2f18");
      c.fillStyle = gr;
      c.fillRect(x, y + h - face, w, face);
      c.fillStyle = "rgba(255,220,160,.3)";
      c.fillRect(x, y, w, 1.5);
    }
    // The hatch at the start: the stairwell you came up by.
    {
      const x = g.x(F.start),
        y = g.y(F.start),
        w = g.tw,
        h = g.th,
        m = 7 * u;
      c.fillStyle = "rgba(4,6,12,.88)";
      c.fillRect(x + m, y + m, w - 2 * m, h - 2 * m);
      c.strokeStyle = "rgba(170,186,220,.5)";
      c.lineWidth = 2 * u;
      c.strokeRect(x + m, y + m, w - 2 * m, h - 2 * m);
      for (let k = 1; k < 5; k++) {
        c.fillStyle = `rgba(170,186,220,${0.06 + k * 0.05})`;
        c.fillRect(x + m + 4 * u, y + m + ((h - 2 * m) * k) / 5, w - 2 * m - 8 * u, 2 * u);
      }
      c.strokeStyle = "rgba(242,199,92,.14)";
      c.setLineDash([6 * u, 6 * u]);
      c.strokeRect(x + 3 * u, y + 3 * u, w - 6 * u, h - 6 * u);
      c.setLineDash([]);
    }
    p.art[fi] = cv;
    return cv;
  }

  /* ---------------- Lights ---------------- */
  function litPath(c, g, lit) {
    c.beginPath();
    for (const t of lit) c.rect(g.x(t) - 0.25, g.y(t) - 0.25, g.tw + 0.5, g.th + 0.5);
  }
  function beamGlow(c, g, guards, lit, a) {
    if (!lit.length || a <= 0) return;
    c.save();
    litPath(c, g, lit);
    c.clip();
    c.globalCompositeOperation = "lighter";
    for (const gd of guards) {
      const r = D.lv.reach * g.tw * 1.05;
      const ang = Math.atan2(gd.dy, gd.dx),
        spread = 0.62;
      const gr = c.createRadialGradient(gd.x, gd.y, 2, gd.x, gd.y, r);
      gr.addColorStop(0, rgb(TORCH, 0.62 * a));
      gr.addColorStop(0.3, rgb(TORCH, 0.36 * a));
      gr.addColorStop(1, rgb(TORCH, 0.05 * a));
      c.fillStyle = gr;
      c.beginPath();
      c.moveTo(gd.x, gd.y);
      c.arc(gd.x, gd.y, r * 1.6, ang - spread * 1.6, ang + spread * 1.6);
      c.closePath();
      c.fill();
      c.fillStyle = rgb(TORCH, 0.035 * a);
      c.fillRect(0, 0, g.worldW, g.worldH);
    }
    c.restore();
  }
  function beamEdge(c, g, lit, a) {
    if (!lit.length || a <= 0) return;
    const L = new Set(lit);
    c.save();
    c.strokeStyle = rgb(TORCH, 0.85 * a);
    c.lineWidth = 2;
    c.lineCap = "round";
    c.beginPath();
    for (const t of lit) {
      const x = g.x(t),
        y = g.y(t),
        col = t % COLS;
      if (!L.has(t - COLS)) {
        c.moveTo(x, y);
        c.lineTo(x + g.tw, y);
      }
      if (!L.has(t + COLS)) {
        c.moveTo(x, y + g.th);
        c.lineTo(x + g.tw, y + g.th);
      }
      if (col === 0 || !L.has(t - 1)) {
        c.moveTo(x, y);
        c.lineTo(x, y + g.th);
      }
      if (col === COLS - 1 || !L.has(t + 1)) {
        c.moveTo(x + g.tw, y);
        c.lineTo(x + g.tw, y + g.th);
      }
    }
    c.stroke();
    // A fine warm hatch inside the light, so the danger reads even where the glow is faint.
    litPath(c, g, lit);
    c.clip();
    c.strokeStyle = rgb(TORCH, 0.09 * a);
    c.lineWidth = 1.2;
    c.beginPath();
    for (let d = -g.worldH; d < g.worldW + g.worldH; d += 12) {
      c.moveTo(d, 0);
      c.lineTo(d + g.worldH, g.worldH);
    }
    c.stroke();
    c.restore();
  }

  /* ---------------- Sprites (S: the figure's width across the shoulders) ---------------- */
  function guardSprite(c, x, y, dx, dy, S, o) {
    o = o || {};
    const ang = Math.atan2(dy, dx) + Math.PI / 2;
    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(0,0,0,.45)";
    c.beginPath();
    c.ellipse(3, S * 0.18, S * 0.52, S * 0.32, 0, 0, Math.PI * 2);
    c.fill();
    c.rotate(ang);
    // Arms and shoulders: a security jacket with a reflective band and a light rim, so the whole figure reads.
    c.fillStyle = "#34406a";
    c.beginPath();
    c.ellipse(-S * 0.38, -S * 0.04, S * 0.12, S * 0.2, -0.25, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.roundRect(S * 0.16, -S * 0.6, S * 0.17, S * 0.52, S * 0.08);
    c.fill();
    c.fillStyle = "#3c4a7a";
    c.beginPath();
    c.ellipse(0, 0, S * 0.5, S * 0.33, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(205,220,255,.75)";
    c.lineWidth = Math.max(1.5, S * 0.04);
    c.stroke();
    c.fillStyle = "rgba(210,255,120,.7)";
    c.fillRect(-S * 0.46, S * 0.04, S * 0.92, S * 0.08);
    // The torch in his hand, pointing the way he faces.
    c.fillStyle = "#1b2136";
    c.fillRect(S * 0.19, -S * 0.72, S * 0.12, S * 0.2);
    c.fillStyle = o.torchOff ? "#555" : "#FFE6A8";
    if (!o.torchOff) {
      c.shadowColor = "#FFD27A";
      c.shadowBlur = 12;
    }
    c.beginPath();
    c.arc(S * 0.25, -S * 0.74, S * 0.08, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
    // Cap with a gold badge, its peak pointing the way he faces.
    c.fillStyle = "#151b2e";
    c.beginPath();
    c.arc(0, -S * 0.02, S * 0.22, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(205,220,255,.45)";
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = "#0b0f1a";
    c.beginPath();
    c.ellipse(0, -S * 0.21, S * 0.17, S * 0.09, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(242,199,92,.95)";
    c.fillRect(-S * 0.04, -S * 0.09, S * 0.08, S * 0.06);
    c.restore();
  }
  function playerSprite(c, x, y, dir, S, o) {
    o = o || {};
    const ang = Math.atan2(dir[1], dir[0]) + Math.PI / 2;
    c.save();
    c.translate(x, y);
    c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (o.scale) c.scale(o.scale, o.scale);
    c.fillStyle = "rgba(0,0,0,.5)";
    c.beginPath();
    c.ellipse(3, S * 0.2, S * 0.54, S * 0.33, 0, 0, Math.PI * 2);
    c.fill();
    // A soft cyan glow so he reads in the dark.
    const gl = c.createRadialGradient(0, 0, S * 0.2, 0, 0, S * 0.95);
    gl.addColorStop(0, "rgba(59,217,240,0)");
    gl.addColorStop(0.6, "rgba(59,217,240,.2)");
    gl.addColorStop(1, "rgba(59,217,240,0)");
    c.fillStyle = gl;
    c.beginPath();
    c.arc(0, 0, S * 0.95, 0, Math.PI * 2);
    c.fill();
    c.rotate(ang);
    // Backpack (the battery glows in it once taken).
    c.fillStyle = "#1a1d2b";
    c.beginPath();
    c.roundRect(-S * 0.24, S * 0.12, S * 0.48, S * 0.32, S * 0.08);
    c.fill();
    c.strokeStyle = "rgba(220,235,255,.5)";
    c.lineWidth = 1;
    c.stroke();
    if (o.bat) {
      c.fillStyle = GOLD;
      c.shadowColor = GOLD;
      c.shadowBlur = 12;
      c.fillRect(-S * 0.08, S * 0.17, S * 0.16, S * 0.22);
      c.shadowBlur = 0;
    }
    // Arms, shoulders and hood: a dark-slate hoodie with a pale rim all round, gold trim and a gold bolt.
    const rim = Math.max(1.6, S * 0.045);
    c.strokeStyle = "rgba(225,238,255,.85)";
    c.lineWidth = rim;
    c.fillStyle = "#3a4262";
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.ellipse(sx * S * 0.39, -S * 0.08, S * 0.12, S * 0.21, sx * 0.3, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.fillStyle = "#454e74";
    c.beginPath();
    c.roundRect(-S * 0.42, -S * 0.2, S * 0.84, S * 0.42, S * 0.2);
    c.fill();
    c.stroke();
    c.strokeStyle = GOLD;
    c.lineWidth = Math.max(2, S * 0.06);
    c.beginPath();
    c.moveTo(-S * 0.36, -S * 0.12);
    c.quadraticCurveTo(0, -S * 0.3, S * 0.36, -S * 0.12);
    c.stroke();
    c.fillStyle = GOLD;
    c.beginPath();
    c.moveTo(S * 0.03, S * 0.0);
    c.lineTo(-S * 0.07, S * 0.12);
    c.lineTo(0, S * 0.12);
    c.lineTo(-S * 0.03, S * 0.22);
    c.lineTo(S * 0.08, S * 0.09);
    c.lineTo(S * 0.01, S * 0.09);
    c.closePath();
    c.fill();
    c.fillStyle = "#151827";
    c.beginPath();
    c.arc(0, -S * 0.12, S * 0.23, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(242,199,92,.7)";
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = CYAN;
    c.shadowColor = CYAN;
    c.shadowBlur = 10;
    c.beginPath();
    c.roundRect(-S * 0.15, -S * 0.32, S * 0.3, S * 0.08, S * 0.04);
    c.fill();
    c.restore();
  }
  function batterySprite(c, x, y, S, t, dim) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    c.save();
    c.translate(x, y);
    const gr = c.createRadialGradient(0, 0, 2, 0, 0, S * 1.3);
    gr.addColorStop(0, `rgba(242,199,92,${(dim ? 0.25 : 0.45) + 0.2 * pulse})`);
    gr.addColorStop(1, "rgba(242,199,92,0)");
    c.fillStyle = gr;
    c.beginPath();
    c.arc(0, 0, S * 1.3, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = `rgba(242,199,92,${0.2 + 0.5 * (1 - pulse)})`;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, S * (0.6 + 0.35 * pulse), 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "rgba(0,0,0,.45)";
    c.fillRect(-S * 0.24 + 3, -S * 0.38 + 4, S * 0.48, S * 0.76);
    c.fillStyle = GOLD;
    c.beginPath();
    c.roundRect(-S * 0.24, -S * 0.38, S * 0.48, S * 0.76, 4);
    c.fill();
    c.fillRect(-S * 0.1, -S * 0.48, S * 0.2, S * 0.11);
    c.fillStyle = "rgba(255,255,255,.35)";
    c.fillRect(-S * 0.18, -S * 0.32, S * 0.07, S * 0.62);
    c.fillStyle = "#3a2a06";
    c.beginPath();
    c.moveTo(S * 0.05, -S * 0.27);
    c.lineTo(-S * 0.11, S * 0.03);
    c.lineTo(0, S * 0.03);
    c.lineTo(-S * 0.05, S * 0.27);
    c.lineTo(S * 0.11, -S * 0.05);
    c.lineTo(0, -S * 0.05);
    c.closePath();
    c.fill();
    c.restore();
  }
  function exitArt(c, g, tile, open, k, t) {
    const x = g.x(tile),
      y = g.y(tile),
      w = g.tw,
      h = g.th,
      m = w * 0.08;
    const col = open ? GREEN : RED;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    c.save();
    const gr = c.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 1.3);
    gr.addColorStop(0, AR.hexA(col, 0.4 + 0.15 * pulse));
    gr.addColorStop(1, AR.hexA(col, 0));
    c.fillStyle = gr;
    c.fillRect(x - w, y - h, w * 3, h * 3);
    c.fillStyle = "#06080e";
    c.fillRect(x + m, y + m, w - 2 * m, h - 2 * m);
    // The door: two leaves that slide apart once it opens.
    const inner = w - 4 * m,
      gap = inner * 0.5 * AR.clamp(k, 0, 1);
    c.fillStyle = open ? "#123a2a" : "#3a1416";
    c.fillRect(x + 2 * m, y + 2 * m, inner / 2 - gap, h - 4 * m);
    c.fillRect(x + w / 2 + gap, y + 2 * m, inner / 2 - gap, h - 4 * m);
    if (gap > 0) {
      c.fillStyle = AR.hexA(GREEN, 0.55);
      c.fillRect(x + w / 2 - gap, y + 2 * m, gap * 2, h - 4 * m);
    }
    c.strokeStyle = col;
    c.lineWidth = 3;
    c.strokeRect(x + m, y + m, w - 2 * m, h - 2 * m);
    AR.text(c, "EXIT", x + w / 2, y + h * 0.3, Math.max(12, w * 0.2), {
      color: col,
      weight: 900,
      shadow: col,
      blur: 8,
    });
    // A lock while shut, an arrow once open.
    c.strokeStyle = col;
    c.lineWidth = 2.5;
    c.beginPath();
    if (!open) {
      c.rect(x + w / 2 - w * 0.09, y + h * 0.56, w * 0.18, h * 0.15);
      c.moveTo(x + w / 2 - w * 0.055, y + h * 0.56);
      c.arc(x + w / 2, y + h * 0.56, w * 0.055, Math.PI, 0);
    } else {
      c.moveTo(x + w / 2, y + h * 0.75);
      c.lineTo(x + w / 2, y + h * 0.5);
      c.moveTo(x + w / 2 - w * 0.08, y + h * 0.58);
      c.lineTo(x + w / 2, y + h * 0.5);
      c.lineTo(x + w / 2 + w * 0.08, y + h * 0.58);
    }
    c.stroke();
    c.restore();
  }
  /* An amber, gold or door-coloured chevron at the view's edge, pointing to something off screen. */
  function edgeMark(c, p, g, sx, sy, col) {
    const top = g.viewY,
      bot = g.viewY + g.viewH,
      m = 16;
    if (sx >= 0 && sx <= p.W && sy >= top && sy <= bot) return;
    const ex = AR.clamp(sx, m, p.W - m),
      ey = AR.clamp(sy, top + m, bot - m);
    const ang = Math.atan2(sy - ey, sx - ex);
    c.save();
    c.translate(ex, ey);
    c.fillStyle = "rgba(6,8,15,.75)";
    c.beginPath();
    c.arc(0, 0, 11, 0, Math.PI * 2);
    c.fill();
    c.rotate(ang);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(7, 0);
    c.lineTo(-4, -6);
    c.lineTo(-1, 0);
    c.lineTo(-4, 6);
    c.closePath();
    c.fill();
    c.restore();
  }

  /* ---------------- One frame ---------------- */
  /** Draws run `trace` at tick T. fx: { win: s } or { loss: s }, seconds into a finish. */
  NS.draw = function (p, trace, T, clock, fx) {
    fx = fx || {};
    const c = p.ctx,
      g = geo(p),
      st = stateAt(trace, T),
      F = D.floors[st.fi];
    let b = st.b;
    // A cleared run's last beat keeps the last floor's beams.
    if (b.fi >= 3) b = Object.assign({}, b, { lit: trace.beats[Math.max(0, st.i - 1)].lit });
    const S = p.W * 0.09; // the thief across the shoulders; arms out, his figure is 1.02 S wide
    const SG = p.W * 0.088;
    AR.obj(p, "player", S * 1.02);
    AR.obj(p, "guard", SG);
    const win = fx.win,
      loss = fx.loss;
    const lightsOn = win != null ? AR.seg(win, 0.7, 2.4) : 0;
    const dawn = loss != null ? AR.easeOut(AR.seg(loss, 0.1, 2.6)) : 0;
    const torchA =
      win != null ? 1 - AR.seg(win, 1.1, 1.5) : loss != null ? 1 - AR.seg(loss, 0.9, 1.3) : 1;

    // Guards and the player at this tick, in world coordinates.
    const guards = b.guards.map((gd, i) => {
      const ng = st.n.guards[i];
      const k = st.k && ng && ng.tile !== gd.tile ? st.k : 0;
      const [x, y] = lerpTile(g, gd.tile, ng ? ng.tile : gd.tile, k);
      return { x, y, dx: gd.dx, dy: gd.dy, tile: gd.tile };
    });
    const [px, py] = lerpTile(g, b.pos, st.n.pos, st.k);

    // The camera follows the thief. When he has just been seen it holds on the spot, then pans back to him;
    // on a win it stays on the exit he left by.
    const since = T - b.lastSeenTick;
    const spotted = b.lastSeenTile >= 0 && since >= 0 && since < 48 && loss == null;
    let tx = px,
      ty = py;
    if (spotted) {
      const k = AR.ease(AR.seg(since, 12, 48));
      tx = AR.lerp(g.cx(b.lastSeenTile), px, k);
      ty = AR.lerp(g.cy(b.lastSeenTile), py, k);
    }
    if (win != null) {
      tx = g.cx(F.exit);
      ty = g.cy(F.exit);
    }
    if (loss != null) {
      // On a loss the camera pans up from him to frame the battery he left and the shut exit, under the dawn.
      const k = AR.ease(AR.seg(loss, 0.5, 2.2));
      tx = AR.lerp(px, (g.cx(F.battery) + g.cx(F.exit)) / 2, k);
      ty = AR.lerp(py, (g.cy(F.battery) + g.cy(F.exit)) / 2, k);
    }
    const cam = camera(p, g, tx, ty);
    const toS = (x, y) => [x - cam.x, y - cam.y + g.viewY];
    window.__fill = window.__fill || {};
    window.__fill[p.el.id || p.el.dataset.size] = {
      viewTop: g.viewY,
      viewBottom: Math.round(g.viewY + g.viewH),
      arena: p.H,
      gap: FOOT,
      tile: Math.round(g.tw * 10) / 10,
    };
    window.__cam = window.__cam || {};
    window.__cam[p.el.id || p.el.dataset.size] = { cam, player: toS(px, py), hud: HUD };

    // The roof edge behind the HUD and the ledge at the foot (screen space, never over the floor).
    let gr = c.createLinearGradient(0, 0, 0, HUD);
    gr.addColorStop(0, "#07090f");
    gr.addColorStop(1, rgb(shade(FLOORS[st.fi].wallFace, 0.7)));
    c.fillStyle = gr;
    c.fillRect(0, 0, p.W, HUD);
    c.fillStyle = "rgba(255,255,255,.05)";
    for (let x = 8 - (cam.x % 26); x < p.W; x += 26) c.fillRect(x, HUD - 7, 14, 3);
    c.fillStyle = rgb(shade(FLOORS[st.fi].wallFace, 0.6));
    c.fillRect(0, p.H - FOOT, p.W, FOOT);
    c.fillStyle = "rgba(255,255,255,.06)";
    c.fillRect(0, p.H - FOOT, p.W, 1);

    // ---- The world, clipped to the view under the HUD ----
    c.save();
    c.beginPath();
    c.rect(0, g.viewY, p.W, g.viewH);
    c.clip();
    c.translate(-cam.x, g.viewY - cam.y);
    c.drawImage(floorArt(p, g, st.fi), 0, 0, g.worldW, g.worldH);

    // Moonlight (or dawn) through the top windows, as long soft shafts on the floor.
    const shaft = AR.lerp(0.11, 0.3, dawn) * (1 - lightsOn * 0.6);
    for (const w of p.windows[st.fi] || []) {
      const col = dawn > 0 ? MOON.map((v, i) => AR.lerp(v, DAWN[i], dawn)) : MOON;
      const len = g.th * AR.lerp(4, 7, dawn);
      gr = c.createLinearGradient(w.x, w.y, w.x + len * 0.35, w.y + len);
      gr.addColorStop(0, rgb(col, shaft));
      gr.addColorStop(1, rgb(col, 0));
      c.fillStyle = gr;
      c.beginPath();
      c.moveTo(w.x - w.w * 0.4, w.y);
      c.lineTo(w.x + w.w * 0.4, w.y);
      c.lineTo(w.x + w.w * 1.2 + len * 0.35, w.y + len);
      c.lineTo(w.x - w.w * 0.2 + len * 0.35, w.y + len);
      c.closePath();
      c.fill();
    }

    // Darkness with its light holes (one offscreen layer, same camera), then the warm torch light on top.
    const L = (p.lc = p.lc || document.createElement("canvas"));
    if (L.width !== c.canvas.width || L.height !== c.canvas.height) {
      L.width = c.canvas.width;
      L.height = c.canvas.height;
    }
    const l = L.getContext("2d");
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalCompositeOperation = "source-over";
    l.clearRect(0, 0, L.width, L.height);
    l.setTransform(p.dpr, 0, 0, p.dpr, -cam.x * p.dpr, (g.viewY - cam.y) * p.dpr);
    l.fillStyle = `rgba(3,5,14,${AR.lerp(0.44, 0.12, dawn)})`;
    l.fillRect(cam.x, cam.y, p.W, g.viewH);
    l.globalCompositeOperation = "destination-out";
    const hole = (x, y, r, a) => {
      const hg = l.createRadialGradient(x, y, 1, x, y, r);
      hg.addColorStop(0, `rgba(0,0,0,${a})`);
      hg.addColorStop(1, "rgba(0,0,0,0)");
      l.fillStyle = hg;
      l.beginPath();
      l.arc(x, y, r, 0, Math.PI * 2);
      l.fill();
    };
    if (torchA > 0) {
      l.save();
      litPath(l, g, b.lit);
      l.clip();
      l.fillStyle = `rgba(0,0,0,${0.9 * torchA})`;
      l.fillRect(cam.x, cam.y, p.W, g.viewH);
      l.restore();
    }
    for (const gd of guards) hole(gd.x, gd.y, SG * 1.2, 0.6);
    hole(px, py, S * 1.6, 0.75);
    hole(g.cx(F.exit), g.cy(F.exit), g.tw * 1.5, 0.8);
    if (!b.bat && b.fi < 3) hole(g.cx(F.battery), g.cy(F.battery), g.tw * 1.3, 0.8);
    if (lightsOn > 0) {
      // The floor's lights come on from the exit outwards, tile by tile.
      const ex = F.exit % COLS,
        ey = Math.floor(F.exit / COLS);
      for (let t = 0; t < COLS * ROWS; t++) {
        const d = Math.hypot((t % COLS) - ex, Math.floor(t / COLS) - ey);
        const a = AR.seg(win, 0.7 + d * 0.07, 1.0 + d * 0.07);
        if (a > 0) {
          l.fillStyle = `rgba(0,0,0,${a})`;
          l.fillRect(g.x(t), g.y(t), g.tw + 0.5, g.th + 0.5);
        }
      }
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(L, 0, 0);
    c.restore();
    if (lightsOn > 0) {
      const ex = F.exit % COLS,
        ey = Math.floor(F.exit / COLS);
      for (let r = 2; r < ROWS - 1; r += 3)
        for (let col = 2; col < COLS - 1; col += 3) {
          const t = r * COLS + col,
            d = Math.hypot(col - ex, r - ey),
            a = AR.seg(win, 0.8 + d * 0.07, 1.1 + d * 0.07);
          if (a <= 0) continue;
          const x = g.cx(t),
            y = g.cy(t);
          gr = c.createRadialGradient(x, y, 2, x, y, g.tw * 1.4);
          gr.addColorStop(0, `rgba(255,236,190,${0.38 * a})`);
          gr.addColorStop(1, "rgba(255,236,190,0)");
          c.fillStyle = gr;
          c.fillRect(x - g.tw * 1.5, y - g.tw * 1.5, g.tw * 3, g.tw * 3);
          c.fillStyle = `rgba(255,244,214,${0.8 * a})`;
          c.beginPath();
          c.arc(x, y, 3, 0, Math.PI * 2);
          c.fill();
        }
    }
    beamGlow(c, g, guards, b.lit, torchA);
    beamEdge(c, g, b.lit, torchA);

    // The exit and the battery.
    const open = !!b.bat;
    const openK = win != null ? 1 : open ? AR.seg(T, st.batTick, st.batTick + 20) : 0;
    exitArt(c, g, F.exit, open || win != null, openK, clock);
    if (!b.bat && b.fi < 3) {
      const blink = loss != null && loss > 1.6 ? (Math.floor(clock * 2.5) % 2 ? 0.35 : 1) : 1;
      c.save();
      c.globalAlpha = blink;
      batterySprite(c, g.cx(F.battery), g.cy(F.battery), g.tw * 0.62, clock, loss != null);
      c.restore();
    }

    // Spotted: a red line from the guard to where you were seen, your ghost there, and the way back to the start.
    let spotter = null;
    if (spotted) {
      const k = since / 48;
      const sx = g.cx(b.lastSeenTile),
        sy = g.cy(b.lastSeenTile);
      let best = 1e9;
      for (const q of guards) {
        const d = Math.hypot(q.x - sx, q.y - sy);
        if (d < best) {
          best = d;
          spotter = q;
        }
      }
      c.save();
      c.strokeStyle = AR.hexA(RED, 0.9 * (1 - k * 0.5));
      c.lineWidth = 3.5;
      c.setLineDash([8, 6]);
      c.beginPath();
      c.moveTo(spotter.x, spotter.y);
      c.lineTo(sx, sy);
      c.stroke();
      c.strokeStyle = AR.hexA(RED, 0.5);
      c.lineWidth = 2.5;
      c.setLineDash([4, 7]);
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(g.cx(F.start), g.cy(F.start));
      c.stroke();
      c.setLineDash([]);
      c.restore();
      playerSprite(c, sx, sy, st.dir, S, { alpha: 0.4 * (1 - k) });
      c.save();
      c.strokeStyle = AR.hexA(RED, 0.85 * (1 - k));
      c.lineWidth = 3;
      c.beginPath();
      c.arc(sx, sy, S * (0.65 + k * 0.5), 0, Math.PI * 2);
      c.stroke();
      c.restore();
      // Held for three beats at the start: a cold ring round the player.
      c.save();
      c.strokeStyle = "rgba(170,210,255,.75)";
      c.lineWidth = 2.5;
      c.setLineDash([6, 5]);
      c.beginPath();
      c.arc(px, py, S * 0.8, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Guards, with a "?" once their torches are off at the end of a win.
    for (const gd of guards) {
      guardSprite(c, gd.x, gd.y, gd.dx, gd.dy, SG, { torchOff: torchA < 0.5 });
      if (win != null && win > 1.5) {
        const a = AR.seg(win, 1.5, 1.9);
        c.save();
        c.globalAlpha = a;
        c.fillStyle = "rgba(10,12,20,.85)";
        c.beginPath();
        c.arc(gd.x, gd.y - SG * 0.95, 12, 0, Math.PI * 2);
        c.fill();
        c.restore();
        AR.text(c, "?", gd.x, gd.y - SG * 0.95 + 0.5, 16, {
          color: `rgba(238,242,255,${a})`,
          weight: 900,
        });
      }
    }
    if (spotter) {
      const by = spotter.y - SG * 0.95 - 5 * Math.sin(Math.min(1, since / 10) * Math.PI);
      c.fillStyle = RED;
      c.beginPath();
      c.arc(spotter.x, by, 13, 0, Math.PI * 2);
      c.fill();
      AR.text(c, "!", spotter.x, by + 0.5, 18, { color: "#fff", weight: 900 });
    }

    // The player: on a win he slips out through the door.
    if (win != null) {
      const k = AR.ease(AR.seg(win, 0.15, 0.95));
      const ex = g.cx(F.exit),
        ey = g.cy(F.exit);
      if (k < 1)
        playerSprite(c, ex, ey - g.th * 0.3 * k, [0, -1], S, {
          alpha: 1 - k,
          scale: 1 - 0.4 * k,
          bat: true,
        });
      if (win > 0.6 && win < 1.6) {
        const a = 1 - AR.seg(win, 0.6, 1.6);
        c.save();
        c.globalCompositeOperation = "lighter";
        gr = c.createLinearGradient(ex, ey + g.th, ex, ey - g.th * 1.5);
        gr.addColorStop(0, "rgba(242,199,92,0)");
        gr.addColorStop(1, `rgba(242,199,92,${0.6 * a})`);
        c.fillStyle = gr;
        c.fillRect(ex - 6, ey - g.th * 1.5, 12, g.th * 2.5);
        c.restore();
      }
    } else {
      playerSprite(c, px, py, st.dir, S, { bat: !!b.bat });
    }
    c.restore();
    // ---- Back to screen space ----

    // A new floor fades in from the dark.
    if (b.fTick < 24 && b.fi > 0 && b.fi < 3 && win == null) {
      c.fillStyle = `rgba(3,5,12,${0.5 * (1 - b.fTick / 24)})`;
      c.fillRect(0, g.viewY, p.W, g.viewH);
    }
    // Vignette over the view.
    gr = c.createRadialGradient(
      p.W / 2,
      g.viewY + g.viewH / 2,
      Math.min(p.W, g.viewH) * 0.35,
      p.W / 2,
      g.viewY + g.viewH / 2,
      Math.max(p.W, g.viewH) * 0.72,
    );
    gr.addColorStop(0, "rgba(0,0,0,0)");
    gr.addColorStop(1, "rgba(0,0,0,.4)");
    c.fillStyle = gr;
    c.fillRect(0, g.viewY, p.W, g.viewH);
    // Off-screen markers at the view's edge: guards amber, the battery gold, the exit in its door colour.
    if (win == null) edgeMark(c, p, g, ...toS(px, py), CYAN);
    if (win == null && loss == null) {
      for (const gd of guards) edgeMark(c, p, g, ...toS(gd.x, gd.y), "#FFCE76");
      if (!b.bat && b.fi < 3) edgeMark(c, p, g, ...toS(g.cx(F.battery), g.cy(F.battery)), GOLD);
      edgeMark(c, p, g, ...toS(g.cx(F.exit), g.cy(F.exit)), open ? GREEN : RED);
    }
    // Pops in screen space, kept inside the view.
    const popAt = (s, wx, wy, k, o) => {
      const [sx, sy] = toS(wx, wy);
      AR.pop(
        c,
        s,
        AR.clamp(sx, 60, p.W - 60),
        AR.clamp(sy, g.viewY + 34, g.viewY + g.viewH - 20),
        k,
        o,
      );
    };
    if (spotter)
      popAt("Spotted", spotter.x, spotter.y - SG * 0.95 - 26, AR.seg(since, 0, 48), {
        size: 16,
        color: "#FF8A8D",
        glow: "rgba(229,72,77,.6)",
        rise: 10,
      });
    if (b.bat && st.batTick >= 0 && T - st.batTick < 50 && win == null)
      popAt("Battery", px, py - S * 1.1, AR.seg(T - st.batTick, 0, 50), { size: 16 });
    if (b.fTick < 40 && b.fi > 0 && b.fi < 3 && win == null)
      popAt("Floor " + (b.fi + 1), px, py - S * 1.1, AR.seg(b.fTick, 0, 40) * 0.8 + 0.1, {
        size: 18,
      });
    if (win != null)
      AR.pop(c, "Unseen ×3", p.W / 2, g.viewY + g.viewH * 0.52, AR.seg(win, 1.9, 3.5), {
        size: 22,
      });
    // A thin red pulse round the view while you are held after being seen.
    if (spotted) {
      c.save();
      c.strokeStyle = AR.hexA(RED, 0.65 * (1 - since / 48));
      c.lineWidth = 5;
      c.strokeRect(2.5, g.viewY + 2.5, p.W - 5, g.viewH - 5);
      c.restore();
    }
    // Dawn wash on a loss.
    if (dawn > 0) {
      gr = c.createLinearGradient(0, g.viewY, 0, g.viewY + g.viewH);
      gr.addColorStop(0, rgb(DAWN, 0.22 * dawn));
      gr.addColorStop(1, rgb(DAWN, 0.04 * dawn));
      c.fillStyle = gr;
      c.fillRect(0, g.viewY, p.W, g.viewH);
    }
    return st;
  };

  /* ---------------- The HUD (DOM pills on the roof edge) and the RUN BANKED card ---------------- */
  NS.hud = function (p) {
    p.ovl.insertAdjacentHTML(
      "beforeend",
      `<div class="hud ns-hud">${AR.pill("Floor", "<i data-fl>1</i>/3")}` +
        `<div class="pill ns-bat" aria-label="Battery"><span class="ns-cell" data-bat><i></i></span></div>` +
        `<span class="sp"></span><div class="pill ns-eye" data-eye><span data-eyel>Unseen</span><b data-eyev></b></div></div>` +
        `<div class="bank ns-bank" data-bank hidden></div>`,
    );
    p.h = {
      fl: p.ovl.querySelector("[data-fl]"),
      bat: p.ovl.querySelector("[data-bat]"),
      eye: p.ovl.querySelector("[data-eye]"),
      eyel: p.ovl.querySelector("[data-eyel]"),
      eyev: p.ovl.querySelector("[data-eyev]"),
      bank: p.ovl.querySelector("[data-bank]"),
    };
  };
  NS.setHud = function (p, st, trace, fx) {
    fx = fx || {};
    const b = st.b,
      h = p.h;
    h.fl.textContent = String(Math.min(b.fi + 1, 3));
    h.bat.classList.toggle("on", !!b.bat || fx.win != null);
    const seen = b.seen > 0;
    h.eye.classList.toggle("seen", seen);
    h.eyel.textContent = seen ? "Seen" : "Unseen";
    const lit = fx.win != null && fx.win > 1.9 ? 3 : Math.min(3, b.unseen);
    h.eyev.innerHTML = seen
      ? "×" + b.seen
      : [0, 1, 2].map((i) => `<i class="pip${i < lit ? " on" : ""}"></i>`).join("");
    p.scoreEl.textContent = String(fx.win != null || fx.loss != null ? trace.score : b.score);
    const f = fx.win != null ? fx.win : fx.loss;
    const show = f != null && f >= NS.MOMENT;
    h.bank.hidden = !show;
    if (show) {
      h.bank.style.opacity = String(AR.seg(f, NS.MOMENT, NS.MOMENT + 0.35));
      if (!h.bank.__done) {
        const parts = trace.parts;
        const pts = parts.reduce((a, q) => a + q.points, 0);
        h.bank.innerHTML =
          `<div class="bank-k">Run banked</div><div class="bank-t">${fx.win != null ? "Clean sweep" : "Time’s up"}</div>` +
          parts
            .map(
              (q) =>
                `<div class="bank-r"><span>${q.label}<small>${q.detail}</small></span><b>${q.points}</b></div>`,
            )
            .join("") +
          (trace.score > pts
            ? `<div class="bank-r"><span>For playing<small>the least any played run scores</small></span><b>${trace.score - pts}</b></div>`
            : "") +
          `<div class="bank-s"><span>Score</span><b>${trace.score}</b></div>`;
        h.bank.__done = true;
      }
    }
  };
  NS.timeLeft = (T) => 1 - T / D.runTicks;
  NS.TPS = TPS;
})();
