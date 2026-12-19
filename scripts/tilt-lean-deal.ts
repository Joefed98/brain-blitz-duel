/**
 * Builds Tilt's tiltRev 14 deals (the Strategy redesign build, 18 Dec 2026; docs/arcade-standard/tilt.md "tiltRev 14"):
 * src/lib/duel/tiltDealLean.server.ts lists, for Normal and each of easy, hard and expert, every tiltRev 13 deal seed
 * (TILT_DEAL_V13, TILT_DEAL_LEVELS_V13, in their order) whose oracle run on tiltRev 14 (scripts/tilt-oracle.ts
 * `oracleRun(seed, 14, level, { limitTicks: 9 })`: the thumb slid on the pad at ORACLE_PAD a tick, held to HUMAN_LIMITS:
 * no new decision sooner than 0.15 s after the last) replays through the server's own path (encodeTiltRun →
 * replayTiltRun on tiltRev 14 at that level) to exactly 200 with every part full, unflagged.
 *
 *   bun scripts/tilt-lean-deal.ts            (the oracle on every candidate, 4 worker processes; writes the deal and witnesses)
 *   bun scripts/tilt-lean-deal.ts --check    (replays every stored witness through the server path, each exactly 200 with
 *                                             every part full and every decision at least 9 ticks after the last; the
 *                                             deal file rebuilds byte for byte from the witnesses)
 */
import { existsSync, readFileSync, unlinkSync, writeFileSync, appendFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { spawn } from "node:child_process";
import { tiltParParts, TILT_LEVEL_NAMES, TILT_P_CLEAN_POINTS, TILT_P_CORE_MAX, TILT_P_PAR_MAX, TILT_P_SPEED_POINTS, TILT_REV_LEAN, type TiltLevel } from "../src/lib/arcade/tilt";
import { replayTiltRun } from "../src/lib/duel/tilt";
import { TILT_DEAL_V13 } from "../src/lib/duel/tiltDealV13.server";
import { TILT_DEAL_LEVELS_V13 } from "../src/lib/duel/tiltDealLevelsV13.server";
import { tiltShortestDecision, TILT_LIMIT_TICKS } from "./tilt-deal-v13";

const OUT = new URL("../src/lib/duel/tiltDealLean.server.ts", import.meta.url);
export const TILT_LEAN_WITNESS = new URL("./fixtures/tilt-lean-deal-witness.json.gz", import.meta.url);
const WORKERS = 4;
export const TILT_LEAN_DEALS = ["normal", ...TILT_LEVEL_NAMES] as const;
export type TiltLeanDeal = (typeof TILT_LEAN_DEALS)[number];

/** A deal's candidates: tiltRev 13's proved deal at that level, in its order. */
export function tiltLeanCandidates(deal: TiltLeanDeal): readonly number[] {
  return deal === "normal" ? TILT_DEAL_V13 : TILT_DEAL_LEVELS_V13[deal];
}

export type TiltLeanWitness = { deal: TiltLeanDeal; seed: number; raw: string };

/** The server's verdict on a witness: its score, flag, and every part at its maximum. */
export function tiltLeanVerdict(w: TiltLeanWitness): { score: number; flagged: boolean; full: boolean } {
  const level = w.deal === "normal" ? undefined : (w.deal as TiltLevel);
  const r = replayTiltRun(w.seed, w.raw, TILT_REV_LEAN, level);
  // The game's own parts (tiltParParts: a level's speed line and clean-run count, Normal's 55 s), as the reveal shows them.
  const p = tiltParParts(r.state);
  const full = p.core === TILT_P_CORE_MAX && p.par === TILT_P_PAR_MAX && p.clean === TILT_P_CLEAN_POINTS && p.speed === TILT_P_SPEED_POINTS && r.state.lean === 1;
  return { score: r.score, flagged: Boolean(r.flagged), full };
}

export function dealFileText(lists: Record<TiltLeanDeal, number[]>): string {
  const tried = TILT_LEAN_DEALS.map((d) => `${d} ${lists[d].length} of ${tiltLeanCandidates(d).length}`).join(", ");
  return `/**
 * Tilt's deals on tiltRev 14 (the Strategy redesign build; built by \`bun scripts/tilt-lean-deal.ts\`, do not edit): the
 * tiltRev 13 deal seeds (TILT_DEAL_V13, TILT_DEAL_LEVELS_V13, in their order) whose oracle run on tiltRev 14 (the pad
 * leaning the disc, held to HUMAN_LIMITS) replays through replayTiltRun to exactly 200 with every part full (witnesses in
 * scripts/fixtures/tilt-lean-deal-witness.json.gz). Kept: ${tried}. Server-only.
 */
export const TILT_DEAL_LEAN: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly number[]>> = {
${TILT_LEAN_DEALS.map((d) => `  ${d}: [${lists[d].join(",")}],`).join("\n")}
};
`;
}

const jobs = (): { deal: TiltLeanDeal; i: number; seed: number }[] => TILT_LEAN_DEALS.flatMap((deal) => tiltLeanCandidates(deal).map((seed, i) => ({ deal, i, seed })));

async function worker(k: number, n: number, file: string): Promise<void> {
  const { oracleRun } = await import("./tilt-oracle");
  const all = jobs();
  for (let j = k; j < all.length; j += n) {
    const { deal, i, seed } = all[j]!;
    const r = oracleRun(seed, TILT_REV_LEAN, deal === "normal" ? undefined : deal, { limitTicks: TILT_LIMIT_TICKS });
    appendFileSync(file, JSON.stringify({ deal, i, seed, score: r.score, raw: r.raw }) + "\n");
  }
}

type Row = { deal: TiltLeanDeal; i: number; seed: number; score: number; raw: string };

async function runAll(): Promise<Row[]> {
  const files = Array.from({ length: WORKERS }, (_, k) => `/tmp/tilt-lean-deal-${process.pid}-${k}.jsonl`);
  for (const f of files) if (existsSync(f)) unlinkSync(f);
  await Promise.all(
    files.map(
      (f, k) =>
        new Promise<void>((done, fail) => {
          const p = spawn(process.execPath, [new URL(import.meta.url).pathname, `--worker=${k}/${WORKERS}`, `--file=${f}`], { stdio: ["ignore", "ignore", "inherit"] });
          p.on("exit", (code) => (code === 0 ? done() : fail(new Error(`worker ${k} exited ${code}`))));
        }),
    ),
  );
  const rows = files.flatMap((f) => readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row));
  for (const f of files) unlinkSync(f);
  const order = (d: TiltLeanDeal) => TILT_LEAN_DEALS.indexOf(d);
  return rows.sort((a, b) => order(a.deal) - order(b.deal) || a.i - b.i);
}

const witnessBytes = (w: TiltLeanWitness[]) => gzipSync(JSON.stringify({ rev: TILT_REV_LEAN, limitTicks: TILT_LIMIT_TICKS, candidates: TILT_LEAN_DEALS.map((d) => tiltLeanCandidates(d).length), witnesses: w }), { level: 9 });

const listsOf = (w: readonly TiltLeanWitness[]) => Object.fromEntries(TILT_LEAN_DEALS.map((d) => [d, w.filter((x) => x.deal === d).map((x) => x.seed)])) as Record<TiltLeanDeal, number[]>;

if (import.meta.main) {
  const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const w = opt("worker");
  if (w) {
    const [k, n] = w.split("/").map(Number) as [number, number];
    await worker(k, n, opt("file")!);
  } else if (process.argv.includes("--check")) {
    const failures: string[] = [];
    const stored = JSON.parse(gunzipSync(readFileSync(TILT_LEAN_WITNESS)).toString()) as { rev: number; limitTicks: number; candidates: number[]; witnesses: TiltLeanWitness[] };
    if (stored.rev !== TILT_REV_LEAN || stored.limitTicks !== TILT_LIMIT_TICKS || JSON.stringify(stored.candidates) !== JSON.stringify(TILT_LEAN_DEALS.map((d) => tiltLeanCandidates(d).length))) failures.push("witnesses for another stamp, candidate list or limit");
    const last: Record<string, number> = {};
    for (const wit of stored.witnesses) {
      const v = tiltLeanVerdict(wit);
      if (v.score !== 200 || v.flagged || !v.full) failures.push(`${wit.deal} seed ${wit.seed}: the witness replays to ${v.score}${v.flagged ? " (flagged)" : ""}${v.full ? "" : " (a part short)"}`);
      if (tiltShortestDecision(wit.raw) < TILT_LIMIT_TICKS) failures.push(`${wit.deal} seed ${wit.seed}: a decision ${tiltShortestDecision(wit.raw)} ticks after the last`);
      const at = tiltLeanCandidates(wit.deal).indexOf(wit.seed);
      if (at <= (last[wit.deal] ?? -1)) failures.push(`${wit.deal} seed ${wit.seed}: not a candidate in the candidates' order`);
      last[wit.deal] = at;
    }
    if (dealFileText(listsOf(stored.witnesses)) !== readFileSync(OUT, "utf8")) failures.push("the deal file rebuilt from the witnesses differs from the file on disk");
    if (failures.length) {
      for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
      console.log(`FAIL tilt-lean-deal --check: ${failures.length} problems`);
      process.exit(1);
    }
    console.log(`PASS tilt-lean-deal --check: ${stored.witnesses.length} witnesses replay to 200 with every part full, held to human limits; the deal file rebuilds byte for byte`);
  } else {
    const t0 = Date.now();
    const rows = await runAll();
    const kept: TiltLeanWitness[] = rows.filter((r) => {
      const v = tiltLeanVerdict(r);
      return v.score === 200 && !v.flagged && v.full && tiltShortestDecision(r.raw) >= TILT_LIMIT_TICKS;
    }).map((r) => ({ deal: r.deal, seed: r.seed, raw: r.raw }));
    writeFileSync(OUT, dealFileText(listsOf(kept)));
    writeFileSync(TILT_LEAN_WITNESS, witnessBytes(kept));
    for (const d of TILT_LEAN_DEALS) {
      const dropped = rows.filter((r) => r.deal === d && !kept.some((k) => k.deal === d && k.seed === r.seed));
      console.log(`${d}: kept ${kept.filter((k) => k.deal === d).length} of ${tiltLeanCandidates(d).length}; dropped ${dropped.map((x) => `${x.seed} (${x.score})`).join(", ") || "none"}`);
    }
    console.log(`in ${Math.round((Date.now() - t0) / 1000)} s`);
  }
}
