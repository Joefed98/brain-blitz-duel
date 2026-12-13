/* Slider, round 2 (mockups only): round 1 kept; the finish as moments on the drums. */
(function () {
  const S = G.slider;
  /** A drum lights gold (its brass rings and all); a tile lights gold. */
  const light = (el, now) => { if (el.classList.contains("drum")) el.classList.add("word"); else el.dataset.t = "gold"; if (now) el.classList.add("won-now"); };
  const finish = (mode, w, hh) => { const r = S.finish(mode, w, hh); if (mode === "win") r.opts.light = light; return r; };
  window.G2 = window.G2 || {};
  window.G2.slider = {
    page: () => {
      const r1 = S.page();
      return {
        crumb: "Slider, round 2",
        title: "Slider, round 2",
        lede: "Kept as round 1: every row a cryptex drum, clicking gold when it reads a word, moves big with par beside it. New in round 2: the finish as moments on the drums, and the board’s place checked against the shared layout.",
        notes: r1.notes,
        sections: [
          { title: "Today beside round 2", text: "Mid-play: the top rows reading words. Under each frame: the space above and below the drums.", rows: K.compareRows("slider", "wordslide", S.mid) },
          r1.sections[1],
          ...K.finishSections("slider", finish, "A win clicks each drum gold in turn, top to bottom. A loss drops the right letters onto the drums you didn’t finish, word by word."),
        ],
      };
    },
  };
})();
