/** How much each skill is worth on the same deals: `bun compare-skills.ts <shape> <first seed> <runs> [grow] [startLen]`. Prints one line a deal: stars and gold with none, skim, corner cut. */
import { goldsBy, play, type Skill } from "./play";
import { SETUPS } from "./setups";
const [k, a, n, grow, len] = process.argv.slice(2);
for (let seed = Number(a); seed < Number(a) + Number(n); seed++) {
  const row = (grow ? ["none"] : ["none", "skim", "cut"]).map((skill) => {
    const r = play({ ...SETUPS[k as "drum"], ...(grow ? { grow: Number(grow), startLen: Number(len) } : {}), seed, player: "master", skill: skill as Skill, seconds: 60 });
    return [r.stars.filter((s) => s.taken && !s.gold).length, goldsBy(r, 1e9), r.crashes.length, r.detours, r.routes, r.lens.at(-1)?.len ?? 0].join(",");
  });
  console.log(row.join(" "));
}
