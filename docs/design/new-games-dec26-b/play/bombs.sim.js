// Who Blows First: a rack of live bombs, one beat a second. Tap whichever blows next; the longer you leave it, the more it pays.
(function () {
  const G = globalThis.JZ;
  const LV = [
    { live: 4, fuse: [6, 11], rates: [1, 2, 5, 10], climb: 0, half: 0, exact: true, plates: true, tell: true, stack: 2 },
    { live: 5, fuse: [6, 11], rates: [1, 2, 3, 4, 5, 6, 10], climb: 0.18, half: 0, exact: true, plates: true, stack: 2 },
    { live: 6, fuse: [6, 12], rates: [2, 3, 4, 5, 6, 7, 8, 9], climb: 0.22, half: 0.14, exact: false, plates: true, stack: 3 },
    { live: 6, fuse: [5, 12], rates: [2, 3, 4, 6, 7, 8, 9, 11, 12], climb: 0.25, half: 0.2, exact: false, plates: false, stack: 3 },
  ];
  const COUNT = [26, 32, 38, 40], OPEN = [0, 0, 4, 10, 17, 24], BEAT = 60, LEN = 80 * 60, SHIELDS = 5;
  const valueAt = (b, age) => (b.kind === "drop" ? b.n - b.k * age : b.kind === "climb" ? b.n + b.k * age : Math.floor(b.n / 2 ** age));
  const fuseOf = (b) => (b.kind === "drop" ? Math.ceil(b.n / b.k) : b.kind === "climb" ? Math.ceil((100 - b.n) / b.k) : Math.floor(Math.log2(b.n)) + 1);
  function make(r, lv, fuse) {
    const roll = r();
    if (roll < lv.half && fuse <= 7) return { kind: "half", n: r.int(2 ** (fuse - 1), 2 ** fuse - 1), k: 2 };
    let k = r.pick(lv.rates);
    if (roll > 1 - lv.climb) { while (k * fuse > 96) k = r.pick(lv.rates); return { kind: "climb", n: 100 - k * fuse + (lv.exact ? 0 : r.int(0, k - 1)), k }; }
    return { kind: "drop", n: k * fuse - (lv.exact ? 0 : r.int(0, k - 1)), k };
  }
  // The deal is built against the patient run (every bomb cut on its last beat): never more than `stack` on one beat, and done in time.
  function deal(seed, level) {
    for (let tryNo = 0; ; tryNo++) {
      const r = G.rng(seed * 4099 + level * 89 + 5 + tryNo * 104729), lv = LV[level], list = [], due = OPEN.slice(0, lv.live), hits = {};
      let ok = true;
      for (let n = 0; n < COUNT[level]; n++) {
        let at = 0; for (let i = 1; i < due.length; i++) if (due[i] < due[at]) at = i;
        let f = 0, g = 0; do { f = r.int(...lv.fuse); } while ((hits[due[at] + f] || 0) >= lv.stack && ++g < 20);
        if (g >= 20) ok = false; const b = make(r, lv, f); list.push(b); due[at] += f; hits[due[at]] = (hits[due[at]] || 0) + 1;
      }
      const a = list[0], b = list[1];
      if (ok && Math.max(...due) <= 77 && a.n > b.n && fuseOf(a) < fuseOf(b) - 1) return { game: "bombs", seed, level, lv, list, limit: LEN, count: COUNT[level] };
    }
  }
  function init(d) {
    const s = { t: 0, beats: 0, next: 0, slots: [], safe: 0, last: 0, nerve: 0, wrong: 0, blasts: 0, shields: SHIELDS, over: false, events: [], done: 0 };
    for (let i = 0; i < d.lv.live; i++) s.slots.push(OPEN[i] ? { shut: OPEN[i] } : load(d, s, 0));
    return s;
  }
  function load(d, s, wait) { return s.next >= d.list.length ? { empty: true } : { b: d.list[s.next], id: s.next++, age: 0, wait, jam: 0, out: 0 }; }
  const left = (q) => fuseOf(q.b) - q.age;
  const live = (q) => !q.empty && !q.shut && !q.out && q.wait <= 0;
  function soonest(s) { let m = 99; s.slots.forEach((q) => { if (live(q)) m = Math.min(m, left(q)); }); return m; }
  function drop(d, s) {
    s.slots.forEach((q, i) => {
      if (!live(q)) return; q.age++;
      if (left(q) <= 0) { s.blasts++; s.done++; s.shields--; q.out = 90; s.events.push({ k: "blast", i }); }
    });
  }
  function step(d, s, tap) {
    if (s.over) return;
    s.t++; s.events.length = 0;
    s.slots.forEach((q, i) => {
      if (q.empty || q.shut) return; if (q.jam > 0) q.jam--; if (q.wait > 0) q.wait--;
      if (q.out > 0 && --q.out === 0) s.slots[i] = load(d, s, 0);
    });
    if (tap != null && s.slots[tap] && live(s.slots[tap]) && !s.slots[tap].jam) {
      const q = s.slots[tap], l = left(q);
      if (l <= soonest(s)) {
        const pay = Math.max(0, 4 - l); s.safe++; s.done++; s.nerve += pay; if (l === 1) s.last++;
        s.events.push({ k: "safe", i: tap, pay, id: q.id }); s.slots[tap] = load(d, s, 15);
      } else { s.wrong++; q.jam = 60; s.events.push({ k: "wrong", i: tap }); drop(d, s); }
    }
    if (s.t % BEAT === 0) {
      s.beats++; s.events.push({ k: "beat" }); drop(d, s);
      s.slots.forEach((q, i) => { if (q.shut && s.beats >= q.shut) s.slots[i] = load(d, s, 0); });
    }
    if (s.shields <= 0) { s.lost = true; s.over = true; s.events.push({ k: "end" }); }
    else if (s.t >= d.limit || s.done >= d.count) { s.over = true; s.events.push({ k: "end" }); }
  }
  function score(d, s) {
    const parts = [["Made safe", G.line(80, s.safe, d.count), 80], ["Nerve", G.line(90, s.nerve, d.count * 3), 90], ["Clean hands", Math.min(Math.max(0, 30 - 6 * (s.wrong + s.blasts)), G.line(30, s.safe, d.count)), 30]];
    return { parts, total: parts.reduce((a, p) => a + p[1], 0) };
  }
  // look: ticks to take one bomb in; bold: how many beats left it is happy to cut at; slip: chance it misjudges a bomb by a beat or two
  function bot(d, skill, seed) {
    const r = G.rng(seed), K = { beginner: { look: 34, hand: 34, bold: 4, slip: 0.22, num: 0.22 }, good: { look: 13, hand: 22, bold: 2, slip: 0.05, num: 0 }, great: { look: 3, hand: 13, bold: 1, slip: 0.008, num: 0 }, perfect: { look: 0, hand: 6, bold: 1, slip: 0, num: 0 } }[skill];
    let ready = 30, at = 0; const seen = {};
    return function (s) {
      if (s.t < ready) return null;
      const ls = s.slots.map((q, i) => ({ q, i })).filter((o) => live(o.q) && !o.q.jam); if (!ls.length) return null;
      // take in one bomb at a time; a guess at when it blows is kept in the head
      const o = ls[at++ % ls.length], q = o.q;
      if (!seen[q.id]) seen[q.id] = r() < K.num ? { off: r.int(-3, 4) } : r() < K.slip * (d.lv.plates ? 1 : 1.6) ? { off: r.pick([-1, 1, 2]) } : { off: 0 };
      ready = s.t + Math.round(K.look * (0.7 + r() * 0.6));
      const guess = ls.filter((p) => seen[p.q.id]).map((p) => ({ i: p.i, id: p.q.id, e: Math.max(d.lv.tell && left(p.q) === 1 ? 1 : 0, left(p.q) + seen[p.q.id].off) })).sort((a, b) => a.e - b.e)[0];
      if (guess && guess.e <= K.bold && (skill !== "beginner" || guess.e <= 1 || r() < 0.5)) { ready = s.t + K.hand; return guess.i; }
      return null;
    };
  }
  G.games.bombs = { name: "Who Blows First", input: "tap", deal, init, step, score, bot, valueAt, fuseOf, left, live, soonest, SHIELDS };
})();
