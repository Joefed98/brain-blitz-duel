/* Pattern galleries round 2: Tessellate. Today's cream board with brass studs and today's big tray shelf, given
   light, depth and glossy pieces. Mockup only: boards are illustrative, not proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;

  // Today's piece colours (red, blue, green, lilac, orange, yellow, white, cyan, pink, grey), glossy: light, body, shade.
  const GLOSS = [["#ffb0b0", "#ef4b4b", "#8c1616"], ["#a9dcff", "#3b9cf0", "#123f80"], ["#b4f7c8", "#33c96a", "#0f5a2c"],
    ["#f0c4ff", "#c45ef0", "#5c1a7c"], ["#ffd2a0", "#f08a2a", "#7a3a06"], ["#fff3a0", "#f2cf1c", "#86620a"],
    ["#ffffff", "#e3e6ee", "#8b92a6"], ["#a8fbff", "#22c7d6", "#0b5c66"], ["#ffc2dc", "#f0569a", "#7c1446"], ["#dfe3ec", "#9aa2b6", "#454c5e"]];

  function tessellate(cols, rows, seed, studs) {
    const r = rng(seed), blocked = new Set();
    while (blocked.size < studs) blocked.add(Math.floor(r() * rows) * cols + Math.floor(r() * cols));
    const owner = new Array(cols * rows).fill(-1), pieces = [];
    const nb = (i) => { const x = i % cols, y = (i / cols) | 0; return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows).map(([a, b]) => b * cols + a); };
    for (const s of shuffle([...Array(cols * rows).keys()], r)) {
      if (blocked.has(s) || owner[s] >= 0) continue;
      const id = pieces.length, target = 2 + Math.floor(r() * 4), cells = [s];
      owner[s] = id;
      while (cells.length < target) {
        const o = cells.flatMap(nb).filter((i) => owner[i] < 0 && !blocked.has(i));
        if (!o.length) break;
        const p = o[Math.floor(r() * o.length)];
        owner[p] = id; cells.push(p);
      }
      pieces.push(cells);
    }
    for (let id = 0; id < pieces.length; id++) {
      const p = pieces[id];
      if (p.length !== 1) continue;
      const near = nb(p[0]).map((i) => owner[i]).filter((o) => o >= 0 && o !== id);
      if (!near.length) { console.warn("tessellate: a lone square", seed); continue; }
      const to = near.sort((a, b) => pieces[a].length - pieces[b].length)[0];
      owner[p[0]] = to; pieces[to].push(p[0]); pieces[id] = [];
    }
    const list = pieces.filter((p) => p.length);
    const own = new Map();
    list.forEach((p, id) => p.forEach((i) => own.set(i, id)));
    const colour = [];
    list.forEach((p, id) => {
      const near = new Set(p.flatMap(nb).map((i) => own.get(i)).filter((o) => o !== undefined && o !== id && colour[o] !== undefined).map((o) => colour[o]));
      let c = id % GLOSS.length;
      while (near.has(c)) c = (c + 1) % GLOSS.length;
      colour[id] = c;
    });
    return { cols, rows, blocked, pieces: list, colour, covered: cols * rows - blocked.size };
  }
  // Today's sizes and stud counts: Easy 5×5 (12 to cover), Normal 6×6 (22), Expert 8×8 (43).
  const TS = {
    easy: { ...tessellate(5, 5, 26, 13), par: 4, moves: 1, time: 64, placed: 1 },
    normal: { ...tessellate(6, 6, 17, 14), par: 7, moves: 2, time: 55, placed: 2 },
    expert: { ...tessellate(8, 8, 46, 21), par: 12, moves: 3, time: 41, placed: 3 },
  };

  function outline(cells, cols, cell) {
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

  /* A glossy piece: one block per square (rounded, a little apart, as today's), each with a lit top, a deep foot and a
     bright specular; the piece's squares joined by bridges so it reads as one moulded piece. */
  function drawPiece(api, cells, cols, cell, ci, opts = {}) {
    const c = GLOSS[ci % GLOSS.length], gid = `g${ci}`, hid = `h${ci}`;
    if (!api.defs.querySelector(`#${api.id}-${gid}`)) {
      api.lin(gid, [[0, c[0]], [0.42, c[1]], [1, c[2]]]);
      api.lin(hid, [[0, "#fff", 0.85], [1, "#fff", 0]]);
    }
    const set = new Set(cells), g = S("g", { filter: api.ref(opts.lift ? "lift" : "piece") });
    const m = cell * 0.07, rr = cell * 0.2;
    for (const i of cells) {
      const x = (i % cols) * cell, y = ((i / cols) | 0) * cell;
      if (set.has(i + 1) && (i % cols) < cols - 1) g.append(S("rect", { x: x + cell / 2, y: y + m, width: cell, height: cell - 2 * m, fill: api.ref(gid) }));
      if (set.has(i + cols)) g.append(S("rect", { x: x + m, y: y + cell / 2, width: cell - 2 * m, height: cell, fill: api.ref(gid) }));
    }
    for (const i of cells) {
      const x = (i % cols) * cell, y = ((i / cols) | 0) * cell;
      g.append(S("rect", { x: x + m, y: y + m, width: cell - 2 * m, height: cell - 2 * m, rx: rr, fill: api.ref(gid) }));
    }
    // The foot: a darker band inside the bottom of every square with no square of the piece below it.
    for (const i of cells) {
      if (set.has(i + cols)) continue;
      const x = (i % cols) * cell, y = ((i / cols) | 0) * cell;
      g.append(S("rect", { x: x + m + rr * 0.6, y: y + cell - m - cell * 0.1, width: cell - 2 * m - rr * 1.2, height: cell * 0.07, rx: cell * 0.035, fill: c[2], opacity: 0.75 }));
    }
    for (const i of cells) {
      const x = (i % cols) * cell, y = ((i / cols) | 0) * cell;
      // Gloss: a soft highlight over the top half and a bright specular dot, lit from the top left.
      g.append(S("rect", { x: x + m + cell * 0.08, y: y + m + cell * 0.06, width: cell - 2 * m - cell * 0.16, height: cell * 0.34, rx: cell * 0.14, fill: api.ref(hid) }));
      g.append(S("ellipse", { cx: x + cell * 0.3, cy: y + cell * 0.24, rx: cell * 0.08, ry: cell * 0.05, fill: "#fff", opacity: 0.9 }));
    }
    const xs = cells.map((i) => i % cols), ys = cells.map((i) => (i / cols) | 0);
    return { g, bb: { x: Math.min(...xs), y: Math.min(...ys) } };
  }

  function stud(api, x, y, cell) {
    const g = S("g", { transform: at(x + cell / 2, y + cell / 2) });
    g.append(S("ellipse", { cx: cell * 0.04, cy: cell * 0.1, rx: cell * 0.2, ry: cell * 0.12, fill: "#5a3d10", opacity: 0.45, filter: api.ref("soft") }));
    g.append(S("circle", { r: cell * 0.19, fill: api.ref("brass") }));
    g.append(S("circle", { r: cell * 0.19, fill: "none", stroke: "#5b3c08", "stroke-opacity": 0.6, "stroke-width": 1 }));
    g.append(S("ellipse", { cx: -cell * 0.06, cy: -cell * 0.07, rx: cell * 0.07, ry: cell * 0.045, fill: "#fffbe6", opacity: 0.95 }));
    return g;
  }

  function placedSet(d, state) {
    const n = d.pieces.length;
    const order = shuffle([...Array(n).keys()], rng(n * 7 + d.cols));
    const placedN = state === "win" ? n : state === "loss" ? n - 3 : d.placed;
    return { order, placed: new Set(order.slice(0, placedN)), left: order.slice(placedN) };
  }

  const RIM = 10;
  // Finish words sit on a dark pill so they read over any piece.
  const pill = (el, board) => { for (const j of board.querySelectorAll(".juice")) j.style.cssText += ";background:rgb(8 10 22 / 0.82);padding:5px 12px;border-radius:999px;box-shadow:0 4px 14px rgb(0 0 0 / 0.5);font-size:17px"; };
  // The rim takes up the quarter pixels the squares lose, so the board is exactly the width it is given.
  const fitRim = (W, cols, base) => (W - 24 - cols * Math.floor((4 * (W - 24 - 2 * base)) / cols) / 4) / 2;
  function tsBoard(d, cell, state, rim) {
    const W = d.cols * cell, Hh = d.rows * cell, TW = W + rim * 2, TH = Hh + rim * 2;
    const api = svg(TW, TH);
    api.lin("frame", [[0, "#fff8ea"], [0.1, "#efe3cc"], [0.9, "#cdbb98"], [1, "#a8946e"]]);
    api.lin("tile", [[0, "#fbf6ec"], [1, "#e6dccb"]]);
    api.rad("lamp", [[0, "#fff", 0.35], [1, "#fff", 0]], 0.25, 0.0, 0.9);
    api.rad("brass", [[0, "#fff3c4"], [0.35, "#e2b552"], [0.75, "#a7741f"], [1, "#6b4710"]], 0.38, 0.32, 0.7);
    api.lin("band", [[0, "#fff", 0], [0.5, "#fff", 0.75], [1, "#fff", 0]], 0, 0, 1, 0);
    api.shadow("board", 8, 10, 0.55);
    api.shadow("piece", cell * 0.06, cell * 0.05, 0.45, "#3a2a10");
    api.shadow("lift", cell * 0.24, cell * 0.14, 0.5, "#2a1c08");
    api.blur("soft", cell * 0.04);
    api.inner("sunk", 2, 2.5, 0.35);
    const root = api.root;
    root.append(S("rect", { width: TW, height: TH, rx: 14, fill: api.ref("frame"), filter: api.ref("board") }));
    root.append(S("rect", { x: 0.75, y: 0.75, width: TW - 1.5, height: TH - 1.5, rx: 13.5, fill: "none", stroke: "#fff", "stroke-opacity": 0.7, "stroke-width": 1.5 }));
    const b = S("g", { transform: at(rim, rim) });
    root.append(b);
    b.append(S("rect", { width: W, height: Hh, rx: 6, fill: "#d8ccb6", filter: api.ref("sunk") }));
    const { placed, left } = placedSet(d, state);
    // Every square a slightly raised cream tile in a sunk groove, as today's board, lit from the top left.
    for (let i = 0; i < d.cols * d.rows; i++) {
      const x = (i % d.cols) * cell, y = ((i / d.cols) | 0) * cell;
      b.append(S("rect", { x: x + 1.2, y: y + 1.2, width: cell - 2.4, height: cell - 2.4, rx: cell * 0.1, fill: api.ref("tile") }));
      b.append(S("path", { d: `M ${x + 2.5} ${y + cell - 3} V ${y + 2.5} H ${x + cell - 3}`,
        stroke: "#fff", "stroke-opacity": 0.85, "stroke-width": 1.2, fill: "none" }));
    }
    b.append(S("rect", { width: W, height: Hh, rx: 6, fill: api.ref("lamp") }));
    for (const i of d.blocked) b.append(stud(api, (i % d.cols) * cell, ((i / d.cols) | 0) * cell, cell));
    d.pieces.forEach((cells, id) => {
      if (!placed.has(id)) return;
      const p = drawPiece(api, cells, d.cols, cell, d.colour[id]);
      if (state === "win") {
        p.g.classList.add("svgfx");
        p.g.style.animation = "ts-lock 4s ease-out infinite";
        p.g.style.animationDelay = `${(p.bb.x + p.bb.y) * 0.04}s`;
      }
      b.append(p.g);
    });
    if (state === "win") {
      const clip = S("clipPath", { id: `${api.id}-bclip` }, S("rect", { width: W, height: Hh, rx: 6 }));
      api.def(clip);
      const band = S("rect", { x: 0, y: -Hh * 0.3, width: W * 0.35, height: Hh * 1.6, fill: api.ref("band"), transform: "rotate(18)" });
      const mover = S("g");
      mover.style.animation = "ts-sweep 4s ease-in-out infinite";
      mover.style.transformBox = "view-box";
      mover.append(band);
      b.append(S("g", { "clip-path": `url(#${api.id}-bclip)`, style: "mix-blend-mode: soft-light" }, mover));
    }
    let gaps = 0;
    if (state === "loss") {
      for (const id of left) for (const i of d.pieces[id]) {
        gaps++;
        const x = (i % d.cols) * cell, y = ((i / d.cols) | 0) * cell;
        const r = S("rect", { x: x + 4, y: y + 4, width: cell - 8, height: cell - 8, rx: cell * 0.12, fill: "#FF3B5C", "fill-opacity": 0.16, stroke: "#E8243F", "stroke-width": 2.5 });
        r.style.animation = "pulse 1.2s ease-in-out infinite";
        b.append(r);
      }
    } else if (state !== "win" && left.length) {
      // The piece under the finger lifts above the board with a deeper shadow; its landing squares dashed.
      const id = left[0];
      for (const i of d.pieces[id]) b.append(S("rect", { x: (i % d.cols) * cell + 5, y: ((i / d.cols) | 0) * cell + 5, width: cell - 10, height: cell - 10, rx: cell * 0.12,
        fill: "#000", "fill-opacity": 0.06, stroke: "#7a6440", "stroke-opacity": 0.7, "stroke-width": 1.5, "stroke-dasharray": "4 4" }));
      const p = drawPiece(api, d.pieces[id], d.cols, cell, d.colour[id], { lift: true });
      b.append(S("g", { transform: `translate(${-cell * 0.05} ${-cell * 0.38}) scale(1.0)` }, p.g));
    }
    const el = H("div", "");
    el.style.cssText = `width:${TW}px;height:${TH}px;position:relative`;
    el.append(root);
    return { el, gaps };
  }

  /* Today's big tray shelf: a dark navy shelf with a lit front lip, the pieces not yet placed standing on it in a grid
     (three across, four on Expert), each glossy with its own shadow. */
  function tsTray(dock, d, state, trayH, cell) {
    const { left } = placedSet(d, state);
    const shown = state === "loss" || state === "win" ? left : left.slice(1);
    const shelf = H("div", "");
    shelf.style.cssText = `height:${trayH}px;position:relative;border-radius:16px;overflow:hidden;
      background:linear-gradient(180deg,#1b2346 0%,#111833 70%,#0b1024 100%);
      box-shadow:inset 0 2px 0 rgb(255 255 255 / 0.10),inset 0 -10px 18px rgb(0 0 0 / 0.45),0 6px 14px rgb(0 0 0 / 0.45);
      border:1px solid #2a3568;display:grid;align-items:center;justify-items:center;padding:10px 10px 18px`;
    const lip = H("div", "");
    lip.style.cssText = "position:absolute;left:0;right:0;bottom:0;height:12px;background:linear-gradient(180deg,#36427a,#1a2148);box-shadow:inset 0 1px 0 rgb(255 255 255 / 0.22)";
    shelf.append(lip);
    if (!shown.length) {
      const t = H("div", "", state === "win" ? "Every piece fitted" : "Tray empty");
      t.style.cssText = "font:700 15px Archivo;color:var(--jz-gold);letter-spacing:0.04em;position:relative";
      shelf.append(t);
    } else {
      const spans = shown.map((id) => { const cs = d.pieces[id]; const xs = cs.map((i) => i % d.cols), ys = cs.map((i) => (i / d.cols) | 0);
        return [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1]; });
      const innerW = (dock.clientWidth || 351) - 44, innerH = trayH - 30;
      const mw = Math.max(...spans.map((s) => s[0])), mh = Math.max(...spans.map((s) => s[1]));
      // One square size for every piece on the shelf (as today's), as big as the best grid of slots allows, up to 60 % of a
      // board square (today's shelf pieces are about half a square).
      let perRow = 3, rowsN = 1, tc = 0;
      for (let pr = 2; pr <= 5; pr++) {
        const rn = Math.ceil(shown.length / pr);
        const t = Math.floor(Math.min(cell * 0.6, (innerW / pr - 6) / mw, (innerH / rn - 5) / mh));
        if (t > tc) { tc = t; perRow = pr; rowsN = rn; }
      }
      shelf.style.gridTemplateColumns = `repeat(${perRow}, 1fr)`;
      shelf.style.gridTemplateRows = `repeat(${rowsN}, 1fr)`;
      shown.forEach((id, k) => {
        const cells = d.pieces[id];
        const xs = cells.map((i) => i % d.cols), ys = cells.map((i) => (i / d.cols) | 0);
        const mx = Math.min(...xs), my = Math.min(...ys);
        const w = spans[k][0] * tc, h = spans[k][1] * tc;
        const api = svg(w, h, 6);
        api.shadow("piece", 3, 2, 0.6);
        api.shadow("lift", 3, 2, 0.6);
        const p = drawPiece(api, cells, d.cols, tc, d.colour[id]);
        api.root.append(S("g", { transform: at(-mx * tc, -my * tc), opacity: state === "loss" ? 0.38 : 1 }, p.g));
        api.root.style.position = "relative";
        if (state === "loss") api.root.style.filter = "grayscale(0.7)";
        shelf.append(api.root);
      });
    }
    dock.append(shelf);
    buttons(dock, ["↶ Undo", "↺ Reset"]);
  }

  GAMES.tessellate = {
    name: "Tessellate", endLevel: "expert",
    text: {
      joe: "enhance today's cream board with brass studs (lighting, depth, glossy pieces); keep today's big tray shelf, not a thin strip; keep the \"gaps left\" loss.",
      pick: `<b>Pick:</b> today's board, lit: cream tiles raised in a sunk groove under a warm lamp from the top left, a cream frame
        with a bevel and a shadow, brass studs as polished domes with a highlight and a contact shadow, and glossy moulded pieces
        (lit top, deep foot, a specular on every square) in today's colours. The piece under the finger lifts with its landing
        squares dashed. Today's big tray shelf stays: a dark shelf with a lit lip, the pieces standing on it in a grid (four across on
        Expert). Today's sizes and studs (5×5, 6×6, 8×8). Presentation only, no stamp.`,
      stamp: false,
      notes: { easy: "5×5, 13 studs, 4 pieces", normal: "6×6, 14 studs, 7 pieces", expert: "8×8, 21 studs, 12 pieces (today's)",
        win: "Each piece presses in, then a light sweeps the board; the shelf reads \"Every piece fitted\"", loss: "Time: every gap outlined red, the pieces left on the shelf greyed" },
    },
    build(level, state, size) {
      const d = TS[level];
      const small = (size?.H ?? 667) < 700;
      const figH = small ? 48 : 64, dockH = small ? 190 : 270;
      const rim = fitRim(size?.W ?? 375, d.cols, RIM);
      const moves = state === "win" ? d.par : state === "loss" ? d.par - 3 : d.moves;
      const gaps = placedSet(d, "loss").left.reduce((n, id) => n + d.pieces[id].length, 0);
      return {
        cols: d.cols, rows: d.rows, rim, figH, dockH, moves, par: d.par, time: state === "win" ? 14 : state === "loss" ? 0 : d.time, total: 75,
        board: (cell) => tsBoard(d, cell, state, rim).el,
        dock: (dock, cell) => tsTray(dock, d, state, dockH - 52 - 8 - 18, cell),
        after: pill,
        juice: state === "win" ? { kind: "win", text: "Locked in", x: (c, b) => parseFloat(b.style.width) / 2, y: (c, b) => parseFloat(b.style.height) / 2 }
          : state === "loss" ? { kind: "loss", text: `Time · ${gaps} gaps left`, still: true, x: (c, b) => parseFloat(b.style.width) / 2, y: (c, b) => parseFloat(b.style.height) / 2 } : null,
      };
    },
  };
})();
