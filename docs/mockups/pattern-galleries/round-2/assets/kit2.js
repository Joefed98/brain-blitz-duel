/* Pattern galleries round 2: the phone, rebuilt on round 1's kit (../assets/kit.js, which gives PG.S, PG.svg, PG.rng…).
   Changes from round 1 (Joe's review):
   - today's category gradient behind the puzzle (game-frame.css [data-puzzle-play], Pattern accent);
   - the board fills the width: the square size is the largest that fits the width AND the height left, no 64 px cap
     and no 44 px floor; the board's drawn width must be at least today's (TODAY_W, from the audit, PR 704);
   - the moves-vs-par figure is the only place moves and par are shown (the dock must not repeat them);
   - `figH` (default 64) lets a tall board take a lower figure row (the figure stays, 34 px number at 48);
   - the dock is measured, never assumed: games give `dockH`.
   A game is registered as in round 1: PG.GAMES[id] = { name, endLevel, build(level, state) → { cols, rows, rim, dockH,
   figH?, moves, par, unit?, time, total?, extraW?, extraH?, board(cell), dock(dock, cell), juice?, after? } }. */
(function () {
  "use strict";
  const { H } = window.PG;

  // Today's board width in px (audit, PR 704): W − 24 everywhere, Skid Expert at 375×667 329.
  function todayWidth(game, level, W) {
    if (game === "skid" && level === "expert" && W === 375) return 329;
    return W - 24;
  }

  function ring(left, total) {
    const el = H("div", "ring" + (left <= 0 ? " out" : ""));
    const r = 21, c = 2 * Math.PI * r, f = Math.max(0, left / total);
    el.innerHTML = `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="${r}" fill="none" stroke="var(--jz-line)" stroke-width="4"/>
      <circle cx="24" cy="24" r="${r}" fill="none" stroke="${left < 15 ? "var(--jz-red)" : "var(--jz-gold)"}" stroke-width="4"
      stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 24 24)"/></svg><span>${left}</span>`;
    return el;
  }

  function phone(gameId, state, W, H_) {
    const game = window.PG.GAMES[gameId];
    const level = state === "win" || state === "loss" ? game.endLevel : state;
    const m = game.build(level, state, { W, H: H_ });
    const el = H("div", "phone r2");
    el.style.width = W + "px"; el.style.height = H_ + "px";
    el.dataset.game = gameId; el.dataset.state = state; el.dataset.level = level;
    el.append(H("div", "screen-background"));

    const hdr = H("div", "hdr");
    hdr.append(H("div", "", `<div class="nm">${game.name}</div><div class="sub"><b>Pattern</b> · ${window.PG.LEVEL_NAME[level]}</div>`),
      ring(m.time, m.total ?? 90), H("div", "rt", `<span class="ic">?</span><span class="ic">♪</span>`));
    el.append(hdr);

    const figH = m.figH ?? 64;
    const tone = m.moves < m.par ? "under" : m.moves === m.par ? "at" : "over";
    const fig = H("div", "fig" + (figH < 64 ? " low" : ""));
    fig.style.height = figH + "px";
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
    const availH = H_ - 60 - figH - m.dockH - 16 - 2 * m.rim - (m.extraH ?? 0);
    const cell = Math.floor(4 * Math.min(availW / m.cols, availH / m.rows)) / 4; // quarter pixels: whole pixels lost up to 3 px of width
    const boardW = cell * m.cols + 2 * m.rim + (m.extraW ?? 0);
    const todayW = todayWidth(gameId, level, W);
    Object.assign(el.dataset, { cell, cols: m.cols, rows: m.rows, boardw: boardW, todayw: todayW });
    if (boardW < todayW - 0.5) console.warn(`${gameId} ${state} ${W}×${H_}: board ${boardW} px is narrower than today's ${todayW} px`);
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

  window.PG.phone = phone;
  window.PG.todayWidth = todayWidth;
})();
