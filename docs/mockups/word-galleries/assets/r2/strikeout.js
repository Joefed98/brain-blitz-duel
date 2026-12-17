/* Strikeout, round 2 (mockups only). */
(function () {
  const S = G.strikeout;
  window.G2 = window.G2 || {};
  window.G2.strikeout = {
    page: () => ({
      crumb: "Strikeout, round 2",
      title: "Strikeout, round 2",
      lede: "Round 1 kept: every word shows its first letter, the big strikes counter, solved words in gold, heights as they were. New: the word you are on is a little larger (taller and 12 % wider), and the words still to come are a step darker, so the one you are on is plain at a glance.",
      notes: ["<b>Still a new stamp:</b> the given first letters need a new <code>strikeoutRev</code>. The rest is display only."],
      sections: [
        { title: "Today beside round 2", text: "Mid-play: the first word solved, the second being guessed. Under each frame: the space above and below the board.", rows: K.compareRows("strikeout", "strikeout", S.mid) },
        ...K.finishSections("strikeout", S.finish, "A win lights the five words gold one by one. A loss drops the letters you never found into their tiles, word by word, starting with the word you were on."),
      ],
    }),
  };
})();
