/* Can 200 be reached on every deal? Lets the strongest player try each deal up to ten times and keeps its best. Also plays each
   best round again from its list of actions and checks the score comes out the same.   node reach.mjs [deals=20] [levels] */
import { runAll } from "./players.mjs";
const O = globalThis.OP, [n = 20, lv = "easy,normal,hard,expert"] = process.argv.slice(2);
for (const l of lv.split(",")) {
  const best = new Map(); let left = Array.from({ length: +n }, (_, i) => 1001 + i);
  for (let t = 0; t < 10 && left.length; t += 2) {
    const rows = await runAll(left.flatMap((s) => [0, 1].map((k) => [s, l, "master", { salt: (t + k) * 7777 }])));
    for (const q of rows) if (!best.has(q.seed) || q.total > best.get(q.seed).total) best.set(q.seed, q);
    left = left.filter((s) => best.get(s).total < 200);
  }
  const b = [...best.values()], again = b.filter((q) => O.score(O.replay(q.seed, l, q.log)).total === q.total).length;
  console.log(`${l}: 200 on ${b.filter((q) => q.total === 200).length} of ${n}, lowest best ${Math.min(...b.map((q) => q.total))}; short: ${b.filter((q) => q.total < 200).map((q) => `${q.seed} ${q.total} ${q.twist}`).join(", ") || "none"}; replay the same ${again} of ${n}`);
}
