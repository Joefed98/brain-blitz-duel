/* Pattern galleries round 3: Pipeline (round 2's, with a small valve beside the pipe and in-world finishes).
   Round 2: Pipeline. Today's game (connect every pipe to the red valve; every tile joins the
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

  /* The valve: a small red handwheel on a stem in a corner of the source tile (the one corner its pipes never cross),
     with a red ring round the source's fitting, so the pipes under it always read. */
  function valve(api, cell, conn, spin, anims) {
    const c = cell / 2, R = cell * 0.155;
    // The corner furthest from the openings (ties: top right).
    const corners = [[1, -1], [-1, -1], [1, 1], [-1, 1]];
    const score = ([sx, sy]) => conn.filter((d) => (d === "E" && sx > 0) || (d === "W" && sx < 0) || (d === "S" && sy > 0) || (d === "N" && sy < 0)).length;
    const [sx, sy] = corners.slice().sort((a, b) => score(a) - score(b))[0];
    const vx = c + sx * cell * 0.3, vy = c + sy * cell * 0.3;
    const g = S("g");
    // The source's fitting ringed red.
    g.append(S("circle", { cx: c, cy: c, r: cell * 0.27 * 0.82 + cell * 0.02, fill: "none", stroke: "#ff3b3b", "stroke-width": Math.max(1.5, cell * 0.035), opacity: 0.9, filter: api.ref("cap") }));
    // The stem from the fitting to the wheel's hub.
    g.append(S("line", { x1: c + sx * cell * 0.17, y1: c + sy * cell * 0.17, x2: vx, y2: vy, stroke: "#2b3038", "stroke-width": cell * 0.07, "stroke-linecap": "round" }));
    g.append(S("line", { x1: c + sx * cell * 0.17, y1: c + sy * cell * 0.17, x2: vx, y2: vy, stroke: "#b9c0cb", "stroke-width": cell * 0.03, "stroke-linecap": "round" }));
    const w = S("g", { class: "svgfx", filter: api.ref("drop") });
    w.append(S("circle", { cx: vx, cy: vy, r: R + cell * 0.03, fill: "#ff3b3b", opacity: 0.35, filter: api.ref("bloom") }));
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      w.append(S("line", { x1: vx, y1: vy, x2: vx + Math.cos(a) * R, y2: vy + Math.sin(a) * R, stroke: "#b5121e", "stroke-width": cell * 0.04, "stroke-linecap": "round" }));
    }
    w.append(S("circle", { cx: vx, cy: vy, r: R, fill: "none", stroke: api.ref("wheel"), "stroke-width": cell * 0.05 }));
    w.append(S("circle", { cx: vx, cy: vy, r: R, fill: "none", stroke: "#ffd1d1", "stroke-width": cell * 0.012, "stroke-dasharray": `${R * 1.6} ${R * 10}`, transform: `rotate(200 ${vx} ${vy})`, opacity: 0.8 }));
    w.append(S("circle", { cx: vx, cy: vy, r: cell * 0.05, fill: api.ref("wheel"), stroke: "#5a0810", "stroke-width": 0.8 }));
    g.append(w);
    // The finish opens it: a quarter-and-a-bit turn before the water starts.
    if (spin) anims.push(() => w.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(160deg)", offset: 0.06 }, { transform: "rotate(160deg)" }], { duration: 4000, iterations: Infinity, easing: "ease-out" }));
    return g;
  }

  const LOOP = { duration: 4000, iterations: Infinity };
  /* The water of the finish, advancing: in each joined tile it runs in along the arm it came from, through the fitting,
     then out along every other arm (each arm from t to t + h of the 4 s loop); once an arm is full, bright pulses run
     along it in the direction of the flow. Returns { under, over, ends } (ends: when each opening fills). */
  function waterFlow(api, cell, conn, from, tIn, h, anims) {
    const c = cell / 2, tw = cell * 0.27;
    const under = S("g"), over = S("g"), ends = {};
    const fade = (el, a, b, to = 1) => { el.style.opacity = 0; anims.push(() => el.animate([{ opacity: 0 }, { opacity: 0, offset: a }, { opacity: to, offset: b }, { opacity: to }], LOOP)); };
    const tMid = from ? tIn : tIn - h;
    for (const d of conn) {
      const horiz = d === "E" || d === "W";
      const end = { N: [c, 0], S: [c, cell], E: [cell, c], W: [0, c] }[d];
      const inArm = d === from;
      const [a, b] = inArm ? [tIn - h, tIn] : [tMid, tMid + h];
      ends[d] = b;
      // In the flow's direction: an entry arm from the edge to the centre, an exit from the centre out.
      const [x1, y1, x2, y2] = inArm ? [end[0], end[1], c, c] : [c, c, end[0], end[1]];
      const L = c + 1;
      // (The animated group holds the filtered line: an animated child inside a filtered group paints black in Chrome.)
      const gw2 = tw * 1.5, gx = Math.min(x1, x2) - gw2 / 2, gy = Math.min(y1, y2) - gw2 / 2;
      const glow = S("g", {}, S("rect", { x: gx, y: gy, width: Math.abs(x2 - x1) + gw2, height: Math.abs(y2 - y1) + gw2, rx: gw2 / 2, fill: "#1fa8ff", filter: api.ref("bloom") }));
      fade(glow, a, b, 0.6); under.append(glow);
      const x = horiz ? (d === "E" ? c : 0) : c - tw / 2, y = horiz ? c - tw / 2 : (d === "S" ? c : 0);
      const w = horiz ? c : tw, hh = horiz ? tw : c;
      const tint = S("g");
      tint.append(S("rect", { x, y, width: w, height: hh, fill: "#2aa8ff", opacity: 0.34, "mix-blend-mode": "color" }));
      tint.append(S("rect", { x, y, width: w, height: hh, fill: api.ref(horiz ? "sheenH" : "sheenV") }));
      tint.append(S("line", { x1, y1, x2, y2, stroke: "#0b3d63", "stroke-width": tw * 0.3 + 2 }));
      fade(tint, a, b); over.append(tint);
      // The water front: the lit channel drawn along the arm as it fills.
      for (const [stroke, sw, op, f] of [["#7fe9ff", tw * 0.3, 1, true], ["#e8fcff", tw * 0.09, 0.8, false]]) {
        const ln = S("line", { x1, y1, x2, y2, stroke, "stroke-width": sw, opacity: op, "stroke-dasharray": `${L} ${L}`, "stroke-dashoffset": L, filter: f ? api.ref("water") : null });
        anims.push(() => ln.animate([{ strokeDashoffset: L + "px" }, { strokeDashoffset: L + "px", offset: a }, { strokeDashoffset: "0px", offset: b }, { strokeDashoffset: "0px" }], LOOP));
        over.append(ln);
      }
      // The flow: pulses running along the full arm.
      const per = cell * 0.25;
      const pulse = S("line", { x1, y1, x2, y2, stroke: "#ffffff", "stroke-width": tw * 0.16, "stroke-linecap": "round", "stroke-dasharray": `${per * 0.3} ${per * 0.7}` });
      anims.push(() => pulse.animate([{ strokeDashoffset: "0px" }, { strokeDashoffset: -per * 12 + "px" }], { ...LOOP, easing: "linear" }));
      const pw = S("g", {}, pulse);
      fade(pw, b, Math.min(0.985, b + 0.03), 0.75);
      over.append(pw);
    }
    const dot = S("circle", { cx: c, cy: c, r: tw * 0.82 * 0.45, fill: "#7fe9ff", filter: api.ref("water") });
    fade(dot, tMid - 0.01, tMid + 0.01);
    over.append(dot);
    return { under, over, ends };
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
    const finish = state === "win" || state === "loss";
    // The finish's pace: the water reaches depth k at T(k); each arm takes h of the loop.
    const span = state === "win" ? 0.6 : 0.45, T = (k) => 0.06 + span * (k / maxD), h = span / maxD / 2;
    const endAt = new Map();
    for (const [k, conn] of view.tiles) {
      const [x, y] = k.split(",").map(Number);
      const j = view.joined.get(k);
      pipeLayer.append(S("g", { transform: at(x * cell, y * cell) }, pipes(api, cell, conn, !!j && !finish)));
      if (!j) continue;
      const wt = finish ? waterFlow(api, cell, conn, j.from, j.from ? T(j.depth) : T(0) + h, h, anims) : water(api, cell, conn, false);
      if (finish) endAt.set(k, wt.ends);
      glowLayer.append(S("g", { transform: at(x * cell, y * cell) }, wt.under));
      wetLayer.append(S("g", { transform: at(x * cell, y * cell) }, wt.over));
    }
    // Open ends: today's red caps, lit. In the loss the water stops there and drips out.
    for (const [x, y, d] of view.open) {
      const c = cell / 2, end = { N: [c, cell * 0.06], S: [c, cell * 0.94], E: [cell * 0.94, c], W: [cell * 0.06, c] }[d];
      const cap = S("g", { transform: at(x * cell, y * cell) });
      if (state === "loss") {
        const t = Math.min(0.9, endAt.get(x + "," + y)?.[d] ?? 0.5);
        // Drips: three fall from the open end after the water reaches it, and a puddle spreads under it.
        const [ox, oy] = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[d];
        // Water spills out of the open end and falls (down the screen), pooling on the plate below it.
        const px = end[0] + ox * cell * 0.05, py = end[1] + (oy > 0 ? -cell * 0.02 : cell * 0.04);
        const fx = ox * cell * 0.06, fy = cell * (oy > 0 ? 0.2 : 0.3);
        const pool = S("ellipse", { cx: px + fx, cy: py + fy + cell * 0.03, rx: cell * 0.22, ry: cell * 0.075, fill: "#3fc8ff", opacity: 0, filter: api.ref("water") });
        anims.push(() => pool.animate([{ opacity: 0, transform: "scale(0.2)" }, { opacity: 0, transform: "scale(0.2)", offset: t + 0.04 }, { opacity: 0.8, transform: "scale(1)", offset: Math.min(0.99, t + 0.3) }, { opacity: 0.8, transform: "scale(1)" }], LOOP));
        pool.setAttribute("class", "svgfx");
        cap.append(pool);
        const kf = [{ opacity: 0, transform: "translate(0px, 0px)" }];
        for (let i = 0; i < 3; i++) {
          const s0 = t + 0.02 + i * 0.12;
          if (s0 + 0.1 > 0.99) break;
          kf.push({ opacity: 0, transform: "translate(0px, 0px)", offset: s0 }, { opacity: 1, transform: "translate(0px, 0px)", offset: s0 + 0.015 },
            { opacity: 0.9, transform: `translate(${fx}px, ${fy}px)`, offset: s0 + 0.08 }, { opacity: 0, transform: `translate(${fx}px, ${fy}px)`, offset: s0 + 0.1 });
        }
        kf.push({ opacity: 0, transform: "translate(0px, 0px)" });
        const drop = S("ellipse", { cx: px, cy: py, rx: cell * 0.055, ry: cell * 0.075, fill: "#6fe2ff", opacity: 0, filter: api.ref("water") });
        anims.push(() => drop.animate(kf, LOOP));
        cap.append(drop);
        const lit = S("g");
        lit.style.opacity = 0;
        anims.push(() => lit.animate([{ opacity: 0 }, { opacity: 0, offset: t }, { opacity: 1, offset: t + 0.02 }, { opacity: 1 }], LOOP));
        lit.append(S("circle", { cx: end[0], cy: end[1], r: cell * 0.085, fill: "#ff3b4e", filter: api.ref("cap") }));
        lit.append(S("circle", { cx: end[0] - cell * 0.02, cy: end[1] - cell * 0.025, r: cell * 0.03, fill: "#ffd6da" }));
        cap.prepend(lit);
      } else {
        cap.append(S("circle", { cx: end[0], cy: end[1], r: cell * 0.085, fill: "#ff3b4e", filter: api.ref("cap") }));
        cap.append(S("circle", { cx: end[0] - cell * 0.02, cy: end[1] - cell * 0.025, r: cell * 0.03, fill: "#ffd6da" }));
      }
      topLayer.append(cap);
    }
    // The valve beside the source's fitting.
    const [sx, sy] = net.src;
    topLayer.append(S("g", { transform: at(sx * cell, sy * cell) }, valve(api, cell, view.tiles.get(sx + "," + sy), finish, anims)));
    const el = H("div", "");
    el.style.width = W + rim * 2 + "px"; el.style.height = Hh + rim * 2 + "px"; el.style.position = "relative";
    el.append(root);
    requestAnimationFrame(() => anims.forEach((f) => f()));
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
      joe: "the big red valve wheel covers too much of the pipe under it. Make it smaller or set it beside the pipe so the pipe's shape always reads. Win: water visibly flows along the whole route; loss: the flow stops at the break, no text.",
      pick: `<b>Round 3:</b> round 2's steel pipes and plates, with the valve made small and set beside the pipe: a little red handwheel on a stem in the source tile's free corner, and a red ring round the source's fitting, so every pipe's shape reads, the source's too. The finishes are in the pipes, no words: on a win the valve turns and the water runs out from the source along every arm, tile by tile, to the last ends of the network, then pulses flow through the whole of it; on a loss the water runs as far as the breaks and stops there, the red caps light and it drips out and pools. Presentation only.`,
      stamp: false,
      notes: { easy: "5×5, par 17 turns (today's)", normal: "7×7, par 50", expert: "8×11, par 110: the board fills the width",
        win: "The valve turns, the water runs from the source to every end, then flows", loss: "Time: the water runs to the breaks, stops and drips there" },
    },
    frames: { win: [0.03, 0.2, 0.4, 0.85], loss: [0.03, 0.25, 0.58, 0.9] },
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
      };
    },
  };
})();
