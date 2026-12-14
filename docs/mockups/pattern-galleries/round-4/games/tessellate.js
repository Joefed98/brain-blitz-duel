/* Pattern galleries round 3: Tessellate. Joe: keep TODAY's block look, on round 2's clean board and lighting. Today's
   blocks are one glossy lacquered square per board square (rounded, a little apart, a bright face with a thin specular
   along the top, a sparkle in the top-left corner and a deeper bevel to the bottom right), in today's eleven colours; round
   2's cream-and-brass board, its lamp and its big tray shelf stay. Finishes in the world: the last pieces drop and lock in,
   then a light sweeps the board; at a loss the gaps left glow red in the board and the shelf's pieces grey out. Mockup
   only: boards are illustrative, not proved by the game's solver. */
(function () {
  "use strict";
  const { S, H, rng, shuffle, svg, buttons, GAMES } = window.PG;
  const at = (x, y) => `translate(${x} ${y})`;

  const LOOP = 4000;
  // Today's eleven block colours (red, blue, green, purple, orange, yellow, white, cyan, pink, slate, brown), as today's
  // lacquer: the lit face, the body, the bevel in shade, the deepest edge.
  const GLOSS = [["#ff8c87", "#ff635f", "#d84242", "#8e2222"], ["#8cc2ff", "#66aaff", "#4276db", "#22468c"],
    ["#8dffbc", "#4fe68d", "#2fb46a", "#17663a"], ["#f2b0ff", "#db85ff", "#985cdb", "#55308a"],
    ["#ffc78a", "#ffa751", "#da7736", "#86421a"], ["#fff58a", "#f7e223", "#d2b506", "#7c6a02"],
    ["#ffffff", "#f6f5f0", "#c5c4bc", "#7d7c74"], ["#9ffdff", "#3fe9f0", "#28b6cd", "#11697a"],
    ["#ffb5f7", "#ff84f2", "#d75bb7", "#86306e"], ["#c9d0e0", "#9fa7bb", "#6c768e", "#3b4256"],
    ["#d79c66", "#ac7241", "#754c25", "#43290f"]];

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

  /* A piece in today's look: one lacquered block per square, each rounded and a little apart from its neighbours (today's
     pieces read as one by colour and touch), lit cleanly from the top left. */
  function drawPiece(api, cells, cols, cell, ci, opts = {}) {
    const c = GLOSS[ci % GLOSS.length], fid = `f${ci}`, bid = `b${ci}`;
    if (!api.defs.querySelector(`#${api.id}-${fid}`)) {
      api.lin(bid, [[0, c[1]], [0.55, c[2]], [1, c[3]]], 0, 0, 1, 1);
      api.lin(fid, [[0, c[0]], [0.35, c[1]], [1, c[2]]], 0, 0, 0.35, 1);
    }
    const g = S("g", { filter: api.ref(opts.lift ? "lift" : "piece") });
    const m = cell * 0.05, rr = cell * 0.2, s = cell - 2 * m, b = cell * 0.075;
    for (const i of cells) {
      const x = (i % cols) * cell + m, y = ((i / cols) | 0) * cell + m;
      // The block: a bevel that darkens to the bottom right, then the face, a touch inset, lit from the top left.
      g.append(S("rect", { x, y, width: s, height: s, rx: rr, fill: api.ref(bid) }));
      g.append(S("rect", { x: x + b * 0.55, y: y + b * 0.45, width: s - b * 1.35, height: s - b * 1.45, rx: rr * 0.8, fill: api.ref(fid) }));
      // Today's specular: a thin bright line along the top edge and down the left, and a sparkle in the top-left corner.
      g.append(S("path", { d: `M ${x + rr * 0.75} ${y + b * 0.55} H ${x + s - rr * 0.9}`, stroke: "#fff", "stroke-width": cell * 0.032, "stroke-linecap": "round", opacity: 0.85 }));
      g.append(S("path", { d: `M ${x + b * 0.6} ${y + rr * 0.85} V ${y + s * 0.55}`, stroke: "#fff", "stroke-width": cell * 0.022, "stroke-linecap": "round", opacity: 0.45 }));
      g.append(S("ellipse", { cx: x + rr * 0.62, cy: y + rr * 0.58, rx: cell * 0.045, ry: cell * 0.035, fill: "#fff", opacity: 0.95 }));
      // A faint reflected light along the bottom right of the bevel.
      g.append(S("path", { d: `M ${x + rr} ${y + s - b * 0.3} H ${x + s - rr}`, stroke: "#fff", "stroke-width": 1, "stroke-linecap": "round", opacity: 0.22 }));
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
    const placedN = state === "win" || state === "loss" ? n - 3 : d.placed;
    return { order, placed: new Set(order.slice(0, placedN)), left: order.slice(placedN) };
  }

  const RIM = 10;
  // The rim takes up the quarter pixels the squares lose, so the board is exactly the width it is given.
  const fitRim = (W, cols, base) => (W - 24 - cols * Math.floor((4 * (W - 24 - 2 * base)) / cols) / 4) / 2;
  // Every finish runs on one 4 s loop (WAAPI, so PG.freezeAt can stop it), started once the phone is on the page.
  const loop = (list, el, frames) => list.push(() => el.animate(frames, { duration: LOOP, iterations: Infinity, fill: "both" }));
  function tsBoard(d, cell, state, rim, anims) {
    const W = d.cols * cell, Hh = d.rows * cell, TW = W + rim * 2, TH = Hh + rim * 2;
    const api = svg(TW, TH);
    api.lin("frame", [[0, "#fff8ea"], [0.1, "#efe3cc"], [0.9, "#cdbb98"], [1, "#a8946e"]]);
    api.lin("tile", [[0, "#fbf6ec"], [1, "#e6dccb"]]);
    api.rad("lamp", [[0, "#fff", 0.35], [1, "#fff", 0]], 0.25, 0.0, 0.9);
    api.rad("brass", [[0, "#fff3c4"], [0.35, "#e2b552"], [0.75, "#a7741f"], [1, "#6b4710"]], 0.38, 0.32, 0.7);
    api.lin("band", [[0, "#fff", 0], [0.5, "#fff", 0.7], [1, "#fff", 0]], 0, 0, 1, 0);
    api.shadow("board", 8, 10, 0.55);
    api.shadow("piece", cell * 0.05, cell * 0.04, 0.45, "#3a2a10");
    api.shadow("lift", cell * 0.24, cell * 0.14, 0.5, "#2a1c08");
    api.blur("soft", cell * 0.04);
    api.blur("far", cell * 0.12);
    api.glow("redglow", 2.5, 1.4);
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
      b.append(drawPiece(api, cells, d.cols, cell, d.colour[id]).g);
    });
    const sq = (i, inset, attrs) => S("rect", { x: (i % d.cols) * cell + inset, y: ((i / d.cols) | 0) * cell + inset, width: cell - 2 * inset, height: cell - 2 * inset, rx: cell * 0.16, ...attrs });
    if (state === "win") {
      // The last three pieces come down one after another and lock in: a shadow that tightens as each lands, a flash.
      left.forEach((id, k) => {
        const t = 0.1 + k * 0.07, cells = d.pieces[id];
        const shadow = S("g", { filter: api.ref("far") }, cells.map((i) => sq(i, cell * 0.08, { fill: "#2a1c08" })));
        b.append(shadow);
        loop(anims, shadow, [{ opacity: 0.4, transform: `translate(${cell * 0.06}px, ${cell * 0.1}px)` }, { opacity: 0.4, transform: `translate(${cell * 0.06}px, ${cell * 0.1}px)`, offset: t },
          { opacity: 0, transform: "none", offset: t + 0.05 }, { opacity: 0, transform: "none" }]);
        const p = drawPiece(api, cells, d.cols, cell, d.colour[id]);
        const wrap = S("g", {}, p.g);
        b.append(wrap);
        loop(anims, wrap, [{ transform: `translate(${-cell * 0.05}px, ${-cell * 0.36}px)` }, { transform: `translate(${-cell * 0.05}px, ${-cell * 0.36}px)`, offset: t, easing: "cubic-bezier(.5,0,1,1)" },
          { transform: "translate(0px, 1px)", offset: t + 0.05 }, { transform: "none", offset: t + 0.08 }, { transform: "none" }]);
        const flash = S("g", {}, cells.map((i) => sq(i, cell * 0.05, { fill: "#fff" })));
        b.append(flash);
        loop(anims, flash, [{ opacity: 0 }, { opacity: 0, offset: t + 0.045 }, { opacity: 0.75, offset: t + 0.06 }, { opacity: 0, offset: t + 0.16 }, { opacity: 0 }]);
      });
      // Then a light sweeps the whole board.
      const clip = S("clipPath", { id: `${api.id}-bclip` }, S("rect", { width: W, height: Hh, rx: 6 }));
      api.def(clip);
      const band = S("rect", { x: 0, y: -Hh * 0.4, width: W * 0.32, height: Hh * 1.8, fill: api.ref("band"), transform: "rotate(16)" });
      const mover = S("g", {}, band);
      b.append(S("g", { "clip-path": `url(#${api.id}-bclip)` }, mover));
      loop(anims, mover, [{ transform: `translateX(${-W * 0.75}px)` }, { transform: `translateX(${-W * 0.75}px)`, offset: 0.4, easing: "ease-in-out" },
        { transform: `translateX(${W * 1.15}px)`, offset: 0.74 }, { transform: `translateX(${W * 1.15}px)` }]);
    } else if (state === "loss") {
      // The squares the pieces never reached: empty recesses that glow red where they lie.
      for (const id of left) for (const i of d.pieces[id]) {
        const r = sq(i, 3.5, { fill: "#FF3B5C", "fill-opacity": 0.2, stroke: "#E8243F", "stroke-width": 2.5, filter: api.ref("redglow") });
        b.append(r);
        loop(anims, r, [{ opacity: 0 }, { opacity: 0, offset: 0.08 }, { opacity: 1, offset: 0.22 }, { opacity: 0.5, offset: 0.4 }, { opacity: 1, offset: 0.56 },
          { opacity: 0.6, offset: 0.72 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }]);
      }
    } else if (left.length) {
      // The piece under the finger lifts above the board with a deeper shadow; its landing squares dashed.
      const id = left[0];
      for (const i of d.pieces[id]) b.append(sq(i, 5, { fill: "#000", "fill-opacity": 0.06, stroke: "#7a6440", "stroke-opacity": 0.7, "stroke-width": 1.5, "stroke-dasharray": "4 4" }));
      const p = drawPiece(api, d.pieces[id], d.cols, cell, d.colour[id], { lift: true });
      b.append(S("g", { transform: `translate(${-cell * 0.05} ${-cell * 0.38})` }, p.g));
    }
    const el = H("div", "");
    el.style.cssText = `width:${TW}px;height:${TH}px;position:relative`;
    el.append(root);
    return el;
  }

  /* Today's big tray shelf: a dark navy shelf with a lit front lip, the pieces not yet placed standing on it in a grid
     (three across, four on Expert), each glossy with its own shadow. */
  function tsTray(dock, d, state, trayH, cell, anims) {
    const { left } = placedSet(d, state);
    // At a win the last pieces have gone up to the board: the shelf is empty.
    const shown = state === "win" ? [] : state === "loss" ? left : left.slice(1);
    const shelf = H("div", "");
    shelf.style.cssText = `height:${trayH}px;position:relative;border-radius:16px;overflow:hidden;
      background:linear-gradient(180deg,#1b2346 0%,#111833 70%,#0b1024 100%);
      box-shadow:inset 0 2px 0 rgb(255 255 255 / 0.10),inset 0 -10px 18px rgb(0 0 0 / 0.45),0 6px 14px rgb(0 0 0 / 0.45);
      border:1px solid #2a3568;display:grid;align-items:center;justify-items:center;padding:10px 10px 18px`;
    const lip = H("div", "");
    lip.style.cssText = "position:absolute;left:0;right:0;bottom:0;height:12px;background:linear-gradient(180deg,#36427a,#1a2148);box-shadow:inset 0 1px 0 rgb(255 255 255 / 0.22)";
    shelf.append(lip);
    if (shown.length) {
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
        api.root.append(S("g", { transform: at(-mx * tc, -my * tc) }, p.g));
        api.root.style.position = "relative";
        // At a loss the pieces left on the shelf grey out as the gaps light up.
        if (state === "loss") loop(anims, api.root, [{ filter: "none", opacity: 1 }, { filter: "none", opacity: 1, offset: 0.12 },
          { filter: "grayscale(0.85) brightness(0.8)", opacity: 0.45, offset: 0.32 }, { filter: "grayscale(0.85) brightness(0.8)", opacity: 0.45, offset: 0.94 }, { filter: "none", opacity: 1 }]);
        shelf.append(api.root);
      });
    }
    dock.append(shelf);
    buttons(dock, ["↶ Undo", "↺ Reset"]);
  }

  GAMES.tessellate = {
    name: "Tessellate", endLevel: "expert",
    frames: { win: [0.04, 0.2, 0.56, 0.86], loss: [0.04, 0.24, 0.5, 0.8] },
    text: {
      joe: "prefers TODAY's block look: keep today's block style, rendered with round 2's clean board and lighting.",
      pick: `<b>Round 3:</b> today's blocks on round 2's board. Every piece square is one of today's lacquered blocks, rounded and a
        little apart from its neighbours: a bright face, a bevel that deepens to the bottom right, a thin specular along the top
        and a sparkle in the top-left corner, in today's eleven colours, with round 2's soft contact shadow. Round 2's board kept:
        cream tiles in a sunk groove under a warm lamp, a cream frame, polished brass studs; the piece under the finger lifts with
        its landing squares dashed. Round 2's big tray shelf kept. No words on the board or shelf: the finishes are in the world.
        Today's sizes and studs (5×5, 6×6, 8×8). Presentation only, no stamp.`,
      stamp: false,
      notes: { easy: "5×5, 13 studs, 4 pieces", normal: "6×6, 14 studs, 7 pieces", expert: "8×8, 21 studs, 12 pieces (today's)",
        win: "The last three pieces drop in one after another, each locking with a flash, then a light sweeps the board; the shelf is empty",
        loss: "Time: the squares left uncovered glow red in the board, the pieces still on the shelf grey out" },
    },
    build(level, state, size) {
      const d = TS[level];
      const small = (size?.H ?? 667) < 700;
      const figH = small ? 48 : 64, dockH = small ? 190 : 270;
      const rim = fitRim(size?.W ?? 375, d.cols, RIM);
      const moves = state === "win" ? d.par : state === "loss" ? d.par - 3 : d.moves;
      const anims = [];
      return {
        cols: d.cols, rows: d.rows, rim, figH, dockH, moves, par: d.par, time: state === "win" ? 14 : state === "loss" ? 0 : d.time, total: 75,
        board: (cell) => tsBoard(d, cell, state, rim, anims),
        dock: (dock, cell) => tsTray(dock, d, state, dockH - 52 - 8 - 18, cell, anims),
        after: () => anims.forEach((f) => f()),
      };
    },
  };
})();
