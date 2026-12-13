/* Pattern galleries: the shared kit (phone frame, figure, SVG helpers, materials, animations). Mockups only. */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  let UID = 0;

  function S(tag, attrs, ...kids) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    for (const k of kids.flat(3)) if (k !== null && k !== undefined && k !== false) e.append(k);
    return e;
  }
  function H(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, r) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* A new SVG with its own id prefix and the shared defs (shadow filters, glows). */
  function svg(w, h, pad = 0) {
    const id = "u" + (++UID);
    const root = S("svg", { width: w + pad * 2, height: h + pad * 2, viewBox: `${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`, overflow: "visible" });
    root.style.overflow = "visible";
    const defs = S("defs");
    root.append(defs);
    const api = {
      root, defs, id,
      ref: (name) => `url(#${id}-${name})`,
      def(el) { defs.append(el); return el; },
      lin(name, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, extra = {}) {
        return api.def(S("linearGradient", { id: `${id}-${name}`, x1, y1, x2, y2, ...extra },
          stops.map(([o, c, op]) => S("stop", { offset: o, "stop-color": c, "stop-opacity": op ?? 1 }))));
      },
      rad(name, stops, cx = 0.5, cy = 0.5, r = 0.5, fx, fy, extra = {}) {
        return api.def(S("radialGradient", { id: `${id}-${name}`, cx, cy, r, fx: fx ?? cx, fy: fy ?? cy, ...extra },
          stops.map(([o, c, op]) => S("stop", { offset: o, "stop-color": c, "stop-opacity": op ?? 1 }))));
      },
      shadow(name, dy, blur, op = 0.55, color = "#000") {
        return api.def(S("filter", { id: `${id}-${name}`, x: "-40%", y: "-40%", width: "180%", height: "200%" },
          S("feDropShadow", { dx: 0, dy, stdDeviation: blur, "flood-color": color, "flood-opacity": op })));
      },
      glow(name, blur, strength = 1) {
        return api.def(S("filter", { id: `${id}-${name}`, x: "-60%", y: "-60%", width: "220%", height: "220%" },
          S("feGaussianBlur", { in: "SourceGraphic", stdDeviation: blur, result: "b" }),
          S("feComponentTransfer", { in: "b", result: "b2" }, S("feFuncA", { type: "linear", slope: strength })),
          S("feMerge", {}, S("feMergeNode", { in: "b2" }), S("feMergeNode", { in: "SourceGraphic" }))));
      },
      blur(name, b) {
        return api.def(S("filter", { id: `${id}-${name}`, x: "-60%", y: "-60%", width: "220%", height: "220%" },
          S("feGaussianBlur", { stdDeviation: b })));
      },
      inner(name, dy, blur, op = 0.7) {
        // An inner shadow: the shape's own alpha, offset and inverted, so sockets read as sunk.
        return api.def(S("filter", { id: `${id}-${name}`, x: "-10%", y: "-10%", width: "120%", height: "120%" },
          S("feOffset", { in: "SourceAlpha", dy, result: "o" }),
          S("feGaussianBlur", { in: "o", stdDeviation: blur, result: "ob" }),
          S("feComposite", { in: "SourceAlpha", in2: "ob", operator: "out", result: "inv" }),
          S("feFlood", { "flood-color": "#000", "flood-opacity": op }),
          S("feComposite", { in2: "inv", operator: "in", result: "sh" }),
          S("feMerge", {}, S("feMergeNode", { in: "SourceGraphic" }), S("feMergeNode", { in: "sh" }))));
      },
    };
    return api;
  }

  const LEVELS = ["easy", "normal", "expert"];
  const LEVEL_NAME = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
  const STATES = [...LEVELS, "win", "loss"];
  const GAMES = {};
  /* The small mark beside the name (today each game has its own line icon; one shared shape stands in). */
  const MARK = `<svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="3" fill="none" stroke="var(--category-pattern)" stroke-width="2"/>
    <path d="M6 9h6M9 6v6" stroke="var(--category-pattern)" stroke-width="2" stroke-linecap="round"/></svg>`;

  /*
   * One phone in today's frame: the name bar and time bar, the goal line, the stats row (the progress card and the one
   * big figure, moves against par), the board centred in the space left (filling the width), the controls.
   * `game.build(level, state)` returns { cols, rows, rim, rimV, extraH, dockH, goal, progress, moves, par, time, total,
   * board(cell), dock(dock, cell), juice, after }.
   */
  function phone(gameId, state, W, H_) {
    const game = GAMES[gameId];
    const level = state === "win" || state === "loss" ? game.endLevel : state;
    const m = game.build(level, state);
    const el = H("div", "phone");
    el.style.width = W + "px"; el.style.height = H_ + "px";
    el.dataset.game = gameId; el.dataset.state = state;

    const frac = Math.max(0, m.time / (m.total ?? 90));
    const top = H("div", "top", `<div class="nm"><i></i>${MARK}<span>${game.name}</span></div>
      <div class="menu"><b></b><b></b><b></b></div>
      <div class="time ${m.time <= 0 ? "out" : frac < 0.25 ? "low" : ""}"><b style="width:${(frac * 100).toFixed(1)}%"></b></div>`);
    el.append(top);
    // The goal and the progress share the row with the big figure (today's goal line, 30 px, folded in), so the board
    // keeps today's width.
    const stats = H("div", "stats");
    const lead = H("div", "lead", `<div class="goal">${m.goal}</div>`);
    if (m.progress) lead.append(H("div", "prog", `<span class="k">${m.progress[0]}</span> <span class="v">${m.progress[1]}</span>`));
    stats.append(lead);
    const tone = m.moves < m.par ? "under" : m.moves === m.par ? "at" : "over";
    const fig = H("div", "card fig", `<span class="n">${m.moves}</span><div class="side"><span class="k">${m.unit ?? "moves"}</span><span class="p">par <b>${m.par}</b></span></div>`);
    fig.dataset.tone = tone;
    stats.append(fig);
    el.append(stats);

    const play = H("div", "play");
    el.append(play);
    const dock = H("div", "dock");
    dock.style.height = m.dockH + "px";
    el.append(dock);

    const availW = W - 12 - 2 * m.rim - (m.extraW ?? 0);
    // Half-pixel squares: whole pixels would lose up to a square's width of board to rounding on 12-wide boards.
    const fit = (statsH, dockH) => Math.min(m.maxCell ?? 72, Math.floor(2 * Math.min(availW / m.cols, (H_ - 48 - statsH - dockH - 10 - 2 * (m.rimV ?? m.rim) - (m.extraH ?? 0)) / m.rows)) / 2);
    let cell = fit(64, m.dockH);
    // A tall board on a short phone (Expert's 9×13 and 11×13 at 375×667): the figure row and the buttons go compact
    // (48 px and 44 px) so the board keeps today's width.
    const buttonRows = Math.max(1, Math.round((m.dockH - 14) / 62));
    if (cell * m.cols < availW - 8 && m.rows > m.cols) {
      el.classList.add("compact");
      cell = fit(48, m.dockH - 8 * buttonRows);
      dock.style.height = m.dockH - 8 * buttonRows + "px";
    }
    el.dataset.cell = cell;
    el.dataset.cols = m.cols; el.dataset.rows = m.rows;
    const board = m.board(cell);
    board.classList.add("board");
    play.append(board);
    m.dock(dock, cell);
    if (m.juice) {
      for (const j of [].concat(m.juice)) {
        const w = H("span", `juice ${j.kind} ${j.still ? "" : "anim"}`, j.text);
        // Inside the board, never over the figure row: a word above the board's top edge comes down onto it.
        const bw = parseFloat(board.style.width) || Number(board.getAttribute("width")) || 300;
        w.style.left = Math.min(bw - 60, Math.max(60, j.x(cell, board))) + "px"; w.style.top = Math.max(14, j.y(cell, board)) + "px";
        if (j.delay) w.style.animationDelay = j.delay;
        board.append(w);
      }
    }
    if (m.after) requestAnimationFrame(() => m.after(el, board, cell));
    return el;
  }

  function buttons(dock, list, cls = "") {
    const row = H("div", "btns");
    for (const b of list) {
      const btn = H("button", "btn " + (b.cls ?? cls), b.html ?? b);
      btn.type = "button";
      if (b.disabled) btn.disabled = true;
      row.append(btn);
    }
    dock.append(row);
    return row;
  }

  /* Freeze every animation at a fraction of its cycle (screenshots), or restart them all (the Replay button). */
  function freezeAt(frac, scope = document) {
    for (const a of scope.getAnimations({ subtree: true })) {
      const d = a.effect?.getTiming?.().duration;
      if (typeof d === "number" && d > 0) { a.pause(); a.currentTime = frac * d; }
    }
  }
  function restart(scope) {
    for (const a of scope.getAnimations({ subtree: true })) { a.cancel(); a.play(); }
  }

  /* Today's controls: Undo and Reset (icons, as today), the four arrows. */
  const UNDO = "↶", RESET = "↻";
  // Today's arrow pads: gold on navy (Skid), white on black (Heave, and Topsy-Turvy's fallback under Controls).
  function arrows(dock, look = "") { return buttons(dock, ["◀", "▲", "▼", "▶"], `arrow ${look}`); }
  function undoReset(dock, cost) { return buttons(dock, [cost ? { html: `${UNDO} <span class="cost">+1 move</span>` } : UNDO, RESET]); }
  function wrap(api, w, h) {
    const d = H("div", "");
    d.style.width = w + "px"; d.style.height = h + "px"; d.style.position = "relative";
    d.append(api.root);
    return d;
  }

  window.PG = { arrows, undoReset, wrap, S, H, rng, shuffle, svg, phone, buttons, GAMES, LEVELS, LEVEL_NAME, STATES, freezeAt, restart };
})();
