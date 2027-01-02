/* Tried and dropped: "Four Rods". Not on the page; kept so the measurement in the README can be repeated.
   Four gauges climb by themselves. Hold one and it stays; let go and its rod slams in.
   Let go inside the bracket and the order is carried out. Slams that land close together are one roll and each pays more than the last. */
{
const S = { secs: 60, n: 4, names: ["Heat", "Power", "Pressure", "Steam"], CREEP: .03, KICK: 7, ROLL: 16, FUSE: 30, FULL: 2400, MULT: [0, 1, 3, 8, 16], WAKE: 14 * 60, LO: 28, HI: 88 };
const create = (seed) => {
  const r = K.rng(seed * 7933 + 29), o = O.deal(r, 4, S.LO, S.HI), phases = [];
  for (let p = 0; p < 11; p++) { const quick = K.ri(r, 0, 3), slow = (quick + K.ri(r, 1, 3)) % 4; phases.push([0, 1, 2, 3].map(i => (i === quick ? 24 : i === slow ? 12 : 15 + r() * 6) * (.72 + .065 * p) / 60)); }
  const last = [0, 1, 2, 3].map(() => K.ri(r, 40, 86));
  return { t: 0, o, phases, last, g: [0, 1, 2, 3].map(i => i === 3 ? 0 : 8 + r() * 20), held: Array(4).fill(false), kick: Array(4).fill(0), red: Array(4).fill(0), dead: Array(4).fill(0), need: Array(4).fill(false), lamps: O.LAMPS, awake: [1, 1, 1, 0], lo: S.LO, hi: S.HI, roll: 0, rollAt: -999, slams: 0, over: null, ev: [] };
};
const speed = (s, i) => s.awake[i] ? s.phases[Math.min(10, Math.floor(s.t / 360))][i] : 0;
const slam = (s, i) => {
  const o = s.o, v = s.g[i]; s.slams++;
  if (o.down) { const e = Math.abs(v - s.last[i]), h = e <= O.CENTRE ? 2 : e <= o.down.half ? 1 : 0; if (v < 20) return; o.down.got[i] = h; o.down.done[i] = true; s.g[i] = 0; s.ev.push(["slam", i, h, 1, 0]); if (o.down.done.every(Boolean)) { s.ev.push(["shutdown", o.down.got]); s.over = "held"; } return; }
  const g0 = s.g.slice(), h = O.hit(s, i, g0); s.g[i] = 0; s.red[i] = 0;
  if (!h) { s.ev.push(["slam", i, 0, 0, 0]); return; }
  s.roll = s.t - s.rollAt <= S.ROLL ? s.roll + 1 : 1; s.rollAt = s.t; const n = Math.min(4, s.roll), got = O.earn(s, O.worth(s, i, h, g0) * S.MULT[n]); O.file(s, i); o.best = Math.max(o.best, n); o.boards[n]++;
  for (const j of [i - 1, i + 1]) if (j >= 0 && j < 4 && s.awake[j] && !s.dead[j]) s.kick[j] += S.KICK; s.ev.push(["slam", i, h, n, got]);
};
/* inp.pads: which gauges a finger is on. */
const step = (s, inp) => {
  if (s.over) return; s.ev = []; s.t++;
  if (s.t === S.WAKE) { s.awake[3] = 1; s.ev.push(["wake", 3]); }
  if (s.t === O.DOWN) { s.held.forEach((h, i) => { if (h) slam(s, i); }); s.o.tickets.fill(null); s.o.down = { half: 4.5, got: [0, 0, 0, 0], done: Array(4).fill(false) }; s.g.fill(0); s.held.fill(false); s.kick.fill(0); s.red.fill(0); s.dead.fill(0); s.need.fill(true); s.ev.push(["down"]); }
  O.tick(s); if (s.over) return;
  for (let i = 0; i < 4; i++) {
    if (!inp.pads[i]) s.need[i] = false; if (s.dead[i]) { s.dead[i]--; s.g[i] = 0; s.kick[i] = 0; s.held[i] = false; continue; } if (s.o.down && s.o.down.done[i]) continue;
    const now = !!inp.pads[i] && !s.need[i] && !!s.awake[i], was = s.held[i]; s.held[i] = now; if (was && !now) { slam(s, i); if (s.over) return; continue; } if (now && !was) s.ev.push(["grab", i]);
    s.g[i] = Math.min(100, s.g[i] + speed(s, i) * (now ? S.CREEP : 1)); if (s.kick[i] > 0) { const d = Math.min(s.kick[i], 1.2); s.g[i] = Math.min(100, s.g[i] + d); s.kick[i] -= d; }
    if (s.g[i] >= 100) { if (++s.red[i] === 1) s.ev.push(["red", i]); if (s.red[i] > S.FUSE) { s.red[i] = 0; s.g[i] = 0; s.dead[i] = 90; s.need[i] = true; s.held[i] = false; s.ev.push(["blow", i]); if (s.o.down) { s.o.down.done[i] = true; } O.lose(s); if (s.over) return; } } else s.red[i] = 0;
  }
  if (s.t >= O.END) s.over = "held";
};
const score = (s) => O.score(s, S.FULL);

/* Made-up players, two thumbs at most. beginner taps a gauge as it comes into its bracket. good holds one back for company. master holds two and times the rest. */
const SK = { beginner: { see: 24, rest: 20, err: 4, thumbs: 1, plan: "tap" }, good: { see: 16, rest: 11, err: 2.4, thumbs: 2, plan: "hold" }, master: { see: 11, rest: 7, err: 1.2, thumbs: 2, plan: "best" } };
const bot = (kind, seed, rule) => {
  const k = SK[kind], plan = rule || k.plan, r = K.rng(seed * 57 + 3), hist = [], hit = Array(4).fill(-99); let on = [], off = [0, 0, 0, 0], rest = 20, let_ = [];
  return (s) => {
    hist.push(s.g.slice()); if (hist.length > k.see + 1) hist.shift(); if (s.t % 30 === 0) off = off.map(() => K.gauss(r) * k.err);
    const g = s.g.map((now, i) => s.t - hit[i] < k.see + 2 ? now : hist[0][i] + off[i] + speed(s, i) * (on.includes(i) ? S.CREEP : 1) * k.see * (kind === "beginner" ? .7 : 1));
    on = on.filter(i => !s.dead[i] && !s.need[i]); const out = () => ({ pads: [0, 1, 2, 3].map(i => on.includes(i)) }), o = s.o;
    if (let_.length) { if (rest-- > 0) return out(); const i = let_.shift(); if (on.includes(i)) { on = on.filter(j => j !== i); hit[i] = s.t; rest = 3; } else { on.push(i); let_.unshift(i); rest = 3; } return out(); }
    if (rest-- > 0) return out();
    const mk = i => o.down ? (o.down.done[i] ? null : s.last[i]) : O.mark(s, i, g), half = i => o.down ? 4.5 : o.tickets[i].half, e = i => { const m = mk(i); return m == null ? null : g[i] - m; }, inn = i => e(i) != null && Math.abs(e(i)) <= half(i) * .75, all = [0, 1, 2, 3].filter(i => s.awake[i] && !s.dead[i] && !(o.down && o.down.done[i]));
    const drop = (l) => { let_ = l; rest = 0; }, grab = i => { if (on.length < k.thumbs && !on.includes(i)) { on.push(i); rest = Math.min(6, k.rest); } };
    // Anything about to blow goes first, in a bracket or not.
    const top = all.find(i => g[i] > (kind === "beginner" ? 90 : 95) && !inn(i) && !on.includes(i)); if (top != null) { if (on.length >= k.thumbs) drop([on[0]]); else drop([top]); rest = 0; return out(); }
    const late = i => e(i) != null && e(i) > half(i) + 2 && !on.includes(i) && g[i] > 20, ready = all.filter(i => inn(i));
    if (o.down || plan === "tap") { const i = ready.find(i => Math.abs(e(i)) < half(i) * .6); if (i != null) { drop([i]); return out(); } const l = all.find(late); if (l != null && !o.down) drop([l]); else if (o.down) { const p = all.filter(i => !on.includes(i) && e(i) != null && e(i) > -2 && e(i) < 4)[0]; if (p != null) grab(p); } rest = Math.min(rest, 3); if (plan === "tap") rest = Math.max(rest, 2); return out(); }
    const fuse = on.some(i => o.tickets[i] && o.tickets[i].left < 50 || e(i) != null && e(i) > half(i) * .7);
    if (plan === "fill") { for (const i of ready) if (!on.includes(i)) { if (on.length < 2) { grab(i); return out(); } drop([i, ...on]); return out(); } if (fuse) drop(on.slice()); return out(); }
    // How soon will the others come into their brackets? Wait for company while it is close.
    const soon = all.filter(i => !on.includes(i) && e(i) != null && !inn(i) && e(i) < 0).map(i => ({ i, t: (-e(i) - half(i) * .4) / speed(s, i) })).sort((a, b) => a.t - b.t), wait = plan === "best" ? 150 : 70;
    const free = ready.filter(i => !on.includes(i)), bound = soon.filter(q => q.t < wait && (!o.tickets[q.i] || o.tickets[q.i].left > q.t + 20));
    if (fuse && on.length) { drop([...free, ...on]); return out(); }
    if (ready.length && (!bound.length || ready.length >= 4)) { drop([...free, ...on.filter(i => inn(i))]); return out(); }
    if (free.length) { if (on.length < k.thumbs) { grab(free[0]); return out(); } const out2 = free.some(i => e(i) > half(i) * .35); if (out2) { drop([...free, ...on]); return out(); } }
    const l = all.find(late); if (l != null && on.length < k.thumbs) drop([l]); return out();
  };
};
const rules = { "tap each one in its bracket": "tap", "hold two, go on the third": "fill" };
const mindless = { "left to right, steady": () => { let n = 0; return () => { const c = n++ % 120, p = Array(4).fill(false); if (c % 30 < 4) p[Math.floor(c / 30)] = true; return { pads: p }; }; } };
G.four = { ...S, S, id: "four", create, step, score, speed, bot, rules, mindless, idle: () => ({ pads: Array(4).fill(false) }) };
}
