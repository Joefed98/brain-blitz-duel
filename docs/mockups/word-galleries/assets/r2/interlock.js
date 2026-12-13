/* Interlock, round 2 (mockups only). */
(function () {
  const I = G.interlock;
  /**
   * Win: the finished grid, every tile placed; the empty squares fade back and the words light gold one by one. Loss:
   * the grid as it stood; the empty squares fade back and the letters of the words left to build drop into place.
   */
  function finish(mode, w, hh) {
    const level = "expert";
    const p = I.B[level];
    const n = p.size;
    const W = [];
    const S = p.solution;
    for (const across of [true, false])
      for (let a = 0; a < n; a++) {
        let run = [];
        for (let b = 0; b <= n; b++) {
          const i = across ? a * n + b : b * n + a;
          if (b < n && S[i]) run.push(i);
          else { if (run.length >= 2) W.push(run); run = []; }
        }
      }
    W.sort((x, y) => Math.min(...x) - Math.min(...y));
    if (mode === "win") {
      const ph = I.board(level, w, hh, { placed: W.flat() });
      ph._cells.forEach((el) => el.removeAttribute("data-t"));
      ph.querySelector(".il-grid").classList.add("done");
      ph.querySelector(".fig .v").textContent = 0;
      ph.querySelector(".wbtn.gold").classList.remove("off");
      const fig = ph.querySelector(".fig .v");
      return { phone: ph, groups: W.map((wd) => wd.map((i) => ph._cells[i])), opts: { juice: `Every word, all ${p.tray.length} tiles`, figEnd: W.length, step: 480,
        onAt: (frac) => { fig.textContent = frac >= 1 ? W.length : Math.floor(W.length * frac); } } };
    }
    const ph = I.board(level, w, hh, { placed: W.slice(0, 2).flat() });
    ph.querySelector(".il-grid").classList.add("done");
    const groups = W.slice(2).map((wd) => wd.filter((i) => ph._cells[i].dataset.wa === "well").map((i) => { const el = ph._cells[i]; el.textContent = p.solution[i]; return el; })).filter((g) => g.length);
    return { phone: ph, groups, opts: { juice: "The words left to build", step: 600 } };
  }
  window.G2 = window.G2 || {};
  window.G2.interlock = {
    page: () => {
      const r1 = I.page();
      return {
        crumb: "Interlock, round 2",
        title: "Interlock, round 2",
        lede: "Round 1 kept: the wooden tray right under the grid, each word lighting as it completes. Fixed: the win now shows the finished crossword, every tile placed, with the squares no word uses faded back, and the words light up one by one on it (round 1’s win showed an almost empty grid).",
        notes: r1.notes,
        sections: [
          { title: "Today beside round 2", text: "Mid-play: about half the words built, one part-built. Under each frame: the square size and the space above and below the board.", rows: K.compareRows("interlock", "tilegrid", I.mid) },
          r1.sections[1],
          ...K.finishSections("interlock", finish, "Expert’s board (23 tiles). A win: the finished grid, the empty squares faded back, the words lighting gold one by one. A loss: the grid as it stood, and the letters of the words left to build drop into place."),
        ],
      };
    },
  };
})();
