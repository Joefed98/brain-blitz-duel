/* Pattern galleries round 2: Heave. Today's 9×9 room (red brick walls, cream floor tiles) upgraded with height and
   light: the walls stand up with a lit top and a shaded face, they cast soft shadows on the floor, the cream tiles
   are bevelled. Round 1's wooden crates, gold rings on home, "Stuck for good" and Undo's "+1 move" stay. Mockup only:
   the rooms are illustrative, not proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, svg } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;
  function wrap(api, w, h) {
    const d = H("div", "");
    d.style.width = w + "px"; d.style.height = h + "px"; d.style.position = "relative";
    d.append(api.root);
    return d;
  }

  // # wall, $ crate, . home, * crate on home, @ the pusher. 9×9 like today; 3, 5 and 7 crates.
  const HV = {
    easy: { par: 12, moves: 5, time: 66, map: [
      "#########",
      "#@   #  #",
      "#    . ##",
      "# $  #  #",
      "#   $   #",
      "##   .  #",
      "#  * #  #",
      "#       #",
      "#########"] },
    normal: { par: 22, moves: 9, time: 58, map: [
      "#########",
      "#@  #   #",
      "# $   . #",
      "#  ## $ #",
      "#.  $   #",
      "# $ # . #",
      "#.  *   #",
      "#   #   #",
      "#########"] },
    expert: { par: 38, moves: 21, time: 41, warn: true, map: [
      "#########",
      "#.  #  $#",
      "# $   . #",
      "#.## $  #",
      "#  $  # #",
      "# .#  $.#",
      "#  $ *  #",
      "#.  @   #",
      "#########"] },
    win: { par: 38, moves: 36, time: 9, map: [
      "#########",
      "#*  #   #",
      "#     * #",
      "#*##    #",
      "#     # #",
      "# *#   *#",
      "#    *  #",
      "#*  @   #",
      "#########"] },
    loss: { par: 38, moves: 44, time: 0, map: [
      "#########",
      "#.  #  $#",
      "#     * #",
      "#.## $  #",
      "#  $  # #",
      "# *# @ *#",
      "#    *  #",
      "#.      #",
      "#########"] },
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
    if (crates.length !== targets.length) console.warn("heave: crates and homes differ", m.join("/"));
    const onT = (p) => targets.some((t) => t[0] === p[0] && t[1] === p[1]);
    const wall = (x, y) => walls.has(x + "," + y);
    // Stuck for good: a crate off home in a corner (walls on two adjacent sides).
    const dead = crates.filter((c) => !onT(c) && ((wall(c[0], c[1] - 1) || wall(c[0], c[1] + 1)) && (wall(c[0] - 1, c[1]) || wall(c[0] + 1, c[1]))));
    return { rows, cols, walls, crates, targets, player, onT, wall, dead };
  }

  function hvBoard(d, cell, state, rim) {
    const m = parseMap(d.map);
    const lift = cell * 0.22;
    const W = m.cols * cell, Hh = m.rows * cell;
    const api = svg(W + 2 * rim, Hh + lift + 2 * rim, 0);
    api.root.setAttribute("viewBox", `${-rim} ${-lift - rim} ${W + 2 * rim} ${Hh + lift + 2 * rim}`);
    // Today's brick, as a pattern: three courses a square, joints staggered, warm mortar.
    const pat = api.def(S("pattern", { id: `${api.id}-brick`, patternUnits: "userSpaceOnUse", width: cell, height: (cell * 2) / 3 }));
    const ch = cell / 3, bw = cell / 2;
    pat.append(S("rect", { width: cell, height: (cell * 2) / 3, fill: "#c99a84" }));
    const brickCols = ["#ab4b33", "#9b412a", "#b6573c", "#913c26"];
    let k = 0;
    for (const [row, off] of [[0, 0], [1, bw / 2]]) {
      for (let x = -bw + off; x < cell; x += bw) {
        pat.append(S("rect", { x: x + 0.6, y: row * ch + 0.6, width: bw - 1.2, height: ch - 1.2, rx: 0.8, fill: brickCols[k++ % 4] }));
        pat.append(S("rect", { x: x + 0.6, y: row * ch + 0.6, width: bw - 1.2, height: Math.max(0.8, ch * 0.18), fill: "#fff", opacity: 0.14 }));
      }
    }
    api.lin("wallLight", [[0, "#fff", 0.22], [0.5, "#fff", 0], [1, "#000", 0.18]]);
    api.lin("faceShade", [[0, "#2a0c04", 0.45], [1, "#1a0602", 0.7]]);
    api.lin("floor", [[0, "#f6ecd3"], [1, "#e0d0ab"]], 0, 0, 0.4, 1);
    api.rad("room", [[0, "#fff6dc", 0.4], [0.7, "#fff6dc", 0], [1, "#3a2410", 0.16]], 0.45, 0.35, 0.75);
    api.lin("castDown", [[0, "#3b2412", 0.38], [1, "#3b2412", 0]]);
    api.lin("castRight", [[0, "#3b2412", 0.26], [1, "#3b2412", 0]], 0, 0, 1, 0);
    api.lin("crate", [[0, "#f1c27f"], [0.45, "#c98a45"], [1, "#7c4a1c"]], 0, 0, 0.2, 1);
    api.rad("mark", [[0, "#6a6f7c"], [1, "#363a45"]], 0.4, 0.35, 0.7);
    api.rad("pusher", [[0, "#ffffff"], [0.6, "#e7e9f0"], [1, "#9aa0b2"]], 0.38, 0.3, 0.72);
    api.shadow("crateS", cell * 0.07, cell * 0.05, 0.5, "#3b2412");
    api.glow("gold", cell * 0.1, 1.5);
    api.glow("red", cell * 0.08, 1.4);
    const root = api.root;
    // The room's outer walls widened by the rounding margin (rim), so the board is exactly today's width.
    if (rim > 0) for (const [x, y, w, h] of [[-rim, -lift - rim, rim, Hh + lift + 2 * rim], [W, -lift - rim, rim, Hh + lift + 2 * rim], [0, -lift - rim, W, rim], [0, Hh, W, rim]]) {
      root.append(S("rect", { x, y, width: w + 0.4, height: h, fill: `url(#${api.id}-brick)` }));
      root.append(S("rect", { x, y, width: w + 0.4, height: h, fill: "#2a0c04", opacity: 0.25 }));
    }

    // Floor: today's cream tiles, bevelled, with grout.
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      if (m.walls.has(x + "," + y)) continue;
      const px = x * cell, py = y * cell;
      root.append(S("rect", { x: px, y: py, width: cell + 0.4, height: cell + 0.4, fill: "#b9a780" }));
      root.append(S("rect", { x: px + 1, y: py + 1, width: cell - 2, height: cell - 2, rx: 2, fill: api.ref("floor") }));
      root.append(S("path", { d: `M ${px + 2} ${py + cell - 2} V ${py + 2} H ${px + cell - 2}`, stroke: "#fff", "stroke-opacity": 0.6, fill: "none", "stroke-width": 1 }));
    }
    root.append(S("rect", { x: 0, y: 0, width: W, height: Hh, fill: api.ref("room") }));
    // Shadows the walls cast onto the floor (light from the top left).
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      if (m.walls.has(x + "," + y)) continue;
      if (m.wall(x, y - 1)) root.append(S("rect", { x: x * cell, y: y * cell, width: cell, height: cell * 0.34, fill: api.ref("castDown") }));
      if (m.wall(x - 1, y)) root.append(S("rect", { x: x * cell, y: y * cell, width: cell * 0.26, height: cell, fill: api.ref("castRight") }));
    }

    // Homes: today's dark mark, set in a gold ring.
    for (const t of m.targets) {
      const cx = t[0] * cell + cell / 2, cy = t[1] * cell + cell / 2;
      root.append(S("circle", { cx, cy, r: cell * 0.34, fill: "none", stroke: "#E2C07A", "stroke-width": Math.max(2, cell * 0.07), filter: api.ref("gold") }));
      root.append(S("rect", { x: cx - cell * 0.17, y: cy - cell * 0.17, width: cell * 0.34, height: cell * 0.34, rx: cell * 0.05, fill: api.ref("mark"), transform: `rotate(45 ${cx} ${cy})` }));
      root.append(S("circle", { cx, cy, r: cell * 0.06, fill: "#d8dbe3" }));
    }

    // Walls stand up: shaded brick faces where the floor is in front, then lit brick tops lifted.
    const wallList = [...m.walls].map((kk) => kk.split(",").map(Number));
    for (const [x, y] of wallList) if (!m.walls.has(x + "," + (y + 1))) {
      root.append(S("rect", { x: x * cell, y: y * cell + cell - lift, width: cell + 0.4, height: lift, fill: `url(#${api.id}-brick)` }));
      root.append(S("rect", { x: x * cell, y: y * cell + cell - lift, width: cell + 0.4, height: lift, fill: api.ref("faceShade") }));
    }
    for (const [x, y] of wallList) {
      root.append(S("rect", { x: x * cell, y: y * cell - lift, width: cell + 0.4, height: cell + 0.4, fill: `url(#${api.id}-brick)` }));
      root.append(S("rect", { x: x * cell, y: y * cell - lift, width: cell + 0.4, height: cell + 0.4, fill: api.ref("wallLight") }));
    }
    // A lit edge along every wall top that meets the floor.
    const edges = [];
    for (const [x, y] of wallList) {
      const X = x * cell, Y = y * cell - lift;
      if (!m.wall(x, y - 1) && y > 0) edges.push(`M ${X} ${Y} h ${cell}`);
      if (!m.wall(x - 1, y) && x > 0) edges.push(`M ${X} ${Y} v ${cell}`);
    }
    root.append(S("path", { d: edges.join(" "), stroke: "#ffd9c4", "stroke-opacity": 0.55, "stroke-width": 1.5 }));

    const deadKeys = new Set(m.dead.map((c) => c + ""));
    let deadAt = null;
    m.crates.forEach((c, i) => {
      const x = c[0] * cell, y = c[1] * cell, p = cell * 0.09, s = cell - 2 * p;
      const on = m.onT(c);
      const g = S("g", { transform: at(x, y) });
      const box = S("g", { class: "svgfx", filter: api.ref("crateS") });
      box.append(S("rect", { x: p, y: p - cell * 0.06, width: s, height: s, rx: 4, fill: api.ref("crate"), stroke: "#5a3410", "stroke-width": cell * 0.05 }));
      box.append(S("rect", { x: p + cell * 0.08, y: p + cell * 0.02, width: s - cell * 0.16, height: s - cell * 0.16, fill: "none", stroke: "#6b3e14", "stroke-width": 1.4, opacity: 0.8 }));
      box.append(S("path", { d: `M ${p + cell * 0.1} ${p + cell * 0.04} L ${p + s - cell * 0.1} ${p + s - cell * 0.18}`, stroke: "#6b3e14", "stroke-width": cell * 0.06, "stroke-linecap": "round" }));
      for (const [ax, ay] of [[p, p - cell * 0.06], [p + s - cell * 0.14, p - cell * 0.06], [p, p + s - cell * 0.2], [p + s - cell * 0.14, p + s - cell * 0.2]])
        box.append(S("rect", { x: ax, y: ay, width: cell * 0.14, height: cell * 0.14, rx: 2, fill: "#9aa3b6", stroke: "#3d4456", "stroke-width": 1 }));
      box.append(S("rect", { x: p + 3, y: p - cell * 0.06 + 2, width: s - 6, height: 2, fill: "#fff", opacity: 0.45 }));
      // Home: the crate sits in a glowing gold ring.
      if (on) {
        const ring = S("rect", { x: p - 3, y: p - cell * 0.06 - 3, width: s + 6, height: s + 6, rx: 7, fill: "none", stroke: "#F7D774", "stroke-width": Math.max(2, cell * 0.06), filter: api.ref("gold") });
        if (state === "win") { ring.style.animation = "hv-ring 4s infinite"; ring.style.animationDelay = `${i * 0.12}s`; ring.style.opacity = 0; }
        g.append(ring);
      }
      if (state === "win") { box.style.animation = "hv-settle 4s cubic-bezier(.3,.7,.4,1) infinite"; box.style.animationDelay = `${i * 0.12}s`; }
      g.append(box);
      if (deadKeys.has(c + "")) {
        deadAt = [x + cell / 2, y];
        if (state === "loss") {
          g.append(S("rect", { x: p, y: p - cell * 0.06, width: s, height: s, rx: 4, fill: "#FF3B5C", opacity: 0.4 }));
          g.append(S("path", { d: `M ${p + 6} ${p} L ${p + s - 6} ${p + s - cell * 0.12} M ${p + s - 6} ${p} L ${p + 6} ${p + s - cell * 0.12}`, stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round" }));
          const rr = S("rect", { x: 1, y: -cell * 0.04, width: cell - 2, height: cell - 2, rx: 8, fill: "none", stroke: "#FF3B5C", "stroke-width": 3, filter: api.ref("red") });
          rr.style.animation = "pulse 1.1s ease-in-out infinite";
          g.append(rr);
        } else {
          // The moment a crate can never leave its corner: amber ring and "!".
          g.append(S("rect", { x: 1, y: -cell * 0.04, width: cell - 2, height: cell - 2, rx: 8, fill: "none", stroke: "#FFB43A", "stroke-width": 2.5, "stroke-dasharray": "5 4" }));
          const br = Math.max(7, cell * 0.2);
          g.append(S("circle", { cx: cell - br * 0.7, cy: br * 0.5, r: br, fill: "#FFB43A", stroke: "#3d2a05", "stroke-width": 1.5 }));
          g.append(S("text", { x: cell - br * 0.7, y: br * 0.5 + br * 0.42, "text-anchor": "middle", "font-size": Math.max(11, br * 1.25), "font-weight": 900, fill: "#2a1c02", "font-family": "Archivo" }, "!"));
        }
      }
      root.append(g);
    });

    // The pusher: today's round figure, lit.
    if (m.player) {
      const cx = m.player[0] * cell + cell / 2, cy = m.player[1] * cell + cell / 2;
      root.append(S("ellipse", { cx: cx + cell * 0.04, cy: cy + cell * 0.26, rx: cell * 0.27, ry: cell * 0.08, fill: "#3b2412", opacity: 0.4 }));
      root.append(S("circle", { cx, cy, r: cell * 0.3, fill: api.ref("pusher"), stroke: "#4a4f5c", "stroke-width": 1 }));
      root.append(S("path", { d: `M ${cx - cell * 0.27} ${cy - cell * 0.06} A ${cell * 0.3} ${cell * 0.3} 0 0 1 ${cx + cell * 0.27} ${cy - cell * 0.06} Z`, fill: "#2b2f3a" }));
      root.append(S("circle", { cx: cx - cell * 0.1, cy: cy + cell * 0.04, r: cell * 0.045, fill: "#2b2f3a" }));
      root.append(S("circle", { cx: cx + cell * 0.1, cy: cy + cell * 0.04, r: cell * 0.045, fill: "#2b2f3a" }));
      root.append(S("ellipse", { cx: cx - cell * 0.1, cy: cy - cell * 0.17, rx: cell * 0.08, ry: cell * 0.035, fill: "#fff", opacity: 0.45 }));
    }
    return { el: wrap(api, W + 2 * rim, Hh + lift + 2 * rim), m, lift: lift + rim, deadAt: deadAt && [deadAt[0] + rim, deadAt[1]] };
  }

  const pill = (t, colour) => `<span style="display:inline-block;padding:4px 12px;border-radius:999px;font-size:16px;background:rgb(12 8 24 / 0.82);box-shadow:0 0 0 1px rgb(255 255 255 / 0.14)${colour ? `;color:${colour}` : ""}">${t}</span>`;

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

  window.PG.GAMES.heave = {
    name: "Heave", endLevel: "expert",
    text: {
      joe: "round 1 went too far; today's brick walls and cream floor look better. Upgrade today's look; keep the wooden crates, gold rings on home, “Stuck for good” and the Undo “+1 move” chip.",
      pick: "<b>Today's room, with height and light.</b> The same 9×9 rooms with 3, 5 and 7 crates; today's red brick walls now stand up (a lit brick top, a shaded face) and cast soft shadows on today's cream tiles, which are bevelled with grout. Kept from round 1: the wooden crates with steel corners, homes as today's mark in a gold ring (a crate home sits in a glowing gold ring), the amber “Stuck for good” warning the moment a crate is cornered, and Undo's “+1 move” chip. Moves and par only in the big figure. <span class=\"stamp\">new stamp</span> for Undo costing a move.",
      stamp: true,
      notes: {
        easy: "9×9, 3 crates", normal: "9×9, 5 crates", expert: "9×9, 7 crates: a crate pushed into a corner, “Stuck for good”",
        win: "Each crate settles home with a gold ring", loss: "Time: the cornered crate marked red and crossed",
      },
    },
    build(level, state, size) {
      const W0 = (size ? size.W : 375) - 24, rim = (W0 - (Math.floor((4 * W0) / 9) / 4) * 9) / 2;
      const d = HV[state === "win" || state === "loss" ? state : level];
      const rows = d.map.length, cols = d.map[0].length;
      let res = null;
      const showStuck = state === "loss" || (d.warn && state !== "win");
      return {
        cols, rows, rim, extraH: 10, dockH: 116, moves: d.moves, par: d.par, time: d.time, total: 75,
        board: (cell) => { res = hvBoard(d, cell, state, rim); return res.el; },
        dock: (dock) => arrowDock(dock, `↶ Undo <span class="cost">+1 move</span>`),
        juice: state === "win" ? { kind: "win", text: pill("All home"), x: (c, b) => parseFloat(b.style.width) / 2, y: (c) => res.lift + c * 0.5 }
          : showStuck ? {
            kind: "loss", still: true,
            text: pill("Stuck for good", state === "loss" ? null : "#FFB43A"),
            // On the wall row above the cornered crate, never over the floor.
            x: (c, b) => Math.max(80, Math.min(parseFloat(b.style.width) - 80, res.deadAt[0])),
            y: (c) => res.deadAt[1] + res.lift - c * 0.5,
          } : null,
      };
    },
  };
})();
