/**
 * Builds an Arcade · Sports game's proved deal for its agreed-gameplay stamp (22 Dec 2026): the seeds each level deals,
 * each kept only when the game's oracle scores exactly 200, legal and unflagged, through the server's grade of the dealt
 * puzzle (scripts/sports-gameplay/proof.ts).
 *
 *   bun scripts/sports-gameplay-deal.ts <type> [--check] [--set=controls|arcade-b|feel]
 *
 * --set=controls builds a natural-controls stamp's deal (23 Dec 2026) from its proof in scripts/sports-controls/, and
 * --set=arcade-b a "Game changes, Arcade B" stamp's (26 Dec 2026) from its proof in scripts/arcade-b/,
 * --set=feel a "Sports feel" stamp's (30 Dec 2026) from its proof in scripts/sports-feel/.
 *
 * The four levels run side by side (this script starts itself once a level).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { LEVELS, candidateSeeds, proofFor, proofRun, reaches200, type Level } from "./sports-gameplay/proof";
import { controlsProofFor } from "./sports-controls/proof";
import { arcadeBProofFor } from "./arcade-b/proof";
import { feelProofFor } from "./sports-feel/proof";

const type = process.argv[2]!;
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const set = arg("set");
const p = await (set === "controls" ? controlsProofFor : set === "arcade-b" ? arcadeBProofFor : set === "feel" ? feelProofFor : proofFor)(type);
const day = set === "controls" ? "23" : set === "arcade-b" ? "26" : set === "feel" ? "30" : "22";
const n = p.candidates ?? 160;
const SPLIT = 4;

if (arg("level")) {
  console.error = () => {};
  const k = Number(arg("k"));
  const level = arg("level") as Level;
  const kept: number[][] = [];
  candidateSeeds(n).forEach((seed, i) => {
    if (i % SPLIT !== k) return;
    const extras = p.extras ? p.extras(level, seed) : [];
    if (extras && reaches200(proofRun(p, level, seed))) kept.push([seed, ...extras]);
  });
  console.log(`KEPT ${JSON.stringify(kept)}`);
} else {
  const jobs = LEVELS.flatMap((level) => Array.from({ length: SPLIT }, (_, k) => ({ level, k })));
  const kept: Record<Level, Map<number, number[]>> = { easy: new Map(), normal: new Map(), hard: new Map(), expert: new Map() };
  const work = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const run = Bun.spawn(["bun", import.meta.path, type, `--level=${j.level}`, `--k=${j.k}`, ...(set ? [`--set=${set}`] : [])], { stdout: "pipe", stderr: "inherit" });
      const out = await new Response(run.stdout).text();
      const line = out.split("\n").find((l) => l.startsWith("KEPT "));
      if (!line) throw new Error(`${j.level} part ${j.k}: no result`);
      for (const s of JSON.parse(line.slice(5)) as number[][]) kept[j.level].set(s[0]!, s);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  const list = (level: Level) => candidateSeeds(n).filter((s) => kept[level].has(s));
  for (const level of LEVELS) console.log(`${type} ${level}: ${list(level).length}/${n} seeds reach 200`);
  if (LEVELS.some((l) => list(l).length < 40)) throw new Error("fewer than 40 proved seeds at a level");
  const rows = Boolean(p.extras);
  const body = (level: Level) => list(level).map((s) => (rows ? `[${kept[level].get(s)!.join(",")}]` : String(s))).join(",");
  const type1 = rows ? "readonly (readonly number[])[]" : "readonly number[]";
  const text = `/**
 * ${type}'s proved deal on ${p.field} ${p.rev} (${day} Dec 2026; built by \`bun scripts/sports-gameplay-deal.ts ${type}${set ? ` --set=${set}` : ""}\`, do not edit):
 * for each level, the seeds on which the oracle scores exactly 200 through the server's grade of the dealt puzzle. Kept
 * of the ${n} candidates: ${LEVELS.map((l) => `${l} ${list(l).length}`).join(", ")}.${rows ? `\n * Each row is a seed, then ${p.extrasNote}.` : ""}
 */
export const ${p.dealName!.toUpperCase()}_DEAL: Readonly<Record<"easy" | "normal" | "hard" | "expert", ${type1}>> = {
${LEVELS.map((l) => `  ${l}: [${body(l)}],`).join("\n")}
};

/** ${rows ? "The row" : "The seed"} a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function ${p.dealName}Deal${rows ? "Row" : "Seed"}(level: "easy" | "normal" | "hard" | "expert", roomSeed: number): ${rows ? "readonly number[]" : "number"} {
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
