// Tilt against thumb in one sky, same scripted pilots. Design figures only: floats, not app code. bun skytilt.mjs <pilots> [tilt lag s] [tilt wobble deg]   HELP= steadying, degrees
// Thumb: quick and exact, but firing is a lift, so the plane flies straight until the thumb is down again. Tilt: slower and shakier, and never lets go.
import { round } from "./skyroom.mjs";
const DT = 1 / 30, norm = (a) => Math.atan2(Math.sin(a), Math.cos(a)), N = +(process.env.N ?? 200), rnd = Math.random, D = Math.PI / 180, UP = process.env.UP ?? "good";
const n = +(process.argv[2] ?? 8), LAG = +(process.argv[3] ?? .12), WOB = +(process.argv[4] ?? 6), LIFT = +(process.env.LIFT ?? .3), TL = +(process.env.TL ?? .05), TW = +(process.env.TW ?? 3);
const MIX = process.env.MIX; // MIX=1: everybody on thumb, half of them great and half good: does the steadying flatten skill?
const HELP = +(process.env.HELP ?? 0) * D, PULL = +(process.env.PULL ?? 1); // the steadying hand: a nose within HELP of a rival ahead settles on them, for everybody alike
const STEP = Math.PI / 32; // both are recorded as one of 64 directions
let tw = 0, tie = 0, tg = 0, hg = 0; const rk = { t: [], h: [] };
for (let k = 0; k < N; k++) {
  const tilt = Array.from({ length: n }, (_, i) => (i + k) % 2 === 0), up = new Array(n).fill(-9), w = new Array(n).fill(0), q = Array.from({ length: n }, () => []);
  const steer = (i, want, m, t) => { if (want === null) return null; const T = tilt[i] && !MIX, lag = T ? LAG : TL, wob = (T ? WOB : TW) * D; w[i] = w[i] * .9 + (rnd() - .5) * wob * 1.5; q[i].push(want); while (q[i].length > 1 + Math.round(lag / DT)) q[i].shift(); if (!T && t - up[i] < LIFT) return null; let a = Math.round((q[i][0] + w[i]) / STEP) * STEP; if (HELP) { let b = HELP, g = 0; all.forEach((o, j) => { if (j === i || o.out > 0) return; const dx = ((o.x - m.x + W * 1.5) % W) - W / 2, dy = o.y - m.y; if (Math.hypot(dx, dy) > 340 || Math.abs(norm(m.a - o.a)) > 1.35) return; const e = norm(Math.atan2(dy, dx) - a); if (Math.abs(e) < b) { b = Math.abs(e); g = e; } }); a += g * PULL; } return a; };
  let all = [], W = 0; const r = round(tilt.map((g) => MIX ? (g ? "great" : "good") : UP), undefined, 90, 60, { steer, tick: (p, w_) => { all = p; W = w_; }, hit: (i, j, p, W, t) => (up[i] = t) }), best = Math.max(...r.got), first = r.got.flatMap((g, i) => g === best ? [i] : []);
  tw += first.filter((i) => tilt[i]).length / first.length; r.got.forEach((g, i) => tilt[i] ? tg += g : hg += g);
}
if (MIX) console.log(`${n} pilots on thumb, steadied within ${process.env.HELP ?? 0} deg, half great and half good: a great one wins ${(100 * tw / N).toFixed(0)} in 100 (give or take ${(98 / Math.sqrt(N)).toFixed(0)})`); else console.log(`${n} pilots${HELP ? `, steadied within ${process.env.HELP} deg` : ""}, half tilt (lag ${LAG} s, wobble ${WOB} deg) and half thumb (lag ${TL}, wobble ${TW}, lift ${LIFT}): a tilt player wins ${(100 * tw / N).toFixed(0)} in 100 (even 50, give or take ${(98 / Math.sqrt(N)).toFixed(0)}); cells each, tilt ${(tg / N / n * 2).toFixed(2)}, thumb ${(hg / N / n * 2).toFixed(2)}`);
