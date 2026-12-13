/* Interlock (mockups only): a wooden tray right under the grid; each word lights as it completes. */
(function () {
  const { h } = K;
  const B = window.BOARDS.tilegrid;
  const sizeOf = (p) => p.size || Math.round(Math.sqrt(p.solution.length));

  /** The solution's words: runs of two or more letters across and down (cell indices). */
  function words(p) {
    const n = sizeOf(p), S = p.solution, out = [];
    for (const across of [true, false])
      for (let a = 0; a < n; a++) {
        let run = [];
        for (let b = 0; b <= n; b++) {
          const i = across ? a * n + b : b * n + a;
          if (b < n && S[i]) run.push(i);
          else { if (run.length >= 2) out.push(run); run = []; }
        }
      }
    return out.sort((x, y) => Math.min(...x) - Math.min(...y));
  }

  function board(level, w, hh, st) {
    const p = B[level];
    const n = sizeOf(p);
    const W = words(p);
    const placed = new Set(st.placed ?? W.slice(0, Math.ceil(W.length / 2) - (level === "easy" ? 0 : 1)).flat());
    if (st.partial) W[W.length - 1].slice(0, 2).forEach((i) => placed.add(i));
    const done = W.filter((wd) => wd.every((i) => placed.has(i)));
    const doneCells = new Set(done.flat());
    // the tray: the dealt tiles less those on the grid
    const tray = [...p.tray];
    for (const i of placed) { const k = tray.indexOf(p.solution[i]); if (k >= 0) tray.splice(k, 1); }
    const ph = K.phone({
      w, h: hh, game: "interlock", name: "Interlock", level, timer: 0.6,
      figure: { v: done.length, of: W.length, lab: "words" },
      side: [h("span.chip", "Placed ", h("b", placed.size + "/" + p.tray.length))],
      ctrlH: 52,
      ctrl: h("div.il-btns", h("div.wbtn.navy", "Clear"), h("div.wbtn.gold" + (placed.size === p.tray.length ? "" : ".off"), "Done")),
      stage: (sw, sh, P) => {
        const g = n >= 8 ? 3 : 4;
        let c = 60, t, perRow, trayH;
        for (; c > 20; c--) {
          const gw = n * c + (n - 1) * g;
          t = Math.max(36, Math.min(48, c - 2));
          perRow = Math.max(1, Math.floor((gw - 20 + 5) / (t + 5)));
          trayH = Math.max(1, Math.ceil(Math.max(tray.length, 1) / perRow)) * (t + 5) - 5 + 22;
          if (gw <= sw - 4 && n * c + (n - 1) * g + 12 + trayH <= sh) break;
        }
        const gw = n * c + (n - 1) * g;
        const grid = h("div.il-grid", { style: { "--c": c + "px", "--g": g + "px", "--n": n } });
        P._cells = p.solution.map((ch, i) => {
          const on = placed.has(i);
          const el = h("div", { "data-wa": on ? "tile" : "well", "data-t": on && doneCells.has(i) ? "gold" : null }, on ? ch : "");
          grid.append(el);
          return el;
        });
        const trayEl = h("div.il-tray", { style: { width: gw + "px", "--t": t + "px", minHeight: t + 22 + "px" } }, tray.map((ch) => h("div", { "data-wa": "tile" }, ch)));
        P._meta = { text: `cell ${c} px, tray tile ${t} px`, bad: c < K.MIN_CELL };
        P._words = W;
        return h("div.il-wrap", grid, trayEl);
      },
    });
    ph._il = { p, W };
    return ph;
  }

  const mid = (level, w, hh) => board(level, w, hh, { partial: true });

  /** Live: the last tiles of a word land and the word lights, tile by tile. */
  function playComplete(ph) {
    const { p, W } = ph._il;
    const wd = W[W.length - 1];
    const missing = wd.filter((i) => ph._cells[i].dataset.wa === "well");
    const tray = [...ph.querySelectorAll(".il-tray [data-wa]")];
    missing.forEach((i, k) => setTimeout(() => {
      const t = tray.find((el) => el.textContent === p.solution[i] && el.style.visibility !== "hidden");
      if (t) t.style.visibility = "hidden";
      const el = ph._cells[i];
      el.dataset.wa = "tile"; el.textContent = p.solution[i]; el.classList.add("lit-pop");
    }, 900 + k * 450));
    const t0 = 900 + missing.length * 450 + 200;
    wd.forEach((i, k) => setTimeout(() => { ph._cells[i].dataset.t = "gold"; ph._cells[i].classList.remove("lit-pop"); void ph._cells[i].offsetWidth; ph._cells[i].classList.add("lit-pop"); }, t0 + k * 80));
    setTimeout(() => { const f = ph.querySelector(".fig .v"); f.textContent = +f.textContent + 1; ph.querySelector(".ph-stage").append(h("div.juice", p.solution.length ? wd.map((i) => p.solution[i]).join("") : "")); }, t0 + wd.length * 80 + 200);
  }

  function finish(mode, w, hh) {
    const p = B.normal;
    const W = words(p);
    if (mode === "win") {
      const ph = board("normal", w, hh, { placed: W.flat() });
      ph._cells.forEach((el) => el.removeAttribute("data-t"));
      ph.querySelector(".fig .v").textContent = 0;
      return { phone: ph, groups: W.map((wd) => wd.map((i) => ph._cells[i])), opts: { juice: "Every word, every tile", figEnd: W.length } };
    }
    const ph = board("normal", w, hh, { placed: W.slice(0, 2).flat() });
    const groups = W.slice(2).map((wd) => wd.filter((i) => ph._cells[i].dataset.wa === "well").map((i) => { const el = ph._cells[i]; el.textContent = p.solution[i]; return el; })).filter((g) => g.length);
    return { phone: ph, groups, opts: { juice: "The words left to build" } };
  }

  function page() {
    return {
      crumb: "Interlock",
      title: "Interlock",
      lede: "The tiles sit in a wooden tray right under the grid, the same width, so the eye and thumb never travel far. Each word lights gold the moment its last tile lands. The figure is words built of the board’s total. Real deals.",
      notes: ["Display only: no stamp. The tray is drawn in code (oiled oak); a Blender render to match the other pieces would be the finished art."],
      sections: [
        { title: "Today beside the new layout", text: "Mid-play: about half the words built, one part-built.", rows: K.compareRows("interlock", "tilegrid", mid) },
        {
          title: "A word completing (live)",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [{ cols: [
            { id: "interlock-complete-normal-390x844", cap: "Normal, live", w: 390, h: 844, wait: 3600, make: () => board("normal", 390, 844, { partial: true }), after: playComplete },
            { id: "interlock-complete-expert-375x667", cap: "Expert, live", w: 375, h: 667, wait: 3600, make: () => board("expert", 375, 667, { partial: true }), after: playComplete },
          ] }],
        },
      ],
      footer: '<a href="finish-interlock.html">The finish: win and loss</a>',
    };
  }
  window.G = window.G || {};
  window.G.interlock = { B, board, mid, finish, page };
})();
