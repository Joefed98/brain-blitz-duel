/* node players.cjs <game> [deals] : the middle score of the three scripted players at each level, as JSON -> /tmp/pl_<game>.json */
const { state } = require("../source/state.cjs"), fs = require("fs"), [g, n = 8] = process.argv.slice(2), o = [];
for (const lv of ["easy", "normal", "hard", "expert"]) o.push([0, 1, 2].map(sk => { const a = []; for (let q = 0; q < n; q++) { const s = state({ g, lv, seed: 1000 + q * 77, sk, r: 7 + q }); a.push(K.total(G[g].score(s))); } a.sort((x, y) => x - y); return Math.round((a[(n >> 1) - 1] + a[n >> 1]) / 2); }));
fs.writeFileSync(`/tmp/pl_${g}.json`, JSON.stringify(o)); console.log(g, JSON.stringify(o));
