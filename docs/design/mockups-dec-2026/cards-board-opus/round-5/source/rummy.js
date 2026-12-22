/* Rummy Rush: stock, discard and one clear turn number at the top, the hand in two rows down the table, finished groups in a soft gold glow. */
const G = (() => {
  const w = TALL ? 115 : 110, h = w * 1.4, free = H - 52 - 3 * h, gap = free / (TALL ? 4 : 4);
  const y0 = 52 + gap * 0.72, r1 = y0 + h + gap * 1.16, r2 = r1 + h + gap * 1.1;
  const cn = 46, tot = cn + 12 + w + 14 + w, x0 = (W - tot) / 2;
  return { w, h, y0, rows: [r1, r2], cn, cx: x0, stockX: x0 + cn + 12, pileX: x0 + cn + 12 + w + 14 };
})();
/** The hand in two rows, no group split between them; a group keeps its row once it is made. */
function rows(p) {
  const groups = p.melds.map((m, i) => m.map((c) => ({ c, g: i }))), loose = p.loose.map((c) => ({ c, g: -1 }));
  const n = groups.flat().length + loose.length, half = Math.ceil(n / 2), out = [[], []];
  if (groups.length > 1) { const first = S.mid.melds[0][0], s = [...groups].sort((a, b) => b.some((q) => q.c === first) - a.some((q) => q.c === first)); out[0].push(...s[0]); out[1].push(...s.slice(1).flat()); for (const l of loose) (out[0].length <= out[1].length ? out[0] : out[1]).push(l); }
  else { out[0].push(...groups.flat()); for (const l of loose) (out[0].length < half ? out[0] : out[1]).push(l); }
  return out;
}
function table(p, o = {}) {
  const { w, h, y0, stockX, pileX } = G, out = [];
  p.pile.forEach((c, i) => out.push(cardSprite(c, { x: pileX, y: y0, w, z: 20 + i, r: [2.5, -2, 3, 0].slice(4 - p.pile.length)[i], tap: i === p.pile.length - 1 ? "discard" : "" })));
  out.push(box("pslot", "slot", "", { x: pileX, y: y0, w, h, z: 2 }));
  out.push({ ...cardSprite(-1, { x: stockX, y: y0, w, z: 14, f: 1, thick: Math.ceil(p.stock / 11), tap: "stock" }), id: "stock", c: 0 });
  out.push(box("turn", "ctr v", `<b>${p.turn}</b><small>/${p.par}</small>`, { x: G.cx, y: y0 + h / 2 - 31, w: G.cn, h: 62, z: 9 }));
  rows(p).forEach((row, r) => {
    const breaks = row.filter((q, i) => i && q.g !== row[i - 1].g).length, room = W - 16 - w - breaks * 10;
    const step = Math.min(w * 0.76, room / Math.max(1, row.length - 1)), wide = (row.length - 1) * step + breaks * 10 + w;
    let x = (W - wide) / 2, from = 0;
    row.forEach((q, i) => {
      if (i) x += step + (q.g !== row[i - 1].g ? 10 : 0);
      const fresh = q.c === p.drawn;
      out.push(cardSprite(q.c, { x, y: G.rows[r] - (fresh ? 13 : 0), w, z: 100 + r * 20 + i, g: q.g, tap: "hand card", from: fresh ? { x: stockX, y: y0, f: p.drew === 0 ? 1 : 0, op: 1, z: 60 } : undefined }));
      if (i === 0 || q.g !== row[i - 1].g) from = x;
      if (q.g >= 0 && (i === row.length - 1 || row[i + 1].g !== q.g)) out.push(box(`halo${p.melds[q.g][0]}`, "halo", "", { x: from, y: G.rows[r], w: x + w - from, h, z: 99 + r * 20, late: 1 }));
    });
  });
  return out;
}
window.GAME_DEF = {
  size: `${G.w} x ${n1(G.h)}`,
  still(st) { const p = S[st]; return { list: table(p), fx: { score: p.score, time: st === "start" ? 1 : 0.6 } }; },
  clip(kind) {
    const st = S[kind], keys = [{ t: 0, d: 0, list: table(st[0]), fx: { score: st[0].score } }];
    let t = 0.5;
    st.slice(1).forEach((p) => { keys.push({ t, d: 0.5, list: table(p), fx: { score: p.score } }); t += p.drew >= 0 ? 0.95 : 0.8; });
    const end = st[st.length - 1], last = table(end);
    if (kind === "win") {
      // The hand is laid down: each group gathers, crosses to the middle of the table and fans open, card by card.
      const t1 = t + 0.05, rs = rows(end).map((r) => r.map((q) => q.c)), at = new Map(rs.flatMap((r, i) => r.map((c, k) => [`c${c}`, [i, k, r.length]])));
      const cy = [G.rows[0] - (TALL ? 6 : 4), G.rows[1] + (TALL ? 2 : 0)];
      const hand = last.filter((s) => !/^halo/.test(s.id));
      const gather = hand.map((s) => { const q = at.get(s.id); return q ? { ...s, x: W / 2 - G.w / 2 + q[1] * 1.5, y: cy[q[0]] - q[1] * 1.500, lf: 0.55 } : s; });
      keys.push({ t: t1, d: 0.55, list: gather, fx: { win: 1, warm: 0.25 }, lift: 0.6 });
      const fan = hand.map((s) => {
        const q = at.get(s.id); if (!q) return s;
        const [r, k, n] = q, a = (k - (n - 1) / 2) * (n > 3 ? 10.5 : 12), R = TALL ? 400 : 370, rad = (a * Math.PI) / 180;
        return { ...s, r: a, x: W / 2 - G.w / 2 + Math.sin(rad) * R, y: cy[r] + (1 - Math.cos(rad)) * R, gl: 1 };
      });
      const t2 = t1 + 0.75;
      keys.push({ t: t2, d: 2.1, each: 0.55, ease: "back", delay: (s) => { const q = at.get(s.id); return q ? q[0] * 0.75 + q[1] * 0.17 : 0; }, list: fan, fx: { warm: 0.7, wr: 85, wy: 62 }, lift: 0.5 });
      // And the light passes along the seven, left to right, and settles.
      const t3 = t2 + 2.1;
      keys.push({ t: t3, d: 1.5, fn: (u) => ({ list: fan.map((s) => { const q = at.get(s.id); if (!q) return s; const p = seg(u, q[0] * 0.45 + q[1] * 0.12, q[0] * 0.45 + q[1] * 0.12 + 0.5); return { ...s, lf: Math.sin(Math.PI * p) * 0.55 }; }), fx: { warm: 0.7 + 0.3 * Math.sin(Math.PI * 0.5 * seg(u, 0, 1.2)), wr: lerp(85, 105, seg(u, 0, 1.4)), wy: 62, win: 1 } }) });
      return { keys, length: Math.max(10, t3 + 1.5 + 1.2), still: t3 + 1.4, clock: clock(0.5, 0.42, 0, t1) };
    }
    const t1 = Math.max(3, t + 0.9), order = new Map(end.loose.map((c, k) => [`c${c}`, k]));
    keys.push({ t: t1, d: 0.6, list: last, fx: { loss: 1, dark: 0.36 }, flat: 1 });
    const list = last.map((s) => (order.has(s.id) ? { ...s, f: 1 } : s.g >= 0 || /^halo/.test(s.id) ? { ...s, z: s.z + 9000 } : s));
    keys.push({ t: t1 + 0.9, d: order.size * 0.62 + 0.6, each: 0.6, delay: (s) => (order.has(s.id) ? order.get(s.id) * 0.62 : 0), list, fx: { dark: 0.44 } });
    const over = t1 + 0.9 + order.size * 0.62 + 0.6;
    return { keys, length: Math.max(10, over + 1.8), still: over, clock: clock(0.07, 0, 0, t1) };
  },
};
