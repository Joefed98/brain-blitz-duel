// Bluff by the traditional rules, last player with a die wins. Scripted players, design figures only: floats, not app code.
// bun bluffdice.mjs rooms | two | room <players> <dice>     N= games of each
// Face 1 is the bolt: wild, except when the bid is on ones or in a last-die round.
const rnd = Math.random, N = +(process.env.N ?? 600), q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)], avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
export const DICE = (n) => n <= 4 ? 5 : n <= 6 ? 4 : 3;
const T = new Map(), pmf = (n, p) => { const k = n * 1000 + Math.round(p * 500); let v = T.get(k); if (!v) { v = []; let c = (1 - p) ** n; for (let i = 0; i <= n; i++) { v.push(c); c = c * (n - i) / (i + 1) * p / (1 - p); } T.set(k, v); } return v; };
/** The lowest number each face may be bid at, over [n, f]. No bid yet: one of anything. locked: a last-die round, where the face stays. */
export const lowest = (last, locked) => { const o = {}; for (let f = 1; f <= 6; f++) { if (!last) o[f] = 1; else { const [n, g] = last; if (locked) { if (f === g) o[f] = n + 1; } else if (f === g) o[f] = n + 1; else if (f === 1) o[f] = Math.ceil(n / 2); else if (g === 1) o[f] = 2 * n + 1; else if (f > g) o[f] = n; } } return o; };
const has = (h, f, wild) => h[f] + (wild && f !== 1 ? h[1] : 0), P = (f, wild) => wild && f !== 1 ? 1 / 3 : 1 / 6;
// noise: how badly they judge odds. trust: how much a bid tells them about the bidder's dice. bluff: how often the opening is on a face they haven't got.
const SKILL = { beginner: { noise: .22, trust: 0, bluff: 0, ex: .30, hold: .62 }, good: { noise: .09, trust: .10, bluff: .12, ex: .36, hold: .55 }, great: { noise: .01, trust: .14, bluff: .14, ex: .42, hold: .55 } };
/** Chances of 0, 1, 2 ... of this face among the dice this player can't see. */
const dist = (s, f, wild, D, me, by, said) => { const p = P(f, wild), b = by >= 0 && by !== me ? D[by] : 0, rest = D.reduce((x, y) => x + y, 0) - D[me] - b, A = pmf(rest, p); if (!b) return A; const B = pmf(b, Math.min(.8, p + (said === f ? s.trust : -s.trust / 5))), o = new Array(rest + b + 1).fill(0); A.forEach((x, i) => B.forEach((y, j) => (o[i + j] += x * y))); return o; };
const atleast = (d, k) => { let t = 0; for (let i = Math.max(0, k); i < d.length; i++) t += d[i]; return t; }, off = (s) => (rnd() - .5) * 2 * s.noise;
function open(s, h, D, me, locked) { const wild = !locked, F = [1, 2, 3, 4, 5, 6], k = (f) => has(h, f, wild) - (f === 1 ? .5 : 0) + rnd() * .3; let f = F.reduce((a, b) => k(b) > k(a) ? b : a); if (rnd() < s.bluff) f = 2 + ((rnd() * 5) | 0); const d = dist(s, f, wild, D, me, -1, 0), c = has(h, f, wild); let n = 1; while (atleast(d, n + 1 - c) + off(s) * .5 > .72 + rnd() * .16) n++; return [n, f]; }
function turn(s, h, D, me, last, by, locked, solo) {
  const wild = !locked, sum = D.reduce((x, y) => x + y, 0), [n, g] = last, d = dist(s, g, wild, D, me, by, g), T = atleast(d, n - has(h, g, wild)) + off(s), L = lowest(last, locked); let best = null, v = -1;
  for (const f in L) for (let k = L[f]; k <= Math.min(sum, L[f] + 1); k++) { const t = atleast(dist(s, +f, wild, D, me, by, g), k - has(h, +f, wild)) + off(s), w = t * (1 - .30) + .20 + (f === "1" && h[1] === 0 ? -.05 : 0); if (w > v) { v = w; best = [k, +f]; } }
  if (solo && (solo === "hit" || D[me] < solo)) { const e = Math.max(0, (d[n - has(h, g, wild)] ?? 0) + off(s) * .5); if (e > 1 - T && e > v && (solo === "hit" || e > s.ex)) return "exact"; }
  return !best || 1 - T > v ? "challenge" : best; }
/** exact: "others" (Joe's rule), "none", "turn" (the player on turn may call it, for a die back) or "hit" (they may, and the bidder loses a die). last: the last-die round is played. */
export function game(K, d0 = DICE(K.length), { exact = "others", first = -1, slow = 1, last: lastdie = true, swap = false } = {}) {
  const n = K.length, D = new Array(n).fill(d0), S = K.map((k) => SKILL[k]), done = new Array(n).fill(false), out = []; let t = 3, at = first >= 0 ? first : (rnd() * n) | 0, special = false; const m = { rounds: 0, bids: 0, lie: 0, ex: 0, exok: 0, wait: [], specials: 0, firstout: 0, lens: [] };
  const next = (i) => { do i = (i + 1) % n; while (!D[i]); return i; };
  while (D.filter(Boolean).length > 1) {
    const alive = D.filter(Boolean).length, H = D.map((k) => { const h = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < k; i++) h[1 + ((rnd() * 6) | 0)]++; return h; }), locked = special, wild = !locked; special = false; m.rounds++; const t0 = t; t += 1.8 + (locked ? 1.2 : 0);
    let last = open(S[at], H[at], D, at, locked), by = at, call = null; t += (1.8 + rnd() * 2.4) * slow; m.bids++; at = next(at); const count = () => H.reduce((s, h) => s + has(h, last[1], wild), 0);
    for (;;) {
      if (exact.startsWith("others") && alive > 2) { let c = -1; for (let i = next(at); i !== by; i = next(i)) if (D[i] < d0) { const e = dist(S[i], last[1], wild, D, i, by, last[1])[last[0] - has(H[i], last[1], wild)] ?? 0; if (e + off(S[i]) * .5 > S[i].ex) { c = i; break; } } if (c >= 0) { call = ["exact", c]; t += .8 + rnd() * .8; break; } }
      const a = turn(S[at], H[at], D, at, last, by, locked, alive > 2 ? 0 : exact === "turn" || exact === "others+turn" ? d0 : exact === "hit" ? "hit" : 0); t += (1.5 + rnd() * 2.2) * slow; if (typeof a === "string") { call = [a, at]; break; } last = a; by = at; at = next(at); m.bids++; }
    const c = count(); let who, up = false; if (call[0] === "exact") { m.ex++; who = call[1]; up = c === last[0]; if (up) { m.exok++; if (exact === "hit") { who = by; up = false; } } } else { const lie = c < last[0]; m.lie += lie; who = lie ? by : call[1]; }
    t += 1.2 + Math.min(3, .25 * c) + 1.4; if (up) D[who] = Math.min(d0, D[who] + 1); else { D[who]--; if (!D[who]) { out.push(who); if (out.length === 1) m.firstout = t; } else if (D[who] === 1 && !done[who] && lastdie) { done[who] = true; special = true; m.specials++; } }
    at = D[who] ? who : next(who); m.lens.push(t - t0); }
  out.push(D.findIndex(Boolean)); return { ...m, t, out, win: out[n - 1] };
}
const pc = (v) => (100 * v).toFixed(0), what = process.argv[2] ?? "rooms";
const share = (n, d, one, rest, o, k = N) => { let w = 0; for (let i = 0; i < k; i++) { const K = new Array(n).fill(rest); K[i % n] = one; w += game(K, d, o).win === i % n; } return pc(w / k); };
const line = (n, d, o) => { const M = Array.from({ length: N }, () => game(new Array(n).fill("good"), d, o)), R = M.reduce((s, m) => s + m.rounds, 0), sum = (k) => M.reduce((s, m) => s + m[k], 0), mm = (v) => (v / 60).toFixed(1); console.log(`${String(n).padStart(2)} players, ${d} each (${n * d}): ${mm(q(M.map((m) => m.t), .1))} / ${mm(q(M.map((m) => m.t), .5))} / ${mm(q(M.map((m) => m.t), .9))} min, ${(R / N).toFixed(0)} rounds of ${avg(M.flatMap((m) => m.lens)).toFixed(0)} s, ${(sum("bids") / R).toFixed(1)} bids, ${pc(sum("lie") / (R - sum("ex")))}% of challenges right, Exact ${(sum("ex") / N).toFixed(1)} a game and right ${pc(sum("exok") / Math.max(1, sum("ex")))}%, ${(sum("specials") / N).toFixed(1)} last-die rounds, first out after ${mm(q(M.map((m) => m.firstout), .5))} min | one great among good wins ${share(n, d, "great", "good", o)}, among beginners ${share(n, d, "great", "beginner", o)} (even ${pc(1 / n)})`); };
if (import.meta.main && what === "rooms") for (const n of [2, 3, 4, 5, 6, 8, 10, 12, 16]) for (const d of n <= 4 ? [5] : n <= 6 ? [5, 4, 3] : n <= 8 ? [4, 3] : [3, 2]) line(n, d);
if (import.meta.main && what === "two") for (const lastd of [true, false]) for (const exact of ["none", "turn", "hit"]) { const o = { exact, last: lastd }, k = N * 5; console.log(`Exact ${exact}, last-die rounds ${lastd ? "on" : "off"}`); line(2, 5, o); let w = 0; for (let i = 0; i < k; i++) w += game(["good", "good"], 5, { ...o, first: 0 }).win === 0; console.log(`   whoever starts wins ${(100 * w / k).toFixed(1)}; great beats good ${share(2, 5, "great", "good", o, k)}, great beats beginner ${share(2, 5, "great", "beginner", o, k)}, good beats beginner ${share(2, 5, "good", "beginner", o, k)}`); }
if (import.meta.main && what === "room") { const [n, d] = process.argv.slice(3).map(Number); line(n, d, { exact: "others+turn" }); }
