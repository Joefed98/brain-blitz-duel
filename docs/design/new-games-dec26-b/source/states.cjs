// Real moments out of the rules, for the pictures: node states.js > states.json. Every storyboard frame and every score is one the game can reach.
const P = __dirname + "/../play/"; require(P + "kit.js"); const G = globalThis.JZ; require(P + "words.data.js"); ["flip", "surf", "bombs", "match", "words"].forEach((g) => require(P + g + ".sim.js"));
const out = {}, copy = (o) => JSON.parse(JSON.stringify(o));
// play one round; `picks` are [name, test] pairs, taken in order; act(s, bot) may change what the player does
function film(game, seed, level, skill, picks, act, extra) {
  const g = G.games[game], d = g.deal(seed, level), s = g.init(d), b = g.bot(d, skill, seed * 31 + 7), got = {}; let k = 0, last = null;
  while (!s.over) {
    let a = b(s); if (act) a = act(s, a, d); g.step(d, s, a);
    if (k < picks.length && picks[k][1](s, a, d)) { got[picks[k][0]] = { t: s.t, act: a, score: g.score(d, s).total, s: { ...copy({ ...s, burn: undefined }), burn: s.burn ? copy(s.burn) : null }, x: extra ? extra(d, s) : null }; k++; }
  }
  const r = g.score(d, s); if (k < picks.length) console.error(game, seed, level, "missed", picks.slice(k).map((p) => p[0])); return { frames: got, end: { t: s.t, total: r.total, parts: r.parts, s: copy({ ...s, burn: null }) }, d };
}
const has = (s, k) => s.events.some((e) => e.k === k);
// ---- One More Flip
const F = G.games.flip;
const track = (d, s) => { const L = []; for (let k = Math.max(0, s.i - 1); k <= Math.min(5, s.i + 1); k++) { const j = d.jumps[k], b = d.base[k], pts = []; for (let x = j.start; x < j.lipX; x += 0.25) pts.push([x - s.x, F.ground(j, x).y + b]); pts.push([j.lipX - s.x, F.lipY(j) + b]); const far = []; for (let x = j.landX; x < j.end; x += 0.5) far.push([x - s.x, F.ground(j, x).y + b]); L.push({ k, near: pts, far, slope: j.slope, lip: j.lip, strip: j.landLen * 0.86, runOut: j.end - s.x }); } const j = d.jumps[s.i]; let ghost = null; if (s.mode === "air") { const T = F.airLeft(d, s), x = s.x + (s.vx * T) / 60; ghost = { x: x - s.x, y: F.ground(j, Math.max(j.landX, x)).y + d.base[s.i], T }; } return { track: L, y: s.y + d.base[s.i], ghost, turns: s.mode === "air" ? Math.floor((s.a + (j.slope * Math.PI) / 180 + 0.5) / (2 * Math.PI)) : 0 }; };
{ let NOW = null; const EX = [...Array(60).keys()].find((k) => k && F.deal(k, 3).jumps.slice(2, 5).some((j) => j.slope > 40));
  const greedy = (s, a, d) => ((NOW = d), (s.i === 3 && s.mode === "air" ? F.airLeft(NOW, s) > 14 : a)); // crater four: one more flip, and it is one too many
  out.flipStory = film("flip", 5, 1, "perfect", [
    ["1", (s, a, d) => s.t > 40 && a && s.a < -0.2], ["2", (s) => has(s, "launch")], ["3", (s, a) => s.mode === "air" && a && s.vy < 1], ["4", (s, a, d) => s.mode === "air" && !a && track(d, s).ghost.T < 22],
    ["5", (s) => s.i === 3 && has(s, "crash")], ["6", (s) => s.i === 5 && has(s, "land")]], greedy, track);
  out.flipEasy = film("flip", 3, 0, "perfect", [["a", (s, a, d) => s.i === 2 && s.mode === "air" && a && d.jumps[2].landX - s.x < 6]], null, track);
  out.flipExpert = film("flip", EX, 3, "perfect", [["a", (s, a, d) => s.i > 1 && d.jumps[s.i].slope > 40 && s.mode === "air" && track(d, s).ghost.T < 7]], null, track);
  out.flipWin = film("flip", 5, 1, "great", [["a", (s) => s.i === 5 && has(s, "land")]], null, track); out.flipLoss = film("flip", 9, 1, "beginner", [["a", (s) => has(s, "crash")]], null, track); }
// ---- Solar Surf
const SS = +(process.env.SS || 5);
const U = G.games.surf, sea = (d, s) => ({ tube: U.tubeAt(d, s.t), pocket: d.lv.pocket });
out.surfStory = film("surf", SS, 1, "great", [["1", (s) => s.t > 60 && s.a < -0.5 && s.y < 0.6], ["2", (s) => s.t > 300 && has(s, "carve")], ["3", (s, a, d) => { const t = U.tubeAt(d, s.t); return t && t.warn && t.u > -30; }], ["4", (s) => s.inTube > 110], ["5", (s) => has(s, "out")], ["6", (s) => s.t > 73.5 * 60 && has(s, "carve") || s.t > 74.6 * 60]], null, sea);
out.surfEasy = film("surf", 2, 0, "great", [["a", (s) => s.t > 1500 && s.a > 0.6 && s.y > 0.45 && s.x < 0.3]], null, sea); out.surfExpert = film("surf", 6, 3, "great", [["a", (s) => s.tubeOut[0] && s.inTube > 60]], null, sea);
out.surfWin = film("surf", SS, 1, "great", [["a", (s) => s.tubeOut[2] && has(s, "out")]], null, sea); out.surfLoss = film("surf", 11, 1, "beginner", [["a", (s) => s.falls >= 1]], null, sea);
// ---- Who Blows First
const B = G.games.bombs, rack = (d, s) => ({ slots: s.slots.map((q) => (q.empty ? { empty: 1 } : q.shut ? { shut: q.shut - s.beats } : { v: B.valueAt(q.b, q.age), kind: q.b.kind, k: q.b.k, left: B.left(q), jam: q.jam, out: q.out, wait: q.wait })), togo: d.count - s.done, plates: d.lv.plates, tell: d.lv.tell });
const full = (s) => s.slots.filter((q) => q.b && !q.wait && !q.out).length;
out.bombsStory = film("bombs", 7, 1, "great", [["1", (s) => s.t === 35], ["2", (s) => has(s, "safe") && s.events[0].pay === 3], ["3", (s) => s.t % 60 === 20 && full(s) === 5], ["4", (s) => has(s, "wrong")], ["5", (s) => s.beats > 42 && s.t % 60 < 8 && full(s) >= 4 && s.slots.filter((q) => q.b && !q.wait && !q.out && B.left(q) === 1).length >= 2], ["6", (s, a, d) => has(s, "safe") && d.count - s.done <= 1]],
  (s, a, d) => { if (s.beats === 34 && !s.wrong) { let m = -1; s.slots.forEach((q, i) => { if (q.b && !q.wait && !q.out && (m < 0 || B.left(q) > B.left(s.slots[m]))) m = i; }); return m; } return a; }, rack);
out.bombsEasy = film("bombs", 3, 0, "great", [["a", (s) => s.beats > 12 && s.t % 60 < 12 && full(s) >= 3 && s.slots.some((q) => q.b && B.left(q) === 1)]], null, rack);
out.bombsExpert = film("bombs", 4, 3, "great", [["a", (s) => s.beats > 24 && s.t % 60 < 14 && full(s) >= 5 && s.slots.some((q) => q.b && B.left(q) === 1) && ["drop", "climb", "half"].every((k) => s.slots.some((q) => q.b && q.b.kind === k))]], null, rack);
out.bombsWin = film("bombs", 7, 1, "great", [["a", (s) => has(s, "end")]], null, rack); out.bombsLoss = film("bombs", 5, 2, "beginner", [["a", (s) => s.shields === 1 && has(s, "blast")]], null, rack);
// ---- One Match
const peak = (r) => { let m = 0, at = 1; r.beats.forEach((q, i) => { const n = (q.shots || []).filter((z) => z[2] >= 0).length + (i > 1 ? 0.5 : 0); if (i && n > m) { m = n; at = i; } }); return at; };
const M = G.games.match, lit = (d, s) => ({ bd: { ...d.boards[s.i], all: undefined }, mask: M.mask(d, s) });
out.matchStory = film("match", 6, 1, "perfect", [["1", (s) => s.t === 40], ["2", (s) => s.t === 100], ["3", (s) => s.i === 0 && s.burn && s.burn.t === peak(s.burn.run) * 15 + 7], ["4", (s) => s.i === 2 && s.burn && s.burn.t === peak(s.burn.run) * 15 + 7], ["5", (s) => s.i === 3 && s.burn && s.burn.t > s.burn.run.beats.length * 15 + 5], ["6", (s) => s.i === 4 && s.burn && s.burn.t === peak(s.burn.run) * 15 + 7]],
  (s, a, d) => { if (s.i === 3 && !s.burn && a && a.type === "light") { const o = d.boards[3].all.filter((q) => q.count === d.boards[3].n - 2 || q.count === d.boards[3].n - 1)[0]; return o ? { type: "light", cell: o.i } : a; } return a; }, lit);
out.matchEasy = film("match", 2, 0, "perfect", [["a", (s) => s.i === 3 && s.burn && s.burn.t === peak(s.burn.run) * 15 + 7]], null, lit); out.matchExpert = film("match", 3, 3, "perfect", [["a", (s) => s.i === 4 && s.burn && s.burn.t === peak(s.burn.run) * 15 + 7]], null, lit);
out.matchWin = film("match", 6, 1, "great", [["a", (s) => s.i === 4 && s.burn && s.burn.t === s.burn.run.beats.length * 15 - 4]], null, lit); out.matchLoss = film("match", 9, 1, "beginner", [["a", (s) => s.i === 4 && s.burn && s.burn.t > s.burn.run.beats.length * 15 + 5]], null, lit);
// ---- Knock One Out
const W = G.games.words, sign = (d, s) => ({ from: d.signs[s.i], par: d.par[s.i], kids: W.kids(s.w), way: W.wayDown(d.signs[s.i]), dead: W.stuck(d, s) });
out.words = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => { const d = W.deal(seed, 1), e = W.deal(seed, 3), z = W.deal(seed, 0); return { seed, easy: z.signs.map((w) => W.wayDown(w).join(">")), normal: d.signs.map((w) => W.wayDown(w).join(">")), expert: e.signs.map((w) => W.wayDown(w).join(">")) }; });
// a scripted round on deal 3: [second, what the player makes next]; "<" puts one back
const spell = (seed, level, script, picks) => { const plan = script.map(([at, w]) => [Math.round(at * 60), w]); let k = 0; const act = (s) => { if (k < plan.length && s.t >= plan[k][0] && !s.wait && !s.lock) { const w = plan[k++][1]; if (w === "<") return { type: "back" }; const q = W.kids(s.w).find((o) => o.w === w); if (q) return { type: "hit", pos: q.i }; if (w[0] === "?") return { type: "hit", pos: +w[1] }; console.error("no such step", s.w, w); } return null; }; return film("words", seed, level, "perfect", picks, act, sign); };
const run_ = (t0, gap, list) => list.split(" ").map((w, i) => [t0 + i * gap, w]);
out.wordsStory = spell(3, 1, [...run_(5, 0.9, "wore ore or o"), ...run_(14, 0.8, "witch itch"), [18, "<"], ...run_(18.8, 0.8, "with wit it i"), ...run_(27, 0.8, "ridge ride rid id i"), ...run_(37, 0.7, "camps amps amp am a"), ...run_(47, 0.8, "store sore ore or o"), ...run_(57, 0.75, "tones ones one on o")],
  [["1", (s) => s.t === 60], ["2", (s) => s.w === "wore" && has(s, "smash")], ["3", (s) => s.w === "itch"], ["4", (s) => s.w === "amp" && has(s, "smash")], ["5", (s) => s.w === "ones" && has(s, "smash")], ["6", (s) => s.i === 5 && has(s, "blackout")]]);
out.wordsEasy = spell(1, 0, [...run_(4, 1, "east eat at a"), ...run_(12, 1, "pint pit it i"), ...run_(20, 1, "park par pa a"), ...run_(28, 1, "pray pay pa a")], [["a", (s) => s.w === "pay" && has(s, "smash")]]);
out.wordsExpert = spell(3, 3, [...run_(4, 0.8, "present preset reset rest"), ...run_(12, 0.8, "couple coupe coup cup up"), ...run_(21, 0.8, "owning owing wing win in i"), ...run_(31, 0.8, "stands sands sand and ad a"), ...run_(41, 0.8, "stream steam team tam am a"), ...run_(52, 0.8, "starting staring string sting")], [["a", (s) => s.w === "string" && has(s, "smash")]]);
out.wordsWin = film("words", 3, 1, "great", [["a", (s) => has(s, "end")]], null, sign); out.wordsLoss = film("words", 3, 1, "beginner", [["a", (s) => has(s, "end")]], null, sign);
for (const k in out) if (out[k].d) { const d = out[k].d; if (d.boards) d.boards.forEach((b) => delete b.all); }
process.stdout.write(JSON.stringify(out));
