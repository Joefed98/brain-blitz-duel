// Knock One Out: a word in neon. Smash a letter; what is left must still be a word. Six signs. Read the way down, then run it.
(function () {
  const G = globalThis.JZ, W = G.WORDS;
  const LV = [{ gap: 110, loose: true }, { gap: 95 }, { gap: 80 }, { gap: 72 }];
  const LEN = 80 * 60; let ok = null; const memo = {};
  const words = () => ok || (ok = new Set(W.list.split(" ")));
  const kids = (w) => { const o = []; for (let i = 0; i < w.length; i++) { const k = w.slice(0, i) + w.slice(i + 1); if (words().has(k) && !o.some((q) => q.w === k)) o.push({ i, w: k }); } return o; };
  const depth = (w) => (w in memo ? memo[w] : (memo[w] = kids(w).reduce((m, k) => Math.max(m, 1 + depth(k.w)), 0)));
  // the way down as the reveal tells it: familiar words wherever they go just as far
  const rare = () => ok2 || (ok2 = new Set(W.rare.split(" "))); let ok2 = null;
  function wayDown(w) { const best = (x) => { const need = depth(x); if (!need) return [0, [x]]; let b = null; for (const k of kids(x)) if (depth(k.w) === need - 1) { const [c, l] = best(k.w), q = c + (rare().has(k.w) ? 1 : 0); if (!b || q < b[0]) b = [q, l]; } return [b[0], [x, ...b[1]]]; }; return best(w)[1]; }
  function deal(seed, level) {
    const r = G.rng(seed * 2887 + level * 79 + 13), all = r.shuffle(W.signs[level].split(" ").filter((w) => w !== "startling")), signs = all.slice(0, 6);
    signs.sort((a, b) => depth(a) - depth(b)); if (level === 3) signs[5] = r() < 0.35 ? "startling" : signs[5];
    return { game: "words", seed, level, lv: LV[level], signs, par: signs.map(depth), limit: LEN };
  }
  function init(d) { return { t: 0, i: 0, w: d.signs[0], ids: [...d.signs[0]].map((_, i) => i), hist: [], run: true, lastHit: 0, errs: 0, got: [], runs: 0, wait: 0, over: false, events: [], since: 0 }; }
  const stuck = (d, s) => !s.wait && kids(s.w).length === 0 && s.hist.length < d.par[s.i];
  function next(d, s) { s.got.push(s.hist.length); if (s.i === 5) { s.over = true; s.events.push({ k: "end" }); return; } s.i++; s.w = d.signs[s.i]; s.ids = [...s.w].map((_, i) => i); s.hist = []; s.run = true; s.since = s.t; }
  function step(d, s, act) {
    if (s.over) return; s.t++; s.events.length = 0;
    if (s.t >= d.limit) { s.got.push(s.hist.length); while (s.got.length < 6) s.got.push(0); s.over = true; s.late = true; s.events.push({ k: "end" }); return; }
    if (s.wait > 0) { if (--s.wait === 0) next(d, s); return; }
    if (s.lock > 0) { s.lock--; return; }
    if (s.hist.length && s.run && s.t - s.lastHit > d.lv.gap) { s.run = false; s.events.push({ k: "cool" }); }
    if (!act) return;
    if (act.type === "hit" && act.pos < s.w.length) {
      const k = s.w.slice(0, act.pos) + s.w.slice(act.pos + 1);
      if (words().has(k)) {
        s.hist.push({ w: s.w, ids: s.ids.slice(), pos: act.pos }); s.w = k; const id = s.ids.splice(act.pos, 1)[0]; s.lastHit = s.t;
        s.events.push({ k: "smash", id, n: s.hist.length, run: s.run });
        if (s.hist.length === d.par[s.i]) { if (s.run) s.runs++; s.wait = 55; s.events.push({ k: "blackout", run: s.run }); }
      } else { s.errs++; s.run = false; s.lock = 40; s.events.push({ k: "wrong", pos: act.pos, w: k }); }
    } else if (act.type === "back" && s.hist.length) { const h = s.hist.pop(); s.w = h.w; s.ids = h.ids; s.run = false; s.events.push({ k: "back" }); }
    else if (act.type === "next") { next(d, s); s.events.push({ k: "skip" }); }
  }
  function score(d, s) {
    const par = d.par.reduce((a, b) => a + b, 0), got = s.got.reduce((a, b) => a + b, 0) + (s.over ? 0 : s.hist.length), full = s.over && !s.late && s.got.every((g, i) => g === d.par[i]);
    const parts = [["Letters out", G.line(120, got, par), 120], ["Clean runs", s.runs * 10, 60], ["Time left", full ? G.line(20, d.limit - s.t, d.limit * 0.35) : 0, 20]];
    return { parts, total: parts.reduce((a, p) => a + p[1], 0) };
  }
  function bot(d, skill, seed) {
    const r = G.rng(seed), K = { beginner: { read: 90, each: 150, wrong: 0.3, plan: 0.45 }, good: { read: 150, each: 62, wrong: 0.07, plan: 0.75 }, great: { read: 210, each: 30, wrong: 0.012, plan: 0.95 }, perfect: { read: 40, each: 20, wrong: 0, plan: 1 } }[skill];
    let at = 60, sign = 0;
    return function (s) {
      if (s.wait || s.lock) return null;
      if (sign !== s.i) { sign = s.i; at = s.t + K.read * (0.7 + r() * 0.6); }
      if (s.t < at) return null; at = s.t + K.each * (0.6 + r() * 0.8);
      if (stuck(d, s)) return r() < (skill === "beginner" ? 0.4 : 0.9) ? { type: "back" } : { type: "next" };
      if (r() < K.wrong) return { type: "hit", pos: r.int(0, s.w.length - 1) };
      const ks = kids(s.w), best = ks.slice().sort((a, b) => depth(b.w) - depth(a.w))[0]; return { type: "hit", pos: (r() < K.plan ? best : r.pick(ks)).i };
    };
  }
  G.games.words = { name: "Knock One Out", input: "letters", deal, init, step, score, bot, kids, depth, stuck, wayDown };
})();
