/* Made-up players for the three ideas. node players.cjs [idea] [deals] [player]
   "By heart": the master's touches on deal 1, replayed without looking on every other deal. */
const fs = require("fs"); for (const f of ["kit.js", "slam.js", "fire.js", "load.js"]) if (fs.existsSync(__dirname + "/" + f)) (0, eval)(fs.readFileSync(__dirname + "/" + f, "utf8"));
const only = process.argv[2] && process.argv[2] !== "all" ? [process.argv[2]] : Object.keys(G), N = +(process.argv[3] || 24);
const who = process.argv[4];
const med = a => { a = a.slice().sort((x, y) => x - y); return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2; };
const play = (g, seed, hands, log) => { const s = g.create(seed); while (!s.over) { const i = hands(s); if (log) log.push(JSON.parse(JSON.stringify(i))); g.step(s, i); } return s; };
for (const id of only) {
  const g = G[id], row = (name, mk) => { if (who && name !== who) return; const out = []; for (let d = 1; d <= N; d++) out.push(play(g, d, mk(d))); const sc = out.map(s => K.total(g.score(s))), parts = g.score(out[0]).map((p, i) => p[0] + " " + med(out.map(s => g.score(s)[i][1]))); console.log(name.padEnd(20), "median", String(med(sc)).padStart(5), " low", String(Math.min(...sc)).padStart(3), " high", String(Math.max(...sc)).padStart(3), "  |", parts.join(", "), "| melted", out.filter(s => s.over === "melt").length + "/" + N, g.note ? g.note(out) : ""); return sc; };
  if (!who) console.log("\n== " + id);
  for (const k of ["beginner", "good", "master"]) row(k, d => g.bot(k, d));
  const log = []; if (!who || who === "master, by heart") play(g, 1, g.bot("master", 1), log); row("master, by heart", d => { let i = 0; return () => log[Math.min(i++, log.length - 1)]; });
  for (const [k, mk] of Object.entries(g.mindless || {})) row(k, mk);
  row("hands off", () => () => g.idle());
}
