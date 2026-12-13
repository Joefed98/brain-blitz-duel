/* Pattern galleries, round 2: Gridlock, Tessellate, Pipeline, Chroma Lines. Each board starts from today's look (the
   live app's captures, assets/today/) and upgrades it: light, depth and materials. Mockups only: boards are
   illustrative, not proved by the games' solvers. */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, undoReset, wrap, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const W_ = (b) => parseFloat(b.style.width), H_ = (b) => parseFloat(b.style.height);

  /* A soft light from above the board: a white radial wash, laid over a board's floor (never over pieces). */
  function topLight(api, parent, w, h, op = 0.16) {
    api.rad("toplight", [[0, "#fff", op], [1, "#fff", 0]], 0.5, 0.0, 0.85);
    parent.append(S("rect", { width: w, height: h, fill: api.ref("toplight"), "pointer-events": "none" }));
  }

  /* ============================================================== GRIDLOCK */
  // Today's paints (blue, red, teal, green, purple, silver), each lit: a light top, the body, a shaded foot.
  const PAINTS = [
    ["#9cc6ff", "#3b7fe0", "#173a78"], ["#ff9a9a", "#de3b3b", "#6e1212"], ["#a6f1dc", "#3fb595", "#145444"],
    ["#b8f0a4", "#4cb04c", "#1d5a1d"], ["#d9c6ff", "#8c6be0", "#3a2577"], ["#f4f6fa", "#b9c0cc", "#5d6573"],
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
  // The finishes play on Normal's 7×7 lot (today's size).
  GL.win = { ...GL.normal, gold: [5, 3], moves: 14, time: 12,
    // The two cars that stood in its row, moved down out of it.
    cars: GL.normal.cars.filter((c) => !(c[0] === 4 && c[1] === 3) && !(c[0] === 6 && c[1] === 3)).concat([[4, 4, 2, "v"], [6, 4, 2, "v"]]) };
  GL.loss = { ...GL.normal, moves: 19, time: 0 };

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

  /* Today's toy car seen from above (a long body, a black windscreen and rear window, lamps), lit: a light roof
     line, a shaded side, a contact shadow on the asphalt. The gold car is polished metal, as round 1 mocked it. */
  function drawCar(api, cell, x, y, len, dir, paintId, opts = {}) {
    const w = dir === "h" ? len * cell : cell, h = dir === "h" ? cell : len * cell, p = cell * 0.1;
    const bw = w - 2 * p, bh = h - 2 * p;
    const outer = S("g", { transform: at(x * cell, y * cell) });
    const g = S("g");
    outer.append(g);
    if (opts.gold) g.append(S("ellipse", { cx: w / 2, cy: h / 2 + cell * 0.06, rx: w * 0.58, ry: h * 0.6, fill: "#F3C65A", opacity: 0.4, filter: api.ref("bigblur") }));
    g.append(S("rect", { x: p + 1, y: p + cell * 0.08, width: bw - 2, height: bh, rx: cell * 0.2, fill: "#000", opacity: 0.55, filter: api.ref("soft") }));
    const body = S("rect", { x: p, y: p, width: bw, height: bh, rx: cell * 0.2, fill: api.ref(paintId) });
    g.append(body);
    if (opts.gold) { body.setAttribute("stroke", "#FFF1C4"); body.setAttribute("stroke-width", 1.3); }
    // The roof's sheen and the body's shaded side.
    const long = dir === "h" ? bw : bh;
    if (dir === "h") {
      g.append(S("rect", { x: p + cell * 0.12, y: p + cell * 0.06, width: bw - cell * 0.24, height: bh * 0.22, rx: cell * 0.08, fill: "#fff", opacity: opts.gold ? 0.55 : 0.32 }));
      g.append(S("rect", { x: p + cell * 0.1, y: p + bh * 0.78, width: bw - cell * 0.2, height: bh * 0.14, rx: cell * 0.06, fill: "#000", opacity: 0.18 }));
    } else {
      g.append(S("rect", { x: p + cell * 0.06, y: p + cell * 0.12, width: bw * 0.24, height: bh - cell * 0.24, rx: cell * 0.08, fill: "#fff", opacity: opts.gold ? 0.55 : 0.32 }));
      g.append(S("rect", { x: p + bw * 0.78, y: p + cell * 0.1, width: bw * 0.14, height: bh - cell * 0.2, rx: cell * 0.06, fill: "#000", opacity: 0.18 }));
    }
    // Windscreen and rear window: today's black bars, now glass with a reflection.
    const glass = (pos) => {
      const r = dir === "h"
        ? { x: p + bw * pos, y: p + bh * 0.16, width: Math.max(4, long * 0.07), height: bh * 0.68 }
        : { x: p + bw * 0.16, y: p + bh * pos, width: bw * 0.68, height: Math.max(4, long * 0.07) };
      g.append(S("rect", { ...r, rx: 2.5, fill: api.ref("glass") }));
      g.append(S("rect", { x: r.x + 1, y: r.y + 1, width: dir === "h" ? r.width * 0.4 : r.width - 2, height: dir === "h" ? r.height - 2 : r.height * 0.4, rx: 1.5, fill: "#fff", opacity: 0.28 }));
    };
    glass(0.28); glass(0.64);
    // Lamps: white at the front, red at the back.
    if (dir === "h") {
      for (const yy of [p + bh * 0.12, p + bh * 0.76]) {
        g.append(S("rect", { x: w - p - 3.5, y: yy, width: 3, height: bh * 0.12, rx: 1.2, fill: "#FFF8DA" }));
        g.append(S("rect", { x: p + 0.5, y: yy, width: 3, height: bh * 0.12, rx: 1.2, fill: "#ff4d5e" }));
      }
    } else {
      for (const xx of [p + bw * 0.12, p + bw * 0.76]) {
        g.append(S("rect", { x: xx, y: h - p - 3.5, width: bw * 0.12, height: 3, rx: 1.2, fill: "#FFF8DA" }));
        g.append(S("rect", { x: xx, y: p + 0.5, width: bw * 0.12, height: 3, rx: 1.2, fill: "#ff4d5e" }));
      }
    }
    if (opts.gold) {
      // The sheen that runs across the gold body (clipped to it): polished metal, not yellow paint.
      api.def(S("clipPath", { id: `${api.id}-goldclip` }, S("rect", { x: p, y: p, width: bw, height: bh, rx: cell * 0.2 })));
      const sh = S("rect", { x: 0, y: -cell * 0.2, width: cell * 0.5, height: h + cell * 0.4, fill: api.ref("sheen"), class: "svgfx" });
      sh.style.animation = "sheen 3.2s ease-in-out infinite";
      g.append(S("g", { "clip-path": `url(#${api.id}-goldclip)` }, sh));
      g.append(S("path", { d: `M ${w - p - cell * 0.5} ${h / 2} l ${cell * 0.11} ${-cell * 0.11} l ${cell * 0.11} ${cell * 0.11} l ${-cell * 0.11} ${cell * 0.11} z`,
        fill: "#FFF7DA", stroke: "#8E611A", "stroke-width": 1 }));
    }
    return { outer, g, w, h };
  }

  function glBoard(d, cell, state) {
    const rim = 13, W = d.cols * cell, Hh = d.rows * cell, tab = 12;
    const api = svg(W + rim * 2 + tab, Hh + rim * 2);
    api.lin("frame", [[0, "#c3c6cc"], [0.5, "#9a9ea6"], [1, "#6f737b"]]);
    api.lin("asph", [[0, "#3a3c42"], [1, "#2a2c31"]]);
    api.lin("glass", [[0, "#3c4a5e"], [1, "#07090d"]]);
    api.lin("sheen", [[0, "#fff", 0], [0.5, "#fff", 0.85], [1, "#fff", 0]], 0, 0, 1, 0);
    api.lin("gold", [[0, "#FFF8DC"], [0.22, "#F7D774"], [0.5, "#C8962E"], [0.68, "#FFE7A3"], [1, "#8A5C17"]]);
    api.lin("tab", [[0, "#7a5a1c"], [1, "#4a3510"]]);
    PAINTS.forEach((p, i) => api.lin("p" + i, [[0, p[0]], [0.45, p[1]], [1, p[2]]]));
    api.blur("soft", cell * 0.06);
    api.blur("bigblur", cell * 0.25);
    api.glow("redglow", 3, 1.4);
    api.inner("sunk", 3, 3, 0.75);
    const root = api.root;
    // Today's grey frame, lit: a bright top edge, a shaded foot, the lot sunk into it.
    root.append(S("rect", { x: 0, y: 2, width: W + rim * 2, height: Hh + rim * 2, rx: 16, fill: "#000", opacity: 0.45, filter: api.ref("soft") }));
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 16, fill: api.ref("frame") }));
    root.append(S("rect", { x: 1, y: 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 15, fill: "none", stroke: "#fff", "stroke-opacity": 0.45 }));
    const lot = S("g", { transform: at(rim, rim) });
    root.append(lot);
    lot.append(S("rect", { width: W, height: Hh, rx: 4, fill: api.ref("asph"), filter: api.ref("sunk") }));
    const r = rng(d.cols * 31 + d.rows);
    for (let i = 0; i < d.cols * d.rows * 4; i++) lot.append(S("circle", { cx: r() * W, cy: r() * Hh, r: 0.5 + r() * 0.8, fill: "#fff", opacity: 0.03 + r() * 0.04 }));
    topLight(api, lot, W, Hh, 0.12);
    // Today's lanes behind the cars: a painted line on every square's edge.
    for (let x = 1; x < d.cols; x++) lot.append(S("line", { x1: x * cell, y1: 3, x2: x * cell, y2: Hh - 3, stroke: "#d9dce3", "stroke-opacity": 0.55, "stroke-width": 1.4 }));
    for (let y = 1; y < d.rows; y++) lot.append(S("line", { x1: 3, y1: y * cell, x2: W - 3, y2: y * cell, stroke: "#d9dce3", "stroke-opacity": 0.55, "stroke-width": 1.4 }));
    // The way out: today's gold tab on the frame, the chevrons lit.
    const gy = rim + d.exit * cell;
    root.append(S("rect", { x: rim + W, y: gy + 2, width: rim + tab, height: cell - 4, rx: 4, fill: api.ref("tab"), stroke: "#E2C07A", "stroke-width": 1.2 }));
    for (let k = 0; k < 2; k++) root.append(S("path", { d: `M ${rim + W + 5 + k * 7} ${gy + cell * 0.34} l 6 ${cell * 0.16} l -6 ${cell * 0.16}`, fill: "none", stroke: "#F7D774", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    if (state === "win") {
      const lampOn = S("rect", { x: rim + W, y: gy + 2, width: rim + tab, height: cell - 4, rx: 4, fill: "#16C35B", opacity: 0 });
      lampOn.style.animation = "gl-gate 4s infinite";
      root.append(lampOn);
    }
    occupancy(d);
    const ahead = new Set();
    d.cars.forEach((c, i) => {
      for (let k = 0; k < c[2]; k++) {
        const x = c[0] + (c[3] === "h" ? k : 0), y = c[1] + (c[3] === "v" ? k : 0);
        if (y === d.exit && x > d.gold[0] + 1) ahead.add(i);
      }
    });
    d.cars.forEach((c, i) => {
      const car = drawCar(api, cell, c[0], c[1], c[2], c[3], "p" + ((i * 5 + c[2]) % PAINTS.length));
      if (state === "loss" && !ahead.has(i)) car.outer.setAttribute("opacity", 0.55);
      lot.append(car.outer);
    });
    if (state === "loss") {
      d.cars.forEach((c, i) => {
        if (!ahead.has(i)) return;
        const w = c[3] === "h" ? c[2] * cell : cell, h = c[3] === "h" ? cell : c[2] * cell;
        const o = S("rect", { x: c[0] * cell + 2, y: c[1] * cell + 2, width: w - 4, height: h - 4, rx: cell * 0.22, fill: "none", stroke: "#FF3B5C", "stroke-width": 3, filter: api.ref("redglow") });
        o.style.animation = "pulse 1.2s ease-in-out infinite";
        lot.append(o);
      });
    }
    const gold = drawCar(api, cell, d.gold[0], d.gold[1], 2, "h", "gold", { gold: true });
    lot.append(gold.outer);
    if (state === "win") {
      gold.g.style.setProperty("--dx", (d.cols - d.gold[0]) * cell + rim + tab + cell * 1.2 + "px");
      gold.g.style.animation = "gl-drive 4s cubic-bezier(.55,0,.35,1) infinite";
      for (let k = 0; k < 3; k++) {
        const l = S("line", { x1: -cell * (0.3 + k * 0.25), y1: cell * (0.3 + k * 0.2), x2: -cell * (0.05 + k * 0.2), y2: cell * (0.3 + k * 0.2), stroke: "#FFE7A3", "stroke-width": 2, "stroke-linecap": "round" });
        l.style.animation = "gl-lines 4s infinite";
        gold.g.append(l);
      }
    }
    const el = wrap(api, W + rim * 2 + tab, Hh + rim * 2);
    el.dataset.ex = rim + W; el.dataset.ey = gy;
    return el;
  }

  GAMES.gridlock = {
    name: "Gridlock", endLevel: "normal",
    build(level, state) {
      const d = state === "win" ? GL.win : state === "loss" ? GL.loss : GL[level];
      const ahead = state === "loss" ? 2 : 0;
      return {
        cols: d.cols, rows: d.rows, rim: 13, extraW: 12, dockH: 66, moves: d.moves, par: d.par, time: d.time, total: 60,
        goal: "Slide the gold car out", progress: null,
        board: (cell) => glBoard(d, cell, state),
        dock: (dock) => undoReset(dock),
        juice: state === "win" ? { kind: "win", text: "Out!", x: (c, b) => W_(b) - 34, y: (c, b) => Number(b.dataset.ey) - 12 }
          : state === "loss" ? { kind: "loss", text: `${ahead} in the way`, still: true, x: (c, b) => W_(b) / 2, y: () => -14 } : null,
      };
    },
  };

  /* ============================================================== TESSELLATE */
  // Today's glossy pieces: red, blue, green, pink, purple, orange, yellow, white; each a lit plastic block.
  const GLOSS = [["#ff9aa0", "#f0434c", "#8a141b"], ["#a9d4ff", "#3f8ff0", "#163f84"], ["#a9f5b4", "#33c45a", "#136029"], ["#ffc6f2", "#e65fcf", "#7a1870"],
    ["#d6c2ff", "#8a5ef0", "#3d1d8a"], ["#ffc995", "#f08a2c", "#83400b"], ["#fff3a0", "#f5cf22", "#8a6c05"], ["#ffffff", "#dfe3ea", "#8a93a3"]];

  function tessellate(cols, rows, seed, studs) {
    const r = rng(seed);
    const blocked = new Set();
    while (blocked.size < studs) blocked.add(Math.floor(r() * rows) * cols + Math.floor(r() * cols));
    const owner = new Array(cols * rows).fill(-1);
    const pieces = [];
    const nb = (i) => { const x = i % cols, y = (i / cols) | 0; return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows).map(([a, b]) => b * cols + a); };
    for (const start of shuffle([...Array(cols * rows).keys()], r)) {
      if (blocked.has(start) || owner[start] >= 0) continue;
      const id = pieces.length, target = 2 + Math.floor(r() * 4), cells = [start];
      owner[start] = id;
      while (cells.length < target) {
        const opts = cells.flatMap(nb).filter((i) => owner[i] < 0 && !blocked.has(i));
        if (!opts.length) break;
        const pick = opts[Math.floor(r() * opts.length)];
        owner[pick] = id; cells.push(pick);
      }
      pieces.push(cells);
    }
    // A one-square piece joins a neighbour, or (walled in) becomes a stud.
    for (let id = 0; id < pieces.length; id++) {
      const p = pieces[id];
      if (p.length !== 1) continue;
      const near = p.flatMap(nb).map((i) => owner[i]).filter((o) => o >= 0 && o !== id && pieces[o].length < 5);
      if (near.length) { const to = near[0]; owner[p[0]] = to; pieces[to].push(p[0]); pieces[id] = []; }
      else { blocked.add(p[0]); pieces[id] = []; }
    }
    const list = pieces.filter((p) => p.length);
    const own = new Map();
    list.forEach((p, id) => p.forEach((i) => own.set(i, id)));
    const colour = [];
    list.forEach((p, id) => {
      const near = new Set(p.flatMap(nb).map((i) => own.get(i)).filter((o) => o !== undefined && o !== id && colour[o] !== undefined).map((o) => colour[o]));
      let c = (id * 3) % GLOSS.length;
      while (near.has(c)) c = (c + 1) % GLOSS.length;
      colour[id] = c;
    });
    return { cols, rows, blocked, pieces: list, colour };
  }
  // Today's sizes: Easy 5×5, Normal 7×7, Expert 8×8, with today's share of brass studs.
  const TS = {
    easy: { ...tessellate(5, 5, 11, 12), par: 4, moves: 2, time: 64, placed: 0.4 },
    normal: { ...tessellate(7, 7, 23, 16), par: 9, moves: 4, time: 55, placed: 0.45 },
    expert: { ...tessellate(8, 8, 41, 21), par: 12, moves: 6, time: 41, placed: 0.5 },
  };

  function pieceOutline(cells, cols, cell) {
    const set = new Set(cells), top = [], bottom = [], all = [];
    for (const i of cells) {
      const x = (i % cols) * cell, y = ((i / cols) | 0) * cell, cx = i % cols;
      if (!set.has(i - cols)) { top.push(`M ${x} ${y} h ${cell}`); all.push(`M ${x} ${y} h ${cell}`); }
      if (!set.has(i + cols)) { bottom.push(`M ${x} ${y + cell} h ${cell}`); all.push(`M ${x} ${y + cell} h ${cell}`); }
      if (cx === 0 || !set.has(i - 1)) all.push(`M ${x} ${y} v ${cell}`);
      if (cx === cols - 1 || !set.has(i + 1)) all.push(`M ${x + cell} ${y} v ${cell}`);
    }
    return { top: top.join(" "), bottom: bottom.join(" "), all: all.join(" ") };
  }

  function drawPiece(api, cells, cols, cell, colourIdx, inset = 2.5) {
    const c = GLOSS[colourIdx % GLOSS.length];
    const gid = `pc${colourIdx}`;
    if (!api.defs.querySelector(`#${api.id}-${gid}`)) api.lin(gid, [[0, c[0]], [0.5, c[1]], [1, c[2]]], 0, 0, 0.3, 1);
    const g = S("g", { filter: api.ref("piece") });
    for (const i of cells) g.append(S("rect", { x: (i % cols) * cell, y: ((i / cols) | 0) * cell, width: cell + 0.6, height: cell + 0.6, fill: api.ref(gid) }));
    const o = pieceOutline(cells, cols, cell);
    // Gloss: a bright band across each square's top, a soft spot, the block's lit top edge and shaded foot.
    for (const i of cells) {
      const x = (i % cols) * cell, y = ((i / cols) | 0) * cell;
      g.append(S("rect", { x: x + cell * 0.14, y: y + cell * 0.12, width: cell * 0.72, height: cell * 0.2, rx: cell * 0.1, fill: "#fff", opacity: 0.42 }));
      g.append(S("circle", { cx: x + cell * 0.28, cy: y + cell * 0.26, r: cell * 0.05, fill: "#fff", opacity: 0.8 }));
    }
    g.append(S("path", { d: o.all, stroke: c[2], "stroke-width": inset * 2, fill: "none", "stroke-linecap": "square" }));
    g.append(S("path", { d: o.top, stroke: "#fff", "stroke-opacity": 0.75, "stroke-width": 1.6, fill: "none", transform: at(0, inset + 0.8) }));
    g.append(S("path", { d: o.bottom, stroke: "#000", "stroke-opacity": 0.3, "stroke-width": 3, fill: "none", transform: at(0, -inset - 1.5) }));
    const xs = cells.map((i) => i % cols), ys = cells.map((i) => (i / cols) | 0);
    return { g, bb: { x: Math.min(...xs), y: Math.min(...ys) } };
  }

  function placedSet(d, state) {
    const n = d.pieces.length;
    const placedN = state === "win" ? n : Math.round(n * d.placed);
    const order = shuffle([...Array(n).keys()], rng(n * 7));
    return { placed: new Set(order.slice(0, placedN)), order, placedN };
  }

  function stud(api, b, x, y, cell) {
    // Today's brass stud, lit: a seat sunk into the cream, the polished dome, its shadow falling down the board.
    b.append(S("ellipse", { cx: x + cell / 2 + cell * 0.03, cy: y + cell / 2 + cell * 0.1, rx: cell * 0.2, ry: cell * 0.12, fill: "#5a4220", opacity: 0.35, filter: api.ref("soft") }));
    b.append(S("circle", { cx: x + cell / 2, cy: y + cell / 2, r: cell * 0.24, fill: "#b8ab95", opacity: 0.55 }));
    b.append(S("circle", { cx: x + cell / 2, cy: y + cell / 2, r: cell * 0.2, fill: api.ref("brass") }));
    b.append(S("ellipse", { cx: x + cell * 0.44, cy: y + cell * 0.42, rx: cell * 0.07, ry: cell * 0.05, fill: "#fffbe8", opacity: 0.95 }));
  }

  function tsBoard(d, cell, state) {
    const rim = 10, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("frame", [[0, "#f4efe6"], [1, "#bdb4a5"]]);
    api.lin("creamCell", [[0, "#f3eee6"], [1, "#e1d9cc"]]);
    api.rad("brass", [[0, "#fff2c4"], [0.35, "#e0b25b"], [0.75, "#9a6a22"], [1, "#4e320b"]], 0.38, 0.32, 0.7);
    api.lin("band", [[0, "#fff", 0], [0.5, "#fff", 0.8], [1, "#fff", 0]], 0, 0, 1, 0);
    api.shadow("piece", cell * 0.07, cell * 0.06, 0.45, "#3b2a12");
    api.shadow("lift", cell * 0.26, cell * 0.14, 0.45, "#3b2a12");
    api.blur("soft", cell * 0.05);
    const root = api.root;
    root.append(S("rect", { x: 0, y: 3, width: W + rim * 2, height: Hh + rim * 2, rx: 14, fill: "#000", opacity: 0.5, filter: api.ref("soft") }));
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 14, fill: api.ref("frame") }));
    root.append(S("rect", { x: 1, y: 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 13, fill: "none", stroke: "#fff", "stroke-opacity": 0.8 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    // Today's cream squares, each with a bevel: a light top-left edge, a shaded bottom-right.
    for (let i = 0; i < d.cols * d.rows; i++) {
      const x = (i % d.cols) * cell, y = ((i / d.cols) | 0) * cell;
      b.append(S("rect", { x: x + 0.5, y: y + 0.5, width: cell - 1, height: cell - 1, rx: 2, fill: api.ref("creamCell") }));
      b.append(S("path", { d: `M ${x + 1.5} ${y + cell - 1.5} V ${y + 1.5} H ${x + cell - 1.5}`, stroke: "#fff", "stroke-opacity": 0.9, fill: "none" }));
      b.append(S("path", { d: `M ${x + 1.5} ${y + cell - 1} H ${x + cell - 1} V ${y + 1.5}`, stroke: "#a99d88", "stroke-opacity": 0.7, fill: "none" }));
    }
    topLight(api, b, W, Hh, 0.35);
    for (const i of d.blocked) stud(api, b, (i % d.cols) * cell, ((i / d.cols) | 0) * cell, cell);
    const { placed } = placedSet(d, state);
    const empty = [];
    d.pieces.forEach((cells, id) => {
      if (!placed.has(id)) { empty.push(...cells); return; }
      const p = drawPiece(api, cells, d.cols, cell, d.colour[id]);
      if (state === "win") {
        p.g.classList.add("svgfx");
        p.g.style.animation = "ts-lock 4s ease-out infinite";
        p.g.style.animationDelay = `${(p.bb.x + p.bb.y) * 0.035}s`;
      }
      b.append(p.g);
    });
    if (state === "win") {
      api.def(S("clipPath", { id: `${api.id}-bclip` }, S("rect", { width: W, height: Hh })));
      const band = S("rect", { x: 0, y: -Hh * 0.3, width: W * 0.35, height: Hh * 1.6, fill: api.ref("band"), transform: "rotate(18)" });
      const mover = S("g", { class: "svgfx" });
      mover.style.animation = "ts-sweep 4s ease-in-out infinite";
      mover.append(band);
      b.append(S("g", { "clip-path": `url(#${api.id}-bclip)`, style: "mix-blend-mode: screen" }, mover));
    }
    if (state === "loss") {
      // Today's "gaps left": every empty square outlined.
      for (const i of empty) {
        const x = (i % d.cols) * cell, y = ((i / d.cols) | 0) * cell;
        const r = S("rect", { x: x + 3, y: y + 3, width: cell - 6, height: cell - 6, rx: 4, fill: "#FF3B5C", "fill-opacity": 0.16, stroke: "#E5243F", "stroke-width": 2.5 });
        r.style.animation = "pulse 1.2s ease-in-out infinite";
        b.append(r);
      }
    } else if (state !== "win") {
      // The piece under the finger: lifted, with a deeper shadow; its landing squares dashed.
      const lift = d.pieces.findIndex((_, id) => !placed.has(id));
      if (lift >= 0) {
        for (const i of d.pieces[lift]) b.append(S("rect", { x: (i % d.cols) * cell + 4, y: ((i / d.cols) | 0) * cell + 4, width: cell - 8, height: cell - 8, rx: 4, fill: "#000", "fill-opacity": 0.06, stroke: "#6d6250", "stroke-opacity": 0.6, "stroke-dasharray": "4 3" }));
        const p = drawPiece(api, d.pieces[lift], d.cols, cell, d.colour[lift]);
        p.g.setAttribute("filter", api.ref("lift"));
        b.append(S("g", { transform: `translate(${cell * 0.08} ${-cell * 0.4})` }, p.g));
      }
    }
    const el = wrap(api, W + rim * 2, Hh + rim * 2);
    el.dataset.gaps = empty.length;
    return el;
  }

  /* Today's big tray shelf under the board, lit: a dark shelf with a lip of light, pieces sitting on it with shadows. */
  function tsTray(dock, d, state, trayH) {
    const { placed, order, placedN } = placedSet(d, state);
    const lifted = state !== "win" && state !== "loss" ? d.pieces.findIndex((_, id) => !placed.has(id)) : -1;
    const left = order.slice(placedN).filter((id) => id !== lifted);
    const shelf = H("div", "");
    shelf.style.cssText = `height:${trayH}px;border-radius:14px;background:linear-gradient(#1d1f2a,#111219);box-shadow:inset 0 1px 0 rgb(255 255 255 / 0.12),inset 0 -10px 18px rgb(0 0 0 / 0.5),0 6px 14px rgb(0 0 0 / 0.45);
      display:grid;grid-template-columns:repeat(4,1fr);align-items:center;justify-items:center;padding:8px 6px;gap:4px`;
    const spans = left.map((id) => { const cs = d.pieces[id]; const xs = cs.map((i) => i % d.cols), ys = cs.map((i) => (i / d.cols) | 0); return [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1]; });
    const tc = Math.min(20, Math.floor(Math.min(64 / Math.max(1, ...spans.map((s) => s[0])), (trayH / 2 - 14) / Math.max(1, ...spans.map((s) => s[1])))));
    if (!left.length) { shelf.style.display = "flex"; shelf.style.justifyContent = "center"; shelf.innerHTML = `<span class="hint">Every piece placed</span>`; }
    left.forEach((id) => {
      const cells = d.pieces[id];
      const xs = cells.map((i) => i % d.cols), ys = cells.map((i) => (i / d.cols) | 0);
      const mx = Math.min(...xs), my = Math.min(...ys);
      const w = (Math.max(...xs) - mx + 1) * tc, h = (Math.max(...ys) - my + 1) * tc;
      const api = svg(w, h);
      api.shadow("piece", 3, 2, 0.6);
      const p = drawPiece(api, cells, d.cols, tc, d.colour[id], 1.4);
      api.root.append(S("g", { transform: at(-mx * tc, -my * tc), opacity: state === "loss" ? 0.45 : 1 }, p.g));
      shelf.append(api.root);
    });
    dock.append(shelf);
    undoReset(dock);
  }

  GAMES.tessellate = {
    name: "Tessellate", endLevel: "normal",
    build(level, state) {
      const d = TS[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 3 : d.moves;
      const free = d.cols * d.rows - d.blocked.size;
      const { placed } = placedSet(d, state);
      const covered = d.pieces.reduce((n, cs, id) => n + (placed.has(id) ? cs.length : 0), 0);
      const trayH = 100;
      return {
        cols: d.cols, rows: d.rows, rim: 8, dockH: trayH + 10 + 52 + 20, moves, par: d.par, time: state === "win" ? 14 : state === "loss" ? 0 : d.time, total: 75,
        goal: "Fit every piece", progress: ["Progress", `${covered} / ${free} covered`],
        board: (cell) => tsBoard(d, cell, state),
        dock: (dock) => tsTray(dock, d, state, trayH),
        juice: state === "win" ? { kind: "win", text: "Locked in", x: (c, b) => W_(b) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: `${free - covered} gaps left`, still: true, x: (c, b) => W_(b) / 2, y: () => -14 } : null,
      };
    },
  };

  /* ============================================================== PIPELINE */
  const DV = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const OPP = { N: "S", S: "N", E: "W", W: "E" };
  const ROT = { N: "E", E: "S", S: "W", W: "N" };

  /* Today's puzzle: every tile is a pipe, and all of them join one network fed by the valve. A random spanning tree
     from the source gives each tile its arms; the mid-play pictures turn some tiles away. */
  function pipeLevel(cols, rows, seed, wrongShare) {
    const r = rng(seed);
    const src = [Math.floor(cols / 2) - (cols % 2 ? 0 : 1), Math.floor(rows / 2)];
    const conn = new Map(), parent = new Map(), depth = new Map();
    const k = (x, y) => x + "," + y;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) conn.set(k(x, y), []);
    const seen = new Set([k(...src)]), stack = [src];
    depth.set(k(...src), 0);
    while (stack.length) {
      const cur = stack[stack.length - 1];
      const opts = shuffle(["N", "E", "S", "W"], r).filter((dn) => {
        const nx = cur[0] + DV[dn][0], ny = cur[1] + DV[dn][1];
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(k(nx, ny)) && conn.get(k(...cur)).length < 3;
      });
      if (!opts.length || (stack.length > 3 && r() < 0.18)) { stack.pop(); continue; }
      const dn = opts[0], nx = cur[0] + DV[dn][0], ny = cur[1] + DV[dn][1];
      conn.get(k(...cur)).push(dn); conn.get(k(nx, ny)).push(OPP[dn]);
      parent.set(k(nx, ny), OPP[dn]); depth.set(k(nx, ny), depth.get(k(...cur)) + 1);
      seen.add(k(nx, ny)); stack.push([nx, ny]);
    }
    if (seen.size < cols * rows) return pipeLevel(cols, rows, seed + 101, wrongShare);
    const keys = [...conn.keys()].filter((q) => q !== k(...src));
    const wrong = new Set(shuffle(keys, r).slice(0, Math.round(keys.length * wrongShare)));
    // The loss's break: one tile on a long branch, a few steps out from the source.
    const far = keys.filter((q) => depth.get(q) >= 3 && depth.get(q) <= 6 && conn.get(q).length === 2);
    const brk = far[Math.floor(r() * far.length)] ?? keys[0];
    return { cols, rows, src, conn, parent, depth, wrong, brk };
  }
  // Today's sizes: Easy 5×5, Normal 7×7, Expert 8×11.
  const PL = {
    easy: { ...pipeLevel(5, 5, 5, 0.35), par: 17, moves: 6, time: 61 },
    normal: { ...pipeLevel(7, 7, 9, 0.45), par: 60, moves: 14, time: 53 },
    expert: { ...pipeLevel(8, 11, 21, 0.5), par: 110, moves: 22, time: 39 },
  };

  function turned(conn) { return conn.map((c) => ROT[c]); }
  function reachFrom(d, conns) {
    // The tiles water reaches from the valve: arms that meet an arm of the next tile.
    const k = (x, y) => x + "," + y;
    const lit = new Set([k(...d.src)]), q = [d.src];
    while (q.length) {
      const [x, y] = q.shift();
      for (const dn of conns.get(k(x, y))) {
        const nx = x + DV[dn][0], ny = y + DV[dn][1], nk = k(nx, ny);
        if (!conns.has(nk) || lit.has(nk) || !conns.get(nk).includes(OPP[dn])) continue;
        lit.add(nk); q.push([nx, ny]);
      }
    }
    return lit;
  }

  function plBoard(d, cell, state) {
    const rim = 8, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    const tw = cell * 0.3;
    api.lin("plate", [[0, "#3a3f49"], [1, "#22262e"]]);
    api.lin("frame", [[0, "#2a2e37"], [1, "#121419"]]);
    // Steel across the pipe: bright where the light falls, dark underneath (today's grey steel, lit).
    api.lin("steelH", [[0, "#5d636e"], [0.18, "#eef1f5"], [0.42, "#aab1bc"], [0.75, "#5f6672"], [1, "#2a2e35"]], 0, 0, 0, 1);
    api.lin("steelV", [[0, "#5d636e"], [0.18, "#eef1f5"], [0.42, "#aab1bc"], [0.75, "#5f6672"], [1, "#2a2e35"]], 0, 0, 1, 0);
    api.lin("collarH", [[0, "#3b4049"], [0.2, "#f7f9fb"], [0.5, "#9aa2ae"], [1, "#30343c"]], 0, 0, 0, 1);
    api.lin("collarV", [[0, "#3b4049"], [0.2, "#f7f9fb"], [0.5, "#9aa2ae"], [1, "#30343c"]], 0, 0, 1, 0);
    api.rad("hub", [[0, "#f5f7fa"], [0.45, "#a4abb6"], [1, "#3a3f48"]], 0.38, 0.32, 0.7);
    api.rad("wheel", [[0, "#ff9a8a"], [0.5, "#e2321f"], [1, "#6e0e05"]], 0.4, 0.3, 0.75);
    api.shadow("pipe", cell * 0.05, cell * 0.035, 0.7);
    api.glow("liq", cell * 0.07, 1.1);
    api.inner("sunk", 1.5, 1.5, 0.7);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 12, fill: api.ref("frame") }));
    root.append(S("rect", { x: 0.5, y: 0.5, width: W + rim * 2 - 1, height: Hh + rim * 2 - 1, rx: 11.5, fill: "none", stroke: "#fff", "stroke-opacity": 0.12 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    const k = (x, y) => x + "," + y;
    // Current arms: the mid-play pictures have tiles turned away; the loss turns only the break; the win none.
    const conns = new Map();
    for (const [key, c] of d.conn) {
      const wrong = state === "win" ? false : state === "loss" ? key === d.brk : d.wrong.has(key);
      conns.set(key, wrong ? turned(c) : c);
    }
    const lit = state === "win" ? new Set(d.conn.keys()) : reachFrom(d, conns);
    const maxDepth = Math.max(...d.depth.values());
    const mid = { N: [0.5, 0], S: [0.5, 1], E: [1, 0.5], W: [0, 0.5] };
    for (const [key, conn] of conns) {
      const [x, y] = key.split(",").map(Number);
      const g = S("g", { transform: at(x * cell, y * cell) });
      // Today's dark steel plate, bevelled.
      g.append(S("rect", { x: 1.5, y: 1.5, width: cell - 3, height: cell - 3, rx: cell * 0.14, fill: api.ref("plate"), filter: api.ref("sunk") }));
      g.append(S("path", { d: `M ${3} ${cell - 4} V ${3 + cell * 0.1} Q 3 3 ${3 + cell * 0.1} 3 H ${cell - 4}`, stroke: "#fff", "stroke-opacity": 0.14, fill: "none" }));
      const pipes = S("g", { filter: api.ref("pipe") });
      for (const c of conn) {
        const horiz = c === "E" || c === "W";
        const [ex, ey] = mid[c];
        const x0 = horiz ? Math.min(0.5, ex) * cell : cell / 2 - tw / 2, y0 = horiz ? cell / 2 - tw / 2 : Math.min(0.5, ey) * cell;
        pipes.append(S("rect", { x: x0, y: y0, width: horiz ? cell / 2 : tw, height: horiz ? tw : cell / 2, fill: api.ref(horiz ? "steelH" : "steelV") }));
        // The fitting where the pipe meets the tile's edge: a collar with two ridges, as today.
        const cw = cell * 0.13, ch = tw * 1.45;
        const cx = horiz ? (c === "E" ? cell - cw - 1 : 1) : cell / 2 - ch / 2, cy = horiz ? cell / 2 - ch / 2 : (c === "S" ? cell - cw - 1 : 1);
        pipes.append(S("rect", { x: cx, y: cy, width: horiz ? cw : ch, height: horiz ? ch : cw, rx: 2, fill: api.ref(horiz ? "collarH" : "collarV") }));
        pipes.append(S("line", horiz ? { x1: cx + cw * 0.5, y1: cy + 1, x2: cx + cw * 0.5, y2: cy + ch - 1 } : { x1: cx + 1, y1: cy + cw * 0.5, x2: cx + ch - 1, y2: cy + cw * 0.5 }, ));
        pipes.lastChild.setAttribute("stroke", "#1c1f25"); pipes.lastChild.setAttribute("stroke-opacity", 0.55);
      }
      // The joint: a turned steel hub with its bolt.
      const hr = conn.length > 2 ? tw * 0.85 : tw * 0.72;
      pipes.append(S("circle", { cx: cell / 2, cy: cell / 2, r: hr, fill: api.ref("hub") }));
      pipes.append(S("circle", { cx: cell / 2, cy: cell / 2, r: hr * 0.42, fill: "#2b2f37", stroke: "#cfd5dd", "stroke-width": 1 }));
      g.append(pipes);
      if (lit.has(key)) {
        // Water seen through a glass seam along the lit pipes, flowing outward from the valve.
        const from = d.parent.get(key);
        const order = from ? [from, ...conn.filter((c) => c !== from)] : conn;
        const water = S("g");
        for (const c of order) {
          const [ex, ey] = mid[c];
          const inward = c === from;
          const path = inward ? `M ${ex * cell} ${ey * cell} L ${cell / 2} ${cell / 2}` : `M ${cell / 2} ${cell / 2} L ${ex * cell} ${ey * cell}`;
          water.append(S("path", { d: path, stroke: "#1aa7ff", "stroke-width": tw * 0.5, "stroke-linecap": "round", filter: api.ref("liq"), opacity: 0.9 }));
          const core = S("path", { d: path, stroke: "#dff7ff", "stroke-width": tw * 0.16, "stroke-linecap": "round", "stroke-dasharray": `${cell * 0.12} ${cell * 0.16}` });
          core.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -cell * 0.28 }], { duration: 600, iterations: Infinity });
          water.append(core);
        }
        water.append(S("circle", { cx: cell / 2, cy: cell / 2, r: tw * 0.32, fill: "#7fdcff", filter: api.ref("liq") }));
        if (state === "win") {
          const t = 0.08 + 0.62 * (d.depth.get(key) / maxDepth);
          water.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: t }, { opacity: 1, offset: Math.min(0.97, t + 0.06) }, { opacity: 1, offset: 1 }], { duration: 4000, iterations: Infinity });
        }
        g.append(water);
        // The lit tile glows faintly blue, as today's connected tiles do.
        g.append(S("rect", { x: 1.5, y: 1.5, width: cell - 3, height: cell - 3, rx: cell * 0.14, fill: "#2aa8ff", opacity: 0.1 }));
      }
      if (key === k(...d.src)) {
        // Today's red valve wheel, lit: a glossy rim, spokes, a hub.
        const wg = S("g", { filter: api.ref("pipe") });
        wg.append(S("circle", { cx: cell / 2, cy: cell / 2, r: cell * 0.3, fill: "none", stroke: api.ref("wheel"), "stroke-width": cell * 0.09 }));
        for (let s = 0; s < 4; s++) wg.append(S("line", { x1: cell / 2, y1: cell / 2, x2: cell / 2 + Math.cos(s * Math.PI / 2 + 0.4) * cell * 0.29, y2: cell / 2 + Math.sin(s * Math.PI / 2 + 0.4) * cell * 0.29, stroke: "#c42614", "stroke-width": cell * 0.05 }));
        wg.append(S("circle", { cx: cell / 2, cy: cell / 2, r: cell * 0.09, fill: api.ref("wheel") }));
        wg.append(S("path", { d: `M ${cell * 0.28} ${cell * 0.38} A ${cell * 0.3} ${cell * 0.3} 0 0 1 ${cell * 0.5} ${cell * 0.2}`, stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 1.6, fill: "none" }));
        g.append(wg);
      }
      b.append(g);
    }
    if (state === "loss") {
      // The flow stops at the break: the turned tile ringed red, water dripping from the open arm behind it.
      const [x, y] = d.brk.split(",").map(Number);
      const ring = S("rect", { x: x * cell + 2, y: y * cell + 2, width: cell - 4, height: cell - 4, rx: cell * 0.16, fill: "none", stroke: "#FF3B5C", "stroke-width": 3 });
      ring.style.animation = "pulse 1.1s ease-in-out infinite";
      b.append(ring);
      const from = d.parent.get(d.brk);
      const ex = x * cell + mid[from][0] * cell, ey = y * cell + mid[from][1] * cell;
      for (let q = 0; q < 3; q++) {
        const drop = S("ellipse", { cx: ex, cy: ey + 2, rx: 2.6, ry: 3.6, fill: "#5ccaff", filter: api.ref("liq"), class: "svgfx" });
        drop.style.setProperty("--dy", `${cell * 0.5}px`);
        drop.style.animation = `pl-drip 1.2s ease-in ${q * 0.4}s infinite`;
        b.append(drop);
      }
      b.append(S("ellipse", { cx: ex, cy: ey + cell * 0.55, rx: cell * 0.24, ry: cell * 0.06, fill: "#5ccaff", opacity: 0.5, filter: api.ref("liq") }));
    }
    const el = wrap(api, W + rim * 2, Hh + rim * 2);
    const [bx, by] = d.brk.split(",").map(Number);
    el.dataset.bx = rim + bx * cell + cell / 2; el.dataset.by = rim + by * cell;
    el.dataset.lit = lit.size;
    return el;
  }

  GAMES.pipeline = {
    name: "Pipeline", endLevel: "normal",
    build(level, state) {
      const d = PL[level];
      const total = d.cols * d.rows;
      const moves = state === "win" ? d.par - 3 : state === "loss" ? d.par + 6 : d.moves;
      let litN = 0;
      return {
        cols: d.cols, rows: d.rows, rim: 8, dockH: 66, moves, par: d.par, unit: "turns", time: state === "win" ? 17 : state === "loss" ? 0 : d.time, total: 75,
        goal: "Connect every pipe to the source",
        get progress() { return ["Progress", state === "win" ? `${total} / ${total} connected` : `<span data-litn>…</span> / ${total} connected`]; },
        board: (cell) => { const el = plBoard(d, cell, state); litN = Number(el.dataset.lit); return el; },
        dock: (dock) => undoReset(dock),
        after(el) { const s = el.querySelector("[data-litn]"); if (s) s.textContent = litN; },
        juice: state === "win" ? { kind: "win", text: "Flowing", x: (c, b) => W_(b) / 2, y: () => -14, delay: "0.4s" }
          : state === "loss" ? { kind: "loss", text: "Leak", still: true, x: (c, b) => Number(b.dataset.bx) + (Number(b.dataset.bx) > W_(b) / 2 ? -c * 1.1 : c * 1.1), y: (c, b) => Number(b.dataset.by) + c * 0.5 } : null,
      };
    },
  };

  /* ============================================================== CHROMA LINES */
  // Today's glossy balls, each colour with its own white mark (so colour is never alone).
  const INKS = ["#FF4D6D", "#3FA9FF", "#4CD964", "#FFD23F", "#B266FF", "#FF8C2B", "#2EE6D6", "#FF6AD5", "#E8EEF9", "#8CF25B", "#C98A4B", "#6C7CFF", "#FF5A3C", "#9AE6FF"];
  const MARKS = ["chev", "diamond", "plus", "ring", "tri", "x", "bars", "square", "dot", "star", "chev", "diamond", "plus", "tri"];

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
  function chromaLevel(cols, rows, seed, bridges, oneways, maxLen) {
    for (let s2 = seed; s2 < seed + 400; s2++) {
      const lv = chromaTry(cols, rows, s2, bridges, oneways, maxLen);
      if (lv.bridges.length === bridges && lv.oneway.length === oneways) return lv;
    }
    throw new Error("chroma level");
  }
  function chromaTry(cols, rows, seed, bridges, oneways, maxLen) {
    const r = rng(seed + 1);
    const path = backbite(cols, rows, seed, cols * rows * 40);
    let lines = [];
    let i = 0;
    while (i < path.length) {
      let len = 3 + Math.floor(r() * (maxLen - 2));
      if (path.length - (i + len) < 3) len = path.length - i;
      lines.push(path.slice(i, i + len));
      i += len;
    }
    const key = (p) => p[0] + "," + p[1];
    const bridgeCells = [];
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
          if (LA.length + LB.length + 1 > maxLen * 2) continue;
          const A = iA === 0 ? LA.slice().reverse() : LA.slice();
          const B = iB === 0 ? LB.slice() : LB.slice().reverse();
          lines = lines.filter((_, k) => k !== pA && k !== pB).concat([A.concat([x], B)]);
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
  // Today's sizes: Easy 6×6 (5 pairs), Normal 9×9 (about 11), Expert 9×13 (about 14). Bridges and one-ways from Normal.
  const CL = {
    easy: { ...chromaLevel(6, 6, 3, 0, 0, 9), par: 5, moves: 2, time: 60, prog: 0.4 },
    normal: { ...chromaLevel(9, 9, 7, 1, 2, 10), par: 11, moves: 4, time: 52, prog: 0.35 },
    expert: { ...chromaLevel(9, 13, 19, 2, 2, 11), par: 14, moves: 5, time: 40, prog: 0.3 },
  };

  function markPath(kind, cx, cy, s) {
    // A ball's white mark, as today's balls carry one (s: half its size).
    switch (kind) {
      case "chev": return `M ${cx - s} ${cy - s * 0.4} L ${cx} ${cy + s * 0.5} L ${cx + s} ${cy - s * 0.4}`;
      case "diamond": return `M ${cx} ${cy - s} L ${cx + s} ${cy} L ${cx} ${cy + s} L ${cx - s} ${cy} Z`;
      case "plus": return `M ${cx - s} ${cy} H ${cx + s} M ${cx} ${cy - s} V ${cy + s}`;
      case "x": return `M ${cx - s * 0.8} ${cy - s * 0.8} L ${cx + s * 0.8} ${cy + s * 0.8} M ${cx + s * 0.8} ${cy - s * 0.8} L ${cx - s * 0.8} ${cy + s * 0.8}`;
      case "tri": return `M ${cx} ${cy - s} L ${cx + s} ${cy + s * 0.7} L ${cx - s} ${cy + s * 0.7} Z`;
      case "bars": return `M ${cx - s * 0.5} ${cy - s} V ${cy + s} M ${cx + s * 0.5} ${cy - s} V ${cy + s}`;
      case "square": return `M ${cx - s * 0.75} ${cy - s * 0.75} h ${s * 1.5} v ${s * 1.5} h ${-s * 1.5} Z`;
      case "ring": return `M ${cx - s * 0.8} ${cy} a ${s * 0.8} ${s * 0.8} 0 1 0 ${s * 1.6} 0 a ${s * 0.8} ${s * 0.8} 0 1 0 ${-s * 1.6} 0`;
      case "star": return `M ${cx} ${cy - s} L ${cx + s * 0.3} ${cy - s * 0.2} L ${cx + s} ${cy} L ${cx + s * 0.3} ${cy + s * 0.2} L ${cx} ${cy + s} L ${cx - s * 0.3} ${cy + s * 0.2} L ${cx - s} ${cy} L ${cx - s * 0.3} ${cy - s * 0.2} Z`;
      default: return `M ${cx - s * 0.35} ${cy} a ${s * 0.35} ${s * 0.35} 0 1 0 ${s * 0.7} 0 a ${s * 0.35} ${s * 0.35} 0 1 0 ${-s * 0.7} 0`;
    }
  }

  function chromaGlyphs(api, cell, kind, opts = {}) {
    // The two new squares, as round 1 mocked them (the legend draws the same art).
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
      for (const q of [0, 1]) arrows.append(S("path", { d: `M ${cell * (0.3 + q * 0.2)} ${cell * 0.32} l ${cell * 0.16} ${cell * 0.18} l ${-cell * 0.16} ${cell * 0.18}`, fill: "none",
        stroke: opts.lit ?? "#9fb0d6", "stroke-width": Math.max(2, cell * 0.07), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: opts.lit ? 1 : 0.85 }));
      g.append(arrows);
    }
    return g;
  }

  function clDefs(api, cell) {
    api.lin("cellCL", [[0, "#24262f"], [1, "#16171d"]]);
    api.lin("frameCL", [[0, "#2a2c35"], [1, "#0e0f13"]]);
    api.lin("deck", [[0, "#e7ecf6"], [0.5, "#a3adc2"], [1, "#5c667c"]]);
    api.lin("plateCL", [[0, "#343849"], [1, "#1c1e28"]]);
    api.shadow("deckShadow", cell * 0.05, cell * 0.05, 0.75);
    api.inner("sunkCL", 1.5, 1.5, 0.8);
    api.glow("lineGlow", cell * 0.14, 1.3);
    api.shadow("dot", cell * 0.05, cell * 0.05, 0.7);
  }

  /* A glossy ball (today's), lit from the top left: a deep body, a rim light below, a bright spot, its mark. */
  function ball(api, parent, cx, cy, rr, ink, mark) {
    const gid = "b" + ink.slice(1);
    if (!api.defs.querySelector(`#${api.id}-${gid}`)) api.rad(gid, [[0, "#ffffff"], [0.18, ink], [0.75, ink], [1, "#000"]], 0.36, 0.3, 0.75);
    const g = S("g", { filter: api.ref("dot") });
    g.append(S("circle", { cx, cy, r: rr, fill: api.ref(gid) }));
    g.append(S("path", { d: `M ${cx - rr * 0.7} ${cy + rr * 0.45} A ${rr * 0.85} ${rr * 0.85} 0 0 0 ${cx + rr * 0.7} ${cy + rr * 0.45}`, stroke: "#fff", "stroke-opacity": 0.35, "stroke-width": 1.2, fill: "none" }));
    g.append(S("path", { d: markPath(mark, cx, cy, rr * 0.42), stroke: "#fff", "stroke-width": Math.max(1.6, rr * 0.17), fill: mark === "diamond" || mark === "tri" || mark === "square" || mark === "star" ? "#fff" : "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.95 }));
    g.append(S("ellipse", { cx: cx - rr * 0.38, cy: cy - rr * 0.44, rx: rr * 0.22, ry: rr * 0.13, fill: "#fff", opacity: 0.85, transform: `rotate(-30 ${cx - rr * 0.38} ${cy - rr * 0.44})` }));
    parent.append(g);
    return g;
  }

  function clBoard(d, cell, state) {
    const rim = 8, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    clDefs(api, cell);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 12, fill: api.ref("frameCL") }));
    root.append(S("rect", { x: 0.5, y: 0.5, width: W + rim * 2 - 1, height: Hh + rim * 2 - 1, rx: 11.5, fill: "none", stroke: "#fff", "stroke-opacity": 0.14 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    // Today's dark squares, each bevelled and lit from above.
    for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) {
      b.append(S("rect", { x: x * cell + 1, y: y * cell + 1, width: cell - 2, height: cell - 2, rx: cell * 0.12, fill: api.ref("cellCL") }));
      b.append(S("path", { d: `M ${x * cell + 2} ${y * cell + cell * 0.5} V ${y * cell + 2 + cell * 0.1} Q ${x * cell + 2} ${y * cell + 2} ${x * cell + 2 + cell * 0.1} ${y * cell + 2} H ${x * cell + cell - 3}`, stroke: "#fff", "stroke-opacity": 0.08, fill: "none" }));
    }
    topLight(api, b, W, Hh, 0.08);
    const key = (p) => p[0] + "," + p[1];
    const bridgeKeys = new Set(d.bridges.map(key));
    for (const o of d.oneway) b.append(S("g", { transform: at(o.cell[0] * cell, o.cell[1] * cell) }, chromaGlyphs(api, cell, "oneway", { dir: o.dir })));
    const n = d.lines.length;
    const shown = d.lines.map((ln, li) => {
      if (state === "win") return ln.length;
      if (state === "loss") return li < n - 2 ? ln.length : li === n - 2 ? Math.ceil(ln.length * 0.5) : 1;
      const done = Math.floor(n * d.prog);
      return li < done ? ln.length : li === done ? Math.ceil(ln.length * 0.55) : 1;
    });
    const centre = (p) => [p[0] * cell + cell / 2, p[1] * cell + cell / 2];
    const drawLine = (ln, li, count, layer) => {
      const pts = ln.slice(0, count);
      if (pts.length < 2) return;
      const dd = pts.map((p, q) => `${q ? "L" : "M"} ${centre(p)[0]} ${centre(p)[1]}`).join(" ");
      const ink = INKS[li % INKS.length];
      const g = S("g");
      // Today's neon tube: a glow, the coloured tube, a bright core.
      const glow = S("path", { d: dd, stroke: ink, "stroke-width": cell * 0.36, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", filter: api.ref("lineGlow"), opacity: 0.55 });
      if (state === "win") { glow.style.animation = `cl-glow 4s ease-in-out ${li * 0.14}s infinite`; glow.style.opacity = 0; }
      g.append(glow);
      g.append(S("path", { d: dd, stroke: ink, "stroke-width": cell * 0.26, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
      g.append(S("path", { d: dd, stroke: "#fff", "stroke-opacity": 0.55, "stroke-width": cell * 0.07, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", transform: at(-cell * 0.02, -cell * 0.04) }));
      layer.append(g);
    };
    const under = S("g"), decks = S("g"), over = S("g");
    b.append(under, decks, over);
    d.lines.forEach((ln, li) => {
      const bi = ln.findIndex((p) => bridgeKeys.has(key(p)));
      const vertAt = bi > 0 && ln[bi - 1][0] === ln[bi][0];
      drawLine(ln, li, shown[li], vertAt ? under : over);
    });
    for (const p of d.bridges) decks.append(S("g", { transform: at(p[0] * cell, p[1] * cell) }, chromaGlyphs(api, cell, "bridge")));
    // The hybrid ends: today's glossy ball at the start; at the end the same ball, smaller, seated in round 1's ring.
    d.lines.forEach((ln, li) => {
      const ink = INKS[li % INKS.length], mark = MARKS[li % MARKS.length];
      const complete = shown[li] === ln.length;
      const [ax, ay] = centre(ln[0]), [zx, zy] = centre(ln[ln.length - 1]);
      ball(api, over, ax, ay, cell * 0.36, ink, mark);
      over.append(S("circle", { cx: zx, cy: zy, r: cell * 0.4, fill: "#0b0c10", stroke: ink, "stroke-width": Math.max(2, cell * 0.08) }));
      ball(api, over, zx, zy, cell * 0.27, ink, mark);
      if (state === "loss" && !complete) {
        for (const [cx, cy] of [[ax, ay], [zx, zy]]) {
          const pr = S("circle", { cx, cy, r: cell * 0.46, fill: "none", stroke: ink, "stroke-width": 3, class: "svgfx" });
          pr.style.animation = "pulse-scale 0.9s ease-in-out infinite";
          over.append(pr);
        }
      }
    });
    for (const o of d.oneway) {
      const ln = d.lines[o.line];
      const pi = ln.findIndex((p) => key(p) === key(o.cell));
      if (pi > 0 && shown[o.line] > pi + 1) over.append(S("g", { transform: at(o.cell[0] * cell, o.cell[1] * cell) }, chromaGlyphs(api, cell, "oneway", { dir: o.dir, lit: "#fff" })));
    }
    const el = wrap(api, W + rim * 2, Hh + rim * 2);
    el.dataset.done = shown.filter((s, i) => s === d.lines[i].length).length;
    return el;
  }

  GAMES.chroma = {
    name: "Chroma Lines", endLevel: "normal",
    build(level, state) {
      const d = CL[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 2 : d.moves;
      const n = d.lines.length;
      const done = state === "win" ? n : state === "loss" ? n - 2 : Math.floor(n * d.prog);
      return {
        cols: d.cols, rows: d.rows, rim: 8, dockH: 66, moves, par: d.par, unit: "lines", time: state === "win" ? 19 : state === "loss" ? 0 : d.time, total: 75,
        goal: "Join every pair, fill every square", progress: ["Progress", `${done} / ${n} pairs`],
        board: (cell) => clBoard(d, cell, state),
        dock: (dock) => undoReset(dock),
        juice: state === "win" ? { kind: "win", text: "All lit", x: (c, b) => W_(b) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: "2 not joined", still: true, x: (c, b) => W_(b) / 2, y: () => -14 } : null,
      };
    },
    legend() {
      const out = [];
      for (const kind of ["bridge", "oneway"]) {
        const api = svg(56, 56);
        clDefs(api, 56);
        api.root.append(S("rect", { width: 56, height: 56, rx: 8, fill: api.ref("cellCL") }));
        if (kind === "bridge") {
          api.root.append(S("path", { d: "M 28 -6 L 28 62", stroke: "#3FA9FF", "stroke-width": 15, opacity: 0.9 }));
          api.root.append(chromaGlyphs(api, 56, "bridge"));
          api.root.append(S("path", { d: "M -6 28 L 62 28", stroke: "#FF4D6D", "stroke-width": 15 }));
          api.root.append(S("path", { d: "M -6 25 L 62 25", stroke: "#fff", "stroke-opacity": 0.5, "stroke-width": 4 }));
        } else {
          api.root.append(chromaGlyphs(api, 56, "oneway", { dir: "E" }));
        }
        out.push(api.root);
      }
      return out;
    },
  };

  window.PG.topLight = topLight;
})();
