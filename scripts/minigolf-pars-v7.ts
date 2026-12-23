/**
 * Crazy Golf golfRev 7's pars (23 Dec 2026, Joe: a club strikes the ball 0.1 s after the stroke is let go). The holes and
 * their proved routes are golfRev 6's (scripts/minigolf-holes-bank-v6.ts): a stroke struck on the same tick rolls the same.
 * Only a windmill reads the tick, so only a windmill hole's par can move, and only as a person has to let go sooner.
 *
 *  1. golfRev 6's own rule, on golfRev 7, for every windmill hole at every level: the median strokes of ELITE_RUNS runs of
 *     the human-limited elite bot, never below the proved route.
 *  2. Five runs' median also moves by luck. So where it moved, WIDE_RUNS runs on golfRev 6 and on golfRev 7, seed for
 *     seed: the par changes only if those two medians differ, to golfRev 7's.
 *
 * A run that could no longer change its median is not played (`decided`).
 *
 * Writes src/lib/duel/minigolfParsV7.server.ts (the changed pars, old and new) and scripts/fixtures/minigolf-elite-pars-v7.json
 * (every run behind them). `--cache=<folder>` keeps finished rows, so a stopped build carries on.
 *
 *   bun scripts/minigolf-pars-v7.ts [--jobs=4] [--check] [--cache=<folder>]
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { mgHoleV6, minigolfGameFor, mgStrokeLimit, MG_LEVEL_NAMES, MG_PAUSE, MINIGOLF_REV_AGREED, MINIGOLF_REV_CLUB, type MgLevel, type MinigolfState } from "../src/lib/arcade/minigolf";
import { holeIdsForSlot } from "../src/lib/arcade/minigolfHolesV3";
import { MINIGOLF_HOLES_BANK_V6 } from "../src/lib/duel/minigolfHolesBankV6.server";
import { botV3 } from "./arcade-skill-bands/bots/minigolfV3";
import { Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";
import { ELITE_RUNS, PAR_MAX } from "./minigolf-holes-bank-v5";

export const PARS_FIXTURE_V7 = new URL("./fixtures/minigolf-elite-pars-v7.json", import.meta.url);
const OUT = new URL("../src/lib/duel/minigolfParsV7.server.ts", import.meta.url);
export const WIDE_RUNS = 15;
const FILLER = [0, 1, 2, 3, 4].map((s) => holeIdsForSlot(s)[0]!);
const BANK = MINIGOLF_HOLES_BANK_V6.flat();

export const hasMill = (id: number, level: MgLevel): boolean => (mgHoleV6(id, 0, level).windmills?.length ?? 0) > 0;
const keyOf = (id: number, level: MgLevel) => `${id}:${level}`;
const entryOf = (key: string) => {
  const [id, level] = key.split(":") as [string, MgLevel];
  const e = BANK.find((x) => x.id === Number(id))!;
  const i = MG_LEVEL_NAMES.indexOf(level);
  return { id: Number(id), level, par: e.pars[i]!, best: e.best[i]! };
};
/** A par from its runs (minigolf-holes-bank-v5.ts parFromRuns' rule: the median, never below the proved route, at most PAR_MAX). */
export const parOfRuns = (runs: readonly number[], n: number, best: number): number => Math.min(PAR_MAX, Math.max(best, medianOf(runs, n)));
/** Every windmill hole and level of the bank, in the bank's order. */
export const millKeys = (): string[] => BANK.flatMap((e) => MG_LEVEL_NAMES.filter((l) => hasMill(e.id, l)).map((l) => keyOf(e.id, l)));

/** One human-limited elite run on hole `id` alone, as golfRev 6's bank ran it (the same seeds): its strokes. */
export function eliteStrokes(id: number, level: MgLevel, run: number, rev: number): number {
  const base = minigolfGameFor([PAR_MAX, PAR_MAX, PAR_MAX, PAR_MAX, PAR_MAX], rev, { holes: [id, ...FILLER.slice(1)], level });
  const game = { ...base, isOver: (s: MinigolfState) => s.over === 1 || s.hole > 0 || s.phase === MG_PAUSE };
  const seed = (id * 7919 + MG_LEVEL_NAMES.indexOf(level) * 104729 + run * 15485863) >>> 0;
  const s = (botV3({ game, seed, rev, human: new Human("minigolf", seed, "elite", HUMAN_LIMITS), fixes: true }) as { state: MinigolfState }).state;
  return s.holed[0] ? s.taken[0]! : mgStrokeLimit(rev, PAR_MAX, level);
}
const runsOf = (key: string, n: number, rev: number) => {
  const { id, level } = entryOf(key);
  const runs: number[] = [];
  while (runs.length < n && !decided(runs, n)) runs.push(eliteStrokes(id, level, runs.length, rev));
  return runs;
};
/** Whether the median of `n` runs is already fixed by the ones played, however the rest went (they are not played then). */
function decided(runs: readonly number[], n: number): boolean {
  const medianWith = (rest: number) => [...runs, ...Array.from({ length: n - runs.length }, () => rest)].sort((a, b) => a - b)[Math.floor(n / 2)]!;
  return medianWith(0) === medianWith(99);
}
/** That median: the runs not played stand on its two sides evenly. */
export function medianOf(runs: readonly number[], n: number): number {
  return [...runs, ...Array.from({ length: n - runs.length }, () => 0)].sort((a, b) => a - b)[Math.floor(n / 2)]!;
}

interface Row {
  key: string;
  runs?: number[];
  before?: number[];
  after?: number[];
}

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const JOBS = Number(opt("jobs") ?? 4);
const CACHE = opt("cache");

const file = (pass: string) => (CACHE ? `${CACHE}/${pass}.jsonl` : null);
const cached = (pass: string): Row[] => {
  const f = file(pass);
  return f && existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row) : [];
};
async function fanOut(pass: string, keys: string[]): Promise<Map<string, Row>> {
  const rows = new Map(cached(pass).map((r) => [r.key, r]));
  const left = keys.filter((k) => !rows.has(k));
  const outs = await Promise.all(
    Array.from({ length: Math.min(JOBS, left.length) }, async (_, j) => {
      const mine = left.filter((_k, i) => i % JOBS === j);
      const proc = Bun.spawn(["bun", new URL(import.meta.url).pathname, `--child=${pass}`, `--keys=${mine.join(",")}`, ...(CACHE ? [`--cache=${CACHE}`] : [])], { stdout: "pipe", stderr: "inherit" });
      return new Response(proc.stdout).text();
    }),
  );
  for (const l of outs.flatMap((o) => o.split("\n").filter((x) => x.startsWith("{")))) {
    const r = JSON.parse(l) as Row;
    rows.set(r.key, r);
  }
  return new Map(keys.map((k) => [k, rows.get(k)!]));
}

if (import.meta.main && opt("child")) {
  const pass = opt("child")!;
  for (const key of (opt("keys") ?? "").split(",")) {
    const row: Row = pass === "wide" ? { key, before: runsOf(key, WIDE_RUNS, MINIGOLF_REV_AGREED), after: runsOf(key, WIDE_RUNS, MINIGOLF_REV_CLUB) } : { key, runs: runsOf(key, ELITE_RUNS, MINIGOLF_REV_CLUB) };
    const f = file(pass);
    if (f) appendFileSync(f, JSON.stringify(row) + "\n");
    console.log(JSON.stringify(row));
  }
} else if (import.meta.main) {
  const keys = millKeys();
  const first = await fanOut("first", keys);
  const moved = keys.filter((k) => parOfRuns(first.get(k)!.runs!, ELITE_RUNS, entryOf(k).best) !== entryOf(k).par);
  const wide = await fanOut("wide", moved);
  const changed: { key: string; from: number; to: number }[] = [];
  for (const k of moved) {
    const { par, best } = entryOf(k);
    const { before, after } = wide.get(k)!;
    const to = parOfRuns(after!, WIDE_RUNS, best);
    if (parOfRuns(before!, WIDE_RUNS, best) !== to && to !== par) changed.push({ key: k, from: par, to });
  }
  const body = `/**
 * Crazy Golf golfRev 7's changed pars (23 Dec 2026): the windmill holes whose par the club's 0.1 s swing moved, out of
 * ${keys.length} windmill holes and levels; every other par is golfRev 6's (minigolfHolesBankV6.server.ts). Built by
 * \`bun scripts/minigolf-pars-v7.ts\` (its rule is told there). Server-only.
 */
export const MINIGOLF_PARS_V7: Readonly<Record<string, number>> = {
${changed.map((c) => `  "${c.key}": ${c.to}, // was ${c.from}`).join("\n")}
};
`;
  const runs = JSON.stringify({ first: Object.fromEntries(keys.map((k) => [k, first.get(k)!.runs])), wide: Object.fromEntries(moved.map((k) => [k, { before: wide.get(k)!.before, after: wide.get(k)!.after }])) }) + "\n";
  console.log(`${keys.length} windmill holes and levels; ${moved.length} moved on ${ELITE_RUNS} runs, ${changed.length} on ${WIDE_RUNS}`);
  for (const c of changed) console.log(`  hole ${c.key}: par ${c.from} → ${c.to}`);
  if (args.includes("--check")) {
    const same = readFileSync(OUT, "utf8") === body && readFileSync(PARS_FIXTURE_V7, "utf8") === runs;
    console.log(same ? "PASS: golfRev 7's pars rebuild byte for byte" : "FAIL: golfRev 7's pars differ from a rebuild");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(OUT, body);
  writeFileSync(PARS_FIXTURE_V7, runs);
}
