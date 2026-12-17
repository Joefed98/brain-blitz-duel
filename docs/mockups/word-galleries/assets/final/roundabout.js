/* Roundabout, final (mockups only): the docked wheel drawn as large as the space under the crossword allows.
   The crossword keeps its square size: the dock grows only into the board's spare height, never into the grid or the
   buttons either side, and the letters scale with it. */
(function () {
  const { h } = K;
  const R = G.roundabout;
  const B = R.B;
  const SIDE = 88, GAP = 14, MAX = 168, AIR = 4; // the hint columns, their gaps, a cap, the least space above the dock

  function bigPuck(letters, P) {
    const p = h("div.puck", { style: { width: P + "px", height: P + "px" } });
    const n = letters.length;
    // the discs as large as fits without touching their neighbours round the rim; letters never under 13 px
    const sn = Math.sin(Math.PI / n), edge = Math.max(2, Math.round(P * 0.04));
    const d = Math.min(Math.round(P * 0.27), Math.floor((sn * (P - 2 * edge)) / (1 + sn)));
    const f = Math.max(13, Math.round(d * 0.6));
    const rim = P / 2 - d / 2 - edge;
    [...letters].forEach((ch, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      p.append(h("b", { style: { left: P / 2 + Math.cos(a) * rim + "px", top: P / 2 + Math.sin(a) * rim + "px", width: d + "px", height: d + "px", margin: -d / 2 + "px", "font-size": f + "px" } }, ch));
    });
    return p;
  }

  /** The largest dock that leaves the crossword's squares as they are and AIR px clear above it. */
  function dockSize(p, w, hh) {
    const L = R.layout(p);
    const tr = L.cols > L.rows;
    const cols = tr ? L.rows : L.cols, rows = tr ? L.cols : L.rows;
    const gap = cols >= 10 ? 1 : cols >= 9 ? 2 : 3;
    const sw = w - K.PAD * 2;
    const shOf = (ctrlH) => hh - K.HEADER - K.FIG - ctrlH - K.BOTTOM - 8;
    const base = K.fitCell(cols, rows, sw + 18, shOf(56), gap, 54);
    const byWidth = Math.min(MAX, sw - 2 * SIDE - 2 * GAP);
    let P = 56;
    for (let t = byWidth; t > 56; t--) {
      const f = K.fitCell(cols, rows, sw + 18, shOf(t), gap, 54);
      if (f.cell === base.cell && f.h + AIR <= shOf(t)) { P = t; break; }
    }
    return P;
  }

  R.docked = function (level, w, hh) {
    const p = B[level];
    const found = R.foundOf(p);
    const P = dockSize(p, w, hh);
    const ph = K.phone({
      w, h: hh, game: "roundabout", name: "Roundabout", level, timer: 0.7,
      figure: R.figure(p, found), side: R.side(p, 3), ctrlH: P,
      ctrl: h("div.dock", { style: { height: P + "px" } }, h("span.hint", h("span.sh", "⤮")), bigPuck(p.letters, P), h("span.hint.r", "Touch to spell")),
      stage: (sw, sh, Ph) => R.crossword(p, sw, sh, found, Ph),
    });
    if (ph._meta) ph._meta.text += `, wheel ${P} px`;
    return ph;
  };
})();
