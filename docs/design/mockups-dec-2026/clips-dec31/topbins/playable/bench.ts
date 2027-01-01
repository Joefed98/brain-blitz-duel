/** bun bench.ts <player> <level> <n> [kind] [from]: how each kind of play ends. */
import { KINDS, dealPlay, type Kind } from "./deals"; import { BEGINNER, MASTER, REGULAR, playOut } from "./players";
const [who = "master", level = "normal", n = "10", only, from = "1"] = process.argv.slice(2), P = { master: MASTER, regular: REGULAR, beginner: BEGINNER }[who]!;
for (const k of only ? [only as Kind] : KINDS) {
  const c: Record<string, number> = {}, l: string[] = [], b0 = performance.now(); let t = 0, dr = 0;
  for (let s = +from; s < +from + +n; s++) { const r = playOut({ spec: dealPlay(k, s, level), level, player: P, seed: s }); c[r.over] = (c[r.over] ?? 0) + 1; t += r.t; dr += r.drift; l.push(`${s}:${r.over}${r.first ? "*" : ""}/${r.touches}/${r.t.toFixed(1)}`); if (process.env.DBG) console.log(s, r.over, r.strokes.map((q) => `${q.kick.type}(${q.x.toFixed(0)},${q.z.toFixed(0)})>(${q.kick.x.toFixed(1)},${q.kick.y.toFixed(1)},${q.kick.z.toFixed(1)})b${q.kick.bow.toFixed(1)}p${q.kick.power.toFixed(2)}@${q.t0}-${q.struck}${q.early ? "e" : ""}`).join(" ")); }
  console.log(who, level, k, JSON.stringify(c), `${(t / +n).toFixed(1)} s, ${((performance.now() - b0) / +n).toFixed(0)} ms each, moved ${dr}\n  `, l.join(" "));
}
