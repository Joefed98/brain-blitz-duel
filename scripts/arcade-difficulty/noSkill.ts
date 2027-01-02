/**
 * Players with no skill (2 Jan 2027): one-sentence rules anybody could follow without playing well, first written for the ranked
 * review (scripts/ranked-review/players/<type>.ts). A game exports its own as `noSkill` from players/<type>.ts, and
 * arcade-difficulty-check holds the best of them under the bar on Normal. As a tool, with the game's own three players beside them:
 *
 *   bun scripts/arcade-difficulty/noSkill.ts <type> [deals=20] [levels=easy,normal,hard,expert] [--second] [--rules] [--all]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { hashText } from "../puzzle-fairness/kit";
import { dealFor, grade, makeRng, type Level, type Who } from "../ranked-review/lib";
import { playerFor } from "./players";
import { STRENGTHS } from "./lib";

export type NoSkill = Readonly<Record<string, Who>>;
/** The best no-skill rule's most on Normal (the median over the deals). */
export const NO_SKILL_MOST = 100;

export const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2;
};
/** Every rule's score on each of the level's first `deals` deals, by the server's own grade. */
export async function noSkillScores(type: string, rules: NoSkill, level: Level, deals: number): Promise<Record<string, number[]>> {
  const out: Record<string, number[]> = {};
  for (let n = 0; n < deals; n++) {
    const puzzle = dealFor(type, level, n);
    for (const [name, who] of Object.entries(rules)) (out[name] ??= []).push(grade(puzzle, await who(puzzle, makeRng(hashText(`${type}:${level}:${n}:rule: ${name}`)), level)).score);
  }
  return out;
}

if (import.meta.main) {
  const flag = (f: string) => process.argv.includes(f);
  const [type, deals = "20", levels = "easy,normal,hard,expert"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const rules = (await import(new URL(`./players/${type}.ts`, import.meta.url).href)).noSkill as NoSkill;
  for (const level of levels.split(",") as Level[]) {
    const got = Object.entries(await noSkillScores(type!, rules, level, Number(deals))).sort((a, b) => median(b[1]) - median(a[1]));
    const line = (name: string, xs: number[], more = "") => console.log(`  ${name.padEnd(74)} median ${String(median(xs)).padEnd(6)} [${Math.min(...xs)}-${Math.max(...xs)}]${more}`);
    console.log(level);
    for (const [name, xs] of flag("--all") ? got : got.slice(0, 3)) line(`rule: ${name}`, xs);
    if (flag("--rules")) continue;
    const player = await playerFor(type as never, flag("--second"));
    const by: Record<string, number[]> = {};
    for (const who of STRENGTHS) {
      const spare: number[] = [];
      for (let n = 0; n < Number(deals); n++) {
        const puzzle = dealFor(type!, level, n) as any;
        const run = (await player(puzzle, who as never)) as any;
        (by[who] ??= []).push(grade(puzzle, { answer: run.raw }).score);
        if (run.spare != null) spare.push(run.spare);
      }
      const xs = by[who]!;
      line(who, xs, ` average ${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1)}${spare.length ? `, ${spare.length} home ${median(spare).toFixed(1)} s to spare` : ""}`);
    }
    console.log(`  master above good on ${by["master"]!.filter((x, i) => x > by["good"]![i]!).length} of ${deals}`);
  }
}
