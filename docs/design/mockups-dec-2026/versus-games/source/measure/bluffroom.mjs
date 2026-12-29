// Bluff at a full table, measured with scripted players. Design figures only: floats, not app code. bun bluffroom.mjs
// A hand: new dice, and the bid carries on round the table from where it stopped. A call: everybody else backs one side in secret.
// OPEN=secret plays the first idea instead: everybody opens at once and the highest stands. It killed the bidding at big tables.
const rnd = Math.random, P = 1 / 3, NEXT = +(process.env.NEXT ?? 88); // no new hand after this many seconds
export const DICE = (n) => n <= 2 ? 5 : n <= 4 ? 4 : n <= 6 ? 3 : n <= 9 ? 2 : 1;
const TO = +(process.env.TO ?? 99), DUEL = +(process.env.DUEL ?? 3);
const bid = (n, f) => n * 5 + f - 1, N = (b) => (b / 5) | 0, F = (b) => (b % 5) + 1, has = (h, f) => h[0] + h[f];
const T = new Map(), tail = (k, n, p) => { if (k <= 0) return 1; if (k > n) return 0; const q = Math.round(p * 100), key = k * 1e5 + n * 1e3 + q; let v = T.get(key); if (v === undefined) { v = 0; let c = (1 - p) ** n; for (let i = 0; i <= n; i++) { if (i >= k) v += c; c = c * (n - i) / (i + 1) * p / (1 - p); } T.set(key, v); } return v; };
const SECRET = process.env.OPEN === "secret", SKILL = { beginner: { noise: .24, trust: P, open: .74, bluff: 0, self: 1 }, good: { noise: .10, trust: .36, open: .60, bluff: .12, self: 0 }, great: { noise: .01, trust: .37, open: .60, bluff: .12, self: 0 } };
const chance = (s, h, b, hid, said) => Math.max(0, Math.min(1, tail(N(b) - has(h, F(b)), hid, said === F(b) ? s.trust : P - (said ? .015 : 0)) + (rnd() - .5) * 2 * s.noise));
const open = (s, h, hid) => { const f0 = rnd() < s.bluff ? 1 + ((rnd() * 5) | 0) : [5, 4, 3, 2, 1].reduce((a, f) => has(h, f) > has(h, a) ? f : a, 5); if (s.self) return bid(Math.max(1, has(h, f0) + Math.floor(hid * (.12 + rnd() * .2))), f0); let n = 1; while (tail(n + 1 - has(h, f0), hid, P) + (rnd() - .5) * s.noise > (SECRET ? s.open : .80 + rnd() * .15)) n++; return bid(n, f0); };
const turn = (s, h, last, hid) => { const t = chance(s, h, last, hid, F(last)); let top = -1, v = -1; for (let b = last + 1; b <= last + 5; b++) { const c = chance(s, h, b, hid, F(last)), w = c * .72 + .17 * (1 - s.self); if (w > v) { v = w; top = b; } } return (1 - t) > v ? -1 : top; };
export function round(K) {
  const n = K.length, d = DICE(n), all = n * d, c = new Array(n).fill(0), acts = new Array(n).fill(0), S = K.map((k) => SKILL[k]); let t = 3, hands = 0, raises = 0, lies = 0, split = 0, from = (rnd() * n) | 0; const gap = [], idle = new Array(n).fill(0), waits = [];
  while (t < NEXT && Math.max(...c) < TO) {
    const H = K.map(() => { const h = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < d; i++) h[(rnd() * 6) | 0]++; return h; }), hid = all - d, o = H.map((h, i) => SECRET || i === from ? open(S[i], h, hid) : -1); hands++; t += SECRET ? 5.5 : 2 + 1.4 + rnd() * 1.8; // the shake, then the first bid
    const hi = Math.max(...o), who = o.flatMap((b, i) => b === hi ? [i] : []); let by = who.sort((a, b) => c[a] - c[b] || acts[a] - acts[b] || rnd() - .5)[0], last = hi, at = (by + 1) % n; acts[by]++; const t0 = t;
    for (;;) { const a = turn(S[at], H[at], last, hid); t += 1.4 + rnd() * 1.8; acts[at]++; if (a < 0) break; last = a; by = at; at = (at + 1) % n; raises++; } from = (at + 1) % n;
    gap.push(t - t0); const f = F(last), have = H.reduce((s, h) => s + has(h, f), 0), yes = have >= N(last); lies += !yes; if (yes) c[by] += DUEL; else c[at] += DUEL; let y = 0;
    for (let i = 0; i < n; i++) if (i !== by && i !== at) { const v = chance(S[i], H[i], last, hid, f) > .5; y += v; if (v === yes) c[i]++; } if (n > 3) split += Math.min(y, n - 2 - y) > 0;
    t += (n > 2 ? 3 : 0) + 1.2 + Math.min(3, .28 * have) + 1.6; }
  const m = Math.max(...c); return { c, t, hands, raises, lies, split, first: c.flatMap((v, i) => v === m ? [i] : []), acts, gap };
}
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)];
const run = (n, k = 4000) => { const f = (one, rest) => { let w = 0; for (let i = 0; i < k; i++) { const K = new Array(n).fill(rest), s = i % n; K[s] = one; const r = round(K); if (r.first.includes(s)) w += 1 / r.first.length; } return 100 * w / k; };
  const M = []; for (let i = 0; i < k; i++) M.push(round(new Array(n).fill("good"))); const H = M.reduce((s, m) => s + m.hands, 0), sum = (g) => M.reduce((s, m) => s + g(m), 0);
  console.log(`${String(n).padStart(2)} players, ${DICE(n)} dice each, ${n * DICE(n)} on the table: ${q(M.map((m) => m.t), .1).toFixed(0)} / ${q(M.map((m) => m.t), .5).toFixed(0)} / ${q(M.map((m) => m.t), .9).toFixed(0)} s, ${(H / k).toFixed(1)} hands, ${(sum((m) => m.raises) / H).toFixed(1)} raises, lie ${(100 * sum((m) => m.lies) / H).toFixed(0)}%, table split ${(100 * sum((m) => m.split) / H).toFixed(0)}%, longest wait 9 in 10 under ${q(M.flatMap((m) => m.gap), .9).toFixed(0)} s, top cells ${q(M.map((m) => Math.max(...m.c)), .5)}, shared first ${(100 * sum((m) => m.first.length > 1) / k).toFixed(0)}%, never on the spot ${(100 * sum((m) => m.acts.filter((a) => !a).length) / k / n).toFixed(0)}%  |  one great among good wins ${f("great", "good").toFixed(0)}, among beginners ${f("great", "beginner").toFixed(0)}, one beginner among good ${f("beginner", "good").toFixed(0)} (even share ${(100 / n).toFixed(0)})`); };
if (import.meta.main) for (const n of [3, 4, 5, 6, 8, 9, 10, 12, 16]) run(n);
