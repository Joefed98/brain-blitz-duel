/* Slider (mockups only): rows as cryptex drums you roll; each clicks gold when it reads a word; par big. */
(function () {
  const { h } = K;
  const B = window.BOARDS.wordslide;
  const N = (p) => p.size || Math.round(Math.sqrt(p.grid.length));

  /** Rows as strings: the first `solved` rows read their words, the rest are the dealt scramble's rows. */
  function rows(p, solved) {
    const n = N(p);
    return [...Array(n)].map((_, r) => (r < solved ? p.words[r] : p.grid.slice(r * n, r * n + n).join("")));
  }

  function board(level, w, hh, st) {
    const p = B[level];
    const n = N(p);
    const R = st.rows || rows(p, st.solved);
    const isWord = (s) => p.words.includes(s);
    const ph = K.phone({
      w, h: hh, game: "slider", name: "Slider", level, timer: 0.62,
      figure: { v: st.moves, lab: "moves", cls: st.moves > p.par ? "warn" : "" },
      side: [h("div.par", h("span.lab", "par"), h("span.v", p.par))],
      ctrlH: 52,
      ctrl: h("div.sl-btns", h("div.wbtn.navy", "Undo"), h("div.wbtn.navy", "Reset")),
      stage: (sw, sh, P) => {
        const cap = 12, gh = 14;
        const c = Math.min(58, Math.floor((sw - 2 * cap - 2 * gh - (n - 1) * 3) / n), Math.floor((sh - (n - 1) * 10) / n - 14));
        const box = h("div.sl-board", { style: { "--c": c + "px", "--cap": cap + "px", "--gh": gh + "px", "--rg": Math.max(8, Math.min(14, Math.floor(c / 4))) + "px" } });
        P._drums = R.map((s) => {
          const word = isWord(s);
          const face = h("div.face", [...s].map((ch) => h("div", { "data-wa": "tile", "data-t": word ? "gold" : null }, ch)));
          const d = h("div.drum" + (word ? ".word" : ""), face, h("div.gh.l", { "data-wa": "tile", "data-t": word ? "gold" : null }, s[s.length - 1]), h("div.gh.r", { "data-wa": "tile", "data-t": word ? "gold" : null }, s[0]));
          d._s = s;
          box.append(d);
          return d;
        });
        P._meta = { text: `tile ${c} px, ${n} × ${n}`, bad: c < K.MIN_CELL };
        return box;
      },
    });
    ph._sl = { p, n };
    return ph;
  }

  const mid = (level, w, hh) => {
    const p = B[level];
    return board(level, w, hh, { solved: Math.floor(N(p) / 2), moves: Math.max(1, p.par - 2) });
  };

  /** Roll a drum by one: the face slides a tile's width, the end letter turns round to the other side. */
  function roll(ph, r, dir, then) {
    const d = ph._drums[r];
    const face = d.querySelector(".face");
    const tiles = [...face.children];
    const c = tiles[0].getBoundingClientRect().width / (ph.getBoundingClientRect().width / parseFloat(ph.style.width)) + 3;
    const anim = face.animate([{ transform: "none" }, { transform: `translateX(${dir * c}px)` }], { duration: 260, easing: "cubic-bezier(.3,.7,.3,1)" });
    anim.onfinish = () => {
      const s = d._s;
      const ns = dir > 0 ? s[s.length - 1] + s.slice(0, -1) : s.slice(1) + s[0];
      d._s = ns;
      tiles.forEach((t, i) => (t.textContent = ns[i]));
      d.querySelector(".gh.l").textContent = ns[ns.length - 1];
      d.querySelector(".gh.r").textContent = ns[0];
      const fig = ph.querySelector(".fig .v"); fig.textContent = +fig.textContent + 1;
      if (ph._sl.p.words.includes(ns)) {
        d.classList.add("word", "click");
        d.querySelectorAll("[data-wa]").forEach((t) => (t.dataset.t = "gold"));
        ph.querySelector(".ph-stage").querySelector(".juice")?.remove();
        ph.querySelector(".ph-stage").append(h("div.juice", ns));
      }
      then && then();
    };
  }

  /** A demo row: the row's word rotated two to the left, so two rolls right make it click. */
  function demo(level, w, hh) {
    const p = B[level];
    const n = N(p);
    const R = rows(p, Math.floor(n / 2));
    const k = Math.floor(n / 2);
    const target = p.words[k];
    R[k] = target.slice(2) + target.slice(0, 2);
    const ph = board(level, w, hh, { rows: R, moves: Math.max(1, p.par - 2) });
    ph._demoRow = k;
    return ph;
  }

  function finish(mode, w, hh) {
    const p = B.normal;
    const n = N(p);
    if (mode === "win") {
      const ph = board("normal", w, hh, { rows: p.words.slice(0, n), moves: p.par });
      ph._drums.forEach((d) => { d.classList.remove("word"); d.querySelectorAll("[data-wa]").forEach((t) => t.removeAttribute("data-t")); });
      return { phone: ph, groups: ph._drums.map((d) => [d, ...d.querySelectorAll("[data-wa]")]).map((g) => { g[0].dataset.wa = ""; return g; }), opts: { juice: `Solved on par, ${p.par} moves` } };
    }
    const ph = board("normal", w, hh, { solved: 2, moves: p.par + 5 });
    const groups = ph._drums.slice(2).map((d, i) => [...d.querySelectorAll(".face [data-wa]")].map((t, k) => { t.textContent = p.words[i + 2][k]; t.dataset.t = "dim"; return t; }));
    return { phone: ph, groups, opts: { juice: "The words left" } };
  }

  function page() {
    return {
      crumb: "Slider",
      title: "Slider",
      lede: "Every row is a cryptex drum: a dark cylinder held in brass rings, lit from the front, the next letters round it turning away at each end. Roll a drum and the face slides while the end letter comes round; the moment it reads a word it clicks gold, rings and all. Moves are the big figure and par sits beside it at the same size. Columns still drag up and down as today. Real deals.",
      notes: ["Display only: no stamp. The drums are drawn in code (the brass is metal, so a gradient is allowed); the tiles are today’s rendered pieces."],
      sections: [
        { title: "Today beside the new layout", text: "Mid-play: the top rows reading words.", rows: K.compareRows("slider", "wordslide", mid) },
        {
          title: "Rolling a drum (live)",
          text: "The middle drum is two letters off its word; two rolls and it clicks gold.",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [{ cols: [
            { id: "slider-roll-normal-390x844", cap: "Normal, live", w: 390, h: 844, wait: 2600, make: () => demo("normal", 390, 844), after: (ph) => setTimeout(() => roll(ph, ph._demoRow, 1, () => setTimeout(() => roll(ph, ph._demoRow, 1), 500)), 900) },
            { id: "slider-roll-expert-375x667", cap: "Expert, live", w: 375, h: 667, wait: 2600, make: () => demo("expert", 375, 667), after: (ph) => setTimeout(() => roll(ph, ph._demoRow, 1, () => setTimeout(() => roll(ph, ph._demoRow, 1), 500)), 900) },
          ] }],
        },
      ],
      footer: '<a href="finish-slider.html">The finish: win and loss</a>',
    };
  }
  window.G = window.G || {};
  window.G.slider = { B, board, mid, finish, page, demo, roll };
})();
