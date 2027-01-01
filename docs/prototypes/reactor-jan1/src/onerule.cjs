/* Can one simple rule carry a player? Each rule is played with the master's eyes and hands. node onerule.cjs slam|load|fire [deals] */
const fs = require("fs"); for (const f of ["kit", "slam", "load", "fire"]) { let t = fs.readFileSync(__dirname + "/" + f + ".js", "utf8");
  // Load and Fire: the good test player is the one-rule player, so give it the master's speed.
  if (f === "load") t = t.replace("good: { think: 34, drag: 30, slip: .08 }", "good: { think: 15, drag: 23, slip: .02 }");
  if (f === "fire") t = t.replace(/good: \{ see: 15, rest: 13, v: .5, err: 1.1, wait: .76 \}/, "good: { see: 9, rest: 6, v: .5, err: .5, wait: .76 }");
  (0, eval)(t); }
const id = process.argv[2], N = +(process.argv[3] || 20), g = G[id];
const med = a => { a = a.slice().sort((x, y) => x - y); return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2; };
const tap = (line) => (d) => { const see = 11, hist = [], hit = Array(5).fill(-99), r = K.rng(d * 31 + 7); let on = -1, wait = 0; return s => {
  hist.push(s.h.slice()); if (hist.length > see + 1) hist.shift(); const pads = Array(5).fill(false);
  if (on >= 0) { hit[on] = s.t; on = -1; wait = 9; return { pads }; } if (wait-- > 0) return { pads };
  const h = s.h.map((v, i) => s.dead[i] ? -1 : s.t - hit[i] < see + 2 ? v : hist[0][i] + g.speed(s, i) * see + K.gauss(r) * .015), i = h.indexOf(Math.max(...h)); if (h[i] >= line) { on = i; pads[i] = true; } return { pads }; }; };
const rules = id === "slam" ? { "tap the tallest rod the moment it is gold": tap(.82), "tap the tallest rod near the top": tap(.93) } : { [id === "load" ? "always the drop that pays most now" : "hottest patch to the darkest place"]: d => g.bot("good", d) };
for (const [k, mk] of Object.entries(rules)) { const out = []; for (let d = 1; d <= N; d++) { const s = g.create(d), b = mk(d); while (!s.over) g.step(s, b(s)); out.push(K.total(g.score(s))); } console.log(id.padEnd(5), k.padEnd(44), "median", med(out), " low", Math.min(...out), " high", Math.max(...out)); }
