/* Summit: three peaks on one table, the run laid out as it is built, the stock with the next card showing behind it. */
const G = (() => {
  const s = 36, w = TALL ? 64 : 50, h = w * 1.4, x0 = Math.floor((W - 9 * s - w) / 2), v = TALL ? 82 : 61, y0 = TALL ? 63 : 60;
  const trailY = TALL ? 472 : 358, pileY = TALL ? 662 : 512, peek = TALL ? 38 : 30;
  return { s, w, h, x0, v, y0, trailY, pileY, peek, newX: W / 2 + (TALL ? 34 : 34), stockX: W / 2 - w - (TALL ? 34 : 36), parkX: W / 2 + (TALL ? 34 : 36) };
})();
/**
 * Where peak card i lies. Each peak's cards draw in towards its middle, so the three stand apart. Once a card of a peak's
 * row is free, that row opens to the front row's spacing, so every card a finger can want shows at least 36 px.
 */
function place(i, open) {
  const { s, w, x0, y0, v } = G, row = i < 3 ? 0 : i < 9 ? 1 : i < 18 ? 2 : 3;
  if (row === 3) return { row, peak: Math.min(2, Math.floor((i - 18) / 3.34)), x: x0 + (i - 18) * s, y: y0 + 3 * v };
  const n = row + 1, first = [0, 3, 9][row], k = Math.floor((i - first) / n), j = (i - first) % n;
  const first3 = first + k * n;
  const wide = open && Array.from({ length: n }, (_, q) => first3 + q).some((q) => open[q]);
  const mid = x0 + w / 2 + (3 * k + 1.5) * s, step = wide ? s : row === 2 ? (3 * s - w - (TALL ? 1 : 5)) / 2 : TALL ? 26 : 29;
  return { row, peak: k, x: mid + (j - (n - 1) / 2) * step - w / 2, y: y0 + row * v };
}
function table(p, o = {}) {
  const { w, h } = G, out = [];
  const put = (c, x, y, z, more = {}) => out.push(cardSprite(c, { x, y, w, z, lay: "xl", ...more }));
  // The three places on the felt: the park's shows until a card lies on it.
  out.push(box("park", "slot", "", { x: G.parkX, y: G.pileY, w, h, z: 1, tap: "park" }));
  // The peaks.
  p.tab.forEach((c, i) => { if (p.gone[i]) return; const q = place(i, p.open ?? p.free.map((f, k) => f || (p.gone[k] ? 1 : 0))); put(c, q.x, q.y, 100 + q.row * 40 + i, { sh: p.free[i] ? 0 : 1, gl: p.play[i] && !o.over ? 0.85 : 0, tap: p.free[i] ? "front card" : "" }); });
  // The discard: the pile, and the run laid out along the table to its newest card.
  const pile = p.used.slice(-3), n = p.run.length;
  pile.forEach((c, i) => put(c, G.newX + (i - pile.length + 1) * 2.5, G.trailY - (i - pile.length + 1) * -1.5, 20 + i, { r: [-3, 2.5, 0].slice(3 - pile.length)[i] }));
  const step = Math.min(TALL ? 33 : 31, (G.newX - 8) / Math.max(1, n - 1));
  p.run.forEach((c, i) => put(c, G.newX - (n - 1 - i) * step, G.trailY, 40 + i));
  if (p.parked >= 0) put(p.parked, G.parkX, G.pileY, 30, { tap: "park", gl: 0 });
  // The stock: the next card stands out behind it.
  if (p.next >= 0) put(p.next, G.stockX, G.pileY - G.peek, 10);
  if (p.stock > 0) out.push({ ...cardSprite(-1, { x: G.stockX, y: G.pileY, w, z: 12, f: 1, lay: "xl", thick: Math.ceil(p.stock / 6), tap: "stock" }), id: "stock", c: 0 });
  out.push(box("draws", "ctr", `${p.turns}<small>/${p.par}</small>`, { x: G.stockX + w / 2 - 28, y: G.pileY + h + 13, w: 56, h: 28, z: 15 }));
  return out;
}
const byId = (list) => new Map(list.map((s) => [s.id, s]));
window.GAME_DEF = {
  size: `${G.w} x ${G.h}`,
  still(st) { const p = S[st]; return { list: table(p), fx: { score: p.score, time: st === "start" ? 1 : 0.46 } }; },
  clip(kind) {
    const plays = S[kind], keys = [{ t: 0, d: 0, list: table(plays[0]), fx: { score: plays[0].score } }];
    let t = 0.5;
    const gap = kind === "win" ? 0.55 : 0.85;
    plays.slice(1).forEach((p) => { keys.push({ t, d: 0.42, list: table(p), fx: { score: p.score } }); t += gap; });
    const end = plays[plays.length - 1], last = table(end, { over: true }), stop = t - gap + 0.42;
    if (kind === "win") {
      // The run squares up, then the 28 cards come back and build the three peaks, foot to top.
      const t1 = stop + 0.35;
      const run = last.map((s) => (end.run.includes(s.c) && s.kind === "card" ? { ...s, x: G.newX, gl: 0 } : s));
      keys.push({ t: t1, d: 0.5, list: run, fx: { win: 1 }, flat: 1 });
      const order = [...Array(28).keys()].sort((a, b) => place(b).row - place(a).row || place(a).x - place(b).x), rank = new Map(order.map((i, k) => [i, k]));
      const built = (gl) => {
        const home = new Map(end.tab.map((c, i) => [c, i]));
        const rest = run.filter((s) => !(s.kind === "card" && s.id !== "stock" && home.has(s.c)));
        return rest.concat(end.tab.map((c, i) => { const q = place(i); return cardSprite(c, { x: q.x, y: q.y, w: G.w, z: 100 + q.row * 40 + i, lay: "xl", gl: gl(i, q), from: { x: G.newX, y: G.trailY, op: 1, sc: 1, z: 40 } }); }));
      };
      const idx = new Map(end.tab.map((c, i) => [`c${c}`, i]));
      const b0 = built(() => 0), t2 = t1 + 0.6;
      // Cards still waiting for their turn lie squared on the pile.
      keys.push({ t: t2 - 0.02, d: 0.02, list: b0.map((s) => (idx.has(s.id) ? { ...s, x: G.newX, y: G.trailY, z: 40 + (28 - rank.get(idx.get(s.id))), ns: rank.get(idx.get(s.id)) < 26 ? 1 : 0 } : s)), fx: {}, flat: 1 });
      keys.push({ t: t2, d: 2.5, each: 0.5, delay: (s) => (idx.has(s.id) ? rank.get(idx.get(s.id)) * 0.074 : 0), list: b0, fx: { warm: 0.35, wr: 80, wy: 30 }, lift: 0.8 });
      // Then the light climbs each peak to its top card.
      const t3 = t2 + 2.55;
      const lit = built((i, q) => [1, 0.55, 0.3, 0.3][q.row]).concat([0, 1, 2].map((k) => { const q = place(k); return box(`glow${k}`, "glow", "", { x: q.x + G.w / 2 - 125, y: q.y + G.h / 2 - 125, w: 250, h: 250, z: 90, op: 1 }); }));
      const climb = (s) => { const g = /^glow(\d)/.exec(s.id); if (g) return +g[1] * 0.42 + 0.5; if (!idx.has(s.id)) return 0; const i = idx.get(s.id), q = place(i), pk = q.row === 3 ? Math.min(2, Math.max(0, Math.round((q.x - G.x0) / G.s / 3 - 0.5))) : q.peak; return pk * 0.42 + (3 - q.row) * 0.16; };
      keys.push({ t: t3, d: 1.9, each: 0.4, delay: climb, list: lit, fx: { warm: 1, wr: 95, wy: 26 }, flat: 1 });
      return { keys, length: 11, still: t3 + 1.9, clock: clock(0.42, 0.3, 0, stop) };
    }
    // The buzzer: the lamp goes down, and what is left turns over from the front row up.
    const t1 = Math.max(stop + 0.7, 3.2);
    keys.push({ t: t1, d: 0.6, list: last, fx: { loss: 1, dark: 0.4 }, flat: 1 });
    const left = end.tab.map((c, i) => [c, i]).filter(([, i]) => !end.gone[i]).sort((a, b) => place(b[1]).row - place(a[1]).row || a[1] - b[1]);
    const turn = new Map(left.map(([c], k) => [`c${c}`, k]));
    const played = new Set(end.run.map((c) => `c${c}`).concat(`c${end.top}`));
    const down = last.map((s) => (turn.has(s.id) ? { ...s, f: 1, sh: 0, gl: 0 } : played.has(s.id) ? { ...s, z: s.z + 9000 } : s));
    keys.push({ t: t1 + 0.6, d: left.length * 0.26 + 0.5, each: 0.45, delay: (s) => (turn.has(s.id) ? turn.get(s.id) * 0.26 : 0), list: down, fx: { dark: 0.5 } });
    const over = t1 + 0.6 + left.length * 0.26 + 0.5;
    return { keys, length: Math.max(10, over + 1.6), still: over, clock: clock(0.09, 0, 0, t1) };
  },
};
