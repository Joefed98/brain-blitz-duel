/*
 * Labyrinth mockups: a seeded perfect maze, shortest routes, and a top-down hedge or stone renderer with a glowing
 * trail. Mockups only. Cells are numbered row by row; open[c] holds the passages out of c (N 1, E 2, S 4, W 8).
 */
(function () {
  const N = 1, E = 2, S = 4, W = 8;
  const DIRS = [[N, 0, -1, S], [E, 1, 0, W], [S, 0, 1, N], [W, -1, 0, E]];

  /**
   * A random spanning tree grown from the start, Prim's way (many short side turns, a route of a realistic length,
   * like the live game's levels); `wind` > 0 mixes in some backtracker growth for longer corridors.
   */
  function generate(cols, rows, seed, wind = 0.25) {
    const r = AG.rng(seed);
    const open = new Uint8Array(cols * rows);
    const inTree = new Uint8Array(cols * rows);
    const front = [];
    const add = (c) => {
      inTree[c] = 1;
      const x = c % cols, y = (c / cols) | 0;
      for (const [bit, dx, dy, back] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const n = ny * cols + nx;
        if (!inTree[n]) front.push([c, n, bit, back]);
      }
    };
    add(0);
    let last = 0;
    while (front.length) {
      let i;
      if (r() < wind) { // continue from the newest cell when we can
        i = -1;
        for (let k = front.length - 1; k >= Math.max(0, front.length - 4); k--) if (front[k][0] === last) { i = k; break; }
        if (i < 0) i = Math.floor(r() * front.length);
      } else i = Math.floor(r() * front.length);
      const [c, n, bit, back] = front[i];
      front[i] = front[front.length - 1]; front.pop();
      if (inTree[n]) continue;
      open[c] |= bit; open[n] |= back;
      add(n); last = n;
    }
    return { cols, rows, open };
  }

  function neighbours(m, c, blocked) {
    const out = [];
    const x = c % m.cols, y = (c / m.cols) | 0;
    for (const [bit, dx, dy] of DIRS) {
      if (!(m.open[c] & bit)) continue;
      const n = (y + dy) * m.cols + x + dx;
      if (blocked && blocked(c, n)) continue;
      out.push(n);
    }
    return out;
  }

  function bfs(m, a, b, blocked) {
    const prev = new Int32Array(m.cols * m.rows).fill(-1);
    prev[a] = a;
    const q = [a];
    for (let i = 0; i < q.length; i++) {
      const c = q[i];
      if (c === b) break;
      for (const n of neighbours(m, c, blocked)) if (prev[n] < 0) { prev[n] = c; q.push(n); }
    }
    if (prev[b] < 0) return null;
    const path = [b];
    while (path[path.length - 1] !== a) path.push(prev[path[path.length - 1]]);
    return path.reverse();
  }

  function tour(m, stops) {
    let out = [stops[0]];
    for (let i = 1; i < stops.length; i++) out = out.concat(bfs(m, stops[i - 1], stops[i]).slice(1));
    return out;
  }

  /** Open the wall between two adjacent cells. */
  function carve(m, a, b) {
    const ax = a % m.cols, ay = (a / m.cols) | 0, bx = b % m.cols, by = (b / m.cols) | 0;
    for (const [bit, dx, dy, back] of DIRS) if (ax + dx === bx && ay + dy === by) { m.open[a] |= bit; m.open[b] |= back; }
  }

  /* ---------------------------------------------------------------- rendering */
  const LOOKS = {
    hedge: {
      floor: ["#C9B48A", "#A8946C"], speck: ["rgba(90,70,40,0.35)", "rgba(255,246,220,0.35)"],
      shadow: "rgba(20,30,10,0.55)", body: "#1F5A2A", mid: "#2E7A36", top: "#4FA048", leaf: ["#5DB353", "#2A6B30", "#7CC765", "#18471F"],
      light: "rgba(255,226,160,0.30)",
    },
    stone: {
      floor: ["#3A3F52", "#2A2E3E"], speck: ["rgba(0,0,0,0.30)", "rgba(200,210,240,0.12)"],
      shadow: "rgba(0,0,0,0.6)", body: "#5C6276", mid: "#7A8196", top: "#A7AEC2", leaf: null,
      light: "rgba(160,200,255,0.18)",
    },
  };

  /** Walls as segments in cell units: [x1, y1, x2, y2]. */
  function walls(m, exitCell, exitSide) {
    const segs = [];
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      const c = y * m.cols + x;
      if (!(m.open[c] & E) && !(c === exitCell && exitSide === "E")) segs.push([x + 1, y, x + 1, y + 1]);
      if (!(m.open[c] & S) && !(c === exitCell && exitSide === "S")) segs.push([x, y + 1, x + 1, y + 1]);
      if (x === 0) segs.push([0, y, 0, y + 1]);
      if (y === 0) segs.push([x, 0, x + 1, 0]);
    }
    return segs;
  }

  /**
   * Paint the static maze (floor, walls, start pad, exit arch) to a canvas context sized w × h CSS px.
   * opts: look, cell, ox, oy, start, exit, exitSide ("E" | "S"), seed
   */
  function paintStatic(ctx, m, o) {
    const L = LOOKS[o.look];
    const cs = o.cell, t = Math.max(3, cs * 0.34);
    const W2 = m.cols * cs, H2 = m.rows * cs;
    const r = AG.rng(o.seed || 7);
    ctx.save();
    ctx.translate(o.ox, o.oy);
    // floor with grain
    const fg = ctx.createLinearGradient(0, 0, W2, H2);
    fg.addColorStop(0, L.floor[0]); fg.addColorStop(1, L.floor[1]);
    ctx.fillStyle = fg;
    AG.rrect(ctx, -t / 2, -t / 2, W2 + t, H2 + t, Math.max(4, t));
    ctx.fill();
    const specks = Math.round((W2 * H2) / 9);
    for (let i = 0; i < specks; i++) {
      ctx.fillStyle = L.speck[i % 2];
      const s = 0.5 + r() * 1.2;
      ctx.fillRect(r() * W2, r() * H2, s, s);
    }
    if (o.look === "stone") {
      ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1;
      for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
        if (r() < 0.5) ctx.strokeRect(x * cs + 2, y * cs + 2, cs - 4, cs - 4);
      }
    }
    // exit glow spilling onto the floor
    const ex = (o.exit % m.cols + 0.5) * cs, ey = (((o.exit / m.cols) | 0) + 0.5) * cs;
    AG.glow(ctx, ex + (o.exitSide === "E" ? cs * 0.6 : 0), ey + (o.exitSide === "S" ? cs * 0.6 : 0), cs * 3.2, "rgba(255,214,120,0.8)", 0.9);
    // walls, in passes so each layer sits over the one below everywhere
    const segs = walls(m, o.exit, o.exitSide);
    const pass = (dx, dy, grow, style) => {
      ctx.fillStyle = style;
      for (const [x1, y1, x2, y2] of segs) {
        const x = Math.min(x1, x2) * cs - t / 2 - grow + dx, y = Math.min(y1, y2) * cs - t / 2 - grow + dy;
        const w = Math.abs(x2 - x1) * cs + t + grow * 2, h = Math.abs(y2 - y1) * cs + t + grow * 2;
        AG.rrect(ctx, x, y, w, h, Math.min(t / 2 + grow, w / 2, h / 2));
        ctx.fill();
      }
    };
    ctx.save(); ctx.filter = `blur(${Math.max(1, t * 0.35)}px)`;
    pass(t * 0.45, t * 0.6, t * 0.1, L.shadow);
    ctx.restore();
    pass(0, 0, 0, L.body);
    pass(-t * 0.08, -t * 0.12, -t * 0.12, L.mid);
    pass(-t * 0.16, -t * 0.22, -t * 0.32, L.top);
    if (L.leaf) {
      for (const [x1, y1, x2, y2] of segs) {
        const len = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * cs + t;
        const n = Math.max(3, Math.round(len / 3.2));
        for (let i = 0; i < n; i++) {
          const f = (i + r()) / n;
          const px = Math.min(x1, x2) * cs - t / 2 + (x2 !== x1 ? f * len : t * r());
          const py = Math.min(y1, y2) * cs - t / 2 + (y2 !== y1 ? f * len : t * r());
          ctx.fillStyle = L.leaf[(r() * 4) | 0];
          ctx.beginPath(); ctx.arc(px, py, Math.max(0.6, t * (0.1 + r() * 0.12)), 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      // stone: block joints across each run
      ctx.strokeStyle = "rgba(20,22,32,0.55)"; ctx.lineWidth = 1;
      for (const [x1, y1, x2, y2] of segs) {
        if (x1 === x2) { const y = (y1 + 0.5) * cs; ctx.beginPath(); ctx.moveTo(x1 * cs - t / 2, y); ctx.lineTo(x1 * cs + t / 2, y); ctx.stroke(); }
        else { const x = (x1 + 0.5) * cs; ctx.beginPath(); ctx.moveTo(x, y1 * cs - t / 2); ctx.lineTo(x, y1 * cs + t / 2); ctx.stroke(); }
      }
    }
    // start pad
    const sx = (o.start % m.cols + 0.5) * cs, sy = (((o.start / m.cols) | 0) + 0.5) * cs;
    ctx.fillStyle = "rgba(34,228,255,0.18)"; ctx.beginPath(); ctx.arc(sx, sy, cs * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(34,228,255,0.85)"; ctx.lineWidth = Math.max(1.5, cs * 0.08);
    ctx.beginPath(); ctx.arc(sx, sy, cs * 0.32, 0, Math.PI * 2); ctx.stroke();
    // exit arch: two lit posts either side of the gap
    const px = o.exitSide === "E" ? [[(o.exit % m.cols + 1) * cs, ey - cs / 2], [(o.exit % m.cols + 1) * cs, ey + cs / 2]]
      : [[ex - cs / 2, (((o.exit / m.cols) | 0) + 1) * cs], [ex + cs / 2, (((o.exit / m.cols) | 0) + 1) * cs]];
    px.forEach(([x, y]) => {
      ctx.fillStyle = "#3A2A18"; ctx.beginPath(); ctx.arc(x, y, t * 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFE7A3"; ctx.beginPath(); ctx.arc(x, y, t * 0.42, 0, Math.PI * 2); ctx.fill();
      AG.glow(ctx, x, y, cs * 1.3, "rgba(255,214,120,0.9)", 0.8);
    });
    // warm light from the top left, cool corner
    const lg = ctx.createRadialGradient(W2 * 0.2, H2 * 0.1, 0, W2 * 0.2, H2 * 0.1, Math.max(W2, H2) * 1.1);
    lg.addColorStop(0, L.light); lg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = lg; ctx.fillRect(-t, -t, W2 + 2 * t, H2 + 2 * t);
    ctx.globalCompositeOperation = "source-over";
    const vg = ctx.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * 0.35, W2 / 2, H2 / 2, Math.max(W2, H2) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.38)");
    ctx.fillStyle = vg; ctx.fillRect(-t, -t, W2 + 2 * t, H2 + 2 * t);
    ctx.restore();
  }

  const centre = (m, cs, c) => [(c % m.cols + 0.5) * cs, (((c / m.cols) | 0) + 0.5) * cs];

  /** A glowing trail through cells. tone: "gold" (yours), "cyan" (the best route), "dim" (yours under the best). */
  function trail(ctx, m, o, cells, tone = "gold", lit = null) {
    if (!cells || cells.length < 1) return;
    const cs = o.cell;
    ctx.save();
    ctx.translate(o.ox, o.oy);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const path = () => { ctx.beginPath(); cells.forEach((c, i) => { const [x, y] = centre(m, cs, c); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); };
    const col = tone === "cyan" ? "34,228,255" : tone === "dim" ? "226,192,122" : "255,214,120";
    const a = tone === "dim" ? 0.6 : 1;
    path(); ctx.strokeStyle = `rgba(${col},${0.22 * a})`; ctx.lineWidth = cs * 0.55; ctx.stroke();
    ctx.shadowColor = `rgba(${col},${a})`; ctx.shadowBlur = cs * 0.5;
    path(); ctx.strokeStyle = `rgba(${col},${0.95 * a})`; ctx.lineWidth = Math.max(2, cs * 0.24);
    if (tone === "cyan") ctx.setLineDash([cs * 0.6, cs * 0.35]);
    ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;
    path(); ctx.strokeStyle = `rgba(255,252,240,${0.9 * a})`; ctx.lineWidth = Math.max(1, cs * 0.1); ctx.stroke();
    if (lit != null) {
      // a pulse of light running start → exit (the win): the cells up to `lit` burn white-gold
      const n = Math.max(1, Math.floor(lit * cells.length));
      ctx.beginPath(); cells.slice(0, n).forEach((c, i) => { const [x, y] = centre(m, cs, c); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.shadowColor = "rgba(255,226,150,1)"; ctx.shadowBlur = cs * 0.9;
      ctx.strokeStyle = "rgba(255,240,190,1)"; ctx.lineWidth = Math.max(2.5, cs * 0.3); ctx.stroke();
      const [hx, hy] = centre(m, cs, cells[n - 1]);
      AG.glow(ctx, hx, hy, cs * 2.4, "rgba(255,230,160,1)", 1);
    }
    if (tone !== "cyan") {
      const [hx, hy] = centre(m, cs, cells[cells.length - 1]);
      ctx.fillStyle = "#FFF8E6"; ctx.shadowColor = "rgba(255,214,120,1)"; ctx.shadowBlur = cs;
      ctx.beginPath(); ctx.arc(hx, hy, Math.max(3, cs * 0.26), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function key(ctx, m, o, c, taken) {
    const cs = o.cell; const [x, y] = centre(m, cs, c);
    ctx.save(); ctx.translate(o.ox + x, o.oy + y);
    const s = cs * 0.42;
    if (!taken) AG.glow(ctx, 0, 0, cs * 1.2, "rgba(255,214,120,0.9)", 0.8);
    ctx.globalAlpha = taken ? 0.3 : 1;
    ctx.translate(-s * 0.35, 0); ctx.strokeStyle = "#FFE08A"; ctx.lineWidth = Math.max(1.8, s * 0.38); ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 3;
    ctx.beginPath(); ctx.arc(-s * 0.5, 0, s * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 1.2, 0); ctx.lineTo(s * 1.2, s * 0.5); ctx.moveTo(s * 0.8, 0); ctx.lineTo(s * 0.8, s * 0.4); ctx.stroke();
    ctx.restore();
  }

  window.MAZE = { generate, bfs, tour, carve, neighbours, paintStatic, trail, key, centre, LOOKS, N, E, S, W };
})();
