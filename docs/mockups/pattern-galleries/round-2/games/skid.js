/* Pattern galleries round 2: Skid. Today's board and objects (ice, grey stone blocks, boxes, gems, pits, one-way
   tiles, the gold exit; 8×8, 12×12, 11×13) at today's size, lit better: a cold light from the top left, bevelled
   stones casting shadows on the ice, a glossy ball with its reflection. Mockup only: boards are illustrative, not
   proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const D4 = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  function wrap(api, w, h) {
    const d = H("div", "");
    d.style.width = w + "px"; d.style.height = h + "px"; d.style.position = "relative";
    d.append(api.root);
    return d;
  }

  function slide(p, d, cols, rows, block) {
    let [x, y] = p, n = 0;
    const path = [];
    for (;;) {
      const nx = x + D4[d][0], ny = y + D4[d][1];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || block.has(nx + "," + ny)) break;
      x = nx; y = ny; n++; path.push([x, y]);
    }
    return n ? { to: [x, y], path } : null;
  }

  /* A board like today's: stones at today's density, a route of `par` slides, then gems on the route and pits,
     boxes and one-way tiles off it. */
  function skidLevel(cols, rows, seed, par, o) {
    for (let s = seed; s < seed + 4000; s++) {
      const r = rng(s);
      const rocks = new Set();
      const want = Math.round(cols * rows * o.density);
      while (rocks.size < want) rocks.add(Math.floor(r() * cols) + "," + Math.floor(r() * rows));
      let pos = null;
      for (let k = 0; k < 60 && !pos; k++) { const p = [Math.floor(r() * cols), Math.floor(r() * rows)]; if (!rocks.has(p + "")) pos = p; }
      if (!pos) continue;
      const stops = [pos], seen = new Set([pos + ""]), segs = [], moves = [];
      for (let m = 0; m < par; m++) {
        const opts = shuffle(["U", "D", "L", "R"], r).map((d) => [d, slide(pos, d, cols, rows, rocks)])
          .filter(([, q]) => q && !seen.has(q.to + "") && q.path.length >= 2);
        if (!opts.length) break;
        const [d, q] = opts[0];
        moves.push(d); stops.push(q.to); segs.push(q.path); seen.add(q.to + ""); pos = q.to;
      }
      if (stops.length !== par + 1) continue;
      const goal = stops[par];
      // Today's exit sits on the board's edge.
      if (!(goal[0] === 0 || goal[1] === 0 || goal[0] === cols - 1 || goal[1] === rows - 1)) continue;
      const on = new Set([stops[0] + "", ...segs.flat().map((p) => p + "")]);
      const free = shuffle([...Array(cols * rows).keys()].map((i) => [i % cols, (i / cols) | 0])
        .filter((p) => !rocks.has(p + "") && !on.has(p + "")), r);
      if (free.length < o.pits + o.boxes + o.oneway) continue;
      const pits = free.splice(0, o.pits), boxes = free.splice(0, o.boxes);
      const oneway = free.splice(0, o.oneway).map((p, i) => ({ p, dir: i % 2 ? "L" : "R" }));
      // Gems on the route's middle squares, spread along it (never a stop).
      const stopKeys = new Set(stops.map((p) => p + ""));
      const route = segs.map((seg, i) => seg.filter((p) => !stopKeys.has(p + "")).map((p) => ({ p, seg: i }))).flat();
      if (route.length < o.gems * 2) continue;
      const gems = [];
      for (let g = 0; g < o.gems; g++) gems.push({ ...route[Math.floor(((g + 0.5) / o.gems) * route.length)], kind: g % 3 === 0 ? "green" : "pink" });
      return { cols, rows, rocks, stops, segs, moves, par, goal, pits, boxes, oneway, gems };
    }
    throw new Error("skid level");
  }

  const SK = {
    easy: { ...skidLevel(8, 8, 3, 5, { density: 0.2, pits: 0, boxes: 0, oneway: 0, gems: 0 }), moves: 2, time: 58 },
    normal: { ...skidLevel(12, 12, 21, 9, { density: 0.27, pits: 5, boxes: 4, oneway: 1, gems: 3 }), moves: 4, time: 52 },
    expert: { ...skidLevel(11, 13, 57, 12, { density: 0.26, pits: 8, boxes: 5, oneway: 2, gems: 4 }), moves: 6, time: 44 },
  };

  function skBoard(d, cell, state, rim) {
    const W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("frame", [[0, "#eef8ff"], [0.5, "#a9c6dc"], [1, "#56718b"]], 0, 0, 0.3, 1);
    api.lin("ice", [[0, "#e2f0fa"], [0.5, "#bcd9ee"], [1, "#8fb9da"]], 0, 0, 0.6, 1);
    api.rad("light", [[0, "#ffffff", 0.55], [0.6, "#ffffff", 0.08], [1, "#ffffff", 0]], 0.18, 0.08, 0.75);
    api.rad("shade", [[0.55, "#2c5a80", 0], [1, "#2c5a80", 0.32]], 0.4, 0.3, 0.85);
    api.lin("sheen", [[0, "#fff", 0], [0.5, "#fff", 0.5], [1, "#fff", 0]], 0, 0, 1, 0);
    api.lin("stoneSide", [[0, "#53585f"], [1, "#212429"]]);
    api.lin("stoneTop", [[0, "#a9aeb6"], [0.5, "#737880"], [1, "#565a62"]], 0, 0, 0.6, 1);
    api.rad("ball", [[0, "#d6efff"], [0.35, "#4d9cf0"], [0.8, "#1556b8"], [1, "#0a2f73"]], 0.36, 0.3, 0.72);
    api.lin("gold", [[0, "#fff1c2"], [0.45, "#E2C07A"], [1, "#9a6c22"]], 0, 0, 0.4, 1);
    api.rad("pit", [[0, "#02060c"], [0.65, "#0b1a28"], [1, "#2f5674"]], 0.5, 0.42, 0.55);
    api.lin("box", [[0, "#5d8fc4"], [0.5, "#30639c"], [1, "#1c3f6c"]], 0, 0, 0.3, 1);
    api.lin("plate", [[0, "#ffffff"], [1, "#cfe2f0"]]);
    api.lin("gemgreen", [[0, "#c9ffe3"], [0.5, "#27c77e"], [1, "#0a5b38"]], 0, 0, 0.4, 1);
    api.lin("gempink", [[0, "#ffd6ee"], [0.5, "#ff4fa8"], [1, "#8a0f4f"]], 0, 0, 0.4, 1);
    api.shadow("stoneS", cell * 0.09, cell * 0.06, 0.42, "#1b3d5c");
    api.shadow("objS", cell * 0.06, cell * 0.05, 0.38, "#1b3d5c");
    api.glow("goldGlow", cell * 0.12, 1.6);
    api.glow("gemGlow", cell * 0.08, 1.2);
    api.blur("soft", Math.max(1, cell * 0.04));
    const root = api.root;

    // The frosted frame round the rink, lit from the top left.
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 14, fill: api.ref("frame") }));
    root.append(S("rect", { x: 0.75, y: 0.75, width: W + rim * 2 - 1.5, height: Hh + rim * 2 - 1.5, rx: 13.5, fill: "none", stroke: "#fff", "stroke-opacity": 0.7, "stroke-width": 1.5 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: Hh, rx: 9, fill: api.ref("ice") }));

    // Ice tiles as today, each with its own frost, a bevel and grout.
    const r = rng(d.cols * 31 + d.rows);
    const tiles = S("g");
    for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) {
      const px = x * cell, py = y * cell;
      tiles.append(S("ellipse", { cx: px + cell * (0.3 + r() * 0.4), cy: py + cell * (0.3 + r() * 0.4), rx: cell * (0.25 + r() * 0.2), ry: cell * (0.15 + r() * 0.15), fill: "#fff", opacity: 0.22 + r() * 0.28, filter: api.ref("soft") }));
      if (r() < 0.35) tiles.append(S("line", { x1: px + r() * cell, y1: py + r() * cell, x2: px + r() * cell, y2: py + r() * cell, stroke: "#fff", "stroke-width": 0.8, opacity: 0.55 }));
    }
    b.append(tiles);
    const grid = [];
    for (let x = 1; x < d.cols; x++) grid.push(`M ${x * cell} 0 V ${Hh}`);
    for (let y = 1; y < d.rows; y++) grid.push(`M 0 ${y * cell} H ${W}`);
    b.append(S("path", { d: grid.join(" "), stroke: "#4f86b0", "stroke-opacity": 0.3, "stroke-width": 1 }));
    b.append(S("path", { d: grid.join(" "), stroke: "#fff", "stroke-opacity": 0.55, "stroke-width": 1, transform: "translate(1 1)" }));
    // The light: a broad pool from the top left, a sheen band, a cold shade toward the far corner.
    b.append(S("rect", { width: W, height: Hh, rx: 9, fill: api.ref("shade") }));
    b.append(S("rect", { width: W, height: Hh, rx: 9, fill: api.ref("light") }));
    b.append(S("path", { d: `M ${W * 0.22} 0 L ${W * 0.4} 0 L ${W * 0.12} ${Hh} L ${-W * 0.06} ${Hh} Z`, fill: api.ref("sheen"), opacity: 0.45 }));

    const centre = (p) => [p[0] * cell + cell / 2, p[1] * cell + cell / 2];
    const done = state === "win" ? d.par - 1 : state === "loss" ? d.par - 3 : d.moves;

    // Pits: holes cut in the ice, with a lit lip on the far side.
    for (const p of d.pits) {
      const [cx, cy] = centre(p);
      b.append(S("ellipse", { cx, cy, rx: cell * 0.33, ry: cell * 0.31, fill: api.ref("pit") }));
      b.append(S("path", { d: `M ${cx - cell * 0.3} ${cy + cell * 0.08} A ${cell * 0.33} ${cell * 0.31} 0 0 0 ${cx + cell * 0.3} ${cy + cell * 0.08}`, stroke: "#fff", "stroke-opacity": 0.75, "stroke-width": 1.5, fill: "none" }));
    }
    // One-way tiles: a white plate with a chevron, as today.
    for (const { p, dir } of d.oneway) {
      const g = S("g", { transform: at(p[0] * cell, p[1] * cell), filter: api.ref("objS") });
      g.append(S("rect", { x: cell * 0.1, y: cell * 0.1, width: cell * 0.8, height: cell * 0.8, rx: cell * 0.12, fill: api.ref("plate"), stroke: "#8fb3cf", "stroke-width": 1 }));
      const s = dir === "R" ? 1 : -1;
      g.append(S("path", { d: `M ${cell / 2 - s * cell * 0.12} ${cell * 0.3} L ${cell / 2 + s * cell * 0.12} ${cell / 2} L ${cell / 2 - s * cell * 0.12} ${cell * 0.7}`, stroke: "#1f3f66", "stroke-width": Math.max(2, cell * 0.08), fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
      b.append(g);
    }
    // The gold exit, lit from inside.
    const [gx, gy] = centre(d.goal);
    const exit = S("g", { transform: at(d.goal[0] * cell, d.goal[1] * cell) });
    exit.append(S("rect", { x: cell * 0.06, y: cell * 0.06, width: cell * 0.88, height: cell * 0.88, rx: cell * 0.14, fill: "#F7D774", opacity: 0.55, filter: api.ref("goldGlow") }));
    exit.append(S("rect", { x: cell * 0.08, y: cell * 0.08, width: cell * 0.84, height: cell * 0.84, rx: cell * 0.13, fill: api.ref("gold"), stroke: "#7a5414", "stroke-width": 1 }));
    exit.append(S("rect", { x: cell * 0.14, y: cell * 0.12, width: cell * 0.72, height: cell * 0.1, rx: cell * 0.05, fill: "#fff", opacity: 0.45 }));
    const sw = Math.max(1.6, cell * 0.07);
    exit.append(S("path", { d: `M ${cell * 0.44} ${cell * 0.28} H ${cell * 0.28} V ${cell * 0.72} H ${cell * 0.44} M ${cell * 0.4} ${cell / 2} H ${cell * 0.72} M ${cell * 0.6} ${cell * 0.38} L ${cell * 0.72} ${cell / 2} L ${cell * 0.6} ${cell * 0.62}`,
      stroke: "#4a3006", "stroke-width": sw, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
    b.append(exit);

    // Skate marks for the slides made so far.
    for (let i = 0; i < done; i++) {
      const [ax, ay] = centre(d.stops[i]), [bx, by] = centre(d.stops[i + 1]);
      b.append(S("line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: "#fff", "stroke-width": cell * 0.2, "stroke-linecap": "round", opacity: 0.6, filter: api.ref("soft") }));
      b.append(S("line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: "#5c9ccc", "stroke-width": 1, opacity: 0.5 }));
    }

    // Stones: today's grey blocks, bevelled and lit, casting a shadow down and right onto the ice.
    for (const k of d.rocks) {
      const [x, y] = k.split(",").map(Number);
      const p = cell * 0.06, s = cell - 2 * p, rx = cell * 0.15;
      const g = S("g", { transform: at(x * cell, y * cell) });
      g.append(S("rect", { x: p, y: p, width: s, height: s, rx, fill: api.ref("stoneSide"), filter: api.ref("stoneS") }));
      g.append(S("rect", { x: p + cell * 0.05, y: p + cell * 0.03, width: s - cell * 0.1, height: s - cell * 0.16, rx: rx * 0.8, fill: api.ref("stoneTop") }));
      g.append(S("path", { d: `M ${p + rx} ${p + cell * 0.05} H ${p + s - rx}`, stroke: "#fff", "stroke-opacity": 0.7, "stroke-width": 1.2, "stroke-linecap": "round" }));
      g.append(S("ellipse", { cx: p + s * 0.3, cy: p + s * 0.28, rx: s * 0.16, ry: s * 0.07, fill: "#fff", opacity: 0.3 }));
      b.append(g);
    }
    // Boxes: frosted crates.
    for (const p of d.boxes) {
      const g = S("g", { transform: at(p[0] * cell, p[1] * cell), filter: api.ref("objS") });
      const q = cell * 0.1, s = cell - 2 * q;
      g.append(S("rect", { x: q, y: q, width: s, height: s, rx: cell * 0.08, fill: api.ref("box"), stroke: "#132d52", "stroke-width": Math.max(1.2, cell * 0.04) }));
      g.append(S("rect", { x: q + cell * 0.1, y: q + cell * 0.1, width: s - cell * 0.2, height: s - cell * 0.2, fill: "none", stroke: "#cfe6fa", "stroke-width": 1, opacity: 0.55 }));
      g.append(S("path", { d: `M ${q + cell * 0.1} ${q + cell * 0.1} L ${q + s - cell * 0.1} ${q + s - cell * 0.1}`, stroke: "#e6f3ff", "stroke-width": Math.max(1.4, cell * 0.05), "stroke-linecap": "round", opacity: 0.85 }));
      g.append(S("rect", { x: q + 2, y: q + 1.5, width: s - 4, height: 1.6, fill: "#fff", opacity: 0.5 }));
      b.append(g);
    }
    // Gems still to collect (those on slides not yet made).
    for (const gm of d.gems) {
      if (gm.seg < done && state !== "win") continue;
      if (state === "win" && gm.seg < d.par - 1) continue;
      const [cx, cy] = centre(gm.p), rr = cell * 0.36;
      const g = S("g", { transform: at(cx, cy), filter: api.ref("gemGlow") });
      g.append(S("ellipse", { cx: 0, cy: rr * 0.95, rx: rr * 0.8, ry: rr * 0.22, fill: gm.kind === "green" ? "#27c77e" : "#ff4fa8", opacity: 0.25 }));
      const pts = Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2 - Math.PI / 2; return [Math.cos(a) * rr, Math.sin(a) * rr]; });
      g.append(S("path", { d: "M " + pts.map((v) => v.map((n) => n.toFixed(2)).join(" ")).join(" L ") + " Z", fill: api.ref("gem" + gm.kind), stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 1 }));
      g.append(S("path", { d: `M 0 ${-rr} L 0 ${rr} M ${pts[1][0]} ${pts[1][1]} L ${pts[4][0]} ${pts[4][1]} M ${pts[2][0]} ${pts[2][1]} L ${pts[5][0]} ${pts[5][1]}`, stroke: "#fff", "stroke-opacity": 0.35, "stroke-width": 0.8 }));
      g.append(S("circle", { cx: -rr * 0.3, cy: -rr * 0.35, r: rr * 0.16, fill: "#fff", opacity: 0.9 }));
      b.append(g);
    }

    const ball = (p) => {
      const [cx, cy] = centre(p);
      const g = S("g", { transform: at(cx, cy) });
      const inner = S("g", { class: "svgfx" });
      inner.append(S("ellipse", { cx: cell * 0.05, cy: cell * 0.3, rx: cell * 0.27, ry: cell * 0.07, fill: "#0b2d5c", opacity: 0.35 }));
      inner.append(S("ellipse", { cx: 0, cy: cell * 0.36, rx: cell * 0.18, ry: cell * 0.06, fill: "#2f7fe0", opacity: 0.25 }));
      inner.append(S("circle", { r: cell * 0.32, fill: api.ref("ball") }));
      inner.append(S("ellipse", { cx: -cell * 0.1, cy: -cell * 0.13, rx: cell * 0.12, ry: cell * 0.07, fill: "#fff", opacity: 0.85, transform: "rotate(-30)" }));
      inner.append(S("circle", { cx: cell * 0.14, cy: cell * 0.14, r: cell * 0.04, fill: "#fff", opacity: 0.4 }));
      g.append(inner);
      return { g, inner };
    };
    let juiceAt = null;
    if (state === "win") {
      const from = d.stops[d.par - 1];
      const p = ball(from);
      p.inner.style.setProperty("--dx", (d.goal[0] - from[0]) * cell + "px");
      p.inner.style.setProperty("--dy", (d.goal[1] - from[1]) * cell + "px");
      p.inner.style.animation = "sk-slide 4s cubic-bezier(.2,.7,.3,1) infinite";
      const sink = S("g", { class: "svgfx" });
      sink.style.animation = "sk-sink 4s infinite";
      sink.append(p.inner); p.g.append(sink);
      b.append(p.g);
      const flare = S("circle", { cx: gx, cy: gy, r: cell * 0.55, fill: "none", stroke: "#F7D774", "stroke-width": 4, class: "svgfx", filter: api.ref("goldGlow") });
      flare.style.animation = "sk-flare 4s ease-out infinite";
      b.append(flare);
      juiceAt = [gx, gy];
    } else if (state === "loss") {
      // Time: the last slide replays, past the line it needed, ghosts behind it, the line it took dotted.
      const from = d.stops[d.par - 3];
      const block = d.rocks;
      const options = ["U", "D", "L", "R"].map((dd) => slide(from, dd, d.cols, d.rows, block)).filter((q) => q && (q.to + "") !== (d.stops[d.par - 2] + ""));
      const to = options.sort((a, c) => c.path.length - a.path.length)[0].to;
      const [fx, fy] = centre(from), [tx, ty] = centre(to);
      for (let k = 1; k <= 3; k++) {
        const t = k / 4;
        const gh = S("circle", { cx: fx + (tx - fx) * t, cy: fy + (ty - fy) * t, r: cell * 0.28, fill: "#2f7fe0" });
        gh.style.setProperty("--op", 0.14 + k * 0.08);
        gh.style.animation = "sk-ghost 4s infinite";
        gh.style.opacity = 0;
        b.append(gh);
      }
      b.append(S("line", { x1: fx, y1: fy, x2: tx, y2: ty, stroke: "#E0304F", "stroke-width": Math.max(2, cell * 0.07), "stroke-dasharray": `${cell * 0.16} ${cell * 0.16}`, "stroke-linecap": "round" }));
      const p = ball(from);
      p.inner.style.setProperty("--dx", tx - fx + "px");
      p.inner.style.setProperty("--dy", ty - fy + "px");
      p.inner.style.animation = "sk-slide 4s cubic-bezier(.2,.7,.3,1) infinite";
      b.append(p.g);
      const ring = S("circle", { cx: tx, cy: ty, r: cell * 0.46, fill: "none", stroke: "#E0304F", "stroke-width": 2.5, "stroke-dasharray": "4 4" });
      b.append(ring);
      juiceAt = [(fx + tx) / 2, (fy + ty) / 2];
    } else {
      b.append(ball(d.stops[d.moves]).g);
    }
    return { el: wrap(api, W + rim * 2, Hh + rim * 2), rim, juiceAt };
  }

  function arrowDock(dock, undoHtml) {
    const row = H("div", "btns");
    for (const a of ["◀", "▲", "▼", "▶"]) {
      const b = H("button", "btn", a);
      b.type = "button"; b.style.height = "46px"; b.style.fontSize = "18px";
      b.setAttribute("aria-label", { "◀": "Left", "▲": "Up", "▼": "Down", "▶": "Right" }[a]);
      row.append(b);
    }
    const row2 = H("div", "btns");
    for (const t of [undoHtml, "↺ Reset"]) {
      const b = H("button", "btn", t);
      b.type = "button"; b.style.height = "44px"; b.style.fontSize = "15px";
      row2.append(b);
    }
    dock.append(row, row2);
  }

  window.PG.GAMES.skid = {
    name: "Skid", endLevel: "expert",
    text: {
      joe: "today's board and objects (grey stone blocks, boxes, gems on ice, same board size), lit better. Keep the dotted “last slide” loss line.",
      pick: "<b>Today's rink, lit.</b> The same 8×8, 12×12 and 11×13 boards and the same pieces (ice tiles, grey stone blocks, boxes, gems, pits, one-way tiles, the gold exit on the edge). New is the light: a cold pool from the top left with a sheen across the ice and a shade toward the far corner, bevelled stones that cast shadows, a glossy ball with its reflection, a gold exit lit from inside, faint skate marks for the slides made. Moves and par only in the big figure; the arrow pad and Undo / Reset in the dock. Presentation only, no new stamp.",
      stamp: false,
      notes: {
        easy: "8×8, stones only, as today", normal: "12×12: stones, boxes, gems, pits, a one-way tile", expert: "11×13: the most pieces; the figure row a little lower to keep today's width on 375×667",
        win: "The last slide into the gold exit, which flares", loss: "Time: the last slide replays past the line it needed, dotted, with its ghosts",
      },
    },
    build(level, state, size) {
      const d = SK[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 3 : d.moves;
      const figH = level === "expert" && size && size.H < 700 ? 48 : 64;
      let res = null;
      // A frame of 6 px plus whatever the square size's quarter-pixel rounding leaves, so a board that fills the
      // width is exactly today's width.
      const inner = (size ? size.W : 375) - 24 - 12, q = Math.floor((4 * inner) / d.cols) / 4;
      const rim = 6 + (inner - q * d.cols) / 2;
      return {
        cols: d.cols, rows: d.rows, rim, dockH: 116, figH, moves, par: d.par,
        time: state === "win" ? 17 : state === "loss" ? 0 : d.time, total: 60,
        board: (cell) => { res = skBoard(d, cell, state, rim); return res.el; },
        dock: (dock) => arrowDock(dock, "↶ Undo"),
        juice: state === "win" || state === "loss" ? {
          kind: state, text: `<span style="display:inline-block;padding:4px 12px;border-radius:999px;font-size:16px;background:rgb(12 8 24 / 0.82);box-shadow:0 0 0 1px rgb(255 255 255 / 0.14)">${state === "win" ? "Out!" : "Last slide"}</span>`, still: state === "loss",
          x: (c, b) => Math.max(64, Math.min(parseFloat(b.style.width) - 64, res.juiceAt[0] + res.rim)),
          y: (c) => Math.max(16, res.juiceAt[1] + res.rim - c * 0.75),
        } : null,
      };
    },
  };
})();
