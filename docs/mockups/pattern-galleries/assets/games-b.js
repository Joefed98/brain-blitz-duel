/* Pattern galleries, round 2: Skid, Heave, Lightbender, Topsy-Turvy. Each board starts from today's look (the live
   app's captures, assets/today/) and upgrades it. Mockups only: boards are illustrative, not proved by the games'
   solvers (Topsy-Turvy's swipe runs a small stand-in of its tilt rule). */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, arrows, undoReset, wrap, topLight, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  const W_ = (b) => parseFloat(b.style.width);
  const D4 = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

  /* Today's brick (Heave's walls, Lightbender's blocks), lit: three courses of bricks, deep mortar, a bright top edge. */
  function brickDefs(api) {
    api.lin("brick", [[0, "#d98466"], [0.5, "#c0654a"], [1, "#8f4430"]]);
    api.lin("brick2", [[0, "#cf7a5c"], [0.5, "#b35a40"], [1, "#82392a"]]);
    api.lin("mortar", [[0, "#7a4334"], [1, "#4e271d"]]);
  }
  function brick(api, parent, x, y, cell, seed) {
    const g = S("g", { transform: at(x, y) });
    g.append(S("rect", { width: cell, height: cell, fill: api.ref("mortar") }));
    const rows = 3, bh = cell / rows, gap = Math.max(1, cell * 0.04);
    for (let r = 0; r < rows; r++) {
      const off = (r + seed) % 2 ? 0 : -cell / 4;
      for (let k = -1; k < 3; k++) {
        const bx = off + k * cell / 2, x0 = Math.max(0, bx + gap / 2), x1 = Math.min(cell, bx + cell / 2 - gap / 2);
        if (x1 - x0 < 2) continue;
        g.append(S("rect", { x: x0, y: r * bh + gap / 2, width: x1 - x0, height: bh - gap, rx: 1, fill: api.ref((r + k + seed) % 3 ? "brick" : "brick2") }));
        g.append(S("rect", { x: x0 + 1, y: r * bh + gap / 2 + 0.5, width: x1 - x0 - 2, height: Math.max(1, bh * 0.16), fill: "#fff", opacity: 0.22 }));
      }
    }
    parent.append(g);
    return g;
  }

  /* ============================================================== SKID */
  function slide(p, d, cols, rows, rocks) {
    let [x, y] = p, n = 0;
    for (;;) {
      const nx = x + D4[d][0], ny = y + D4[d][1];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || rocks.has(nx + "," + ny)) break;
      x = nx; y = ny; n++;
    }
    return n ? [x, y] : null;
  }
  function skidLevel(cols, rows, seed, par, density) {
    for (let s = seed; s < seed + 800; s++) {
      const r = rng(s);
      const rocks = new Set();
      const want = Math.round(cols * rows * density);
      while (rocks.size < want) rocks.add(Math.floor(r() * cols) + "," + Math.floor(r() * rows));
      let pos = null;
      for (let k = 0; k < 50 && !pos; k++) { const p = [Math.floor(r() * cols), Math.floor(r() * rows)]; if (!rocks.has(p + "")) pos = p; }
      const stops = [pos], seen = new Set([pos + ""]), moves = [], swept = new Set([pos + ""]);
      for (let m = 0; m < par; m++) {
        const opts = shuffle(["U", "D", "L", "R"], r).map((d) => [d, slide(pos, d, cols, rows, rocks)]).filter(([, q]) => q && !seen.has(q + ""));
        if (!opts.length) break;
        const [d, q] = opts[0];
        for (let [x, y] = pos; x !== q[0] || y !== q[1]; x += D4[d][0], y += D4[d][1]) swept.add(x + "," + y);
        moves.push(d); stops.push(q); seen.add(q + ""); swept.add(q + ""); pos = q;
      }
      if (stops.length !== par + 1) continue;
      // Today's other squares, off the route: holes, thin ice, arrows, portal gems.
      const free = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!rocks.has(x + "," + y) && !swept.has(x + "," + y)) free.push([x, y]);
      const pick = shuffle(free, r);
      const n = Math.max(1, Math.round(cols * rows / 40));
      return { cols, rows, rocks, stops, moves, par, holes: pick.slice(0, n + 1), thin: pick.slice(n + 1, n * 2 + 2), gems: pick.slice(n * 2 + 2, n * 2 + 4),
        arrows: pick.slice(n * 2 + 4, n * 2 + 4 + Math.ceil(n / 2)).map((p, i) => [...p, ["L", "R", "U", "D"][i % 4]]) };
    }
    throw new Error("skid level");
  }
  // Today's sizes: Easy 8×8, Normal 12×12, Expert 11×13.
  const SK = {
    easy: { ...skidLevel(8, 8, 4, 4, 0.2), done: 2, time: 58 },
    normal: { ...skidLevel(12, 12, 12, 8, 0.24), done: 3, time: 52 },
    expert: { ...skidLevel(11, 13, 77, 10, 0.27), done: 4, time: 40 },
  };

  function skBoard(d, cell, state) {
    const rim = 8, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("frame", [[0, "#3a4670"], [1, "#161d36"]]);
    api.lin("ice", [[0, "#d9ebf8"], [0.5, "#b9d5ec"], [1, "#9fc2e2"]], 0, 0, 0.35, 1);
    api.lin("iceSheen", [[0, "#fff", 0], [0.5, "#fff", 0.55], [1, "#fff", 0]], 0, 0, 1, 0.4);
    api.lin("stoneTop", [[0, "#6b6f78"], [0.45, "#474a52"], [1, "#2a2c32"]]);
    api.rad("ball", [[0, "#e6f3ff"], [0.2, "#5aa8ff"], [0.75, "#1f5fc4"], [1, "#0a2257"]], 0.36, 0.3, 0.75);
    api.lin("exit", [[0, "#ffe9a6"], [0.45, "#e2b33c"], [1, "#8a6212"]]);
    api.rad("hole", [[0, "#000"], [0.75, "#0b1520"], [1, "#4a6a86"]]);
    api.rad("gem", [[0, "#ffe0f0"], [0.4, "#f04aa2"], [1, "#6e0b3f"]], 0.4, 0.35, 0.7);
    api.blur("soft", cell * 0.08);
    api.blur("cloud", cell * 0.45);
    api.glow("gold", cell * 0.16, 1.6);
    api.glow("ghost", 2, 1);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 12, fill: api.ref("frame") }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    api.def(S("clipPath", { id: `${api.id}-iceclip` }, S("rect", { width: W, height: Hh, rx: 4 })));
    const ice = S("g", { "clip-path": `url(#${api.id}-iceclip)` });
    b.append(ice);
    ice.append(S("rect", { width: W, height: Hh, fill: api.ref("ice") }));
    // Today's frosted ice, lit: faint squares, skate scratches, frost blooms, a broad sheen from the light.
    for (let x = 1; x < d.cols; x++) ice.append(S("line", { x1: x * cell, y1: 0, x2: x * cell, y2: Hh, stroke: "#fff", "stroke-opacity": 0.35 }));
    for (let y = 1; y < d.rows; y++) ice.append(S("line", { x1: 0, y1: y * cell, x2: W, y2: y * cell, stroke: "#fff", "stroke-opacity": 0.35 }));
    const r = rng(d.cols * 13 + d.rows);
    for (let k = 0; k < d.cols * 2; k++) {
      const x = r() * W, y = r() * Hh, a = r() * Math.PI, L = cell * (0.8 + r() * 2.5);
      ice.append(S("line", { x1: x, y1: y, x2: x + Math.cos(a) * L, y2: y + Math.sin(a) * L, stroke: "#fff", "stroke-opacity": 0.55, "stroke-width": 0.8 }));
    }
    for (let k = 0; k < d.cols * 2; k++) ice.append(S("circle", { cx: r() * W, cy: r() * Hh, r: cell * (0.6 + r() * 1.1), fill: k % 2 ? "#fff" : "#7fa9d4", opacity: k % 2 ? 0.16 : 0.22, filter: api.ref("cloud") }));
    ice.append(S("rect", { x: -W * 0.2, y: -Hh * 0.2, width: W * 0.45, height: Hh * 1.4, fill: api.ref("iceSheen"), transform: `rotate(-24 ${W / 2} ${Hh / 2})`, opacity: 0.8 }));
    // Today's squares: holes, thin ice (cracks), arrows, portal gems, the gold exit.
    for (const [x, y] of d.holes) {
      ice.append(S("circle", { cx: x * cell + cell / 2, cy: y * cell + cell / 2, r: cell * 0.33, fill: api.ref("hole") }));
      ice.append(S("path", { d: `M ${x * cell + cell * 0.22} ${y * cell + cell * 0.44} A ${cell * 0.33} ${cell * 0.33} 0 0 1 ${x * cell + cell * 0.78} ${y * cell + cell * 0.44}`, stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 1.2, fill: "none" }));
    }
    for (const [x, y] of d.thin) {
      const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
      ice.append(S("rect", { x: x * cell + 1, y: y * cell + 1, width: cell - 2, height: cell - 2, rx: 2, fill: "#3d6a94" }));
      ice.append(S("rect", { x: x * cell + 1, y: y * cell + 1, width: cell - 2, height: (cell - 2) * 0.45, rx: 2, fill: "#fff", opacity: 0.12 }));
      ice.append(S("path", { d: `M ${cx - cell * 0.38} ${cy - cell * 0.3} L ${cx} ${cy} L ${cx + cell * 0.35} ${cy - cell * 0.36} M ${cx} ${cy} L ${cx - cell * 0.2} ${cy + cell * 0.38} M ${cx} ${cy} L ${cx + cell * 0.38} ${cy + cell * 0.22}`, stroke: "#fff", "stroke-width": 1.6, fill: "none", opacity: 0.95 }));
      ice.append(S("path", { d: `M ${cx - cell * 0.38} ${cy - cell * 0.3} L ${cx} ${cy} L ${cx + cell * 0.38} ${cy + cell * 0.22}`, stroke: "#5b7f9e", "stroke-width": 0.8, fill: "none", transform: at(0.8, 0.8) }));
    }
    for (const [x, y, dir] of d.arrows) {
      const rot = { R: 0, D: 90, L: 180, U: 270 }[dir];
      ice.append(S("rect", { x: x * cell + 2, y: y * cell + 2, width: cell - 4, height: cell - 4, rx: cell * 0.14, fill: "#e9f3fb", stroke: "#8fb0cc", "stroke-width": 1 }));
      ice.append(S("path", { d: `M ${x * cell + cell * 0.4} ${y * cell + cell * 0.28} l ${cell * 0.22} ${cell * 0.22} l ${-cell * 0.22} ${cell * 0.22}`, stroke: "#3c4552", "stroke-width": 2.2, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", transform: `rotate(${rot} ${x * cell + cell / 2} ${y * cell + cell / 2})` }));
    }
    for (const [x, y] of d.gems) {
      const cx = x * cell + cell / 2, cy = y * cell + cell / 2, rr = cell * 0.3;
      ice.append(S("circle", { cx, cy: cy + rr * 0.3, r: rr, fill: "#6e0b3f", opacity: 0.25, filter: api.ref("soft") }));
      ice.append(S("circle", { cx, cy, r: rr, fill: api.ref("gem") }));
      ice.append(S("circle", { cx, cy, r: rr * 0.45, fill: "#2b0518" }));
      ice.append(S("path", { d: `M ${cx - rr * 0.6} ${cy - rr * 0.4} L ${cx} ${cy - rr * 0.85} L ${cx + rr * 0.6} ${cy - rr * 0.4}`, stroke: "#fff", "stroke-opacity": 0.8, "stroke-width": 1.2, fill: "none" }));
    }
    const exit = d.stops[d.stops.length - 1];
    const ex = exit[0] * cell, ey = exit[1] * cell;
    const exitG = S("g", { filter: state === "win" ? api.ref("gold") : null });
    exitG.append(S("rect", { x: ex + 2, y: ey + 2, width: cell - 4, height: cell - 4, rx: cell * 0.14, fill: api.ref("exit"), stroke: "#fff3c4", "stroke-width": 1 }));
    exitG.append(S("path", { d: `M ${ex + cell * 0.3} ${ey + cell * 0.5} h ${cell * 0.34} m ${-cell * 0.12} ${-cell * 0.12} l ${cell * 0.12} ${cell * 0.12} l ${-cell * 0.12} ${cell * 0.12} M ${ex + cell * 0.72} ${ey + cell * 0.3} v ${cell * 0.4}`, stroke: "#4a3306", "stroke-width": 2, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
    ice.append(exitG);
    // Today's grey stone blocks, lit: a shadow cast down the ice, a bevelled top, a bright upper edge.
    for (const k of d.rocks) {
      const [x, y] = k.split(",").map(Number);
      ice.append(S("rect", { x: x * cell + cell * 0.12, y: y * cell + cell * 0.22, width: cell * 0.86, height: cell * 0.86, rx: cell * 0.18, fill: "#28435c", opacity: 0.35, filter: api.ref("soft") }));
    }
    for (const k of d.rocks) {
      const [x, y] = k.split(",").map(Number);
      ice.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5, width: cell - 3, height: cell - 3, rx: cell * 0.18, fill: api.ref("stoneTop") }));
      ice.append(S("rect", { x: x * cell + cell * 0.12, y: y * cell + cell * 0.1, width: cell * 0.76, height: cell * 0.68, rx: cell * 0.12, fill: "#5d6068", opacity: 0.7 }));
      for (let k = 0; k < 7; k++) ice.append(S("circle", { cx: x * cell + cell * (0.18 + r() * 0.64), cy: y * cell + cell * (0.16 + r() * 0.6), r: cell * 0.025, fill: "#9a9ea6", opacity: 0.6 }));
      ice.append(S("path", { d: `M ${x * cell + cell * 0.2} ${y * cell + cell * 0.14} H ${x * cell + cell * 0.8}`, stroke: "#fff", "stroke-opacity": 0.55, "stroke-width": 1.2, "stroke-linecap": "round" }));
    }
    // The ball: where it is in each picture.
    const atStop = state === "win" ? d.stops.length - 2 : state === "loss" ? d.stops.length - 2 : d.done;
    const p = d.stops[Math.min(atStop, d.stops.length - 1)];
    const lastD = d.moves[d.stops.length - 2];
    let target = null;
    if (state === "win") target = exit;
    if (state === "loss") {
      // The last slide that went wrong: it slid the other way, along the row, and stopped short.
      const wrongD = { U: "L", D: "R", L: "U", R: "D" }[lastD];
      target = slide(p, wrongD, d.cols, d.rows, d.rocks) ?? slide(p, { U: "R", D: "L", L: "D", R: "U" }[lastD], d.cols, d.rows, d.rocks);
    }
    const bx = p[0] * cell + cell / 2, by = p[1] * cell + cell / 2, br = cell * 0.36;
    if (state === "loss" && target) {
      // Today's dotted "last slide" line, and the slide replaying with ghosts behind the ball.
      const tx = target[0] * cell + cell / 2, ty = target[1] * cell + cell / 2;
      ice.append(S("line", { x1: bx, y1: by, x2: tx, y2: ty, stroke: "#E5243F", "stroke-width": 2.5, "stroke-dasharray": "2 6", "stroke-linecap": "round" }));
      for (let k = 1; k <= 3; k++) {
        const gh = S("circle", { cx: bx + (tx - bx) * k / 4, cy: by + (ty - by) * k / 4, r: br * 0.9, fill: "#3b7fe0", class: "svgfx" });
        gh.style.setProperty("--op", 0.12 + k * 0.08);
        gh.style.animation = "sk-ghost 4s infinite"; gh.style.opacity = 0;
        ice.append(gh);
      }
      ice.append(S("circle", { cx: tx, cy: ty, r: cell * 0.46, fill: "none", stroke: "#E5243F", "stroke-width": 2.5, "stroke-dasharray": "3 4" }));
    }
    const ballG = S("g", { class: "svgfx" });
    ballG.append(S("ellipse", { cx: bx + br * 0.15, cy: by + br * 0.85, rx: br * 0.9, ry: br * 0.3, fill: "#1f4f7a", opacity: 0.35, filter: api.ref("soft") }));
    ballG.append(S("circle", { cx: bx, cy: by, r: br, fill: api.ref("ball") }));
    ballG.append(S("ellipse", { cx: bx - br * 0.35, cy: by - br * 0.4, rx: br * 0.25, ry: br * 0.15, fill: "#fff", opacity: 0.9, transform: `rotate(-30 ${bx - br * 0.35} ${by - br * 0.4})` }));
    // Its reflection on the ice.
    ballG.append(S("ellipse", { cx: bx, cy: by + br * 1.15, rx: br * 0.55, ry: br * 0.14, fill: "#5aa8ff", opacity: 0.25 }));
    if (target) {
      ballG.style.setProperty("--dx", (target[0] - p[0]) * cell + "px");
      ballG.style.setProperty("--dy", (target[1] - p[1]) * cell + "px");
      ballG.style.animation = "sk-slide 4s cubic-bezier(.2,.7,.25,1) infinite";
    }
    ice.append(ballG);
    if (state === "win") {
      const fl = S("rect", { x: ex - 2, y: ey - 2, width: cell + 4, height: cell + 4, rx: cell * 0.2, fill: "none", stroke: "#F7D774", "stroke-width": 3, filter: api.ref("gold"), class: "svgfx" });
      fl.style.animation = "sk-flare 4s infinite"; fl.style.opacity = 0;
      ice.append(fl);
    }
    const el = wrap(api, W + rim * 2, Hh + rim * 2);
    el.dataset.ex = rim + ex + cell / 2; el.dataset.ey = rim + ey;
    if (target) { el.dataset.tx = rim + target[0] * cell + cell / 2; el.dataset.ty = rim + target[1] * cell; }
    return el;
  }

  GAMES.skid = {
    name: "Skid", endLevel: "normal",
    build(level, state) {
      const d = SK[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 2 : d.done;
      return {
        cols: d.cols, rows: d.rows, rim: 8, dockH: 52 + 10 + 52 + 20, moves, par: d.par, unit: "slides", time: state === "win" ? 21 : state === "loss" ? 0 : d.time, total: 60,
        goal: "Slide the ball to the gold exit", progress: null,
        board: (cell) => skBoard(d, cell, state),
        dock: (dock) => { arrows(dock); undoReset(dock); },
        juice: state === "win" ? { kind: "win", text: "Home!", x: (c, b) => Math.min(W_(b) - 40, Math.max(40, Number(b.dataset.ex))), y: (c, b) => Number(b.dataset.ey) - 12, delay: "0.3s" }
          : state === "loss" ? { kind: "loss", text: "Last slide", still: true, x: (c, b) => Math.min(W_(b) - 50, Math.max(50, Number(b.dataset.tx))), y: (c, b) => Number(b.dataset.ty) - 12 } : null,
      };
    },
  };

  /* ============================================================== HEAVE */
  // Today's 9×9 warehouse: brick walls, cream floor. $ crate, . mark, * crate on its mark, @ the worker. The first
  // crate and the last mark are today's gold pair.
  const HV = {
    easy: { par: 14, moves: 5, time: 66, map: ["#########", "#   #   #", "# $ . $ #", "#  ##   #", "#@ $  . #", "#   #   #", "# .  ## #", "#       #", "#########"] },
    normal: { par: 27, moves: 9, time: 58, map: ["#########", "#.  #  .#", "# $   $ #", "#  #@#  #", "# $ . $ #", "#   #   #", "#. $  ###", "#    .  #", "#########"] },
    expert: { par: 38, moves: 16, time: 41, warn: true, map: ["#########", "#$  .#  #", "#  $    #", "# ## #  #", "#. $@ $.#", "#  #  # #", "#.$  .$ #", "#  . $ .#", "#########"] },
    win: { par: 27, moves: 27, time: 9, map: ["#########", "#*  #  *#", "#       #", "#  # #  #", "#   *@  #", "#   #   #", "#*    ###", "#    *  #", "#########"] },
    loss: { par: 27, moves: 33, time: 0, map: ["#########", "#*  #  .#", "# $     #", "#  #@#  #", "#   *   #", "#   #   #", "#.    ###", "#$   *  #", "#########"] },
  };
  function parseMap(m) {
    const rows = m.length, cols = m[0].length, walls = new Set(), crates = [], targets = [];
    let player = null;
    m.forEach((line, y) => {
      if (line.length !== cols) console.warn("heave: ragged row", y, line);
      [...line].forEach((ch, x) => {
        if (ch === "#") walls.add(x + "," + y);
        if (ch === "$" || ch === "*") crates.push([x, y]);
        if (ch === "." || ch === "*" || ch === "+") targets.push([x, y]);
        if (ch === "@" || ch === "+") player = [x, y];
      });
    });
    if (crates.length !== targets.length) console.warn("heave: crates and targets differ", m);
    const onT = (p) => targets.some((t) => t[0] === p[0] && t[1] === p[1]);
    const wall = (x, y) => walls.has(x + "," + y);
    // Stuck for good: a crate off a mark with walls on two adjacent sides (a corner).
    const dead = crates.filter((c) => !onT(c) && ((wall(c[0], c[1] - 1) || wall(c[0], c[1] + 1)) && (wall(c[0] - 1, c[1]) || wall(c[0] + 1, c[1]))));
    return { rows, cols, walls, crates, targets, player, onT, dead, wall };
  }

  function hvBoard(d, cell, state) {
    const m = parseMap(d.map);
    const W = m.cols * cell, Hh = m.rows * cell, rim = 4;
    const api = svg(W + rim * 2, Hh + rim * 2);
    brickDefs(api);
    api.lin("floor", [[0, "#efe7d8"], [1, "#d6cab4"]]);
    api.lin("crate", [[0, "#e7b27a"], [0.45, "#c58646"], [1, "#7a4a1c"]], 0, 0, 0.2, 1);
    api.lin("plank", [[0, "#d39a5c"], [1, "#9c6630"]]);
    api.lin("goldCrate", [[0, "#fff1c0"], [0.35, "#e9c15a"], [0.7, "#b8862a"], [1, "#6e4b0c"]], 0, 0, 0.2, 1);
    api.lin("mark", [[0, "#4a4d55"], [1, "#2c2e33"]]);
    api.rad("helmet", [[0, "#ffffff"], [0.55, "#d9dde4"], [1, "#7c8492"]], 0.4, 0.3, 0.7);
    api.blur("soft", cell * 0.08);
    api.blur("cloud", cell * 0.45);
    api.glow("ring", cell * 0.12, 1.6);
    api.glow("amber", cell * 0.1, 1.4);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 12, fill: "#3a1d14" }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    // Today's cream floor, lit from above: bevelled flagstones, brighter in the middle of the room.
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      if (m.wall(x, y)) continue;
      b.append(S("rect", { x: x * cell + 0.5, y: y * cell + 0.5, width: cell - 1, height: cell - 1, rx: 2, fill: api.ref("floor") }));
      b.append(S("path", { d: `M ${x * cell + 1.5} ${y * cell + cell - 2} V ${y * cell + 1.5} H ${x * cell + cell - 2}`, stroke: "#fff", "stroke-opacity": 0.8, fill: "none" }));
      b.append(S("path", { d: `M ${x * cell + 1.5} ${y * cell + cell - 1} H ${x * cell + cell - 1} V ${y * cell + 1.5}`, stroke: "#9d8f77", "stroke-opacity": 0.6, fill: "none" }));
    }
    topLight(api, b, W, Hh, 0.3);
    // The walls stand up: a soft shadow falls onto the floor below and right of every wall.
    for (const k of m.walls) {
      const [x, y] = k.split(",").map(Number);
      if (!m.wall(x, y + 1) && y + 1 < m.rows) b.append(S("rect", { x: x * cell, y: (y + 1) * cell, width: cell, height: cell * 0.22, fill: "#3b2410", opacity: 0.28, filter: api.ref("soft") }));
      if (!m.wall(x + 1, y) && x + 1 < m.cols) b.append(S("rect", { x: (x + 1) * cell, y: y * cell, width: cell * 0.14, height: cell, fill: "#3b2410", opacity: 0.2, filter: api.ref("soft") }));
    }
    for (const k of m.walls) {
      const [x, y] = k.split(",").map(Number);
      brick(api, b, x * cell, y * cell, cell, x + y);
    }
    // A bright top edge where a wall meets the floor above it, so the courses read as raised.
    for (const k of m.walls) {
      const [x, y] = k.split(",").map(Number);
      if (y > 0 && !m.wall(x, y - 1)) b.append(S("line", { x1: x * cell, y1: y * cell + 0.8, x2: x * cell + cell, y2: y * cell + 0.8, stroke: "#ffd9c4", "stroke-opacity": 0.7, "stroke-width": 1.4 }));
    }
    // Today's marks: a dark plate, white corner brackets, a crosshair; the gold one a gold diamond plate.
    const goldT = m.targets[m.targets.length - 1];
    m.targets.forEach((t) => {
      const x = t[0] * cell, y = t[1] * cell, gold = t === goldT, q = cell * 0.18;
      if (gold) {
        b.append(S("rect", { x: x + cell * 0.12, y: y + cell * 0.12, width: cell * 0.76, height: cell * 0.76, rx: 3, fill: api.ref("goldCrate"), opacity: 0.9 }));
        b.append(S("path", { d: `M ${x + cell / 2} ${y + cell * 0.26} L ${x + cell * 0.74} ${y + cell / 2} L ${x + cell / 2} ${y + cell * 0.74} L ${x + cell * 0.26} ${y + cell / 2} Z`, fill: "#6e4b0c", opacity: 0.8 }));
        return;
      }
      b.append(S("rect", { x: x + cell * 0.12, y: y + cell * 0.12, width: cell * 0.76, height: cell * 0.76, rx: 3, fill: api.ref("mark") }));
      const c0 = x + cell * 0.2, c1 = x + cell * 0.8, r0 = y + cell * 0.2, r1 = y + cell * 0.8;
      b.append(S("path", { d: `M ${c0} ${r0 + q} V ${r0} H ${c0 + q} M ${c1 - q} ${r0} H ${c1} V ${r0 + q} M ${c1} ${r1 - q} V ${r1} H ${c1 - q} M ${c0 + q} ${r1} H ${c0} V ${r1 - q} M ${x + cell / 2 - q * 0.6} ${y + cell / 2} h ${q * 1.2} M ${x + cell / 2} ${y + cell / 2 - q * 0.6} v ${q * 1.2}`,
        stroke: "#f2f2f2", "stroke-width": 1.6, fill: "none" }));
    });
    // Crates: today's wooden crates (planks and a brace), lit; on its mark a crate gets a gold ring.
    m.crates.forEach((c, i) => {
      const x = c[0] * cell, y = c[1] * cell, home = m.onT(c), gold = i === 0;
      const g = S("g", { class: "svgfx" });
      g.append(S("rect", { x: x + cell * 0.12, y: y + cell * 0.2, width: cell * 0.82, height: cell * 0.82, rx: 3, fill: "#2a1606", opacity: 0.4, filter: api.ref("soft") }));
      g.append(S("rect", { x: x + cell * 0.08, y: y + cell * 0.08, width: cell * 0.84, height: cell * 0.84, rx: 3, fill: api.ref(gold ? "goldCrate" : "crate"), stroke: gold ? "#5c3d08" : "#5a3412", "stroke-width": 1.4 }));
      g.append(S("rect", { x: x + cell * 0.16, y: y + cell * 0.16, width: cell * 0.68, height: cell * 0.68, rx: 2, fill: "none", stroke: gold ? "#8a6212" : "#7a4a1c", "stroke-width": 1.2, opacity: 0.8 }));
      g.append(S("path", { d: `M ${x + cell * 0.2} ${y + cell * 0.2} L ${x + cell * 0.8} ${y + cell * 0.8}`, stroke: gold ? "#8a6212" : "#7a4a1c", "stroke-width": cell * 0.09, "stroke-linecap": "round" }));
      g.append(S("path", { d: `M ${x + cell * 0.2} ${y + cell * 0.2} L ${x + cell * 0.8} ${y + cell * 0.8}`, stroke: "#fff", "stroke-opacity": 0.25, "stroke-width": 1, transform: at(-1, -1) }));
      g.append(S("line", { x1: x + cell * 0.12, y1: y + cell * 0.11, x2: x + cell * 0.88, y2: y + cell * 0.11, stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 1.2 }));
      if (state === "win") { g.style.animation = "hv-settle 4s ease-out infinite"; g.style.animationDelay = `${i * 0.12}s`; }
      b.append(g);
      if (home) {
        const ring = S("rect", { x: x + cell * 0.03, y: y + cell * 0.03, width: cell * 0.94, height: cell * 0.94, rx: cell * 0.16, fill: "none", stroke: "#F3C65A", "stroke-width": 2.6, filter: api.ref("ring") });
        if (state === "win") { ring.style.animation = "hv-ring 4s infinite"; ring.style.animationDelay = `${i * 0.12}s`; ring.style.opacity = 0; }
        b.append(ring);
      }
    });
    // The worker: today's little figure, lit (a white helmet, a dark visor, a shadow on the floor).
    if (m.player) {
      const cx = m.player[0] * cell + cell / 2, cy = m.player[1] * cell + cell / 2;
      b.append(S("ellipse", { cx: cx + 1, cy: cy + cell * 0.3, rx: cell * 0.3, ry: cell * 0.1, fill: "#2a1606", opacity: 0.35, filter: api.ref("soft") }));
      b.append(S("rect", { x: cx - cell * 0.24, y: cy - cell * 0.02, width: cell * 0.48, height: cell * 0.34, rx: cell * 0.12, fill: "#3a4a6e" }));
      b.append(S("circle", { cx, cy: cy - cell * 0.08, r: cell * 0.24, fill: api.ref("helmet") }));
      b.append(S("rect", { x: cx - cell * 0.16, y: cy - cell * 0.1, width: cell * 0.32, height: cell * 0.12, rx: cell * 0.06, fill: "#1b2233" }));
      b.append(S("ellipse", { cx: cx - cell * 0.08, cy: cy - cell * 0.2, rx: cell * 0.07, ry: cell * 0.04, fill: "#fff" }));
    }
    // B: a crate pushed into a corner it can't leave: amber now (Expert), red and crossed at the loss.
    const dead = m.dead[0];
    if (dead && (d.warn || state === "loss")) {
      const x = dead[0] * cell, y = dead[1] * cell, loss = state === "loss";
      const col = loss ? "#FF3B5C" : "#FF9A3D";
      const o = S("rect", { x: x + 1.5, y: y + 1.5, width: cell - 3, height: cell - 3, rx: cell * 0.16, fill: "none", stroke: col, "stroke-width": 3, filter: api.ref("amber") });
      o.style.animation = "pulse 1.2s ease-in-out infinite";
      b.append(o);
      if (loss) b.append(S("path", { d: `M ${x + cell * 0.25} ${y + cell * 0.25} L ${x + cell * 0.75} ${y + cell * 0.75} M ${x + cell * 0.75} ${y + cell * 0.25} L ${x + cell * 0.25} ${y + cell * 0.75}`, stroke: col, "stroke-width": 4, "stroke-linecap": "round" }));
      else {
        b.append(S("circle", { cx: x + cell * 0.86, cy: y + cell * 0.14, r: cell * 0.17, fill: col, stroke: "#1b1404", "stroke-width": 1 }));
        b.append(S("text", { x: x + cell * 0.86, y: y + cell * 0.14 + cell * 0.07, "text-anchor": "middle", "font-size": cell * 0.22, "font-weight": 800, "font-family": "Archivo", fill: "#1b1404" }, "!"));
      }
    }
    const el = wrap(api, W + rim * 2, Hh + rim * 2);
    if (dead) { el.dataset.dx = rim + dead[0] * cell; el.dataset.dy = rim + dead[1] * cell; }
    el.dataset.cell = cell;
    return el;
  }

  GAMES.heave = {
    name: "Heave", endLevel: "normal",
    build(level, state) {
      const d = state === "win" ? HV.win : state === "loss" ? HV.loss : HV[level];
      const m = parseMap(d.map);
      const home = m.crates.filter((c) => m.onT(c)).length;
      const goldHome = m.onT(m.crates[0]) && m.targets[m.targets.length - 1] + "" === m.crates[0] + "";
      return {
        cols: m.cols, rows: m.rows, rim: 4, dockH: 30 + 52 + 10 + 52 + 26, moves: d.moves, par: d.par, unit: "pushes", time: d.time, total: 75,
        goal: "Push every crate onto a mark", progress: ["Progress", `${home} / ${m.crates.length} home`],
        board: (cell) => hvBoard(d, cell, state),
        dock: (dock) => {
          dock.append(H("div", "chips", `<span class="chip">Gold crate <b>${state === "win" || goldHome ? "home" : "not yet"}</b></span>`));
          arrows(dock, "dark");
          // A: Undo costs a move (a new stamp); the button says so.
          undoReset(dock, true);
        },
        juice: state === "win" ? { kind: "win", text: "All home", x: (c, b) => W_(b) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: "Stuck for good", still: true, x: (c, b) => Math.max(70, Number(b.dataset.dx) + 20), y: (c, b) => Number(b.dataset.dy) - 12 }
          : d.warn ? { kind: "warn", text: "Stuck for good", still: true, x: (c, b) => Math.max(70, Number(b.dataset.dx) + 30), y: (c, b) => Number(b.dataset.dy) + Number(b.dataset.cell) * 1.55 } : null,
      };
    },
  };

  /* ============================================================== LIGHTBENDER */
  const TURN = { "/": { E: "N", N: "E", W: "S", S: "W" }, "\\": { E: "S", S: "E", W: "N", N: "W" } };
  const DV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  function lbLevel(cols, rows, seed, gems, bricksShare, bombs) {
    for (let s = seed; s < seed + 3000; s++) {
      const r = rng(s);
      const er = 1 + Math.floor(r() * (rows - 2));
      let x = 0, y = er, dir = "E";
      const path = [], seen = new Set(), mirrors = new Map();
      let since = 0, ok = false;
      for (let step = 0; step < cols * rows; step++) {
        if (seen.has(x + "," + y)) break;
        seen.add(x + "," + y);
        path.push([x, y]);
        if (since >= 2 && r() < 0.4 && path.length > 1) {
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
      if (!ok || mirrors.size < 4 || path.length < cols + rows) continue;
      const straight = path.filter((p) => !mirrors.has(p + "") && p[0] > 0);
      if (straight.length < gems + 2) continue;
      const pos = new Map(path.map((p, i) => [p + "", i]));
      const gemList = shuffle(straight, r).slice(0, gems).sort((a, b) => pos.get(a + "") - pos.get(b + ""));
      const free = [];
      for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < cols; xx++) if (!seen.has(xx + "," + yy)) free.push([xx, yy]);
      const pick = shuffle(free, r);
      const nb = Math.round(cols * rows * bricksShare);
      return { cols, rows, er, path, mirrors, gems: gemList, blocks: new Set(pick.slice(0, nb).map((p) => p + "")), bombs: pick.slice(nb, nb + bombs) };
    }
    throw new Error("lightbender level");
  }
  function trace(d, placed) {
    // The beam from the emitter, turning at placed mirrors only, until it leaves the board or meets a brick or bomb.
    let x = 0, y = d.er, dir = "E";
    const pts = [[-0.5, d.er]], visited = [];
    const bombAt = new Set(d.bombs.map((p) => p + ""));
    for (let step = 0; step < 300; step++) {
      if (x < 0 || y < 0 || x >= d.cols || y >= d.rows) { pts.push([x - DV[dir][0] * 0.5, y - DV[dir][1] * 0.5]); return { pts, visited, end: "edge" }; }
      if (d.blocks.has(x + "," + y) || bombAt.has(x + "," + y)) { pts.push([x - DV[dir][0] * 0.5, y - DV[dir][1] * 0.5]); return { pts, visited, end: "block" }; }
      visited.push([x, y]);
      const m = placed.get(x + "," + y);
      if (m) { pts.push([x, y]); dir = TURN[m][dir]; }
      x += DV[dir][0]; y += DV[dir][1];
    }
    return { pts, visited, end: "loop" };
  }
  // Today's 10×10 bench at every level; harder levels hold more bricks, bombs and mirrors to place.
  const LB = {
    easy: { ...lbLevel(10, 10, 2, 6, 0.18, 3), par: 4, moves: 0, time: 57 },
    normal: { ...lbLevel(10, 10, 8, 6, 0.22, 4), par: 7, moves: 3, time: 50 },
    expert: { ...lbLevel(10, 10, 29, 6, 0.26, 7), par: 11, moves: 5, time: 37 },
  };

  function lbBoard(d, cell, state) {
    const rim = 8, W = d.cols * cell, Hh = d.rows * cell;
    const api = svg(W + rim * 2, Hh + rim * 2);
    brickDefs(api);
    api.lin("cellLB", [[0, "#3a2b86"], [1, "#2a1f63"]]);
    api.lin("frameLB", [[0, "#2a2160"], [1, "#120d2c"]]);
    api.rad("bomb", [[0, "#8a8f99"], [0.35, "#2b2e35"], [1, "#050608"]], 0.36, 0.3, 0.75);
    api.rad("gemOff", [[0, "#ffffff"], [0.35, "#c9cfdc"], [1, "#5b6274"]], 0.38, 0.32, 0.75);
    api.rad("gemOn", [[0, "#ffffff"], [0.3, "#d6fbff"], [0.7, "#28e1ff"], [1, "#0a6b8a"]], 0.38, 0.32, 0.75);
    api.lin("mirror", [[0, "#ffffff"], [0.5, "#c9d2e2"], [1, "#7c879b"]]);
    api.lin("emit", [[0, "#5b6274"], [1, "#22252e"]]);
    api.glow("beam", cell * 0.18, 1.8);
    api.glow("hot", cell * 0.12, 1.6);
    api.blur("soft", cell * 0.07);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 12, fill: api.ref("frameLB") }));
    root.append(S("rect", { x: 0.5, y: 0.5, width: W + rim * 2 - 1, height: Hh + rim * 2 - 1, rx: 11.5, fill: "none", stroke: "#fff", "stroke-opacity": 0.12 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    // Today's purple squares, bevelled and lit.
    for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) {
      b.append(S("rect", { x: x * cell + 0.75, y: y * cell + 0.75, width: cell - 1.5, height: cell - 1.5, rx: 2, fill: api.ref("cellLB") }));
      b.append(S("path", { d: `M ${x * cell + 1.5} ${y * cell + cell - 2} V ${y * cell + 1.5} H ${x * cell + cell - 2}`, stroke: "#fff", "stroke-opacity": 0.08, fill: "none" }));
    }
    topLight(api, b, W, Hh, 0.1);
    for (const k of d.blocks) {
      const [x, y] = k.split(",").map(Number);
      b.append(S("rect", { x: x * cell + cell * 0.06, y: y * cell + cell * 0.14, width: cell, height: cell, fill: "#0a0620", opacity: 0.5, filter: api.ref("soft") }));
    }
    for (const k of d.blocks) { const [x, y] = k.split(",").map(Number); brick(api, b, x * cell + 1, y * cell + 1, cell - 2, x * 3 + y); }
    for (const [x, y] of d.bombs) {
      const cx = x * cell + cell / 2, cy = y * cell + cell * 0.55, rr = cell * 0.3;
      b.append(S("ellipse", { cx: cx + 1, cy: cy + rr * 0.9, rx: rr, ry: rr * 0.3, fill: "#000", opacity: 0.4, filter: api.ref("soft") }));
      b.append(S("circle", { cx, cy, r: rr, fill: api.ref("bomb") }));
      b.append(S("rect", { x: cx - rr * 0.3, y: cy - rr * 1.15, width: rr * 0.6, height: rr * 0.3, rx: 1.5, fill: "#5b6274" }));
      b.append(S("path", { d: `M ${cx} ${cy - rr * 1.15} q ${rr * 0.3} ${-rr * 0.4} ${rr * 0.6} ${-rr * 0.2}`, stroke: "#c9a46a", "stroke-width": 1.5, fill: "none" }));
      b.append(S("circle", { cx: cx + rr * 0.62, cy: cy - rr * 1.35, r: rr * 0.16, fill: "#ffcf5a", filter: api.ref("hot") }));
    }
    // How many of the route's mirrors are placed in each picture; the beam is shown once a shot is fired.
    const mlist = [...d.mirrors];
    const placedN = state === "win" ? mlist.length : state === "loss" ? mlist.length - 1 : { 0: 0 }[d.moves] ?? Math.min(mlist.length - 1, d.moves);
    const placed = new Map(mlist.slice(0, placedN));
    const fired = state === "win" || state === "loss" || placedN > 0;
    const tr = trace(d, placed);
    const litGems = new Set(tr.visited.map((p) => p + ""));
    // Mirrors: today's gold-ringed squares holding a silver mirror, lit.
    for (const [k, kind] of placed) {
      const [x, y] = k.split(",").map(Number);
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5, width: cell - 3, height: cell - 3, rx: cell * 0.14, fill: "#1b1440", stroke: "#E2C07A", "stroke-width": 1.6 }));
      const p0 = kind === "/" ? [x * cell + cell * 0.18, y * cell + cell * 0.82] : [x * cell + cell * 0.18, y * cell + cell * 0.18];
      const p1 = kind === "/" ? [x * cell + cell * 0.82, y * cell + cell * 0.18] : [x * cell + cell * 0.82, y * cell + cell * 0.82];
      b.append(S("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: api.ref("mirror"), "stroke-width": cell * 0.14, "stroke-linecap": "round" }));
      b.append(S("line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: "#fff", "stroke-width": 1.2, "stroke-linecap": "round", opacity: 0.9, transform: at(-1, -1) }));
    }
    // Gems: today's silver discs; lit cyan-white when the beam passes through.
    const beamOrder = new Map(tr.visited.map((p, i) => [p + "", i]));
    d.gems.forEach((g) => {
      const cx = g[0] * cell + cell / 2, cy = g[1] * cell + cell / 2, rr = cell * 0.3, on = fired && litGems.has(g + "");
      b.append(S("ellipse", { cx, cy: cy + rr * 0.85, rx: rr * 0.8, ry: rr * 0.25, fill: "#000", opacity: 0.35, filter: api.ref("soft") }));
      b.append(S("circle", { cx, cy, r: rr, fill: api.ref("gemOff") }));
      b.append(S("path", { d: `M ${cx - rr * 0.6} ${cy - rr * 0.2} L ${cx} ${cy - rr * 0.75} L ${cx + rr * 0.6} ${cy - rr * 0.2} L ${cx} ${cy + rr * 0.7} Z M ${cx - rr * 0.6} ${cy - rr * 0.2} H ${cx + rr * 0.6}`, stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 1, fill: "none" }));
      if (on || state === "win") {
        const lit = S("g", { filter: api.ref("hot") });
        lit.append(S("circle", { cx, cy, r: rr * 1.05, fill: api.ref("gemOn") }));
        lit.append(S("path", { d: `M ${cx - rr * 0.6} ${cy - rr * 0.2} L ${cx} ${cy - rr * 0.75} L ${cx + rr * 0.6} ${cy - rr * 0.2} L ${cx} ${cy + rr * 0.7} Z`, stroke: "#fff", "stroke-width": 1.2, fill: "none" }));
        if (state === "win") {
          const t = 0.12 + 0.5 * ((beamOrder.get(g + "") ?? 0) / Math.max(1, tr.visited.length));
          lit.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: t }, { opacity: 1, offset: t + 0.04 }, { opacity: 1, offset: 0.9 }, { opacity: 0, offset: 1 }], { duration: 4000, iterations: Infinity });
        }
        b.append(lit);
      } else if (state === "loss") {
        b.append(S("circle", { cx, cy, r: rr * 1.35, fill: "none", stroke: "#FF5A6E", "stroke-width": 2, "stroke-dasharray": "3 3" }));
      }
    });
    // The emitter: today's lamp on the left edge, its lens lit.
    const ey = d.er * cell + cell / 2;
    b.append(S("rect", { x: -rim + 1, y: ey - cell * 0.32, width: cell * 0.5 + rim, height: cell * 0.64, rx: 4, fill: api.ref("emit"), stroke: "#8a93a3", "stroke-width": 1 }));
    b.append(S("circle", { cx: cell * 0.36, cy: ey, r: cell * 0.13, fill: "#fff", filter: api.ref("hot") }));
    if (fired) {
      // The brighter beam: a wide coloured glow, a hot white core.
      const dd = tr.pts.map((p, i) => `${i ? "L" : "M"} ${p[0] * cell + cell / 2} ${p[1] * cell + cell / 2}`).join(" ");
      const glow = S("path", { d: dd, stroke: "#ff3df2", "stroke-width": cell * 0.22, fill: "none", filter: api.ref("beam"), "stroke-linejoin": "round", opacity: 0.85 });
      const core = S("path", { d: dd, stroke: "#fff", "stroke-width": cell * 0.07, fill: "none", "stroke-linejoin": "round" });
      b.append(glow, core);
      if (state === "win") {
        requestAnimationFrame(() => {
          const L = core.getTotalLength();
          for (const p of [glow, core]) { p.style.strokeDasharray = `${L} ${L}`; p.style.setProperty("--len", L); p.style.animation = "lb-beam 4s ease-in-out infinite"; }
        });
      }
      if (state === "loss" || tr.end === "block") {
        const end = tr.pts[tr.pts.length - 1];
        const ex = end[0] * cell + cell / 2, ey2 = end[1] * cell + cell / 2;
        const spark = S("g", { class: "svgfx" });
        for (let a = 0; a < 8; a++) spark.append(S("line", { x1: ex, y1: ey2, x2: ex + Math.cos(a * Math.PI / 4) * cell * 0.3, y2: ey2 + Math.sin(a * Math.PI / 4) * cell * 0.3, stroke: "#ffe3fb", "stroke-width": 2, "stroke-linecap": "round" }));
        spark.style.animation = "lb-spark 0.8s ease-in-out infinite";
        b.append(spark);
        if (state === "loss") {
          const ring = S("circle", { cx: ex, cy: ey2, r: cell * 0.48, fill: "none", stroke: "#FF5A6E", "stroke-width": 3 });
          ring.style.animation = "pulse 1.1s ease-in-out infinite";
          b.append(ring);
        }
      }
    }
    const el = wrap(api, W + rim * 2, Hh + rim * 2);
    const end = tr.pts[tr.pts.length - 1];
    el.dataset.bx = rim + end[0] * cell + cell / 2; el.dataset.by = rim + end[1] * cell + cell / 2;
    el.dataset.lit = fired ? d.gems.filter((g) => litGems.has(g + "")).length : 0;
    el.dataset.cell = cell;
    return el;
  }

  GAMES.lightbender = {
    name: "Lightbender", endLevel: "normal",
    build(level, state) {
      const d = LB[level];
      const mN = d.mirrors.size;
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 1 : d.moves;
      const shots = state === "win" ? 1 : state === "loss" ? 0 : d.moves ? 2 : 3;
      let lit = 0;
      return {
        cols: d.cols, rows: d.rows, rim: 8, dockH: 52 + 10 + 52 + 20, moves, par: d.par, unit: "mirrors", time: state === "win" ? 22 : state === "loss" ? 0 : d.time, total: 75,
        goal: "Light all six gems with one beam", progress: ["Progress", `<span data-gems>0</span> / ${d.gems.length} gems`],
        board: (cell) => { const el = lbBoard(d, cell, state); lit = state === "win" ? d.gems.length : Number(el.dataset.lit); return el; },
        dock: (dock) => {
          const pick = buttons(dock, [{ html: `<svg width="22" height="22" viewBox="0 0 22 22"><path d="M4 18 L18 4" stroke="#dfe5f0" stroke-width="3" stroke-linecap="round"/></svg> ${Math.max(0, mN + 2 - moves)}`, cls: "arrow" },
            { html: `<svg width="22" height="22" viewBox="0 0 22 22"><path d="M11 3 L19 11 L11 19 L3 11 Z" fill="none" stroke="#c9b6ff" stroke-width="2"/><path d="M3 11 H19" stroke="#c9b6ff" stroke-width="2"/></svg> 1`, cls: "arrow" },
            { html: "↻", cls: "arrow" }]);
          pick.firstChild.style.boxShadow = "inset 0 0 0 2px #E2C07A, 0 4px 0 rgb(4 6 12 / 0.55)";
          const row = buttons(dock, [{ html: "FIRE", cls: "fire" }, { html: "↶" }]);
          row.append(H("div", "", `<div style="font:700 12px Archivo;color:var(--jz-text-2);letter-spacing:.08em">SHOTS LEFT</div><div style="font:800 22px Archivo;text-align:center">${shots}</div>`));
        },
        after(el) { const s = el.querySelector("[data-gems]"); if (s) s.textContent = lit; },
        juice: state === "win" ? { kind: "win", text: "All six lit", x: (c, b) => W_(b) / 2, y: () => -14 }
          : state === "loss" ? { kind: "loss", text: "Beam ends here", still: true, x: (c, b) => Math.min(W_(b) - 70, Math.max(70, Number(b.dataset.bx))), y: (c, b) => Number(b.dataset.by) - Number(b.dataset.cell) * 0.85 } : null,
      };
    },
  };

  /* ============================================================== TOPSY-TURVY */
  // Today's balls and holes: each colour with its own white mark.
  const BALLS = [["#FFE58A", "#E2B23A", "#6e4b0c"], ["#9ff5ea", "#16C2AE", "#06504a"], ["#d8c2ff", "#8A4FE0", "#331168"], ["#ffb3d9", "#F0479A", "#6e0c3d"],
    ["#a8cdff", "#2F7DE1", "#0e2c66"], ["#ffc08a", "#EE7B16", "#6e3405"], ["#d8f7a0", "#7cc42a", "#38560a"], ["#ffffff", "#d5dbe7", "#5b6478"]];
  function ttRoll(walls, cols, rows, balls, homes, locked, dir) {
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
  function ttLevel(cols, rows, seed, par, nBalls, density, mid) {
    for (let s = seed; s < seed + 20000; s++) {
      const r = rng(s);
      const walls = new Set();
      for (let k = 0; k < cols * rows * density; k++) walls.add(Math.floor(r() * cols) + "," + Math.floor(r() * rows));
      const free = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!walls.has(x + "," + y)) free.push([x, y]);
      const starts = shuffle(free, r).slice(0, nBalls);
      let pos = starts.map((p) => p.slice());
      const seq = [];
      const none = starts.map(() => [-9, -9]);
      // Each ball's hole is where it rests after one of the tilts (its own, seeded), so the holes sit all over the
      // board, as today's, not all against the last tilt's wall.
      const at = starts.map(() => 1 + Math.floor(r() * par));
      const homesAt = starts.map(() => null);
      for (let m = 0; m < par; m++) {
        const d = shuffle(["U", "D", "L", "R"], r).filter((q) => q !== seq[seq.length - 1])[0];
        pos = ttRoll(walls, cols, rows, pos, none, starts.map(() => false), d).pos;
        seq.push(d);
        pos.forEach((p, i) => { if (at[i] === m + 1) homesAt[i] = p.slice(); });
      }
      const homes = homesAt;
      if (homes.some((p, i) => Math.abs(p[0] - starts[i][0]) + Math.abs(p[1] - starts[i][1]) < 2)) continue;
      if (new Set(homes.map((p) => p + "")).size < homes.length) continue;
      const edgeN = homes.filter(([x, y]) => x === 0 || y === 0 || x === cols - 1 || y === rows - 1).length;
      if (edgeN > Math.floor(homes.length / 3) || new Set(homes.map((p) => p[1])).size < Math.min(homes.length, 4)) continue;
      let st = { pos: starts.map((p) => p.slice()), lock: starts.map(() => false) };
      const frames = [st];
      for (const d of seq) { st = ttRoll(walls, cols, rows, st.pos, homes, st.lock, d); frames.push(st); }
      if (!st.lock.every(Boolean)) continue;
      // The mid-play picture (after `mid` tilts) still has most balls out.
      if (frames[mid].lock.filter(Boolean).length > Math.floor(nBalls / 3)) continue;
      return { cols, rows, walls, starts, homes, seq, frames, par };
    }
    throw new Error("topsy level");
  }
  // Today's sizes: Easy 10×9 (three balls a board, two boards), Normal and Expert 10×10 (six and eight balls).
  const TT = {
    easy: { ...ttLevel(10, 9, 3, 2, 3, 0.2, 1), moves: 1, time: 59, board: "Board 1 of 2", boards: 2 },
    normal: { ...ttLevel(10, 10, 6, 4, 6, 0.24, 2), moves: 2, time: 52, board: "Board 1 of 3", boards: 3 },
    expert: { ...ttLevel(10, 10, 21, 5, 8, 0.26, 2), moves: 2, time: 39, board: "Board 1 of 3", boards: 3 },
  };
  const REST_RX = 18;
  const TIP = { U: [REST_RX + 9, 0], D: [REST_RX - 9, 0], L: [REST_RX, -10], R: [REST_RX, 10] };

  function ballCSS(c) {
    return `radial-gradient(circle at 34% 28%, #fff 0 7%, ${c[0]} 16%, ${c[1]} 52%, ${c[2]} 100%)`;
  }

  function ttBoard(d, cell, state, phoneEl) {
    const W = d.cols * cell, Hh = d.rows * cell, rim = 8, edge = 14;
    const stage = H("div", "tt-stage");
    stage.style.width = W + rim * 2 + "px"; stage.style.height = Hh + rim * 2 + "px"; stage.style.position = "relative";
    const tray = H("div", "tt-tray");
    tray.style.width = W + rim * 2 + "px"; tray.style.height = Hh + rim * 2 + "px";
    stage.append(tray);
    const api = svg(W + rim * 2, Hh + rim * 2);
    api.lin("frameTT", [[0, "#3a3d46"], [1, "#16171c"]]);
    api.lin("cellTT", [[0, "#2a2c33"], [1, "#1c1d22"]]);
    api.lin("blockTop", [[0, "#d6dae2"], [0.5, "#aab0bb"], [1, "#7c838f"]]);
    api.rad("hole", [[0, "#000"], [0.7, "#07080b"], [1, "#2a2c33"]]);
    api.glow("ring", cell * 0.12, 1.6);
    api.blur("soft", cell * 0.07);
    const root = api.root;
    root.append(S("rect", { width: W + rim * 2, height: Hh + rim * 2, rx: 12, fill: api.ref("frameTT") }));
    root.append(S("rect", { x: 0.5, y: 0.5, width: W + rim * 2 - 1, height: Hh + rim * 2 - 1, rx: 11.5, fill: "none", stroke: "#fff", "stroke-opacity": 0.2 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    // Today's dark squares, bevelled; a light from above.
    for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) {
      b.append(S("rect", { x: x * cell + 0.75, y: y * cell + 0.75, width: cell - 1.5, height: cell - 1.5, rx: 3, fill: api.ref("cellTT") }));
      b.append(S("path", { d: `M ${x * cell + 1.5} ${y * cell + cell - 2} V ${y * cell + 1.5} H ${x * cell + cell - 2}`, stroke: "#fff", "stroke-opacity": 0.07, fill: "none" }));
    }
    topLight(api, b, W, Hh, 0.1);
    // Today's coloured holes: a coloured rim round a dark pit, the colour's mark inside.
    d.homes.forEach((h, i) => {
      const c = BALLS[i % BALLS.length], cx = h[0] * cell + cell / 2, cy = h[1] * cell + cell / 2;
      b.append(S("circle", { cx, cy, r: cell * 0.38, fill: api.ref("hole"), stroke: c[1], "stroke-width": Math.max(2, cell * 0.07) }));
      b.append(S("circle", { cx, cy, r: cell * 0.2, fill: "none", stroke: c[1], "stroke-width": 1.2, opacity: 0.6 }));
      if (state === "win") {
        const fl = S("circle", { cx, cy, r: cell * 0.46, fill: "none", stroke: c[0], "stroke-width": 3, filter: api.ref("ring") });
        fl.style.opacity = 0; fl.style.animation = "tt-socket 4s infinite"; fl.style.animationDelay = `${i * 0.12}s`;
        b.append(fl);
      }
    });
    // Today's grey blocks, raised: a shadow down the board, a light top.
    const lift = cell * 0.16;
    for (const k of d.walls) {
      const [x, y] = k.split(",").map(Number);
      b.append(S("rect", { x: x * cell + 3, y: y * cell + 5, width: cell - 3, height: cell - 3, rx: 4, fill: "#000", opacity: 0.55, filter: api.ref("soft") }));
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5, width: cell - 3, height: cell - 3, rx: 4, fill: "#5d636e" }));
      b.append(S("rect", { x: x * cell + 1.5, y: y * cell + 1.5 - lift, width: cell - 3, height: cell - 3, rx: 4, fill: api.ref("blockTop") }));
      b.append(S("rect", { x: x * cell + 4, y: y * cell + 3 - lift, width: cell - 8, height: 1.6, rx: 0.8, fill: "#fff", opacity: 0.8 }));
    }
    tray.append(api.root);
    api.root.style.position = "absolute"; api.root.style.inset = "0";
    // The slab's thickness: a front and two side faces folded down, so the board is a real object that tips.
    const front = H("div", "");
    front.style.cssText = `position:absolute;left:0;right:0;bottom:0;height:${edge}px;transform-origin:bottom;transform:rotateX(-90deg);border-radius:0 0 10px 10px;background:linear-gradient(#2a2c33,#0b0c0f)`;
    const leftF = H("div", ""), rightF = H("div", "");
    leftF.style.cssText = `position:absolute;top:0;bottom:0;left:0;width:${edge}px;transform-origin:left;transform:rotateY(90deg);background:linear-gradient(90deg,#0b0c0f,#2a2c33)`;
    rightF.style.cssText = `position:absolute;top:0;bottom:0;right:0;width:${edge}px;transform-origin:right;transform:rotateY(-90deg);background:linear-gradient(90deg,#2a2c33,#0b0c0f)`;
    tray.append(front, leftF, rightF);

    const frameIdx = state === "win" ? d.seq.length : state === "loss" ? d.seq.length - 1 : d.moves;
    const st = d.frames[Math.min(frameIdx, d.frames.length - 1)];
    const size = cell * 0.72;
    const balls = [], shadows = [];
    d.starts.forEach((_, i) => {
      const c = BALLS[i % BALLS.length];
      const sh = H("div", "tt-shadow");
      sh.style.width = size * 0.9 + "px"; sh.style.height = size * 0.5 + "px";
      const ball = H("div", "tt-ball");
      ball.style.width = size + "px"; ball.style.height = size + "px";
      ball.style.background = ballCSS(c);
      ball.style.boxShadow = "inset -3px -4px 8px rgb(0 0 0 / 0.35)";
      ball.innerHTML = `<div class="spin"></div>`;
      tray.append(sh, ball);
      balls.push(ball); shadows.push(sh);
    });
    function place(s) {
      s.pos.forEach((p, i) => {
        const x = rim + p[0] * cell + (cell - size) / 2, y = rim + p[1] * cell + (cell - size) / 2;
        balls[i].style.left = x + "px"; balls[i].style.top = y + "px";
        shadows[i].style.left = x + size * 0.1 + "px"; shadows[i].style.top = y + size * 0.62 + "px";
        balls[i].classList.toggle("home", !!s.lock[i] && state !== "win");
        shadows[i].classList.toggle("home", !!s.lock[i] && state !== "win");
      });
    }
    const setTilt = ([rx, ry]) => { tray.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
    setTilt([REST_RX, 0]);
    place(st);
    if (state === "win") {
      setTilt(TIP[d.seq[d.seq.length - 1]]);
      balls.forEach((bEl, i) => { bEl.style.animation = "tt-drop 4s ease-in infinite"; bEl.style.animationDelay = `${i * 0.12}s`; });
      shadows.forEach((s2, i) => { s2.style.animation = "tt-shadow-drop 4s ease-in infinite"; s2.style.animationDelay = `${i * 0.12}s`; });
    }
    if (state === "loss") {
      st.pos.forEach((p, i) => {
        if (st.lock[i]) return;
        const ringEl = H("div", "");
        ringEl.style.cssText = `position:absolute;left:${rim + p[0] * cell + 2}px;top:${rim + p[1] * cell + 2}px;width:${cell - 4}px;height:${cell - 4}px;border-radius:50%;border:3px solid var(--jz-loss);box-shadow:0 0 10px var(--jz-loss);animation:pulse 1s ease-in-out infinite`;
        tray.append(ringEl);
      });
    }
    // Live play: a swipe on the play area (or the arrow keys on a computer) tips the board that way.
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
        fig.parentElement.dataset.tone = n < d.par ? "under" : n === d.par ? "at" : "over";
      }
    }
    function undo() { if (history.length) { cur = history.pop(); place(cur); } }
    stage._tilt = tilt; stage._undo = undo;
    return stage;
  }

  GAMES.topsy = {
    name: "Topsy-Turvy", endLevel: "normal",
    build(level, state) {
      const d = TT[level];
      const moves = state === "win" ? d.par : state === "loss" ? d.par + 2 : d.moves;
      let stage = null, phoneEl = null;
      const fr = d.frames[Math.min(state === "win" ? d.seq.length : state === "loss" ? d.seq.length - 1 : d.moves, d.frames.length - 1)];
      const home = state === "win" ? d.starts.length : fr.lock.filter(Boolean).length;
      const left = d.starts.length - home;
      return {
        cols: d.cols, rows: d.rows * 0.95, rim: 8, extraH: 14, dockH: 52 + 10 + 22 + 20, moves, par: d.par, unit: "tilts", time: state === "win" ? 18 : state === "loss" ? 0 : d.time, total: 60,
        goal: "Roll every ball into its hole", progress: [d.board, `${home} / ${d.starts.length} home`],
        board: (cell) => { stage = ttBoard(d, cell, state, () => phoneEl); return stage; },
        dock: (dock) => {
          // Swipe only on screen: no arrow buttons (they stay an option under Controls; keys on a computer).
          dock.append(H("div", "hint", `Swipe the board to tip it · ${Math.max(0, d.par * 2 - moves)} tilts left`));
          const row = undoReset(dock);
          row.firstChild.onclick = () => stage._undo();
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
          if (state === "easy") {
            // A one-time swipe hint on the first board: a finger trail across the board.
            const hint = H("div", "");
            hint.style.cssText = "position:absolute;left:50%;top:50%;width:120px;height:44px;transform:translate(-50%,-50%);pointer-events:none;opacity:0.9";
            hint.innerHTML = `<svg width="120" height="44" viewBox="0 0 120 44"><path d="M 10 30 Q 60 8 104 22" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>
              <path d="M 96 14 L 108 23 L 95 30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="30" r="8" fill="#fff" opacity="0.5"/></svg>`;
            play.append(hint);
          }
        },
        juice: state === "win" ? { kind: "win", text: "All home", x: (c, b) => W_(b) / 2, y: () => -16 }
          : state === "loss" ? { kind: "loss", text: `${left} left out`, still: true, x: (c, b) => W_(b) / 2, y: () => -16 } : null,
      };
    },
  };
})();
