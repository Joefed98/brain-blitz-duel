/* Free Cell: cells and foundations right under the header, the columns below spread to the buttons. ?tuck draws Joe's bigger cards. */
const TUCK = Q.has("tuck");
const G = (() => {
  const w = TUCK ? (W >= 390 ? 62 : 59) : n1((W - 4 - 7 * 1.5) / 8), h = w * 1.4, m = 2;
  const dx = TUCK ? (W - 2 * m - w) / 7 : w + 1.5, top = 59, colY = top + h + (TUCK ? 11 : 9), btnY = H - 12 - 44;
  return { w, h, m, dx, top, colY, btnY, x: (i) => m + i * dx };
})();
/** The gap between cards in a column: as wide as lets the longest column reach the buttons (a column of five is the shortest it stretches for). */
const spread = (cols) => (G.btnY - 13 - G.colY - G.h) / (Math.max(5, ...cols.map((c) => c.length)) - 1);
function table(p, o = {}) {
  const { w, h, x, top, colY, btnY } = G, out = [], dy = spread(p.cols);
  const put = (c, X, Y, z, more = {}) => out.push(cardSprite(c, { x: X, y: Y, w, z, lay: "xl", left: TUCK ? 5 : 0, ...more }));
  const need = o.hold ? p.run.need : 0;
  let lit = 0;
  p.cells.forEach((c, i) => {
    const gold = c < 0 && lit < need; if (gold) lit++;
    // Tucked, an empty place shows only the part its neighbour leaves.
    const sw = TUCK && i < 7 ? G.dx - 3 : w;
    out.push(box(`cell${i}`, `slot${gold ? " gold" : ""}`, "", { x: x(i), y: top, w: sw, h, z: 1 + i, tap: "cell" }));
    if (c >= 0) put(c, x(i), top, 20 + i, { tap: "cell card" });
  });
  [0, 1, 2, 3].forEach((su) => {
    const n = p.home[su], X = x(4 + su), sw = TUCK && su < 3 ? G.dx - 3 : w;
    if (!n) out.push(box(`home${su}`, "slot", suitMark(su), { x: X, y: top, w: sw, h, z: 5 + su }));
    for (let r = Math.max(0, n - (o.all ? 13 : 2)); r < n; r++) put(su * 13 + r, X, top, 30 + su * 14 + r, { home: 1 });
  });
  p.cols.forEach((col, i) => {
    if (!col.length) out.push(box(`col${i}`, "slot", "", { x: x(i), y: colY, w: TUCK && i < 7 ? G.dx - 3 : w, h, z: 1 }));
    // A lane pressed into the felt ties a widely spread column together.
    else if (!TUCK) out.push(box(`lane${i}`, "lane", "", { x: x(i), y: colY, w, h: (col.length - 1 - (o.hold && i === p.run.from ? p.run.n : 0)) * dy + h, z: 1 }));
    col.forEach((c, k) => {
      const held = o.hold && i === p.run.from && k >= p.run.index;
      put(c, x(i) + (held ? o.hold[0] : 0), colY + k * dy + (held ? o.hold[1] : 0), 100 + i * 30 + k + (held ? 4000 : 0), { gl: held ? 1 : 0, lf: held ? 0.8 : 0, left: held ? 0 : TUCK ? 5 : 0, tap: k === col.length - 1 ? "column card" : "" });
    });
  });
  const bw = TALL ? 96 : 92;
  out.push(box("undo", "btn", "Undo<small>+1 move</small>", { x: 10, y: btnY, w: bw, h: 44, z: 9, tap: "Undo" }), box("reset", "btn", "Reset<small>+1 move</small>", { x: W - 10 - bw, y: btnY, w: bw, h: 44, z: 9, tap: "Reset" }));
  out.push(box("moves", "ctr", `${p.moves}<small>/${p.par}</small>`, { x: W / 2 - 36, y: btnY + 8, w: 72, h: 28, z: 9 }));
  return out;
}
/** The cascade: from the King-side down, each card leaps off its foundation and bounces away, leaving its trail on the table. */
const CASCADE = (() => {
  const rnd = (() => { let a = 77; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; })();
  const out = [], floor = H - G.h - 6;
  let n = 0;
  for (let r = 9; r >= 0; r--) for (const su of [3, 1, 2, 0]) {
    const x0 = G.x(4 + su), dir = rnd() < 0.66 ? -1 : 1, vx = dir * (70 + rnd() * 150), pts = [];
    let x = x0, y = G.top, vy = -60 - rnd() * 170;
    for (let k = 0; k < 400; k++) {
      pts.push([x, y]);
      x += vx / 60; vy += 1500 / 60; y += vy / 60;
      if (y > floor) { y = floor; vy = -vy * 0.80; }
      if (x < -G.w || x > W) break;
    }
    out.push({ c: su * 13 + r, at: n++ * 0.105, pts });
  }
  return out;
})();
window.GAME_DEF = {
  size: `${n1(G.w)} x ${n1(G.h)}`,
  still(st) { const p = S[st]; return { list: table(p, st === "mid" ? { hold: [6, TALL ? 16 : 12] } : {}), fx: { score: p.score, time: st === "start" ? 1 : 0.64 } }; },
  clip(kind) {
    const st = S[kind], keys = [{ t: 0, d: 0, list: table(st[0]), fx: { score: st[0].score } }];
    let t = 0.5;
    const end = st[st.length - 1];
    st.slice(1).forEach((p, i) => {
      const last = kind === "win" && i === st.length - 2;
      if (last) {
        // The last move frees everything: the rest goes home by itself, one card after another.
        const a = st[i], full = table(p, { all: 1 }), was = a.home, order = new Map(); let k = 0;
        for (let r = 0; r < 10; r++) for (let su = 0; su < 4; su++) if (r >= was[su]) order.set(`c${su * 13 + r}`, k++);
        keys.push({ t, d: k * 0.055 + 0.45, each: 0.4, delay: (s) => (order.has(s.id) ? order.get(s.id) * 0.055 : 0), list: full, fx: { score: p.score }, lift: 0.7 });
        t += k * 0.055 + 0.6;
      } else { keys.push({ t, d: 0.36, list: table(p), fx: { score: p.score } }); t += 0.46; }
    });
    if (kind === "win") {
      const full = table(end, { all: 1 }), t1 = t, T1 = CASCADE[CASCADE.length - 1].at + 1.9;
      const gone = new Map(CASCADE.map((q) => [`c${q.c}`, q]));
      const slots = [0, 1, 2, 3].map((su) => box(`home${su}`, "slot", suitMark(su), { x: G.x(4 + su), y: G.top, w: G.w, h: G.h, z: 5 + su }));
      keys.push({ t: t1, d: T1, fn: (u) => {
        const list = full.filter((s) => { const q = gone.get(s.id); return !q || u < q.at; }).concat(slots);
        CASCADE.forEach((q, n) => {
          const k = Math.floor((u - q.at) * 60); if (k < 0) return;
          // Every sixth step of its flight stays on the table; the card itself leads.
          const stop = Math.min(k, q.pts.length - 1);
          for (let j = 6; j < stop; j += 6) list.push({ ...cardSprite(q.c, { x: q.pts[j][0], y: q.pts[j][1], w: G.w, lay: "xl", z: 5000 + n * 80 + j / 6 }), id: `t${q.c}-${j}` });
          if (k < q.pts.length) list.push(cardSprite(q.c, { x: q.pts[stop][0], y: q.pts[stop][1], w: G.w, lay: "xl", lf: 0.5, z: 5000 + n * 80 + 79 }));
        });
        return { list, fx: { win: Math.min(1, u / 0.4), warm: Math.min(0.8, u / 4), wr: 90, warmOver: 0 } };
      } });
      return { keys, length: Math.max(10, t1 + T1 + 1.1), still: t1 + 3.1, clock: clock(0.36, 0.27, 0, t1) };
    }
    const t1 = 3.1, list = table(end);
    keys.push({ t: t1, d: 0.6, list, fx: { loss: 1, dark: 0.4 }, flat: 1 });
    // What is home stays lit; the rest turns over, a column at a time.
    const order = new Map(); let k = 0;
    end.cells.filter((c) => c >= 0).forEach((c) => order.set(`c${c}`, k++));
    const long = Math.max(...end.cols.map((c) => c.length));
    for (let i = 0; i < 8; i++) for (let r = long - 1; r >= 0; r--) if (end.cols[i][r] !== undefined) order.set(`c${end.cols[i][r]}`, k++);
    const list2 = list.map((s) => (order.has(s.id) ? { ...s, f: 1 } : s.home ? { ...s, gl: 0.8, z: s.z + 9000 } : s));
    keys.push({ t: t1 + 0.6, d: k * 0.14 + 0.5, each: 0.42, delay: (s) => (order.has(s.id) ? order.get(s.id) * 0.14 : 0), list: list2, fx: { dark: 0.45 } });
    const over = t1 + 0.6 + k * 0.14 + 0.5;
    return { keys, length: Math.max(10, over + 1.6), still: over, clock: clock(0.08, 0, 0, t1) };
  },
};
