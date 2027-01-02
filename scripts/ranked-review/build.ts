/**
 * bun scripts/ranked-review/build.ts : puts the review together from docs/ranked-review-jan2/{intro.md,games/*.md,data/*.json,pics/*.jpg}:
 * README.md (one table, a page a game, three lists) and, with --html=<dir>, the same as a web page with its pictures beside it.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RANKED_ROSTER } from "../../src/lib/duel/rankedRoster";

const DIR = new URL("../../docs/ranked-review-jan2/", import.meta.url).pathname;
const read = (f: string) => readFileSync(join(DIR, f), "utf8");
const MARKS = ["fun", "skill", "clarity", "look", "feel", "overall"] as const;
const LISTS = { ready: "Ready", tuning: "Needs tuning only", design: "Needs a design change" } as const;
interface Game { type: string; name: string; stamp: string; signature: string; verdict: string; fix: string; list: keyof typeof LISTS; prototype?: string; marks: Record<(typeof MARKS)[number], number>; body: string; skill: any; pic: boolean }

const ids = (RANKED_ROSTER as readonly any[]).map((x) => (typeof x === "string" ? x : x.type)) as string[];
const games: Game[] = [];
for (const type of ids) {
  if (!existsSync(join(DIR, `games/${type}.md`))) continue;
  const raw = read(`games/${type}.md`), cut = raw.indexOf("\n---\n");
  const head = Object.fromEntries(raw.slice(0, cut).split("\n").map((l) => [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1).trim()]));
  const marks = Object.fromEntries(head.marks!.split(",").map((m) => { const [k, v] = m.trim().split(/\s+/); return [k, Number(v)]; })) as any;
  for (const m of MARKS) if (!(marks[m] >= 1 && marks[m] <= 10)) throw new Error(`${type}: no mark for ${m}`);
  if (!(head.list! in LISTS)) throw new Error(`${type}: list ${head.list}`);
  const data = existsSync(join(DIR, `data/${type}.json`)) ? JSON.parse(read(`data/${type}.json`)) : {};
  games.push({ type, ...(head as any), marks, body: raw.slice(cut + 5).trim(), skill: data.skill, pic: existsSync(join(DIR, `pics/${type}.jpg`)) });
}
const mean = (g: Game) => MARKS.reduce((n, m) => n + g.marks[m], 0);
games.sort((a, b) => a.marks.overall - b.marks.overall || mean(a) - mean(b) || a.name.localeCompare(b.name));
const missing = ids.filter((t) => !games.some((g) => g.type === t));

/** Rows of the skill table: [who, easy, normal, hard, expert], "median (quarter to quarter)". */
function skillRows(g: Game): string[][] {
  if (!g.skill) return [];
  const names = [...new Set(g.skill.levels.flatMap((l: any) => Object.keys(l.who)))] as string[];
  const cell = (v: any) => (v ? `${v.med} (${v.p25}–${v.p75})` : "");
  return names.map((n) => [n.startsWith("rule: ") ? `Rule: ${n.slice(6)}` : n[0]!.toUpperCase() + n.slice(1), ...["easy", "normal", "hard", "expert"].map((l) => cell(g.skill.levels.find((x: any) => x.level === l)?.who[n]))]);
}
const HEAD = ["Computer player", "Easy", "Normal", "Hard", "Expert"];
const intro = existsSync(join(DIR, "intro.md")) ? read("intro.md").trim() : "# The Ranked roster, reviewed (2 January 2027)";
const extra = missing.length ? `\n\n**Still to come:** ${missing.join(", ")}.` : "";
const anchor = (g: Game) => g.name.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/ /g, "-");

let md = `${intro}${extra}\n\n## Every game, worst first\n\n| # | Game | Overall | Fun | Skill | Clarity | Look | Feel | Goes in | The fix |\n|---|---|---|---|---|---|---|---|---|---|\n`;
md += games.map((g, i) => `| ${i + 1} | [${g.name}](#${anchor(g)}) | **${g.marks.overall}** | ${g.marks.fun} | ${g.marks.skill} | ${g.marks.clarity} | ${g.marks.look} | ${g.marks.feel} | ${LISTS[g.list]} | ${g.fix} |`).join("\n");
md += "\n\n## A page a game\n";
for (const g of games) {
  md += `\n### ${g.name}\n\n${g.pic ? `<img src="pics/${g.type}.jpg" width="260" alt="${g.name} in play at 390 by 844">\n\n` : ""}**${g.verdict}**\n\n${MARKS.map((m) => `${m[0]!.toUpperCase()}${m.slice(1)} **${g.marks[m]}**`).join(" · ")}\n\n*Dealt now:* ${g.stamp}  \n*Signature:* ${g.signature}\n`;
  const rows = skillRows(g);
  if (rows.length) md += `\n| ${HEAD.join(" | ")} |\n|---|---|---|---|---|\n${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}\n\nMiddle score of ${g.skill.deals} deals, with the middle half in brackets.\n`;
  md += `\n${g.body.split("\n").filter(Boolean).join("\n\n")}\n`;
}
md += "\n## The three lists\n";
for (const k of ["ready", "tuning", "design"] as const) {
  const of = games.filter((g) => g.list === k).reverse();
  md += `\n### ${{ ready: "Ready", tuning: "Needs tuning only", design: "Needs a design change" }[k]} (${of.length})\n\n${of.length ? of.map((g) => `- **${g.name}** (${g.marks.overall}): ${g.fix}`).join("\n") : "None yet. Ready means 8 or more with nothing that must change first. One Match is the closest: it has the mark, but has to show why a chain died, end on a bigger blast, and give more time on Hard and Expert. Every game in the next list is a repair, not a rebuild; the exact numbers are on its page."}\n`;
}
writeFileSync(join(DIR, "README.md"), md);
console.log(`${games.length} of ${ids.length} games; missing: ${missing.join(" ") || "none"}; no picture: ${games.filter((g) => !g.pic).map((g) => g.type).join(" ") || "none"}; no figures: ${games.filter((g) => !g.skill).map((g) => g.type).join(" ") || "none"}`);
const html = process.argv.find((a) => a.startsWith("--html="))?.slice(7);
if (html) {
  const { page } = await import("./page");
  mkdirSync(join(html, "pics"), { recursive: true });
  for (const g of games) if (g.pic) copyFileSync(join(DIR, `pics/${g.type}.jpg`), join(html, `pics/${g.type}.jpg`));
  writeFileSync(join(html, "index.html"), page({ games, intro, lists: LISTS, marks: MARKS, head: HEAD, skillRows }));
}
export type { Game };
