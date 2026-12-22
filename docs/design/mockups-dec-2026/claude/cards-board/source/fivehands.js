/* Five Hands: the grid out to the margin, the two cards to choose between large at the bottom left with the next pair behind them, the discards and the hands' list beside. */
const G = (() => {
  const m = TALL ? 4 : 5, w = TALL ? 73 : 59, h = w * 1.4, gx = (W - 2 * m - 5 * w) / 4, gy = TALL ? 4 : 2.5, y0 = TALL ? 60 : 57;
  const cw = TALL ? 122 : 105, ch = cw * 1.4, cy = H - 11 - ch, nw = TALL ? 60 : 50, cx = (i) => m + 3 + i * (cw + 9), sx = cx(2), sw = W - m - sx;
  return { m, w, h, gx, gy, y0, cw, ch, cy, nw, cx, sx, sw, peek: TALL ? 42 : 29, x: (q) => m + (q % 5) * (w + gx), y: (q) => y0 + Math.floor(q / 5) * (h + gy), foot: y0 + 5 * h + 4 * gy };
})();
function table(p, o = {}) {
  const { w, h, cw, ch, cx, cy, nw, sx, sw, foot, y0 } = G, out = [], turn = o.turn ?? (() => 0);
  for (let q = 0; q < 25; q++) if (p.grid[q] < 0 || o.to === q) out.push(box(`slot${o.red?.(q) ? " red" : ""}`, "", G.x(q), G.y(q), w, h, 4, { tap: "square" }));
  if (o.to >= 0) {
    const r = Math.floor(o.to / 5) * 5, c = o.to % 5;
    out.push(box("band", "", 1.5, G.y(r) - 2, W - 3, h + 4, 2), box("band", "", G.x(c) - 2.5, y0 - 3, w + 5, foot - y0 + 6, 3));
  }
  const row = (q) => Math.floor(q / 5);
  p.grid.forEach((c, q) => { const f = turn(q); if (c >= 0 && !o.skip?.(q)) out.push(card(c, G.x(q), G.y(q), w, 100 + q, { lay: "mid2", f, lf: f > 0.02 && f < 0.98 ? 0.6 : 0, gl: o.glow?.(q) ?? 0 })); });
  if (o.bare) return out;
  // The next pair looks out from behind the two to choose between.
  p.next.forEach((c, i) => out.push(card(c, cx(i) + (cw - nw) / 2, cy - G.peek, nw, 20 + i, { lay: TALL ? "mid2" : "mid", sh: 0.55, f: turn(27 + i) })));
  p.choice.forEach((c, i) => out.push(o.take === i ? box("slot", "", cx(i), cy, cw, ch, 6) : card(c, cx(i), cy, cw, 40 + i, { f: turn(25 + i), tap: "choice card" })));
  const pw = TALL ? 62 : 52, px = sx + (sw - pw) / 2;
  if (!p.pile.length) out.push(box("slot", "", px, cy, pw, pw * 1.4, 5));
  p.pile.slice(-3).forEach((c, i, a) => out.push(card(c, px, cy, pw, 10 + i, { lay: "mid2", r: [-7, 5, 0].slice(3 - a.length)[i], sh: i === a.length - 1 ? 0.18 : 0.5 })));
  out.push(button("hands", "Poker<br>hands", sx + (sw - 84) / 2, 84, cy + ch - 44));
  return out;
}
const PH = TALL ? 72 : 58, PY = H - 12 - PH, FY = PY - G.h - (TALL ? 16 : 9);
const plate = (gold, name, pts, y, w, h, z, o = {}) => box(`plate${gold ? " gold" : ""}`, o.ink === 0 ? "" : `<span>${name}</span><b>+${pts}</b>`, W / 2 - w / 2, y, w, h, z, o);
const FULL = W - 2 * 5;
window.scene = (st) => {
  if (st === "start") return { list: table(S.start), score: 0, time: 1 };
  if (st === "mid") {
    // The card taken hangs over the square it is about to fill; that square's row and column light.
    const p = S.mid, k = 1.1;
    return { list: [...table(p, { to: p.to, take: p.take }), card(p.choice[p.take], G.x(p.to) + (TALL ? 5 : 4), G.y(p.to) + 13, G.w * k, 5000, { lay: "mid2", lf: 0.9, r: 4 })], score: p.score, time: 0.52 };
  }
  const n = +st.slice(-1);
  if (st[0] === "w") {
    const end = S.win[2], col = S.column, five = [0, 1, 2, 3, 4].map((r) => end.grid[5 * r + col]), hand = (r, p) => {
      const a = { x: G.x(col), y: G.y(5 * r), w: G.w, h: G.h }, b = card(five[r], G.x(r), FY, G.w, 300 + r, { lay: "mid2", gl: 1 });
      return p >= 1 ? b : fly(a, b, p, { r: Math.sin(Math.PI * p) * (r - 1) * 5 });
    };
    // The chosen column lights and its five cards come down as a hand of their own.
    if (n === 1) return { list: [...table(end, { bare: 1, glow: (q) => (q % 5 === col ? 1 : 0) }), ...[0, 1, 2, 3, 4].map((r) => hand(r, clamp(0.34 + (r === 4 ? 0.66 : r * 0.16))))], score: end.score, time: 0.19 };
    // Row by row the five cards slide together and open out as that row's plate.
    const at = n === 2 ? 2.56 : 9, list = [];
    for (let r = 0; r < 5; r++) {
      const u = at - r;
      if (u >= 1) list.push(plate(0, ...end.rows[r], G.y(5 * r), FULL, G.h, 700 + r));
      else for (let q = 5 * r; q < 5 * r + 5; q++) {
        const e = io(clamp(u * 1.5)), d = (q % 5) - 2;
        list.push(card(end.grid[q], lerp(G.x(q), W / 2 - G.w / 2 + d * 13, e), G.y(q), G.w, 400 + q, { lay: "mid2", r: d * 4 * e, lf: u > 0 ? 0.35 : 0, gl: u > 0 ? 0.8 : 0 }));
      }
    }
    list.push(...[0, 1, 2, 3, 4].map((r) => hand(r, 1)));
    if (n === 3) list.push(plate(1, ...S.cols[col], PY, FULL, PH, 710));
    return { list, score: n === 3 ? S.total : end.score, time: 0.19 };
  }
  // Loss, the clock: the empty squares show what was missing, the finished rows take their names, the rest turn over.
  const p = S.loss[2], done = (q) => p.rows[Math.floor(q / 5)], order = [...p.grid.keys()].filter((q) => p.grid[q] >= 0 && !done(q)).concat(25, 26, 27, 28), at = [0, 0.52, 1.3][n - 1] * order.length;
  const list = table(p, { red: () => true, turn: (q) => { const k = order.indexOf(q); return k < 0 ? 0 : clamp((at - k) / 2.6); }, glow: (q) => (q < 25 && done(q) ? [0.4, 0.75, 1][n - 1] : 0) });
  [0, 1, 2, 3, 4].filter((r) => p.rows[r]).forEach((r, i) => { if (n === 3 || (n === 2 && i === 0)) list.push(box("ribbon", p.rows[r][0], G.m - 1, G.y(5 * r) + G.h / 2 - 15, W - 2 * G.m + 2, 30, 900 + r, { css: "line-height:30px" })); });
  return { list, score: p.score, time: 0 };
};
