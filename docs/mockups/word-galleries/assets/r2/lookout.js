/* Lookout, round 2 (mockups only): round 1 kept; the finish as moments on the board. */
(function () {
  const L = G.lookout;
  /**
   * Win: the board's words light gold one by one, each with its loop. Loss: the loops of the words you missed drop
   * onto the board one by one, in the loss colour.
   */
  function finish(mode, w, hh) {
    const r = L.finish(mode, w, hh);
    const ph = r.phone;
    const p = L.B.normal;
    if (mode === "win") {
      const loops = p.placements.map((x) => ph._loops[x.word]);
      r.opts.onAt = (frac) => { const k = frac >= 1 ? loops.length : Math.ceil(loops.length * frac); loops.forEach((l, i) => l.classList.toggle("pale", i >= k)); };
      r.opts.onPlay = (step) => loops.forEach((l, i) => setTimeout(() => l.classList.remove("pale"), 500 + i * step));
      r.opts.step = 520;
      return r;
    }
    r.groups.forEach((g) => g.forEach((l) => l.classList.add("lost")));
    r.opts.step = 700;
    return r;
  }
  window.G2 = window.G2 || {};
  window.G2.lookout = {
    page: () => {
      const r1 = L.page();
      return {
        crumb: "Lookout, round 2",
        title: "Lookout, round 2",
        lede: "Kept as round 1: gold capsule loops on found words, the bonus line spelled by the leftover letters once every theme word is found, and Expert with no letter-count chips. New in round 2: the finish as moments on the board, and the board’s place checked against the shared layout.",
        notes: r1.notes,
        sections: [
          { title: "Today beside round 2", text: "Mid-play: half the theme words found. Expert has no letter-count chips. Under each frame: the space above and below the board.", rows: K.compareRows("lookout", "wordsearch", L.mid) },
          r1.sections[1],
          ...K.finishSections("lookout", finish, "A win lights the theme words gold one by one, each with its loop. A loss drops the loops of the words you missed onto the board one by one, in the loss colour."),
        ],
      };
    },
  };
})();
