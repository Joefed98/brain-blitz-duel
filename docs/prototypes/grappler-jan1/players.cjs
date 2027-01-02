/**
 * Made-up players for the Grappler prototype. They play through the same one thumb as a person: held or not, and how far it has pulled.
 * measure.cjs runs them.
 * They are not people. Each looks ahead by trying moves on a copy of the rules, then its thumb lands early or late by its own amount.
 */
const S = typeof GrapplerSim !== "undefined" ? GrapplerSim : require("./sim.cjs");
const { AIR, ROPE, RUNNING, PLANTED, HELD, DONE } = S;
const KIND = {
  // sd: how far out the thumb is, in ticks. depth: how many holds ahead it looks. wide: how many of its best ideas it follows up.
  best: { sd: 0, depth: 3, wide: 5, fuzz: 0, fine: 2, pump: 1, turns: 3 },
  master: { sd: 2.1, depth: 2, wide: 6, fuzz: 10, fine: 2, pump: 1, turns: 3 },
  good: { sd: 2.6, depth: 2, wide: 3, fuzz: 60, fine: 4, pump: 0.75, turns: 0, pullSd: 5, react: 5 },
  beginner: { sd: 9, depth: 0 },
};
const W = { rate: 8, energy: 3, high: 0.85 }; // what a tick and a bit of speed are worth in distance, for the look ahead
const near = (q) => (q.mode === ROPE ? 0.5 * (q.len * q.om) ** 2 : 0.5 * (q.vx * q.vx + q.vy * q.vy));
function worth(q, t) { const fwd = q.mode === ROPE ? (q.om >= 0 ? 1 : 0.55) : q.vx >= 0 ? 1 : 0.3; return q.x - W.rate * t + W.energy * (near(q) * fwd + W.high * S.G * (S.WATER - Math.max(60, q.y))) - (q.mode === HELD ? 1500 : 0); }
const THUMB = 8; // ticks a thumb takes to pull the rope right in

/** Every way on from here: [{acts:[[tick, down, pull]], s, t}] up to the next hold, foothold or fall. */
function ways(s0, k, no) {
  const out = [], t0 = s0.tick, done = (acts, s) => out.push({ acts, s, t: s.tick - t0 });
  const air = (acts, s, room = 170) => {
    // Thumb up through the air; every few ticks, what if he threw the rope now?
    const first = s.tick;
    for (let n = 1; n < room; n++) {
      if (n >= 3 && (n % k.fine === 1 || k.fine === 1) && S.target(s)) { const q = S.copy(s); S.step(q, { down: true, pull: 0 }); if (q.mode === ROPE) done([...acts, [s.tick + 1, true, 0]], q); }
      S.step(s, { down: false, pull: 0 });
      if (s.mode !== AIR) { if (no.feet && (s.mode === PLANTED || (s.mode === RUNNING && s.c.plats[s.on].kind === "branch"))) { /* no springing: he slides off or runs off */ } done(acts, s); return; }
      if (s.tick - first > room) break;
    }
  };
  if (s0.mode === ROPE) {
    const wheel = s0.c.rings[s0.ring].kind === S.WHEEL; let plan = 0;
    for (const pump of no.pump || !(k.pumpNow ?? 1) ? [null] : [null, -0.42, -0.2]) {
      const idx = ++plan, s = S.copy(s0), pulled = []; let at = -1, back = 0, prev = -9e9;
      for (let n = 1; n < (wheel ? 200 : 150); n++) {
        if (pump !== null && at < 0 && s.om > 0 && s.th > pump) { at = s.tick + 1; pulled.push([at, true, 1]); }
        S.step(s, { down: true, pull: at < 0 ? 0 : Math.min(1, (s.tick + 1 - at + 1) / THUMB) });
        if (s.mode !== ROPE) { done(pulled.slice(), s); break; }
        if (s.turns > (no.over ? 0 : k.turns)) break;
        if (no.over && wheel && s.th > 1.75) break;
        const up = s.om > 0 && (s.th > -0.12 || s.turns > 0), vy = -s.om * Math.sin(s.th), vx = s.om * Math.cos(s.th);
        if (s.om < 0 && prev >= 0) { back++; if (back > 1) break; }
        prev = s.om;
        if (up && vx > 0 && (s.turns > 0 ? vy < 0 : true) && n % (s.turns ? 1 : k.fine) === 0 && (!no.timing || s.th > 0.6)) { const q = S.copy(s), acts = [...pulled, [s.tick + 1, false, 0]], from = out.length, every = s.turns ? 1 : k.fine; S.step(q, { down: false, pull: 0 }); if (q.mode === AIR) air(acts, q); else done(acts, q); for (let i = from; i < out.length; i++) { out[i].go = idx * 1000 + n; out[i].every = every; } if (no.timing) break; }
      }
    }
  } else if (s0.mode === PLANTED) {
    if (!no.feet) { const s = S.copy(s0); S.step(s, { down: false }); S.step(s, { down: true }); const a = [[s0.tick + 2, true, 0], [s0.tick + 4, false, 0]]; S.step(s, { down: true }); S.step(s, { down: false }); air(a, s); }
    else { const s = S.copy(s0); while (s.mode === PLANTED) S.step(s, { down: false }); air([], s); }
  } else if (s0.mode === RUNNING) {
    const s = S.copy(s0), p = s.c.plats[s.on], noLeap = no.feet && p.kind === "branch";
    for (let n = 0; n < 260; n++) {
      const end = (p.x1 - s.x) / Math.max(1, s.vx);
      if (!noLeap && s.vx > 2.5 && (n % 14 === 7 || (end < 5 && end >= 3.5))) { const q = S.copy(s), a = [[s.tick + 1, true, 0], [s.tick + 3, false, 0]]; S.step(q, { down: true }); S.step(q, { down: true }); S.step(q, { down: false }); if (q.mode === AIR) air(a, q); else done(a, q); }
      S.step(s, { down: false });
      if (s.mode === AIR && s.since < 2 && s.vy < -5) { done([], s); break; }
      if (s.mode !== RUNNING) { if (s.mode === AIR) air([], s); else done([], s); break; }
    }
  } else if (s0.mode === AIR) { const s = S.copy(s0); if (s.down) S.step(s, { down: false }); if (s.mode === AIR) air([], s); else done([], s); }
  return out;
}
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());

function choose(s, k, no, r, depth) {
  const list = ways(s, k, no); if (!list.length) return null;
  for (const w of list) { w.v = worth(w.s, w.t) + (k.fuzz ? gauss(r) * k.fuzz : 0); }
  // A good player knows his own thumb: letting go here is only worth it if a tick or two either side is worth something too.
  if (k.sd && s.mode === ROPE) {
    const best = new Map(); for (const w of list) if (w.go) { const key = w.go; if (!(best.get(key) > w.v)) best.set(key, w.v); }
    for (const w of list) if (w.go) { const step = Math.max(1, Math.round(k.sd / (w.every || 1))) * (w.every || 1), lo = best.get(w.go - step) ?? w.v - 250, hi = best.get(w.go + step) ?? w.v - 250; w.v = 0.5 * w.v + 0.25 * (Math.min(w.v, lo) + Math.min(w.v, hi)); }
  }
  list.sort((a, b) => b.v - a.v);
  if (depth <= 1) return list[0];
  // Different holds first, so that the ideas followed up are different ones.
  const seen = new Map(), pick = [];
  for (const w of list) { const key = w.s.mode * 1e4 + (w.s.mode === ROPE ? w.s.ring : w.s.on), n = seen.get(key) || 0; if (n >= 2) continue; seen.set(key, n + 1); pick.push(w); if (pick.length >= k.wide) break; }
  let best = pick[0], bv = -1e9;
  for (const w of pick) { if (w.s.mode === DONE) { const v = w.s.x - W.rate * w.t + 5000; if (v > bv) { bv = v; best = w; } continue; } const next = choose(w.s, { ...k, fine: 4, wide: 3, fuzz: 0 }, no, r, depth - 1); const v = next ? next.v - W.rate * w.t : w.v - 3000; if (v > bv) { bv = v; best = w; } }
  return { ...best, v: bv };
}

/** A player: give it the state each tick, it gives back what its thumb does. */
function player(name, seed = 1, no = {}) {
  const k = { ...KIND[name] }, r = S.rng(seed * 7919 + name.length);
  if (name === "beginner") return beginner(r, k);
  let acts = [], mark = "", pullAt = -1, down = false, planAt = 0;
  return (s) => {
    const now = `${s.mode}:${s.ring}:${s.on}:${s.falls}:${s.trunk}:${s.n.catches}:${s.n.kicks}:${s.turns}`;
    if (now !== mark || (!acts.length && s.tick > planAt + 24 && s.mode !== HELD)) {
      // Something changed under him: look again. The last press or lift is already on its way.
      mark = now; planAt = s.tick;
      if (k.pump < 1) k.pumpNow = r() < k.pump ? 1 : 0;
      const w = s.mode === HELD || s.mode === DONE ? null : choose(s, k, no, r, k.depth);
      acts = []; pullAt = -1;
      if (w) { let t = s.tick + (k.react && s.mode !== PLANTED && s.mode !== ROPE ? Math.round(k.react * r()) : 0); for (const [at, d, p] of w.acts) { const sd = p ? k.pullSd || k.sd : d && s.mode === PLANTED ? k.sd * 0.8 : k.sd; t = Math.max(t + 1, Math.round(at + gauss(r) * sd)); acts.push([t, d, p]); } }
      if (s.mode === AIR && down) down = false;
      if (s.mode === ROPE) down = true;
    }
    while (acts.length && acts[0][0] <= s.tick + 1) { const [, d, p] = acts.shift(); down = d; if (p) pullAt = s.tick; if (!d) pullAt = -1; if (!p && d !== s.down) break; }
    return { down, pull: pullAt >= 0 ? Math.min(1, (s.tick + 1 - pullAt) / THUMB) : 0 };
  };
}
/** Someone's first goes: no look ahead, catches when the ring lights, lets go somewhere on the way up, jumps when the edge is close. */
function beginner(r, k) {
  let key = "", at = 0, down = false, aim = 0, pull = false;
  return (s) => {
    const now = `${s.mode}:${s.ring}:${s.on}:${s.falls}:${s.n.catches}:${s.trunk}`;
    if (now !== key) {
      key = now; at = 0;
      if (s.mode === ROPE) { aim = 0.5 + gauss(r) * 0.32; pull = r() < 0.12; at = 0; }
      if (s.mode === RUNNING) { aim = 30 + Math.abs(gauss(r)) * 55; down = false; }
      if (s.mode === PLANTED) { at = s.tick + 9 + gauss(r) * k.sd; down = false; }
      if (s.mode === AIR) { down = false; at = s.tick + 10 + Math.abs(gauss(r)) * k.sd * 1.5; }
    }
    if (s.mode === ROPE) { down = true; if ((s.th > aim && s.om > 0) || (s.since > 130 && s.om > 0 && s.th > 0.1) || (s.om > 0 && s.len * s.om < 1.2 && s.th > 0.25)) down = false; if (!down && r() < 0.03) down = true; return { down, pull: pull && s.th > -0.4 ? 1 : 0 }; }
    if (s.mode === PLANTED) { if (s.tick >= at) down = true; return { down, pull: 0 }; }
    if (s.mode === AIR) { if (!down && s.tick > at && S.target(s)) { down = true; } return { down, pull: 0 }; }
    if (s.mode === RUNNING) {
      const p = s.c.plats[s.on]; let d = p.x1 - s.x;
      for (const b of S.strip(s.c, s.x).solids) if (b.kind === "log" && b.x0 > s.x && Math.abs(b.y1 - p.y) < 1) d = Math.min(d, b.x0 - s.x - 40);
      // Sometimes he sees a low ring and goes for it.
      const q = S.target(s, s.x + 60, s.y - 70); if (q && r() < 0.012) { down = !down; return { down, pull: 0 }; }
      if (d < aim && !s.down) down = true; else if (s.down && r() < 0.3) down = false;
      return { down, pull: 0 };
    }
    return { down: false, pull: 0 };
  };
}
function play(name, seed, opt = {}) {
  let c = opt.course || S.course(seed); if (opt.no && opt.no.top) c = S.without(c, (q) => q.tier === "top" || q.tier === "up"); const s = S.start(c, { limit: opt.limit || S.CLOCK, quiet: !opt.events }); s.n = { ...s.n };
  if (!opt.events) s.events = [];
  const think = player(name, seed + (opt.salt || 0), opt.no || {}); const log = [];
  let d = false, p = 0;
  while (s.mode !== DONE) { const i = think(s); const q = Math.round(i.pull * 20) / 20; if (opt.log && (i.down !== d || q !== p)) { log.push([s.tick, i.down ? 1 : 0, q]); d = i.down; p = q; } S.step(s, { down: i.down, pull: q }); if (opt.each) opt.each(s); }
  s.log = log; return s;
}
const mid = (a, f = 0.5) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * f))]; };
const api = { W, KIND, player, play, mid };
if (typeof module !== "undefined" && module.exports) module.exports = api; else globalThis.GrapplerPlayers = api;
