/* Nucleus: Charge, round 2 (mockups only). */
(function () {
  const { h } = K;
  const N = G.nucleus;
  /** A word as a row of small tiles. */
  const row = (wd) => h("div.nc-w", [...wd].map((ch) => h("div", { "data-wa": "tile-sm" }, ch)));
  /**
   * Win: the words found light gold one by one in a short list under the ring, each lighting its letters on the ring
   * as it goes, and the core flares at the end. Loss: the best words you missed drop into the list, letter by letter.
   */
  function finish(mode, w, hh) {
    const p = N.B.normal;
    const { outer, centre } = N.setup(p);
    const words = mode === "win" ? p.words.filter((x) => x.word.length <= 6).slice(0, 5).map((x) => x.word) : [...p.words].sort((a, b) => b.word.length - a.word.length).slice(0, 4).map((x) => x.word);
    const ph = mode === "win" ? N.board("normal", w, hh, { found: p.words.slice(0, 16).map((x) => x.word), full: true, recharged: true, reserve: 5 * 34 }) : N.board("normal", w, hh, { n: 6, reserve: 4 * 34 });
    const list = h("div.nc-list", words.map(row));
    ph.querySelector(".nc-ring").after(list);
    const discsOf = (wd) => { const used = new Set(); return [...wd].filter((c) => c !== centre).map((c) => { const i = outer.findIndex((o, j) => o === c && !used.has(j)); used.add(i); return ph._discs[i]; }).filter(Boolean); };
    const ring = (k) => { ph._discs.forEach((d) => d.removeAttribute("data-t")); if (k > 0 && k <= words.length) discsOf(words[k - 1]).forEach((d) => (d.dataset.t = "gold")); };
    const groups = [...list.children].map((r) => [...r.children]);
    if (mode === "win")
      return { phone: ph, groups, opts: { step: 650, juice: "16 words, every charge used",
        onAt: (frac) => { const k = Math.ceil(words.length * frac); ring(frac >= 1 ? 0 : k); if (frac >= 1) ph._core.classList.add("flared"); },
        onPlay: (step) => { words.forEach((_, k) => setTimeout(() => ring(k + 1), 500 + k * step)); setTimeout(() => { ring(0); const c = ph._core; c.classList.add("flare"); }, 500 + words.length * step); } } };
    return { phone: ph, groups, opts: { step: 700, juice: "The best you missed" } };
  }
  window.G2 = window.G2 || {};
  window.G2.nucleus = {
    page: () => {
      const r1 = N.page();
      return {
        crumb: "Nucleus, round 2",
        title: "Nucleus: Charge, round 2",
        lede: "Round 1’s Charge kept: three charges a letter shown as dots, a spent letter dark, the centre never running out, the all-letters word recharging everything once, the core that glows and flares. Back from today: the lit ring round the wheel (the turned tray with its lit rim and the fine gold orbit), with each letter’s charge dots just inside it on the tray.",
        notes: r1.notes,
        sections: [
          { title: "Today beside round 2", text: "Mid-play: a few words found, some letters running low or dark. Under each frame: the disc size and the space above and below the wheel.", rows: K.compareRows("nucleus", "wordsmith", (l, w, hh) => N.board(l, w, hh, { n: l === "expert" ? 2 : 4 })) },
          r1.sections[1],
          ...K.finishSections("nucleus", finish, "A win lights the words you found gold one by one in a short list under the ring, each lighting its letters on the ring as it goes, and the core flares at the end. A loss drops the best words you missed into the list, letter by letter."),
        ],
      };
    },
  };
})();
