/** Looks for deals worth filming: `bun pick.ts <shape> <skill|vs> <from seed> <to seed>`. The best few windows come last. */
import { play, type Run, type Skill } from "./play";
import { SETUPS } from "./setups";
const [shape, mode, a, b] = process.argv.slice(2) as ["box" | "cube" | "drum", string, string, string];
const secs = mode === "skim" || mode === "cut" ? 18 : 22, out: { score: number; line: string }[] = [];
const count = (r: Run, k: string, x: number, y: number) => r.notes.filter((n) => n.kind === k && n.t >= x && n.t < y).length;
for (let seed = +a; seed < +b; seed++) {
  const skill = (mode === "skim" || mode === "cut" ? mode : "none") as Skill;
  const r = play({ ...SETUPS[shape], seed, player: "master", skill, seconds: 60 });
  const g = mode === "vs" ? play({ ...SETUPS[shape], seed, player: "beginner", seconds: 60 }) : null;
  for (let from = 0; from < (mode === "vs" ? 1 : 1900); from += 60) {
    const to = from + secs * 60; if (r.visits.at(-1)!.t1 < to + 60 || count(r, "crash", from, to)) continue;
    const c = (k: string) => count(r, k, from, to);
    let lane = 0, best = 0; for (const v of r.visits) if (v.t0 >= from && v.t0 < to) { lane = v.lane ? lane + 1 : 0; best = Math.max(best, lane); }
    const first = r.notes.filter((n) => /^Gold first/.test(n.kind) && n.t >= from && n.t < to - 200).length, left = r.notes.filter((n) => /^(Leaves|Star first)/.test(n.kind) && n.t >= from && n.t < to - 200).length;
    const leads = r.ghosts.map((q) => { const s = r.stars.find((x) => !x.gold && x.taken && x.from <= q.t0 && x.to >= q.t0); return s && s.to >= from && s.to < to && !r.ghosts.some((o) => o.t0 > q.t0 && o.t0 <= s.to) ? (q.end - s.to) / 60 : 0; }).filter((x) => x > 0.12);
    let score = c("star") * 1.2 + Math.min(3, best / 2) + Math.min(2, c("warp")) * 2 + Math.min(1, first) * 3 + Math.min(1, left) * 2 + Math.min(3, c("tail")) * 2 + Math.min(2, c("tookgold"));
    if (!c("warp") || best < 5 || !first || !c("tail")) score -= 12;
    if (skill !== "none") score = leads.reduce((x, y) => x + y, 0) * 4 + leads.length * 1.5 + c("star") * 0.5;
    let extra = "";
    if (g) { const gs = count(g, "star", 0, to), gc = count(g, "crash", 0, to); if (gs < 2 || gs > 5 || gc < 1 || gc > 2 || count(g, "goldgone", 0, to) < 1 || g.visits.at(-1)!.t1 < to + 60) score -= 30; extra = `beginner ${gs} stars ${gc} crashes`; }
    out.push({ score, line: `${score.toFixed(1)} seed ${seed} from ${from} stars ${c("star")} lane ${best} warps ${c("warp")} goldfirst ${first} left ${left} took ${c("tookgold")} tail ${c("tail")} leads ${leads.map((x) => x.toFixed(1)).join(" ")} ${extra}` });
  }
}
console.log([shape, mode, ...out.sort((x, y) => y.score - x.score).slice(0, 4).map((x) => x.line)].join("\n  "));
