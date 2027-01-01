/* Idea 3, "Slam": five fuel rods climb by themselves. Hold a rod to hold it. Let go to slam it. A slam kicks the rods beside it up.
   One fixed step is a sixtieth of a second. Same seed and same touches give the same round. */
{
const S = {
  id: "slam", secs: 60, n: 5, WARM: .5, HOT: .8,
  CREEP: .3,        // how much of its climb a held rod keeps
  KICK: .14, KICKWARM: .05, ROLL: 32, // ticks between slams that still count as one roll
  PAY: { warm: 1, brink: 6 } /* gold pays 2, 3 or 4 by height */, FUSE: 24, FULL: 1050, LAMPS: 4, MULT: [0, 1, 2, 4, 7, 12],
};
const create = (seed) => {
  const r = K.rng(seed * 7919 + 13), n = S.n, phases = [];
  // The deal: every six seconds each rod gets a new climbing speed; surges are announced 1.4 s ahead.
  for (let p = 0; p < 11; p++) { const quick = K.ri(r, 0, n - 1), slow = (quick + K.ri(r, 1, n - 1)) % n; phases.push(Array.from({ length: n }, (_, i) => (i === quick ? .185 : i === slow ? .08 : .1 + r() * .045) * (.75 + p * .105) / 60)); }
  const surges = []; for (let t = 9 * 60; t < 57 * 60; t += K.ri(r, 200, 380)) surges.push({ t, i: K.ri(r, 0, n - 1) });
  return { t: 0, phases, surges, h: Array.from({ length: n }, () => .3 + r() * .35), down: Array(n).fill(false), drop: Array(n).fill(0), kick: Array(n).fill(0), pw: 0, lamps: S.LAMPS, roll: 0, rollAt: -999, last: -1, rolled: 0, full: 0, best: 0, slams: 0, hots: 0, colds: 0, over: null, ev: [], dead: Array(n).fill(0), fuse: Array(n).fill(0), brinks: 0 };
};
const speed = (s, i) => s.phases[Math.min(s.phases.length - 1, Math.floor(s.t / 360))][i];
const slam = (s, i) => {
  const h = s.h[i], brink = s.fuse[i] > 0, zone = h >= S.HOT ? 2 : h >= S.WARM ? 1 : 0; s.slams++; s.h[i] = 0; s.fuse[i] = 0; if (brink) s.brinks++; s.drop[i] = 10;
  let chain = 1;
  if (zone === 2) {
    s.hots++; const live = s.t - s.rollAt <= S.ROLL && !(s.rolled & (1 << i));
    if (live) { s.roll++; s.rolled |= 1 << i; } else { s.roll = 1; s.rolled = 1 << i; }
    s.rollAt = s.t; chain = s.roll; s.best = Math.max(s.best, chain); if (chain === S.n) { s.full++; s.roll = 0; s.rollAt = -999; }
  } else { s.roll = 0; s.rollAt = -999; if (!zone) s.colds++; }
  const got = zone === 2 ? (brink ? S.PAY.brink : 2 + Math.floor((h - S.HOT) / (1 - S.HOT) * 3)) * S.MULT[chain] : zone ? S.PAY.warm : 0; s.pw += got;
  const k = zone === 2 ? S.KICK : zone ? S.KICKWARM : 0;
  if (k) for (const j of [i - 1, i + 1]) if (j >= 0 && j < S.n && !s.dead[j]) s.kick[j] += k;
  s.ev.push(["slam", i, h, zone, chain, got, brink]);
};
/* inp.pads: five true/false, which rods a finger is on now. */
const step = (s, inp) => {
  if (s.over) return; s.ev = []; s.t++;
  for (const q of s.surges) if (q.t === s.t) { if (!s.dead[q.i]) s.kick[q.i] += .2; s.ev.push(["surge", q.i]); }
  for (let i = 0; i < S.n; i++) {
    const now = !!inp.pads[i], was = s.down[i]; s.down[i] = now && !s.dead[i];
    if (s.dead[i]) { s.dead[i]--; s.h[i] = 0; s.kick[i] = 0; continue; }
    if (s.drop[i]) s.drop[i]--;
    if (was && !now) { slam(s, i); continue; }
    if (now && !was) s.ev.push(["grab", i]);
    s.h[i] += speed(s, i) * (now ? S.CREEP : 1);
    if (s.kick[i] > 0) { const d = Math.min(s.kick[i], .03); s.h[i] = Math.min(1, s.h[i] + d); s.kick[i] -= d; }
    if (s.h[i] >= 1) { s.h[i] = 1; if (!s.fuse[i]) s.ev.push(["brink", i]); s.fuse[i]++; }
    if (s.fuse[i] > S.FUSE) { s.fuse[i] = 0; s.h[i] = 0; s.kick[i] = 0; s.dead[i] = 100; s.down[i] = false; s.lamps--; s.roll = 0; s.rollAt = -999; s.ev.push(["blow", i]); if (s.lamps <= 0) { s.over = "melt"; return; } }
  }
  if (s.t >= S.secs * 60) s.over = "held";
};
const score = (s) => { const p = K.line(130, s.pw, S.FULL); return [["Power", p, 130], ["Full rolls", Math.min(30, s.full * 3), 30], ["Lamps left", K.lamps(s, 10, p), 40]]; };
const warn = (s, i) => { const q = s.surges.find(q => q.i === i && q.t > s.t && q.t - s.t < 84); return q ? 1 - (q.t - s.t) / 84 : 0; };

/* Test players. They see the rods a little late and a little wrong, and never have more than two thumbs down.
   beginner: taps the tallest rod once it looks high. good: also holds one rod back and follows a slam with any other rod already in the gold.
   master: holds two, and only starts a roll when it can see where the kicks will carry it. */
const SK = {
  beginner: { see: 27, err: .05, gap: 27, hold: 0, lim: .9, want: 1 },
  good: { see: 17, err: .03, gap: 14, hold: 1, lim: .93, want: 3 },
  master: { see: 11, err: .015, gap: 9, hold: 2, lim: .955, want: 5 },
};
const chainFrom = (h, first, gap, rate) => { h = h.slice(); let done = 0, n = 0, i = first; const order = []; while (i != null && h[i] >= S.HOT + .01) { done |= 1 << i; n++; order.push(i); h[i] = 0; for (const j of [i - 1, i + 1]) if (j >= 0 && j < 5) h[j] += S.KICK; h = h.map((v, j) => v + rate[j] * gap); i = [0, 1, 2, 3, 4].filter(j => !(done & (1 << j)) && h[j] >= S.HOT + .01).sort((a, b) => h[b] - h[a])[0]; } return { n, order }; };
const bot = (kind, seed) => {
  const k = SK[kind], r = K.rng(seed * 31 + 7), hist = [], hit = [-99, -99, -99, -99, -99]; let held = [], wait = 0, run = null, off = [0, 0, 0, 0, 0], tap = null;
  return (s) => {
    hist.push(s.h.slice()); if (hist.length > k.see + 1) hist.shift(); if (s.t % 24 === 0) off = off.map(() => K.gauss(r) * k.err);
    const rate = [0, 1, 2, 3, 4].map(i => speed(s, i) * (held.includes(i) ? S.CREEP : 1));
    const h = s.h.map((now, i) => s.dead[i] ? -1 : s.t - hit[i] <= k.see + 2 ? now : hist[0][i] + off[i] + (kind === "beginner" ? 0 : rate[i] * k.see) + (kind === "master" ? s.kick[i] : 0));
    held = held.filter(i => !s.dead[i]); const out = () => { const pads = Array(5).fill(false); held.forEach(i => pads[i] = true); return { pads }; };
    const go = (i) => { if (held.includes(i)) { held = held.filter(j => j !== i); hit[i] = s.t; tap = null; wait = k.gap; } else { if (held.length >= 2) held = held.slice().sort((a, b) => h[b] - h[a]).slice(0, 1); held.push(i); tap = i; wait = 3; } };
    if (wait > 0) { wait--; return out(); }
    if (tap != null) { if (held.includes(tap)) { go(tap); } tap = null; return out(); }
    const up = [0, 1, 2, 3, 4].sort((a, b) => h[b] - h[a]), lead = up[0];
    if (run && (s.t - run.at > S.ROLL || !run.order.length)) run = null;
    if (run) { const j = run.order[0]; if (h[j] >= S.HOT + .005) { run.order.shift(); run.at = s.t; go(j); } return out(); }
    const soon = (i) => h[i] + (k.want > 1 && warn(s, i) > .25 ? .2 : 0);
    const edge = up.find(i => soon(i) > k.lim);
    if (kind === "beginner") { if (h[lead] > .74 + .12 * r()) go(lead); return out(); }
    let best = { n: 0 }; for (let i = 0; i < 5; i++) { const c = chainFrom(h, i, k.gap + 4, rate); if (c.n > best.n) best = c; }
    if (best.n >= k.want || (edge != null && best.n >= 2 && best.order.indexOf(edge) >= 0 && best.order.indexOf(edge) < 2)) { run = { order: best.order.slice(0, kind === "good" ? 3 : 5), at: s.t }; return out(); }
    if (edge != null) { go(edge); return out(); }
    for (const j of up.filter(i => h[i] > (k.hold > 1 ? .84 : .86)).slice(0, k.hold)) if (!held.includes(j) && held.length < k.hold) { held.push(j); wait = 4; break; }
    return out();
  };
};
const note = (o) => "| gold slams " + (o.reduce((n, s) => n + s.hots, 0) / o.length).toFixed(0) + ", best roll " + (o.reduce((n, s) => n + s.best, 0) / o.length).toFixed(1) + ", power " + (o.reduce((n, s) => n + s.pw, 0) / o.length).toFixed(0);
const roller = (every) => () => { let n = 0; return () => { const c = n++ % (every * 5), pads = Array(5).fill(false); if (c % every < 4) pads[Math.floor(c / every)] = true; return { pads }; }; };
const mindless = { "left to right, slow": roller(50), "left to right, quick": roller(20) };
G.slam = { ...S, S, create, step, score, warn, speed, bot, note, mindless, idle: () => ({ pads: Array(5).fill(false) }) };
}
