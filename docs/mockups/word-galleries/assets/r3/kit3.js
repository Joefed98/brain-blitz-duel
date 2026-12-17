/* Word galleries, round 3 (mockups only): today beside round 3, at 390 × 844 (Easy, Normal, Expert) and one at 375 × 667. */
(function () {
  window.R3 = true;
  /** Round 2's comparison rows, cut to Joe's round-3 set and captioned Round 3. */
  K.r3Rows = (all) => {
    const at = (lvl, w) => all.find((r) => r.title === `${K.LEVEL_NAME[lvl]}, ${w} × ${w === 390 ? 844 : 667}`);
    const pick = [at("easy", 390), at("normal", 390), at("expert", 390), at("normal", 375)];
    pick.forEach((r) => (r.cols[1].cap = "Round 3"));
    return pick;
  };
  /** A round-3 page from the game's round-2 page: the comparison first, then everything else as in round 2. */
  K.r3Page = (pg, game, lede, notes) => {
    const [first, ...rest] = pg.sections;
    return {
      crumb: pg.crumb.replace("round 2", "round 3"),
      title: pg.title.replace("round 2", "round 3"),
      lede: lede + " Everything else is round 2’s, unchanged.",
      notes: [...(notes || []), "Shared fix: the Word blue now runs all the way down behind the board and the keyboard (it used to fade to near-black over the bottom half)."],
      sections: [{ title: "Today beside round 3", text: "390 × 844 at Easy, Normal and Expert, and Normal at 375 × 667. Under each frame: the piece size and the space above and below the board.", rows: K.r3Rows(first.rows) }, ...rest],
    };
  };
  const render = K.render;
  K.render = (page) => {
    render(page);
    const a = document.querySelector("nav.crumbs a");
    if (a) { a.textContent = "Word galleries, round 3"; a.href = "index.html#round-3"; }
  };
})();
