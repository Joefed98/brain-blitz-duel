/* Would a learned set of moves win every round? Looks for the best fixed build list it can find (random lists, then three
   rounds of changing the best ones), trying each on the same practice deals, then plays the winner on deals it never saw.
     node learned.mjs [level=normal] [practice deals=14] [fresh deals=40] */
import { runAll, line } from "./players.mjs";
const O = globalThis.OP, [level = "normal", a = 14, b = 40] = process.argv.slice(2), r = O.rng(99);
const pick = (l) => l[Math.floor(r() * l.length)];
const item = (i) => (i < 2 || r() < 0.5 ? (() => { const s = O.SET.slice(); for (let j = 7; j > 0; j--) { const k = Math.floor(r() * (j + 1)); [s[j], s[k]] = [s[k], s[j]]; } return { k: s[0], or: s.slice(1) }; })() : { up: r() < 0.5 ? 0 : 1, n: Math.floor(r() * 4) });
const fresh = () => Array.from({ length: 16 }, (_, i) => item(i));
const change = (l) => l.map((q, i) => (r() < 0.2 ? item(i) : q));
const mean = (l) => l.reduce((x, y) => x + y, 0) / l.length;
async function grade(lists, n, from) { const rows = await runAll(lists.flatMap((order) => Array.from({ length: n }, (_, i) => [from + i, level, "learned", { order }]))); return lists.map((order, j) => ({ order, rows: rows.slice(j * n, j * n + n) })).map((q) => ({ ...q, m: mean(q.rows.map((x) => x.total)) })); }
let best = (await grade(Array.from({ length: 160 }, fresh), +a, 20001)).sort((x, y) => y.m - x.m).slice(0, 8), tried = 160;
for (let g = 0; g < 3; g++) { const kids = best.flatMap((q) => Array.from({ length: 8 }, () => change(q.order))); tried += kids.length; best = [...best, ...(await grade(kids, +a, 20001))].sort((x, y) => y.m - x.m).slice(0, 8); }
const say = (l) => l.map((o) => (o.k ? o.k : `up${"AB"[o.up]}#${o.n + 1}`)).join(" ");
console.log(`${level}: the best three of ${tried} lists, each on ${b} deals it never saw`);
const on = await grade(best.slice(0, 3).map((q) => q.order), +b, 30001);
on.forEach((t, i) => console.log(`  ${best[i].m.toFixed(0)} on its ${a} practice deals, then`, JSON.stringify(line(t.rows)), `\n    185 or more on ${t.rows.filter((q) => q.total >= 185).length} of ${b}; 200 on ${t.rows.filter((q) => q.total === 200).length}   ${say(best[i].order)}`));
const m = await runAll(Array.from({ length: +b }, (_, i) => [30001 + i, level, "master"])); console.log("  master on the same deals:", JSON.stringify(line(m)), `\n  185 or more on ${m.filter((q) => q.total >= 185).length}`);
