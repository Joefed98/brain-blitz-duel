// Bluff, measured with scripted players. Design figures only: floats, not app code. bun bluff.mjs [training seconds, 40]
// Dice: 0 is the bolt (counts as any number); 1 to 5 stand for the faces 2 to 6. A bid is n * 5 + (f - 1).
const rnd = Math.random, D = 5, P = 1 / 3;
const roll = () => { const c = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < D; i++) c[(rnd() * 6) | 0]++; return c; };
const has = (h, f) => h[0] + h[f], N = (b) => (b / 5) | 0, F = (b) => (b % 5) + 1, bid = (n, f) => n * 5 + f - 1;
const C = [1, 5, 10, 10, 5, 1], tail = (k, p = P) => { let s = 0; for (let i = Math.max(k, 0); i <= 5; i++) s += C[i] * p ** i * (1 - p) ** (5 - i); return k > 5 ? 0 : s; };
const best = (h) => { let b = 5; for (let f = 5; f >= 1; f--) if (has(h, f) > has(h, b)) b = f; return b; };
export const SPOT = +(process.env.SPOT ?? 0); // what an exact call wins. 0 switches it off.
// ---- the great player: trained against itself (regret matching, sampled). It sees its own dice, the bid it faces and its own last bid,
// and thinks in moves, not numbers: call, call it exact, one more of theirs, my best face, my second best, a face I don't have
const R = new Map(), node = (k, n) => { let x = R.get(k); if (!x) R.set(k, (x = { r: new Float64Array(n), s: new Float64Array(n) })); return x; };
const order = (h) => [5, 4, 3, 2, 1].sort((a, b) => h[b] - h[a]), up = (last, f) => { let n = N(last); if (bid(n, f) <= last) n++; return bid(n, f); };
const acts = (h, last) => { const o = order(h); if (last < 0) { const a = []; for (let n = 1; n <= 4; n++) for (const f of [o[0], o[1], o[4]]) a.push(bid(n, f)); return a; } return [-1, SPOT ? -2 : -1, last + 5, up(last, o[0]), up(last, o[1]), up(last, o[4])]; };
const key = (h, last, mine) => { const o = order(h); return last < 0 ? `o${h[0]}${h[o[0]]}${h[o[1]]}` : `${N(last)}|${has(h, F(last))}|${h[0]}${h[o[0]]}|${N(up(last, o[0]))}|${mine < 0 ? 0 : F(mine) === F(last) ? 1 : 2}`; };
const strat = (x) => { let t = 0; for (const v of x.r) t += v > 0 ? v : 0; return Array.from(x.r, (v) => t > 0 ? Math.max(v, 0) / t : 1 / x.r.length); };
const pick = (p) => { let r = rnd(); for (let i = 0; i < p.length; i++) if ((r -= p[i]) < 0) return i; return p.length - 1; };
const settle = (H, last, a, seat) => { const t = has(H[0], F(last)) + has(H[1], F(last)); return a === -1 ? (t < N(last) ? 1 : -1) : (t === N(last) ? SPOT : -1); };
function walk(H, last, mine, seat, me) { // value to `me`
  const A = acts(H[seat], last), x = node(key(H[seat], last, mine[seat]), A.length), s = strat(x);
  const go = (i) => A[i] < 0 || N(A[i]) > 8 ? (seat === me ? 1 : -1) * settle(H, last, A[i] < 0 ? A[i] : -1, seat) : walk(H, A[i], seat ? [mine[0], A[i]] : [A[i], mine[1]], 1 - seat, me);
  if (seat !== me) { for (let i = 0; i < s.length; i++) x.s[i] += s[i]; return go(pick(s)); }
  const v = A.map((_, i) => go(i)); let e = 0; v.forEach((q, i) => (e += q * s[i])); v.forEach((q, i) => (x.r[i] += q - e)); return e;
}
function open2(H, me) { // both open at once: the higher stands, the lower answers
  const X = H.map((h) => node(key(h, -1, -1), 12)), A = H.map((h) => acts(h, -1)), S = X.map(strat), o = A[1 - me][pick(S[1 - me])]; for (let i = 0; i < 12; i++) X[1 - me].s[i] += S[1 - me][i];
  const v = A[me].map((m) => { if (m === o) return 0; const b = me ? [o, m] : [m, o], hi = b[0] > b[1] ? 0 : 1; return walk(H, b[hi], b, 1 - hi, me); });
  let e = 0; v.forEach((q, i) => (e += q * S[me][i])); v.forEach((q, i) => (X[me].r[i] += q - e));
}
const avg = (x) => { let t = 0; for (const v of x.s) t += v; return Array.from(x.s, (v) => t ? v / t : 1 / x.s.length); };
const great = { open: (h) => { const x = R.get(key(h, -1, -1)); return x ? acts(h, -1)[pick(avg(x))] : good.open(h); }, turn: (h, last, mine, theirs) => { const x = R.get(key(h, last, mine)); return x ? acts(h, last)[pick(avg(x))] : good.turn(h, last, mine, theirs); } };
// ---- a good player knows the odds, believes a bid says something, and bluffs now and then
const good = {
  open: (h) => { const b = rnd() < .2 ? 1 + ((rnd() * 5) | 0) : best(h); return bid(Math.max(2, Math.min(4, has(h, best(h)) + (rnd() < .5 ? 1 : 0))), b); },
  turn: (h, last, mine, theirs) => {
    const f = F(last), t = tail(N(last) - has(h, f), .42); let top = null, tv = -1;
    for (let b = last + 1; b <= last + 7; b++) { const v = tail(N(b) - has(h, F(b)), theirs >= 0 && F(theirs) === F(b) ? .42 : .31) + rnd() * .12; if (v > tv) { tv = v; top = b; } }
    return 1 - t > tv * .85 ? -1 : top; } };
// ---- a beginner says what they've got, and calls when it sounds like a lot
const novice = { open: (h) => bid(Math.max(1, has(h, best(h))), best(h)), turn: (h, last) => { const need = N(last) - has(h, F(last)); if (need > 2 || (need === 2 && rnd() < .5)) return -1; const b = best(h); let n = N(last); if (bid(n, b) <= last) n++; return n - has(h, b) > 2 ? -1 : bid(n, b); } };
function hand(A, B, first = null) {
  const H = [roll(), roll()], P2 = [A, B]; let b, t = 1.5, bids = 0; // the shake
  b = [A.open(H[0]), B.open(H[1])]; t += 3 + rnd() * 1.5; // level openings: a toss, in place of the second try
  let seat = b[0] === b[1] ? +(rnd() < .5) : b[0] > b[1] ? 1 : 0, last = Math.max(...b); const lowOpen = seat;
  for (;;) { const a = P2[seat].turn(H[seat], last, b[seat], b[1 - seat]); t += 1.6 + rnd() * 2.6; if (a < 0 || N(a) > 10) { const v = settle(H, last, a < 0 ? a : -1, seat), w = v > 0 ? seat : 1 - seat, c = has(H[0], F(last)) + has(H[1], F(last)); return { w, by: Math.abs(v), t: t + 1.6 + .35 * Math.min(c, 8), bids, lie: c < N(last), spot: a === -2, first: lowOpen, seat, n: N(last) }; } last = a; b[seat] = a; seat = 1 - seat; bids++; } }
function match(A, B, to = 4) { const s = [0, 0]; let t = 0, n = 0; while (s[0] < to && s[1] < to) { const h = hand(A, B); s[h.w] += h.by; t += h.t; n++; } return { w: s[0] >= to ? 0 : 1, t, n, s }; }
const LIM = +(process.argv[2] ?? 40) * 1000, t0 = Date.now(); let T = 0, cut = false; for (; Date.now() - t0 < LIM; T++) { open2([roll(), roll()], T & 1); if (!cut && Date.now() - t0 > LIM / 3) { cut = true; for (const x of R.values()) x.s.fill(0); } }
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)];
const duel = (n, A, B, k = 6000) => { let w = 0; const ts = [], hs = []; for (let i = 0; i < k; i++) { const m = match(A, B); w += m.w === 0; ts.push(m.t); hs.push(m.n); } console.log(`${n}: first wins ${(100 * w / k).toFixed(1)}%  length ${q(ts, .1).toFixed(0)} / ${q(ts, .5).toFixed(0)} / ${q(ts, .9).toFixed(0)} s, longest ${Math.max(...ts).toFixed(0)}  hands ${q(hs, .5)}`); };
console.log(`trained ${T} hands in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${R.size} situations`);
duel("great v great", great, great); duel("great v good", great, good); duel("great v beginner", great, novice); duel("good v beginner", good, novice); duel("good v good", good, good);
let k = 30000, lie = 0, low = 0, spot = 0, sw = 0, bids = 0, caller = 0, n = 0; for (let i = 0; i < k; i++) { const h = hand(great, great); lie += h.lie; low += h.w === h.first; spot += h.spot; sw += h.spot && h.w === h.seat; bids += h.bids; caller += h.w === h.seat; n += h.n; }
console.log(`great v great, a hand: last bid a lie ${(100 * lie / k).toFixed(0)}%, caller right ${(100 * caller / k).toFixed(0)}%, the one who opened lower wins ${(100 * low / k).toFixed(1)}%, exact calls ${(100 * spot / k).toFixed(1)}% (right ${(100 * sw / spot).toFixed(0)}%), raises ${(bids / k).toFixed(2)}, last bid ${(n / k).toFixed(1)} dice`);
