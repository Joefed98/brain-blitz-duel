/**
 * The difficulty pass over the arcade games (2 Jan 2027; docs/arcade-difficulty-jan2027.md). For every game it re-tuned:
 *
 *  1. rooms deal the new stamp at every level, and the stamp before it with the `arcadePreDifficulty` era pinned;
 *  2. rounds on the stamps before (scripts/fixtures/arcade-difficulty-legacy.json.gz, recorded before any change) grade to
 *     exactly the same result, whole;
 *  3. 200 on the dealt deals through the server's own grade: four a level here, every deal of every level with --full.
 *  4. a player with no skill (`noSkill` in players/<type>.ts: the ranked review's one-sentence rules) stays at or under 100 on Normal:
 *     the median over six dealt deals of the best of them.
 *
 *   bun scripts/arcade-difficulty-check.ts [games…] [--full] [--level=hard] [--part=k/n]   (every n-th game from the k-th)
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { gradeHash, type LegacyRun } from "./arcade-difficulty/legacy";
import { dealAt } from "./arcade-difficulty/lib";
import { median, NO_SKILL_MOST, noSkillScores, type NoSkill } from "./arcade-difficulty/noSkill";
import type { Proof } from "./arcade-difficulty/proof";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const QUICK = 4;
const asked = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const levels = (process.argv.find((a) => a.startsWith("--level="))?.slice(8).split(",") ?? LEVELS) as Level[];
const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
if (!(Number.isInteger(part) && Number.isInteger(parts) && part >= 1 && part <= parts)) {
  console.log("FAIL arcade-difficulty-check: bad --part (expected k/n with 1 <= k <= n)");
  process.exit(1);
}
let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};

const dir = new URL("./arcade-difficulty/proofs/", import.meta.url);
const games = readdirSync(dir).map((f) => f.replace(/\.ts$/, "")).sort();
const legacy = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/arcade-difficulty-legacy.json.gz", import.meta.url))).toString()) as LegacyRun[];

for (const game of games.filter((g, i) => (asked.length ? asked.includes(g) : i % parts === part - 1))) {
  const proof = (await import(new URL(`${game}.ts`, dir).href)).proof as Proof;
  const stored = legacy.filter((r) => r.type === game);
  ok(stored.length >= LEVELS.length, `${game}: rounds on the stamp before are stored (${stored.length})`);
  for (const r of stored) {
    ok((r.puzzle as any)[proof.field] !== proof.rev, `${game} ${r.level}: the stored round is on an older stamp`);
    const now = gradeHash(r.puzzle, r.raw);
    ok(now.score === r.score && now.hash === r.hash, `${game} ${r.level}: a stored ${proof.field} ${(r.puzzle as any)[proof.field]} round grades as before (${r.score}, now ${now.score})`);
  }
  for (const level of levels) {
    if (proof.levels && level !== "normal") ok(JSON.stringify((GAME_LEVELS as any)[proof.type]?.levels?.[level]?.settings) === JSON.stringify(proof.levels[level]), `${game} ${level}: gameLevels holds the sim's own settings`);
    const was = typeof proof.before === "number" ? proof.before : proof.before[level];
    for (let n = 0; n < 4; n++) {
      const p = dealAt(proof.type, level, n) as any;
      ok(p[proof.field] === proof.rev && proof.holds(level, p), `${game} ${level}: rooms deal ${proof.field} ${proof.rev} from the proved list (${p[proof.field]}, ${p.seed})`);
    }
    const pin = setDealPin("arcadePreDifficulty", true);
    ok((dealAt(proof.type, level, 0) as any)[proof.field] === was, `${game} ${level}: arcadePreDifficulty deals ${proof.field} ${was}`);
    setDealPin("arcadePreDifficulty", pin);
    const count = proof.count(level);
    const which = FULL ? Array.from({ length: count }, (_, i) => i) : Array.from({ length: Math.min(QUICK, count) }, (_, i) => Math.floor((i * count) / QUICK));
    const low: string[] = [];
    for (const n of which) {
      const { puzzle, raw } = proof.win(level, n);
      const score = gradeAnswer(puzzle, raw, 0).score;
      ok(score === 200, `${game} ${level} deal ${n}: the winning run scores ${score}`);
      if (score !== 200) low.push(`${n}:${score}`);
    }
    console.log(`  ${game} ${level}: ${which.length - low.length} of ${which.length} deals at 200 through the server${low.length ? ` (${low.join(" ")})` : ""}`);
  }
  const players = new URL(`./arcade-difficulty/players/${game}.ts`, import.meta.url);
  const rules = existsSync(players) && levels.includes("normal") ? ((await import(players.href)).noSkill as NoSkill | undefined) : undefined;
  if (rules)
    for (const [name, xs] of Object.entries(await noSkillScores(proof.type, rules, "normal", 6))) ok(median(xs) <= NO_SKILL_MOST, `${game}: no skill, no score: "${name}" makes ${median(xs)} on Normal (at most ${NO_SKILL_MOST})`);
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`FAIL ${f}`);
  console.log(`FAIL: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS: ${checks} checks`);
