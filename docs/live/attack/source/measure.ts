/** Scripted matches, to set the numbers by: bun docs/live/attack/source/measure.ts [matches] */
import { BOT_SHARP, BOT_SLOW, BOT_STEADY, Rival } from "./rival";
import { newMatch, places, step, type Option } from "./sim";
const N = Number(process.argv[2] ?? 30), only = process.argv[3];
const P = { sharp: BOT_SHARP, steady: BOT_STEADY, slow: BOT_SLOW } as const, n1 = (x: number) => x.toFixed(1);
const run = (o: Option, skills: (keyof typeof P)[], seed: number) => { let m = newMatch(o, skills.length, seed); const r = skills.map((k, i) => new Rival(seed * 31 + i, P[k], i % 2)); while (!m.over) m = step(m, r.map((b, i) => b.press(m, i))); return m; };
for (const o of ["throw", "trade", "bell"] as Option[]) {
  if (only && only !== o) continue;
  for (const [a, b] of [["sharp", "sharp"], ["sharp", "steady"], ["steady", "steady"], ["steady", "slow"], ["slow", "slow"]] as const) {
    let win = 0, ko = 0, sent = 0, land = 0, can = 0, pts = [0, 0], lvl = 0;
    for (let i = 0; i < N; i++) { const flip = i % 2, m = run(o, flip ? [b, a] : [a, b], 100 + i), p = places(m); if (p[flip]! < p[1 - flip]!) win++; if (m.seats.some((s) => s.out)) ko++; if (m.seats.every((s) => s.score === 200)) lvl++; for (const s of m.seats) { sent += s.aimed; land += s.landed; can += s.cancelled; } pts[0]! += m.seats[flip]!.score; pts[1]! += m.seats[1 - flip]!.score; }
    console.log(`${o} ${a} v ${b}: first wins ${win}/${N}, full wells ${ko}, both on 200 ${lvl}; a player a match: sent at ${n1(sent / 2 / N)}, cancelled ${n1(can / 2 / N)}, landed ${n1(land / 2 / N)}; points ${Math.round(pts[0]! / N)} ${Math.round(pts[1]! / N)}`);
  }
  for (const size of [5, 16]) {
    const mix = Array.from({ length: size }, (_, i) => (["sharp", "steady", "steady", "slow", "slow"] as (keyof typeof P)[])[i % 5]!), M = Math.ceil(N / (size === 5 ? 3 : 8));
    let most = 0, aimed = 0, landed = 0, outs = 0, first = 0, spread = 0;
    for (let i = 0; i < M; i++) {
      const r = i % 5, list = [...mix.slice(r), ...mix.slice(0, r)], m = run(o, list, 500 + i), a = m.seats.map((s) => s.aimed), still = m.seats.filter((s) => !s.out).map((s) => s.aimed);
      most = Math.max(most, ...a); aimed += a.reduce((x, y) => x + y, 0) / size; spread += Math.max(...still) - Math.min(...still); landed += m.seats.reduce((x, s) => x + s.landed, 0) / size; outs += m.seats.filter((s) => s.out).length;
      if (list[places(m).indexOf(1)] === "sharp") first++;
    }
    console.log(`${o} room of ${size}: a sharp player first ${first}/${M}, out ${n1(outs / M)}, sent at each ${n1(aimed / M)} (most ${most}, widest gap between those still in ${n1(spread / M)}), landed on each ${n1(landed / M)}`);
  }
}
