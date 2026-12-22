/**
 * Builds an Arcade · Sports game's proved deal for its agreed-gameplay stamp (22 Dec 2026): the seeds each level deals,
 * each kept only when the game's oracle scores exactly 200, legal and unflagged, through the server's grade of the dealt
 * puzzle (scripts/sports-gameplay/proof.ts).
 *
 *   bun scripts/sports-gameplay-deal.ts <type> [--check]
 *
 * The four levels run side by side (this script starts itself once a level).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { LEVELS, candidateSeeds, proofFor, proofRun, reaches200, type Level } from "./sports-gameplay/proof";

const type = process.argv[2]!;
const p = await proofFor(type);
const n = p.candidates ?? 160;
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SPLIT = 4;

if (arg("level")) {
  console.error = () => {};
  const k = Number(arg("k"));
  const kept = candidateSeeds(n).filter((seed, i) => i % SPLIT === k && reaches200(proofRun(p, arg("level") as Level, seed)));
  console.log(`KEPT ${JSON.stringify(kept)}`);
} else {
  const jobs = LEVELS.flatMap((level) => Array.from({ length: SPLIT }, (_, k) => ({ level, k })));
  const kept: Record<Level, Set<number>> = { easy: new Set(), normal: new Set(), hard: new Set(), expert: new Set() };
  const work = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const run = Bun.spawn(["bun", import.meta.path, type, `--level=${j.level}`, `--k=${j.k}`], { stdout: "pipe", stderr: "inherit" });
      const out = await new Response(run.stdout).text();
      const line = out.split("\n").find((l) => l.startsWith("KEPT "));
      if (!line) throw new Error(`${j.level} part ${j.k}: no result`);
      for (const s of JSON.parse(line.slice(5)) as number[]) kept[j.level].add(s);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  const list = (level: Level) => candidateSeeds(n).filter((s) => kept[level].has(s));
  for (const level of LEVELS) console.log(`${type} ${level}: ${list(level).length}/${n} seeds reach 200`);
  if (LEVELS.some((l) => list(l).length < 40)) throw new Error("fewer than 40 proved seeds at a level");
  const text = `/**
 * ${type}'s proved deal on ${p.field} ${p.rev} (22 Dec 2026; built by \`bun scripts/sports-gameplay-deal.ts ${type}\`, do not edit):
 * for each level, the seeds on which the oracle scores exactly 200 through the server's grade of the dealt puzzle. Kept
 * of the ${n} candidates: ${LEVELS.map((l) => `${l} ${list(l).length}`).join(", ")}.
 */
export const ${p.dealName!.toUpperCase()}_DEAL: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: [${list(l).join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function ${p.dealName}DealSeed(level: "easy" | "normal" | "hard" | "expert", roomSeed: number): number {
  const deal = ${p.dealName!.toUpperCase()}_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`;
  if (process.argv.includes("--check")) {
    const same = readFileSync(p.dealFile!, "utf8") === text;
    console.log(`${same ? "PASS" : "FAIL"} ${p.dealFile} ${same ? "matches" : "differs from"} a fresh build`);
    if (!same) process.exit(1);
  } else {
    writeFileSync(p.dealFile!, text);
    console.log(`wrote ${p.dealFile}`);
  }
}
