/**
 * Reads the playthrough's runs (play.ts) and lists what the measurements say is wrong, game by game. A tool, not a check:
 * the pictures are still looked at by eye.   bun scripts/audit/playthrough/report.ts <dir> [ids…]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, readdirSync, readFileSync } from "node:fs";

const [dir, ...only] = process.argv.slice(2);
const said = new Map<string, Map<string, string[]>>();
for (const game of only.length ? only : readdirSync(dir!).sort()) {
  const file = `${dir}/${game}/runs.jsonl`;
  if (!existsSync(file) || !readFileSync(file, "utf8").trim()) continue;
  // A run played again replaces the first.
  const runs = new Map<string, any>();
  for (const line of readFileSync(file, "utf8").trim().split("\n")) {
    const r = JSON.parse(line);
    runs.set(`${r.level} ${r.size.split("x")[0]} ${r.view} ${r.run}`, r);
  }
  const out = new Map<string, string[]>();
  const say = (what: string, where: string) => void out.set(what, [...(out.get(what) ?? []), where]);
  const causes: string[] = [];
  for (const [at, r] of runs) {
    for (const e of new Set<string>(r.errors)) say(e.replace(/\s+/g, " ").slice(0, 330), at);
    for (const [screen, m] of Object.entries(r.screens as Record<string, Record<string, string[]>>)) for (const [kind, list] of Object.entries(m)) for (const t of list) if (!/ 9\.9px( \(10\.0px\))?$/.test(t)) say(`${kind}: ${t}`, `${at}/${screen}`);
    for (const t of r.revealText ?? []) say(`reveal text: ${t}`, at);
    for (const t of r.canvasText ?? []) say(`canvas text: ${t.replace(/ x\d+$/, "")}`, at);
    if (r.graded && r.endTick !== r.sim.ticks) say(`TOOL: the page ended at tick ${r.endTick}, the sim at ${r.sim.ticks}`, at);
    if (!r.graded) continue;
    const score = r.graded.score;
    const claimed = Number(String(r.claimed ?? "").split("|")[1]);
    if (Number.isFinite(claimed) && claimed !== score) say(`phone claimed ${claimed}, server ${score}`, at);
    if (r.box && r.box.score !== score) say(`box ${r.box.score}, server ${score}`, at);
    if (r.reveal?.score != null && Number(r.reveal.score) !== score) say(`reveal ${r.reveal.score}, server ${score}`, at);
    if (r.box) {
      const parts = r.box.parts ?? [];
      const sum = parts.reduce((a: number, p: any) => a + (p.value ?? 0), 0);
      const max = parts.reduce((a: number, p: any) => a + (p.max ?? 0), 0);
      const names = parts.map((p: any) => `${p.name} ${p.value ?? p.text}/${p.max}`).join(", ");
      if (sum !== score) say(`box parts sum to ${sum}, score ${score}: ${names}`, at);
      if (max !== 200) say(`box maxima sum to ${max}: ${parts.map((p: any) => `${p.name} ${p.max}`).join(", ")}`, at);
      if (r.box.outcome !== r.moment?.outcome?.result) say(`finish ${r.moment?.outcome?.result}, box ${r.box.outcome}`, at);
      // Every figure the box holds is on it.
      for (const p of parts) if (p.value !== null && !new RegExp(`\\b${p.value}\\b`).test(r.box.words)) say(`the box does not show ${p.name} ${p.value}`, at);
    }
    if (r.gradeCount !== 1) say(`graded ${r.gradeCount} times`, at);
    const fin = (r.cues ?? []).filter((c: string) => /\.finish\.(win|loss)$/.test(c));
    if (fin.length !== 1) say(`finish cue ${fin.length} times`, at);
    if (r.view === "3d") {
      const flat = runs.get(at.replace("3d", "2d"));
      if (flat?.answer && flat.answer !== r.answer) say("3D and 2D sent different answers", at);
      if (!r.threeAtEnd) say("the 3D view had gone by the end", at);
    }
    causes.push(`${r.level[0] === "e" && r.level[1] === "a" ? "easy" : "expert"} ${r.run}: ${r.moment?.outcome?.result}${r.moment?.outcome?.cause ? `/${r.moment.outcome.cause}` : ""} ${score} "${r.box?.line}" (${r.sim.how ?? ""}ended ${JSON.stringify(r.sim.ended)} at ${r.sim.ticks}/${r.sim.runTicks})`);
  }
  said.set(game, out);
  console.log(`\n== ${game}: ${runs.size} runs`);
  for (const c of new Set(causes)) console.log(`   . ${c}`);
  for (const [what, where] of out) console.log(`   ! ${what}   [${where.length}: ${where.slice(0, 3).join("; ")}]`);
}
