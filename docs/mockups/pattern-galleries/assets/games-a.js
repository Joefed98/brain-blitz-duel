/* Pattern galleries: Gridlock, Tessellate, Pipeline, Chroma Lines. Mockups only: boards are illustrative,
   not proved by the games' solvers. */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES } = window.PG;

  function wrap(api, w, h) {
    const d = H("div", "");
    d.style.width = w + "px"; d.style.height = h + "px"; d.style.position = "relative";
    d.append(api.root);
    return d;
  }
  const at = (x, y) => `translate(${x} ${y})`;

  /* ============================================================== GRIDLOCK */
  const PAINTS = [
    ["#ff8a8a", "#d7263d", "#6e0b19"], ["#8cc8ff", "#2f7de1", "#10306a"], ["#8ff3e4", "#14b3a2", "#08524c"],
    ["#b6f39b", "#43ad47", "#1a531e"], ["#dcb6ff", "#8a4fe0", "#3a1a72"], ["#ffd09a", "#ee7b16", "#6e3405"],
    ["#ffffff", "#d5dbe7", "#7f889c"], ["#7d8598", "#2c3242", "#0b0e15"],
  ];
  const GL = {
    easy: { cols: 6, rows: 6, exit: 2, gold: [1, 2], par: 6, moves: 3, time: 58,
      cars: [[3, 1, 3, "v"], [5, 0, 3, "v"], [0, 0, 2, "h"], [0, 4, 3, "h"], [4, 4, 2, "v"], [1, 5, 2, "h"]] },
    normal: { cols: 7, rows: 7, exit: 3, gold: [0, 3], par: 14, moves: 8, time: 51,
      cars: [[2, 2, 2, "v"], [4, 3, 3, "v"], [0, 0, 3, "h"], [6, 0, 2, "v"], [0, 4, 2, "v"], [1, 6, 3, "h"], [2, 5, 2, "h"],
        [6, 3, 3, "v"], [3, 0, 2, "h"], [1, 4, 3, "h"], [4, 1, 2, "h"], [4, 6, 2, "h"]] },
    hard: { cols: 7, rows: 8, exit: 3, gold: [0, 3], par: 28, moves: 15, time: 44,
      cars: [[2, 2, 3, "v"], [3, 0, 2, "h"], [4, 3, 2, "v"], [6, 2, 3, "v"], [0, 0, 3, "v"], [1, 1, 2, "h"], [3, 5, 3, "h"],
        [0, 5, 2, "v"], [1, 6, 3, "h"], [5, 0, 2, "v"], [3, 1, 2, "v"], [4, 6, 3, "h"], [0, 4, 2, "h"], [0, 7, 3, "h"],
        [5, 7, 2, "h"], [3, 7, 2, "h"]] },
    expert: { cols: 7, rows: 9, exit: 4, gold: [0, 4], par: 44, moves: 21, time: 38,
      cars: [[2, 3, 3, "v"], [3, 1, 2, "h"], [4, 4, 2, "v"], [6, 3, 3, "v"], [0, 1, 3, "v"], [1, 2, 2, "h"], [3, 6, 3, "h"],
        [0, 6, 2, "v"], [1, 7, 3, "h"], [5, 1, 2, "v"], [3, 2, 2, "v"], [4, 7, 3, "h"], [0, 5, 2, "h"], [0, 0, 3, "h"],
        [3, 0, 3, "h"], [6, 0, 2, "v"], [0, 8, 2, "h"], [2, 8, 3, "h"], [5, 8, 2, "h"]] },
  };
  // The finish: Hard's lot, the gold car at the gate, the two cars that stood in its row moved up out of it.
  GL.win = { ...GL.hard, gold: [5, 3], moves: 28, time: 12,
    cars: GL.hard.cars.map((c) => (c[0] === 4 && c[1] === 3 ? [4, 1, 2, "v"] : c[0] === 6 && c[1] === 2 ? [6, 0, 3, "v"] : c)) };
  GL.loss = { ...GL.hard, moves: 34, time: 0 };

  function occupancy(d) {
    const grid = new Map();
    const put = (x, y, who) => {
      if (x < 0 || y < 0 || x >= d.cols || y >= d.rows) console.warn("gridlock: car off the lot", who, x, y);
      const k = x + "," + y;
      if (grid.has(k)) console.warn("gridlock: overlap at", k, who, grid.get(k));
      grid.set(k, who);
    };
    put(d.gold[0], d.gold[1], "gold"); put(d.gold[0] + 1, d.gold[1], "gold");
    d.cars.forEach((c, i) => { for (let k = 0; k < c[2]; k++) put(c[0] + (c[3] === "h" ? k : 0), c[1] + (c[3] === "v" ? k : 0), i); });
    return grid;
  }

  function drawCar(api, cell, x, y, len, dir, paintId, opts = {}) {
    const w = dir === "h" ? len * cell : cell, h = dir === "h" ? cell : len * cell, p = cell * 0.08;
    const bw = w - 2 * p, bh = h - 2 * p;
    const outer = S("g", { transform: at(x * cell, y * cell) });
    const g = S("g");
    outer.append(g);
    if (opts.gold) {
      g.append(S("ellipse", { cx: w / 2, cy: h / 2 + cell * 0.05, rx: w * 0.6, ry: h * 0.62, fill: "#F3C65A", opacity: 0.38, filter: api.ref("bigblur") }));
    }
    const body = S("rect", { x: p, y: p, width: bw, height: bh, rx: cell * 0.2, fill: api.ref(paintId), filter: api.ref("car") });
    g.append(body);
    if (opts.gold) body.setAttribute("stroke", "#FFF1C4"), body.setAttribute("stroke-width", 1.2);
    // A bonnet crease and the cabin's glass, lit from above.
    const cab = dir === "h"
      ? { x: p + bw * 0.34, y: p + cell * 0.15, width: bw * 0.36, height: bh - cell * 0.3 }
      : { x: p + cell * 0.15, y: p + bh * 0.3, width: bw - cell * 0.3, height: bh * 0.36 };
    g.append(S("rect", { ...cab, rx: cell * 0.1, fill: api.ref("glass") }));
    g.append(S("rect", { x: cab.x + 2, y: cab.y + 2, width: dir === "h" ? cab.width * 0.3 : cab.width - 4, height: dir === "h" ? cab.height - 4 : cab.height * 0.28,
      rx: cell * 0.06, fill: "#ffffff", opacity: 0.22 }));
    // The specular line along the roof edge.
    g.append(S("rect", { x: p + cell * 0.14, y: p + cell * 0.05, width: bw - cell * 0.28, height: cell * 0.06, rx: cell * 0.03, fill: "#fff", opacity: opts.gold ? 0.75 : 0.38 }));
    // Head and tail lights.
    if (dir === "h") {
      for (const yy of [p + cell * 0.2, h - p - cell * 0.28]) {
        g.append(S("rect", { x: w - p - cell * 0.1, y: yy, width: cell * 0.07, height: cell * 0.08, rx: 2, fill: "#FFF6CF" }));
        g.append(S("rect", { x: p + cell * 0.03, y: yy, width: cell * 0.06, height: cell * 0.08, rx: 2, fill: "#ff4d5e" }));
      }
    } else {
      for (const xx of [p + cell * 0.2, w - p - cell * 0.28]) {
        g.append(S("rect", { x: xx, y: h - p - cell * 0.1, width: cell * 0.08, height: cell * 0.07, rx: 2, fill: "#FFF6CF" }));
        g.append(S("rect", { x: xx, y: p + cell * 0.03, width: cell * 0.08, height: cell * 0.06, rx: 2, fill: "#ff4d5e" }));
      }
    }
    if (opts.gold) {
      // A moving sheen across the gold body (clipped to it), so it reads as polished metal, not yellow paint.
      const clip = S("clipPath", { id: `${api.id}-goldclip` }, S("rect", { x: p, y: p, width: bw, height: bh, rx: cell * 0.2 }));
      api.def(clip);
      const sh = S("rect", { x: 0, y: -cell * 0.2, width: cell * 0.5, height: h + cell * 0.4, fill: api.ref("sheen"), class: "svgfx" });
      sh.style.animation = "sheen 3.2s ease-in-out infinite";
      g.append(S("g", { "clip-path": `url(#${api.id}-goldclip)` }, sh));
      // A small gold crest on the bonnet: the car is the one you free.
      g.append(S("path", { d: `M ${w - p - cell * 0.42} ${h / 2} l ${cell * 0.12} ${-cell * 0.12} l ${cell * 0.12} ${cell * 0.12} l ${-cell * 0.12} ${cell * 0.12} z`,
        fill: "#FFF7DA", stroke: "#8E611A", "stroke-width": 1 }));
    }
    return { outer, g, w, h };
  }

  function glBoard(d, cell, state) {
    const rim = 14, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("kerb", [[0, "#7a8292"], [0.5, "#4a5160"], [1, "#2a2f3a"]]);
    api.lin("asph", [[0, "#30353f"], [1, "#1b1f27"]]);
    api.lin("glass", [[0, "#a9dcff"], [0.35, "#3b6d99"], [1, "#0b1a2e"]]);
    api.lin("sheen", [[0, "#fff", 0], [0.5, "#fff", 0.85], [1, "#fff", 0]], 0, 0, 1, 0);
    api.lin("gold", [[0, "#FFF8DC"], [0.22, "#F7D774"], [0.5, "#C8962E"], [0.68, "#FFE7A3"], [1, "#8A5C17"]]);
    PAINTS.forEach((p, i) => api.lin("p" + i, [[0, p[0]], [0.45, p[1]], [1, p[2]]]));
    api.shadow("car", cell * 0.07, cell * 0.05, 0.6);
    api.blur("bigblur", cell * 0.25);
    api.glow("redglow", 3, 1.4);
    const root = api.root;
    root.append(S("rect", { x: 0, y: 0, width: W + rim * 2, height: Hh + rim * 2, rx: 18, fill: api.ref("kerb") }));
    root.append(S("rect", { x: 1, y: 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 17, fill: "none", stroke: "#fff", "stroke-opacity": 0.14 }));
    const lot = S("g", { transform: at(rim, rim) });
    root.append(lot);
    lot.append(S("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6, fill: api.ref("asph") }));
    const r = rng(d.cols * 31 + d.rows);
    for (let i = 0; i < d.cols * d.rows * 3; i++) lot.append(S("circle", { cx: r() * W, cy: r() * Hh, r: 0.5 + r() * 0.9, fill: "#fff", opacity: 0.04 + r() * 0.05 }));
    for (let x = 1; x < d.cols; x++) lot.append(S("line", { x1: x * cell, y1: 4, x2: x * cell, y2: Hh - 4, stroke: "#fff", "stroke-opacity": 0.07, "stroke-dasharray": "6 6" }));
    for (let y = 1; y < d.rows; y++) lot.append(S("line", { x1: 4, y1: y * cell, x2: W - 4, y2: y * cell, stroke: "#fff", "stroke-opacity": 0.07, "stroke-dasharray": "6 6" }));
    // The gate: a gap in the kerb on the right of the gold car's row, gold chevrons painted on it.
    const gy = rim + d.exit * cell;
    root.append(S("rect", { x: rim + W - 2, y: gy + 3, width: rim + 6, height: cell - 6, fill: api.ref("asph") }));
    for (let k = 0; k < 2; k++) {
      root.append(S("path", { d: `M ${rim + W + 2 + k * 6} ${gy + cell * 0.36} l 5 ${cell * 0.14} l -5 ${cell * 0.14}`, fill: "none", stroke: "#E2C07A", "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0.85 }));
    }
    const gate = [S("circle", { cx: rim + W + rim / 2, cy: gy + 4, r: 2.6, fill: "#16C35B" }), S("circle", { cx: rim + W + rim / 2, cy: gy + cell - 4, r: 2.6, fill: "#16C35B" })];
    gate.forEach((c) => { c.style.opacity = state === "win" ? 1 : 0.25; if (state === "win") c.style.animation = "gl-gate 4s infinite"; root.append(c); });

    occupancy(d);
    const ahead = new Set();
    d.cars.forEach((c, i) => {
      for (let k = 0; k < c[2]; k++) {
        const x = c[0] + (c[3] === "h" ? k : 0), y = c[1] + (c[3] === "v" ? k : 0);
        if (y === d.exit && x > d.gold[0] + 1) ahead.add(i);
      }
    });
    d.cars.forEach((c, i) => {
      const car = drawCar(api, cell, c[0], c[1], c[2], c[3], "p" + ((i * 3 + c[2]) % PAINTS.length));
      if (state === "loss" && !ahead.has(i)) car.outer.setAttribute("opacity", 0.5);
      lot.append(car.outer);
    });
    if (state === "loss") {
      d.cars.forEach((c, i) => {
        if (!ahead.has(i)) return;
        const w = c[3] === "h" ? c[2] * cell : cell, h = c[3] === "h" ? cell : c[2] * cell;
        const o = S("rect", { x: c[0] * cell + 1, y: c[1] * cell + 1, width: w - 2, height: h - 2, rx: cell * 0.22, fill: "none", stroke: "#FF3B5C", "stroke-width": 3, filter: api.ref("redglow") });
        o.style.animation = "pulse 1.2s ease-in-out infinite";
        lot.append(o);
        lot.append(S("circle", { cx: c[0] * cell + w - 8, cy: c[1] * cell + 8, r: 7, fill: "#FF3B5C" }));
        lot.append(S("text", { x: c[0] * cell + w - 8, y: c[1] * cell + 12, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff", "font-family": "Archivo" }, "×"));
      });
    }
    const gold = drawCar(api, cell, d.gold[0], d.gold[1], 2, "h", "gold", { gold: true });
    lot.append(gold.outer);
    if (state === "win") {
      const dx = (d.cols - d.gold[0]) * cell + rim + cell * 1.2;
      gold.g.style.setProperty("--dx", dx + "px");
      gold.g.style.animation = "gl-drive 4s cubic-bezier(.55,0,.35,1) infinite";
      for (let k = 0; k < 3; k++) {
        const l = S("line", { x1: -cell * (0.3 + k * 0.25), y1: cell * (0.3 + k * 0.2), x2: -cell * (0.05 + k * 0.2), y2: cell * (0.3 + k * 0.2), stroke: "#FFE7A3", "stroke-width": 2, "stroke-linecap": "round" });
        l.style.animation = "gl-lines 4s infinite";
        gold.g.append(l);
      }
    }
    return { el: wrap(api, W + rim * 2, Hh + rim * 2), rim };
  }

  GAMES.gridlock = {
    name: "Gridlock", endLevel: "hard",
    build(level, state) {
      const d = state === "win" ? GL.win : state === "loss" ? GL.loss : GL[level];
      return {
        cols: d.cols, rows: d.rows, rim: 14, dockH: 84, moves: d.moves, par: d.par, time: d.time, total: 60,
        board: (cell) => glBoard(d, cell, state).el,
        dock: (dock) => buttons(dock, ["↶ Undo", "Reset"]),
        juice: state === "win" ? { kind: "win", text: "Out!", x: (c, b) => parseFloat(b.style.width) - 30, y: () => 14 + d.exit * 0 - 10 }
          : state === "loss" ? { kind: "loss", text: "Time · 3 in the way", still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 } : null,
      };
    },
  };

  /* ============================================================== TESSELLATE */
  const ACRYLIC = [["#ffb3c1", "#f0476b", "#8f1634"], ["#9fe0ff", "#2aa6e6", "#0d4f7a"], ["#c8f7a6", "#5cc93c", "#245e14"],
    ["#ffe39a", "#f2b52a", "#8a5c08"], ["#dbc4ff", "#9563f2", "#432083"], ["#a6fff0", "#1fcfb7", "#0a5f55"], ["#ffc9a3", "#f07a35", "#7a330c"], ["#f6b8ff", "#cc4fe0", "#64126f"]];

  function tessellate(cols, rows, seed, blocks) {
    const r = rng(seed);
    const blocked = new Set();
    while (blocked.size < blocks) blocked.add(Math.floor(r() * rows) * cols + Math.floor(r() * cols));
    const owner = new Array(cols * rows).fill(-1);
    const pieces = [];
    const nb = (i) => { const x = i % cols, y = (i / cols) | 0; return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows).map(([a, b]) => b * cols + a); };
    for (const start of shuffle([...Array(cols * rows).keys()], r)) {
      if (blocked.has(start) || owner[start] >= 0) continue;
      const id = pieces.length, target = 3 + Math.floor(r() * 3), cells = [start];
      owner[start] = id;
      while (cells.length < target) {
        const opts = cells.flatMap(nb).filter((i) => owner[i] < 0 && !blocked.has(i));
        if (!opts.length) break;
        const pick = opts[Math.floor(r() * opts.length)];
        owner[pick] = id; cells.push(pick);
      }
      pieces.push(cells);
    }
    // Merge any piece under 3 squares into a neighbour.
    for (let id = 0; id < pieces.length; id++) {
      const p = pieces[id];
      if (!p.length || p.length >= 3) continue;
      const near = p.flatMap(nb).map((i) => owner[i]).filter((o) => o >= 0 && o !== id);
      if (!near.length) continue;
      const to = near.sort((a, b) => pieces[a].length - pieces[b].length)[0];
      for (const i of p) owner[i] = to;
      pieces[to].push(...p); pieces[id] = [];
    }
    // A piece still under 3 squares (walled in by studs) becomes studs too.
    for (const p of pieces) if (p.length && p.length < 3) { for (const i of p) blocked.add(i); p.length = 0; }
    const list = pieces.filter((p) => p.length);
    // Colours: each piece differs from every piece it touches.
    const own = new Map();
    list.forEach((p, id) => p.forEach((i) => own.set(i, id)));
    const colour = [];
    list.forEach((p, id) => {
      const near = new Set(p.flatMap(nb).map((i) => own.get(i)).filter((o) => o !== undefined && o !== id && colour[o] !== undefined).map((o) => colour[o]));
      let c = (id * 3) % ACRYLIC.length;
      while (near.has(c)) c = (c + 1) % ACRYLIC.length;
      colour[id] = c;
    });
    return { cols, rows, blocked, pieces: list, colour };
  }
  const TS_LEVELS = {
    easy: { ...tessellate(5, 5, 11, 2), par: 6, moves: 3, time: 64, placed: 0.55 },
    normal: { ...tessellate(6, 6, 23, 3), par: 9, moves: 5, time: 55, placed: 0.55 },
    hard: { ...tessellate(7, 7, 37, 4), par: 12, moves: 7, time: 47, placed: 0.6 },
    expert: { ...tessellate(7, 8, 41, 5), par: 15, moves: 9, time: 41, placed: 0.6 },
  };

  function pieceOutline(cells, cols, cell) {
    // The union's boundary as edges, so a piece is one block with a lit top and a shaded foot.
    const set = new Set(cells), top = [], bottom = [], sides = [];
    for (const i of cells) {
      const x = (i % cols) * cell, y = ((i / cols) | 0) * cell, cx = i % cols, cy = (i / cols) | 0;
      if (!set.has(i - cols) || cy === 0) top.push(`M ${x} ${y} h ${cell}`);
      if (!set.has(i + cols)) bottom.push(`M ${x} ${y + cell} h ${cell}`);
      if (cx === 0 || !set.has(i - 1)) sides.push(`M ${x} ${y} v ${cell}`);
      if (cx === cols - 1 || !set.has(i + 1)) sides.push(`M ${x + cell} ${y} v ${cell}`);
    }
    return { top: top.join(" "), bottom: bottom.join(" "), all: [...top, ...bottom, ...sides].join(" ") };
  }

  function drawPiece(api, cells, cols, cell, colourIdx, inset = 2.5) {
    const c = ACRYLIC[colourIdx % ACRYLIC.length];
    const xs = cells.map((i) => i % cols), ys = cells.map((i) => (i / cols) | 0);
    const gid = `pc${colourIdx}`;
    if (!api.defs.querySelector(`#${api.id}-${gid}`)) api.lin(gid, [[0, c[0]], [0.5, c[1]], [1, c[2]]], 0, 0, 0.35, 1);
    const g = S("g", { filter: api.ref("piece") });
    const body = S("g");
    for (const i of cells) body.append(S("rect", { x: (i % cols) * cell, y: ((i / cols) | 0) * cell, width: cell + 0.6, height: cell + 0.6, fill: api.ref(gid) }));
    g.append(body);
    const o = pieceOutline(cells, cols, cell);
    // Faint seams inside the piece.
    for (const i of cells) g.append(S("rect", { x: (i % cols) * cell + cell * 0.18, y: ((i / cols) | 0) * cell + cell * 0.16, width: cell * 0.64, height: cell * 0.12, rx: cell * 0.06, fill: "#fff", opacity: 0.22 }));
    g.append(S("path", { d: o.all, stroke: c[2], "stroke-width": inset * 2, fill: "none", "stroke-linecap": "square" }));
    g.append(S("path", { d: o.top, stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 2, fill: "none", transform: at(0, inset + 1) }));
    g.append(S("path", { d: o.bottom, stroke: "#000", "stroke-opacity": 0.35, "stroke-width": 3, fill: "none", transform: at(0, -inset - 1.5) }));
    const bb = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
    return { g, bb };
  }

  function tsBoard(d, cell, state) {
    const rim = 10, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("tray", [[0, "#3a2b52"], [1, "#17122a"]]);
    api.lin("frame", [[0, "#8c7aa8"], [0.5, "#4b3d66"], [1, "#221a35"]]);
    api.lin("socket", [[0, "#0c0a16"], [1, "#1d1830"]]);
    api.lin("stone", [[0, "#8d93a3"], [1, "#3d4352"]]);
    api.lin("band", [[0, "#fff", 0], [0.5, "#fff", 0.75], [1, "#fff", 0]], 0, 0, 1, 0);
    api.shadow("piece", cell * 0.06, cell * 0.05, 0.55);
    api.shadow("lift", cell * 0.25, cell * 0.14, 0.6);
    api.inner("sunk", 2, 2, 0.8);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 16, fill: api.ref("frame") }));
    root.append(S("rect", { x: 1, y: 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 15, fill: "none", stroke: "#fff", "stroke-opacity": 0.2 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: Hh, rx: 6, fill: api.ref("tray") }));
    const n = d.pieces.length;
    const placedN = state === "win" ? n : Math.round(n * d.placed);
    const order = shuffle([...Array(n).keys()], rng(n * 7));
    const placed = new Set(order.slice(0, placedN));
    const empty = [];
    for (let i = 0; i < d.cols * d.rows; i++) {
      const x = (i % d.cols) * cell, y = ((i / d.cols) | 0) * cell;
      if (d.blocked.has(i)) {
        b.append(S("rect", { x: x + 3, y: y + 3, width: cell - 6, height: cell - 6, rx: 8, fill: api.ref("stone"), filter: api.ref("piece") }));
        b.append(S("circle", { cx: x + cell / 2, cy: y + cell / 2, r: cell * 0.12, fill: "#2b303c", opacity: 0.8 }));
        continue;
      }
      b.append(S("rect", { x: x + 3, y: y + 3, width: cell - 6, height: cell - 6, rx: 6, fill: api.ref("socket"), filter: api.ref("sunk") }));
    }
    d.pieces.forEach((cells, id) => {
      if (!placed.has(id)) { empty.push(...cells); return; }
      const p = drawPiece(api, cells, d.cols, cell, d.colour[id]);
      if (state === "win") {
        p.g.classList.add("svgfx");
        p.g.style.animation = `ts-lock 4s ease-out infinite`;
        p.g.style.animationDelay = `${(p.bb.x + p.bb.y) * 0.03}s`;
      }
      b.append(p.g);
    });
    if (state === "win") {
      const clip = S("clipPath", { id: `${api.id}-bclip` }, S("rect", { width: W, height: Hh, rx: 6 }));
      api.def(clip);
      const band = S("rect", { x: 0, y: -Hh * 0.3, width: W * 0.35, height: Hh * 1.6, fill: api.ref("band"), transform: "rotate(18)", class: "svgfx" });
      const bandG = S("g", { "clip-path": `url(#${api.id}-bclip)`, style: "mix-blend-mode: screen" });
      const mover = S("g");
      mover.style.animation = "ts-sweep 4s ease-in-out infinite";
      mover.style.transformBox = "view-box";
      mover.append(band); bandG.append(mover); b.append(bandG);
    }
    if (state === "loss") {
      for (const i of empty) {
        const x = (i % d.cols) * cell, y = ((i / d.cols) | 0) * cell;
        const r = S("rect", { x: x + 4, y: y + 4, width: cell - 8, height: cell - 8, rx: 6, fill: "#FF3B5C", "fill-opacity": 0.14, stroke: "#FF5A6E", "stroke-width": 2.5 });
        r.style.animation = "pulse 1.2s ease-in-out infinite";
        b.append(r);
      }
    } else if (state !== "win") {
      // One piece lifted above the board under the finger: a deeper shadow, a little larger.
      const lift = d.pieces.findIndex((_, id) => !placed.has(id));
      if (lift >= 0) {
        const p = drawPiece(api, d.pieces[lift], d.cols, cell, d.colour[lift]);
        p.g.setAttribute("filter", api.ref("lift"));
        const g = S("g", { transform: `translate(0 ${-cell * 0.42})`, opacity: 0.96 });
        g.append(p.g);
        b.append(g);
        // Its landing shadow: the cells it would cover.
        for (const i of d.pieces[lift]) b.append(S("rect", { x: (i % d.cols) * cell + 5, y: ((i / d.cols) | 0) * cell + 5, width: cell - 10, height: cell - 10, rx: 5, fill: "none", stroke: "#fff", "stroke-opacity": 0.35, "stroke-dasharray": "4 4" }));
      }
    }
    return { el: wrap(api, W + rim * 2, Hh + rim * 2), placed, empty };
  }

  function tsTray(dock, d, state, cell) {
    const n = d.pieces.length;
    const placedN = state === "win" ? n : Math.round(n * d.placed);
    const order = shuffle([...Array(n).keys()], rng(n * 7));
    const left = order.slice(placedN).filter((id, k) => state === "loss" || k > 0 || state === "win");
    const maxSpan = Math.max(...left.map((id) => { const cs = d.pieces[id]; const xs = cs.map((i) => i % d.cols), ys = cs.map((i) => (i / d.cols) | 0); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 1; }), 1);
    const trayCell = Math.min(18, Math.floor(56 / maxSpan));
    const wrapEl = H("div", "");
    wrapEl.style.cssText = "height:66px;display:flex;align-items:center;justify-content:center;gap:14px;background:var(--jz-surface);border:1px solid var(--jz-line);border-radius:12px;box-shadow:var(--jz-well-shadow)";
    if (!left.length) wrapEl.innerHTML = `<span class="hint">Tray empty</span>`;
    for (const id of left) {
      const cells = d.pieces[id];
      const xs = cells.map((i) => i % d.cols), ys = cells.map((i) => (i / d.cols) | 0);
      const mx = Math.min(...xs), my = Math.min(...ys);
      const w = (Math.max(...xs) - mx + 1) * trayCell, h = (Math.max(...ys) - my + 1) * trayCell;
      const api = svg(w, h);
      api.shadow("piece", 2, 1.5, 0.5);
      const p = drawPiece(api, cells, d.cols, trayCell, d.colour[id], 1.5);
      api.root.append(S("g", { transform: at(-mx * trayCell, -my * trayCell), opacity: state === "loss" ? 0.5 : 1 }, p.g));
      wrapEl.append(api.root);
    }
    dock.append(wrapEl);
    buttons(dock, ["↶ Undo", "Reset"]);
  }

  GAMES.tessellate = {
    name: "Tessellate", endLevel: "hard",
    build(level, state) {
      const d = TS_LEVELS[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par - 2 : d.moves;
      return {
        cols: d.cols, rows: d.rows, rim: 10, dockH: 142, moves, par: d.par, time: state === "win" ? 14 : state === "loss" ? 0 : d.time, total: 75,
        board: (cell) => tsBoard(d, cell, state).el,
        dock: (dock, cell) => tsTray(dock, d, state, cell),
        juice: state === "win" ? { kind: "win", text: "Locked in", x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: "Time · gaps left", still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 } : null,
      };
    },
  };

  /* ============================================================== PIPELINE */
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const OPP = { N: "S", S: "N", E: "W", W: "E" };
  const ROT = { N: "E", E: "S", S: "W", W: "N" };

  function pipeLevel(cols, rows, seed, breaks) {
    // A route from the source (top, column sc) to the drain (bottom): a random walk that keeps heading down.
    const r = rng(seed);
    for (let tries = 0; tries < 400; tries++) {
      const sc = 1 + Math.floor(r() * (cols - 2));
      const path = [[sc, 0]], seen = new Set([sc + ",0"]);
      let ok = false;
      for (let steps = 0; steps < cols * rows; steps++) {
        const [x, y] = path[path.length - 1];
        if (y === rows - 1 && path.length >= rows + cols / 2 && r() < 0.6) { ok = true; break; }
        const opts = shuffle(["S", "E", "W", "S"], r).filter((dname) => {
          const [dx, dy] = DIRS[dname], nx = x + dx, ny = y + dy;
          return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(nx + "," + ny);
        });
        if (!opts.length) break;
        const dname = opts[0], nx = x + DIRS[dname][0], ny = y + DIRS[dname][1];
        path.push([nx, ny]); seen.add(nx + "," + ny);
      }
      if (!ok) continue;
      const tiles = new Map();
      path.forEach(([x, y], i) => {
        const prev = i === 0 ? [x, -1] : path[i - 1], next = i === path.length - 1 ? [x, rows] : path[i + 1];
        const dirOf = ([ax, ay]) => (ax < x ? "W" : ax > x ? "E" : ay < y ? "N" : "S");
        tiles.set(x + "," + y, { conn: [dirOf(prev), dirOf(next)], route: i });
      });
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (tiles.has(x + "," + y)) continue;
        const kind = r();
        let conn = kind < 0.45 ? ["N", "S"] : kind < 0.9 ? ["N", "E"] : ["N", "E", "S"];
        const turns = Math.floor(r() * 4);
        for (let t = 0; t < turns; t++) conn = conn.map((c) => ROT[c]);
        tiles.set(x + "," + y, { conn });
      }
      // Which route tiles are turned wrong in the mid-play pictures (spread along the route).
      const brk = [];
      for (let k = 0; k < breaks; k++) brk.push(Math.floor(((k + 1) * path.length) / (breaks + 1.4)));
      return { cols, rows, path, tiles, breaks: brk };
    }
    throw new Error("no pipe route");
  }
  const PL = {
    easy: { ...pipeLevel(5, 5, 5, 1), par: 8, moves: 5, time: 61 },
    normal: { ...pipeLevel(6, 6, 9, 2), par: 12, moves: 6, time: 53 },
    hard: { ...pipeLevel(7, 7, 13, 2), par: 17, moves: 9, time: 46 },
    expert: { ...pipeLevel(7, 8, 21, 3), par: 24, moves: 12, time: 39 },
  };

  function pipeD(conn, cell) {
    const c = cell / 2, mid = { N: [c, 0], S: [c, cell], E: [cell, c], W: [0, c] };
    if (conn.length === 2) {
      const [a, b] = conn.map((k) => mid[k]);
      if (OPP[conn[0]] === conn[1]) return `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`;
      return `M ${a[0]} ${a[1]} Q ${c} ${c} ${b[0]} ${b[1]}`;
    }
    return conn.map((k) => `M ${c} ${c} L ${mid[k][0]} ${mid[k][1]}`).join(" ");
  }

  function plBoard(d, cell, state) {
    const rim = 10, stub = 22, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2 + stub * 2);
    api.lin("plate", [[0, "#3c4454"], [1, "#222833"]]);
    api.lin("frame", [[0, "#5d6676"], [1, "#1c212b"]]);
    api.lin("steel", [[0, "#f2f5fa"], [0.3, "#aab3c2"], [0.6, "#6c7586"], [1, "#2e3440"]]);
    api.lin("flange", [[0, "#e8c98d"], [0.5, "#b08343"], [1, "#5e3f16"]], 0, 0, 0, 1);
    api.shadow("pipe", cell * 0.06, cell * 0.04, 0.6);
    api.glow("liq", cell * 0.08, 1.2);
    api.inner("sunk", 1.5, 1.5, 0.6);
    const root = api.root;
    const top = stub;
    root.append(S("rect", { x: 0, y: top, width: W + rim * 2, height: Hh + rim * 2, rx: 14, fill: api.ref("frame") }));
    root.append(S("rect", { x: 1, y: top + 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 13, fill: "none", stroke: "#fff", "stroke-opacity": 0.15 }));
    const b = S("g", { transform: at(rim, top + rim) });
    root.append(b);
    // Tiles: riveted steel plates.
    for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) {
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5, width: cell - 3, height: cell - 3, rx: 5, fill: api.ref("plate"), filter: api.ref("sunk") }));
      for (const [rx, ry] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) b.append(S("circle", { cx: x * cell + rx * cell, cy: y * cell + ry * cell, r: 1.6, fill: "#8d97a8", opacity: 0.6 }));
    }
    const brokenAt = state === "win" ? [] : state === "loss" ? [d.breaks[d.breaks.length - 1]] : d.breaks;
    const conns = new Map();
    for (const [k, t] of d.tiles) {
      let conn = t.conn;
      if (t.route !== undefined && brokenAt.includes(t.route)) conn = conn.map((c) => ROT[c]);
      conns.set(k, conn);
    }
    // The connected run from the source: follow the route while each tile still joins the last.
    let reach = 0;
    for (let i = 0; i < d.path.length; i++) {
      const [x, y] = d.path[i], conn = conns.get(x + "," + y), want = d.tiles.get(x + "," + y).conn;
      if (!(conn.includes(want[0]) && conn.includes(want[1]))) break;
      reach = i + 1;
    }
    const pipes = S("g", { filter: api.ref("pipe") });
    b.append(pipes);
    const tw = cell * 0.36;
    for (const [k, conn] of conns) {
      const [x, y] = k.split(",").map(Number);
      const g = S("g", { transform: at(x * cell, y * cell) });
      const dd = pipeD(conn, cell);
      g.append(S("path", { d: dd, stroke: "#1b1f27", "stroke-width": tw + 4, fill: "none", "stroke-linecap": "butt" }));
      g.append(S("path", { d: dd, stroke: "#8a93a3", "stroke-width": tw, fill: "none" }));
      g.append(S("path", { d: dd, stroke: "#3b4250", "stroke-width": tw * 0.34, fill: "none", transform: at(cell * 0.03, cell * 0.06), opacity: 0.55 }));
      g.append(S("path", { d: dd, stroke: "#fff", "stroke-width": tw * 0.22, fill: "none", transform: at(-cell * 0.03, -cell * 0.05), opacity: 0.6 }));
      // Flanges where the pipe meets the tile's edge, with bolts.
      for (const c of conn) {
        const horiz = c === "N" || c === "S";
        const fx = c === "E" ? cell - 4 : c === "W" ? 0 : cell / 2 - tw * 0.72;
        const fy = c === "S" ? cell - 4 : c === "N" ? 0 : cell / 2 - tw * 0.72;
        g.append(S("rect", { x: fx, y: fy, width: horiz ? tw * 1.44 : 4, height: horiz ? 4 : tw * 1.44, rx: 1.5, fill: api.ref("flange") }));
      }
      pipes.append(g);
    }
    // Source tank on top, drain grate below.
    const [sx] = d.path[0], [ex] = d.path[d.path.length - 1];
    const srcX = rim + sx * cell + cell / 2, dX = rim + ex * cell + cell / 2;
    root.append(S("rect", { x: srcX - tw / 2, y: 4, width: tw, height: top + rim, fill: "#8a93a3", stroke: "#1b1f27", "stroke-width": 2 }));
    root.append(S("rect", { x: srcX - cell * 0.42, y: 0, width: cell * 0.84, height: 12, rx: 4, fill: api.ref("flange") }));
    root.append(S("circle", { cx: srcX, cy: 6, r: 3.5, fill: "#22E4FF" }));
    const dTop = top + Hh + rim;
    root.append(S("rect", { x: dX - tw / 2, y: dTop, width: tw, height: stub + rim - 4, fill: "#8a93a3", stroke: "#1b1f27", "stroke-width": 2 }));
    const grate = S("rect", { x: dX - cell * 0.42, y: dTop + stub + rim - 14, width: cell * 0.84, height: 12, rx: 4, fill: "#1b1f27", stroke: api.ref("flange"), "stroke-width": 2 });
    root.append(grate);
    // The liquid: one path through the route's tiles (in board space), shown through a glass slot in each pipe.
    const pts = [];
    const routeEnd = state === "win" ? d.path.length : reach;
    let dstr = `M ${srcX - rim} ${-rim - stub + 6}`;
    for (let i = 0; i < routeEnd; i++) {
      const [x, y] = d.path[i], [a, bb] = d.tiles.get(x + "," + y).conn;
      const c = cell / 2, mid = { N: [c, 0], S: [c, cell], E: [cell, c], W: [0, c] };
      const A = mid[a], B = mid[bb];
      if (i === 0) dstr += ` L ${x * cell + A[0]} ${y * cell + A[1]}`;
      if (OPP[a] === bb) dstr += ` L ${x * cell + B[0]} ${y * cell + B[1]}`;
      else dstr += ` Q ${x * cell + c} ${y * cell + c} ${x * cell + B[0]} ${y * cell + B[1]}`;
    }
    if (state === "win") dstr += ` L ${dX - rim} ${Hh + rim + stub - 6}`;
    const liquid = S("path", { d: dstr, stroke: "#22E4FF", "stroke-width": tw * 0.42, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", filter: api.ref("liq") });
    const core = S("path", { d: dstr, stroke: "#E9FDFF", "stroke-width": tw * 0.14, fill: "none", "stroke-linecap": "round", "stroke-dasharray": `${cell * 0.25} ${cell * 0.35}`, opacity: 0.9 });
    b.append(liquid, core);
    const len = liquid.getTotalLength ? null : null;
    requestAnimationFrame(() => {
      const L = liquid.getTotalLength();
      if (state === "win" || state === "loss") {
        for (const p of [liquid, core]) {
          if (p === liquid) { p.style.strokeDasharray = `${L} ${L}`; p.style.setProperty("--len", L); p.style.animation = "pl-fill 4s ease-in-out infinite"; }
        }
        core.style.opacity = 0;
        core.style.animation = "pl-after 4s infinite";
      }
      core.style.setProperty("--period", `${-cell * 0.6}`);
      core.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -cell * 0.6 }], { duration: 700, iterations: Infinity });
    });
    if (state === "win") {
      const glow = S("ellipse", { cx: dX, cy: dTop + stub + rim - 8, rx: cell * 0.6, ry: 8, fill: "#22E4FF", filter: api.ref("liq") });
      glow.style.animation = "pl-drain 4s infinite";
      root.append(glow);
    }
    if (state === "loss" || (state !== "win" && reach < d.path.length)) {
      // The break: where the flow stops. Loss marks it red and drips from the open end.
      const [x, y] = d.path[reach];
      const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
      if (state === "loss") {
        const ring = S("rect", { x: x * cell + 2, y: y * cell + 2, width: cell - 4, height: cell - 4, rx: 7, fill: "none", stroke: "#FF3B5C", "stroke-width": 3 });
        ring.style.animation = "pulse 1.1s ease-in-out infinite";
        b.append(ring);
        const entry = d.tiles.get(x + "," + y).conn[0];
        const ex2 = x * cell + { N: cell / 2, S: cell / 2, E: cell, W: 0 }[entry], ey2 = y * cell + { N: 0, S: cell, E: cell / 2, W: cell / 2 }[entry];
        for (let k = 0; k < 3; k++) {
          const drop = S("ellipse", { cx: ex2, cy: ey2 + 4, rx: 3, ry: 4, fill: "#22E4FF", filter: api.ref("liq"), class: "svgfx" });
          drop.style.setProperty("--dy", `${cell * 0.55}px`);
          drop.style.animation = `pl-drip 1.2s ease-in ${k * 0.4}s infinite`;
          b.append(drop);
        }
        const puddle = S("ellipse", { cx: ex2, cy: ey2 + cell * 0.62, rx: cell * 0.28, ry: cell * 0.07, fill: "#22E4FF", opacity: 0.45, filter: api.ref("liq") });
        puddle.style.animation = "pl-after 4s infinite";
        b.append(puddle);
      } else {
        b.append(S("circle", { cx, cy, r: cell * 0.46, fill: "none", stroke: "#fff", "stroke-opacity": 0.25, "stroke-dasharray": "3 4" }));
      }
    }
    const el = wrap(api, W + rim * 2, Hh + rim * 2 + stub * 2);
    if (reach < d.path.length) { el.dataset.bx = rim + d.path[reach][0] * cell + cell / 2; el.dataset.by = top + rim + d.path[reach][1] * cell; }
    return { el };
  }

  GAMES.pipeline = {
    name: "Pipeline", endLevel: "hard",
    build(level, state) {
      const d = PL[level];
      const moves = state === "win" ? d.par - 1 : state === "loss" ? d.par + 4 : d.moves;
      return {
        cols: d.cols, rows: d.rows, rim: 10, extraH: 44, dockH: 84, moves, par: d.par, time: state === "win" ? 17 : state === "loss" ? 0 : d.time, total: 75,
        board: (cell) => plBoard(d, cell, state).el,
        dock: (dock) => buttons(dock, ["↶ Undo", "Reset"]),
        juice: state === "win" ? { kind: "win", text: "Flowing", x: (c, b) => parseFloat(b.style.width) / 2, y: (c, b) => parseFloat(b.style.height) + 4, delay: "0.4s" }
          : state === "loss" ? { kind: "loss", text: "Leak", still: true, x: (c, b) => Number(b.dataset.bx) + (Number(b.dataset.bx) > parseFloat(b.style.width) / 2 ? -c * 0.95 : c * 0.95), y: (c, b) => Number(b.dataset.by) + c * 0.5 } : null,
      };
    },
  };

  /* ============================================================== CHROMA LINES */
  const INKS = ["#FF4D6D", "#3FA9FF", "#4CD964", "#FFD23F", "#B266FF", "#FF8C2B", "#2EE6D6", "#FF6AD5", "#E8EEF9", "#8CF25B"];

  function backbite(cols, rows, seed, steps) {
    const r = rng(seed);
    let path = [];
    for (let y = 0; y < rows; y++) for (let k = 0; k < cols; k++) path.push([y % 2 ? cols - 1 - k : k, y]);
    const key = (p) => p[0] + "," + p[1];
    for (let s = 0; s < steps; s++) {
      if (r() < 0.5) path.reverse();
      const end = path[path.length - 1];
      const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [end[0] + dx, end[1] + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows);
      const nb = nbs[Math.floor(r() * nbs.length)];
      const idx = path.findIndex((p) => key(p) === key(nb));
      if (idx === path.length - 2) continue;
      path = path.slice(0, idx + 1).concat(path.slice(idx + 1).reverse());
    }
    return path;
  }

  function chromaLevel(cols, rows, seed, bridges, oneways) {
    for (let s2 = seed; s2 < seed + 200; s2++) {
      const lv = chromaTry(cols, rows, s2, bridges, oneways);
      if (lv.bridges.length === bridges && lv.oneway.length === oneways) return lv;
    }
    throw new Error("chroma level");
  }
  function chromaTry(cols, rows, seed, bridges, oneways) {
    const r = rng(seed + 1);
    const path = backbite(cols, rows, seed, cols * rows * 60);
    let lines = [];
    let i = 0;
    while (i < path.length) {
      let len = 3 + Math.floor(r() * (cols + 1));
      if (path.length - (i + len) < 3) len = path.length - i;
      lines.push(path.slice(i, i + len));
      i += len;
    }
    const key = (p) => p[0] + "," + p[1];
    const bridgeCells = [];
    // A bridge: a cell where one line runs straight and the cells either side across are two other lines' ends.
    for (let b = 0; b < bridges; b++) {
      const owner = new Map();
      lines.forEach((ln, li) => ln.forEach((p, pi) => { if (!owner.has(key(p))) owner.set(key(p), [li, pi]); }));
      let done = false;
      for (const [li, ln] of shuffle(lines.map((l, k) => [k, l]), r)) {
        for (let pi = 1; pi < ln.length - 1 && !done; pi++) {
          const [a, x, c] = [ln[pi - 1], ln[pi], ln[pi + 1]];
          if (bridgeCells.some((q) => key(q) === key(x))) continue;
          const straightV = a[0] === c[0], straightH = a[1] === c[1];
          if (!straightV && !straightH) continue;
          const across = straightH ? [[x[0], x[1] - 1], [x[0], x[1] + 1]] : [[x[0] - 1, x[1]], [x[0] + 1, x[1]]];
          const ends = across.map((p) => owner.get(key(p)));
          if (ends.some((e) => !e)) continue;
          const [[pA, iA], [pB, iB]] = ends;
          if (pA === pB || pA === li || pB === li) continue;
          const LA = lines[pA], LB = lines[pB];
          const atEnd = (L, ii) => ii === 0 || ii === L.length - 1;
          if (!atEnd(LA, iA) || !atEnd(LB, iB)) continue;
          if (LA.length + LB.length + 1 > cols + rows + 2) continue;
          const A = iA === 0 ? LA.slice().reverse() : LA.slice();
          const B = iB === 0 ? LB.slice() : LB.slice().reverse();
          const merged = A.concat([x], B);
          lines = lines.filter((_, k) => k !== pA && k !== pB).concat([merged]);
          bridgeCells.push(x);
          done = true;
        }
        if (done) break;
      }
    }
    const isBridge = (p) => bridgeCells.some((q) => key(q) === key(p));
    const oneway = [];
    for (const [li, ln] of shuffle(lines.map((l, k) => [k, l]), r)) {
      if (oneway.length >= oneways) break;
      if (ln.length < 5) continue;
      const pi = 2 + Math.floor(r() * (ln.length - 4));
      const [a, x, c] = [ln[pi - 1], ln[pi], ln[pi + 1]];
      if (isBridge(x) || isBridge(a) || isBridge(c)) continue;
      if (a[0] !== c[0] && a[1] !== c[1]) continue;
      oneway.push({ cell: x, dir: c[0] > a[0] ? "E" : c[0] < a[0] ? "W" : c[1] > a[1] ? "S" : "N", line: li });
    }
    return { cols, rows, lines, bridges: bridgeCells, oneway };
  }

  // Normal: a hand-made 6×6 with one bridge and two one-way squares (also the WIN and LOSS board).
  const CL_NORMAL = {
    cols: 6, rows: 6,
    lines: [
      [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]],
      [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5]],
      [[0, 1], [0, 0], [1, 0], [1, 1]],
      [[4, 1], [3, 1], [3, 0], [4, 0], [5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5]],
      [[4, 3], [3, 3], [3, 4], [3, 5], [4, 5], [4, 4]],
      [[1, 3], [0, 3], [0, 4], [0, 5], [1, 5], [1, 4]],
    ],
    bridges: [[2, 2]],
    oneway: [{ cell: [3, 2], dir: "E", line: 0 }, { cell: [3, 4], dir: "S", line: 4 }],
  };
  const CL = {
    easy: { ...chromaLevel(5, 5, 3, 0, 0), par: 5, moves: 3, time: 60 },
    normal: { ...CL_NORMAL, par: 6, moves: 3, time: 52 },
    hard: { ...chromaLevel(7, 7, 7, 1, 2), par: 9, moves: 5, time: 47 },
    expert: { ...chromaLevel(7, 9, 19, 2, 2), par: 11, moves: 6, time: 40 },
  };

  function chromaGlyphs(api, b, cell, kind, opts = {}) {
    // The two new squares, drawn alone (the board uses the same art) so the legend shows them at a glance.
    const g = S("g");
    if (kind === "bridge") {
      g.append(S("rect", { x: 1, y: cell * 0.36, width: cell - 2, height: cell * 0.28, fill: "#05070d", opacity: 0.9 }));
      g.append(S("rect", { x: cell * 0.1, y: cell * 0.1, width: cell * 0.8, height: cell * 0.8, rx: cell * 0.14, fill: api.ref("deck"), filter: api.ref("deckShadow") }));
      g.append(S("rect", { x: cell * 0.36, y: cell * 0.08, width: cell * 0.28, height: cell * 0.1, rx: 2, fill: "#05070d" }));
      g.append(S("rect", { x: cell * 0.36, y: cell * 0.82, width: cell * 0.28, height: cell * 0.1, rx: 2, fill: "#05070d" }));
      for (const yy of [0.2, 0.8]) g.append(S("line", { x1: cell * 0.16, y1: cell * yy, x2: cell * 0.84, y2: cell * yy, stroke: "#fff", "stroke-opacity": 0.55, "stroke-width": 1.6 }));
    } else {
      const rot = { E: 0, S: 90, W: 180, N: 270 }[opts.dir];
      g.append(S("rect", { x: cell * 0.08, y: cell * 0.08, width: cell * 0.84, height: cell * 0.84, rx: cell * 0.12, fill: api.ref("plateCL"), filter: api.ref("sunkCL") }));
      const arrows = S("g", { transform: `rotate(${rot} ${cell / 2} ${cell / 2})` });
      for (const k of [0, 1]) arrows.append(S("path", { d: `M ${cell * (0.3 + k * 0.2)} ${cell * 0.32} l ${cell * 0.16} ${cell * 0.18} l ${-cell * 0.16} ${cell * 0.18}`, fill: "none",
        stroke: opts.lit ?? "#9fb0d6", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: opts.lit ? 1 : 0.8 }));
      g.append(arrows);
    }
    return g;
  }

  function clDefs(api, cell) {
    api.lin("glassCL", [[0, "#151d36"], [1, "#0a0f1f"]]);
    api.lin("frameCL", [[0, "#3a4a7a"], [1, "#121a33"]]);
    api.lin("deck", [[0, "#e7ecf6"], [0.5, "#a3adc2"], [1, "#5c667c"]]);
    api.lin("plateCL", [[0, "#2a3558"], [1, "#161d36"]]);
    api.shadow("deckShadow", cell * 0.05, cell * 0.05, 0.75);
    api.inner("sunkCL", 1.5, 1.5, 0.8);
    api.glow("lineGlow", cell * 0.12, 1.4);
    api.shadow("dot", cell * 0.04, cell * 0.04, 0.6);
  }

  function clBoard(d, cell, state, levelProgress) {
    const rim = 10, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    clDefs(api, cell);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 16, fill: api.ref("frameCL") }));
    root.append(S("rect", { x: 1, y: 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 15, fill: "none", stroke: "#fff", "stroke-opacity": 0.18 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: Hh, rx: 6, fill: api.ref("glassCL") }));
    for (let x = 1; x < d.cols; x++) b.append(S("line", { x1: x * cell, y1: 0, x2: x * cell, y2: Hh, stroke: "#8aa0d8", "stroke-opacity": 0.12 }));
    for (let y = 1; y < d.rows; y++) b.append(S("line", { x1: 0, y1: y * cell, x2: W, y2: y * cell, stroke: "#8aa0d8", "stroke-opacity": 0.12 }));
    const key = (p) => p[0] + "," + p[1];
    const bridgeKeys = new Set(d.bridges.map(key));
    for (const o of d.oneway) b.append(S("g", { transform: at(o.cell[0] * cell, o.cell[1] * cell) }, chromaGlyphs(api, b, cell, "oneway", { dir: o.dir })));
    // How far each line is drawn: complete, partial or not started.
    const n = d.lines.length;
    const shown = d.lines.map((ln, li) => {
      if (state === "win") return ln.length;
      if (state === "loss") return li < n - 2 ? ln.length : li === n - 2 ? Math.ceil(ln.length * 0.5) : 1;
      const done = Math.floor(n * levelProgress);
      return li < done ? ln.length : li === done ? Math.ceil(ln.length * 0.55) : 1;
    });
    const centre = (p) => [p[0] * cell + cell / 2, p[1] * cell + cell / 2];
    const drawLine = (ln, li, count, layer) => {
      const pts = ln.slice(0, count);
      if (pts.length < 2) return;
      const dd = pts.map((p, k) => `${k ? "L" : "M"} ${centre(p)[0]} ${centre(p)[1]}`).join(" ");
      const ink = INKS[li % INKS.length];
      const g = S("g");
      if (state === "win") {
        const glow = S("path", { d: dd, stroke: ink, "stroke-width": cell * 0.5, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", filter: api.ref("lineGlow"), opacity: 0.8 });
        glow.style.animation = `cl-glow 4s ease-in-out ${li * 0.18}s infinite`;
        glow.style.opacity = 0;
        g.append(glow);
      }
      g.append(S("path", { d: dd, stroke: "#000", "stroke-opacity": 0.45, "stroke-width": cell * 0.36, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", transform: at(0, cell * 0.05) }));
      g.append(S("path", { d: dd, stroke: ink, "stroke-width": cell * 0.32, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
      g.append(S("path", { d: dd, stroke: "#fff", "stroke-opacity": 0.45, "stroke-width": cell * 0.08, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", transform: at(-cell * 0.03, -cell * 0.05) }));
      layer.append(g);
    };
    // Lines that pass under a bridge go first; then the decks; then lines over the decks.
    const under = S("g"), decks = S("g"), over = S("g");
    b.append(under, decks, over);
    d.lines.forEach((ln, li) => {
      const bi = ln.findIndex((p) => bridgeKeys.has(key(p)));
      const vertAt = bi > 0 && ln[bi - 1][0] === ln[bi][0];
      drawLine(ln, li, shown[li], vertAt ? under : over);
    });
    for (const p of d.bridges) decks.append(S("g", { transform: at(p[0] * cell, p[1] * cell) }, chromaGlyphs(api, b, cell, "bridge")));
    // Re-draw horizontal crossings on top of decks (they ride over).
    // Dots: the bright start marble and the ringed end socket.
    d.lines.forEach((ln, li) => {
      const ink = INKS[li % INKS.length];
      const [a, z] = [ln[0], ln[ln.length - 1]];
      const complete = shown[li] === ln.length;
      for (const [p, isEnd] of [[a, false], [z, true]]) {
        const [cx, cy] = centre(p);
        const g = S("g", { filter: api.ref("dot") });
        g.append(S("circle", { cx, cy, r: cell * 0.3, fill: ink }));
        g.append(S("circle", { cx: cx - cell * 0.08, cy: cy - cell * 0.1, r: cell * 0.1, fill: "#fff", opacity: 0.6 }));
        if (isEnd) g.append(S("circle", { cx, cy, r: cell * 0.13, fill: "#0a0f1f", opacity: 0.85 }));
        over.append(g);
        if (state === "loss" && !complete) {
          const pr = S("circle", { cx, cy, r: cell * 0.42, fill: "none", stroke: ink, "stroke-width": 3, class: "svgfx" });
          pr.style.animation = "pulse-scale 0.9s ease-in-out infinite";
          over.append(pr);
        }
      }
    });
    // A one-way square lights in its line's colour when the line runs through it the right way.
    for (const o of d.oneway) {
      const ln = d.lines[o.line];
      const pi = ln.findIndex((p) => key(p) === key(o.cell));
      if (pi > 0 && shown[o.line] > pi + 1) over.append(S("g", { transform: at(o.cell[0] * cell, o.cell[1] * cell), opacity: 0.95 },
        chromaGlyphs(api, b, cell, "oneway", { dir: o.dir, lit: "#fff" })));
    }
    return { el: wrap(api, W + rim * 2, Hh + rim * 2) };
  }

  GAMES.chroma = {
    name: "Chroma Lines", endLevel: "normal",
    build(level, state) {
      const d = CL[level];
      const prog = { easy: 0.5, normal: 0.4, hard: 0.45, expert: 0.4 }[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 1 : d.moves;
      return {
        cols: d.cols, rows: d.rows, rim: 10, dockH: 84, maxCell: 60, moves, par: d.par, time: state === "win" ? 19 : state === "loss" ? 0 : d.time, total: 75,
        board: (cell) => clBoard(d, cell, state, prog).el,
        dock: (dock) => buttons(dock, ["↶ Undo", "Reset"]),
        juice: state === "win" ? { kind: "win", text: "All lit", x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: "Time · 2 open", still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 } : null,
      };
    },
    legend() {
      const out = [];
      for (const kind of ["bridge", "oneway"]) {
        const api = svg(56, 56);
        clDefs(api, 56);
        api.root.append(S("rect", { width: 56, height: 56, rx: 8, fill: api.ref("glassCL") }));
        if (kind === "bridge") {
          api.root.append(S("path", { d: "M 28 -6 L 28 62", stroke: "#3FA9FF", "stroke-width": 18, opacity: 0.9 }));
          api.root.append(chromaGlyphs(api, null, 56, "bridge"));
          api.root.append(S("path", { d: "M -6 28 L 62 28", stroke: "#FF4D6D", "stroke-width": 18 }));
          api.root.append(S("path", { d: "M -6 25 L 62 25", stroke: "#fff", "stroke-opacity": 0.45, "stroke-width": 4 }));
        } else {
          api.root.append(chromaGlyphs(api, null, 56, "oneway", { dir: "E" }));
        }
        out.push(api.root);
      }
      return out;
    },
  };

  window.PG.wrap = wrap;
  window.PG.drawPieceHelpers = { ACRYLIC };
})();
