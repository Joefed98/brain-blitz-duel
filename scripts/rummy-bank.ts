/**
 * Rummy Rush's deal bank (Dec 2026, rummyRev 1): writes src/lib/arcade/cards/rummyDeals.data.ts and the witness lines
 * scripts/fixtures/rummy-solutions.json.
 *
 * Candidate shuffles come from a fixed list of seeds; each is solved twice by the witness search (rummySolver.ts), with
 * the discard pile allowed and from the stock alone. A candidate is kept when its opening hand already holds a meld (Joe,
 * 18 Dec 2026: every deal opens with a meld on the table, as the signed mockup), is not already out, and
 * its witness goes out within RUMMY_BANK_MAX_TURNS with the discard pile allowed (the most any level's quick-out figure
 * asks, Easy's 12); its stock-only figure is stored too (Expert deals only entries whose stock-only witness is within its
 * figure). The first RUMMY_BANK_SIZE kept, in candidate order, make the bank. Deterministic: the same files every run.
 *
 *   bun scripts/rummy-bank.ts            # rebuild (4 workers, ~6 min)
 *   bun scripts/rummy-bank.ts --check    # rebuild in memory and compare byte for byte
 *   bun scripts/rummy-bank.ts --workers=2
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rummyArrange, rummyIsOut, rummyDealCards } from "../src/lib/arcade/cards/rummy";
import { rummySolve, type RummyTurn } from "../src/lib/arcade/cards/rummySolver";

export const RUMMY_BANK_SIZE = 300;
export const RUMMY_BANK_MAX_TURNS = 12;
/** Candidates looked at (enough for the bank: about 13 % of shuffles open with a meld, about 60 % of those solve). */
const CANDIDATES = 4200;
const BEAM = 400;
const AHEAD = 10;

/** The i-th candidate shuffle's seed (an odd spread; no Math.random). */
export function rummyCandidateSeed(i: number): number {
  return (Math.imul(i + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
}

interface Solved {
  i: number;
  seed: number;
  withDiscard: RummyTurn[] | null;
  stockOnly: RummyTurn[] | null;
  outAtDeal: boolean;
  /** The opening hand holds no meld (not solved, never kept). */
  noMeld?: boolean;
}

function solveOne(i: number): Solved {
  const seed = rummyCandidateSeed(i);
  const hand = rummyDealCards(seed).hand;
  if (rummyArrange(hand).melded === 0) return { i, seed, withDiscard: null, stockOnly: null, outAtDeal: false, noMeld: true };
  const outAtDeal = rummyIsOut(hand);
  if (outAtDeal) return { i, seed, withDiscard: null, stockOnly: null, outAtDeal };
  return {
    i,
    seed,
    outAtDeal,
    withDiscard: rummySolve(seed, { discardDraw: true, maxTurns: RUMMY_BANK_MAX_TURNS, beam: BEAM, ahead: AHEAD }),
    stockOnly: rummySolve(seed, { discardDraw: false, maxTurns: RUMMY_BANK_MAX_TURNS, beam: BEAM, ahead: AHEAD }),
  };
}

const args = process.argv.slice(2);
const workerArg = args.find((a) => a.startsWith("--worker="));
if (workerArg) {
  const [k, n] = workerArg.slice(9).split("/").map(Number) as [number, number];
  const out: Solved[] = [];
  for (let i = k - 1; i < CANDIDATES; i += n) out.push(solveOne(i));
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

const workers = Number(args.find((a) => a.startsWith("--workers="))?.slice(10) ?? 4);
const check = args.includes("--check");
const t0 = performance.now();
const procs = Array.from({ length: workers }, (_, w) =>
  Bun.spawn(["bun", import.meta.path, `--worker=${w + 1}/${workers}`], { stdout: "pipe", stderr: "inherit" }),
);
const results: Solved[] = [];
for (const p of procs) {
  const text = await new Response(p.stdout).text();
  if ((await p.exited) !== 0) throw new Error("a worker failed");
  results.push(...(JSON.parse(text) as Solved[]));
}
results.sort((a, b) => a.i - b.i);
const kept = results.filter((r) => !r.noMeld && !r.outAtDeal && r.withDiscard !== null).slice(0, RUMMY_BANK_SIZE);
if (kept.length < RUMMY_BANK_SIZE) throw new Error(`only ${kept.length} of ${CANDIDATES} candidates kept`);

const NONE = 99;
const rows = kept.map((r) => `  [${r.seed}, ${r.withDiscard!.length}, ${r.stockOnly ? r.stockOnly.length : NONE}],`);
const data = `/**
 * Rummy Rush's deal bank (rummyRev 1): written by scripts/rummy-bank.ts, do not edit. Each entry is
 * [shuffle seed, witness turns with the discard pile allowed, witness turns from the stock alone (${NONE}: none found
 * within ${RUMMY_BANK_MAX_TURNS})]. The witness lines are scripts/fixtures/rummy-solutions.json (never shipped).
 */
export const RUMMY_DEALS: readonly (readonly [number, number, number])[] = [
${rows.join("\n")}
];
`;
const fixture = `${JSON.stringify(
  kept.map((r) => ({ seed: r.seed, withDiscard: r.withDiscard!.map((t) => [t.from, t.discard]), stockOnly: r.stockOnly ? r.stockOnly.map((t) => [t.from, t.discard]) : null })),
)}\n`;

const root = join(import.meta.dir, "..");
const dataPath = join(root, "src/lib/arcade/cards/rummyDeals.data.ts");
const fixturePath = join(root, "scripts/fixtures/rummy-solutions.json");
const seconds = ((performance.now() - t0) / 1000).toFixed(0);
const keepRate = (kept.length / (kept[kept.length - 1]!.i + 1)).toFixed(2);
if (check) {
  const same = readFileSync(dataPath, "utf8") === data && readFileSync(fixturePath, "utf8") === fixture;
  console.log(`${same ? "PASS" : "FAIL"} rummy bank rebuilt byte for byte (${kept.length} deals, keep rate ${keepRate}, ${seconds} s)`);
  process.exit(same ? 0 : 1);
}
writeFileSync(dataPath, data);
writeFileSync(fixturePath, fixture);
const hist = (pick: (r: Solved) => RummyTurn[] | null) => {
  const h: Record<string, number> = {};
  for (const r of kept) {
    const k = String(pick(r)?.length ?? "none");
    h[k] = (h[k] ?? 0) + 1;
  }
  return JSON.stringify(h);
};
console.log(`wrote ${kept.length} deals (keep rate ${keepRate}, ${seconds} s); turns with the discard ${hist((r) => r.withDiscard)}; stock only ${hist((r) => r.stockOnly)}`);
