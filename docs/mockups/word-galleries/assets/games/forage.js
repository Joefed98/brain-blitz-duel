/* Forage (mockups only): letter values on every tile; each tile lights the first time it is used; a fully lit board pays a bonus. */
(function () {
  const { h } = K;
  const B = window.BOARDS.wordhunt;
  const BONUS = 20;

  /** Words in an order that lights the board: the first n words for a part-lit board; a greedy cover for a full one. */
  function plan(p) {
    const lit = new Set();
    const order = [];
    const pool = [...p.words].filter((w) => w.word.length <= 7);
    while (lit.size < 36 && pool.length) {
      pool.sort((a, b) => b.path.filter((i) => !lit.has(i)).length - a.path.filter((i) => !lit.has(i)).length);
      const w = pool.shift();
      if (!w.path.some((i) => !lit.has(i))) break;
      w.path.forEach((i) => lit.add(i));
      order.push(w);
    }
    return order;
  }
  const value = (w) => [...w.word].reduce((s, ch) => s + (K.VALUE[ch] || 1), 0);

  function board(level, w, hh, st) {
    const p = B[level];
    const order = plan(p);
    const found = order.slice(0, st.found ?? order.length);
    const lit = new Set(found.flatMap((x) => x.path));
    const full = lit.size === 36;
    const pts = found.reduce((s, x) => s + value(x), 0) + (full ? BONUS : 0);
    const trace = st.trace ? p.words.find((x) => x.word.length === 5 && x.path.some((i) => !lit.has(i))) : null;
    const ph = K.phone({
      w, h: hh, game: "forage", name: "Forage", level, timer: full ? 0.3 : 0.6,
      figure: { v: lit.size, of: 36, lab: "lit", cls: full ? "gold" : "" },
      side: [h("span.chip", "Words ", h("b", found.length)), h("span.chip.gold", "Points ", h("b", pts))],
      juice: full && st.juice !== false ? `Board lit +${BONUS}` : null,
      ctrlH: 52,
      ctrl: h("div.fg-trace", h("div.fg-word", trace ? trace.word : "", trace ? h("small", "+" + value(trace)) : null), h("div.wbtn.gold" + (trace ? "" : ".off"), "Submit")),
      stage: (sw, sh, P) => {
        const g = 6;
        const c = Math.min(58, Math.floor((Math.min(sw, sh) - 5 * g) / 6));
        const box = h("div.fg-board", { style: { "--c": c + "px", "--g": g + "px" } });
        P._tiles = p.grid.map((ch, i) => {
          const gold = i === p.golden;
          const tr = trace && trace.path.includes(i);
          const el = h("div", { "data-wa": "tile", "data-t": gold ? "gold" : tr ? "sapphire" : lit.has(i) ? null : "dim" }, ch, h("span.val", K.VALUE[ch] || 1));
          box.append(el);
          return el;
        });
        if (trace) {
          const pt = (i) => [(i % 6) * (c + g) + c / 2, Math.floor(i / 6) * (c + g) + c / 2];
          box.insertAdjacentHTML("beforeend", `<svg><polyline points="${trace.path.map((i) => pt(i).join(",")).join(" ")}" fill="none" stroke="var(--jz-text)" stroke-opacity=".55" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
        }
        P._order = order;
        P._meta = { text: `tile ${c} px` + (full ? ", all lit" : `, ${lit.size} lit`), bad: c < K.MIN_CELL };
        return box;
      },
    });
    ph._fg = { p, order, lit, found: found.length };
    return ph;
  }

  const mid = (level, w, hh) => board(level, w, hh, { found: Math.max(2, Math.round(plan(B[level]).length * 0.35)), trace: true });

  /** Live: words go in one by one, each lighting its new tiles; the last one lights the board and the bonus runs across it. */
  function playLighting(ph) {
    const { order } = ph._fg;
    let n = ph._fg.found;
    const step = () => {
      if (n >= order.length) {
        ph._tiles.forEach((el, i) => setTimeout(() => { el.classList.remove("lit-flash"); void el.offsetWidth; el.classList.add("lit-flash"); }, (Math.floor(i / 6) + (i % 6)) * 45));
        const fig = ph.querySelector(".fig"); fig.classList.add("gold");
        ph.querySelector(".ph-stage").append(h("div.juice", `Board lit +${BONUS}`));
        return;
      }
      const w = order[n++];
      w.path.forEach((i, k) => setTimeout(() => { const el = ph._tiles[i]; if (el.dataset.t === "dim") { el.removeAttribute("data-t"); el.classList.add("lit-flash"); } }, k * 70));
      setTimeout(() => {
        const lit = ph._tiles.filter((el) => el.dataset.t !== "dim").length;
        ph.querySelector(".fig .v").textContent = lit;
        const chips = ph.querySelectorAll(".chip b");
        chips[0].textContent = n;
        chips[1].textContent = order.slice(0, n).reduce((s, x) => s + value(x), 0) + (lit === 36 ? BONUS : 0);
        step();
      }, w.path.length * 70 + 420);
    };
    setTimeout(step, 800);
  }

  function finish(mode, w, hh) {
    if (mode === "win") {
      const ph = board("normal", w, hh, { juice: false });
      ph._tiles.forEach((el, i) => { if (i !== ph._fg.p.golden) el.dataset.t = "slate"; });
      return { phone: ph, groups: ph._fg.order.map((x) => x.path.map((i) => ph._tiles[i])), opts: { juice: `${ph._fg.order.length} words, board lit`, step: 300 } };
    }
    const ph = board("normal", w, hh, { found: 3 });
    const st = ph.querySelector(".ph-stage");
    const p = ph._fg.p;
    const missed = [...p.words].sort((a, b) => b.word.length - a.word.length).slice(0, 6);
    const chips = h("div.miss-chips", missed.map((x) => h("span.miss-wait", { "data-miss": x.word }, x.word)));
    st.firstChild.after(chips);
    return { phone: ph, groups: [...chips.children].map((c) => [c]), opts: { juice: "The longest you missed" } };
  }

  function page() {
    return {
      crumb: "Forage",
      title: "Forage",
      lede: "Each tile shows its letter’s value small in its corner (rare letters worth more). The board starts dark; a tile lights the first time it is used in a word, and lighting all 36 pays a bonus. The big figure is tiles lit of 36. Today’s golden tile stays. Real deals.",
      notes: [
        "<b>New stamp:</b> letter values and the lit-board bonus change the score, so a new <code>wordHuntRev</code>. The deal will prove every tile is in at least one real word (Joe’s note), so the board can always be lit.",
        "Values here are the classic tile values (E 1 up to Q and Z 10) as a stand-in; the bonus is +20 in the mock.",
        "My pick for the figure is tiles lit, not words: it is the one number that has an end (36). Words and points sit beside it.",
      ],
      sections: [
        { title: "Today beside the new layout", text: "Mid-play: about half the board lit, a word being traced (sapphire).", rows: K.compareRows("forage", "wordhunt", mid) },
        {
          title: "Part-lit and fully lit",
          rows: [
            { title: "390 × 844", cols: [
              { id: "forage-partlit-390x844", cap: "Part-lit", w: 390, h: 844, make: () => board("normal", 390, 844, { found: 4 }) },
              { id: "forage-fulllit-390x844", cap: "Fully lit, the bonus", w: 390, h: 844, make: () => board("normal", 390, 844, {}) },
            ] },
            { title: "375 × 667", cols: [
              { id: "forage-partlit-375x667", cap: "Part-lit", w: 375, h: 667, make: () => board("expert", 375, 667, { found: 6 }) },
              { id: "forage-fulllit-375x667", cap: "Fully lit, the bonus", w: 375, h: 667, make: () => board("expert", 375, 667, {}) },
            ] },
          ],
        },
        {
          title: "Lighting it (live)",
          text: "Words go in one at a time; each lights only its new tiles; the last lights the board and a wave runs across it.",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [{ cols: [{ id: "forage-lighting-390x844", cap: "Live", w: 390, h: 844, wait: 9000, make: () => board("normal", 390, 844, { found: 2 }), after: playLighting }] }],
        },
      ],
      footer: '<a href="finish-forage.html">The finish: win and loss</a>',
    };
  }
  window.G = window.G || {};
  window.G.forage = { B, board, mid, finish, page };
})();
