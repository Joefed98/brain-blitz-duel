/**
 * The Strategy gameplay build's deal banks (22 Dec 2026, docs/gameplay/README.md "Arcade · Strategy"): one builder for
 * every game that deals only seeds a planning player has taken to exactly 200 through the server's own grade.
 *
 * A game's `<game>-deal….ts` script declares its bank and calls `dealMain`:
 *   bun scripts/<script>.ts            builds (WORKERS processes; keeps the first `want` candidates a level that prove)
 *   bun scripts/<script>.ts --check    replays every stored witness and rebuilds the deal file byte for byte
 * Witnesses are the runs' input logs alone; the phone's checkpoints are made again by playing them (`grade`).
 */
import { appendFileSync, existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";

export type BankLevel = "normal" | "easy" | "hard" | "expert";
export const BANK_LEVELS: readonly BankLevel[] = ["normal", "easy", "hard", "expert"];
const WORKERS = 4;

export interface DealBank {
  /** The script's own file URL (its workers run it again). */
  script: string;
  out: URL;
  witness: URL;
  /** The deal constant's name and the comment above it. */
  constant: string;
  about: string;
  want: number;
  /** The planning player: its input log for a seed, or null where it fell short. */
  solve: (seed: number, level: BankLevel) => string | null;
  /** The server's verdict on a log: null when it is a legal, unflagged run of exactly 200 with every part full, else why not. */
  problem: (seed: number, level: BankLevel, log: string) => string | null;
}

/** The i-th candidate seed: a fixed stream of 31-bit seeds. */
export function candidateSeed(i: number): number {
  let x = (Math.imul(i + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 1) | 1;
}

type Row = { level: BankLevel; i: number; seed: number; log: string | null };
export type DealWitness = { level: BankLevel; i: number; log: string };
export interface StoredWitnesses {
  tried: Record<BankLevel, number>;
  witnesses: DealWitness[];
}
export function readWitnesses(url: URL): StoredWitnesses {
  return JSON.parse(gunzipSync(readFileSync(url)).toString()) as StoredWitnesses;
}

function fileText(bank: DealBank, stored: StoredWitnesses): string {
  const seeds = (level: BankLevel) => stored.witnesses.filter((w) => w.level === level).map((w) => candidateSeed(w.i));
  const kept = BANK_LEVELS.map((level) => `${level} ${seeds(level).length} of the first ${stored.tried[level]}`).join(", ");
  return `/**
 * ${bank.about}
 * Built by \`bun ${bank.script.slice(bank.script.indexOf("scripts/"))}\`, do not edit. Kept: ${kept} candidates. Server-only.
 */
export const ${bank.constant}: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly number[]>> = {
${BANK_LEVELS.map((level) => `  ${level}: [${seeds(level).join(",")}],`).join("\n")}
};
`;
}

async function build(bank: DealBank): Promise<void> {
  const stem = `${tmpdir()}/strategy-deal-${process.pid}`;
  const files = Array.from({ length: WORKERS }, (_, k) => `${stem}-${k}.jsonl`);
  await Promise.all(
    files.map(
      (file, k) =>
        new Promise<void>((done, fail) => {
          const p = spawn(process.execPath, [new URL(bank.script).pathname, `--worker=${k}`, `--stem=${stem}`], { stdio: ["ignore", "ignore", "inherit"] });
          p.on("exit", (code) => (code === 0 ? done() : fail(new Error(`worker ${k} exited ${code} (${file})`))));
        }),
    ),
  );
  const rows = files.flatMap((f) => (existsSync(f) ? (readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) as Row[]) : []));
  for (const f of files) if (existsSync(f)) unlinkSync(f);
  const stored: StoredWitnesses = { tried: { normal: 0, easy: 0, hard: 0, expert: 0 }, witnesses: [] };
  for (const level of BANK_LEVELS) {
    const own = rows.filter((r) => r.level === level).sort((a, b) => a.i - b.i);
    let kept = 0;
    for (const r of own) {
      if (kept >= bank.want) break;
      stored.tried[level] = r.i + 1;
      if (!r.log) continue;
      stored.witnesses.push({ level, i: r.i, log: r.log });
      kept++;
    }
    console.log(`${level}: ${kept} proved of the first ${stored.tried[level]} candidates`);
  }
  writeFileSync(bank.out, fileText(bank, stored));
  writeFileSync(bank.witness, gzipSync(JSON.stringify(stored), { level: 9 }));
}

/** One worker: every WORKERS-th candidate of each level until all workers together have `want` proved. */
function worker(bank: DealBank, k: number, stem: string): void {
  const count = (level: BankLevel) => {
    let n = 0;
    for (let w = 0; w < WORKERS; w++) {
      const f = `${stem}-${w}.jsonl`;
      if (!existsSync(f)) continue;
      for (const line of readFileSync(f, "utf8").split("\n")) if (line.startsWith(`{"level":"${level}"`) && !line.endsWith(`"log":null}`)) n++;
    }
    return n;
  };
  for (const level of BANK_LEVELS)
    for (let i = k; i < bank.want * 12; i += WORKERS) {
      if (count(level) >= bank.want) break;
      const seed = candidateSeed(i);
      const log = bank.solve(seed, level);
      const good = log !== null && bank.problem(seed, level, log) === null;
      appendFileSync(`${stem}-${k}.jsonl`, JSON.stringify({ level, i, seed, log: good ? log : null }) + "\n");
    }
}

/** Every stored witness through the server's grade (or every `step`-th a level), and the deal file against them. */
export function checkBank(bank: DealBank, step = 1): { problems: string[]; replayed: number; stored: number } {
  const stored = readWitnesses(bank.witness);
  const problems: string[] = [];
  let replayed = 0;
  for (const level of BANK_LEVELS) {
    const own = stored.witnesses.filter((w) => w.level === level);
    if (own.length < bank.want) problems.push(`${level}: ${own.length} proved seeds, ${bank.want} wanted`);
    if (own.some((w, n) => n > 0 && w.i <= own[n - 1]!.i)) problems.push(`${level}: witnesses out of the candidates' order`);
    own.forEach((w, n) => {
      if (n % step) return;
      replayed++;
      const why = bank.problem(candidateSeed(w.i), level, w.log);
      if (why) problems.push(`${level} seed ${candidateSeed(w.i)}: ${why}`);
    });
  }
  if (fileText(bank, stored) !== readFileSync(bank.out, "utf8")) problems.push("the deal file differs from the one its witnesses build");
  return { problems, replayed, stored: stored.witnesses.length };
}

export async function dealMain(bank: DealBank): Promise<void> {
  const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  if (opt("worker") !== undefined) return worker(bank, Number(opt("worker")), opt("stem")!);
  if (process.argv.includes("--check")) {
    const r = checkBank(bank);
    for (const p of r.problems.slice(0, 40)) console.log(`  - ${p}`);
    console.log(r.problems.length ? `FAIL ${bank.constant}: ${r.problems.length} problems` : `PASS ${bank.constant}: ${r.replayed} witnesses replay to exactly 200 through the server's grade; the deal file rebuilds byte for byte`);
    process.exit(r.problems.length ? 1 : 0);
  }
  const t0 = Date.now();
  await build(bank);
  console.log(`in ${Math.round((Date.now() - t0) / 1000)} s`);
}
