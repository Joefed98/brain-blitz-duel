// Blast Maze, measured with scripted players. Design figures only: floats, not app code. bun maze.mjs
// One step is one cell walked (0.22 s). The field is dealt for one half and turned half a turn for the other.
const W = 9, H = +(process.env.ROWS ?? 15), STEP = .22, FUSE = 11, MERCY = 9, CELLS = 5, SHUT = Math.round(60 / STEP), RING = Math.round(10 / STEP), CAP = Math.round(130 / STEP), PER = +(process.env.PER ?? 18);
const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const id = (x, y) => y * W + x, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], turn = (i) => W * H - 1 - i, TURNED = [DIR, [DIR[2], DIR[3], DIR[0], DIR[1]]];
export function deal(seed) { // 0 floor, 1 pillar, 2 crate; pw: 1 reach, 2 bomb, 3 kick, in glass crates
  const r = rng(seed * 7919 + 13), g = new Uint8Array(W * H), pw = new Uint8Array(W * H); for (let i = 0; i < 4; i++) r();
  for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) g[id(x, y)] = 1;
  const free = new Set([id(0, H - 1), id(1, H - 1), id(0, H - 2)]), half = []; for (let i = (W * H - 1) / 2 + 1; i < W * H; i++) if (!g[i] && !free.has(i)) half.push(i);
  for (let i = half.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [half[i], half[j]] = [half[j], half[i]]; }
  const crates = half.slice(0, PER); for (const i of crates) g[i] = g[turn(i)] = 2; [1, 1, 2, 2, 3].forEach((p, k) => { pw[crates[k]] = pw[turn(crates[k])] = p; }); return { g, pw };
}
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
function flames(g, b, bombs) { const out = new Set([b.i]), bx = b.i % W, by = (b.i / W) | 0; for (const [dx, dy] of DIR) for (let k = 1; k <= b.r; k++) { const x = bx + dx * k, y = by + dy * k; if (!inside(x, y) || g[id(x, y)] === 1 || g[id(x, y)] === 9) break; out.add(id(x, y)); if (g[id(x, y)] === 2 || bombs.some((o) => o !== b && o.i === id(x, y))) break; } return out; }
function danger(st) { const t = new Map(), due = new Map(st.bombs.map((b) => [b, b.t])); for (let more = true; more; ) { more = false; for (const b of st.bombs) for (const c of flames(st.g, b, st.bombs)) for (const o of st.bombs) if (o.i === c && due.get(o) > due.get(b)) { due.set(o, due.get(b)); more = true; } } for (const b of st.bombs) for (const c of flames(st.g, b, st.bombs)) { if (!t.has(c)) t.set(c, []); t.get(c).push(due.get(b)); } return t; }
const ringOf = (i) => { const x = i % W, y = (i / W) | 0; return Math.min(x, y, W - 1 - x, H - 1 - y); };
const shutAt = (i) => SHUT + ringOf(i) * RING;
function plan(st, me, dg, goal, max = 12) { // breadth first through time: never stand where a blast is due
  const s = st.p[me].i, seen = new Set([s * 64]), Q = [[s, 0, -1]]; let safe = null;
  while (Q.length) { const [i, t, f] = Q.shift(); const hot = dg.get(i)?.filter((d) => d >= t) ?? [], ok = !hot.length && shutAt(i) > st.t + t + 8; if (goal(i, t) && (ok || goal.any)) return { d: f, t, hit: true }; if (ok && !safe) safe = { d: f, t, hit: false }; if (t >= max) continue;
    for (let e = -1; e < 4; e++) { const d = e < 0 ? -1 : me ? (e + 2) % 4 : e; let j = i; if (d >= 0) { const x = i % W + DIR[d][0], y = ((i / W) | 0) + DIR[d][1]; if (!inside(x, y)) continue; j = id(x, y); if (st.g[j] || st.bombs.some((b) => b.i === j)) continue; } if (dg.get(j)?.some((q) => q === t + 1 || q === t)) continue; if (shutAt(j) <= st.t + t + 1) continue; const k = j * 64 + t + 1; if (seen.has(k)) continue; seen.add(k); Q.push([j, t + 1, f < 0 && t === 0 ? d : f]); } }
  return safe ?? { d: side(me, (LUCK[me]() * 4) | 0), t: 0, hit: false };
}
// each player draws luck from their own stream, so a match can be played again with the two swapped
let LUCK = [Math.random, Math.random];
const SKILL = { beginner: { see: .80, trap: 0, slip: .12 }, good: { see: .95, trap: .35, slip: .035 }, noise: { see: 1, trap: 0, slip: 1 } };
const side = (me, d) => d < 0 || !me ? d : (d + 2) % 4;
function think(st, me, k) {
  const rnd = LUCK[me];
  const s = SKILL[k], a = st.p[me], o = st.p[1 - me]; if (rnd() < s.slip) return { d: side(me, ((rnd() * 5) | 0) - 1), b: rnd() < .3 };
  let dg = danger(st); if (rnd() > s.see) dg = new Map();
  const mine = st.bombs.filter((b) => b.by === me).length, near = Math.abs(a.i % W - o.i % W) + Math.abs(((a.i / W) | 0) - ((o.i / W) | 0));
  const wouldHit = () => { const b = { i: a.i, r: a.r, t: FUSE, by: me }, st2 = { ...st, bombs: [...st.bombs, b] }, dg2 = danger(st2), out = plan(st2, me, dg2, () => true); if (!out.hit) return 0; const f = flames(st.g, b, st2.bombs); let v = 0; for (const c of f) if (st.g[c] === 2) v += st.pw[c] ? 2 : 1; if (f.has(o.i)) v += 3; if (s.trap) { let n = 0; for (const [dx, dy] of DIR) { const x = o.i % W + dx, y = ((o.i / W) | 0) + dy; if (inside(x, y) && !st.g[id(x, y)] && !dg2.has(id(x, y))) n++; } if (dg2.has(o.i) && n === 0) v += 6 * s.trap; else if (near <= 3) v += .6 + .9 * s.trap; } return v; };
  if (mine < a.n && !st.bombs.some((b) => b.i === a.i) && !(dg.get(a.i)?.length)) { const v = wouldHit(); if (v >= (near <= 3 ? 1 : k === "beginner" ? 1 : 1.5) ) return { d: -1, b: true }; }
  const hunt = st.met && rnd() < .55 + .4 * s.trap; const goal = hunt ? (i) => { const x = Math.abs(i % W - o.i % W), y = Math.abs(((i / W) | 0) - ((o.i / W) | 0)); return x + y <= 2 && (!x || !y) && x + y > 0; } : (i, t) => t > 0 && (st.pw[i] && !st.g[i] || (TURNED[me].some(([dx, dy]) => { const x = i % W + dx, y = ((i / W) | 0) + dy; return inside(x, y) && (st.g[id(x, y)] === 2 || (id(x, y) === o.i && rnd() < .5 + s.trap / 2)); })));
  const p = plan(st, me, dg, goal); return { d: p.d, b: false };
}
export function match(A, B, seed) {
  const st = { ...deal(seed), t: 0, bombs: [], p: [id(0, H - 1), id(W - 1, 0)].map((i) => ({ i, r: 2, n: 2, kick: 0, c: CELLS, m: 0 })) }, K = [A, B]; let met = 0, first = 0, own = 0, hits = 0, wall = 0;
  while (st.t < CAP && st.p.every((p) => p.c > 0) && !(st.t > SHUT + 4 * RING && st.p[0].c !== st.p[1].c)) { st.t++;
    const act = [think(st, 0, K[0]), think(st, 1, K[1])];
    const put = act.map((a, k) => a.b && st.bombs.filter((b) => b.by === k).length < st.p[k].n && !st.bombs.some((b) => b.i === st.p[k].i)); // both presses land together
    if (put[0] && put[1] && st.p[0].i === st.p[1].i) st.bombs.push({ i: st.p[0].i, r: Math.max(st.p[0].r, st.p[1].r), t: FUSE, by: -1, v: null }); // one shared bomb, nobody's
    else put.forEach((y, k) => { if (y) st.bombs.push({ i: st.p[k].i, r: st.p[k].r, t: FUSE, by: k, v: null }); });
    const kicks = []; act.forEach((a, k) => { const p = st.p[k]; if (a.d >= 0) { const x = p.i % W + DIR[a.d][0], y = ((p.i / W) | 0) + DIR[a.d][1]; if (inside(x, y) && !st.g[id(x, y)]) { const o = st.bombs.find((b) => b.i === id(x, y)); if (!o) p.i = id(x, y); else if (p.kick) kicks.push([o, a.d]); } } });
    for (const [o, d] of kicks) o.v = kicks.some(([q, e]) => q === o && e !== d) ? null : d; // kicked two ways at once, it stays
    for (const p of st.p) if (st.pw[p.i] && !st.g[p.i]) { const w = st.pw[p.i]; if (w === 1) p.r++; if (w === 2) p.n++; if (w === 3) p.kick = 1; p.got = p.i; } for (const p of st.p) if (p.got != null) { st.pw[p.got] = 0; p.got = null; }
    for (let q = 0; q < 2; q++) { const to = new Map(st.bombs.map((b) => [b, b.v === null ? b.i : b.i + DIR[b.v][0] + DIR[b.v][1] * W])), stop = []; // kicked bombs all slide at once
      for (const b of st.bombs) if (b.v !== null) { const x = b.i % W + DIR[b.v][0], y = ((b.i / W) | 0) + DIR[b.v][1]; if (!inside(x, y) || st.g[id(x, y)] || st.p.some((p) => p.i === id(x, y)) || st.bombs.some((o) => o !== b && (o.i === id(x, y) || to.get(o) === id(x, y)))) stop.push(b); }
      for (const b of stop) to.set(b, null); // two after one square: both stop, whoever is looked at first
      for (const b of st.bombs) if (b.v !== null) to.get(b) === null ? (b.v = null) : (b.i = to.get(b)); }
    for (const b of st.bombs) b.t--; const fl = new Map(); let go = st.bombs.filter((b) => b.t <= 0); const done = new Set(); while (go.length) { const b = go.pop(); if (done.has(b)) continue; done.add(b); for (const c of flames(st.g, b, st.bombs)) { fl.set(c, b.by); for (const o of st.bombs) if (o.i === c && !done.has(o)) go.push(o); } }
    for (const c of fl.keys()) if (st.g[c] === 2) st.g[c] = 0; st.bombs = st.bombs.filter((b) => !done.has(b));
    st.p.forEach((p, k) => { if (p.m > 0) p.m--; else if (fl.has(p.i)) { p.c--; p.m = MERCY; hits++; first ||= st.t; if (fl.get(p.i) === k) own++; } });
    for (let i = 0; i < W * H; i++) if (shutAt(i) === st.t && ringOf(i) < 4) { st.g[i] = 9; st.bombs = st.bombs.filter((b) => b.i !== i); }
    for (const p of st.p) if (st.g[p.i] === 9) { p.c--; wall++; p.m = MERCY; while (st.g[p.i] === 9) p.i = id((p.i % W) + Math.sign(4 - p.i % W), ((p.i / W) | 0) + Math.sign((H - 1) / 2 - ((p.i / W) | 0))); }
    if (!met) { const S = new Set([st.p[0].i]), Q = [st.p[0].i]; while (Q.length) { const i = Q.pop(); for (const [dx, dy] of DIR) { const x = i % W + dx, y = ((i / W) | 0) + dy; if (inside(x, y) && !st.g[id(x, y)] && !S.has(id(x, y))) { S.add(id(x, y)); Q.push(id(x, y)); } } } if (S.has(st.p[1].i)) { met = st.t; st.met = true; } }
  }
  const [a, b] = st.p.map((p) => p.c); return { w: a > b ? 0 : b > a ? 1 : -1, t: st.t * STEP, met: met * STEP, first: first * STEP, own, hits, wall, ko: a <= 0 || b <= 0, a, b };
}
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)], f0 = (n) => n.toFixed(0);
function run(A, B, n = +(process.env.N ?? 250)) { const M = []; for (let i = 0; i < n; i++) M.push(match(A, B, i + 1)); const T = M.map((m) => m.t), pc = (f) => (100 * M.filter(f).length / n).toFixed(1); console.log(`${A} v ${B}: first ${pc((m) => m.w === 0)}%, second ${pc((m) => m.w === 1)}%, level ${pc((m) => m.w < 0)}%  length ${f0(q(T, .1))} / ${f0(q(T, .5))} / ${f0(q(T, .9))} s  knocked out ${pc((m) => m.ko)}%  way through at ${f0(q(M.map((m) => m.met), .5))} s, first hit ${f0(q(M.map((m) => m.first || 99), .5))} s  hits ${(M.reduce((s, m) => s + m.hits, 0) / n).toFixed(1)} (own bomb ${f0(100 * M.reduce((s, m) => s + m.own, 0) / M.reduce((s, m) => s + m.hits, 0))}%), wall ${(M.reduce((s, m) => s + m.wall, 0) / n).toFixed(2)}`); }
let bad = 0; for (let s = 1; s <= 20000; s++) { const { g, pw } = deal(s); for (let i = 0; i < W * H; i++) if (g[i] !== g[turn(i)] || pw[i] !== pw[turn(i)]) { bad++; break; } if (g[id(0, H - 1)] || g[id(1, H - 1)] || g[id(0, H - 2)]) bad++; }
console.log(`20,000 deals: ${bad} not the same turned round, or without the three clear cells`);
const twins = (k, n) => { let same = 0; for (let i = 1; i <= n; i++) { LUCK = [rng(i * 31), rng(i * 77 + 5)]; const a = match(k, k, i); LUCK = [rng(i * 77 + 5), rng(i * 31)]; const b = match(k, k, i); same += a.t === b.t && a.a === b.b && a.b === b.a; } return same; };
console.log(`rules alone, players pressing at random: ${twins("noise", 3000)} of 3000 matches came out the same with the field turned and the players swapped`);
console.log(`with the scripted players choosing too: ${twins("good", 200)} of 200`); LUCK = [Math.random, Math.random];
const which = process.argv.slice(2); for (const [a, b] of [["good", "good"], ["good", "beginner"], ["beginner", "beginner"]]) if (!which.length || which.includes(a[0] + a[1] + b[0] + b[1])) run(a, b);
