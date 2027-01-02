// node measure.mjs: plays 200 deals with each made-up player and prints marks, points and how long the thumb has no job.
import "./engine.js";
const F = globalThis.Five, N = 200, names = ["Sprint", "Long jump", "High jump", "Hammer", "Pole vault"], mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const play = (E, s, make) => { const g = new E(s, 740), b = make(g, s); let n = 0; while (!g.done && n++ < 3000) g.step(b.next()); return g; };
const kinds = { perfect: (g, s) => new F.Bot(g, "perfect", s), great: (g, s) => new F.Bot(g, "great", s), good: (g, s) => new F.Bot(g, "good", s),
  mash: () => ({ k: 0, next() { const d = this.k++ % 6 < 3, was = (this.k - 2 + 6) % 6 < 3 && this.k > 1; return { d, p: d && !was, r: !d && was, x: 195, y: 520 }; } }),
  "one tap": () => ({ k: 0, next() { this.k++; return { d: this.k < 5, p: this.k === 1, r: this.k === 5, x: 195, y: 520 }; } }) };
for (const [k, make] of Object.entries(kinds)) { let tot = 0; for (const [i, E] of F.ORDER.entries()) { const G = Array.from({ length: N }, (_, s) => play(E, s * 7919 + 11, make)), p = G.map((g) => g.score).sort((a, b) => a - b); tot += mean(p); console.log(k.padEnd(8), names[i].padEnd(11), "points", mean(p).toFixed(1).padStart(5), "range", p[0] + "-" + p[N - 1], " seconds", mean(G.map((g) => g.t / 60)).toFixed(1), " longest wait", (Math.max(...G.map((g) => g.longest)) / 60).toFixed(2), " waiting", (mean(G.map((g) => g.waited / g.t)) * 100).toFixed(0) + "%", G[0].mark, G[1].mark, G[2].mark, G.some((g) => !g.done) ? "UNFINISHED" : ""); } console.log(k.padEnd(8), "total", tot.toFixed(0)); }
