// Spitfire, measured with scripted players. Design figures only: floats, not app code. bun spitfire.mjs
// Side-on sky, metres and seconds. Height is speed. The bead fills while the rival is in the cone; let go to fire.
const W = 900, TOP = 1000, G = 62, VMIN = 80, VMAX = 320, STALL = 88, TURN = 2.6, R = 340, CONE = .30, REAR = 1.35, DT = 1 / 60, CELLS = 5, CAP = 90;
const FILL = [.6, 1.2, 1.9]; // seconds of bead for one, two, three cells
const wrap = (d) => ((d + W * 1.5) % W) - W / 2, norm = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = Math.random;
const clouds = (r = rnd) => { const L = []; for (let i = 0; i < 3; i++) { const x = 60 + r() * 330, y = 200 + r() * 600, s = 55 + r() * 45; L.push([x, y, s], [W - x, y, s]); } return L; };
const inCloud = (C, p) => C.some(([x, y, s]) => Math.hypot(wrap(p.x - x), p.y - y) < s);
const plane = (x, a) => ({ x, y: 500, a, v: 190, c: CELLS, bead: 0, cool: 0, stall: 0 });
function fly(p, want, low, top) { // want: heading, or null for hands off
  if (p.stall > 0) { p.stall -= DT; p.a += norm(-Math.PI / 2 - p.a) * 2.2 * DT; p.v = Math.min(p.v + G * 1.3 * DT, 160); } else { let turn = 0; if (want !== null) { const m = TURN * Math.min(1, .55 + 95 / p.v) * (p.v < 130 ? p.v / 130 : 1); turn = Math.max(-m * DT, Math.min(m * DT, norm(want - p.a))); p.a = norm(p.a + turn); } p.v += (-G * Math.sin(p.a) + (195 - p.v) * .45 - Math.abs(turn / DT) * 14) * DT; p.v = Math.max(VMIN - 10, Math.min(VMAX, p.v)); if (p.v < STALL && Math.sin(p.a) > .15) p.stall = .9; }
  p.x = (p.x + Math.cos(p.a) * p.v * DT + W) % W; p.y += Math.sin(p.a) * p.v * DT; if (p.y > top) { p.y = top; p.a = Math.cos(p.a) > 0 ? -.35 : Math.PI + .35; } if (p.y < low) { p.y = low; p.a = Math.cos(p.a) > 0 ? .35 : Math.PI - .35; p.v *= .75; }
}
const sees = (a, b, C, lead = 0) => { const dx = wrap(b.x - a.x), dy = b.y - a.y, d = Math.hypot(dx, dy); return d < R && Math.abs(norm(Math.atan2(dy, dx) - a.a)) < CONE && Math.abs(norm(a.a - b.a)) < REAR && !inCloud(C, b) && !(a.stall > 0); };
const SKILL = { beginner: { late: 26, err: .45, hold: () => 1, dodge: .3, e: 0 }, good: { late: 15, err: .18, hold: () => rnd() < .4 ? 2 : 1, dodge: .6, e: .5 }, great: { late: 9, err: .05, hold: (o) => o.stall > 0 ? 3 : rnd() < .4 ? 2 : 1, dodge: .75, e: .5 } };
class Pilot { constructor(k) { this.s = SKILL[k]; this.q = []; this.goal = 1; this.br = 0; this.dir = 1; this.w = 0; }
  act(me, o, C, low, top) { const s = this.s; this.q.push({ ...o }); const e = this.q.length > s.late ? this.q.shift() : this.q[0]; this.w += (rnd() - .5) * .08; this.w *= .97;
    const dx = wrap(e.x - me.x), dy = e.y - me.y, d = Math.hypot(dx, dy), to = Math.atan2(dy, dx), behind = Math.abs(norm(Math.atan2(-dy, -dx) - e.a)) < .7 && d < R * 1.15; let want;
    if (this.br > 0) { this.br--; want = me.a + this.dir * 1.4; } else if ((e.bead > .18 || behind) && Math.abs(norm(to - me.a)) > 1.4 && rnd() < s.dodge * .06) { this.br = 30 + rnd() * 40; this.dir = rnd() < .5 ? 1 : -1; if (s.e && me.v < 150) this.dir = Math.cos(me.a) > 0 ? -1 : 1; want = me.a + this.dir * 1.4; }
    else { const t = Math.min(d / 330, 1) * (.4 + s.e * .5); want = Math.atan2(dy + Math.sin(e.a) * e.v * t, dx + Math.cos(e.a) * e.v * t) + this.w * s.err * 6; if (me.v < 118 + 20 * s.e && Math.sin(want) > 0) want = Math.cos(me.a) > 0 ? -.3 : Math.PI + .3; }
    if (me.y < low + 60 && Math.sin(want) < 0) want = Math.cos(want) > 0 ? .25 : Math.PI - .25; if (me.y > top - 40 && Math.sin(want) > 0) want = Math.cos(want) > 0 ? -.15 : Math.PI + .15;
    return { want, fire: me.bead >= FILL[this.goal - 1] || (me.bead >= FILL[0] && Math.abs(norm(to - me.a)) > CONE * (.95 - s.e * .12)) }; } }
export function match(A, B, delay = 0) {
  const C = clouds(), p = [plane(120, 0), plane(W - 120, Math.PI)], k = [new Pilot(A), new Pilot(B)]; let t = 0, first = 0, shots = [0, 0, 0], lost = 0, low = 0, top = TOP, tail = 0, stalls = 0; const old = [[], []];
  while (t < CAP && p.every((q) => q.c > 0)) { t += DT; if (t > 60) { top = TOP - (t - 60) / 30 * 520; }
    const seen = p.map((q, i) => { old[i].push({ ...q }); return old[i].length > delay ? old[i].shift() : old[i][0]; });
    const a = [k[0].act(p[0], seen[1], C, low, top), k[1].act(p[1], seen[0], C, low, top)]; p.forEach((q, i) => { const s0 = q.stall; fly(q, a[i].want, low, top); if (q.stall > 0 && s0 <= 0) stalls++; });
    p.forEach((q, i) => { const o = p[1 - i]; q.cool = Math.max(0, q.cool - DT); if (q.cool) return; if (sees(q, o, C)) { q.bead = Math.min(q.bead + DT, FILL[2]); tail += DT; if (a[i].fire) { const n = q.bead >= FILL[2] - .01 ? 3 : q.bead >= FILL[1] ? 2 : q.bead >= FILL[0] ? 1 : 0; if (n) { o.c -= n; shots[n - 1]++; first ||= t; q.bead = 0; q.cool = 2; k[i].goal = k[i].s.hold(o); } } } else { if (q.bead >= FILL[0]) lost++; q.bead = Math.max(0, q.bead - DT * 4); } }); }
  const [a, b] = p.map((q) => Math.max(0, q.c)); return { w: a > b ? 0 : b > a ? 1 : -1, t, first, shots, lost, tail, ko: !a || !b, stalls };
}
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)], f0 = (n) => n.toFixed(0);
function run(A, B, delay = 0, n = +(process.env.N ?? 700)) { const M = []; for (let i = 0; i < n; i++) M.push(match(A, B, delay)); const T = M.map((m) => m.t), pc = (f) => (100 * M.filter(f).length / n).toFixed(1), sum = (f) => M.reduce((s, m) => s + f(m), 0) / n; console.log(`${A} v ${B}${delay ? `, rival drawn ${f0(delay * 1000 / 60)} ms late` : ""}: left ${pc((m) => m.w === 0)}%, right ${pc((m) => m.w === 1)}%, level ${pc((m) => m.w < 0)}%  length ${f0(q(T, .1))} / ${f0(q(T, .5))} / ${f0(q(T, .9))} s  shot down ${pc((m) => m.ko)}%  first hit ${f0(q(M.map((m) => m.first || 99), .5))} s  hits of 1, 2, 3 cells ${[0, 1, 2].map((i) => sum((m) => m.shots[i]).toFixed(1)).join(", ")}  beads lost ${sum((m) => m.lost).toFixed(1)}  stalls ${sum((m) => m.stalls).toFixed(1)}`); }
const only = process.argv[2]; for (const [a, b, d] of [["good", "good", 0], ["good", "good", 9], ["great", "great", 0], ["great", "good", 0], ["good", "beginner", 0], ["great", "beginner", 0], ["beginner", "beginner", 0]]) if (!only || only === a + b) run(a, b, d);
