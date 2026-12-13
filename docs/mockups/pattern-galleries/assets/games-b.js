/* Pattern galleries: Skid, Heave, Lightbender, Topsy-Turvy. Mockups only: boards are illustrative,
   not proved by the games' solvers (Topsy-Turvy's swipe and buttons run a small stand-in of its tilt rule). */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES, wrap } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const D4 = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

  /* ============================================================== SKID */
  function skidLevel(cols, rows, seed, par) {
    for (let s = seed; s < seed + 500; s++) {
      const r = rng(s);
      const rocks = new Set();
      const want = Math.round(cols * rows * 0.15);
      while (rocks.size < want) rocks.add(Math.floor(r() * cols) + "," + Math.floor(r() * rows));
      let pos = null;
      for (let k = 0; k < 50 && !pos; k++) { const p = [Math.floor(r() * cols), Math.floor(r() * rows)]; if (!rocks.has(p + "")) pos = p; }
      const stops = [pos], seen = new Set([pos + ""]), moves = [];
      for (let m = 0; m < par; m++) {
        const opts = shuffle(["U", "D", "L", "R"], r).map((d) => [d, slide(pos, d, cols, rows, rocks)])
          .filter(([, q]) => q && !seen.has(q + ""));
        if (!opts.length) break;
        const [d, q] = opts[0];
        moves.push(d); stops.push(q); seen.add(q + ""); pos = q;
      }
      if (stops.length === par + 1) return { cols, rows, rocks, stops, moves, par };
    }
    throw new Error("skid level");
  }
  function slide(p, d, cols, rows, rocks) {
    let [x, y] = p, n = 0;
    for (;;) {
      const nx = x + D4[d][0], ny = y + D4[d][1];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || rocks.has(nx + "," + ny)) break;
      x = nx; y = ny; n++;
    }
    return n ? [x, y] : null;
  }
  const SK = {
    easy: { ...skidLevel(6, 6, 4, 4), moves: 2, time: 58 },
    normal: { ...skidLevel(6, 7, 12, 5), moves: 3, time: 52 },
    hard: { ...skidLevel(7, 8, 30, 7), moves: 4, time: 46 },
    // Expert: fewer columns than Hard so every square is bigger (≥ 48 px on a 375 phone); harder by a longer route.
    expert: { ...skidLevel(6, 8, 77, 9), moves: 5, time: 40 },
  };

  function rockPath(cell, r) {
    const pts = [];
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2, rad = cell * (0.36 + r() * 0.07);
      pts.push([cell / 2 + Math.cos(a) * rad, cell / 2 + Math.sin(a) * rad * 0.9]);
    }
    return "M " + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L ") + " Z";
  }

  function skBoard(d, cell, state) {
    const rim = 12, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("boards", [[0, "#f3f7fd"], [0.5, "#b9c8dc"], [1, "#6f819b"]]);
    api.lin("ice", [[0, "#f6fcff"], [0.55, "#d4ecfa"], [1, "#aed6ef"]], 0, 0, 0.3, 1);
    api.lin("streak", [[0, "#fff", 0], [0.5, "#fff", 0.55], [1, "#fff", 0]], 0, 0, 1, 0);
    api.rad("rock", [[0, "#dfe3ea"], [0.55, "#8a93a3"], [1, "#3c4352"]], 0.4, 0.35, 0.7);
    api.rad("puck", [[0, "#ff9aa6"], [0.5, "#d7263d"], [1, "#5c0a18"]], 0.38, 0.32, 0.7);
    api.rad("hole", [[0, "#0b2a3f"], [0.75, "#1d5d85"], [1, "#7fc3e8"]]);
    api.shadow("rockS", cell * 0.08, cell * 0.06, 0.45, "#1a3c5c");
    api.shadow("puckS", cell * 0.06, cell * 0.05, 0.5, "#1a3c5c");
    api.glow("goldGlow", cell * 0.1, 1.5);
    api.blur("soft", 1.5);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 20, fill: api.ref("boards") }));
    root.append(S("rect", { x: rim - 3, y: rim - 3, width: W + 6, height: Hh + 6, rx: 12, fill: "none", stroke: "#d7263d", "stroke-width": 2, opacity: 0.55 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: Hh, rx: 10, fill: api.ref("ice") }));
    const ice = S("g");
    b.append(ice);
    const r = rng(d.cols * 13 + d.rows);
    // Light on the ice: a broad sheen band and fine skate scratches, all drawn inside the rink.
    ice.append(S("path", { d: `M ${W * 0.18} 0 L ${W * 0.46} 0 L ${W * 0.3} ${Hh} L ${W * 0.02} ${Hh} Z`, fill: api.ref("streak"), opacity: 0.7 }));
    const clampX = (v) => Math.max(4, Math.min(W - 4, v)), clampY = (v) => Math.max(4, Math.min(Hh - 4, v));
    for (let k = 0; k < d.cols * d.rows * 0.7; k++) {
      const x = r() * W, y = r() * Hh, a = r() * Math.PI, l = cell * (0.3 + r() * 0.8);
      ice.append(S("line", { x1: clampX(x), y1: clampY(y), x2: clampX(x + Math.cos(a) * l), y2: clampY(y + Math.sin(a) * l * 0.4), stroke: "#fff", "stroke-width": 0.8, opacity: 0.5 }));
    }
    for (let x = 1; x < d.cols; x++) ice.append(S("line", { x1: x * cell, y1: 0, x2: x * cell, y2: Hh, stroke: "#3a7fb0", "stroke-opacity": 0.1 }));
    for (let y = 1; y < d.rows; y++) ice.append(S("line", { x1: 0, y1: y * cell, x2: W, y2: y * cell, stroke: "#3a7fb0", "stroke-opacity": 0.1 }));
    const goal = d.stops[d.stops.length - 1];
    const gx = goal[0] * cell + cell / 2, gy = goal[1] * cell + cell / 2;
    b.append(S("circle", { cx: gx, cy: gy, r: cell * 0.34, fill: api.ref("hole") }));
    b.append(S("circle", { cx: gx, cy: gy, r: cell * 0.36, fill: "none", stroke: "#E2C07A", "stroke-width": 3, filter: api.ref("goldGlow") }));
    for (const k of d.rocks) {
      const [x, y] = k.split(",").map(Number);
      const g = S("g", { transform: at(x * cell, y * cell), filter: api.ref("rockS") });
      g.append(S("path", { d: rockPath(cell, r), fill: api.ref("rock") }));
      g.append(S("ellipse", { cx: cell * 0.44, cy: cell * 0.3, rx: cell * 0.18, ry: cell * 0.08, fill: "#fff", opacity: 0.8 }));
      b.append(g);
    }
    const centre = (p) => [p[0] * cell + cell / 2, p[1] * cell + cell / 2];
    // Skate marks for the slides made so far.
    const done = state === "win" ? d.par - 1 : state === "loss" ? d.par - 3 : d.moves;
    for (let i = 0; i < done; i++) {
      const [ax, ay] = centre(d.stops[i]), [bx, by] = centre(d.stops[i + 1]);
      b.append(S("line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: "#fff", "stroke-width": cell * 0.22, "stroke-linecap": "round", opacity: 0.55, filter: api.ref("soft") }));
      b.append(S("line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: "#5aa6d6", "stroke-width": 1.2, opacity: 0.45 }));
    }
    const puck = (p) => {
      const [cx, cy] = centre(p);
      const g = S("g", { transform: at(cx, cy) });
      const inner = S("g", { class: "svgfx" });
      inner.append(S("ellipse", { cx: 0, cy: cell * 0.3, rx: cell * 0.26, ry: cell * 0.07, fill: "#d7263d", opacity: 0.2 }));
      inner.append(S("circle", { r: cell * 0.3, fill: api.ref("puck"), filter: api.ref("puckS") }));
      inner.append(S("circle", { r: cell * 0.2, fill: "none", stroke: "#fff", "stroke-opacity": 0.35, "stroke-width": 1.5 }));
      inner.append(S("ellipse", { cx: -cell * 0.08, cy: -cell * 0.12, rx: cell * 0.11, ry: cell * 0.06, fill: "#fff", opacity: 0.75 }));
      g.append(inner);
      return { g, inner };
    };
    if (state === "win") {
      const from = d.stops[d.par - 1], to = goal;
      const p = puck(from);
      p.inner.style.setProperty("--dx", (to[0] - from[0]) * cell + "px");
      p.inner.style.setProperty("--dy", (to[1] - from[1]) * cell + "px");
      p.inner.style.animation = "sk-slide 4s cubic-bezier(.2,.7,.3,1) infinite";
      const sink = S("g", { class: "svgfx" });
      sink.style.animation = "sk-sink 4s infinite";
      sink.append(p.inner); p.g.append(sink);
      b.append(p.g);
      const flare = S("circle", { cx: gx, cy: gy, r: cell * 0.5, fill: "none", stroke: "#F7D774", "stroke-width": 4, class: "svgfx", filter: api.ref("goldGlow") });
      flare.style.animation = "sk-flare 4s ease-out infinite";
      b.append(flare);
    } else if (state === "loss") {
      // The last slide replays: the puck runs past the goal's line into the wall, ghosts behind it.
      const from = d.stops[d.par - 3];
      const options = ["U", "D", "L", "R"].map((dd) => slide(from, dd, d.cols, d.rows, d.rocks)).filter((q) => q && (q + "") !== (goal + ""));
      const to = options.sort((a, b2) => Math.hypot(b2[0] - from[0], b2[1] - from[1]) - Math.hypot(a[0] - from[0], a[1] - from[1]))[0];
      const [fx, fy] = centre(from), [tx, ty] = centre(to);
      for (let k = 1; k <= 3; k++) {
        const t = k / 4;
        const gh = S("circle", { cx: fx + (tx - fx) * t, cy: fy + (ty - fy) * t, r: cell * 0.28, fill: "#d7263d" });
        gh.style.setProperty("--op", 0.12 + k * 0.07);
        gh.style.animation = "sk-ghost 4s infinite";
        gh.style.opacity = 0;
        b.append(gh);
      }
      b.append(S("line", { x1: fx, y1: fy, x2: tx, y2: ty, stroke: "#FF5A6E", "stroke-width": 2, "stroke-dasharray": "5 5", opacity: 0.8 }));
      const p = puck(from);
      p.inner.style.setProperty("--dx", tx - fx + "px");
      p.inner.style.setProperty("--dy", ty - fy + "px");
      p.inner.style.animation = "sk-slide 4s cubic-bezier(.2,.7,.3,1) infinite";
      b.append(p.g);
      b.append(S("circle", { cx: tx, cy: ty, r: cell * 0.44, fill: "none", stroke: "#FF5A6E", "stroke-width": 2.5, "stroke-dasharray": "4 4" }));
    } else {
      b.append(puck(d.stops[d.moves]).g);
    }
    return { el: wrap(api, W + rim * 2, Hh + rim * 2) };
  }

  GAMES.skid = {
    name: "Skid", endLevel: "hard",
    build(level, state) {
      const d = SK[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 3 : d.moves;
      return {
        cols: d.cols, rows: d.rows, rim: 12, dockH: 84, maxCell: 62, moves, par: d.par, time: state === "win" ? 21 : state === "loss" ? 0 : d.time, total: 60,
        board: (cell) => skBoard(d, cell, state).el,
        dock: (dock) => { dock.prepend(H("div", "hint", "Swipe to slide")); buttons(dock, ["↶ Undo", "Reset"]); },
        juice: state === "win" ? { kind: "win", text: "Home", x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: "Last slide", still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 } : null,
      };
    },
  };

  /* ============================================================== HEAVE */
  const HV = {
    easy: { par: 8, moves: 4, time: 66, map: ["######", "#.   #", "# $  #", "#* @ #", "#    #", "######"] },
    normal: { par: 14, moves: 7, time: 58, map: ["#######", "#*    #", "# $#@ #", "#  .  #", "# $#  #", "#.    #", "#######"] },
    hard: { par: 22, moves: 11, time: 49, map: ["#######", "#.    #", "# $#  #", "#  *@ #", "##$## #", "#. $  #", "#   . #", "#######"] },
    expert: { par: 31, moves: 19, time: 41, warn: true, map: ["#######", "#. # $#", "#   @ #", "#*# # #", "#  $ .#", "## # ##", "#.$ $ #", "#  .  #", "#######"] },
    win: { par: 22, moves: 22, time: 9, map: ["#######", "#*    #", "#  #  #", "#  *  #", "## ##@#", "#*    #", "#   * #", "#######"] },
    loss: { par: 22, moves: 26, time: 0, map: ["#######", "#.   $#", "#  #  #", "#  *@ #", "##$## #", "#.    #", "#   * #", "#######"] },
  };
  function parseMap(m) {
    const rows = m.length, cols = m[0].length, walls = new Set(), crates = [], targets = [];
    let player = null;
    m.forEach((line, y) => [...line].forEach((ch, x) => {
      if (ch === "#") walls.add(x + "," + y);
      if (ch === "$" || ch === "*") crates.push([x, y]);
      if (ch === "." || ch === "*" || ch === "+") targets.push([x, y]);
      if (ch === "@" || ch === "+") player = [x, y];
    }));
    if (crates.length !== targets.length) console.warn("heave: crates and targets differ", m);
    const onT = (p) => targets.some((t) => t[0] === p[0] && t[1] === p[1]);
    const wall = (x, y) => walls.has(x + "," + y);
    // Dead for good: a crate off a target with walls on two adjacent sides (a corner).
    const dead = crates.filter((c) => !onT(c) && ((wall(c[0], c[1] - 1) || wall(c[0], c[1] + 1)) && (wall(c[0] - 1, c[1]) || wall(c[0] + 1, c[1]))));
    return { rows, cols, walls, crates, targets, player, onT, dead };
  }

  function hvBoard(d, cell, state) {
    const m = parseMap(d.map);
    const lift = Math.round(cell * 0.2);
    const W = m.cols * cell, Hh = m.rows * cell;
    const api = svg(W, Hh + lift, 0);
    api.root.setAttribute("viewBox", `0 ${-lift} ${W} ${Hh + lift}`);
    api.lin("plank", [[0, "#c58b52"], [1, "#8d5a2b"]]);
    api.lin("plank2", [[0, "#b67c45"], [1, "#7d4d22"]]);
    api.lin("stoneTop", [[0, "#9aa3b6"], [1, "#5f687c"]]);
    api.lin("stoneFront", [[0, "#3d4456"], [1, "#22273a"]]);
    api.lin("crate", [[0, "#f1c27f"], [0.45, "#c98a45"], [1, "#7c4a1c"]], 0, 0, 0.2, 1);
    api.rad("brass", [[0, "#fff0c4"], [0.5, "#d3a24f"], [1, "#6e4b13"]], 0.4, 0.35, 0.7);
    api.rad("worker", [[0, "#7f9cf0"], [0.6, "#2F4A94"], [1, "#111c3d"]], 0.4, 0.35, 0.7);
    api.rad("helmet", [[0, "#fff6d6"], [0.5, "#E2C07A"], [1, "#8a6526"]], 0.4, 0.3, 0.7);
    api.shadow("crateS", cell * 0.07, cell * 0.05, 0.6);
    api.glow("gold", cell * 0.12, 1.4);
    api.glow("red", cell * 0.08, 1.4);
    const root = api.root;
    // Floor planks under every open square.
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      if (m.walls.has(x + "," + y)) continue;
      for (let k = 0; k < 2; k++) root.append(S("rect", { x: x * cell, y: y * cell + (k * cell) / 2, width: cell + 0.5, height: cell / 2 + 0.5, fill: api.ref((x + y + k) % 2 ? "plank" : "plank2") }));
      root.append(S("line", { x1: x * cell, y1: y * cell + cell / 2, x2: x * cell + cell, y2: y * cell + cell / 2, stroke: "#4a2a0e", "stroke-opacity": 0.5 }));
      root.append(S("circle", { cx: x * cell + cell * 0.1, cy: y * cell + cell * 0.25, r: 1.3, fill: "#3a210b", opacity: 0.6 }));
    }
    // Targets: brass plates set in the floor.
    for (const t of m.targets) {
      const cx = t[0] * cell + cell / 2, cy = t[1] * cell + cell / 2;
      root.append(S("circle", { cx, cy, r: cell * 0.3, fill: api.ref("brass") }));
      root.append(S("circle", { cx, cy, r: cell * 0.2, fill: "none", stroke: "#5c3c0c", "stroke-width": 2 }));
      root.append(S("circle", { cx, cy, r: cell * 0.07, fill: "#5c3c0c" }));
    }
    // Walls as raised stone: fronts first, then tops shifted up, so the room has height.
    const wallList = [...m.walls].map((k) => k.split(",").map(Number));
    for (const [x, y] of wallList) if (!m.walls.has(x + "," + (y + 1))) root.append(S("rect", { x: x * cell, y: y * cell + cell - lift, width: cell + 0.5, height: lift, fill: api.ref("stoneFront") }));
    for (const [x, y] of wallList) {
      root.append(S("rect", { x: x * cell, y: y * cell - lift, width: cell + 0.5, height: cell + 0.5, fill: api.ref("stoneTop") }));
      root.append(S("rect", { x: x * cell + 1, y: y * cell - lift + 1, width: cell - 2, height: cell - 2, fill: "none", stroke: "#fff", "stroke-opacity": 0.12 }));
      root.append(S("line", { x1: x * cell, y1: y * cell - lift + cell / 2, x2: x * cell + cell, y2: y * cell - lift + cell / 2, stroke: "#2b3040", "stroke-opacity": 0.5 }));
      root.append(S("line", { x1: x * cell + ((y % 2) ? cell * 0.3 : cell * 0.7), y1: y * cell - lift, x2: x * cell + ((y % 2) ? cell * 0.3 : cell * 0.7), y2: y * cell - lift + cell / 2, stroke: "#2b3040", "stroke-opacity": 0.5 }));
    }
    const deadKeys = new Set(m.dead.map((c) => c + ""));
    m.crates.forEach((c, i) => {
      const x = c[0] * cell, y = c[1] * cell, p = cell * 0.09, s = cell - 2 * p;
      const on = m.onT(c);
      const g = S("g", { transform: at(x, y) });
      const box = S("g", { class: "svgfx", filter: api.ref("crateS") });
      if (on) box.append(S("rect", { x: p - 2, y: p - 2, width: s + 4, height: s + 4, rx: 6, fill: "#E2C07A", opacity: 0.55, filter: api.ref("gold") }));
      box.append(S("rect", { x: p, y: p - cell * 0.06, width: s, height: s, rx: 4, fill: api.ref("crate"), stroke: "#5a3410", "stroke-width": cell * 0.05 }));
      box.append(S("rect", { x: p + cell * 0.08, y: p + cell * 0.02, width: s - cell * 0.16, height: s - cell * 0.16, fill: "none", stroke: "#6b3e14", "stroke-width": 1.4, opacity: 0.8 }));
      box.append(S("path", { d: `M ${p + cell * 0.1} ${p + cell * 0.04} L ${p + s - cell * 0.1} ${p + s - cell * 0.18}`, stroke: "#6b3e14", "stroke-width": cell * 0.06, "stroke-linecap": "round" }));
      for (const [ax, ay] of [[p, p - cell * 0.06], [p + s - cell * 0.14, p - cell * 0.06], [p, p + s - cell * 0.2], [p + s - cell * 0.14, p + s - cell * 0.2]]) box.append(S("rect", { x: ax, y: ay, width: cell * 0.14, height: cell * 0.14, rx: 2, fill: "#9aa3b6", stroke: "#3d4456", "stroke-width": 1 }));
      box.append(S("rect", { x: p + 3, y: p - cell * 0.06 + 2, width: s - 6, height: 2, fill: "#fff", opacity: 0.45 }));
      if (on && state !== "win") box.append(S("path", { d: `M ${cell * 0.38} ${cell * 0.5} l ${cell * 0.08} ${cell * 0.08} l ${cell * 0.16} ${-cell * 0.18}`, stroke: "#E2C07A", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }));
      if (state === "win") {
        box.style.animation = "hv-settle 4s cubic-bezier(.3,.7,.4,1) infinite";
        box.style.animationDelay = `${i * 0.12}s`;
        const ringEl = S("circle", { cx: cell / 2, cy: cell / 2, r: cell * 0.56, fill: "none", stroke: "#F7D774", "stroke-width": 2.5, filter: api.ref("gold") });
        ringEl.style.animation = "hv-ring 4s infinite"; ringEl.style.animationDelay = `${i * 0.12}s`; ringEl.style.opacity = 0;
        g.append(ringEl);
      }
      g.append(box);
      if (deadKeys.has(c + "")) {
        if (state === "loss") {
          box.append(S("rect", { x: p, y: p - cell * 0.06, width: s, height: s, rx: 4, fill: "#FF3B5C", opacity: 0.35 }));
          box.append(S("path", { d: `M ${p + 6} ${p} L ${p + s - 6} ${p + s - cell * 0.12} M ${p + s - 6} ${p} L ${p + 6} ${p + s - cell * 0.12}`, stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round" }));
          const rr = S("rect", { x: 1, y: -cell * 0.04, width: cell - 2, height: cell - 2, rx: 8, fill: "none", stroke: "#FF3B5C", "stroke-width": 3, filter: api.ref("red") });
          rr.style.animation = "pulse 1.1s ease-in-out infinite";
          g.append(rr);
        } else {
          // Option B: the in-play warning, amber, the moment the crate can never move again.
          g.append(S("rect", { x: 1, y: -cell * 0.04, width: cell - 2, height: cell - 2, rx: 8, fill: "none", stroke: "#FFB43A", "stroke-width": 2.5, "stroke-dasharray": "5 4" }));
          g.append(S("circle", { cx: cell * 0.86, cy: cell * 0.1, r: cell * 0.16, fill: "#FFB43A", stroke: "#3d2a05", "stroke-width": 1.5 }));
          g.append(S("text", { x: cell * 0.86, y: cell * 0.1 + cell * 0.07, "text-anchor": "middle", "font-size": cell * 0.22, "font-weight": 900, fill: "#2a1c02", "font-family": "Archivo" }, "!"));
        }
      }
      root.append(g);
    });
    if (m.player) {
      const cx = m.player[0] * cell + cell / 2, cy = m.player[1] * cell + cell / 2;
      root.append(S("ellipse", { cx, cy: cy + cell * 0.22, rx: cell * 0.26, ry: cell * 0.09, fill: "#000", opacity: 0.4 }));
      root.append(S("circle", { cx, cy, r: cell * 0.28, fill: api.ref("worker") }));
      root.append(S("circle", { cx, cy: cy - cell * 0.06, r: cell * 0.17, fill: api.ref("helmet") }));
      root.append(S("rect", { x: cx - cell * 0.12, y: cy - cell * 0.02, width: cell * 0.24, height: cell * 0.06, rx: 2, fill: "#22E4FF", opacity: 0.85 }));
    }
    const el = wrap(api, W, Hh + lift);
    return { el, m, lift };
  }

  GAMES.heave = {
    name: "Heave", endLevel: "hard",
    build(level, state) {
      const d = HV[state === "win" || state === "loss" ? state : level];
      const rows = d.map.length, cols = d.map[0].length;
      let mm = null;
      return {
        cols, rows, rim: 0, extraH: 12, dockH: 84, moves: d.moves, par: d.par, time: d.time, total: 75,
        board: (cell) => { const r = hvBoard(d, cell, state); mm = r; return r.el; },
        dock: (dock) => buttons(dock, [{ html: `↶ Undo <span class="cost">+1 move</span>` }, "Reset"]),
        juice: state === "win" ? { kind: "win", text: "All home", x: (c, b) => parseFloat(b.style.width) / 2, y: () => -12 }
          : state === "loss" || d.warn ? { kind: "loss", text: "Stuck for good", still: true, x: (c, b) => Math.min(parseFloat(b.style.width) - 70, (parseMap(d.map).dead[0][0] + 0.5) * c), y: (c) => parseMap(d.map).dead[0][1] * c - c * 0.25 } : null,
      };
    },
  };

  /* ============================================================== LIGHTBENDER */
  const TURN = { "/": { E: "N", N: "E", W: "S", S: "W" }, "\\": { E: "S", S: "E", W: "N", N: "W" } };
  const DV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  function lbLevel(cols, rows, seed, targets) {
    for (let s = seed; s < seed + 2000; s++) {
      const r = rng(s);
      const er = 1 + Math.floor(r() * (rows - 2));
      let x = 0, y = er, dir = "E";
      const path = [], seen = new Set(), mirrors = new Map();
      let since = 0, ok = false;
      for (let step = 0; step < cols * rows; step++) {
        if (seen.has(x + "," + y)) break;
        seen.add(x + "," + y);
        path.push([x, y]);
        if (since >= 1 && r() < 0.42 && path.length > 1) {
          const kind = r() < 0.5 ? "/" : "\\";
          const nd = TURN[kind][dir];
          const nx = x + DV[nd][0], ny = y + DV[nd][1];
          if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(nx + "," + ny)) { mirrors.set(x + "," + y, kind); dir = nd; since = 0; x = nx; y = ny; continue; }
        }
        since++;
        const nx = x + DV[dir][0], ny = y + DV[dir][1];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) { ok = true; break; }
        x = nx; y = ny;
      }
      if (!ok || mirrors.size < 3 || path.length < cols + rows) continue;
      const straight = path.filter((p) => !mirrors.has(p + "") && !(p[0] === 0 && p[1] === er));
      if (straight.length < targets + 2) continue;
      const tg = shuffle(straight, r).slice(0, targets);
      const blocks = new Set(), extra = new Map();
      for (let k = 0; k < 40 && blocks.size < Math.floor(cols / 3); k++) { const p = [Math.floor(r() * cols), Math.floor(r() * rows)]; if (!seen.has(p + "")) blocks.add(p + ""); }
      for (let k = 0; k < 60 && extra.size < Math.floor(cols / 2); k++) { const p = [Math.floor(r() * cols), Math.floor(r() * rows)]; if (!seen.has(p + "") && !blocks.has(p + "")) extra.set(p + "", r() < 0.5 ? "/" : "\\"); }
      return { cols, rows, er, mirrors, targets: tg, blocks, extra, onPath: [...mirrors.keys()] };
    }
    throw new Error("lightbender level");
  }
  function trace(d, flipped) {
    let x = 0, y = d.er, dir = "E";
    const pts = [[-0.5, d.er]], visited = [];
    const all = new Map([...d.extra, ...d.mirrors]);
    for (const k of flipped) all.set(k, all.get(k) === "/" ? "\\" : "/");
    for (let step = 0; step < 200; step++) {
      if (x < 0 || y < 0 || x >= d.cols || y >= d.rows) { pts.push([x - DV[dir][0] * 0.5, y - DV[dir][1] * 0.5]); return { pts, visited, end: "wall" }; }
      if (d.blocks.has(x + "," + y)) { pts.push([x - DV[dir][0] * 0.5, y - DV[dir][1] * 0.5]); return { pts, visited, end: "block" }; }
      visited.push([x, y]);
      const m = all.get(x + "," + y);
      if (m) { pts.push([x, y]); dir = TURN[m][dir]; }
      x += DV[dir][0]; y += DV[dir][1];
    }
    return { pts, visited, end: "loop" };
  }
  const LB = {
    easy: { ...lbLevel(5, 5, 2, 2), par: 3, moves: 1, time: 57, flip: 1 },
    normal: { ...lbLevel(6, 6, 8, 3), par: 5, moves: 2, time: 50, flip: 1 },
    hard: { ...lbLevel(7, 7, 17, 4), par: 7, moves: 3, time: 44, flip: 2 },
    expert: { ...lbLevel(7, 8, 29, 5), par: 9, moves: 4, time: 37, flip: 2 },
  };

  function lbBoard(d, cell, state) {
    const rim = 16, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("bench", [[0, "#1b2132"], [1, "#0a0d16"]]);
    api.lin("frame", [[0, "#5b6478"], [0.5, "#2c3242"], [1, "#12151f"]]);
    api.lin("mirror", [[0, "#ffffff"], [0.4, "#c9d3ea"], [0.6, "#7a859c"], [1, "#eef2ff"]], 0, 0, 1, 0);
    api.rad("base", [[0, "#f6dfa6"], [0.6, "#a7782e"], [1, "#4f350c"]], 0.4, 0.35, 0.7);
    api.lin("block", [[0, "#4a5266"], [1, "#1d2230"]]);
    api.lin("crystalOff", [[0, "#3d4a6e"], [1, "#141b30"]]);
    api.lin("crystalOn", [[0, "#ffffff"], [0.4, "#bdf7ff"], [1, "#22E4FF"]]);
    api.shadow("obj", cell * 0.06, cell * 0.05, 0.7);
    api.glow("beam", cell * 0.12, 2);
    api.glow("lit", cell * 0.18, 2);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 16, fill: api.ref("frame") }));
    root.append(S("rect", { x: 1, y: 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 15, fill: "none", stroke: "#fff", "stroke-opacity": 0.16 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: Hh, rx: 6, fill: api.ref("bench") }));
    for (let y = 0; y <= d.rows; y++) for (let x = 0; x <= d.cols; x++) {
      b.append(S("path", { d: `M ${x * cell - 3} ${y * cell} h 6 M ${x * cell} ${y * cell - 3} v 6`, stroke: "#8aa0d8", "stroke-opacity": 0.25 }));
    }
    const flipped = state === "win" ? [] : state === "loss" ? [d.onPath[1]] : d.onPath.slice(-d.flip);
    const tr = trace(d, flipped);
    const visitedKeys = tr.visited.map((p) => p + "");
    const lit = d.targets.map((t) => visitedKeys.indexOf(t + ""));
    const centre = (p) => [p[0] * cell + cell / 2, p[1] * cell + cell / 2];
    // Emitter in the left rim.
    const ey = d.er * cell + cell / 2 + rim;
    root.append(S("rect", { x: 0, y: ey - cell * 0.32, width: rim + cell * 0.08, height: cell * 0.64, rx: 4, fill: api.ref("block"), stroke: "#8a93a3", "stroke-width": 1 }));
    root.append(S("circle", { cx: rim, cy: ey, r: cell * 0.12, fill: "#E9FDFF", filter: api.ref("beam") }));
    // Bombs (today's hazard): a beam into one ends the shot.
    api.rad("bomb", [[0, "#7d8598"], [0.45, "#2c3242"], [1, "#07090f"]], 0.36, 0.3, 0.7);
    for (const k of d.blocks) {
      const [x, y] = k.split(",").map(Number);
      const g = S("g", { transform: at(x * cell + cell / 2, y * cell + cell / 2 + cell * 0.04), filter: api.ref("obj") });
      g.append(S("circle", { r: cell * 0.3, fill: api.ref("bomb") }));
      g.append(S("rect", { x: -cell * 0.08, y: -cell * 0.38, width: cell * 0.16, height: cell * 0.1, rx: 2, fill: "#8a93a3" }));
      g.append(S("path", { d: `M 0 ${-cell * 0.38} q ${cell * 0.08} ${-cell * 0.1} ${cell * 0.18} ${-cell * 0.06}`, stroke: "#c9a46a", "stroke-width": 2, fill: "none" }));
      g.append(S("circle", { cx: cell * 0.1, cy: cell * 0.08, r: cell * 0.06, fill: "#FF3B5C" }));
      g.append(S("ellipse", { cx: -cell * 0.1, cy: -cell * 0.12, rx: cell * 0.08, ry: cell * 0.05, fill: "#fff", opacity: 0.45 }));
      b.append(g);
    }
    // The beam.
    const beamD = tr.pts.map((p, k) => `${k ? "L" : "M"} ${p[0] * cell + cell / 2} ${p[1] * cell + cell / 2}`).join(" ");
    const glow = S("path", { d: beamD, stroke: "#22E4FF", "stroke-width": cell * 0.16, fill: "none", "stroke-linejoin": "round", filter: api.ref("beam"), opacity: 0.85 });
    const core = S("path", { d: beamD, stroke: "#F2FEFF", "stroke-width": cell * 0.05, fill: "none", "stroke-linejoin": "round" });
    b.append(glow, core);
    if (state === "win") requestAnimationFrame(() => {
      const L = glow.getTotalLength();
      for (const p of [glow, core]) { p.style.strokeDasharray = `${L} ${L}`; p.style.setProperty("--len", L); p.style.animation = "lb-beam 4s linear infinite"; }
    });
    // Mirrors (on and off the path).
    const allM = new Map([...d.extra, ...d.mirrors]);
    for (const k of flipped) allM.set(k, allM.get(k) === "/" ? "\\" : "/");
    for (const [k, kind] of allM) {
      const [x, y] = k.split(",").map(Number);
      const g = S("g", { transform: at(x * cell + cell / 2, y * cell + cell / 2), filter: api.ref("obj") });
      g.append(S("circle", { r: cell * 0.36, fill: api.ref("base") }));
      g.append(S("circle", { r: cell * 0.28, fill: "#1a1206", opacity: 0.55 }));
      const plate = S("g", { transform: `rotate(${kind === "/" ? -45 : 45})` });
      plate.append(S("rect", { x: -cell * 0.4, y: -cell * 0.07, width: cell * 0.8, height: cell * 0.14, rx: 3, fill: api.ref("mirror"), stroke: "#2c3242", "stroke-width": 1 }));
      plate.append(S("rect", { x: -cell * 0.36, y: -cell * 0.05, width: cell * 0.72, height: 1.6, fill: "#fff" }));
      g.append(plate);
      b.append(g);
    }
    // Targets: crystals, dark until the beam passes through them; they light in turn along the beam.
    const totalLen = tr.visited.length;
    d.targets.forEach((t, i) => {
      const [cx, cy] = centre(t);
      const shape = `M 0 ${-cell * 0.34} L ${cell * 0.24} 0 L 0 ${cell * 0.34} L ${-cell * 0.24} 0 Z`;
      const g = S("g", { transform: at(cx, cy) });
      g.append(S("path", { d: shape, fill: api.ref("crystalOff"), stroke: "#7f93c8", "stroke-width": 1.2, filter: api.ref("obj") }));
      const on = S("g");
      on.append(S("path", { d: shape, fill: api.ref("crystalOn"), filter: api.ref("lit") }));
      on.append(S("path", { d: `M 0 ${-cell * 0.34} L ${cell * 0.08} 0 L 0 ${cell * 0.34}`, fill: "#fff", opacity: 0.6 }));
      if (state === "win") {
        const f = lit[i] / Math.max(1, totalLen);
        on.style.opacity = 0;
        on.style.animation = `lb-light 4s ease-out infinite`;
        on.style.animationDelay = `${(0.24 + f * 1.36 - 0.4).toFixed(2)}s`;
        g.append(on);
      } else if (lit[i] >= 0) g.append(on);
      else if (state === "loss") g.append(S("circle", { r: cell * 0.44, fill: "none", stroke: "#FF5A6E", "stroke-width": 2, "stroke-dasharray": "4 4" }));
      b.append(g);
    });
    if (state === "loss") {
      const end = tr.pts[tr.pts.length - 1];
      const ex = end[0] * cell + cell / 2, ey2 = end[1] * cell + cell / 2;
      const spark = S("g", { transform: at(ex, ey2) });
      const star = S("path", { d: Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2, rr = k % 2 ? cell * 0.1 : cell * 0.3; return `${k ? "L" : "M"} ${Math.cos(a) * rr} ${Math.sin(a) * rr}`; }).join(" ") + " Z",
        fill: "#F2FEFF", filter: api.ref("beam"), class: "svgfx" });
      star.style.animation = "lb-spark 0.6s ease-in-out infinite";
      spark.append(star);
      const rr = S("circle", { r: cell * 0.42, fill: "none", stroke: "#FF3B5C", "stroke-width": 3 });
      rr.style.animation = "pulse 1.1s ease-in-out infinite";
      spark.append(rr);
      b.append(spark);
    }
    return { el: wrap(api, W + rim * 2, Hh + rim * 2), tr };
  }

  GAMES.lightbender = {
    name: "Lightbender", endLevel: "hard",
    build(level, state) {
      const d = LB[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 2 : d.moves;
      let res = null;
      return {
        cols: d.cols, rows: d.rows, rim: 16, dockH: 84, maxCell: 60, moves, par: d.par, time: state === "win" ? 15 : state === "loss" ? 0 : d.time, total: 60,
        board: (cell) => { res = lbBoard(d, cell, state); return res.el; },
        dock: (dock) => { dock.prepend(H("div", "hint", "Tap a square: ╱, again ╲, again clear")); buttons(dock, ["↶ Undo", "Reset"]); },
        juice: state === "win" ? { kind: "win", text: "All lit", x: (c, b) => parseFloat(b.style.width) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: "Beam ends here", still: true, x: (c, b) => { const e = res.tr.pts[res.tr.pts.length - 1]; return Math.max(80, Math.min(parseFloat(b.style.width) - 80, 16 + e[0] * c + c / 2)); }, y: (c) => { const e = res.tr.pts[res.tr.pts.length - 1]; return 16 + e[1] * c + c / 2 + (e[1] > 2 ? -c * 0.7 : c * 0.75); } } : null,
      };
    },
  };

  /* ============================================================== TOPSY-TURVY */
  const BALLS = [["gold", "#FFF3C4", "#E2B23A", "#6e4b0c"], ["teal", "#C9FFF6", "#16C2AE", "#06504a"], ["pink", "#FFD1EC", "#F0479A", "#6e0c3d"], ["purple", "#E6D4FF", "#8A4FE0", "#331168"],
    ["red", "#FFD0D0", "#E5303F", "#5e0a12"], ["blue", "#D4E8FF", "#2F7DE1", "#0e2c66"], ["lime", "#EDFFC9", "#8CCB2A", "#38560a"], ["white", "#FFFFFF", "#C9D3EA", "#5b6478"]];
  function ttRoll(walls, cols, rows, balls, homes, locked, dir) {
    // The stand-in tilt rule: every free ball rolls until a wall, the edge or another ball; a ball that rolls
    // over its own socket drops in (and then blocks, as on gravityRev 4).
    const [dx, dy] = D4[dir];
    const order = balls.map((b, i) => i).sort((a, b) => (balls[b][0] * dx + balls[b][1] * dy) - (balls[a][0] * dx + balls[a][1] * dy));
    const pos = balls.map((p) => p.slice()), lock = locked.slice();
    for (const i of order) {
      if (lock[i]) continue;
      for (;;) {
        const nx = pos[i][0] + dx, ny = pos[i][1] + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || walls.has(nx + "," + ny) || pos.some((p, j) => j !== i && p[0] === nx && p[1] === ny)) break;
        pos[i] = [nx, ny];
        if (homes[i][0] === nx && homes[i][1] === ny) { lock[i] = true; break; }
      }
    }
    return { pos, lock };
  }
  function ttLevel(cols, rows, seed, par, nBalls) {
    for (let s = seed; s < seed + 3000; s++) {
      const r = rng(s);
      const walls = new Set();
      for (let k = 0; k < cols * rows * 0.16; k++) walls.add(Math.floor(r() * cols) + "," + Math.floor(r() * rows));
      const free = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!walls.has(x + "," + y)) free.push([x, y]);
      const starts = shuffle(free, r).slice(0, nBalls);
      let pos = starts.map((p) => p.slice());
      const seq = [];
      const none = starts.map(() => [-9, -9]);
      for (let m = 0; m < par; m++) {
        const dirs = shuffle(["U", "D", "L", "R"], r).filter((d) => d !== seq[seq.length - 1]);
        const d = dirs[0];
        pos = ttRoll(walls, cols, rows, pos, none, starts.map(() => false), d).pos;
        seq.push(d);
      }
      if (pos.some((p, i) => Math.abs(p[0] - starts[i][0]) + Math.abs(p[1] - starts[i][1]) < 2)) continue;
      // Check the sequence still works with the sockets in place.
      let st = { pos: starts.map((p) => p.slice()), lock: starts.map(() => false) };
      const homes = pos;
      const frames = [st];
      for (const d of seq) { st = ttRoll(walls, cols, rows, st.pos, homes, st.lock, d); frames.push(st); }
      if (!st.lock.every(Boolean)) continue;
      return { cols, rows, walls, starts, homes, seq, frames, par };
    }
    throw new Error("topsy level");
  }
  const TT = {
    // Today: Easy two boards of three balls, Expert eight balls a board; boards come one after another.
    easy: { ...ttLevel(5, 5, 3, 3, 3), moves: 1, time: 59, board: "Board 1 of 2" },
    normal: { ...ttLevel(6, 6, 6, 4, 4), moves: 2, time: 52, board: "Board 2 of 3" },
    hard: { ...ttLevel(7, 7, 10, 5, 4), moves: 3, time: 45, board: "Board 2 of 3" },
    expert: { ...ttLevel(7, 8, 21, 6, 8), moves: 3, time: 39, board: "Board 1 of 3" },
  };
  const REST_RX = 20;
  const TIP = { U: [REST_RX + 9, 0], D: [REST_RX - 9, 0], L: [REST_RX, -10], R: [REST_RX, 10] };

  function ttBoard(d, cell, state, phoneEl) {
    const W = d.cols * cell, Hh = d.rows * cell, rim = 12, edge = 14;
    const stage = H("div", "tt-stage");
    stage.style.width = W + rim * 2 + "px"; stage.style.height = Hh + rim * 2 + "px"; stage.style.position = "relative";
    const tray = H("div", "tt-tray");
    tray.style.width = W + rim * 2 + "px"; tray.style.height = Hh + rim * 2 + "px";
    stage.append(tray);
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("wood", [[0, "#d9a066"], [0.5, "#a8692c"], [1, "#6b3e14"]]);
    api.lin("felt", [[0, "#1f6b5c"], [1, "#0d3a33"]]);
    api.lin("blockTop", [[0, "#e7c38c"], [1, "#b8834a"]]);
    api.lin("blockFront", [[0, "#7a4a1d"], [1, "#4a2a0c"]]);
    api.rad("hole", [[0, "#000"], [0.7, "#061512"], [1, "#1a4a40"]]);
    api.glow("ring", cell * 0.12, 1.6);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 14, fill: api.ref("wood") }));
    root.append(S("rect", { x: 1, y: 1, width: W + rim * 2 - 2, height: Hh + rim * 2 - 2, rx: 13, fill: "none", stroke: "#fff", "stroke-opacity": 0.3 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: Hh, rx: 6, fill: api.ref("felt") }));
    const r = rng(7);
    for (let k = 0; k < d.cols * d.rows * 6; k++) b.append(S("circle", { cx: r() * W, cy: r() * Hh, r: 0.6, fill: "#fff", opacity: 0.05 }));
    for (let x = 1; x < d.cols; x++) b.append(S("line", { x1: x * cell, y1: 0, x2: x * cell, y2: Hh, stroke: "#000", "stroke-opacity": 0.18 }));
    for (let y = 1; y < d.rows; y++) b.append(S("line", { x1: 0, y1: y * cell, x2: W, y2: y * cell, stroke: "#000", "stroke-opacity": 0.18 }));
    d.homes.forEach((h, i) => {
      const cx = h[0] * cell + cell / 2, cy = h[1] * cell + cell / 2;
      b.append(S("circle", { cx, cy, r: cell * 0.38, fill: "none", stroke: BALLS[i][2], "stroke-width": 3, opacity: 0.9 }));
      b.append(S("circle", { cx, cy, r: cell * 0.3, fill: api.ref("hole") }));
      if (state === "win") {
        const fl = S("circle", { cx, cy, r: cell * 0.44, fill: "none", stroke: BALLS[i][1], "stroke-width": 3, filter: api.ref("ring") });
        fl.style.opacity = 0; fl.style.animation = "tt-socket 4s infinite"; fl.style.animationDelay = `${i * 0.15}s`;
        b.append(fl);
      }
    });
    const lift = cell * 0.2;
    for (const k of d.walls) {
      const [x, y] = k.split(",").map(Number);
      b.append(S("rect", { x: x * cell + 2, y: y * cell + 2, width: cell - 4, height: cell - 4, rx: 5, fill: api.ref("blockFront") }));
      b.append(S("rect", { x: x * cell + 2, y: y * cell + 2 - lift, width: cell - 4, height: cell - 4, rx: 5, fill: api.ref("blockTop") }));
      b.append(S("rect", { x: x * cell + 5, y: y * cell + 4 - lift, width: cell - 10, height: 2, rx: 1, fill: "#fff", opacity: 0.45 }));
    }
    tray.append(api.root);
    api.root.style.position = "absolute"; api.root.style.inset = "0";
    // The slab's thickness: a front and two side faces folded down, so the board is a real object that tips.
    const front = H("div", "");
    front.style.cssText = `position:absolute;left:0;right:0;bottom:0;height:${edge}px;transform-origin:bottom;transform:rotateX(-90deg);border-radius:0 0 10px 10px;background:linear-gradient(#6b3e14,#3a1f08)`;
    const leftF = H("div", ""), rightF = H("div", "");
    leftF.style.cssText = `position:absolute;top:0;bottom:0;left:0;width:${edge}px;transform-origin:left;transform:rotateY(90deg);background:linear-gradient(90deg,#4a2a0c,#7a4a1d)`;
    rightF.style.cssText = `position:absolute;top:0;bottom:0;right:0;width:${edge}px;transform-origin:right;transform:rotateY(-90deg);background:linear-gradient(90deg,#7a4a1d,#4a2a0c)`;
    tray.append(front, leftF, rightF);

    const frameIdx = state === "win" ? d.seq.length : state === "loss" ? d.seq.length - 2 : d.moves;
    let st = d.frames[Math.min(frameIdx, d.frames.length - 1)];
    if (state === "loss") st = { pos: st.pos, lock: st.lock };
    const size = cell * 0.74;
    const balls = [], shadows = [];
    BALLS.slice(0, d.starts.length).forEach((c, i) => {
      const sh = H("div", "tt-shadow");
      sh.style.width = size * 0.9 + "px"; sh.style.height = size * 0.5 + "px";
      const ball = H("div", "tt-ball");
      ball.style.width = size + "px"; ball.style.height = size + "px";
      ball.style.background = `radial-gradient(circle at 34% 30%, #fff 0 6%, ${c[1]} 14%, ${c[2]} 55%, ${c[3]} 100%)`;
      ball.style.boxShadow = `inset -3px -4px 8px rgb(0 0 0 / 0.35)`;
      ball.innerHTML = `<div class="spin"></div>`;
      tray.append(sh, ball);
      balls.push(ball); shadows.push(sh);
    });
    function place(s, animate) {
      s.pos.forEach((p, i) => {
        const x = rim + p[0] * cell + (cell - size) / 2, y = rim + p[1] * cell + (cell - size) / 2;
        balls[i].style.left = x + "px"; balls[i].style.top = y + "px";
        shadows[i].style.left = x + size * 0.1 + "px"; shadows[i].style.top = y + size * 0.62 + "px";
        balls[i].classList.toggle("home", !!s.lock[i] && state !== "win");
        shadows[i].classList.toggle("home", !!s.lock[i] && state !== "win");
      });
    }
    // Rest pose and the per-state pose.
    const setTilt = ([rx, ry]) => { tray.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
    setTilt([REST_RX, 0]);
    place(st);
    if (state === "win") {
      setTilt(TIP[d.seq[d.seq.length - 1]]);
      balls.forEach((bEl, i) => { bEl.style.animation = `tt-drop 4s ease-in infinite`; bEl.style.animationDelay = `${i * 0.15}s`; });
      shadows.forEach((s2, i) => { s2.style.animation = `tt-shadow-drop 4s ease-in infinite`; s2.style.animationDelay = `${i * 0.15}s`; });
    }
    if (state === "loss") {
      st.pos.forEach((p, i) => {
        if (st.lock[i]) return;
        const ringEl = H("div", "");
        const x = rim + p[0] * cell, y = rim + p[1] * cell;
        ringEl.style.cssText = `position:absolute;left:${x + 2}px;top:${y + 2}px;width:${cell - 4}px;height:${cell - 4}px;border-radius:50%;border:3px solid var(--jz-loss);box-shadow:0 0 10px var(--jz-loss);animation:pulse 1s ease-in-out infinite`;
        tray.append(ringEl);
      });
    }
    // Live play: a swipe on the play area (or the arrow buttons, or the arrow keys) tips the board that way.
    let cur = { pos: st.pos.map((p) => p.slice()), lock: st.lock.slice() };
    const history = [];
    let spin = 0;
    function tilt(dir) {
      if (state === "win" || state === "loss") return;
      history.push(cur);
      setTilt(TIP[dir]);
      const next = ttRoll(d.walls, d.cols, d.rows, cur.pos, d.homes, cur.lock, dir);
      spin += 180;
      balls.forEach((bEl, i) => { if (next.pos[i] + "" !== cur.pos[i] + "") bEl.firstChild.style.transform = `rotate(${dir === "L" || dir === "U" ? -spin : spin}deg)`; });
      setTimeout(() => place(next), 90);
      cur = next;
      setTimeout(() => setTilt([REST_RX, 0]), 560);
      const fig = phoneEl()?.querySelector(".fig .n");
      if (fig) {
        const n = Number(fig.textContent) + 1;
        fig.textContent = n;
        fig.parentElement.parentElement.dataset.tone = n < d.par ? "under" : n === d.par ? "at" : "over";
      }
    }
    function undo() { if (history.length) { cur = history.pop(); place(cur); } }
    stage._tilt = tilt; stage._undo = undo;
    return stage;
  }

  GAMES.topsy = {
    name: "Topsy-Turvy", endLevel: "hard",
    build(level, state) {
      const d = TT[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 2 : d.moves;
      let stage = null, phoneEl = null;
      const left = state === "loss" ? d.frames[d.seq.length - 2].lock.filter((x) => !x).length : 0;
      return {
        cols: d.cols, rows: d.rows * 0.95, rim: 12, extraH: 16, dockH: 140, moves, par: d.par, time: state === "win" ? 18 : state === "loss" ? 0 : d.time, total: 60,
        board: (cell) => { stage = ttBoard(d, cell, state, () => phoneEl); return stage; },
        dock: (dock) => {
          const row = H("div", "padrow");
          const side = H("div", "side", `<button class="btn" type="button">↶ Undo</button><button class="btn" type="button">Reset</button>`);
          const pad = H("div", "pad", `<button class="btn u" type="button" aria-label="Tilt up">▲</button><button class="btn l" type="button" aria-label="Tilt left">◀</button><button class="btn d" type="button" aria-label="Tilt down">▼</button><button class="btn r" type="button" aria-label="Tilt right">▶</button>`);
          const right = H("div", "side");
          row.append(side, pad, right);
          dock.append(row, H("div", "hint", `${d.board} · swipe the board to tip it · the arrows still work`));
          pad.querySelector(".u").onclick = () => stage._tilt("U");
          pad.querySelector(".d").onclick = () => stage._tilt("D");
          pad.querySelector(".l").onclick = () => stage._tilt("L");
          pad.querySelector(".r").onclick = () => stage._tilt("R");
          side.firstChild.onclick = () => stage._undo();
        },
        after(el, board) {
          phoneEl = el;
          const play = el.querySelector(".play");
          let start = null;
          play.style.touchAction = "none";
          play.addEventListener("pointerdown", (e) => { start = [e.clientX, e.clientY]; });
          play.addEventListener("pointerup", (e) => {
            if (!start) return;
            const dx = e.clientX - start[0], dy = e.clientY - start[1];
            start = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            board._tilt(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : (dy > 0 ? "D" : "U"));
          });
          if (document.body.classList.contains("solo")) {
            window.addEventListener("keydown", (e) => { const k = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }[e.key]; if (k) board._tilt(k); });
          }
          if (state === "normal" && !document.body.classList.contains("noswipehint")) {
            // A one-time swipe hint: a finger trail across the board.
            const hint = H("div", "");
            hint.style.cssText = "position:absolute;left:50%;top:50%;width:120px;height:44px;transform:translate(-50%,-50%);pointer-events:none;opacity:0.85";
            hint.innerHTML = `<svg width="120" height="44" viewBox="0 0 120 44"><path d="M 10 30 Q 60 8 104 22" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>
              <path d="M 96 14 L 108 23 L 95 30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="30" r="8" fill="#fff" opacity="0.5"/></svg>`;
            el.querySelector(".play").append(hint);
          }
        },
        juice: state === "win" ? { kind: "win", text: "All home", x: (c, b) => parseFloat(b.style.width) / 2, y: () => -16 }
          : state === "loss" ? { kind: "loss", text: `Time · ${left} left`, still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: () => -16 } : null,
      };
    },
  };
})();
