/**
 * Builds the proved banks of the Logic gameplay build (22 Dec 2026, src/lib/duel/logicDec22/). For each level, board i is
 * whatever the game's own try makes from seed LEVEL_SEED + 7919 × i; the first `size` proved ones are kept with their i, so
 * any entry can be proved again on its own and a rebuild is the same byte for byte (Trail's Normal boards were collected
 * over several runs: every one rebuilds from its i, though a fresh full run may keep a few others).
 *
 *   bun scripts/logic-dec22-bank.ts <game…> [--level=hard]   write the banks (on every core)
 *   bun scripts/logic-dec22-bank.ts <game…> --check          rebuild every entry from its own seed and compare
 *                                          --check --every=20 (one entry in 20: Trail's search takes seconds a board)
 *   BANK_JOBS=2 uses two cores.
 */
import { cpus } from "node:os";
import { readFileSync, writeFileSync } from "node:fs";

import { withSeededRandom } from "../src/lib/duel/random";
import { setDealPin } from "../src/lib/duel/dealEra";
import { LOGIC_DEC22_LEVELS, type LogicDec22Level } from "../src/lib/duel/logicDec22/live";

export interface BankSpec {
  file: string;
  /** Boards a level keeps. */
  size: number | Readonly<Record<LogicDec22Level, number>>;
  /** The levels it holds (every level without it). */
  levels?: readonly LogicDec22Level[];
  /** One try under the seeded randomness: a proved entry, or null. */
  attempt(level: LogicDec22Level): unknown | null;
  /** Tries in a worker's block. */
  block?: number;
}
type Entry = { i: number } & Record<string, unknown>;

/** The builders, loaded on demand so one game's bank never needs another's. */
export const LOGIC_DEC22_BANKS: Readonly<Record<string, () => Promise<BankSpec>>> = {
  tents: async () => ({ file: "tentsBank.server.json", size: 100, attempt: (await import("../src/lib/duel/logicDec22/tents.server")).tryTentsCamp, block: 60 }),
  lightup: async () => ({ file: "lampBank.server.json", size: 100, attempt: (await import("../src/lib/duel/logicDec22/lamp.server")).tryLamp, block: 400 }),
  trail: async () => ({ file: "trailBank.server.json", size: { easy: 100, normal: 300, hard: 100, expert: 100 }, attempt: (await import("../src/lib/duel/logicDec22/trail.server")).tryTrail, block: 2 }),
  // Trail's smaller grids (trailRev 2, 26 Dec 2026, puzzlesB/trail.server.ts); each board is dealt in eight turns.
  trailB: async () => ({ file: "../puzzlesB/trailBank.server.json", size: { easy: 60, normal: 100, hard: 60, expert: 40 }, attempt: (await import("../src/lib/duel/puzzlesB/trail.server")).tryTrailTurns, block: 6 }),
  bridges: async () => ({ file: "bridgesBank.server.json", size: 100, attempt: (await import("../src/lib/duel/logicDec22/bridges.server")).tryReefs, block: 1500 }),
  safe: async () => ({ file: "safeBank.server.json", size: 100, attempt: (await import("../src/lib/duel/logicDec22/safeSlips.server")).trySafeSlips, block: 30 }),
  sudoku: async () => ({ file: "boxBank.server.json", size: 100, attempt: (await import("../src/lib/duel/logicDec22/box.server")).tryBox, block: 60 }),
  // The level pace's boards (paceRev 1, 2 Jan 2027): only the levels whose boards changed.
  tentsPace: async () => ({ file: "tentsPaceBank.server.json", size: 200, levels: ["easy", "hard", "expert"], attempt: (await import("../src/lib/duel/logicDec22/tents.server")).tryTentsCamp, block: 60 }),
  shikakuPace: async () => ({ file: "shikakuPaceBank.server.json", size: 200, levels: ["normal", "hard", "expert"], attempt: (await import("../src/lib/duel/logicDec22/shikaku.server")).tryShikaku, block: 400 }),
  lampPace: async () => ({ file: "lampPaceBank.server.json", size: 200, attempt: (await import("../src/lib/duel/logicDec22/lamp.server")).tryLamp, block: 400 }),
  bridgesPace: async () => ({ file: "bridgesPaceBank.server.json", size: 200, levels: ["hard", "expert"], attempt: (await import("../src/lib/duel/logicDec22/bridges.server")).tryReefs, block: 1500 }),
  bridgesPace2: async () => ({ file: "bridgesPace2Bank.server.json", size: 200, levels: ["easy"], attempt: (await import("../src/lib/duel/logicDec22/bridges.server")).tryReefs, block: 1500 }),
  boxPace: async () => ({ file: "boxPaceBank.server.json", size: 200, attempt: (await import("../src/lib/duel/logicDec22/box.server")).tryBox, block: 60 }),
  trailPace: async () => ({ file: "../puzzlesB/trailPaceBank.server.json", size: 60, levels: ["easy", "hard", "expert"], attempt: (await import("../src/lib/duel/puzzlesB/trail.server")).tryTrailTurns, block: 2 }),
  shikaku: async () => ({ file: "shikakuBank.server.json", size: 100, attempt: (await import("../src/lib/duel/logicDec22/shikaku.server")).tryShikaku, block: 400 }),
};

/** The banks before the level pace are built and proved on the rules of their day. */
export function bankEra(game: string): void {
  setDealPin("preLevelPace", !/Pace2?$/.test(game));
  setDealPin("preLevelPace2", game.endsWith("Pace"));
}

const LEVEL_SEED: Readonly<Record<LogicDec22Level, number>> = { easy: 20261222, normal: 20262222, hard: 20263222, expert: 20264222 };

export function rebuildEntry(spec: BankSpec, level: LogicDec22Level, i: number): Entry | null {
  const made = withSeededRandom((LEVEL_SEED[level] + 7919 * i) >>> 0, () => spec.attempt(level));
  return made ? { i, ...(made as object) } : null;
}
export const bankPath = (spec: BankSpec) => new URL(`../src/lib/duel/logicDec22/${spec.file}`, import.meta.url);
export const readBank = (spec: BankSpec) => JSON.parse(readFileSync(bankPath(spec), "utf8")) as Record<LogicDec22Level, Entry[]>;

const sizeOf = (spec: BankSpec, level: LogicDec22Level) => (typeof spec.size === "number" ? spec.size : spec.size[level]);

async function buildLevel(game: string, spec: BankSpec, level: LogicDec22Level): Promise<Entry[]> {
  const block = spec.block ?? 200;
  const size = sizeOf(spec, level);
  const done = new Map<number, Entry[]>();
  let next = 0;
  const kept = (): { list: Entry[]; full: boolean } => {
    const seen = new Set<string>();
    const list: Entry[] = [];
    for (let b = 0; done.has(b); b++)
      for (const e of done.get(b)!) {
        const { i: _i, ...rest } = e;
        const key = JSON.stringify(rest);
        if (seen.has(key) || list.length >= size) continue;
        seen.add(key);
        list.push(e);
      }
    return { list, full: list.length >= size };
  };
  const worker = async () => {
    const proc = Bun.spawn(["bun", import.meta.path, game, `--worker=${level}`], { stdin: "pipe", stdout: "pipe", stderr: "inherit" });
    const reader = proc.stdout.getReader();
    const text = new TextDecoder();
    let buffer = "";
    while (!kept().full) {
      const b = next++;
      proc.stdin.write(`${b * block} ${block}\n`);
      await proc.stdin.flush();
      while (!buffer.includes("\n")) {
        const { value, done: end } = await reader.read();
        if (end) throw new Error(`${game} ${level}: a worker stopped`);
        buffer += text.decode(value);
      }
      const at = buffer.indexOf("\n");
      done.set(b, JSON.parse(buffer.slice(0, at)) as Entry[]);
      buffer = buffer.slice(at + 1);
    }
    proc.kill();
  };
  await Promise.all(Array.from({ length: Number(process.env.BANK_JOBS) || Math.max(1, cpus().length) }, worker));
  return kept().list;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const games = args.filter((a) => !a.startsWith("--"));
  const only = args.find((a) => a.startsWith("--level="))?.slice(8);
  const asWorker = args.find((a) => a.startsWith("--worker="))?.slice(9) as LogicDec22Level | undefined;
  if (asWorker) {
    bankEra(games[0]!);
    const spec = await LOGIC_DEC22_BANKS[games[0]!]!();
    for await (const line of console) {
      const [from, n] = line.split(" ").map(Number);
      const out: Entry[] = [];
      for (let i = from!; i < from! + n!; i++) {
        const e = rebuildEntry(spec, asWorker, i);
        if (e) out.push(e);
      }
      console.log(JSON.stringify(out));
    }
    process.exit(0);
  }
  let failed = 0;
  for (const game of games.length ? games : Object.keys(LOGIC_DEC22_BANKS)) {
    bankEra(game);
    const spec = await LOGIC_DEC22_BANKS[game]!();
    const held = spec.levels ?? LOGIC_DEC22_LEVELS;
    const bank = readBank(spec);
    for (const level of held) {
      if (only && level !== only) continue;
      const started = Date.now();
      if (args.includes("--check")) {
        const every = Number(args.find((a) => a.startsWith("--every="))?.slice(8) ?? 1);
        const picked = bank[level].filter((_, k) => k % every === 0);
        const bad = picked.filter((e) => JSON.stringify(rebuildEntry(spec, level, e.i)) !== JSON.stringify(e));
        if (bad.length || bank[level].length !== sizeOf(spec, level)) failed++;
        console.log(`${bad.length ? "FAIL" : "PASS"} ${game} ${level}: ${bank[level].length} boards, ${picked.length} rebuilt, ${bad.length} differ from their seed's rebuild (${Date.now() - started} ms)`);
        continue;
      }
      bank[level] = await buildLevel(game, spec, level);
      writeFileSync(bankPath(spec), `{\n${held.map((l) => `  "${l}": [\n${(bank[l] ?? []).map((e) => `    ${JSON.stringify(e)}`).join(",\n")}\n  ]`).join(",\n")}\n}\n`);
      console.log(`${game} ${level}: ${bank[level].length} boards, the last from try ${bank[level].at(-1)?.i} (${Math.round((Date.now() - started) / 1000)} s)`);
    }
  }
  if (failed) process.exit(1);
}
