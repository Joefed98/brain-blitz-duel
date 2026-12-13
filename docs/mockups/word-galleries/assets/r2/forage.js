/* Forage, round 2 (mockups only): today's board kept and upgraded. Unlit tiles a dimmed cream, lit tiles full cream
   with a soft glow, today's gold tile, letter values, the lit figure; Hard and Expert one row taller. */
(function () {
  const { h } = K;
  const B = window.BOARDS.wordhunt;
  const R = window.FORAGE_R2;
  const BONUS = 20;
  const value = (w) => [...w.word].reduce((s, ch) => s + (K.VALUE[ch] || 1), 0);

  /** The board a level is drawn on: Easy and Normal today's 6 × 6; Expert (as Hard) one row taller; or the 7 × 7. */
  function deal(level, shape) {
    if (level === "expert") {
      const t = shape === "square" ? R.square : R.tall;
      return { grid: t.grid, cols: t.cols, rows: t.rows, golden: t.golden, words: t.words };
    }
    const p = B[level];
    return { grid: p.grid, cols: 6, rows: 6, golden: p.golden, words: p.words };
  }
  /** Words in an order that lights the board: each next word the one lighting most new tiles. */
  function plan(d) {
    const n = d.grid.length, lit = new Set(), order = [];
    const pool = d.words.filter((w) => w.word.length <= 8);
    while (lit.size < n && pool.length) {
      pool.sort((a, b) => b.path.filter((i) => !lit.has(i)).length - a.path.filter((i) => !lit.has(i)).length || a.word.length - b.word.length);
      const w = pool.shift();
      if (!w.path.some((i) => !lit.has(i))) break;
      w.path.forEach((i) => lit.add(i));
      order.push(w);
    }
    return order;
  }

  function board(level, w, hh, st = {}) {
    const d = deal(level, st.shape);
    const n = d.grid.length;
    const order = plan(d);
    const found = order.slice(0, st.found ?? order.length);
    const lit = new Set(found.flatMap((x) => x.path));
    const full = lit.size === n;
    const pts = found.reduce((s, x) => s + value(x), 0) + (full ? BONUS : 0);
    const trace = st.trace ? d.words.find((x) => x.word.length <= 7 && x.path.filter((i) => !lit.has(i)).length >= 3) : null;
    const ph = K.phone({
      w, h: hh, game: "forage", name: "Forage", level, timer: full ? 0.3 : 0.6,
      figure: { v: lit.size, of: n, lab: "lit", cls: full ? "gold" : "" },
      side: [h("span.chip", "Words ", h("b", found.length)), h("span.chip.gold", "Points ", h("b", pts))],
      juice: full && st.juice !== false ? `Board lit +${BONUS}` : null,
      ctrlH: 52,
      ctrl: h("div.fg-trace", h("div.fg-word", trace ? trace.word : "", trace ? h("small", "+" + value(trace)) : null), h("div.wbtn.gold" + (trace ? "" : ".off"), "Submit")),
      stage: (sw, sh, P) => {
        const g = d.cols >= 7 ? 5 : 6;
        const c = Math.min(60, Math.floor(Math.min((sw - (d.cols - 1) * g) / d.cols, (sh - 8 - (d.rows - 1) * g) / d.rows)));
        const box = h("div.fg-board", { style: { "--c": c + "px", "--g": g + "px", "--cols": d.cols } });
        P._tiles = d.grid.map((ch, i) => {
          const gold = i === d.golden;
          const tr = trace && trace.path.includes(i);
          const el = h("div" + (!gold && !tr ? (lit.has(i) ? ".lit" : ".unlit") : ""), { "data-wa": "tile", "data-t": gold ? "gold" : tr ? "sapphire" : null }, ch, h("span.val", K.VALUE[ch] || 1));
          box.append(el);
          return el;
        });
        P._pt = (i) => [(i % d.cols) * (c + g) + c / 2, Math.floor(i / d.cols) * (c + g) + c / 2];
        if (trace) box.insertAdjacentHTML("beforeend", `<svg><polyline points="${trace.path.map((i) => P._pt(i).join(",")).join(" ")}" fill="none" stroke="var(--jz-text)" stroke-opacity=".55" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
        P._board = box;
        P._meta = { text: `tile ${c} px, ${d.cols} × ${d.rows}`, bad: c < K.MIN_CELL };
        return box;
      },
    });
    ph._fg = { d, order, lit, found: found.length };
    return ph;
  }

  const mid = (level, w, hh) => board(level, w, hh, { found: Math.max(2, Math.round(plan(deal(level)).length * 0.4)), trace: true });

  const lightTile = (el, now) => { if (el.dataset.t === "gold") { if (now) el.classList.add("won-now"); return; } el.classList.remove("unlit"); el.classList.add("lit"); if (now) el.classList.add("won-now"); };

  /**
   * Win: the words light the board one by one (each word's new tiles go from dimmed to lit), the last lights it all and
   * the bonus is paid. Loss: the best words you missed drop in under the board, each traced on the board as it lands.
   */
  function finish(mode, w, hh) {
    if (mode === "win") {
      const ph = board("normal", w, hh, { found: 0 });
      const order = ph._fg.order;
      const seen = new Set();
      const groups = order.map((x) => x.path.filter((i) => !seen.has(i) && seen.add(i)).map((i) => ph._tiles[i]));
      const chips = ph.querySelectorAll(".chip b");
      return { phone: ph, groups, opts: { light: lightTile, step: 300, juice: `Board lit +${BONUS}`, figEnd: ph._fg.d.grid.length,
        onAt: (frac) => { const k = Math.round(order.length * frac); const lit = new Set(order.slice(0, k).flatMap((x) => x.path)); ph.querySelector(".fig .v").textContent = lit.size; chips[0].textContent = k; chips[1].textContent = order.slice(0, k).reduce((s, x) => s + value(x), 0) + (frac >= 1 ? BONUS : 0); } } };
    }
    const ph = board("normal", w, hh, { found: 4 });
    const { d, lit } = ph._fg;
    const missed = [];
    for (const x of [...d.words].filter((x) => x.word.length >= 6).sort((a, b) => b.word.length - a.word.length || value(b) - value(a)))
      if (missed.length < 4 && !missed.some((m) => m.word.slice(0, 5) === x.word.slice(0, 5))) missed.push(x);
    const list = h("div.fg-missed", missed.map((x) => h("div.fg-mw", [...x.word].map((ch) => h("div", { "data-wa": "tile-sm" }, ch)))));
    ph._board.after(list);
    const svg = h("div.fg-paths");
    ph._board.append(svg);
    const draw = (k) => { svg.innerHTML = `<svg>${missed.slice(0, k).map((x, j) => `<polyline points="${x.path.map((i) => ph._pt(i).join(",")).join(" ")}" fill="none" stroke="var(--jz-loss)" stroke-opacity="${j === k - 1 ? 0.9 : 0.35}" stroke-width="${j === k - 1 ? 5 : 3}" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</svg>`; };
    const groups = [...list.children].map((wd) => [...wd.children]);
    return { phone: ph, groups, opts: { juice: "The longest you missed", step: 700,
      onAt: (frac) => draw(Math.round(missed.length * frac)),
      onPlay: (step) => missed.forEach((_, k) => setTimeout(() => draw(k + 1), 500 + k * step)) } };
  }

  /** Live: words go in one by one, each lighting its new tiles; the last lights the board. */
  function playLighting(ph) {
    const { order } = ph._fg;
    let n = ph._fg.found;
    const step = () => {
      if (n >= order.length) {
        ph._tiles.forEach((el, i) => setTimeout(() => { el.classList.remove("lit-flash"); void el.offsetWidth; el.classList.add("lit-flash"); }, (i % 7) * 40 + Math.floor(i / 7) * 40));
        ph.querySelector(".fig").classList.add("gold");
        ph.querySelector(".ph-stage").append(h("div.juice", `Board lit +${BONUS}`));
        return;
      }
      const w = order[n++];
      w.path.forEach((i, k) => setTimeout(() => { const el = ph._tiles[i]; if (el.classList.contains("unlit")) { el.classList.remove("unlit"); el.classList.add("lit", "lit-flash"); } }, k * 70));
      setTimeout(() => {
        ph.querySelector(".fig .v").textContent = ph._tiles.filter((el) => !el.classList.contains("unlit")).length;
        const chips = ph.querySelectorAll(".chip b");
        chips[0].textContent = n;
        chips[1].textContent = order.slice(0, n).reduce((s, x) => s + value(x), 0);
        step();
      }, w.path.length * 70 + 380);
    };
    setTimeout(step, 800);
  }

  window.G2 = window.G2 || {};
  window.G2.forage = {
    page: () => ({
      crumb: "Forage, round 2",
      title: "Forage, round 2",
      lede: "Today’s board, upgraded. Unlit tiles are today’s cream tile, dimmed (still warm, never grey or greyed out); a tile lights to full cream with a soft glow the first time it is used. Letter values sit small on each tile; the big figure is tiles lit; today’s gold tile stays. Easy and Normal are today’s 6 × 6. Hard and Expert add one row.",
      notes: [
        "<b>Which size:</b> I used <b>6 wide × 7 tall</b> (one row added) for Hard and Expert: tiles stay 57 px on 390 and 54 px on 375, and the board grows down into the space. The 7 × 7 is shown below for comparison (tiles 47 px on 375); its seventh column would make every tile smaller.",
        "<b>The taller boards are real:</b> the Expert deal (seed 41) plus a new row, the new letters chosen by a seeded search on the real everyday word list so that <b>every tile is in at least one real 7+ letter word</b> (6 × 7: 77 words, 42 of 42 tiles; 7 × 7: 123 words, 49 of 49). Two old letters changed in the 6 × 7 (today’s board has 3 tiles in no 7+ word). Built by <code>tools/forage-rows.ts</code>.",
        "<b>New stamp:</b> letter values, the lit-board bonus and the taller boards change the score and the deal: a new <code>wordHuntRev</code>, and a deal that proves every tile usable.",
      ],
      sections: [
        { title: "Today beside round 2", text: "Mid-play: part of the board lit, a word being traced (sapphire). Under each frame: tile size and the space above and below the board.", rows: K.compareRows("forage", "wordhunt", mid) },
        {
          title: "Part-lit and fully lit",
          rows: [
            { title: "Normal, 390 × 844", cols: [
              { id: "forage-partlit-390x844", cap: "Part-lit", w: 390, h: 844, make: () => board("normal", 390, 844, { found: 4 }) },
              { id: "forage-fulllit-390x844", cap: "Fully lit, the bonus", w: 390, h: 844, make: () => board("normal", 390, 844, {}) },
            ] },
            { title: "Expert (6 × 7), 375 × 667", cols: [
              { id: "forage-partlit-375x667", cap: "Part-lit", w: 375, h: 667, make: () => board("expert", 375, 667, { found: 5 }) },
              { id: "forage-fulllit-375x667", cap: "Fully lit, the bonus", w: 375, h: 667, make: () => board("expert", 375, 667, {}) },
            ] },
          ],
        },
        {
          title: "6 × 7 or 7 × 7",
          text: "The same Expert moment on both shapes.",
          rows: [
            { title: "375 × 667", cols: [
              { id: "forage-tall-375x667", cap: "6 × 7 (my pick)", w: 375, h: 667, make: () => mid("expert", 375, 667) },
              { id: "forage-square-375x667", cap: "7 × 7", w: 375, h: 667, make: () => board("expert", 375, 667, { shape: "square", found: 6, trace: true }), metaFrom: (p) => p._meta },
            ] },
            { title: "390 × 844", cols: [
              { id: "forage-tall-390x844", cap: "6 × 7 (my pick)", w: 390, h: 844, make: () => mid("expert", 390, 844) },
              { id: "forage-square-390x844", cap: "7 × 7", w: 390, h: 844, make: () => board("expert", 390, 844, { shape: "square", found: 6, trace: true }), metaFrom: (p) => p._meta },
            ] },
          ],
        },
        {
          title: "Lighting it (live)",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [{ cols: [{ cap: "Normal, live", w: 390, h: 844, make: () => board("normal", 390, 844, { found: 2 }), after: playLighting }] }],
        },
        ...K.finishSections("forage", finish, "A win lights the board word by word: each word’s new tiles go from dimmed to lit, and the last one lights it all and pays the bonus. A loss drops the longest words you missed in under the board, each traced on the board in the loss colour as it lands."),
      ],
    }),
  };
})();
