/* Five Hands: the grid, the two cards to choose between with the next pair behind them, the cards turned down. */
const G = (() => {
  const w = TALL ? 69 : 57, h = w * 1.4, gy = TALL ? 6 : 4, gx = (W - 5 * w) / 6, y0 = TALL ? 61 : 57;
  const cw = TALL ? 118 : 106, ch = cw * 1.4, cy = H - 12 - ch, nw = TALL ? 62 : 50;
  return { w, h, gx, gy, y0, cw, ch, cy, nw, nh: nw * 1.4, cx: (i) => 10 + i * (cw + 8), x: (q) => gx + (q % 5) * (w + gx), y: (q) => y0 + Math.floor(q / 5) * (h + gy), sideX: 10 + 2 * (cw + 8), bottom: y0 + 5 * h + 4 * gy };
})();
function table(p, o = {}) {
  const { w, h, cw, cy, nw, sideX } = G, out = [];
  const put = (c, x, y, W_, z, more = {}) => out.push(cardSprite(c, { x, y, w: W_, z, ...more }));
  for (let q = 0; q < 25; q++) out.push(box(`sq${q}`, `slot${o.to === q ? " gold" : ""}${o.short && o.short.has(q) ? " red" : ""}`, "", { x: G.x(q), y: G.y(q), w, h, z: 4, tap: p.grid[q] < 0 ? "square" : "" }));
  // The row and the column the card would join.
  if (o.to >= 0) {
    const pad = 4, r = Math.floor(o.to / 5), c = o.to % 5;
    out.push(box("bandr", "band", "", { x: G.x(0) - pad - 1, y: G.y(r * 5) - pad, w: W - 2 * (G.gx - pad - 1), h: h + 2 * pad, z: 2, op: o.band ?? 1 }), box("bandc", "band", "", { x: G.x(c) - pad, y: G.y0 - pad, w: w + 2 * pad, h: G.bottom - G.y0 + 2 * pad, z: 2, op: o.band ?? 1 }));
  }
  const near = (q) => (o.to >= 0 && (q % 5 === o.to % 5 || Math.floor(q / 5) === Math.floor(o.to / 5)) ? 0.7 : 0);
  p.grid.forEach((c, q) => c >= 0 && put(c, G.x(q), G.y(q), w, 100 + q, { gl: near(q) }));
  // The next pair looks out from behind the two to choose between.
  const nx = (i) => G.cx(i) + (cw - nw) / 2;
  p.next.forEach((c, i) => put(c, nx(i), cy - (TALL ? 50 : 32), nw, 20 + i, { sh: 0.75, from: { x: nx(i), y: cy + 14, op: 1 } }));
  p.choice.forEach((c, i) => {
    const up = o.take === i;
    put(c, G.cx(i) + (up ? o.dx ?? 0 : 0), cy + (up ? o.dy ?? 0 : 0), cw, 40 + i + (up ? 5000 : 0), { gl: up ? 1 : 0, lf: up ? 0.6 : 0, r: up ? o.r ?? 0 : 0, tap: "choice card" });
  });
  // The cards turned down, a small pile; the hands' own list under it.
  const pw = TALL ? 60 : 50, px = sideX + (W - 10 - sideX - pw) / 2, py = cy + (TALL ? 8 : 0);
  if (!o.bare) {
    out.push(box("pile", "slot", "", { x: px, y: py, w: pw, h: pw * 1.4, z: 5 }));
    p.pile.slice(-3).forEach((c, i, a) => put(c, px, py, pw, 10 + i, { r: [-7, 5, 0].slice(3 - a.length)[i], sh: 0.35 }));
    out.push(box("hands", "btn", TALL ? "Poker<br>hands" : "Poker<br>hands", { x: sideX + (W - 10 - sideX - 88) / 2, y: H - 12 - 44, w: 88, h: 44, z: 9, tap: "Poker hands" }));
  }
  return out;
}
const plate = (id, cls, name, pts, x, y, w, h, z, more = {}) => box(id, `plate${cls}`, `<span style="opacity:${more.ink ?? 1}">${name}</span><b style="opacity:${more.ink ?? 1}">+${pts}</b>`, { x, y, w, h, z, ...more });
window.GAME_DEF = {
  size: `${G.w} x ${n1(G.h)}`,
  still(st) {
    const p = S[st];
    if (st === "start") return { list: table(p), fx: { score: 0, time: 1 } };
    // Mid-play: the card taken hangs over the square it is about to fill.
    const i = p.take, dx = G.x(p.to) - G.cx(i) - (G.cw - G.w) / 2, dy = G.y(p.to) - G.cy - (G.ch - G.h) / 2;
    const list = table(p, { to: p.to, take: i }).map((s) => (s.id === `c${p.choice[i]}` ? { ...s, x: G.x(p.to) + 10, y: G.y(p.to) + 15, w: G.w * 1.08, h: G.h * 1.08, r: 4, lf: 1 } : s));
    return { list: list.concat(box("left", "slot", "", { x: G.cx(i), y: G.cy, w: G.cw, h: G.ch, z: 6 })), fx: { score: p.score, time: 0.52 } };
  },
  clip(kind) {
    const st = S[kind], keys = [{ t: 0, d: 0, list: table(st[0]), fx: { score: st[0].score } }];
    let t = 0.45;
    for (let i = 0; i < st.length - 1; i++) {
      const p = st[i];
      keys.push({ t, d: 0.3, list: table(p, { take: p.take, to: p.to, dy: -14 }), fx: {}, flat: 1 });
      keys.push({ t: t + 0.42, d: 0.45, list: table(st[i + 1]), fx: { score: st[i + 1].score } });
      t += 1.2;
    }
    const end = st[st.length - 1];
    if (kind === "win") {
      const col = S.column, name = S.cols[col], five = [0, 1, 2, 3, 4].map((r) => end.grid[5 * r + col]);
      const full = table(end, { bare: 1 }), band = (gl) => box("pick", "band", "", { x: G.x(col) - 5, y: G.y0 - 5, w: G.w + 10, h: G.bottom - G.y0 + 10, z: 3, op: gl });
      // All five columns light, then the one the player taps.
      const t1 = t + 0.05;
      const five0 = [0, 1, 2, 3, 4].map((c) => box(`all${c}`, "band", "", { x: G.x(c) - 4, y: G.y0 - 4, w: G.w + 8, h: G.bottom - G.y0 + 8, z: 2, op: 0.85 }));
      keys.push({ t: t1, d: 0.35, list: full.concat(five0), fx: {}, flat: 1 });
      const lit = full.map((s) => (s.kind === "card" && five.includes(s.c) ? { ...s, gl: 1 } : s)).concat(band(1));
      keys.push({ t: t1 + 0.75, d: 0.3, list: lit, fx: {}, flat: 1 });
      // The column's five are dealt out below as a hand of their own, on their plate.
      const ph = TALL ? 84 : 62, py = H - 14 - ph, fy = py - G.h - (TALL ? 14 : 4), t2 = t1 + 1.25;
      const copy = (r, on) => ({ ...cardSprite(five[r], { x: on ? G.x(r) : G.x(5 * r + col), y: on ? fy : G.y(5 * r + col), w: G.w, z: 300 + r, gl: 1 }), id: `v${r}` });
      const a = lit.concat([0, 1, 2, 3, 4].map((r) => copy(r, 0)));
      keys.push({ t: t2 - 0.02, d: 0.01, list: a, fx: {}, flat: 1 });
      const px = 8, pw = W - 16;
      const goldAt = (on) => ({ ...plate("col", " gold", name[0], name[1], on ? px : W / 2 - 40, py, on ? pw : 80, ph, 290, { op: on ? 1 : 0 }), inkIn: 1 });
      const b = full.concat([0, 1, 2, 3, 4].map((r) => copy(r, 1)));
      const pts = end.score;
      keys.push({ t: t2, d: 0.9, each: 0.5, delay: (s) => (s.id[0] === "v" ? +s.id[1] * 0.09 : 0), list: b.concat(goldAt(0)), fx: { win: 1, warm: 0.3 } });
      const t3 = t2 + 0.95;
      keys.push({ t: t3, d: 0.4, list: b.concat(goldAt(1)), fx: { warm: 0.4, score: Math.min(200, pts + name[1]) }, flat: 1, ease: "out" });
      // Row by row the five cards slide together and open out as that row's plate.
      const t4 = t3 + 0.55, per = 0.52;
      const base = b.concat(goldAt(1));
      keys.push({ t: t4, d: 5 * per + 0.5, fn: (u) => {
        const list = [];
        for (const s of base) {
          const q = s.kind === "card" && s.id[0] === "c" ? end.grid.indexOf(s.c) : -1;
          if (q < 0) { if (!/^sq/.test(s.id)) list.push(s); else { const r = Math.floor(+s.id.slice(2) / 5); list.push({ ...s, op: 1 - seg(u, r * per + 0.3, r * per + 0.5) }); } continue; }
          const r = Math.floor(q / 5), p = seg(u, r * per, r * per + 0.36), e = EASE.io(p), cx = W / 2 - G.w / 2 + ((q % 5) - 2) * 3;
          if (u < r * per + 0.42) list.push({ ...s, x: lerp(s.x, cx, e), lf: Math.sin(Math.PI * p) * 0.6, z: s.z + (p > 0 ? 400 : 0), r: ((q % 5) - 2) * 2 * e });
        }
        for (let r = 0; r < 5; r++) {
          const p = seg(u, r * per + 0.32, r * per + 0.70); if (p <= 0) continue;
          const e = EASE.out(p), ww = lerp(G.w + 12, pw, e);
          list.push(plate(`row${r}`, "", end.rows[r][0], end.rows[r][1], W / 2 - ww / 2, G.y(5 * r), ww, G.h, 700 + r, { lf: Math.sin(Math.PI * p) * 0.3, ink: n1(seg(e, 0.86, 1)) }));
        }
        return { list, fx: { warm: lerp(0.4, 0.9, seg(u, 0, 5 * per)), wr: 90, win: 1 } };
      } });
      const over = t4 + 5 * per + 0.5;
      return { keys, length: Math.max(10, over + 1.6), still: over + 0.2, clock: clock(0.27, 0.19, 0, t1 + 0.75) };
    }
    // The buzzer: finished rows take their name; the rest turn over, and the empty squares show what was missing.
    const t1 = 3.2, short = new Set(end.grid.map((c, q) => (c < 0 ? q : -1)).filter((q) => q >= 0)), list = table(end, { short });
    keys.push({ t: t1, d: 0.6, list, fx: { loss: 1, dark: 0.36 }, flat: 1 });
    const done = [0, 1, 2, 3, 4].filter((r) => end.rows[r]), order = new Map(); let k = 0;
    end.grid.forEach((c, q) => { if (c >= 0 && !end.rows[Math.floor(q / 5)]) order.set(`c${c}`, k++); });
    end.choice.concat(end.next).forEach((c) => order.set(`c${c}`, k++));
    const rib = done.map((r) => { const w = W >= 390 ? 176 : 164; return box(`rib${r}`, "ribbon", end.rows[r][0], { x: W / 2 - w / 2, y: G.y(5 * r) + G.h - 22, w, h: 28, z: 9600 + r, from: { sc: 0.6, op: 0 } }); });
    const inDone = new Set(done.flatMap((r) => end.grid.slice(5 * r, 5 * r + 5).map((c) => `c${c}`)));
    const down = list.map((s) => (order.has(s.id) ? { ...s, f: 1, sh: 0 } : inDone.has(s.id) ? { ...s, gl: 0.75, z: s.z + 9000 } : s)).concat(rib);
    keys.push({ t: t1 + 0.6, d: k * 0.17 + 0.5, each: 0.42, delay: (s) => (order.has(s.id) ? 0.5 + order.get(s.id) * 0.17 : 0), list: down, fx: { dark: 0.42 } });
    const over = t1 + 1.1 + k * 0.17 + 0.42;
    keys[keys.length - 1].d = k * 0.17 + 1;
    return { keys, length: Math.max(10, over + 1.6), still: over, clock: clock(0.06, 0, 0, t1) };
  },
};
