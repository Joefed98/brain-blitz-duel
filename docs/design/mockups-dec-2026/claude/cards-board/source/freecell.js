/* Free Cell: one row of places flush under the header, eight columns of the same large cards below, each tucked a little under the one to its right. */
const G = (() => {
  const w = W >= 390 ? 64 : 62, h = w * 1.4, m = 4, dx = (W - 2 * m - w) / 7, top = 57, colY = top + h + 8, btnY = H - 12 - 44;
  return { w, h, m, dx, top, colY, btnY, x: (i) => m + i * dx };
})();
/** Cards in a column always overlap: a fixed step, closed up only when the longest column needs the room. */
const spread = (cols, room = 0) => Math.min(G.h * 0.8, (G.btnY - 9 - room - G.colY - G.h) / (Math.max(...cols.map((c) => c.length)) - 1));
const EDGE = 5; // the shadow a column drops on the one it covers
function table(p, o = {}) {
  const { w, h, x, top, colY, btnY, dx } = G, out = [], dy = spread(p.cols, o.hold?.[1]), need = o.hold ? p.run.need : 0, down = o.down ?? (() => 0);
  let lit = 0, n = 0;
  const empty = (i) => (i < 7 ? dx - 3 : w);
  p.cells.forEach((c, i) => {
    const gold = c < 0 && lit < need; if (gold) lit++;
    out.push(box(`slot${gold ? " gold" : ""}`, "", x(i), top, empty(i), h, 1 + i, { tap: "cell" }));
    if (c >= 0) out.push(card(c, x(i), top, w, 20 + i, { lay: "xl", f: down(n++), tap: "cell card" }));
  });
  [0, 1, 2, 3].forEach((su) => {
    const k = p.home[su];
    if (!k) out.push(box("slot", suitMark(su), x(4 + su), top, empty(4 + su), h, 5 + su));
    else out.push(card(su * 13 + k - 1, x(4 + su), top, w, 30 + su, { lay: "xl", thick: Math.min(3, k - 1), gl: o.home ?? 0 }));
  });
  p.cols.forEach((col, i) => {
    if (!col.length) out.push(box("slot", "", x(i), colY, empty(i), h, 1));
    // What can move is in full light; what is buried lies in the shadow of the cards on it.
    let free = col.length - 1;
    while (free > 0 && isRed(col[free - 1]) !== isRed(col[free]) && rankOf(col[free - 1]) === rankOf(col[free]) + 1) free--;
    col.forEach((c, k) => {
      const held = o.hold && i === p.run.from && k >= p.run.index, f = down(n++);
      out.push(card(c, x(i) + (held ? o.hold[0] : 0), colY + k * dy + (held ? o.hold[1] : 0), w, 100 + i * 30 + k + (held ? 4000 : 0), { lay: "xl", gl: held ? 1 : 0, lf: held ? 0.8 : f > 0.02 && f < 0.98 ? 0.6 : 0, f, sh: k < free && f < 0.5 ? 0.42 : 0, left: held ? 0 : EDGE, tap: k === col.length - 1 ? "column card" : "" }));
    });
  });
  const bw = 66;
  out.push(button("undo", "Undo", 10, bw, btnY), button("reset", "Reset", W - 10 - bw, bw, btnY));
  out.push(box("ctr", `${p.moves}<small>/ ${p.par}</small>`, W / 2 - 38, btnY + 8, 76, 28, 9));
  return out;
}
/** The cascade: from the tens down, each card leaps off its foundation and bounces the length of the table, leaving its trail. */
const CASCADE = (() => {
  let a = 1231;
  const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }, out = [], floor = H - G.h - 3;
  let n = 0;
  for (let r = 9; r >= 0; r--) for (const su of [3, 2, 1, 0]) {
    const x0 = G.x(4 + su), left = rnd() < x0 / W - 0.02, vx = (left ? -1 : 1) * (left ? 60 + rnd() * 190 : 42 + rnd() * 90), pts = [];
    let x = x0, y = G.top, vy = -40 - rnd() * 210;
    for (let k = 0; k < 520; k++) {
      pts.push([x, y]);
      x += vx / 60; vy += 1500 / 60; y += vy / 60;
      if (y > floor) { y = floor; vy = -vy * (0.76 + rnd() * 0.1); }
      if (x < -G.w || x > W) break;
    }
    out.push({ c: su * 13 + r, at: n++ * 0.105, pts });
  }
  return out;
})();
/** The table `u` seconds into the cascade. */
function cascade(u) {
  const p = S.win[S.win.length - 1], home = [0, 1, 2, 3].map((su) => 10 - CASCADE.filter((q) => suitOf(q.c) === su && q.at <= u).length);
  const list = table({ ...p, home, cols: p.cols });
  CASCADE.forEach((q, n) => {
    const k = Math.floor((u - q.at) * 60); if (k < 0) return;
    const stop = Math.min(k, q.pts.length - 1), z = 5000 + n * 100;
    for (let j = 0; j < stop; j += 5) list.push(card(q.c, q.pts[j][0], q.pts[j][1], G.w, z + j / 5, { lay: "xl", flat: 1 }));
    if (k < q.pts.length) list.push(card(q.c, q.pts[stop][0], q.pts[stop][1], G.w, z + 99, { lay: "xl", lf: 0.45 }));
  });
  return list;
}
window.scene = (st) => {
  if (st === "start") return { list: table(S.start), score: S.start.score, time: 1 };
  if (st === "mid") return { list: table(S.mid, { hold: [9, TALL ? 12 : 9] }), score: S.mid.score, time: 0.64 };
  const n = +st.slice(-1);
  if (st[0] === "w") return { list: cascade([0.62, 2.7, 5.9][n - 1]), score: 200, time: 0.27 };
  // Loss, the clock: what is home stays lit; the rest turns over a card at a time, left to right.
  const e = S.loss[3], count = e.cells.filter((c) => c >= 0).length + e.cols.flat().length, at = [0.12, 0.55, 1.2][n - 1] * count;
  return { list: table(e, { down: (i) => clamp((at - i) / 3), home: [0.35, 0.65, 1][n - 1] }), score: e.score, time: 0 };
};
