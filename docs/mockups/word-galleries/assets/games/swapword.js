/* Swapword (mockups only): tiles with depth, a swap as a real exchange, the swap counter turning red near the limit. */
(function () {
  const { h } = K;
  const B = window.BOARDS.swapword;

  /** The board's cells (grid indices, reading order) and its word slots. */
  function lattice(p) {
    if (p.lattice) return { cols: p.lattice.cols, rows: p.lattice.rows, cells: p.lattice.cells, slots: p.lattice.slots };
    // Round 2: today's figure eight (SW_NORMAL_LATTICE in src/lib/duel/swapword.ts), the shape every Easy and Normal deal is on.
    if (window.R2) return {
      cols: 6, rows: 6,
      cells: [0, 1, 2, 3, 6, 9, 12, 15, 17, 18, 19, 20, 21, 22, 23, 27, 29, 32, 33, 34, 35],
      slots: [{ row: 0, col: 0, across: true, len: 4 }, { row: 3, col: 0, across: true, len: 6 }, { row: 5, col: 2, across: true, len: 4 }, { row: 0, col: 0, across: false, len: 4 }, { row: 0, col: 3, across: false, len: 6 }, { row: 2, col: 5, across: false, len: 4 }],
    };
    const cells = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (r % 2 === 0 || c % 2 === 0) cells.push(r * 5 + c);
    const slots = [0, 2, 4].flatMap((k) => [{ row: k, col: 0, across: true, len: 5 }, { row: 0, col: k, across: false, len: 5 }]);
    return { cols: 5, rows: 5, cells, slots };
  }
  /** Each slot's positions in the letters string. */
  function slotIdx(L) {
    const at = new Map(L.cells.map((g, i) => [g, i]));
    return L.slots.map((s) => [...Array(s.len)].map((_, k) => at.get((s.row + (s.across ? 0 : k)) * L.cols + s.col + (s.across ? k : 0))));
  }
  /** Gold in place; teal if the letter is wanted elsewhere in one of its words; grey otherwise. */
  function colours(cur, sol, SI) {
    const t = [...cur].map((ch, i) => (ch === sol[i] ? "gold" : "grey"));
    for (const idx of SI) {
      const need = {};
      for (const i of idx) if (cur[i] !== sol[i]) need[sol[i]] = (need[sol[i]] || 0) + 1;
      for (const i of idx) if (t[i] !== "gold" && need[cur[i]]) { need[cur[i]]--; t[i] = "teal"; }
    }
    return t;
  }
  /** A run of correct swaps (each puts one tile home) for a mid-play board. */
  function swaps(start, sol, n) {
    const a = [...start];
    const done = [];
    for (let k = 0; k < n; k++) {
      const i = a.findIndex((ch, j) => ch !== sol[j]);
      if (i < 0) break;
      let j = a.findIndex((ch, q) => q !== i && ch === sol[i] && a[q] !== sol[q] && a[i] === sol[q]);
      if (j < 0) j = a.findIndex((ch, q) => q !== i && ch === sol[i] && a[q] !== sol[q]);
      [a[i], a[j]] = [a[j], a[i]];
      done.push([i, j]);
    }
    return { letters: a.join(""), done };
  }

  function board(level, w, hh, st) {
    const p = B[level];
    const L = lattice(p);
    const SI = slotIdx(L);
    const cur = st.letters ?? swaps(p.start, p.solution, st.made).letters;
    const used = st.used ?? st.made;
    const left = p.maxSwaps - used;
    const t = st.allNeutral ? [...cur].map(() => null) : colours(cur, p.solution, SI);
    const real = colours(cur, p.solution, SI);
    const counts = { gold: real.filter((x) => x === "gold").length, teal: real.filter((x) => x === "teal").length, grey: real.filter((x) => x === "grey").length };
    const ph = K.phone({
      w, h: hh, game: "swapword", name: "Swapword", level, timer: 0.58,
      figure: { v: used, of: p.maxSwaps, lab: "swaps", cls: left <= 3 ? "red" : left <= 6 ? "warn" : "" },
      side: [h("div.par", h("span.lab", "par"), h("span.v", p.minSwaps))],
      ctrlH: 26,
      ctrl: h("div.legend", h("span", h("i", { style: { background: "var(--jz-gold)" } }), counts.gold, " in place"), h("span", h("i", { style: { background: "var(--jz-win)" } }), counts.teal, " elsewhere"), h("span", h("i", { style: { background: "var(--jz-text-3)" } }), counts.grey, " neither")),
      stage: (sw, sh, P) => {
        const gap = window.R2 ? (L.cols >= 7 ? 5 : 6) : L.cols >= 7 ? 5 : 8;
        const f = window.R2 ? K.fitCell(L.cols, L.rows, sw, sh - 12, gap, 76) : K.fitCell(L.cols, L.rows, sw - 8, sh - 12, gap, 64);
        const box = h("div.sw-board", { style: { width: f.w + "px", height: f.h + 5 + "px", "--c": f.cell + "px" } });
        P._tiles = L.cells.map((g, i) => {
          const el = h("div", { "data-wa": "tile", "data-t": t[i], "data-i": i, style: { left: (g % L.cols) * (f.cell + gap) + "px", top: Math.floor(g / L.cols) * (f.cell + gap) + "px" } }, cur[i]);
          box.append(el);
          return el;
        });
        P._slots = SI;
        P._meta = { text: `tile ${f.cell} px, ${L.cols} × ${L.rows}`, bad: !f.ok };
        return box;
      },
    });
    ph._sw = { p, L, SI, cur };
    // Round 2: the legend sits right under the board, as today, and the pair is centred together.
    if (window.R2) { const lg = ph.querySelector(".legend"); const ctrl = lg.parentNode; ph.querySelector(".ph-stage").insertBefore(lg, ph.querySelector(".ph-stage .juice")); lg.style.marginTop = "14px"; ctrl.style.height = "16px"; }
    return ph;
  }

  const mid = (level, w, hh) => board(level, w, hh, { made: Math.round(B[level].minSwaps * 0.45) });

  /** The swap as a real exchange: one tile lifts and arcs over, the other ducks under; then both settle. */
  function exchange(ph, i, j, opts = {}) {
    const A = ph._tiles[i], Bt = ph._tiles[j];
    const ax = parseFloat(A.style.left), ay = parseFloat(A.style.top), bx = parseFloat(Bt.style.left), by = parseFloat(Bt.style.top);
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 26, ny = (dx / len) * 26; // the arc's bulge, sideways to the path
    A.classList.add("lifted");
    const dur = opts.dur ?? 620;
    const a1 = A.animate([{ transform: "none" }, { transform: `translate(${dx / 2 + nx}px, ${dy / 2 + ny - 10}px) scale(1.16)`, filter: "brightness(1.06)" }, { transform: `translate(${dx}px, ${dy}px)` }], { duration: dur, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" });
    const a2 = Bt.animate([{ transform: "none" }, { transform: `translate(${-dx / 2 - nx}px, ${-dy / 2 - ny}px) scale(0.88)`, filter: "brightness(.82)" }, { transform: `translate(${-dx}px, ${-dy}px)` }], { duration: dur, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" });
    if (opts.still != null) { a1.pause(); a2.pause(); a1.currentTime = a2.currentTime = dur * opts.still; return; }
    a1.onfinish = () => {
      const { p, SI } = ph._sw;
      const cur = [...ph._sw.cur];
      [cur[i], cur[j]] = [cur[j], cur[i]];
      ph._sw.cur = cur.join("");
      const t = colours(ph._sw.cur, p.solution, SI);
      ph._tiles.forEach((el, k) => { el.textContent = cur[k]; el.dataset.t = t[k]; });
      a1.cancel(); a2.cancel(); A.classList.remove("lifted");
      const fig = ph.querySelector(".fig .v");
      fig.textContent = +fig.textContent + 1;
      if (opts.done) opts.done();
    };
  }

  /** The next good swap from a board's letters. */
  function nextSwap(ph) {
    const { p, cur } = ph._sw;
    const n = swaps(cur, p.solution, 1).done[0];
    return n;
  }

  function finish(mode, w, hh) {
    const p = B.normal;
    if (mode === "win") {
      const ph = board("normal", w, hh, { letters: p.solution, used: p.minSwaps + 3, allNeutral: true });
      return { phone: ph, groups: ph._slots.map((idx) => idx.map((i) => ph._tiles[i])), opts: { juice: `Solved in ${p.minSwaps + 3}, par ${p.minSwaps}` } };
    }
    const ph = board("normal", w, hh, { made: 8, used: p.maxSwaps });
    const groups = ph._slots.map((idx) => idx.filter((i) => ph._sw.cur[i] !== p.solution[i]).map((i) => { const el = ph._tiles[i]; el.textContent = p.solution[i]; el.dataset.t = "dim"; return el; })).filter((g) => g.length);
    return { phone: ph, groups, opts: { juice: "Out of swaps" } };
  }

  function page() {
    const demo = (level, w, hh, still) => ({
      id: `swapword-swap${still ? "-still" : ""}-${level}-${w}x${hh}`, wait: still ? 0 : 1500, cap: still ? "Mid-swap" : "Swapping (live)", w, h: hh,
      make: () => mid(level, w, hh),
      after: (ph) => {
        if (still) { const [i, j] = nextSwap(ph); exchange(ph, i, j, { still: 0.5 }); return; }
        const loop = () => { const n = nextSwap(ph); if (!n) return; exchange(ph, n[0], n[1], { done: () => setTimeout(loop, 700) }); };
        setTimeout(loop, 900);
      },
    });
    return {
      crumb: "Swapword",
      title: "Swapword",
      lede: "Tiles stand up off the board on a ledge in their own colour. A swap is a real exchange: the tile you drag lifts and arcs over while the other ducks under, and both settle. The big figure is swaps used of the limit, orange with 6 left and red with 3; par sits beside it. Real deals.",
      notes: ["Display only: no stamp. The counter shows swaps used (today shows swaps left); used against par reads as a score, which is the point of par."],
      sections: [
        { title: "Today beside the new layout", text: "Mid-play: about half of par’s swaps made.", rows: K.compareRows("swapword", "swapword", mid) },
        {
          title: "The swap",
          text: "Live on the left (it keeps swapping until solved); the still on the right is half way through one exchange.",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [{ title: "Normal, 390 × 844", cols: [demo("normal", 390, 844, false), demo("normal", 390, 844, true)] }, { title: "Expert, 375 × 667", cols: [demo("expert", 375, 667, false), demo("expert", 375, 667, true)] }],
        },
        {
          title: "Near the limit",
          rows: [{ title: "Expert, 375 × 667 and 390 × 844", cols: [
            { id: "swapword-limit-warn-375x667", cap: "6 left: orange", w: 375, h: 667, make: () => board("expert", 375, 667, { made: 12, used: B.expert.maxSwaps - 6 }) },
            { id: "swapword-limit-red-390x844", cap: "2 left: red", w: 390, h: 844, make: () => board("expert", 390, 844, { made: 15, used: B.expert.maxSwaps - 2 }) },
          ] }],
        },
      ],
      footer: '<a href="finish-swapword.html">The finish: win and loss</a>',
    };
  }
  window.G = window.G || {};
  window.G.swapword = { B, board, mid, finish, page, exchange, nextSwap };
})();
