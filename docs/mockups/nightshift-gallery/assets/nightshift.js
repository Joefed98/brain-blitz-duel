/* Night Shift gallery (mockups only): the new look drawn on a canvas from the first half's own sim output (data.js:
   seed 428011710 at Normal, the deal today's pictures use). Each frame is a run at a tick: the floor, the guards, the
   exact lit tiles and the player come from the trace, so a frame shows the same moment as the TODAY beside it.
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
    FOOT = 14;
  const NS = (window.NS = {});
  NS.MOMENT = 3.6;
  NS.PERIOD = 7.6;

  /* Palettes per floor (game art, exempt from tokens): cool slate, then green-grey, then plum. */
  const FLOORS = [
    {
      floor: [27, 35, 51],
      seam: [17, 22, 34],
      wallTop: [64, 74, 98],
      wallFace: [33, 39, 56],
      trim: [92, 104, 134],
    },
    {
      floor: [26, 40, 43],
      seam: [15, 25, 27],
      wallTop: [58, 80, 82],
      wallFace: [29, 43, 45],
      trim: [86, 116, 118],
    },
    {
      floor: [36, 30, 50],
      seam: [22, 18, 32],
      wallTop: [78, 66, 102],
      wallFace: [40, 33, 56],
      trim: [112, 96, 142],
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
    let dir = [0, -1];
    for (let j = i; j > 0; j--) {
      const a = bs[j - 1],
        c = bs[j];
      if (a.fi === c.fi && a.pos !== c.pos && c.seen === a.seen) {
        dir = [
          (c.pos % COLS) - (a.pos % COLS),
          Math.floor(c.pos / COLS) - Math.floor(a.pos / COLS),
        ];
        break;
      }
    }
    if (same && n.pos !== b.pos)
      dir = [(n.pos % COLS) - (b.pos % COLS), Math.floor(n.pos / COLS) - Math.floor(b.pos / COLS)];
    let batTick = -1;
    if (b.bat) for (let j = i; j >= 0 && bs[j].bat && bs[j].fi === b.fi; j--) batTick = bs[j].tick;
    return { T, b, n, k: same ? k : 0, dir, batTick, fi: Math.min(b.fi, 2) };
  }
  NS.stateAt = stateAt;

  /* ---------------- Geometry: the floor fills the arena from the slim HUD down to the foot ---------------- */
  function geo(p) {
    const tw = p.W / COLS,
      th = (p.H - HUD - FOOT) / ROWS;
    return {
      tw,
      th,
      x: (t) => (t % COLS) * tw,
      y: (t) => HUD + Math.floor(t / COLS) * th,
      cx: (t) => ((t % COLS) + 0.5) * tw,
      cy: (t) => HUD + (Math.floor(t / COLS) + 0.5) * th,
      bottom: HUD + ROWS * th,
    };
  }
  const lerpTile = (g, a, b, k) => [AR.lerp(g.cx(a), g.cx(b), k), AR.lerp(g.cy(a), g.cy(b), k)];

  /* ---------------- The static floor art, drawn once per phone and floor ---------------- */
  function floorArt(p, fi) {
    p.art = p.art || {};
    if (p.art[fi]) return p.art[fi];
    const g = geo(p),
      F = D.floors[fi],
      P = FLOORS[fi],
      grid = F.grid;
    const cv = document.createElement("canvas");
    cv.width = Math.round(p.W * p.dpr);
    cv.height = Math.round(p.H * p.dpr);
    const c = cv.getContext("2d");
    c.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
    const rnd = AR.rng(9001 + fi * 77);
    const wall = (t) => t < 0 || t >= COLS * ROWS || grid[t] === 1;
    // The building's roof edge behind the HUD and the ledge at the foot.
    let gr = c.createLinearGradient(0, 0, 0, HUD);
    gr.addColorStop(0, "#07090f");
    gr.addColorStop(1, rgb(shade(P.wallFace, 0.7)));
    c.fillStyle = gr;
    c.fillRect(0, 0, p.W, HUD);
    for (let x = 8; x < p.W; x += 26) {
      c.fillStyle = "rgba(255,255,255,.05)";
      c.fillRect(x, HUD - 7, 14, 3);
    }
    c.fillStyle = rgb(shade(P.wallFace, 0.6));
    c.fillRect(0, g.bottom, p.W, p.H - g.bottom);
    c.fillStyle = "rgba(255,255,255,.06)";
    c.fillRect(0, g.bottom, p.W, 1);
    // Floor: big slabs (two tiles a side) so the tile shape never reads, with seams, scuffs and grain.
    for (let t = 0; t < COLS * ROWS; t++) {
      if (wall(t)) continue;
      const x = g.x(t),
        y = g.y(t),
        col = t % COLS,
        row = Math.floor(t / COLS);
      const slab = ((col >> 1) + (row >> 1)) % 2 ? 1.0 : 0.93;
      const v = slab * (0.94 + rnd() * 0.1);
      c.fillStyle = rgb(shade(P.floor, v));
      c.fillRect(x, y, g.tw + 0.5, g.th + 0.5);
      c.fillStyle = rgb(P.seam, 0.55);
      if (col % 2 === 0) c.fillRect(x, y, 1, g.th);
      if (row % 2 === 0) c.fillRect(x, y, g.tw, 1);
      for (let s = 0; s < 3; s++) {
        c.fillStyle = `rgba(255,255,255,${0.015 + rnd() * 0.03})`;
        c.fillRect(x + rnd() * g.tw, y + rnd() * g.th, 1 + rnd() * 5, 1);
      }
      if (rnd() < 0.12) {
        c.strokeStyle = "rgba(0,0,0,.18)";
        c.lineWidth = 1;
        c.beginPath();
        const sx = x + rnd() * g.tw,
          sy = y + rnd() * g.th;
        c.moveTo(sx, sy);
        c.quadraticCurveTo(sx + 6, sy + 4, sx + 10 + rnd() * 6, sy + rnd() * 6);
        c.stroke();
      }
    }
    // Cast shadows: every wall and crate darkens the floor below and to its right.
    for (let t = 0; t < COLS * ROWS; t++) {
      if (grid[t] === 0) continue;
      const x = g.x(t),
        y = g.y(t);
      const sh = grid[t] === 1 ? 0.42 : 0.34;
      gr = c.createLinearGradient(x, y + g.th, x, y + g.th * 1.55);
      gr.addColorStop(0, `rgba(0,0,0,${sh})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      if (!wall(t + COLS) && grid[t + COLS] !== 2) {
        c.fillStyle = gr;
        c.fillRect(x + g.tw * 0.18, y + g.th, g.tw, g.th * 0.55);
      }
      if (t % COLS < COLS - 1 && grid[t + 1] === 0) {
        const gx = c.createLinearGradient(x + g.tw, y, x + g.tw * 1.35, y);
        gx.addColorStop(0, `rgba(0,0,0,${sh * 0.8})`);
        gx.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = gx;
        c.fillRect(x + g.tw, y + g.th * 0.2, g.tw * 0.35, g.th);
      }
    }
    // A painted guide line from the start hatch: the building's own floor markings, not a path hint.
    c.strokeStyle = "rgba(242,199,92,.10)";
    c.lineWidth = 2;
    c.setLineDash([6, 6]);
    c.strokeRect(g.x(F.start) + 3, g.y(F.start) + 3, g.tw - 6, g.th - 6);
    c.setLineDash([]);
    // Walls: a lit top face with a trim line, and a darker front face wherever the floor shows below.
    for (let t = 0; t < COLS * ROWS; t++) {
      if (!wall(t)) continue;
      const x = g.x(t),
        y = g.y(t),
        open = !wall(t + COLS) && Math.floor(t / COLS) < ROWS - 1;
      const face = open ? g.th * 0.36 : 0;
      gr = c.createLinearGradient(x, y, x, y + g.th - face);
      gr.addColorStop(0, rgb(shade(P.wallTop, 1.12)));
      gr.addColorStop(1, rgb(P.wallTop));
      c.fillStyle = gr;
      c.fillRect(x, y, g.tw + 0.5, g.th - face + 0.5);
      if (!wall(t - COLS)) {
        c.fillStyle = rgb(P.trim, 0.9);
        c.fillRect(x, y, g.tw + 0.5, 2);
      }
      if (t % COLS > 0 && !wall(t - 1)) {
        c.fillStyle = rgb(P.trim, 0.5);
        c.fillRect(x, y, 1.5, g.th - face);
      }
      if (face) {
        gr = c.createLinearGradient(x, y + g.th - face, x, y + g.th);
        gr.addColorStop(0, rgb(P.wallFace));
        gr.addColorStop(1, rgb(shade(P.wallFace, 0.6)));
        c.fillStyle = gr;
        c.fillRect(x, y + g.th - face, g.tw + 0.5, face + 0.5);
        c.fillStyle = "rgba(255,255,255,.07)";
        c.fillRect(x, y + g.th - face, g.tw + 0.5, 1);
        for (let k = 1; k < 3; k++) {
          c.fillStyle = "rgba(0,0,0,.16)";
          c.fillRect(x, y + g.th - face + (face * k) / 3, g.tw, 1);
        }
      }
    }
    // Windows in the outer top wall (moonlight comes in through them).
    p.windows = p.windows || {};
    p.windows[fi] = [];
    for (let col = 2; col < COLS - 1; col += 3) {
      const t = col,
        x = g.x(t) + g.tw * 0.12,
        y = g.y(t) + g.th * 0.16,
        w = g.tw * 0.76,
        h = g.th * 0.5;
      c.fillStyle = "#0b1020";
      c.fillRect(x - 1, y - 1, w + 2, h + 2);
      gr = c.createLinearGradient(x, y, x, y + h);
      gr.addColorStop(0, "#334d86");
      gr.addColorStop(1, "#18264a");
      c.fillStyle = gr;
      c.fillRect(x, y, w, h);
      c.fillStyle = "rgba(0,0,0,.5)";
      c.fillRect(x + w / 2 - 0.5, y, 1, h);
      c.fillRect(x, y + h / 2 - 0.5, w, 1);
      p.windows[fi].push({ x: x + w / 2, y: y + h, w });
    }
    // Crates: a lit top, banded sides and a front face.
    for (let t = 0; t < COLS * ROWS; t++) {
      if (grid[t] !== 2) continue;
      const x = g.x(t) + 2,
        y = g.y(t) + 2,
        w = g.tw - 4,
        h = g.th - 4,
        face = h * 0.3;
      c.fillStyle = "rgba(0,0,0,.35)";
      c.fillRect(x + 3, y + 4, w, h);
      gr = c.createLinearGradient(x, y, x + w, y + h - face);
      gr.addColorStop(0, "#b8834a");
      gr.addColorStop(1, "#8a5f33");
      c.fillStyle = gr;
      c.fillRect(x, y, w, h - face);
      c.strokeStyle = "rgba(60,36,16,.75)";
      c.lineWidth = 1.5;
      c.strokeRect(x + 2, y + 2, w - 4, h - face - 4);
      c.beginPath();
      c.moveTo(x + 3, y + 3);
      c.lineTo(x + w - 3, y + h - face - 3);
      c.stroke();
      for (let k = 0; k < 3; k++) {
        c.fillStyle = "rgba(255,230,180,.06)";
        c.fillRect(x + 3, y + 4 + (k * (h - face)) / 3, w - 6, 1);
      }
      gr = c.createLinearGradient(x, y + h - face, x, y + h);
      gr.addColorStop(0, "#6a4626");
      gr.addColorStop(1, "#4a2f18");
      c.fillStyle = gr;
      c.fillRect(x, y + h - face, w, face);
      c.fillStyle = "rgba(255,220,160,.25)";
      c.fillRect(x, y, w, 1);
    }
    // Hatch at the start: the stairwell you came up by.
    {
      const x = g.x(F.start),
        y = g.y(F.start),
        w = g.tw,
        h = g.th;
      c.fillStyle = "rgba(4,6,12,.85)";
      c.fillRect(x + 4, y + 4, w - 8, h - 8);
      c.strokeStyle = "rgba(170,186,220,.45)";
      c.lineWidth = 1.5;
      c.strokeRect(x + 4, y + 4, w - 8, h - 8);
      for (let k = 1; k < 4; k++) {
        c.fillStyle = `rgba(170,186,220,${0.08 + k * 0.05})`;
        c.fillRect(x + 7, y + 4 + ((h - 8) * k) / 4, w - 14, 1.5);
      }
    }
    // Vignette.
    gr = c.createRadialGradient(
      p.W / 2,
      p.H * 0.52,
      Math.min(p.W, p.H) * 0.3,
      p.W / 2,
      p.H * 0.52,
      Math.max(p.W, p.H) * 0.75,
    );
    gr.addColorStop(0, "rgba(0,0,0,0)");
    gr.addColorStop(1, "rgba(0,0,0,.42)");
    c.fillStyle = gr;
    c.fillRect(0, 0, p.W, p.H);
    p.art[fi] = cv;
    return cv;
  }

  /* ---------------- Lights ---------------- */
  function litPath(c, g, lit) {
    c.beginPath();
    for (const t of lit) c.rect(g.x(t) - 0.25, g.y(t) - 0.25, g.tw + 0.5, g.th + 0.5);
  }
  function beamGlow(c, g, s, guards, lit, a) {
    if (!lit.length || a <= 0) return;
    c.save();
    litPath(c, g, lit);
    c.clip();
    c.globalCompositeOperation = "lighter";
    for (const gd of guards) {
      const r = D.lv.reach * Math.max(g.tw, g.th) * 1.05;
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
      c.fillRect(0, 0, 9999, 9999);
    }
    c.restore();
  }
  function beamEdge(c, g, lit, a) {
    if (!lit.length || a <= 0) return;
    const L = new Set(lit);
    c.save();
    c.strokeStyle = rgb(TORCH, 0.8 * a);
    c.lineWidth = 1.5;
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
    c.lineWidth = 1;
    c.beginPath();
    for (let d = -800; d < 1200; d += 9) {
      c.moveTo(d, 0);
      c.lineTo(d + 900, 900);
    }
    c.stroke();
    c.restore();
  }

  /* ---------------- Sprites ---------------- */
  function guardSprite(c, x, y, dx, dy, S, o) {
    o = o || {};
    const ang = Math.atan2(dy, dx) + Math.PI / 2;
    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(0,0,0,.45)";
    c.beginPath();
    c.ellipse(2, S * 0.18, S * 0.5, S * 0.3, 0, 0, Math.PI * 2);
    c.fill();
    c.rotate(ang);
    // Shoulders and body (a security jacket with a reflective band).
    c.fillStyle = "#2a3350";
    c.beginPath();
    c.ellipse(0, 0, S * 0.5, S * 0.34, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(190,205,240,.55)";
    c.lineWidth = 1.2;
    c.stroke();
    c.fillStyle = "rgba(210,255,120,.55)";
    c.fillRect(-S * 0.46, S * 0.04, S * 0.92, S * 0.08);
    // Torch arm forward.
    c.fillStyle = "#1b2136";
    c.fillRect(S * 0.18, -S * 0.52, S * 0.14, S * 0.36);
    c.fillStyle = o.torchOff ? "#555" : "#FFE6A8";
    c.beginPath();
    c.arc(S * 0.25, -S * 0.55, S * 0.09, 0, Math.PI * 2);
    c.fill();
    // Cap with a peak pointing the way he faces.
    c.fillStyle = "#121726";
    c.beginPath();
    c.arc(0, -S * 0.02, S * 0.22, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#0b0f1a";
    c.beginPath();
    c.ellipse(0, -S * 0.2, S * 0.17, S * 0.09, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(242,199,92,.9)";
    c.fillRect(-S * 0.04, -S * 0.08, S * 0.08, S * 0.05);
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
    c.ellipse(2, S * 0.2, S * 0.52, S * 0.32, 0, 0, Math.PI * 2);
    c.fill();
    // A soft cyan rim so he reads in the dark.
    const gl = c.createRadialGradient(0, 0, S * 0.2, 0, 0, S * 0.9);
    gl.addColorStop(0, "rgba(59,217,240,.0)");
    gl.addColorStop(0.6, "rgba(59,217,240,.16)");
    gl.addColorStop(1, "rgba(59,217,240,0)");
    c.fillStyle = gl;
    c.beginPath();
    c.arc(0, 0, S * 0.9, 0, Math.PI * 2);
    c.fill();
    c.rotate(ang);
    // Backpack (the battery glows in it once taken).
    c.fillStyle = "#0d0f17";
    c.beginPath();
    c.roundRect(-S * 0.24, S * 0.12, S * 0.48, S * 0.3, S * 0.08);
    c.fill();
    if (o.bat) {
      c.fillStyle = GOLD;
      c.shadowColor = GOLD;
      c.shadowBlur = 10;
      c.fillRect(-S * 0.08, S * 0.17, S * 0.16, S * 0.2);
      c.shadowBlur = 0;
    }
    // Arms, shoulders and hood: an obsidian hoodie with gold trim at the shoulders.
    c.fillStyle = "#1c2030";
    c.beginPath();
    c.ellipse(-S * 0.4, -S * 0.08, S * 0.11, S * 0.2, -0.3, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(S * 0.4, -S * 0.08, S * 0.11, S * 0.2, 0.3, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#2a3046";
    c.beginPath();
    c.roundRect(-S * 0.42, -S * 0.2, S * 0.84, S * 0.42, S * 0.2);
    c.fill();
    c.strokeStyle = GOLD;
    c.lineWidth = Math.max(1.5, S * 0.05);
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
    c.fillStyle = "#0b0d15";
    c.beginPath();
    c.arc(0, -S * 0.12, S * 0.23, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(242,199,92,.55)";
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = CYAN;
    c.shadowColor = CYAN;
    c.shadowBlur = 8;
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
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, S * (0.6 + 0.35 * pulse), 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "rgba(0,0,0,.45)";
    c.fillRect(-S * 0.22 + 2, -S * 0.36 + 3, S * 0.44, S * 0.72);
    c.fillStyle = GOLD;
    c.beginPath();
    c.roundRect(-S * 0.22, -S * 0.36, S * 0.44, S * 0.72, 3);
    c.fill();
    c.fillRect(-S * 0.09, -S * 0.45, S * 0.18, S * 0.1);
    c.fillStyle = "#3a2a06";
    c.beginPath();
    c.moveTo(S * 0.04, -S * 0.26);
    c.lineTo(-S * 0.1, S * 0.02);
    c.lineTo(0, S * 0.02);
    c.lineTo(-S * 0.04, S * 0.26);
    c.lineTo(S * 0.1, -S * 0.04);
    c.lineTo(0, -S * 0.04);
    c.closePath();
    c.fill();
    c.restore();
  }
  function exitArt(c, g, tile, open, k, t) {
    const x = g.x(tile),
      y = g.y(tile),
      w = g.tw,
      h = g.th;
    const col = open ? GREEN : RED;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    c.save();
    const gr = c.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 1.4);
    gr.addColorStop(0, AR.hexA(col, 0.4 + 0.15 * pulse));
    gr.addColorStop(1, AR.hexA(col, 0));
    c.fillStyle = gr;
    c.fillRect(x - w, y - h, w * 3, h * 3);
    c.fillStyle = "#06080e";
    c.fillRect(x + 3, y + 3, w - 6, h - 6);
    // The door: two leaves that slide apart once it opens.
    const gap = (w - 10) * 0.5 * AR.clamp(k, 0, 1);
    c.fillStyle = open ? "#123a2a" : "#3a1416";
    c.fillRect(x + 5, y + 5, (w - 10) / 2 - gap, h - 10);
    c.fillRect(x + w / 2 + gap, y + 5, (w - 10) / 2 - gap, h - 10);
    if (gap > 0) {
      c.fillStyle = AR.hexA(GREEN, 0.55);
      c.fillRect(x + w / 2 - gap, y + 5, gap * 2, h - 10);
    }
    c.strokeStyle = col;
    c.lineWidth = 2;
    c.strokeRect(x + 3, y + 3, w - 6, h - 6);
    AR.text(c, "EXIT", x + w / 2, y + h / 2, 10, { color: col, weight: 900, shadow: col, blur: 8 });
    c.restore();
  }

  /* ---------------- One frame ---------------- */
  /** Draws run `trace` at tick T. fx: { win: s, loss: s } seconds into a finish. */
  NS.draw = function (p, trace, T, clock, fx) {
    fx = fx || {};
    const c = p.ctx,
      g = geo(p),
      st = stateAt(trace, T),
      F = D.floors[st.fi];
    let b = st.b;
    if (b.fi >= 3) {
      const prev = trace.beats[Math.max(0, trace.beats.indexOf(b) - 1)];
      b = Object.assign({}, b, { lit: prev.lit });
    }
    const S = p.W * 0.09;
    AR.obj(p, "player", S);
    window.__fill = window.__fill || {};
    window.__fill[p.el.id || p.el.dataset.size] = {
      gridBottom: Math.round(g.bottom),
      arena: p.H,
      gap: Math.round(p.H - g.bottom),
    };
    c.drawImage(floorArt(p, st.fi), 0, 0, p.W, p.H);
    const win = fx.win,
      loss = fx.loss;
    const lightsOn = win != null ? AR.seg(win, 0.7, 2.4) : 0;
    const dawn = loss != null ? AR.easeOut(AR.seg(loss, 0.1, 2.6)) : 0;
    const torchA =
      win != null ? 1 - AR.seg(win, 1.1, 1.5) : loss != null ? 1 - AR.seg(loss, 0.9, 1.3) : 1;

    // Guards and the player at this tick.
    const guards = b.guards.map((gd, i) => {
      const ng = st.n.guards[i];
      const k = st.k && ng && ng.tile !== gd.tile ? st.k : 0;
      const [x, y] = lerpTile(g, gd.tile, ng ? ng.tile : gd.tile, k);
      return { x, y, dx: gd.dx, dy: gd.dy, tile: gd.tile };
    });
    let [px, py] = lerpTile(g, b.pos, st.n.pos, st.k);

    // Moonlight (or dawn) through the top windows, as long soft shafts on the floor.
    const shaft = AR.lerp(0.11, 0.3, dawn) * (1 - lightsOn * 0.6);
    for (const w of p.windows[st.fi] || []) {
      const col = dawn > 0 ? MOON.map((v, i) => AR.lerp(v, DAWN[i], dawn)) : MOON;
      const len = g.th * AR.lerp(5, 9, dawn);
      const gr = c.createLinearGradient(w.x, w.y, w.x + len * 0.35, w.y + len);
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

    // Darkness with its light holes, then the warm torch light on top.
    const L = (p.lc = p.lc || document.createElement("canvas"));
    if (L.width !== p.ctx.canvas.width) {
      L.width = p.ctx.canvas.width;
      L.height = p.ctx.canvas.height;
    }
    const l = L.getContext("2d");
    l.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
    l.globalCompositeOperation = "source-over";
    l.clearRect(0, 0, p.W, p.H);
    const dark = AR.lerp(0.44, 0.12, dawn);
    l.fillStyle = `rgba(3,5,14,${dark})`;
    l.fillRect(0, 0, p.W, p.H);
    l.globalCompositeOperation = "destination-out";
    const hole = (x, y, r, a) => {
      const gr = l.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${a})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      l.fillStyle = gr;
      l.beginPath();
      l.arc(x, y, r, 0, Math.PI * 2);
      l.fill();
    };
    if (torchA > 0) {
      l.save();
      litPath(l, g, b.lit);
      l.clip();
      l.fillStyle = `rgba(0,0,0,${0.9 * torchA})`;
      l.fillRect(0, 0, p.W, p.H);
      l.restore();
    }
    for (const gd of guards) hole(gd.x, gd.y, S * 1.1, 0.6);
    hole(px, py, S * 1.5, 0.75);
    hole(g.cx(F.exit), g.cy(F.exit), g.tw * 1.6, 0.8);
    if (!b.bat && b.fi < 3) hole(g.cx(F.battery), g.cy(F.battery), g.tw * 1.4, 0.8);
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
    c.drawImage(L, 0, 0, p.W, p.H);
    if (lightsOn > 0) {
      const ex = F.exit % COLS,
        ey = Math.floor(F.exit / COLS);
      for (let r = 2; r < ROWS - 1; r += 4)
        for (let col = 2; col < COLS - 1; col += 4) {
          const t = r * COLS + col,
            d = Math.hypot(col - ex, r - ey),
            a = AR.seg(win, 0.8 + d * 0.07, 1.1 + d * 0.07);
          if (a <= 0) continue;
          const x = g.cx(t),
            y = g.cy(t),
            gr = c.createRadialGradient(x, y, 2, x, y, g.tw * 2.0);
          gr.addColorStop(0, `rgba(255,236,190,${0.4 * a})`);
          gr.addColorStop(1, "rgba(255,236,190,0)");
          c.fillStyle = gr;
          c.fillRect(x - g.tw * 3, y - g.tw * 3, g.tw * 6, g.tw * 6);
        }
    }
    beamGlow(c, g, st, guards, b.lit, torchA);
    beamEdge(c, g, b.lit, torchA);

    // The exit and the battery.
    const open = !!b.bat;
    const openK = win != null ? 1 : open ? AR.seg(T, st.batTick, st.batTick + 20) : 0;
    exitArt(c, g, F.exit, open, openK, clock);
    if (!b.bat && b.fi < 3) {
      const blink = loss != null && loss > 1.6 ? (Math.floor(clock * 2.5) % 2 ? 0.35 : 1) : 1;
      c.save();
      c.globalAlpha = blink;
      batterySprite(
        c,
        g.cx(F.battery),
        g.cy(F.battery),
        Math.min(g.tw, g.th) * 0.62,
        clock,
        loss != null,
      );
      c.restore();
    }

    // Spotted: the guard's "!", a red line to where you were seen, your ghost there, and the run back to the start.
    const since = T - b.lastSeenTick;
    if (b.lastSeenTile >= 0 && since >= 0 && since < 48 && loss == null) {
      const k = since / 48;
      const sx = g.cx(b.lastSeenTile),
        sy = g.cy(b.lastSeenTile);
      let gd = guards[0],
        best = 1e9;
      for (const q of guards) {
        const d = Math.hypot(q.x - sx, q.y - sy);
        if (d < best) {
          best = d;
          gd = q;
        }
      }
      c.save();
      c.strokeStyle = AR.hexA(RED, 0.85 * (1 - k * 0.5));
      c.lineWidth = 2.5;
      c.setLineDash([5, 4]);
      c.beginPath();
      c.moveTo(gd.x, gd.y);
      c.lineTo(sx, sy);
      c.stroke();
      c.strokeStyle = AR.hexA(RED, 0.45);
      c.lineWidth = 2;
      c.setLineDash([3, 5]);
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(g.cx(F.start), g.cy(F.start));
      c.stroke();
      c.setLineDash([]);
      c.restore();
      playerSprite(c, sx, sy, st.dir, S, { alpha: 0.35 * (1 - k) });
      c.save();
      c.strokeStyle = AR.hexA(RED, 0.8 * (1 - k));
      c.lineWidth = 2;
      c.beginPath();
      c.arc(sx, sy, S * (0.6 + k * 0.5), 0, Math.PI * 2);
      c.stroke();
      c.restore();
      // The "!" over the guard who saw you.
      const by = gd.y - S * 0.95 - 4 * Math.sin(Math.min(1, since / 10) * Math.PI);
      c.save();
      c.fillStyle = RED;
      c.beginPath();
      c.arc(gd.x, by, 11, 0, Math.PI * 2);
      c.fill();
      c.restore();
      AR.text(c, "!", gd.x, by + 0.5, 16, { color: "#fff", weight: 900 });
      AR.pop(c, "Spotted", AR.clamp(gd.x, 50, p.W - 50), by - 18, AR.seg(since, 0, 48), {
        size: 15,
        color: "#FF8A8D",
        glow: "rgba(229,72,77,.6)",
        rise: 10,
      });
      // Frozen for three beats at the start: a cold ring round the player.
      c.save();
      c.strokeStyle = "rgba(170,210,255,.7)";
      c.lineWidth = 2;
      c.setLineDash([4, 4]);
      c.beginPath();
      c.arc(px, py, S * 0.75, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // A new floor fades in from the dark (the sprites stay clear on top).
    if (b.fTick < 24 && b.fi > 0 && b.fi < 3 && win == null) {
      c.fillStyle = `rgba(3,5,12,${0.6 * (1 - b.fTick / 24)})`;
      c.fillRect(0, HUD, p.W, g.bottom - HUD);
    }
    // Guards, with a "?" once their torches are off at the end.
    for (const gd of guards) {
      guardSprite(c, gd.x, gd.y, gd.dx, gd.dy, S * 0.95, { torchOff: torchA < 0.5 });
      if (win != null && win > 1.5) {
        const a = AR.seg(win, 1.5, 1.9);
        c.save();
        c.globalAlpha = a;
        c.fillStyle = "rgba(10,12,20,.85)";
        c.beginPath();
        c.arc(gd.x, gd.y - S * 0.95, 10, 0, Math.PI * 2);
        c.fill();
        c.restore();
        AR.text(c, "?", gd.x, gd.y - S * 0.95 + 0.5, 14, {
          color: `rgba(238,242,255,${a})`,
          weight: 900,
        });
      }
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
        const gr = c.createLinearGradient(ex, ey + g.th, ex, ey - g.th * 1.5);
        gr.addColorStop(0, "rgba(242,199,92,0)");
        gr.addColorStop(1, `rgba(242,199,92,${0.6 * a})`);
        c.fillStyle = gr;
        c.fillRect(ex - 4, ey - g.th * 1.5, 8, g.th * 2.5);
        c.restore();
      }
      AR.pop(c, "Unseen ×3", AR.clamp(ex, 70, p.W - 70), ey + g.th * 1.6, AR.seg(win, 1.9, 3.5), {
        size: 18,
      });
    } else {
      playerSprite(c, px, py, st.dir, S, { bat: !!b.bat });
    }

    // Small in-world pops: the battery taken, a new floor.
    if (b.bat && st.batTick >= 0 && T - st.batTick < 50 && win == null)
      AR.pop(c, "Battery", AR.clamp(px, 50, p.W - 50), py - S, AR.seg(T - st.batTick, 0, 50), {
        size: 15,
      });
    if (b.fTick < 40 && b.fi > 0 && b.fi < 3 && win == null)
      AR.pop(
        c,
        "Floor " + (b.fi + 1),
        AR.clamp(px, 50, p.W - 50),
        py - S,
        AR.seg(b.fTick, 0, 40) * 0.8 + 0.1,
        { size: 17 },
      );
    // A thin red pulse round the play area while you are frozen after being seen.
    if (b.lastSeenTile >= 0 && since >= 0 && since < 48 && loss == null) {
      const a = 0.65 * (1 - since / 48);
      c.save();
      c.strokeStyle = AR.hexA(RED, a);
      c.lineWidth = 5;
      c.strokeRect(2.5, HUD + 2.5, p.W - 5, g.bottom - HUD - 5);
      c.restore();
    }
    // Dawn wash on a loss.
    if (dawn > 0) {
      const gr = c.createLinearGradient(0, HUD, 0, g.bottom);
      gr.addColorStop(0, rgb(DAWN, 0.22 * dawn));
      gr.addColorStop(1, rgb(DAWN, 0.04 * dawn));
      c.fillStyle = gr;
      c.fillRect(0, HUD, p.W, g.bottom - HUD);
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
