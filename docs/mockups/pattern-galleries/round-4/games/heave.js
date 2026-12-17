/* Pattern galleries round 3: Heave (round 2's room; round 3 brings back a pusher, today's worker or Captain Joulz, as
   two variants, and in-world finishes with no pills). Round 2: Heave. Today's 9×9 room (red brick walls, cream floor tiles) upgraded with height and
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

  /* Today's pusher (src/components/puzzles/pattern/pushArt.tsx, the Blender sprites worker-u/r/d/l): a warehouse worker
     seen from above, white hard hat with a ridge front to back, orange hi-vis vest with reflective stripes, navy arms
     reaching forward to push, skin hands, dark boots behind. Drawn facing up (−y) about (0, 0); the caller turns it. */
  function drawWorker(api, g, cell, facing = 0) {
    const c = cell * 1.3; // the sprite fills most of its cell
    api.rad("hat", [[0, "#ffffff"], [0.55, "#f2f0ea"], [1, "#b9b4a6"]], 0.36, 0.3, 0.7);
    api.lin("vest", [[0, "#ff8a3d"], [0.6, "#f06a1c"], [1, "#b8480c"]], 0, 0, 0.3, 1);
    api.lin("arm", [[0, "#3a4f86"], [1, "#1d2a4f"]], 0, 0, 1, 0);
    for (const sx of [-1, 1]) g.append(S("ellipse", { cx: sx * c * 0.13, cy: c * 0.27, rx: c * 0.075, ry: c * 0.09, fill: "#3a2418" }));
    for (const sx of [-1, 1]) {
      g.append(S("rect", { x: sx * c * 0.24 - c * 0.07, y: -c * 0.32, width: c * 0.14, height: c * 0.36, rx: c * 0.07, fill: api.ref("arm") }));
      g.append(S("circle", { cx: sx * c * 0.24, cy: -c * 0.34, r: c * 0.065, fill: "#e8a27c", stroke: "#a8684a", "stroke-width": 0.8 }));
    }
    g.append(S("ellipse", { cx: 0, cy: c * 0.05, rx: c * 0.25, ry: c * 0.19, fill: api.ref("vest"), stroke: "#8a3608", "stroke-width": 0.8 }));
    for (const yy of [0.12, 0.19]) g.append(S("path", { d: `M ${-c * 0.2} ${c * yy} Q 0 ${c * (yy + 0.03)} ${c * 0.2} ${c * yy}`, stroke: "#f4f1e6", "stroke-width": c * 0.03, fill: "none", "stroke-linecap": "round", opacity: 0.9 }));
    g.append(S("circle", { cx: 0, cy: -c * 0.02, r: c * 0.165, fill: "#c9c4b6" }));
    g.append(S("circle", { cx: 0, cy: -c * 0.03, r: c * 0.14, fill: api.ref("hat") }));
    g.append(S("path", { d: `M 0 ${-c * 0.15} V ${c * 0.09}`, stroke: "#c9c4b6", "stroke-width": c * 0.035, "stroke-linecap": "round" }));
    // The hat's highlight stays at the top left whichever way the worker faces (as today's per-facing renders).
    g.append(S("g", { transform: `translate(0 ${-c * 0.03}) rotate(${-facing})` }, S("ellipse", { cx: -c * 0.05, cy: -c * 0.06, rx: c * 0.05, ry: c * 0.03, fill: "#fff", opacity: 0.8 })));
  }

  /* Captain Joulz, the app's hero (src/lib/arcade/hero.renderer.ts drawHero), seen from above and a little in front,
     pushing: the gold cape spread behind, the black suit outlined in gold, the chest bolt, gold gloves forward on the
     crate, gold boots under the cape's hem, the masked helmet with its white eye slits. Facing up (−y) about (0, 0). */
  function drawJoulz(api, g, cell, facing = 0) {
    const c = cell * 1.3, gold = "#E2BE74", suit = "#141A2E", edge = Math.max(1, c * 0.028);
    api.lin("cape", [[0, "#FBEDC4"], [0.34, "#E6C67E"], [0.7, "#D2AC5E"], [1, "#9A7A3A"]], 0, 0, 0, 1);
    api.lin("goldShine", [[0, "#FBEDC4"], [0.5, "#E2BE74"], [1, "#9A7A3A"]], 0, 0, 0.6, 1);
    api.rad("helm", [[0, "#3a4566"], [0.6, suit], [1, "#06080F"]], 0.38, 0.32, 0.7);
    // Boots peeping out under the cape.
    for (const sx of [-1, 1]) g.append(S("ellipse", { cx: sx * c * 0.11, cy: c * 0.33, rx: c * 0.06, ry: c * 0.07, fill: api.ref("goldShine"), stroke: "#6b5222", "stroke-width": 0.8 }));
    // The cape, flared behind the shoulders, its hem swinging.
    g.append(S("path", { d: `M ${-c * 0.2} ${-c * 0.04} L ${-c * 0.32} ${c * 0.3} Q 0 ${c * 0.4} ${c * 0.32} ${c * 0.3} L ${c * 0.2} ${-c * 0.04} Z`,
      fill: api.ref("cape"), stroke: "#7a5a22", "stroke-width": 0.9, "stroke-linejoin": "round" }));
    g.append(S("path", { d: `M ${-c * 0.08} ${c * 0.04} L ${-c * 0.12} ${c * 0.32} M ${c * 0.08} ${c * 0.04} L ${c * 0.12} ${c * 0.32}`, stroke: "#9A7A3A", "stroke-width": 0.9, opacity: 0.7 }));
    // Arms forward: black, gold-outlined, gold gloves on the crate.
    for (const sx of [-1, 1]) {
      g.append(S("rect", { x: sx * c * 0.2 - c * 0.055, y: -c * 0.3, width: c * 0.11, height: c * 0.32, rx: c * 0.055, fill: suit, stroke: gold, "stroke-width": edge }));
      g.append(S("rect", { x: sx * c * 0.2 - c * 0.07, y: -c * 0.39, width: c * 0.14, height: c * 0.12, rx: c * 0.04, fill: api.ref("goldShine"), stroke: "#6b5222", "stroke-width": 0.8 }));
    }
    // The torso, gold seams, and the chest bolt.
    g.append(S("path", { d: `M ${-c * 0.19} ${-c * 0.08} Q 0 ${-c * 0.2} ${c * 0.19} ${-c * 0.08} L ${c * 0.14} ${c * 0.12} Q 0 ${c * 0.17} ${-c * 0.14} ${c * 0.12} Z`,
      fill: suit, stroke: gold, "stroke-width": edge, "stroke-linejoin": "round" }));
    const k = c * 0.0042; // the art's bolt (BOLT_PTS), centred on the chest
    const B = [66, 34, 44, 74, 58, 74, 52, 104, 78, 60, 63, 60];
    g.append(S("path", { d: B.reduce((acc, v, i) => acc + (i % 2 ? `${((v - 69) * k).toFixed(2)} ` : `${i ? "L" : "M"} ${((v - 61) * k).toFixed(2)} `), "") + "Z",
      transform: `translate(0 ${c * 0.04}) rotate(${-facing})`, fill: gold, stroke: "#1A1206", "stroke-width": 0.5 }));
    // The masked helmet, tipped forward so the gold mask and its eye slits show.
    g.append(S("circle", { cx: 0, cy: -c * 0.13, r: c * 0.135, fill: api.ref("helm"), stroke: gold, "stroke-width": edge }));
    g.append(S("path", { d: `M ${-c * 0.12} ${-c * 0.18} Q 0 ${-c * 0.27} ${c * 0.12} ${-c * 0.18} L ${c * 0.1} ${-c * 0.13} Q 0 ${-c * 0.2} ${-c * 0.1} ${-c * 0.13} Z`, fill: api.ref("goldShine") }));
    for (const sx of [-1, 1]) g.append(S("path", { d: `M ${sx * c * 0.025} ${-c * 0.19} L ${sx * c * 0.085} ${-c * 0.175}`, stroke: "#fff", "stroke-width": Math.max(1.4, c * 0.03), "stroke-linecap": "round" }));
    g.append(S("g", { transform: `translate(0 ${-c * 0.13}) rotate(${-facing})` }, S("ellipse", { cx: -c * 0.05, cy: -c * 0.05, rx: c * 0.04, ry: c * 0.022, fill: "#fff", opacity: 0.4 })));
  }

  function hvBoard(d, cell, state, rim, variant) {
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
    // Round 3: the finishes are WAAPI loops of 4 s (PG.freezeAt pauses them), started once the board is in the page.
    const loops = [];
    const loop = (el, kf, easing = "linear") => loops.push(() => el.animate(kf, { duration: 4000, iterations: Infinity, easing }));
    // Win: the crates settle home one after another (each drops onto its mark and its gold ring lights), then the
    // whole room's marks glow together.
    const homeOrder = m.crates.map((c, i) => i).sort((a, b) => (m.crates[a][1] - m.crates[b][1]) || (m.crates[a][0] - m.crates[b][0]));
    const settleAt = (i) => 0.06 + homeOrder.indexOf(i) * 0.075;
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
      let ring = null, warm = null;
      if (on) {
        ring = S("rect", { x: p - 3, y: p - cell * 0.06 - 3, width: s + 6, height: s + 6, rx: 7, fill: "none", stroke: "#F7D774", "stroke-width": Math.max(2, cell * 0.06), filter: api.ref("gold") });
        g.append(ring);
      }
      if (state === "win" && on) {
        // A pool of warm light on the floor under the crate, then the crate drops onto its mark and settles.
        warm = S("rect", { x: -cell * 0.08, y: -cell * 0.1, width: cell * 1.16, height: cell * 1.16, rx: cell * 0.3, fill: "#FFD66B", filter: api.ref("gold"), class: "svgfx" });
        g.insertBefore(warm, g.firstChild);
        const t = settleAt(i), up = -cell * 0.32;
        loop(box, [
          { transform: `translateY(${up}px) scale(1.08)`, opacity: 0, offset: 0 },
          { transform: `translateY(${up}px) scale(1.08)`, opacity: 0, offset: Math.max(0.001, t - 0.03) },
          { transform: `translateY(${up}px) scale(1.08)`, opacity: 1, offset: t },
          { transform: "translateY(2px) scale(0.96)", opacity: 1, offset: t + 0.05 },
          { transform: "none", opacity: 1, offset: t + 0.08 },
          { transform: "none", opacity: 1, offset: 1 },
        ]);
        loop(ring, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: t + 0.05 }, { opacity: 1, offset: t + 0.09 }, { opacity: 1, offset: 0.97 }, { opacity: 0, offset: 1 }]);
        loop(warm, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: t + 0.05 }, { opacity: 0.35, offset: t + 0.1 },
          { opacity: 0.18, offset: 0.64 }, { opacity: 0.55, offset: 0.72 }, { opacity: 0.4, offset: 0.92 }, { opacity: 0, offset: 1 }]);
      }
      g.append(box);
      if (deadKeys.has(c + "")) {
        deadAt = [x + cell / 2, y];
        if (state === "loss") {
          // The dead crate, in the world: it darkens red, gets crossed through, and a red ring pulses round its corner.
          const tint = S("rect", { x: p, y: p - cell * 0.06, width: s, height: s, rx: 4, fill: "#FF3B5C" });
          const cross = S("path", { d: `M ${p + 6} ${p} L ${p + s - 6} ${p + s - cell * 0.12} M ${p + s - 6} ${p} L ${p + 6} ${p + s - cell * 0.12}`, stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round" });
          const rr = S("rect", { x: 1, y: -cell * 0.04, width: cell - 2, height: cell - 2, rx: 8, fill: "none", stroke: "#FF3B5C", "stroke-width": 3, filter: api.ref("red"), class: "svgfx" });
          g.append(tint, cross, rr);
          loop(tint, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.12 }, { opacity: 0.45, offset: 0.24 }, { opacity: 0.45, offset: 0.96 }, { opacity: 0, offset: 1 }]);
          loop(cross, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.26 }, { opacity: 1, offset: 0.32 }, { opacity: 1, offset: 0.96 }, { opacity: 0, offset: 1 }]);
          const pk = [];
          for (const [a, b2] of [[0.34, 0.5], [0.5, 0.66], [0.66, 0.82], [0.82, 0.96]]) pk.push(
            { opacity: 0.35, transform: "scale(0.96)", offset: a }, { opacity: 1, transform: "scale(1.08)", offset: (a + b2) / 2 });
          loop(rr, [{ opacity: 0, transform: "scale(0.96)", offset: 0 }, { opacity: 0, transform: "scale(0.96)", offset: 0.3 }, ...pk, { opacity: 0.35, transform: "scale(0.96)", offset: 0.96 }, { opacity: 0, transform: "scale(0.96)", offset: 1 }]);
        } else {
          // The moment a crate can never leave its corner: amber ring and "!" (the in-world "stuck for good" marker).
          g.append(S("rect", { x: 1, y: -cell * 0.04, width: cell - 2, height: cell - 2, rx: 8, fill: "none", stroke: "#FFB43A", "stroke-width": 2.5, "stroke-dasharray": "5 4" }));
          const br = Math.max(7, cell * 0.2);
          g.append(S("circle", { cx: cell - br * 0.7, cy: br * 0.5, r: br, fill: "#FFB43A", stroke: "#3d2a05", "stroke-width": 1.5 }));
          g.append(S("text", { x: cell - br * 0.7, y: br * 0.5 + br * 0.42, "text-anchor": "middle", "font-size": Math.max(11, br * 1.25), "font-weight": 900, fill: "#2a1c02", "font-family": "Archivo" }, "!"));
        }
      }
      root.append(g);
    });

    // The pusher, facing the crate beside it (else down): today's warehouse worker or Captain Joulz.
    if (m.player) {
      const [px0, py0] = m.player;
      const has = (dx, dy) => m.crates.some((c) => c[0] === px0 + dx && c[1] === py0 + dy);
      const facing = has(0, -1) ? 0 : has(1, 0) ? 90 : has(0, 1) ? 180 : has(-1, 0) ? 270 : 180;
      const cx = px0 * cell + cell / 2, cy = py0 * cell + cell / 2;
      root.append(S("ellipse", { cx: cx + cell * 0.05, cy: cy + cell * 0.08, rx: cell * 0.34, ry: cell * 0.3, fill: "#3b2412", opacity: 0.28 }));
      const fig = S("g", { transform: `translate(${cx} ${cy}) rotate(${facing})` });
      if (variant === "joulz") drawJoulz(api, fig, cell, facing); else drawWorker(api, fig, cell, facing);
      root.append(fig);
      if (state === "loss") {
        // The pusher slumps: a slow sag at the moment the crate is lost.
        fig.setAttribute("transform", `translate(${cx} ${cy})`);
        const inner = S("g", { transform: `rotate(${facing})` });
        while (fig.firstChild) inner.append(fig.firstChild);
        fig.append(inner);
        const sag = S("g", { class: "svgfx" });
        sag.append(inner);
        fig.append(sag);
        loop(sag, [{ transform: "scale(1)", offset: 0 }, { transform: "scale(1)", offset: 0.2 }, { transform: "scale(0.9)", offset: 0.3 }, { transform: "scale(0.9)", offset: 0.96 }, { transform: "scale(1)", offset: 1 }]);
      }
      if (state === "win") {
        const hop = S("g");
        hop.append(fig.cloneNode(true));
        fig.replaceWith(hop);
        loop(hop, [{ transform: "translateY(0)", offset: 0 }, { transform: "translateY(0)", offset: 0.66 }, { transform: `translateY(${-cell * 0.14}px)`, offset: 0.7 },
          { transform: "translateY(0)", offset: 0.74 }, { transform: `translateY(${-cell * 0.14}px)`, offset: 0.78 }, { transform: "translateY(0)", offset: 0.82 }, { transform: "translateY(0)", offset: 1 }]);
      }
    }
    requestAnimationFrame(() => loops.forEach((f) => f()));
    return { el: wrap(api, W + 2 * rim, Hh + lift + 2 * rim), m, lift: lift + rim, deadAt: deadAt && [deadAt[0] + rim, deadAt[1]] };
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

  // Round 4: the pusher close-up, for Joe to pick one. Today's app sprite (public/pattern-art/push, copied into
  // round-4/assets/today), then the two mockup pushers, each pushing a crate up toward its mark, at a big square size.
  function closeUp() {
    const box = H("div", "hv-close");
    const card = (label, el) => { const c = H("div", "hv-card"); c.append(el, H("div", "hv-cap", label)); return c; };
    const cell = 96;
    const app = H("div", "hv-app");
    app.style.cssText = `width:${3 * cell}px;height:${4 * cell}px;position:relative;border-radius:10px;overflow:hidden;background:url(assets/today/floor.webp) 0 0/${cell}px ${cell}px`;
    for (const [src, y] of [["crate", 1], ["worker-u", 2]]) {
      const i = document.createElement("img"); i.src = `assets/today/${src}.webp`; i.alt = src === "crate" ? "Today's crate" : "Today's pusher";
      i.style.cssText = `position:absolute;left:${cell}px;top:${y * cell + cell / 2}px;width:${cell}px;height:${cell}px`;
      app.append(i);
    }
    box.append(card("Today in the app (the worker sprite)", app));
    const map = ["#####", "# . #", "# $ #", "# @ #", "#   #", "#####"];
    for (const [v, label] of [["today", "Option 1: today's worker, redrawn"], ["joulz", "Option 2: Captain Joulz"]]) {
      const b = hvBoard({ map, moves: 0, par: 0, time: 0 }, cell, "normal", 0, v).el;
      // Crop to the three middle squares wide, four tall: the mark, the crate, the pusher and a little wall above.
      const crop = H("div", "");
      crop.style.cssText = `width:${3 * cell}px;height:${4 * cell}px;overflow:hidden;position:relative;border-radius:10px`;
      b.style.position = "absolute"; b.style.left = -cell + "px"; b.style.top = -cell * 0.5 + "px";
      crop.append(b);
      box.append(card(label, crop));
    }
    return box;
  }

  window.PG.GAMES.heave = {
    name: "Heave", endLevel: "expert",
    text: {
      joe: "bring back today's character who pushes the crates (or Captain Joulz in his place); show both so I can choose. Real in-world win and loss, no pills.",
      pick: "<b>Round 2's room, with a pusher again.</b> Two sheets: <b>today's pusher</b> (the warehouse worker from today's sprites: white hard hat, orange hi-vis vest, navy arms pushing, seen from above) and <b>Captain Joulz</b> (gold cape spread behind, black suit outlined in gold, chest bolt, gold gloves on the crate, masked helmet). Either faces the crate it pushes. <b>Win</b>: the crates drop onto their marks one by one, each ring lighting gold, then every mark glows together and the pusher hops. <b>Loss</b>: the cornered crate turns red, is crossed through and pulses; the pusher sags. No pills; moves and par only in the big figure; Undo keeps its “+1 move” chip; Expert keeps the amber “!” on a cornered crate. <span class=\"stamp\">new stamp</span> for Undo costing a move.",
      stamp: true,
      notes: {
        easy: "9×9, 3 crates", normal: "9×9, 5 crates", expert: "9×9, 7 crates: a cornered crate carries the amber “!”",
        win: "The crates settle home one by one and light gold, then the whole room glows", loss: "Time: the cornered crate turns red, crossed, pulsing",
      },
    },
    variants: [{ key: "today", label: "today's pusher" }, { key: "joulz", label: "Captain Joulz" }],
    closeUp,
    frames: { win: [0.16, 0.34, 0.56, 0.76], loss: [0.06, 0.26, 0.42, 0.7] },
    build(level, state, size) {
      const W0 = (size ? size.W : 375) - 24, rim = (W0 - (Math.floor((4 * W0) / 9) / 4) * 9) / 2;
      const d = HV[state === "win" || state === "loss" ? state : level];
      const rows = d.map.length, cols = d.map[0].length;
      const variant = window.PG.variant === "joulz" ? "joulz" : "today"; // read now: PG.variant is reset after the build
      return {
        cols, rows, rim, extraH: 10, dockH: 116, moves: d.moves, par: d.par, time: d.time, total: 75,
        board: (cell) => hvBoard(d, cell, state, rim, variant).el,
        dock: (dock) => arrowDock(dock, `↶ Undo <span class="cost">+1 move</span>`),
      };
    },
  };
})();
