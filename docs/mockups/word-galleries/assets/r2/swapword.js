/* Swapword, round 2 (mockups only). */
(function () {
  const { h } = K;
  const S = G.swapword;
  const B = S.B;
  const demo = (level, w, hh, still) => ({
    id: `swapword-swap${still ? "-still" : ""}-${level}-${w}x${hh}`, wait: still ? 0 : 1500, cap: still ? "Half way through a swap" : "Swapping (live)", w, h: hh,
    make: () => S.mid(level, w, hh),
    after: (ph) => {
      if (still) { const [i, j] = S.nextSwap(ph); S.exchange(ph, i, j, { still: 0.5 }); return; }
      const loop = () => { const n = S.nextSwap(ph); if (!n) return; S.exchange(ph, n[0], n[1], { done: () => setTimeout(loop, 700) }); };
      setTimeout(loop, 900);
    },
  });
  window.G2 = window.G2 || {};
  window.G2.swapword = {
    page: () => ({
      crumb: "Swapword, round 2",
      title: "Swapword, round 2",
      lede: "Round 1 kept: tiles with depth, the swap as a real exchange, the big swap counter (orange with 6 left, red with 3) with par beside it. Fixed: every board is now on the deal’s own shape. Easy and Normal are today’s figure eight (6 × 6, 21 tiles); Expert is the deal’s own lattice. Round 1 drew a 5 × 5 waffle by mistake. Tiles run the full width.",
      notes: [
        "Display only: no stamp. The shape comes from the deal, never from the layout.",
        "Today’s pictures and these boards are different deals (practice deals fresh each time), so the letters differ. The figure-eight shape is the same.",
      ],
      sections: [
        { title: "Today beside round 2", text: "Mid-play: about half of par’s swaps made. Under each frame: the tile size and the space above and below the board.", rows: K.compareRows("swapword", "swapword", S.mid) },
        {
          title: "The swap",
          text: "Live on the left (it keeps swapping until solved). On the right, a swap caught half way.",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [{ title: "Normal, 390 × 844", cols: [demo("normal", 390, 844, false), demo("normal", 390, 844, true)] }, { title: "Expert, 375 × 667", cols: [demo("expert", 375, 667, false), demo("expert", 375, 667, true)] }],
        },
        {
          title: "Near the limit",
          rows: [{ title: "Expert", cols: [
            { id: "swapword-limit-warn-375x667", cap: "6 left: orange", w: 375, h: 667, make: () => S.board("expert", 375, 667, { made: 12, used: B.expert.maxSwaps - 6 }) },
            { id: "swapword-limit-red-390x844", cap: "2 left: red", w: 390, h: 844, make: () => S.board("expert", 390, 844, { made: 15, used: B.expert.maxSwaps - 2 }) },
          ] }],
        },
        ...K.finishSections("swapword", S.finish, "A win lights the six words gold one by one. A loss drops the right letter into every tile still wrong, word by word."),
      ],
    }),
  };
})();
