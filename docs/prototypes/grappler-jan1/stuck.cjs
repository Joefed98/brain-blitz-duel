/** Looks for traps: node stuck.cjs 90. Every kind of player on many courses; nobody may go 8 seconds without getting further along. */
const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads"), S = require("./sim.cjs"), P = require("./players.cjs"), D = require("./deal.cjs");
const LIMIT = 480, WHO = ["beginner", "beginner", "good", "r0", "r1", "r2", "none", "holds", "taps"];
function one(who, seed, salt) {
  const still = { far: 0, at: 0, worst: 0, x: 0, y: 0 }, see = (s) => { if (s.x > still.far + 5) { still.far = s.x; still.at = s.tick; } else if (s.tick - still.at > still.worst) { still.worst = s.tick - still.at; still.x = Math.round(s.x); still.y = Math.round(s.y); } };
  if (P.KIND[who]) P.play(who, seed, { salt, each: see });
  else { const c = S.course(seed), r = S.rng(seed), next = who[0] === "r" ? D.routine({ ...D.AGAINST[+who[1]], sd: 3, seed }) : who === "none" ? () => ({ down: false, pull: 0 }) : who === "holds" ? () => ({ down: true, pull: 1 }) : ((d) => () => { if (r() < 0.05) d = !d; return { down: d, pull: 0 }; })(false); D.run(c, (s) => (see(s), next(s))); }
  return { who, seed, ...still };
}
if (!isMainThread) { const out = []; for (let i = workerData.k; i < workerData.n; i += 4) WHO.forEach((w, j) => { if (w !== "good" || i % 3 === 0) out.push(one(w, 20000 + i, j * 77)); }); parentPort.postMessage(out); }
else { const n = +process.argv[2] || 90, got = []; let left = 4; for (let k = 0; k < 4; k++) new Worker(__filename, { workerData: { k, n } }).on("message", (r) => { got.push(...r); if (--left) return;
  for (const w of new Set(WHO)) { const a = got.filter((q) => q.who === w), bad = a.filter((q) => q.worst > LIMIT); console.log(w.padEnd(9), `${a.length} runs, longest without getting further ${(Math.max(...a.map((q) => q.worst)) / 60).toFixed(1)} s, stuck ${bad.length}`, bad.slice(0, 5).map((q) => `${q.seed}@${q.x},${q.y}`).join(" ")); } }); }
