/* Idea 2, "Load the Core": seven cells, a tray of three rods. Drop rods into the core. Each has one to three bars.
   A cell's heat is three for each of its own bars and one for each bar next door. 7 to 9 is gold and makes power. 10 or more is white and blows.
   Bars burn away. Everyone is dealt the same rods in the same order, and the same calls from the grid. */
{
const NB = [[1, 2, 3, 4, 5, 6], [0, 2, 6], [0, 1, 3], [0, 2, 4], [0, 3, 5], [0, 4, 6], [0, 5, 1]];
const S = { id: "load", secs: 60, NB, PAY: [0, 0, 0, 0, 0, 0, 0, 1, 2, 4], FUSE: 150, LAMPS: 3, FULL: 950, CALL: 4, BURN0: 340, BURN1: 220, REFILL: 20, SCORCH: 200 };
const create = (seed) => {
  const r = K.rng(seed * 9173 + 11), queue = []; let bag = [];
  for (let i = 0; i < 140; i++) { if (!bag.length) bag = K.shuffle(r, [1, 1, 1, 1, 2, 2, 2, 3, 3, 0]); queue.push(bag.pop()); }
  const calls = []; let at = 240, last = -1; while (at < 3600) { let c; do c = K.ri(r, 0, 6); while (c === last || (c === 0 && r() < .5)); last = c; calls.push({ t: at, c }); at += K.ri(r, 360, 480); }
  const bars = Array(7).fill(0); for (const c of K.shuffle(r, [1, 2, 3, 4, 5, 6]).slice(0, 4)) bars[c] = K.ri(r, 1, 2);
  return { t: 0, queue, qi: 3, tray: queue.slice(0, 3), refill: [0, 0, 0], calls, bars, burn: bars.map(() => r()), heat: Array(7).fill(0), fuse: Array(7).fill(0), scorch: Array(7).fill(0), pw: 0, lamps: S.LAMPS, gold: 0, full: 0, fulls: 0, drops: 0, rate: 0, over: null, ev: [] };
};
const heatOf = (bars, i) => bars[i] ? bars[i] * 3 + NB[i].reduce((n, j) => n + bars[j], 0) : 0;
const call = (s) => { let c = null; for (const q of s.calls) if (q.t <= s.t) c = q; return c; };
const next = (s) => s.calls.find(q => q.t > s.t && q.t - s.t < 120) || null;
const rate = (bars, called) => { let n = 0, g = 0; for (let i = 0; i < 7; i++) { const h = heatOf(bars, i); if (h >= 7 && h <= 9) { g++; n += S.PAY[h] * (i === called ? S.CALL : 1); } } return { rate: n * (g >= 6 ? 2 : 1), gold: g }; };
/* What a drop does to the bars: from a tray rod (0 is coolant) on to a cell, or from one cell to another, or out. */
const apply = (bars, from, to) => {
  const b = bars.slice(); if (from.rod != null) { if (from.rod === 0) { for (const j of [to, ...NB[to]]) b[j] = Math.max(0, b[j] - 1); } else b[to] = Math.min(3, b[to] + from.rod); return b; }
  if (to < 0) { b[from.cell] = 0; return b; } const a = b[from.cell], c = b[to]; b[to] = a; b[from.cell] = c; return b;
};
/* inp.drop: null, or { tray: 0..2, to: cell } or { cell: 0..6, to: cell or -1 for out }. */
const step = (s, inp) => {
  if (s.over) return; s.ev = []; s.t++; const d = inp && inp.drop;
  if (d) {
    if (d.tray != null && s.tray[d.tray] != null && d.to >= 0 && !s.scorch[d.to]) { const rod = s.tray[d.tray], was = s.bars[d.to]; s.bars = apply(s.bars, { rod }, d.to); if (rod) { if (!was) s.burn[d.to] = 1; else s.burn[d.to] = Math.max(s.burn[d.to], .6); } s.tray[d.tray] = null; s.refill[d.tray] = S.REFILL; s.drops++; s.ev.push([rod ? "drop" : "cool", d.to, rod]); }
    else if (d.cell != null && s.bars[d.cell] && d.to !== d.cell && !(d.to >= 0 && s.scorch[d.to])) { const bu = s.burn[d.cell]; s.bars = apply(s.bars, { cell: d.cell }, d.to); if (d.to >= 0) { s.burn[d.cell] = s.burn[d.to]; s.burn[d.to] = bu; } s.drops++; s.ev.push([d.to < 0 ? "out" : "move", d.to < 0 ? d.cell : d.to]); }
  }
  for (let i = 0; i < 3; i++) if (s.tray[i] == null && --s.refill[i] <= 0) s.tray[i] = s.queue[s.qi++ % s.queue.length];
  const burn = 1 / K.lerp(S.BURN0, S.BURN1, s.t / 3600), c = call(s), called = c ? c.c : -1; if (c && c.t === s.t) s.ev.push(["call", called]);
  for (let i = 0; i < 7; i++) { if (s.scorch[i]) s.scorch[i]--; if (s.bars[i]) { s.burn[i] -= burn; if (s.burn[i] <= 0) { s.bars[i]--; s.burn[i] = 1; s.ev.push(["burn", i]); } } }
  for (let i = 0; i < 7; i++) { const h = s.heat[i] = heatOf(s.bars, i); if (h >= 10) { s.fuse[i] += 1 + (h - 10) * .12; if (s.fuse[i] >= S.FUSE) { s.lamps--; s.bars[i] = 0; s.scorch[i] = S.SCORCH; for (const j of NB[i]) { s.bars[j] = Math.max(0, s.bars[j] - 1); s.fuse[j] = 0; } s.fuse[i] = 0; s.ev.push(["blow", i]); if (s.lamps <= 0) { s.over = "melt"; return; } } } else s.fuse[i] = Math.max(0, s.fuse[i] - 5); }
  const q = rate(s.bars, called); s.rate = q.rate; s.gold = q.gold; if (q.gold >= 6) { if (!s.full) { s.fulls++; s.ev.push(["full"]); } s.full = 1; } else s.full = 0; s.pw += q.rate / 60;
  if (s.t >= S.secs * 60) s.over = "held";
};
const score = (s) => { const p = K.line(170, s.pw, S.FULL); return [["Power", p, 170], ["Lamps left", K.lamps(s, 10, p), 30]]; };
/* Test players. Each sees the core, thinks, then drags. beginner fills gaps and only cools what is already white. good takes the drop that pays most right now.
   master takes the drop that pays most over the next few seconds, bars burning, and gets ready for the next call. */
const SK = { beginner: { think: 62, drag: 40, slip: .25 }, good: { think: 34, drag: 30, slip: .08 }, master: { think: 15, drag: 23, slip: .02 } };
const ahead = (s, bars, burn, ticks, k, plans) => { const b = bars.slice(), u = burn.slice(), c = call(s), n = plans ? next(s) : null, rt = 1 / K.lerp(S.BURN0, S.BURN1, s.t / 3600); let v = 0, hot = s.fuse.slice(); const dt = 15; for (let t = 0; t < ticks; t += dt) { for (let i = 0; i < 7; i++) if (b[i]) { u[i] -= rt * dt; if (u[i] <= 0) { b[i]--; u[i] = 1; } } const cc = n && s.t + t >= n.t ? n.c : c ? c.c : -1; v += rate(b, cc).rate * dt / 60; for (let i = 0; i < 7; i++) if (heatOf(b, i) >= 10) { hot[i] += dt; if (hot[i] >= S.FUSE - 30) return v - 60; } } return v + b.reduce((a, x) => a + x, 0) * k; };
const bot = (kind, seed) => {
  const k = SK[kind], r = K.rng(seed * 53 + 9); let wait = 50, plan = null;
  return (s) => {
    if (wait-- > 0) return { drop: null }; if (plan) { const d = plan; plan = null; wait = k.think * (.8 + r() * .5); if (d.to >= 0 && r() < k.slip) d.to = NB[d.to][Math.floor(r() * NB[d.to].length)]; return { drop: d }; }
    const acts = []; for (let i = 0; i < 3; i++) if (s.tray[i] != null) for (let c = 0; c < 7; c++) if (!s.scorch[c]) acts.push({ tray: i, to: c }); for (let a = 0; a < 7; a++) if (s.bars[a]) { for (let c = a + 1; c < 7; c++) if (!s.scorch[c] && !s.scorch[a]) acts.push({ cell: a, to: c }); acts.push({ cell: a, to: -1 }); }
    let best = null, bv = -1e9;
    if (kind === "beginner") { const white = s.heat.findIndex(h => h >= 10); if (white >= 0 && r() < .7) best = s.tray.indexOf(0) >= 0 ? { tray: s.tray.indexOf(0), to: white } : { cell: white, to: -1 }; else { const gaps = [0, 1, 2, 3, 4, 5, 6].filter(c => !s.scorch[c]).sort((a, b) => s.heat[a] - s.heat[b] + (r() - .5) * 4); const t = [0, 1, 2].filter(i => s.tray[i]); if (t.length && s.heat[gaps[0]] < 7) best = { tray: t[Math.floor(r() * t.length)], to: gaps[0] }; } }
    else { const base = ahead(s, s.bars, s.burn, kind === "good" ? 150 : 260, kind === "good" ? .15 : .5, kind === "master"); bv = base + (kind === "good" ? .1 : .4); for (const a of acts) { const b = apply(s.bars, a.tray != null ? { rod: s.tray[a.tray] } : { cell: a.cell }, a.to), u = s.burn.slice(); if (a.to >= 0 && a.tray != null && !s.bars[a.to]) u[a.to] = 1; const v = ahead(s, b, u, kind === "good" ? 150 : 260, kind === "good" ? .15 : .5, kind === "master") + r() * .1; if (v > bv) { bv = v; best = a; } } }
    if (!best) { wait = 12; return { drop: null }; } plan = { ...best }; wait = k.drag; return { drop: null };
  };
};
const note = (o) => "| power " + (o.reduce((n, s) => n + s.pw, 0) / o.length).toFixed(0) + ", full cores " + (o.reduce((n, s) => n + s.fulls, 0) / o.length).toFixed(1) + ", drops " + (o.reduce((n, s) => n + s.drops, 0) / o.length).toFixed(0);
const mindless = { "first rod, round and round": () => { let n = 0; return () => (++n % 50 ? { drop: null } : { drop: { tray: (n / 50) % 3, to: 1 + (n / 50) % 6 } }); } };
G.load = { ...S, S, create, step, score, heatOf, call, next, rate, apply, bot, note, mindless, idle: () => ({ drop: null }) };
}
