/* Pattern galleries round 2: Gridlock. Today's look (grey frame, grey lot with its lanes drawn behind the cars, painted
   cars and trucks) lit and given depth, with round 1's polished gold car. Mockup only: lots are illustrative, not
   proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, rng, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;

  // Today's paints (red, blue, teal, green, lilac, white, grey, orange), each a lit three-stop gradient.
  const PAINTS = [
    ["#ff9a9a", "#de4a52", "#7a1620"], ["#9fd0ff", "#4b8fe0", "#173e78"], ["#a6f2e0", "#3fbf9f", "#125a4a"],
    ["#b9f0a0", "#55b84f", "#1d5a1e"], ["#ddc8ff", "#9a7ee6", "#43307e"], ["#ffffff", "#cdd3de", "#78829a"],
    ["#ffd3a0", "#ee8a2e", "#6e3a08"], ["#c3c9d6", "#7f879a", "#353b4a"],
  ];

  const GL = {
    easy: { cols: 6, rows: 6, exit: 2, gold: [0, 2], par: 6, moves: 3, time: 58,
      cars: [[3, 1, 3, "v"], [5, 0, 3, "v"], [1, 0, 2, "h"], [0, 4, 3, "h"], [4, 4, 2, "v"], [1, 5, 2, "h"], [2, 1, 2, "v"]] },
    normal: { cols: 7, rows: 7, exit: 3, gold: [0, 3], par: 14, moves: 8, time: 51,
      cars: [[2, 2, 2, "v"], [4, 3, 3, "v"], [0, 0, 3, "h"], [6, 0, 2, "v"], [0, 4, 2, "v"], [1, 6, 3, "h"], [2, 5, 2, "h"],
        [6, 3, 3, "v"], [3, 0, 2, "h"], [1, 4, 3, "h"], [4, 1, 2, "h"], [4, 6, 2, "h"]] },
    expert: { cols: 7, rows: 9, exit: 4, gold: [0, 4], par: 44, moves: 21, time: 38,
      cars: [[2, 4, 2, "v"], [3, 1, 2, "h"], [4, 4, 2, "v"], [6, 4, 2, "v"], [0, 1, 3, "v"], [1, 2, 2, "h"], [3, 6, 3, "h"],
        [0, 6, 2, "v"], [1, 7, 3, "h"], [5, 1, 2, "v"], [3, 2, 2, "v"], [4, 7, 3, "h"], [0, 5, 2, "h"], [0, 0, 3, "h"],
        [3, 0, 3, "h"], [6, 0, 2, "v"], [0, 8, 2, "h"], [2, 8, 3, "h"], [5, 8, 2, "h"]] },
  };
  // The finish on Expert's lot: the three cars that stood in the gold car's row slid out of it, the gold car at the gate.
  GL.win = { ...GL.expert, gold: [5, 4], moves: 41, time: 9,
    cars: GL.expert.cars.map((c, i) => (i === 0 ? [2, 5, 2, "v"] : i === 2 ? [4, 2, 2, "v"] : i === 3 ? [6, 5, 2, "v"] : c)) };
  GL.loss = { ...GL.expert, moves: 52, time: 0 };

  function checkLot(d) {
    const grid = new Map();
    const put = (x, y, who) => {
      if (x < 0 || y < 0 || x >= d.cols || y >= d.rows) console.warn("gridlock: car off the lot", who, x, y);
      const k = x + "," + y;
      if (grid.has(k)) console.warn("gridlock: overlap at", k, who, grid.get(k));
      grid.set(k, who);
    };
    put(d.gold[0], d.gold[1], "gold"); put(d.gold[0] + 1, d.gold[1], "gold");
    d.cars.forEach((c, i) => { for (let k = 0; k < c[2]; k++) put(c[0] + (c[3] === "h" ? k : 0), c[1] + (c[3] === "v" ? k : 0), i); });
  }

  function drawCar(api, cell, x, y, len, dir, paintId, opts = {}) {
    const w = dir === "h" ? len * cell : cell, h = dir === "h" ? cell : len * cell, p = cell * 0.09;
    const bw = w - 2 * p, bh = h - 2 * p, long = len >= 3;
    const outer = S("g", { transform: at(x * cell, y * cell) });
    const g = S("g");
    outer.append(g);
    if (opts.gold) g.append(S("ellipse", { cx: w / 2, cy: h / 2 + cell * 0.06, rx: w * 0.58, ry: h * 0.6, fill: "#F3C65A", opacity: 0.4, filter: api.ref("bigblur") }));
    // A soft contact shadow on the asphalt, then the body.
    g.append(S("rect", { x: p + 1, y: p + cell * 0.08, width: bw, height: bh, rx: cell * 0.2, fill: "#000", opacity: 0.45, filter: api.ref("soft") }));
    const body = S("rect", { x: p, y: p, width: bw, height: bh, rx: cell * 0.2, fill: api.ref(paintId) });
    g.append(body);
    if (opts.gold) body.setAttribute("stroke", "#FFF1C4"), body.setAttribute("stroke-width", 1.2);
    // A rim light round the body's top edge and a darker skirt: the body has height.
    g.append(S("rect", { x: p + 1, y: p + 1, width: bw - 2, height: bh - 2, rx: cell * 0.19, fill: "none", stroke: "#fff", "stroke-opacity": opts.gold ? 0.55 : 0.35, "stroke-width": 1.2 }));
    const horiz = dir === "h";
    if (long) {
      // A truck: today's ribbed cargo box behind a short cab.
      const cabL = cell * 0.78;
      const box = horiz ? { x: p + cell * 0.08, y: p + cell * 0.1, width: bw - cabL - cell * 0.08, height: bh - cell * 0.2 }
        : { x: p + cell * 0.1, y: p + cabL, width: bw - cell * 0.2, height: bh - cabL - cell * 0.08 };
      g.append(S("rect", { ...box, rx: cell * 0.08, fill: "#fff", opacity: 0.14 }));
      const ribs = Math.round((horiz ? box.width : box.height) / (cell * 0.26));
      for (let k = 1; k < ribs; k++) {
        const t = k / ribs;
        g.append(horiz
          ? S("line", { x1: box.x + box.width * t, y1: box.y + 2, x2: box.x + box.width * t, y2: box.y + box.height - 2, stroke: "#000", "stroke-opacity": 0.22, "stroke-width": 1.4 })
          : S("line", { x1: box.x + 2, y1: box.y + box.height * t, x2: box.x + box.width - 2, y2: box.y + box.height * t, stroke: "#000", "stroke-opacity": 0.22, "stroke-width": 1.4 }));
      }
      const cab = horiz ? { x: p + bw - cabL + cell * 0.12, y: p + cell * 0.16, width: cell * 0.3, height: bh - cell * 0.32 }
        : { x: p + cell * 0.16, y: p + cabL - cell * 0.42, width: bw - cell * 0.32, height: cell * 0.3 };
      g.append(S("rect", { ...cab, rx: cell * 0.07, fill: api.ref("glass") }));
    } else {
      const cab = horiz
        ? { x: p + bw * 0.32, y: p + cell * 0.15, width: bw * 0.38, height: bh - cell * 0.3 }
        : { x: p + cell * 0.15, y: p + bh * 0.3, width: bw - cell * 0.3, height: bh * 0.38 };
      g.append(S("rect", { ...cab, rx: cell * 0.1, fill: api.ref("glass") }));
      g.append(S("rect", { x: cab.x + 2, y: cab.y + 2, width: horiz ? cab.width * 0.3 : cab.width - 4, height: horiz ? cab.height - 4 : cab.height * 0.28,
        rx: cell * 0.06, fill: "#ffffff", opacity: 0.24 }));
    }
    // The specular line along the roof edge.
    g.append(S("rect", { x: p + cell * 0.14, y: p + cell * 0.05, width: bw - cell * 0.28, height: cell * 0.055, rx: cell * 0.03, fill: "#fff", opacity: opts.gold ? 0.75 : 0.42 }));
    // Head and tail lights.
    if (horiz) {
      for (const yy of [p + cell * 0.18, h - p - cell * 0.26]) {
        g.append(S("rect", { x: w - p - cell * 0.1, y: yy, width: cell * 0.07, height: cell * 0.08, rx: 2, fill: "#FFF6CF" }));
        g.append(S("rect", { x: p + cell * 0.03, y: yy, width: cell * 0.06, height: cell * 0.08, rx: 2, fill: "#ff4d5e" }));
      }
    } else {
      for (const xx of [p + cell * 0.18, w - p - cell * 0.26]) {
        g.append(S("rect", { x: xx, y: h - p - cell * 0.1, width: cell * 0.08, height: cell * 0.07, rx: 2, fill: "#FFF6CF" }));
        g.append(S("rect", { x: xx, y: p + cell * 0.03, width: cell * 0.08, height: cell * 0.06, rx: 2, fill: "#ff4d5e" }));
      }
    }
    if (opts.gold) {
      // Polished gold: a five-stop gradient, a sheen running across it, a crest on the bonnet.
      const clip = S("clipPath", { id: `${api.id}-goldclip` }, S("rect", { x: p, y: p, width: bw, height: bh, rx: cell * 0.2 }));
      api.def(clip);
      const sh = S("rect", { x: 0, y: -cell * 0.2, width: cell * 0.5, height: h + cell * 0.4, fill: api.ref("sheen"), class: "svgfx" });
      sh.style.animation = "sheen 3.2s ease-in-out infinite";
      g.append(S("g", { "clip-path": `url(#${api.id}-goldclip)` }, sh));
      g.append(S("path", { d: `M ${w - p - cell * 0.42} ${h / 2} l ${cell * 0.12} ${-cell * 0.12} l ${cell * 0.12} ${cell * 0.12} l ${-cell * 0.12} ${cell * 0.12} z`,
        fill: "#FFF7DA", stroke: "#8E611A", "stroke-width": 1 }));
    }
    return { outer, g, w, h };
  }

  const RIM = 8;
  // Finish words sit on a dark pill so they read over any piece.
  const pill = (el, board) => { for (const j of board.querySelectorAll(".juice")) j.style.cssText += ";background:rgb(8 10 22 / 0.82);padding:5px 12px;border-radius:999px;box-shadow:0 4px 14px rgb(0 0 0 / 0.5);font-size:17px"; };
  // The rim takes up the quarter pixels the squares lose, so the board is exactly the width it is given.
  const fitRim = (W, cols, base) => (W - 24 - cols * Math.floor((4 * (W - 24 - 2 * base)) / cols) / 4) / 2;
  function glBoard(d, cell, state, rim) {
    const W = d.cols * cell, Hh = d.rows * cell, TW = W + rim * 2, TH = Hh + rim * 2;
    const api = svg(TW, TH);
    // Today's grey frame, lit from above: a light top bevel, a darker foot.
    api.lin("frame", [[0, "#d3d6dc"], [0.08, "#b4b8c0"], [0.92, "#8e939d"], [1, "#6b707a"]]);
    api.lin("asph", [[0, "#6a6e77"], [1, "#4c5059"]]);
    api.rad("lamp", [[0, "#fff", 0.16], [1, "#fff", 0]], 0.3, 0.05, 0.85);
    api.lin("glass", [[0, "#b8e2ff"], [0.35, "#4a7aa3"], [1, "#0e1d31"]]);
    api.lin("sheen", [[0, "#fff", 0], [0.5, "#fff", 0.85], [1, "#fff", 0]], 0, 0, 1, 0);
    api.lin("gold", [[0, "#FFF8DC"], [0.22, "#F7D774"], [0.5, "#C8962E"], [0.68, "#FFE7A3"], [1, "#8A5C17"]]);
    PAINTS.forEach((p, i) => api.lin("p" + i, [[0, p[0]], [0.45, p[1]], [1, p[2]]]));
    api.shadow("board", 6, 8, 0.5);
    api.blur("soft", cell * 0.06);
    api.blur("bigblur", cell * 0.25);
    api.glow("redglow", 3, 1.4);
    api.inner("sunk", 3, 3, 0.75);
    const root = api.root;
    root.append(S("rect", { x: 0, y: 0, width: TW, height: TH, rx: 12, fill: api.ref("frame"), filter: api.ref("board") }));
    root.append(S("rect", { x: 0.75, y: 0.75, width: TW - 1.5, height: TH - 1.5, rx: 11.5, fill: "none", stroke: "#fff", "stroke-opacity": 0.45, "stroke-width": 1.5 }));
    const lot = S("g", { transform: at(rim, rim) });
    root.append(lot);
    lot.append(S("rect", { x: 0, y: 0, width: W, height: Hh, rx: 5, fill: api.ref("asph"), filter: api.ref("sunk") }));
    const r = rng(d.cols * 31 + d.rows);
    for (let i = 0; i < d.cols * d.rows * 3; i++) lot.append(S("circle", { cx: r() * W, cy: r() * Hh, r: 0.5 + r() * 0.8, fill: "#fff", opacity: 0.04 + r() * 0.05 }));
    // Today's lanes, drawn behind the cars: a painted line between every row and column.
    for (let x = 1; x < d.cols; x++) lot.append(S("line", { x1: x * cell, y1: 3, x2: x * cell, y2: Hh - 3, stroke: "#e9ecf2", "stroke-opacity": 0.42, "stroke-width": 1.5 }));
    for (let y = 1; y < d.rows; y++) lot.append(S("line", { x1: 3, y1: y * cell, x2: W - 3, y2: y * cell, stroke: "#e9ecf2", "stroke-opacity": 0.42, "stroke-width": 1.5 }));
    lot.append(S("rect", { x: 0, y: 0, width: W, height: Hh, rx: 5, fill: api.ref("lamp") }));
    // The gate: a gap in the frame on the right of the gold car's row, today's gold chevrons on it.
    const gy = rim + d.exit * cell;
    root.append(S("rect", { x: rim + W - 2, y: gy + 3, width: rim + 2, height: cell - 6, fill: "#4c5059" }));
    for (let k = 0; k < 2; k++) {
      root.append(S("path", { d: `M ${rim + W - cell * 0.28 + k * cell * 0.12} ${gy + cell * 0.36} l ${cell * 0.08} ${cell * 0.14} l ${-cell * 0.08} ${cell * 0.14}`,
        fill: "none", stroke: "#F2C75C", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.9 }));
    }
    const gate = [S("circle", { cx: rim + W + rim / 2, cy: gy + 2.5, r: 2.4, fill: "#16C35B" }), S("circle", { cx: rim + W + rim / 2, cy: gy + cell - 2.5, r: 2.4, fill: "#16C35B" })];
    gate.forEach((c) => { c.style.opacity = state === "win" ? 1 : 0.3; if (state === "win") c.style.animation = "gl-gate 4s infinite"; root.append(c); });

    checkLot(d);
    const ahead = new Set();
    d.cars.forEach((c, i) => {
      for (let k = 0; k < c[2]; k++) {
        const x = c[0] + (c[3] === "h" ? k : 0), y = c[1] + (c[3] === "v" ? k : 0);
        if (y === d.exit && x > d.gold[0] + 1) ahead.add(i);
      }
    });
    d.cars.forEach((c, i) => {
      const car = drawCar(api, cell, c[0], c[1], c[2], c[3], "p" + ((i * 3 + c[2]) % PAINTS.length));
      if (state === "loss" && !ahead.has(i)) car.outer.style.filter = "saturate(0.3) brightness(0.62)";
      lot.append(car.outer);
    });
    if (state === "loss") {
      d.cars.forEach((c, i) => {
        if (!ahead.has(i)) return;
        const w = c[3] === "h" ? c[2] * cell : cell, h = c[3] === "h" ? cell : c[2] * cell;
        const o = S("rect", { x: c[0] * cell + 1, y: c[1] * cell + 1, width: w - 2, height: h - 2, rx: cell * 0.22, fill: "none", stroke: "#FF3B5C", "stroke-width": 3, filter: api.ref("redglow") });
        o.style.animation = "pulse 1.2s ease-in-out infinite";
        lot.append(o);
        lot.append(S("circle", { cx: c[0] * cell + w - 9, cy: c[1] * cell + 9, r: 7.5, fill: "#FF3B5C", stroke: "#fff", "stroke-width": 1.2 }));
        lot.append(S("text", { x: c[0] * cell + w - 9, y: c[1] * cell + 13, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff", "font-family": "Archivo" }, "×"));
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
    const el = H("div", "");
    el.style.cssText = `width:${TW}px;height:${TH}px;position:relative`;
    el.append(root);
    return { el, ahead: ahead.size };
  }

  GAMES.gridlock = {
    name: "Gridlock", endLevel: "expert",
    text: {
      joe: "agreed. Keep the lanes drawn behind the cars, keep today's grey board frame, gold car as mocked, board about 10% wider.",
      pick: `<b>Pick:</b> today's lot, lit: today's grey frame with a bevel and a shadow under it, the grey lot sunk into it with today's
        painted lanes behind the cars, today's cars and ribbed trucks in glossy paint, and round 1's polished gold car (gold metal,
        a sheen across it, a crest). The frame is thinner (8 px, as today's) and the lot fills the width, so the lot is 4% wider than
        round 1's at Easy and Normal and 11% wider at Expert on a 375×667 phone; 10% wider than <i>today's</i> would run off the
        phone (today's board is already the screen's width less 24 px). "Agreed" read as round 1's sizes kept: 6×6, 7×7, 7×8 Hard,
        7×9 Expert, so the taller Hard and Expert lots still need a <span class="stamp">new stamp</span> (today 7×7).`,
      stamp: true,
      notes: { easy: "6×6, par 6", normal: "7×7, par 14 (today's size)", expert: "7×9: two rows more than today, par 44",
        win: "The row clears, the gold car drives out through the gate, the gate lamps go green", loss: "Time: the cars still in the gold car's row ringed red and crossed" },
    },
    build(level, state, size) {
      const d = state === "win" ? GL.win : state === "loss" ? GL.loss : GL[level];
      const rim = fitRim(size?.W ?? 375, d.cols, RIM);
      return {
        cols: d.cols, rows: d.rows, rim, dockH: 70, moves: d.moves, par: d.par, time: d.time, total: 60,
        board: (cell) => glBoard(d, cell, state, rim).el,
        dock: (dock) => buttons(dock, ["↶ Undo", "↺ Reset"]),
        after: pill,
        juice: state === "win" ? { kind: "win", text: "Out!", x: (c, b) => parseFloat(b.style.width) - c * 0.9, y: (c) => rim + d.exit * c - 14 }
          : state === "loss" ? { kind: "loss", text: "Time · 3 in the way", still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: (c) => rim + d.exit * c - 14 } : null,
      };
    },
  };
})();
