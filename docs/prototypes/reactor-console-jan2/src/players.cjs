/* Made-up players. node players.cjs [one|two|four|all] [deals] [--json]
   "One rule" has the master's eyes and hands and no judgement. "By heart" replays the master's touches from deal 1 on every deal. */
const fs = require("fs"), path = require("path");
for (const f of ["../../reactor-jan1/src/kit.js", "orders.js", "one.js", "four.js"]) (0, eval)(fs.readFileSync(path.join(__dirname, f), "utf8"));
const only = ["one", "two", "four"].filter(x => !process.argv[2] || process.argv[2] === "all" || process.argv[2] === x), N = +(process.argv[3] || 24), out = {};
const med = a => { a = a.slice().sort((x, y) => x - y); return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2; };
const play = (g, d, hands, log) => { const s = g.create(d); while (!s.over) { const i = hands(s); if (log) log.push(JSON.parse(JSON.stringify(i))); g.step(s, i); if (s.t === O.PEAK) s.pw40 = s.o.pw; } return s; };
for (const id of only) {
  const g = G[id]; out[id] = {};
  const row = (name, mk, from = 1) => { const all = []; for (let d = from; d < from + N; d++) all.push(play(g, d, mk(d))); const sc = all.map(s => K.total(g.score(s))), av = f => (all.reduce((n, s) => n + f(s), 0) / N).toFixed(1);
    out[id][name] = { median: med(sc), low: Math.min(...sc), high: Math.max(...sc), scores: sc };
    console.log(id.padEnd(5), name.padEnd(34), "median", String(med(sc)).padStart(5), " low", String(Math.min(...sc)).padStart(3), " high", String(Math.max(...sc)).padStart(3), "|", g.score(all[0]).map((p, i) => p[0] + " " + med(all.map(s => g.score(s)[i][1]))).join(", "), "| pw", av(s => s.o.pw), "slams", av(s => s.slams), "filed", av(s => s.o.filed), "missed", av(s => s.o.missed), "boards", [0, 1, 2, 3, 4].map(n => av(s => s.o.boards[n])).join("/"), "melted", all.filter(s => s.over === "melt").length, "last 20 s", (100 * all.reduce((n, s) => n + 1 - K.total([g.score({ ...s, over: null, o: { ...s.o, pw: s.pw40 || 0, down: null } })[0]]) / Math.max(1, K.total(g.score(s))), 0) / N).toFixed(0) + "%"); };
  for (const k of ["beginner", "good", "master"]) row(k, d => g.bot(k, d));
  if (id !== "four") row("good hands, master's judgement", d => g.bot("good", d, "best"));
  for (const [k, v] of Object.entries(g.rules)) row("rule: " + k, d => g.bot("master", d, v));
  const log = []; play(g, 1, g.bot("master", 1), log); row("master's touches by heart", () => { let i = 0; return () => log[Math.min(i++, log.length - 1)]; }, 2);
  for (const [k, mk] of Object.entries(g.mindless)) row("mindless: " + k, mk); row("hands off", () => () => g.idle());
}
if (process.argv.includes("--json")) fs.writeFileSync(path.join(__dirname, `../scores-${only.join("-")}.json`), JSON.stringify(out));
