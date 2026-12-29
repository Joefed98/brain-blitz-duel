// A Spitfire room of nine to sixteen: two skies at once, the top half of each meet in the final, the rest fly for the lower places.
// Scripted players, design figures only. bun skyheats.mjs [heat seconds] [final seconds]
import { round } from "./skyroom.mjs";
const [H = 50, E = 55] = import.meta.main ? process.argv.slice(2).map(Number) : [], N = +(process.env.N ?? 150), rnd = Math.random, mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const split = (n) => { const a = Math.ceil(n / 2), b = n - a, up = [Math.ceil(a / 2), Math.ceil(b / 2)]; return { skies: [a, b], up, final: up[0] + up[1], low: n - up[0] - up[1] }; };
/** Best first; level pilots in chance order (the real rule: whoever got to that number first). `tie`: the last place up was level. */
const order = (ids, got, up) => { const L = mix(ids.map((id, i) => [id, got[i]])).sort((x, y) => y[1] - x[1]); return { L: L.map(([id]) => id), tie: up < L.length && L[up - 1][1] === L[up][1] }; };
export function night(K, h = H, e = E) {
  const s = split(K.length), ids = mix(K.map((_, i) => i)), skies = [ids.slice(0, s.skies[0]), ids.slice(s.skies[0])], heat = skies.map((I) => round(I.map((i) => K[i]), undefined, h, 999)), o = heat.map((h, k) => order(skies[k], h.got, s.up[k]));
  const top = o.flatMap(({ L }, k) => L.slice(0, s.up[k])), low = o.flatMap(({ L }, k) => L.slice(s.up[k])), fin = round(top.map((i) => K[i]), undefined, e, Math.max(0, e - 30)), sec = round(low.map((i) => K[i]), undefined, e, Math.max(0, e - 30));
  const best = Math.max(...fin.got), won = top.filter((_, i) => fin.got[i] === best), place = new Array(K.length); top.forEach((id, i) => place[id] = -100 - fin.got[i]); low.forEach((id, i) => place[id] = -sec.got[i]);
  return { top, won, place, best, tie: o.map((x) => x.tie), hits: [heat[0].hits, heat[1].hits, fin.hits, sec.hits], first: o.map(({ L }) => L[0]), cut: heat.map((h, k) => [...h.got].sort((x, y) => y - x)[s.up[k] - 1]) };
}
if (import.meta.main) {
  for (let n = 9; n <= 16; n++) { const s = split(n); console.log(`${n}: skies ${s.skies.join(" and ")}, go up ${s.up.join(" and ")}, final ${s.final}, the rest ${s.low}`); }
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  for (const [name, K] of [["16 mixed (4 great, 6 good, 6 beginner)", [...Array(4).fill("great"), ...Array(6).fill("good"), ...Array(6).fill("beginner")]], ["16 good", Array(16).fill("good")], ["one great among 15 good", ["great", ...Array(15).fill("good")]], ["12 mixed (3, 5, 4)", [...Array(3).fill("great"), ...Array(5).fill("good"), ...Array(4).fill("beginner")]]]) {
    const R = Array.from({ length: N }, () => night(K)), of = (k) => K.filter((x) => x === k).length, up = (k) => of(k) ? Math.round(100 * avg(R.map((r) => r.top.filter((i) => K[i] === k).length / of(k)))) : "-", win = (k) => Math.round(100 * avg(R.map((r) => r.won.filter((i) => K[i] === k).length / r.won.length)));
    console.log(`${name}: reach the final great ${up("great")}%, good ${up("good")}%, beginner ${up("beginner")}%; win it great ${win("great")}, good ${win("good")}, beginner ${win("beginner")}; a hit every ${(H / avg(R.map((r) => r.hits[0]))).toFixed(1)} s in a heat, ${(E / avg(R.map((r) => r.hits[2]))).toFixed(1)} s in the final; cells to go up ${avg(R.flatMap((r) => r.cut)).toFixed(1)}; last place up level ${Math.round(100 * avg(R.flatMap((r) => r.tie.map(Number))))}%; best in the final ${avg(R.map((r) => r.best)).toFixed(1)}; shared first ${Math.round(100 * avg(R.map((r) => +(r.won.length > 1))))}%; a heat's leader wins it ${Math.round(100 * avg(R.map((r) => +r.won.some((i) => r.first.includes(i)))))}%`);
  }
}
