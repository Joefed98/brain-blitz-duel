/* Scripted test players, not people. node players.cjs <game|all> [deals] [json]
   A masher (the thumb drags about at random), a beginner, a good and a great hand play the same deals. */
const fs = require("fs"), path = require("path"), load = f => (0, eval)(fs.readFileSync(path.join(__dirname, f), "utf8"));
load("kit.js"); for (const f of fs.readdirSync(path.join(__dirname, "games"))) load("games/" + f);
const { G, K } = globalThis, [which = "all", N = 12, out] = process.argv.slice(2), res = {};
const masher = (r) => { const m = { x: 195, y: 500, tx: 195, ty: 500, down: true, n: 0 }; return () => { const i = K.idle(); if (m.n-- <= 0) { m.n = 6 + Math.floor(r() * 22); m.tx = 30 + r() * 330; m.ty = 200 + r() * 560; m.down = r() < .8; } const nx = m.x + (m.tx - m.x) * .25, ny = m.y + (m.ty - m.y) * .25; i.dx = nx - m.x; i.dy = ny - m.y; m.x = i.x = nx; m.y = i.y = ny; i.down = m.down; return i; }; };
for (const g of Object.values(G)) {
  if (which !== "all" && g.id !== which) continue; res[g.id] = {};
  for (const lv of K.LEVELS) {
    const row = [-1, 0, 1, 2].map(sk => {
      const sc = [], cs = {}, parts = []; let win = 0, sec = 0, full = 0, down = 0, moves = 0, quiet = 0;
      for (let n = 0; n < +N; n++) {
        const s = g.create(1000 + n * 77, lv), r = K.rng(5 + n * 13 + sk), mash = masher(r); let pd = false, la = null, still = 0, long = 0;
        while (!s.over) { const i = sk < 0 ? mash() : g.bot(s, sk, r); g.step(s, i); down += i.down ? 1 : 0; const sp = Math.hypot(i.dx, i.dy), a = Math.atan2(i.dy, i.dx); if (i.down !== pd || (i.down && sp > 1.2 && la != null && Math.abs(K.angDiff(la, a)) > .8)) { moves++; still = 0; } else still++; if (sp > 1.2) { la = a; still = 0; } long = Math.max(long, still); pd = i.down; }
        const p = g.score(s), v = K.total(p); sc.push(v); if (v === 200) full++; p.forEach((q, k) => parts[k] = (parts[k] || 0) + q[1] / N); if (s.over === "win") win++; cs[s.cause] = (cs[s.cause] || 0) + 1; sec += s.t / 60 / N; quiet = Math.max(quiet, long); down; }
      sc.sort((a, b) => a - b); return { med: Math.round((sc[(N - 1) >> 1] + sc[N >> 1]) / 2), min: sc[0], max: sc[N - 1], full, win: win / N, sec: Math.round(sec), parts: parts.map(Math.round), moves: +(moves / N / sec).toFixed(1), cs };
    });
    res[g.id][lv] = row; console.log(g.id.padEnd(9), lv.padEnd(7), row.map((q, k) => `${["mash", "beg", "good", "great"][k]} ${q.med} (${q.min}-${q.max}) w${Math.round(q.win * 100)} ${q.sec}s [${q.parts}] m${q.moves} ${JSON.stringify(q.cs)}`).join("\n                  "));
  }
}
if (out) fs.writeFileSync(out, JSON.stringify(res));
