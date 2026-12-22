/* Rummy Rush: the turn, the stock and the discard above; the hand in two rows below with no felt between them; one card size throughout. */
const G = (() => {
  const w = TALL ? 115 : 110, h = w * 1.4, y0 = TALL ? 122 : 78, r2 = H - (TALL ? 92 : 40) - h, r1 = r2 - h - 5, cn = 56, gap = 13;
  const x0 = (W - (cn + 2 * w + 2 * gap)) / 2 - 3;
  return { w, h, y0, rows: [r1, r2], cn, cx: x0, stockX: x0 + cn + gap, pileX: x0 + cn + w + 2 * gap };
})();
/** The hand in two rows, no group split between them; a group keeps its row once it is made. */
function rows(p) {
  const groups = p.melds.map((m, i) => m.map((c) => ({ c, g: i }))), loose = p.loose.map((c) => ({ c, g: -1 }));
  const half = Math.ceil((groups.flat().length + loose.length) / 2), out = [[], []];
  if (groups.length > 1) { const first = S.mid.melds[0][0], s = [...groups].sort((a, b) => b.some((q) => q.c === first) - a.some((q) => q.c === first)); out[0].push(...s[0]); out[1].push(...s.slice(1).flat()); for (const l of loose) (out[0].length <= out[1].length ? out[0] : out[1]).push(l); }
  else { out[0].push(...groups.flat()); for (const l of loose) (out[0].length < half ? out[0] : out[1]).push(l); }
  return out;
}
/** Where each card of the hand lies, and the outline of each finished group. */
function hand(p) {
  const { w, h } = G, cards = [], joins = [];
  rows(p).forEach((row, r) => {
    const breaks = row.filter((q, i) => i && q.g !== row[i - 1].g).length, step = Math.min(w * 0.76, (W - 12 - w - breaks * 12) / Math.max(1, row.length - 1));
    let x = (W - ((row.length - 1) * step + breaks * 12 + w)) / 2, from = 0;
    row.forEach((q, i) => {
      if (i) x += step + (q.g !== row[i - 1].g ? 12 : 0);
      cards.push(card(q.c, x, G.rows[r], w, 100 + r * 20 + i, { tap: "hand card", g: q.g }));
      if (i === 0 || q.g !== row[i - 1].g) from = x;
      if (q.g >= 0 && (i === row.length - 1 || row[i + 1].g !== q.g)) joins.push(box("join", "", from, G.rows[r], x + w - from, h, 99 + r * 20));
    });
  });
  return { cards, joins };
}
const pile = (p) => p.pile.map((c, i, a) => card(c, G.pileX, G.y0, G.w, 20 + i, { r: [2.5, -2.5, 3, 0].slice(4 - a.length)[i], tap: i === a.length - 1 ? "discard" : "" }));
const stock = (p) => back(G.stockX, G.y0, G.w, 14, { thick: Math.ceil(p.stock / 9), tap: "stock" });
const turn = (p) => box("ctr v", `<b>${p.turn}</b><small>/ ${p.par}</small>`, G.cx, G.y0 + G.h / 2 - 41, G.cn, 82, 9);
function table(p) { const q = hand(p); return [turn(p), stock(p), ...pile(p), ...q.cards, ...q.joins]; }

/** The stock swept into a ribbon across the top of the table, `p` of the way. */
function ribbon(p, n) {
  const x0 = 17, span = (W - 2 * x0 - G.w) * p, top = TALL ? 80 : 60, out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), a = (t - 0.5) * 2 * p; out.push(back(x0 + span * t, top + a * a * 13, G.w, 200 + i, { flat: i < n - 1, r: a * 7 })); }
  return out;
}
/** A set fanned `open` (0 squared up, 1 full), about the middle of the table. */
function fan(cs, cy, open, z, o) {
  const n = cs.length, R = TALL ? 400 : 370;
  return cs.map((c, k) => { const a = (k - (n - 1) / 2) * (n > 3 ? 10.5 : 13) * open, rad = (a * Math.PI) / 180; return card(c, W / 2 - G.w / 2 + Math.sin(rad) * R + (k - n / 2) * 1.5 * (1 - open), cy + (1 - Math.cos(rad)) * R, G.w, z + k, { r: a, ...o(k) }); });
}
window.scene = (st) => {
  if (st === "start" || st === "mid") return { list: table(S[st]), score: S[st].score, time: st === "start" ? 1 : 0.6 };
  const n = +st.slice(-1);
  if (st[0] === "w") {
    const p = S.win[4], sets = rows(p).map((r) => r.map((q) => q.c)), at = TALL ? [300, 512] : [226, 400], q = hand(p), left = p.stock;
    if (n === 1) {
      // The hand goes down: both sets square up and slide to the middle of the table.
      const go = [0.8, 0.45], list = [turn(p), stock(p), ...pile(p)];
      sets.forEach((cs, r) => fan(cs, at[r], 0, 300 + r * 20, () => ({})).forEach((b, k) => { const a = q.cards.find((s) => s.c === cs[k]); list.push({ ...fly(a, b, go[r], { r: (r ? 1 : -1) * 3, gl: 0.9 }), lf: 0.65 }); }));
      return { list, score: 200, time: 0.42 };
    }
    // They fan open, gold light runs along each card by card, and the stock spreads right across the top.
    const p2 = n === 2, done = (k) => ({ gl: 1, lf: 0.12 });
    const run = (k) => (k < 1 ? { gl: 1, lf: 0.12 } : k === 1 ? { gl: 1, hot: 0.52, lf: 0.5 } : { gl: 0.12, lf: 0.12 });
    const cards = [...fan(sets[0], at[0], 1, 300, p2 ? run : done), ...fan(sets[1], at[1], p2 ? 0.55 : 1, 320, p2 ? () => ({ lf: 0.55 }) : done)];
    const light = (p2 ? [0] : [0, 1]).map((r) => glow(W / 2, at[r] + G.h * 0.55, TALL ? 215 : 195, p2 ? 0.42 : 0.62, 5, { sc: 1 }));
    return { list: [...light, ...ribbon(p2 ? 0.62 : 1, p2 ? 20 : left - 6), ...cards], score: 200, time: 0.42 };
  }
  // Loss, the clock: the loose card slides to the discard, the unfinished set turns over a card at a time, the finished one stays lit.
  const p = S.loss[2], q = hand(p), lone = q.cards.find((s) => s.g < 0 && s.y === G.rows[0]), rest = q.cards.filter((s) => s.g < 0 && s !== lone), at = [0, 1.34, 4][n - 1];
  const lit = q.joins[0], list = [glow(lit.x + lit.w / 2, lit.y + lit.h / 2, 235, [0.12, 0.24, 0.4][n - 1], 5), turn(p), stock(p), ...pile(p), ...q.joins, ...q.cards.filter((s) => s.g >= 0)], home = card(lone.c, G.pileX, G.y0, G.w, 40, { r: -2 });
  list.push(n === 1 ? fly(lone, home, 0.5, { r: -9 }) : home);
  rest.forEach((s, k) => { const f = clamp(at - k); list.push({ ...s, f, lf: f > 0 && f < 1 ? 0.6 : 0, z: s.z + (f > 0 && f < 1 ? 50 : 0) }); });
  return { list, score: p.score, time: 0 };
};
