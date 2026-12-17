/* Roundabout, round 2 (mockups only): round 1 kept; the grown wheel shown step by step. */
(function () {
  const { h } = K;
  const R = G.roundabout;
  const B = R.B;
  const wordOf = (level) => B[level].words[R.pick(level)];

  /** One step of a word: 1 touched, 2 tracing, 3 letters flying in, 4 the wheel docking again. */
  function step(level, w, hh, k) {
    const word = wordOf(level);
    if (k === 1) { const ph = R.spelling(level, w, hh, word, 0); ph._spell.grown.classList.add("touched"); return ph; }
    if (k === 2) return R.spelling(level, w, hh, word, Math.ceil(word.length / 2));
    if (k === 3) return R.spelling(level, w, hh, word);
    const ph = R.spelling(level, w, hh, word, 0);
    const p = B[level];
    const s = p.slots[R.pick(level)];
    const { box } = ph._cw;
    [...word].forEach((ch, i) => { const el = box.querySelector(`[data-r="${s.row + (s.across ? 0 : i)}"][data-c="${s.col + (s.across ? i : 0)}"]`); el.dataset.t = "gold"; el.textContent = ch; });
    ph._spell.grown.classList.add("docking");
    ph.querySelector(".fig .v").textContent = +ph.querySelector(".fig .v").textContent + 1;
    return ph;
  }
  const CAPS = ["Touched: the wheel grows", "Tracing a word", "Letters flying in", "Docking again"];
  const stepRows = () => K.SIZES.flatMap(([w, hh]) => ["normal", "expert"].map((level) => ({
    title: `${K.LEVEL_NAME[level]}, ${w} × ${hh}`,
    cols: [1, 2, 3, 4].map((k) => ({
      id: `roundabout-wheel-${k}-${level}-${w}x${hh}`, cap: CAPS[k - 1], w, h: hh,
      make: () => step(level, w, hh, k),
      after: k === 3 ? (ph) => R.flyInto(ph, R.pick(level), true) : null,
    })),
  })));

  window.G2 = window.G2 || {};
  window.G2.roundabout = {
    page: () => ({
      crumb: "Roundabout, round 2",
      title: "Roundabout, round 2",
      lede: "Round 1 kept: the grid takes the space and the wheel docks as a small puck while you read. New: the grown wheel step by step: touched, a word being traced, its letters flying into their squares, and the wheel docking again.",
      notes: [
        "<b>Expert at 375 × 667 only just clears 36 px</b> (10 wide, 1 px between squares, the board to 3 px from each edge): the Expert bank should stay at 10 columns or fewer (a bank rule; a new <code>wheelRev</code> if changed).",
        "<b>Wide boards are turned on their side</b> (Normal’s 11 × 9 is drawn 9 wide; across words read down). Display only: slots, answers and grading are unchanged, so no stamp.",
      ],
      sections: [
        { title: "Today beside round 2", text: "Reading: the wheel docked. Under each frame: the square size and the space above and below the board.", rows: K.compareRows("roundabout", "letterwheel", R.docked) },
        { title: "The grown wheel, step by step", text: "Touch the puck and the wheel grows under your thumb over a soft shade on the lower grid; the word builds above it as you trace; lift and the letters fly into their squares; then the wheel docks again and the word is in gold.", rows: stepRows() },
        {
          title: "Watch it",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [{ cols: [
            { cap: "Normal, live", w: 390, h: 844, make: () => R.spelling("normal", 390, 844, wordOf("normal")), after: (ph) => setTimeout(() => R.flyInto(ph, R.pick("normal"), false), 1400) },
            { cap: "Expert, live", w: 375, h: 667, make: () => R.spelling("expert", 375, 667, wordOf("expert")), after: (ph) => setTimeout(() => R.flyInto(ph, R.pick("expert"), false), 1400) },
          ] }],
        },
        ...K.finishSections("roundabout", R.finish, "A win lights every word gold one by one. A loss drops the letters of the words you missed into their squares, word by word."),
      ],
    }),
  };
})();
