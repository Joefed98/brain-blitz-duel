/* The order machine, shared by both ways of playing.
   The seed deals each gauge its own list of orders. The machine prints the next one when that gauge is free, so a quicker operator
   gets through more of the same list. Every order comes down to one thing: get the needle inside the bracket, then slam.
   A gauge has one or two slots for orders; `slots` is how many, and the second opens when the second printer starts.
   One step is a sixtieth of a second. Same seed and same touches give the same round. */
var O = (() => {
  const PEAK = 40 * 60, DOWN = 52 * 60, END = 60 * 60, ONE = 7 * 60, TWO = 14 * 60, SECOND = 24 * 60, CENTRE = 1.5;
  const at = (t, a, b) => K.lerp(a, b, K.clamp(t / PEAK, 0, 1));
  const deal = (r, n, lo, hi, slots = 1) => {
    const queues = Array.from({ length: n }, (_, i) => Array.from({ length: 60 }, (_, q) => ({
      v: q < 2 ? K.ri(r, 36, 62) : K.ri(r, lo, hi), kind: r(), urgent: r(), other: (i + K.ri(r, 1, n - 1)) % n, over: r() < .5 ? 0 : 20, dir: r() < .5 ? -1 : 1,
    })));
    const line = K.shuffle(r, Array.from({ length: n }, (_, i) => i));
    return { slots, queues, next: Array(n).fill(0), tickets: Array(n * slots).fill(null), freed: Array.from({ length: n * slots }, (_, j) => line[Math.floor(j / slots)] - 99 + (j % slots) * 20), print: 30, filed: 0, missed: 0, pw: 0, best: 0, boards: [0, 0, 0, 0, 0], down: null };
  };
  const gaugeOf = (s, j) => Math.floor(j / s.o.slots);
  const on = (s, i) => s.o.tickets.slice(i * s.o.slots, (i + 1) * s.o.slots).filter(Boolean);
  /* Where an order's bracket sits now. "Same as Heat" follows Heat's needle. */
  const mark = (s, j, g) => { const q = s.o.tickets[j]; if (!q) return null; return q.kind === "same" ? K.clamp(g[q.other] + q.over, 0, 97) : q.v; };
  const print = (s, j) => {
    const o = s.o, i = gaugeOf(s, j), q = o.queues[i][o.next[i]++ % 60], t = s.t, mate = on(s, i)[0];
    let kind = t > 16 * 60 && q.kind < .17 && s.awake[q.other] && !o.tickets.some(w => w && w.kind === "same") ? "same" : t > 26 * 60 && q.kind > .86 && !(mate && mate.kind !== "set") ? "moving" : "set", v = q.v;
    // Two brackets on one gauge keep apart, except one that follows another needle.
    if (mate) { const m = mate.kind === "same" ? 50 : mate.v; if (Math.abs(v - m) < 20) v = m + (v >= m ? 20 : -20); if (v > s.hi) v = m - 22; if (v < s.lo) v = m + 22; }
    const life = Math.round(at(t, 14, 11) * 60);
    o.tickets[j] = { v, kind, other: q.other, over: q.over, dir: q.dir, half: at(t, 6.5, 5), urgent: t > 15 * 60 && q.urgent < .3 && !o.tickets.some(w => w && w.urgent), born: t, life, left: life };
    s.ev.push(["print", j]);
  };
  const cap = (t, n, all) => t < ONE ? 1 : t < TWO ? 2 : t < SECOND ? n : all;
  const tick = (s) => {
    const o = s.o, all = o.tickets.length, n = all / o.slots;
    if (s.t >= DOWN) return;
    if (s.t === PEAK) s.ev.push(["peak"]);
    if (s.t === SECOND && o.slots > 1) s.ev.push(["second"]);
    for (let i = 0; i < all; i++) {
      const q = o.tickets[i]; if (!q) continue;
      if (q.kind === "moving") { q.v += q.dir * 4.5 / 60; const w = on(s, gaugeOf(s, i)).find(w => w !== q && w.kind !== "same"); if (q.v > s.hi) q.dir = -1; else if (q.v < s.lo) q.dir = 1; if (w && Math.abs(w.v - q.v) < 15) q.dir = q.v >= w.v ? 1 : -1; }
      if (--q.left <= 0) { o.tickets[i] = null; o.freed[i] = s.t; o.missed++; s.ev.push(["missed", i, q.urgent]); if (q.urgent) lose(s); }
    }
    if (--o.print > 0 || o.tickets.filter(Boolean).length >= cap(s.t, n, all) || s.t > DOWN - 90) return;
    const free = [...Array(all).keys()].filter(j => s.awake[gaugeOf(s, j)] && !o.tickets[j] && (s.t >= SECOND || j % o.slots === 0)).sort((a, b) => o.freed[a] - o.freed[b]);
    if (free.length) { print(s, free[0]); o.print = Math.round(at(s.t, 40, 20)); }
  };
  const lose = (s) => { s.lamps--; if (s.lamps <= 0) s.over = "melt"; };
  const hitAt = (v, m, half) => { const e = Math.abs(v - m); return e <= CENTRE ? 2 : e <= half ? 1 : 0; };
  const hit = (s, j, g) => { const q = s.o.tickets[j]; if (!q) return 0; return hitAt(g[gaugeOf(s, j)], mark(s, j, g), q.half); };
  /* Hotter orders pay a little more, as they take longer: about 6 for 20%, 11 for 80%. Half as much again dead centre, double for a red one. All doubled in Peak Demand. */
  const worth = (s, j, h, g) => (4 + mark(s, j, g) / 12) * (h === 2 ? 1.5 : 1) * (s.o.tickets[j].urgent ? 2 : 1);
  /* The order this gauge's needle is in, if any. */
  const inside = (s, i, g) => { let b = -1, e = 99; for (let j = i * s.o.slots; j < (i + 1) * s.o.slots; j++) if (hit(s, j, g)) { const d = Math.abs(g[i] - mark(s, j, g)); if (d < e) { e = d; b = j; } } return b; };
  const file = (s, i) => { s.o.tickets[i] = null; s.o.freed[i] = s.t; s.o.filed++; };
  const earn = (s, n) => { const q = n * (s.t >= PEAK ? 2 : 1); s.o.pw += q; return q; };
  const score = (s, full) => { const p = K.line(150, s.o.pw, full); return [["Orders", p, 150], ["Shutdown", s.o.down ? Math.round(s.o.down.got.reduce((a, b) => a + [0, .7, 1][b], 0) / s.o.down.got.length * 30) : 0, 30], ["Lamps left", s.over === "held" ? Math.min(s.lamps * 4, Math.floor(p / 2)) : 0, 20]]; };
  return { hitAt, PEAK, DOWN, END, SECOND, CENTRE, at, deal, mark, tick, lose, hit, inside, gaugeOf, worth, file, earn, score, LAMPS: 5 };
})();
globalThis.O = O;
