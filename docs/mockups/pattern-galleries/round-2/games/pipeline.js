/* Pattern galleries round 2: Pipeline. Today's game (connect every pipe to the red valve; every tile joins the
   network) with today's grey steel pipes and fittings, lit as real metal, and round 1's water: a glowing core that
   flows outward from the valve through every pipe joined. Boards are illustrative, not proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const q4 = (v) => Math.floor(v * 4) / 4;

  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const OPP = { N: "S", S: "N", E: "W", W: "E" };
  const ROT = { N: "E", E: "S", S: "W", W: "N" };

  /* A network: a random spanning tree of the grid from the valve near the middle (today's rule: every tile joins). */
  function network(cols, rows, seed) {
    const r = rng(seed);
    const src = [Math.floor((cols - 1) / 2), Math.floor((rows - 1) / 2)];
    const key = (x, y) => x + "," + y;
    const conn = new Map(), parent = new Map(), depth = new Map();
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) conn.set(key(x, y), []);
    const inTree = new Set([key(...src)]);
    depth.set(key(...src), 0);
    let frontier = [];
    const addFrontier = (x, y) => {
      for (const [d, [dx, dy]] of Object.entries(DIRS)) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || inTree.has(key(nx, ny))) continue;
        frontier.push([x, y, d, nx, ny]);
      }
    };
    addFrontier(...src);
    while (inTree.size < cols * rows) {
      if (!frontier.length) for (const k of inTree) { const [a, b] = k.split(",").map(Number); addFrontier(a, b); }
      // Prefer extending the newest edges (longer runs, fewer stubs), with some randomness.
      const pick = r() < 0.6 ? frontier.length - 1 - Math.floor(r() * Math.min(3, frontier.length)) : Math.floor(r() * frontier.length);
      const [x, y, d, nx, ny] = frontier.splice(pick, 1)[0];
      if (inTree.has(key(nx, ny))) continue;
      const here = conn.get(key(x, y));
      if (here.length >= 3 && r() < 0.85) continue;
      inTree.add(key(nx, ny));
      here.push(d);
      conn.get(key(nx, ny)).push(OPP[d]);
      parent.set(key(nx, ny), OPP[d]);
      depth.set(key(nx, ny), depth.get(key(x, y)) + 1);
      addFrontier(nx, ny);
    }
    if (inTree.size < cols * rows) throw new Error("pipeline: tree incomplete");
    const maxDepth = Math.max(...depth.values());
    return { cols, rows, src, conn, parent, depth, maxDepth, r };
  }

  const turn = (list, k) => { let c = list; for (let i = 0; i < k; i++) c = c.map((d) => ROT[d]); return c; };

  /* The tiles as shown: solved ones as the tree says, the rest turned. Then what is joined to the valve. */
  function shown(net, solvedFn, seed) {
    const r = rng(seed);
    const key = (x, y) => x + "," + y;
    const tiles = new Map();
    for (const [k, c] of net.conn) {
      const [x, y] = k.split(",").map(Number);
      let k2 = 0;
      if (!solvedFn(x, y)) {
        const sym = c.length === 4 || (c.length === 2 && OPP[c[0]] === c[1]);
        k2 = c.length === 4 ? 0 : sym ? 1 : 1 + Math.floor(r() * 3);
      }
      tiles.set(k, turn(c, k2));
    }
    // Joined: breadth-first from the valve through matching openings.
    const joined = new Map([[key(...net.src), { depth: 0, from: null }]]);
    const queue = [net.src];
    while (queue.length) {
      const [x, y] = queue.shift();
      for (const d of tiles.get(key(x, y))) {
        const [dx, dy] = DIRS[d], nx = x + dx, ny = y + dy, nk = key(nx, ny);
        if (nx < 0 || ny < 0 || nx >= net.cols || ny >= net.rows || joined.has(nk)) continue;
        if (!tiles.get(nk).includes(OPP[d])) continue;
        joined.set(nk, { depth: joined.get(key(x, y)).depth + 1, from: OPP[d] });
        queue.push([nx, ny]);
      }
    }
    // Open ends: a joined tile's opening that meets the edge or a tile that doesn't open back (today's red caps).
    const open = [];
    for (const [k] of joined) {
      const [x, y] = k.split(",").map(Number);
      for (const d of tiles.get(k)) {
        const [dx, dy] = DIRS[d], nx = x + dx, ny = y + dy;
        const edge = nx < 0 || ny < 0 || nx >= net.cols || ny >= net.rows;
        if (edge || !tiles.get(nx + "," + ny).includes(OPP[d])) open.push([x, y, d]);
      }
    }
    return { tiles, joined, open };
  }

  function level(cols, rows, seed, par, extra) {
    const net = network(cols, rows, seed);
    return { net, cols, rows, par, ...extra };
  }
  const PL = {
    easy: level(5, 5, 7, 17, { moves: 6, time: 61, solvedDepth: 2 }),
    normal: level(7, 7, 12, 50, { moves: 21, time: 53, solvedDepth: 4 }),
    expert: level(8, 11, 31, 110, { moves: 44, time: 44, solvedDepth: 7 }),
  };

  function defs(api, cell) {
    // Tiles: today's dark plates, lit from above.
    api.lin("tile", [[0, "#4b5262"], [0.5, "#30353f"], [1, "#1c2027"]]);
    api.lin("tileEdge", [[0, "#ffffff", 0.22], [0.35, "#ffffff", 0], [1, "#000000", 0.35]]);
    // Steel: a cylinder, lit from the top-left (one gradient across each run).
    const steel = [[0, "#3b414c"], [0.16, "#9aa2af"], [0.34, "#f4f6fa"], [0.52, "#c9ced7"], [0.78, "#7b8391"], [1, "#2d323b"]];
    api.lin("steelH", steel, 0, 0, 0, 1);
    api.lin("steelV", steel, 0, 0, 1, 0);
    api.lin("collarH", [[0, "#2b3038"], [0.2, "#b9c0cb"], [0.4, "#ffffff"], [0.6, "#a6aebb"], [1, "#22262d"]], 0, 0, 0, 1);
    api.lin("collarV", [[0, "#2b3038"], [0.2, "#b9c0cb"], [0.4, "#ffffff"], [0.6, "#a6aebb"], [1, "#22262d"]], 0, 0, 1, 0);
    api.lin("sheenH", [[0, "#9fe2ff", 0], [0.3, "#d8f6ff", 0.35], [0.45, "#9fe2ff", 0], [1, "#000", 0]], 0, 0, 0, 1);
    api.lin("sheenV", [[0, "#9fe2ff", 0], [0.3, "#d8f6ff", 0.35], [0.45, "#9fe2ff", 0], [1, "#000", 0]], 0, 0, 1, 0);
    api.rad("fitting", [[0, "#ffffff"], [0.35, "#d7dbe2"], [0.75, "#7c8492"], [1, "#30353e"]], 0.5, 0.5, 0.5, 0.34, 0.3);
    api.rad("bore", [[0, "#0d1016"], [0.7, "#1b1f27"], [1, "#59616f"]]);
    api.rad("wheel", [[0, "#ffb3b3"], [0.45, "#ff4a4a"], [1, "#8a0d16"]], 0.5, 0.5, 0.5, 0.35, 0.3);
    api.shadow("drop", cell * 0.035, cell * 0.03, 0.7);
    api.blur("bloom", cell * 0.12);
    api.glow("water", cell * 0.025, 1.1);
    api.glow("cap", cell * 0.06, 1.6);
  }

  /* One tile's pipes: an arm from the centre to each opening, a collar near the edge, a fitting in the middle. */
  function pipes(api, cell, conn, wet) {
    const g = S("g", { filter: api.ref("drop") });
    const c = cell / 2, tw = cell * 0.27, col = cell * 0.075;
    for (const d of conn) {
      const horiz = d === "E" || d === "W";
      const x = horiz ? (d === "E" ? c : 0) : c - tw / 2, y = horiz ? c - tw / 2 : (d === "S" ? c : 0);
      const w = horiz ? c : tw, h = horiz ? tw : c;
      g.append(S("rect", { x, y, width: w, height: h, fill: api.ref(horiz ? "steelH" : "steelV"), stroke: "#14171c", "stroke-width": 1 }));
      // Collar where the run meets the next tile.
      const cw = tw * 1.32, off = cell * 0.04;
      const cx = horiz ? (d === "E" ? cell - off - col : off) : c - cw / 2, cy = horiz ? c - cw / 2 : (d === "S" ? cell - off - col : off);
      g.append(S("rect", { x: cx, y: cy, width: horiz ? col : cw, height: horiz ? cw : col, rx: 1.2,
        fill: api.ref(horiz ? "collarH" : "collarV"), stroke: "#14171c", "stroke-width": 0.9 }));
    }
    // The fitting: a turned steel coupler with a bore (today's round joint).
    const fr = tw * 0.82;
    g.append(S("circle", { cx: c, cy: c, r: fr, fill: api.ref("fitting"), stroke: "#14171c", "stroke-width": 1 }));
    g.append(S("circle", { cx: c, cy: c, r: fr * 0.52, fill: api.ref("bore"), stroke: wet ? "#7fe6ff" : "#9aa2af", "stroke-width": 1, "stroke-opacity": wet ? 0.9 : 0.6 }));
    return g;
  }

  /* The water in a joined tile, as today: the steel stays, tinted blue with a cool sheen, and a narrow lit water
     channel runs inside each run; a soft glow sits behind the pipes. Returns { under, over }. */
  function water(api, cell, conn, bright) {
    const c = cell / 2, tw = cell * 0.27;
    const under = S("g", { filter: api.ref("bloom"), opacity: bright ? 0.6 : 0.38 });
    const over = S("g");
    for (const d of conn) {
      const horiz = d === "E" || d === "W";
      const end = { N: [c, 0], S: [c, cell], E: [cell, c], W: [0, c] }[d];
      under.append(S("line", { x1: c, y1: c, x2: end[0], y2: end[1], stroke: "#1fa8ff", "stroke-width": tw * 1.5, "stroke-linecap": "round" }));
      const x = horiz ? (d === "E" ? c : 0) : c - tw / 2, y = horiz ? c - tw / 2 : (d === "S" ? c : 0);
      const w = horiz ? c : tw, h = horiz ? tw : c;
      // Blue tint on the steel, keeping its shading underneath.
      over.append(S("rect", { x, y, width: w, height: h, fill: "#2aa8ff", opacity: bright ? 0.34 : 0.26, "mix-blend-mode": "color" }));
      over.append(S("rect", { x, y, width: w, height: h, fill: api.ref(horiz ? "sheenH" : "sheenV") }));
      // The water channel: a narrow lit slot along the pipe's centre line.
      const cw = tw * (bright ? 0.3 : 0.24);
      over.append(S("line", { x1: c, y1: c, x2: end[0], y2: end[1], stroke: "#0b3d63", "stroke-width": cw + 2 }));
      over.append(S("line", { x1: c, y1: c, x2: end[0], y2: end[1], stroke: bright ? "#7fe9ff" : "#45cfff", "stroke-width": cw, filter: api.ref("water") }));
      over.append(S("line", { x1: c, y1: c, x2: end[0], y2: end[1], stroke: "#e8fcff", "stroke-width": cw * 0.3, opacity: 0.8 }));
    }
    over.append(S("circle", { cx: c, cy: c, r: tw * 0.82 * 0.45, fill: bright ? "#7fe9ff" : "#45cfff", filter: api.ref("water") }));
    return { under, over };
  }

  function valve(api, cell, spin, anims) {
    const c = cell / 2, R = cell * 0.31;
    const g = S("g", { class: "svgfx" });
    g.append(S("circle", { cx: c, cy: c, r: R + cell * 0.05, fill: "#ff3b3b", opacity: 0.45, filter: api.ref("bloom") }));
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      g.append(S("line", { x1: c, y1: c, x2: c + Math.cos(a) * R, y2: c + Math.sin(a) * R, stroke: "#b5121e", "stroke-width": cell * 0.07, "stroke-linecap": "round" }));
      g.append(S("line", { x1: c, y1: c, x2: c + Math.cos(a) * R, y2: c + Math.sin(a) * R, stroke: "#ff8a8a", "stroke-width": cell * 0.025, "stroke-linecap": "round", transform: at(-0.6, -0.8) }));
    }
    g.append(S("circle", { cx: c, cy: c, r: R, fill: "none", stroke: api.ref("wheel"), "stroke-width": cell * 0.085 }));
    g.append(S("circle", { cx: c, cy: c, r: R, fill: "none", stroke: "#ffd1d1", "stroke-width": cell * 0.02, "stroke-dasharray": `${R * 1.6} ${R * 10}`, transform: `rotate(200 ${c} ${c})`, opacity: 0.8 }));
    g.append(S("circle", { cx: c, cy: c, r: cell * 0.1, fill: api.ref("wheel"), stroke: "#5a0810", "stroke-width": 1 }));
    g.append(S("circle", { cx: c - cell * 0.03, cy: c - cell * 0.03, r: cell * 0.03, fill: "#fff", opacity: 0.85 }));
    if (spin) anims.push(() => g.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 4000, iterations: Infinity }));
    return g;
  }

  function plBoard(L, cell, rim, state) {
    const net = L.net, W = L.cols * cell, Hh = L.rows * cell;
    const solved = state === "win" ? () => true
      : state === "loss" ? (x, y) => net.depth.get(x + "," + y) <= Math.ceil(net.maxDepth * 0.5) || (x * 7 + y * 3) % 3 !== 0
      : (x, y) => net.depth.get(x + "," + y) <= L.solvedDepth;
    const view = shown(net, solved, L.cols * 100 + L.rows);
    const api = svg(W + rim * 2, Hh + rim * 2);
    defs(api, cell);
    const root = api.root, anims = [];
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 10, fill: "#0b0d13", opacity: 0.55 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    const g = cell * 0.035, rr = cell * 0.13;
    for (let y = 0; y < L.rows; y++) for (let x = 0; x < L.cols; x++) {
      const t = S("g", { transform: at(x * cell, y * cell) });
      t.append(S("rect", { x: g, y: g, width: cell - 2 * g, height: cell - 2 * g, rx: rr, fill: api.ref("tile") }));
      t.append(S("rect", { x: g + 0.5, y: g + 0.5, width: cell - 2 * g - 1, height: cell - 2 * g - 1, rx: rr, fill: "none", stroke: api.ref("tileEdge"), "stroke-width": 1.2 }));
      b.append(t);
    }
    const glowLayer = S("g"), wetLayer = S("g"), pipeLayer = S("g"), topLayer = S("g");
    b.append(glowLayer, pipeLayer, wetLayer, topLayer);
    const maxD = Math.max(1, ...[...view.joined.values()].map((j) => j.depth));
    for (const [k, conn] of view.tiles) {
      const [x, y] = k.split(",").map(Number);
      const j = view.joined.get(k);
      pipeLayer.append(S("g", { transform: at(x * cell, y * cell) }, pipes(api, cell, conn, !!j)));
      if (!j) continue;
      const wt = water(api, cell, conn, state === "win");
      const gw = S("g", { transform: at(x * cell, y * cell) }, wt.under), w = S("g", { transform: at(x * cell, y * cell) }, wt.over);
      if (state === "win" || state === "loss") {
        // The finish: the water spreads out from the valve, a ring of tiles at a time.
        const t0 = 0.04 + 0.5 * (j.depth / maxD);
        for (const el2 of [gw, w]) anims.push(() => el2.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: t0 }, { opacity: 1, offset: Math.min(0.97, t0 + 0.05) }, { opacity: 1, offset: 1 }],
          { duration: 4000, iterations: Infinity }));
      }
      glowLayer.append(gw);
      wetLayer.append(w);
    }
    // Open ends: today's red caps, lit.
    for (const [x, y, d] of view.open) {
      const c = cell / 2, end = { N: [c, cell * 0.06], S: [c, cell * 0.94], E: [cell * 0.94, c], W: [cell * 0.06, c] }[d];
      const cap = S("g", { transform: at(x * cell, y * cell) });
      cap.append(S("circle", { cx: end[0], cy: end[1], r: cell * 0.085, fill: "#ff3b4e", filter: api.ref("cap") }));
      cap.append(S("circle", { cx: end[0] - cell * 0.02, cy: end[1] - cell * 0.025, r: cell * 0.03, fill: "#ffd6da" }));
      if (state === "loss") {
        cap.style.opacity = 0;
        anims.push(() => cap.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1, offset: 0.6 }, { opacity: 1, offset: 1 }], { duration: 4000, iterations: Infinity }));
        // The flow stops at the break: drips fall from the open end and pool.
        for (let k2 = 0; k2 < 2; k2++) {
          const drop = S("ellipse", { cx: end[0], cy: end[1] + cell * 0.08, rx: cell * 0.035, ry: cell * 0.05, fill: "#4fdcff", filter: api.ref("water") });
          anims.push(() => drop.animate([{ transform: "translateY(0)", opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translateY(${cell * 0.28}px)`, opacity: 0.9, offset: 0.8 }, { transform: `translateY(${cell * 0.28}px)`, opacity: 0 }],
            { duration: 1200, delay: k2 * 600, iterations: Infinity }));
          cap.append(drop);
        }
      }
      topLayer.append(cap);
    }
    // The valve sits on its tile's fitting.
    const [sx, sy] = net.src;
    topLayer.append(S("g", { transform: at(sx * cell, sy * cell) }, valve(api, cell, state === "win", anims)));
    const el = H("div", "");
    el.style.width = W + rim * 2 + "px"; el.style.height = Hh + rim * 2 + "px"; el.style.position = "relative";
    el.append(root);
    requestAnimationFrame(() => anims.forEach((f) => f()));
    const dry = L.cols * L.rows - view.joined.size;
    el.dataset.dry = dry;
    return el;
  }

  /* Layout: the board exactly as wide as today's (W − 24), the figure and the buttons fitted to the height left. */
  function fit(W, Hp, cols, rows) {
    const cell = q4((W - 24 - 6) / cols), rim = (W - 24 - cols * cell) / 2;
    for (const o of [{ figH: 64, bh: 52 }, { figH: 64, bh: 44 }, { figH: 48, bh: 44 }]) {
      const dockH = o.bh + 18;
      if (Hp - 60 - o.figH - dockH - 16 - 2 * rim >= rows * cell) return { cell, rim, ...o, dockH };
    }
    return { cell, rim, figH: 48, bh: 44, dockH: 62 };
  }

  GAMES.pipeline = {
    name: "Pipeline", endLevel: "expert",
    text: {
      joe: "the best of the eight, but the new pipes look a little cartoony next to today's. Iterate: more real metal (today's grey steel and fittings, lit), keep the water flow finish.",
      pick: `<b>Round 2:</b> today's game exactly (the red valve on the board, every pipe joined to it, today's 5×5, 7×7 and 8×11) with today's pieces made real: dark plates lit from above, grey steel runs shaded as cylinders, a turned collar where each run meets the next tile and a round coupler with a bore in the middle (today's joint). Joined pipes stay steel: tinted blue with a cool sheen and a narrow lit water channel inside, a soft glow behind (as today); open ends keep today's red caps. The finish is round 1's: the water spreads from the valve through every pipe. Presentation only.`,
      stamp: false,
      notes: { easy: "5×5, par 17 turns (today's)", normal: "7×7, par 50", expert: "8×11, par 110: the board fills the width at both sizes",
        win: "The valve turns; water spreads out ring by ring through every pipe", loss: "Time: the water stops at the open ends, red caps light and it drips" },
    },
    build(level, state, size) {
      const L = PL[level];
      const f = fit(size.W, size.H, L.cols, L.rows);
      const moves = state === "win" ? L.par - 4 : state === "loss" ? L.par + 7 : L.moves;
      let el;
      return {
        cols: L.cols, rows: L.rows, rim: f.rim, figH: f.figH, dockH: f.dockH, moves, par: L.par, unit: "turns",
        time: state === "win" ? 9 : state === "loss" ? 0 : L.time, total: 75,
        board: (cell) => (el = plBoard(L, cell, f.rim, state)),
        dock: (dock) => { const row = buttons(dock, ["↶ Undo", "Reset"]); row.querySelectorAll(".btn").forEach((b) => (b.style.height = f.bh + "px")); },
        juice: state === "win" ? { kind: "win", text: "All flowing", x: (c, b) => parseFloat(b.style.width) / 2, y: (c, b) => parseFloat(b.style.height) / 2, delay: "0.3s" }
          : state === "loss" ? { kind: "loss", text: "Time", still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: (c, b) => parseFloat(b.style.height) / 2 } : null,
        after: (phone, board) => {
      { const j = board.querySelector(".juice"); if (j) Object.assign(j.style, { background: "rgb(6 8 14 / 0.82)", padding: "6px 14px", borderRadius: "999px", boxShadow: "0 0 0 1px rgb(255 255 255 / 0.12)" }); }
          if (state === "loss") { const j = board.querySelector(".juice"); if (j) j.textContent = `Time · ${board.dataset.dry} dry`; }
        },
      };
    },
  };
})();
