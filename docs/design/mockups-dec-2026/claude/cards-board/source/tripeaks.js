/* Summit: three peaks with clear felt between them, the front row right across, and below it the two largest cards on the table. */
const G = (() => {
  const w = TALL ? 62 : 58, h = w * 1.4, m = 4, front = (W - 2 * m - w) / 9, gap = 12, step = ((W - 2 * m - 2 * gap) / 3 - w) / 2, D = w + 2 * step + gap;
  const v = TALL ? 80 : 72, y0 = TALL ? 72 : 61, big = TALL ? 146 : 134, bh = big * 1.4, peek = TALL ? 86 : 58;
  const by = TALL ? 530 : 667 - 24 - bh, sx = 8, px = sx + big + 10, side = (W - 4 + px + big) / 2 - w / 2 + 1;
  return { w, h, m, front, step, D, v, y0, big, bh, peek, by, sx, px, side };
})();
const mid = (k) => W / 2 + (k - 1) * G.D;
function place(i) {
  const row = i < 3 ? 0 : i < 9 ? 1 : i < 18 ? 2 : 3, y = G.y0 + row * G.v;
  if (row === 3) return { row, peak: Math.min(2, Math.floor((i - 18) / 3.34)), x: G.m + (i - 18) * G.front, y };
  const n = row + 1, j = (i - [0, 3, 9][row]) % n, peak = Math.floor((i - [0, 3, 9][row]) / n);
  return { row, peak, x: mid(peak) + (j - (n - 1) / 2) * G.step - G.w / 2, y };
}
/**
 * A cleared peak: its summit is a card of gold foil in its own light. At the finish the light climbs from the peak's foot
 * (`climb` 0–1) and every place it reaches turns to foil, until the whole peak stands in gold.
 */
let nth = 0;
function lit(k, climb = 0) {
  const cx = mid(k), foot = G.y0 + 2 * G.v + G.h, id = `lp${nth++}`, out = [], a = 0.35 + 0.65 * climb;
  out.push(box("fill", `<svg width="${W}" height="${H}" style="mix-blend-mode:screen;opacity:${n1(a)}"><defs>
    <linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${foot + 40}" x2="0" y2="${G.y0}"><stop offset="0" stop-color="#F2B84C" stop-opacity="${climb ? 0.42 : 0}"/><stop offset=".5" stop-color="#FFC865" stop-opacity="${climb ? 0.6 : 0.12}"/><stop offset="1" stop-color="#FFE9B0" stop-opacity=".9"/></linearGradient>
    <filter id="${id}b" x="-40%" y="-30%" width="180%" height="170%"><feGaussianBlur stdDeviation="13"/></filter></defs>
    <path d="M${cx} ${G.y0 - 34}L${cx + G.D * 0.56} ${foot + 16}H${cx - G.D * 0.56}Z" fill="url(#${id})" filter="url(#${id}b)"/></svg>`, 0, 0, W, H, 6));
  // Six places, lit in the order the light meets them; the one it has just met still flares.
  const six = [...Array(18).keys()].filter((i) => place(i).peak === k).sort((p, q) => place(q).row - place(p).row || p - q);
  six.forEach((i, n) => {
    const q = place(i), on = q.row === 0 || climb * 6 > n, fresh = climb < 1 && Math.ceil(climb * 6) - 1 === n;
    if (!on) return;
    if (fresh) out.push(glow(q.x + G.w / 2, q.y + G.h / 2, 74, 0.95, 59));
    out.push(back(q.x, q.y, G.w, 60 + q.row * 8 + i - [0, 3, 9][q.row], { gold: 1, lf: fresh ? 0.5 : 0, f: 1, gl: fresh ? 1 : q.row === 0 ? 0.55 : 0 }));
  });
  if (climb >= 1) out.push(glow(cx, G.y0 + G.h * 0.42, 92, 0.5, 5));
  return out;
}
function table(p, o = {}) {
  const { w, h, big, bh, by, sx, px, side, peek } = G, out = [];
  p.tab.forEach((c, i) => {
    if (p.gone[i] || o.hide === i || p.parked === c) return;
    const q = place(i), dusk = o.dusk ? clamp((q.y + h * 1.2 - o.dusk) / (h * 1.2)) : 0;
    out.push(card(c, q.x, q.y, w, 100 + q.row * 40 + i, { lay: "xl", sh: Math.max(p.free[i] ? 0 : 0.88, dusk), deep: o.deep, tap: p.free[i] ? "peak card" : "" }));
  });
  if (p.next >= 0) out.push(card(p.next, sx, by - peek, big, 20, { lay: "mid" }));
  if (p.stock > 0) out.push(back(sx, by, big, 22, { thick: Math.ceil(p.stock / 6), tap: "stock" }));
  else out.push(box("slot", "", sx, by, big, bh, 5));
  out.push(box("ctr", `${p.turns}<small>/ ${p.par}</small>`, sx + big / 2 - 33, by + bh - 17, 66, 28, 30));
  const pile = Math.min(3, p.used.length + p.run.length - 1);
  out.push(card(p.top, px, by, big, 24, { lay: "mid", thick: pile, tap: "played pile" }));
  out.push(box("ctr", `<span style="font-size:16px">Run ${p.run.length}</span>`, side + w / 2 - 31, by + 2, 62, 28, 30));
  if (p.parked >= 0) out.push(card(p.parked, side, by + bh - h, w, 26, { lay: "xl", tap: "parked card" }));
  else out.push(box("slot", "", side, by + bh - h, w, h, 5, { tap: "park" }));
  return out;
}
const PEAKS = [0, 1, 2], clearedPeak = (p, k) => p.tab.every((_, i) => p.gone[i] || place(i).row === 3 || place(i).peak !== k);
window.scene = (st) => {
  if (st === "start" || st === "mid") return { list: table(S[st]), score: S[st].score, time: st === "start" ? 1 : 0.55 };
  const end = S.win[6], z = S.win[5];
  // Win: the last card crosses to the pile, then each peak lights in turn from the front row to its summit.
  if (st === "win-1") {
    const i = z.gone.indexOf(0), q = place(i), a = { x: q.x, y: q.y, w: G.w, h: G.h }, b = { ...card(z.tab[i], G.px, G.by, G.big, 40), r: 0 };
    return { list: [...table(z, { hide: i }), ...PEAKS.filter((k) => clearedPeak(z, k)).flatMap((k) => lit(k)), fly(a, b, 0.46, { lay: "xl", r: 11 })], score: z.score, time: 0.31 };
  }
  if (st === "win-2") return { list: [...table(end), ...lit(0, 1), ...lit(1, 0.75), ...lit(2, 0.17)], score: 200, time: 0.3 };
  if (st === "win-3") return { list: [...table(end), ...PEAKS.flatMap((k) => lit(k, 1))], score: 200, time: 0.3 };
  // Loss, the clock: shadow climbs the peaks still standing, and nothing moves; the peak that was cleared stands in gold.
  const e = S.loss[3], n = +st.slice(-1), done = PEAKS.filter((k) => clearedPeak(e, k));
  return { list: [...table(e, { dusk: [0, G.y0 + 2.1 * G.v, 1][n - 1], deep: n === 3 ? 0.42 : 0 }), ...done.flatMap((k) => lit(k, [0, 0.5, 1][n - 1]))], score: e.score, time: 0 };
};
