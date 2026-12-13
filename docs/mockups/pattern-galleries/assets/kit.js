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

  /* The timer ring of the game frame. */
  function ring(left, total) {
    const el = H("div", "ring" + (left <= 0 ? " out" : ""));
    const r = 21, c = 2 * Math.PI * r, f = Math.max(0, left / total);
    el.innerHTML = `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="${r}" fill="none" stroke="var(--jz-line)" stroke-width="4"/>
      <circle cx="24" cy="24" r="${r}" fill="none" stroke="${left <= 0 ? "var(--jz-red)" : left < 15 ? "var(--jz-red)" : "var(--jz-gold)"}" stroke-width="4"
      stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 24 24)"/></svg><span>${left}</span>`;
    return el;
  }

  const LEVELS = ["easy", "normal", "hard", "expert"];
  const LEVEL_NAME = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
  const STATES = [...LEVELS, "win", "loss"];
  const GAMES = {};

  /*
   * One phone: the 60 px game header, the figure (moves against par), the play area with the board centred, the
   * controls. `game.build(level, state)` returns { cols, rows, rim, dockH, moves, par, time, total, board(cell), dock(),
   * juice }; the kit picks the cell size from the space left, so the board grows up and down from the same centre.
   */
  function phone(gameId, state, W, H_) {
    const game = GAMES[gameId];
    const level = state === "win" || state === "loss" ? game.endLevel : state;
    const m = game.build(level, state);
    const el = H("div", "phone");
    el.style.width = W + "px"; el.style.height = H_ + "px";
    el.dataset.game = gameId; el.dataset.state = state;

    const hdr = H("div", "hdr");
    const left = H("div", "", `<div class="nm">${game.name}</div><div class="sub"><b>Pattern</b> · ${LEVEL_NAME[level]}</div>`);
    hdr.append(left, ring(m.time, m.total ?? 90), H("div", "rt", `<span class="ic">?</span><span class="ic">♪</span>`));
    el.append(hdr);

    const tone = m.moves < m.par ? "under" : m.moves === m.par ? "at" : "over";
    const fig = H("div", "fig");
    fig.dataset.tone = tone;
    fig.innerHTML = `<div class="mv"><span class="n">${m.moves}</span><span class="k">${m.unit ?? "moves"}</span></div>
      <span class="bar"></span><div class="par"><span class="k">par</span><span class="p">${m.par}</span></div>`;
    el.append(fig);

    const play = H("div", "play");
    el.append(play);
    const dock = H("div", "dock");
    dock.style.height = m.dockH + "px";
    el.append(dock);

    const availW = W - 24 - 2 * m.rim - (m.extraW ?? 0);
    const availH = H_ - 60 - 64 - m.dockH - 24 - 2 * m.rim - (m.extraH ?? 0);
    const cell = Math.min(m.maxCell ?? 64, Math.floor(Math.min(availW / m.cols, availH / m.rows)));
    el.dataset.cell = cell;
    el.dataset.cols = m.cols; el.dataset.rows = m.rows;
    if (cell < 44) console.warn(`${gameId} ${state} ${W}×${H_}: cell ${cell} px is under 44`);
    const board = m.board(cell);
    board.classList.add("board");
    play.append(board);
    m.dock(dock, cell);
    if (m.juice) {
      for (const j of [].concat(m.juice)) {
        const w = H("span", `juice ${j.kind} ${j.still ? "" : "anim"}`, j.text);
        w.style.left = j.x(cell, board) + "px"; w.style.top = j.y(cell, board) + "px";
        if (j.delay) w.style.animationDelay = j.delay;
        board.append(w);
      }
    }
    if (m.after) requestAnimationFrame(() => m.after(el, board, cell));
    return el;
  }

  function buttons(dock, list) {
    const row = H("div", "btns");
    for (const b of list) {
      const btn = H("button", "btn", b.html ?? b);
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

  window.PG = { S, H, rng, shuffle, svg, phone, buttons, GAMES, LEVELS, LEVEL_NAME, STATES, freezeAt, restart };
})();
