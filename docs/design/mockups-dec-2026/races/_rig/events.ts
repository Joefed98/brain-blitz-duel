/** Every moment of a recorded run: bun events.ts <game> <level> <who> <seed> */
import { readFileSync } from "node:fs";
const [g, l, w, s] = process.argv.slice(2), r = JSON.parse(readFileSync(`.shots/races/${g}-${l}-${w}-${s}.json`, "utf8")); let last = -9, sp = 0; const out: string[] = [];
const N: any = { hover: ["", "skim", "CRASH", "scrape", "POWER"], vertigo: ["", "kick", "rub", "square", "FALL", "land", "door", "wall"], downhill: ["", "skid", "block", "POLE", "MISS", "push", "high", "low", "land"], swerve: ["", "near", "CRASH", "burn", "ROLL", "rollX", "FLIP", "flipX", "boost", "wide"] };
const V = (q: any) => Array.isArray(q.v) ? Math.hypot(...(q.v as [number, number, number])) : q.v ?? Math.hypot(q.vx ?? 0, q.vy ?? 0);
r.states.forEach((q: any, i: number) => { while (r.splits[sp] !== null && r.splits[sp] !== undefined && q.t >= r.splits[sp]) out.push(`\n|${++sp}@${r.splits[sp - 1].toFixed(1)}| `); if (q.hit !== last && q.hit > 0) { last = q.hit; const k = q.what ?? q.hitKind; out.push(`${(i / 60).toFixed(1)}${N[g!][k] ?? k}[${V(r.states[Math.max(0, i - 6)]).toFixed(0)}>${V(r.states[Math.min(r.states.length - 1, i + 14)]).toFixed(0)}]`); } });
console.log(g, l, w, s, r.t, out.join(" "));
