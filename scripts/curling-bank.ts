/**
 * Builds Curling's bank (src/lib/duel/curlingBank.server.ts) and its proofs (scripts/fixtures/curling-witness.json).
 *
 * For a fixed list of candidate seeds (CANDIDATES, in order), the oracle (scripts/curling-oracle.ts perfectPlan)
 * looks for eight throws that each come to rest on the button, with every opponent stone out of the house at the end
 * and shot stone held. A seed is kept only when that plan, played as the phone would record it (each throw on the
 * first tick it can be), scores exactly 200 through the server's own replay (replayCurlingRun); the first WANT kept
 * seeds make the bank, in candidate order, so a rebuild writes the same files.
 *
 * curlRev 2 (31 Oct 2026) has its own bank (src/lib/duel/curlingBankV2.server.ts) and proofs
 * (scripts/fixtures/curling-witness-v2.json): the oracle may also slide the stone along the near hog line (each
 * witness throw is [start x, broom x, broom y, weight, turn]), and every plan scores 200 through replayCurlingRun(…, 2).
 *
 * curlRev 3 (1 Nov 2026) has its own bank (src/lib/duel/curlingBankV3.server.ts) and proofs
 * (scripts/fixtures/curling-witness-v3.json), the same five-figure throws on curlRev 3's weight line, every plan scoring
 * 200 through replayCurlingRun(…, 3).
 *
 * curlRev 4 (3 Nov 2026) has its own bank (src/lib/duel/curlingBankV4.server.ts) and proofs
 * (scripts/fixtures/curling-witness-v4.json): three red stones a sheet (curlingOpponentsV4) and curling's count in the
 * core, every plan scoring 200 through replayCurlingRun(…, 4).
 *
 * The levels (the Sports overhaul, 15 Nov 2026; curlRev 4 only): Easy, Hard and Expert each deal from their own bank
 * (src/lib/duel/curlingLevelBanks.server.ts, one file for the three) and proofs (scripts/fixtures/curling-witness-levels.json,
 * { easy, hard, expert }): the level's reds (CURL_LEVEL_REDS, curlingOpponentsAt), every plan scoring 200 through
 * replayCurlingRun(…, 4, level). `--level=` builds one level (the other levels' entries are kept as they are).
 *
 * curlRev 5 (18 Dec 2026, the signed Sports redesign) has its own bank (src/lib/duel/curlingBankV5.server.ts) and proofs
 * (scripts/fixtures/curling-witness-v5.json), and its levels theirs (src/lib/duel/curlingLevelBanksV5.server.ts,
 * scripts/fixtures/curling-witness-levels-v5.json; `--rev=5 --level=…`): the red team's throws between yours
 * (curlingRedsV5), every plan scoring 200 through replayCurlingRun(…, 5[, level]).
 *
 *   bun scripts/curling-bank.ts [--rev=2|3|4|5] [--level=easy|hard|expert] [--jobs=4] [--want=…] [--candidates=…] [--cache=<file>]   build (children
 *                                                         search in parallel; --cache makes it resumable)
 *   bun scripts/curling-bank.ts --check                   every revision: every stored witness scores 200 and each
 *                                                         bank file is exactly the text its witnesses build
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { perfectPlan, planEvents, type Throw } from "./curling-oracle";
import { encodeCurlingRun, replayCurlingRun } from "../src/lib/duel/curling";
import { curlingCheckpoint, curlingGameFor } from "../src/lib/arcade/curling";
import { SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const LEVEL = opt("level") as "easy" | "hard" | "expert" | undefined;
const REV = Number(opt("rev") ?? (LEVEL ? 4 : 1));
const WANT = Number(opt("want") ?? (REV >= 2 ? 80 : 60));
const JOBS = Number(opt("jobs") ?? 2);
const CANDIDATE_COUNT = Number(opt("candidates") ?? (REV >= 5 ? 160 : REV >= 4 ? 140 : REV >= 3 ? 85 : REV >= 2 ? 120 : 110));
/** `--cache=<file>`: each searched seed is appended there as it is proved or dropped, and a rerun skips the seeds in it (resumable; the result is the same). */
const CACHE = opt("cache");
const FILES = {
  1: { bank: new URL("../src/lib/duel/curlingBank.server.ts", import.meta.url), witness: new URL("./fixtures/curling-witness.json", import.meta.url) },
  2: { bank: new URL("../src/lib/duel/curlingBankV2.server.ts", import.meta.url), witness: new URL("./fixtures/curling-witness-v2.json", import.meta.url) },
  3: { bank: new URL("../src/lib/duel/curlingBankV3.server.ts", import.meta.url), witness: new URL("./fixtures/curling-witness-v3.json", import.meta.url) },
  4: { bank: new URL("../src/lib/duel/curlingBankV4.server.ts", import.meta.url), witness: new URL("./fixtures/curling-witness-v4.json", import.meta.url) },
  5: { bank: new URL("../src/lib/duel/curlingBankV5.server.ts", import.meta.url), witness: new URL("./fixtures/curling-witness-v5.json", import.meta.url) },
} as const;
const fileRev = (rev: number): 1 | 2 | 3 | 4 | 5 => (rev >= 5 ? 5 : rev >= 4 ? 4 : rev >= 3 ? 3 : rev >= 2 ? 2 : 1);
const LEVEL_FILES_BY_REV = {
  4: { bank: new URL("../src/lib/duel/curlingLevelBanks.server.ts", import.meta.url), witness: new URL("./fixtures/curling-witness-levels.json", import.meta.url) },
  5: { bank: new URL("../src/lib/duel/curlingLevelBanksV5.server.ts", import.meta.url), witness: new URL("./fixtures/curling-witness-levels-v5.json", import.meta.url) },
} as const;
const levelFiles = (rev: number) => LEVEL_FILES_BY_REV[rev >= 5 ? 5 : 4];
const LEVEL_FILES = levelFiles(REV);
const BANK = LEVEL ? LEVEL_FILES.bank : FILES[fileRev(REV)].bank;
const WITNESS = LEVEL ? LEVEL_FILES.witness : FILES[fileRev(REV)].witness;
type LevelWitnesses = { easy: WitnessV2[]; hard: WitnessV2[]; expert: WitnessV2[]; candidates: { easy: number; hard: number; expert: number } };

/** A spread of 31-bit seeds (fixed, so the bank rebuilds the same). */
function candidate(n: number): number {
  let x = (n + 7) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}

export interface Witness {
  seed: number;
  /** The plan: [broom x, broom y, weight, turn] per throw (curlRev 1). */
  throws: [number, number, number, number][];
}

/** A curlRev 2 proof: [start x, broom x, broom y, weight, turn] per throw. */
export interface WitnessV2 {
  seed: number;
  throws: [number, number, number, number, number][];
}

/** A witness's plan as throws (either revision's shape). */
export function witnessPlan(w: Witness | WitnessV2): Throw[] {
  return (w.throws as number[][]).map((t) => (t.length === 5 ? { sx: t[0]!, bx: t[1]!, by: t[2]!, weight: t[3]!, turn: t[4]! } : { bx: t[0]!, by: t[1]!, weight: t[2]!, turn: t[3]! }));
}

/** The plan's run as the phone would submit it (events and checkpoints), for the server's replay (curlRev 1 by default). */
export function witnessRaw(w: Witness | WitnessV2, rev = 1, level?: unknown): string {
  const plan = witnessPlan(w);
  const { events } = planEvents(w.seed, plan, 0, rev, level);
  const game = curlingGameFor(rev, level);
  const byTick = new Map(events.map((e) => [e.t, e]));
  let s = game.init(w.seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    if (s.tick % SPORTS_CHECKPOINT_INTERVAL === 0) checkpoints.push(curlingCheckpoint(s));
  }
  return encodeCurlingRun({ seed: w.seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
}

/** The witness's score through the server's replay (and whether the replay flagged it). */
export function witnessScore(w: Witness | WitnessV2, rev = 1, level?: unknown): number {
  const r = replayCurlingRun(w.seed, witnessRaw(w, rev, level), rev, level);
  return r.flagged ? -1 : r.score;
}

function proveOne(seed: number): Witness | WitnessV2 | null {
  // curlRev 4: a smaller search budget (14 throw searches): a sheet with three reds that has a plan finds it within a
  // few searches, and one that has none would spend the full budget for nothing.
  const plan = perfectPlan(seed, 3, REV >= 5 ? Number(opt("budget") ?? 12) : REV >= 4 ? (LEVEL ? Number(opt("budget") ?? 18) : 14) : 30, REV, LEVEL);
  if (!plan) return null;
  const w: Witness | WitnessV2 =
    REV >= 2 ? { seed, throws: plan.map((t) => [t.sx ?? 0, t.bx, t.by, t.weight, t.turn]) } : { seed, throws: plan.map((t) => [t.bx, t.by, t.weight, t.turn]) };
  return witnessScore(w, REV, LEVEL) === 200 ? w : null;
}

/** A bank file's text from its kept witnesses (and the candidates searched). */
function bankText(rev: number, kept: readonly { seed: number }[], candidates: number): string {
  if (rev >= 5)
    return `/**
 * Curling curlRev 5's bank: ${kept.length} seeds on which the oracle (scripts/curling-oracle.ts, curlRev 4's search with the red
 * team's throws played between yours) played eight stones, answering each red as it came, to full closeness credit
 * (counting stones at or past the level's full line) with every red of the end out of the house at the end, scoring 200 through the server's replay on
 * curlRev 5 (of ${candidates} candidates). Built by \`bun scripts/curling-bank.ts --rev=5\`; \`--check\` and curling-v5-check
 * replay the proofs (scripts/fixtures/curling-witness-v5.json). Server-only.
 */
export const CURLING_BANK_V5: readonly number[] = [${kept.map((w) => w.seed).join(",")}];

/**
 * The skill-band tool's seed index n → a curlRev 5 bank seed: the tuning seeds (0–29) are the bank's first 30; the
 * fresh seeds (10000 on) start at its 31st, so the two sets never share a seed.
 */
export function curlingBankV5SeedFor(n: number): number {
  const len = CURLING_BANK_V5.length;
  return n < 10000 ? CURLING_BANK_V5[n % len]! : CURLING_BANK_V5[Math.min(30, len - 1) + ((n - 10000) % Math.max(1, len - Math.min(30, len - 1)))]!;
}
`;
  if (rev >= 4)
    return `/**
 * Curling curlRev 4's bank: ${kept.length} seeds whose three red stones the oracle (scripts/curling-oracle.ts, on curlRev 3's
 * weight line, sliding the stone along the near hog line where the centre line was not enough) played out of the house
 * with every one of eight stones coming to rest on the button and counting (nearer than every red in the house),
 * scoring 200 through the server's replay on curlRev 4 (of ${candidates} candidates). Built by
 * \`bun scripts/curling-bank.ts --rev=4\`; \`--check\` and curling-check replay the proofs
 * (scripts/fixtures/curling-witness-v4.json). Server-only.
 */
export const CURLING_BANK_V4: readonly number[] = [${kept.map((w) => w.seed).join(",")}];

/**
 * The skill-band tool's seed index n → a curlRev 4 bank seed: the tuning seeds (0–29) are the bank's first 30; the
 * fresh seeds (10000 on) start at its 31st, so the two sets never share a seed.
 */
export function curlingBankV4SeedFor(n: number): number {
  const len = CURLING_BANK_V4.length;
  return n < 10000 ? CURLING_BANK_V4[n % len]! : CURLING_BANK_V4[30 + ((n - 10000) % (len - 30))]!;
}
`;
  if (rev >= 3)
    return `/**
 * Curling curlRev 3's bank: ${kept.length} seeds whose opponent stones the oracle (scripts/curling-oracle.ts, on curlRev 3's
 * gentler weight line, sliding the stone along the near hog line where the centre line was not enough) played out of
 * the house with every one of eight stones coming to rest on the button, scoring 200 through the server's replay on
 * curlRev 3 (of ${candidates} candidates). Built by \`bun scripts/curling-bank.ts --rev=3\`; \`--check\` and curling-check
 * replay the proofs (scripts/fixtures/curling-witness-v3.json). Server-only.
 */
export const CURLING_BANK_V3: readonly number[] = [${kept.map((w) => w.seed).join(",")}];

/**
 * The skill-band tool's seed index n → a curlRev 3 bank seed: the tuning seeds (0–29) are the bank's first 30; the
 * fresh seeds (10000 on) start at its 31st, so the two sets never share a seed.
 */
export function curlingBankV3SeedFor(n: number): number {
  const len = CURLING_BANK_V3.length;
  return n < 10000 ? CURLING_BANK_V3[n % len]! : CURLING_BANK_V3[30 + ((n - 10000) % (len - 30))]!;
}
`;
  if (rev >= 2)
    return `/**
 * Curling curlRev 2's bank: ${kept.length} seeds whose opponent stones the oracle (scripts/curling-oracle.ts, sliding the
 * stone along the near hog line where the centre line was not enough) played out of the house with every one of eight
 * stones coming to rest on the button, scoring 200 through the server's replay on curlRev 2 (of ${candidates} candidates).
 * Built by \`bun scripts/curling-bank.ts --rev=2\`; \`--check\` and curling-check replay the proofs
 * (scripts/fixtures/curling-witness-v2.json). Server-only.
 */
export const CURLING_BANK_V2: readonly number[] = [${kept.map((w) => w.seed).join(",")}];

/**
 * The skill-band tool's seed index n → a curlRev 2 bank seed: the tuning seeds (0–29) are the bank's first 30; the
 * fresh seeds (10000 on) start at its 31st, so the two sets never share a seed.
 */
export function curlingBankV2SeedFor(n: number): number {
  const len = CURLING_BANK_V2.length;
  return n < 10000 ? CURLING_BANK_V2[n % len]! : CURLING_BANK_V2[30 + ((n - 10000) % (len - 30))]!;
}
`;
  return `/**
 * Curling curlRev 1's bank: ${kept.length} seeds whose opponent stones the oracle (scripts/curling-oracle.ts) played out
 * of the house with every one of eight stones coming to rest on the button, scoring 200 through the server's replay
 * (of ${candidates} candidates). Built by \`bun scripts/curling-bank.ts\`; \`--check\` and curling-check replay the
 * proofs (scripts/fixtures/curling-witness.json). Server-only.
 */
export const CURLING_BANK: readonly number[] = [${kept.map((w) => w.seed).join(",")}];

/**
 * The skill-band tool's seed index n → a bank seed: the tuning seeds (0–29) are the bank's first 30; the fresh seeds
 * (10000 on) start at its 31st, so the two sets never share a seed.
 */
export function curlingBankSeedFor(n: number): number {
  const len = CURLING_BANK.length;
  return n < 10000 ? CURLING_BANK[n % len]! : CURLING_BANK[30 + ((n - 10000) % (len - 30))]!;
}
`;
}

/** The levels' bank file's text from every level's kept witnesses (curlRev 4; curlRev 5 its own file). */
export function levelBankText(all: LevelWitnesses, rev = 4): string {
  const line5 = (l: "easy" | "hard" | "expert") => `  ${l}: [${all[l].map((w) => w.seed).join(",")}],`;
  if (rev >= 5)
    return `/**
 * Curl Champ's curlRev 5 level banks (the signed Sports redesign, Dec 2026): for Easy (${all.easy.length} of ${all.candidates.easy} candidates),
 * Hard (${all.hard.length} of ${all.candidates.hard}) and Expert (${all.expert.length} of ${all.candidates.expert}), the seeds on which the oracle
 * (scripts/curling-oracle.ts, the red team's throws played between yours, CURL_REDS_V5) played eight stones to full
 * closeness credit (counting stones at or past the level's full line) with every red of the end out of the house at the end, scoring 200
 * through the server's replay on curlRev 5 at that level. Normal deals from curlingBankV5.server.ts. Built by
 * \`bun scripts/curling-bank.ts --rev=5 --level=<level>\`; \`--check\` and curling-v5-check replay the proofs
 * (scripts/fixtures/curling-witness-levels-v5.json). Server-only.
 */
export const CURLING_LEVEL_BANKS_V5: Readonly<Record<"easy" | "hard" | "expert", readonly number[]>> = {
${line5("easy")}
${line5("hard")}
${line5("expert")}
};
`;
  const line = (l: "easy" | "hard" | "expert") => `  ${l}: [${all[l].map((w) => w.seed).join(",")}],`;
  return `/**
 * Curl Champ's level banks (the Sports overhaul, 15 Nov 2026; curlRev 4): for Easy (${all.easy.length} of ${all.candidates.easy} candidates),
 * Hard (${all.hard.length} of ${all.candidates.hard}) and Expert (${all.expert.length} of ${all.candidates.expert}), the seeds whose level's red stones
 * (CURL_LEVEL_REDS, curlingOpponentsAt) the oracle (scripts/curling-oracle.ts) played out of the house with every one of
 * eight stones coming to rest on the button and counting, scoring 200 through the server's replay on curlRev 4 at that
 * level. Normal deals from curlingBankV4.server.ts, as before. Built by \`bun scripts/curling-bank.ts --level=<level>\`;
 * \`--check\` and curling-levels-check replay the proofs (scripts/fixtures/curling-witness-levels.json).
 * Server-only.
 */
export const CURLING_LEVEL_BANKS: Readonly<Record<"easy" | "hard" | "expert", readonly number[]>> = {
${line("easy")}
${line("hard")}
${line("expert")}
};

/** The skill-band tool's seed index n → a level's bank seed (as curlingBankV4SeedFor: tuning 0–29 from the start, fresh from the 31st). */
export function curlingLevelSeedFor(level: "easy" | "hard" | "expert", n: number): number {
  const bank = CURLING_LEVEL_BANKS[level];
  const len = bank.length;
  return n < 10000 ? bank[n % len]! : bank[Math.min(30, len - 1) + ((n - 10000) % Math.max(1, len - Math.min(30, len - 1)))]!;
}
`;
}

function readLevelWitnesses(rev = REV): LevelWitnesses {
  const f = levelFiles(rev);
  if (!existsSync(f.witness)) return { easy: [], hard: [], expert: [], candidates: { easy: 0, hard: 0, expert: 0 } };
  return JSON.parse(readFileSync(f.witness, "utf8")) as LevelWitnesses;
}

/** The candidate count a bank file names ("of N candidates"). */
function candidatesNamed(text: string): number {
  return Number(/\(of (\d+) candidates\)/.exec(text.replace(/\s+\*\s+/g, " "))?.[1] ?? NaN);
}

if (!import.meta.main) {
  // Imported for witnessRaw / witnessScore (curling-check, the bot): nothing to build.
} else if (args.includes("--child")) {
  const list = (opt("list") ?? "").split(",").filter(Boolean).map(Number);
  for (const seed of list) {
    const line = JSON.stringify({ seed, w: proveOne(seed) });
    if (CACHE) appendFileSync(CACHE, line + "\n");
    console.log(line);
  }
} else if (args.includes("--check")) {
  let failed = false;
  for (const lrev of [4, 5]) {
    const all = readLevelWitnesses(lrev);
    for (const l of ["easy", "hard", "expert"] as const) {
      const bad = all[l].filter((w) => witnessScore(w, lrev, l) !== 200);
      console.log(`curlRev ${lrev} level ${l}: ${all[l].length - bad.length} of ${all[l].length} witnesses score 200${bad.length ? `; failing: ${bad.map((w) => w.seed).join(", ")}` : ""}`);
      if (bad.length) failed = true;
    }
    const f = levelFiles(lrev);
    const same = existsSync(f.bank) && levelBankText(all, lrev) === readFileSync(f.bank, "utf8");
    console.log(`the curlRev ${lrev} level banks' file ${same ? "is" : "is NOT"} exactly its witnesses' text`);
    if (!same) failed = true;
  }
  for (const rev of opt("rev") ? [REV] : [1, 2, 3, 4, 5]) {
    const files = FILES[fileRev(rev)];
    const all = JSON.parse(readFileSync(files.witness, "utf8")) as (Witness | WitnessV2)[];
    const bad = all.filter((w) => witnessScore(w, rev) !== 200);
    const text = readFileSync(files.bank, "utf8");
    const same = bankText(rev, all, candidatesNamed(text)) === text;
    console.log(`curlRev ${rev}: ${all.length - bad.length} of ${all.length} witnesses score 200${bad.length ? `; failing: ${bad.map((w) => w.seed).join(", ")}` : ""}; the bank file ${same ? "is" : "is NOT"} exactly its witnesses' text`);
    if (bad.length || !same) failed = true;
  }
  if (failed) process.exit(1);
} else {
  // A level's candidates are a separate stretch of the same seed list (so levels never share Normal's first seeds).
  // curlRev 5 searches its own stretch (5000 on), so its bank never repeats curlRev 4's first seeds.
  const offset = (LEVEL ? { easy: 1000, hard: 2000, expert: 3000 }[LEVEL] : 0) + (REV >= 5 ? 5000 : 0);
  const seeds = Array.from({ length: CANDIDATE_COUNT }, (_, n) => candidate(n + offset));
  const found = new Map<number, Witness | WitnessV2 | null>();
  if (CACHE && existsSync(CACHE))
    for (const line of readFileSync(CACHE, "utf8").split("\n").filter(Boolean)) {
      const { seed, w } = JSON.parse(line) as { seed: number; w: Witness | WitnessV2 | null };
      found.set(seed, w);
    }
  const groups: number[][] = Array.from({ length: JOBS }, () => []);
  seeds.filter((s) => !found.has(s)).forEach((s, i) => groups[i % JOBS]!.push(s));
  const started = Date.now();
  const outs = await Promise.all(
    groups.map(
      (g) =>
        new Promise<string>((resolve) => {
          if (!g.length) return resolve("");
          const r = Bun.spawn(["bun", new URL(import.meta.url).pathname, "--child", `--rev=${REV}`, ...(LEVEL ? [`--level=${LEVEL}`] : []), ...(opt("budget") ? [`--budget=${opt("budget")}`] : []), `--list=${g.join(",")}`, ...(CACHE ? [`--cache=${CACHE}`] : [])], { stdout: "pipe", stderr: "inherit" });
          new Response(r.stdout).text().then(resolve);
        }),
    ),
  );
  for (const text of outs)
    for (const line of text.split("\n").filter(Boolean)) {
      const { seed, w } = JSON.parse(line) as { seed: number; w: Witness | WitnessV2 | null };
      found.set(seed, w);
    }
  const proved = seeds.map((s) => found.get(s)).filter((w): w is Witness | WitnessV2 => !!w);
  const kept = proved.slice(0, WANT);
  console.log(`curlRev ${REV}${LEVEL ? ` ${LEVEL}` : ""}: ${proved.length} of ${seeds.length} candidates proved, ${kept.length} kept (want ${WANT}) in ${Math.round((Date.now() - started) / 1000)} s`);
  if (LEVEL) {
    const all = readLevelWitnesses();
    all[LEVEL] = kept as WitnessV2[];
    all.candidates[LEVEL] = seeds.length;
    writeFileSync(WITNESS, JSON.stringify(all) + "\n");
    writeFileSync(BANK, levelBankText(all, REV));
  } else {
    writeFileSync(WITNESS, JSON.stringify(kept) + "\n");
    writeFileSync(BANK, bankText(REV, kept, seeds.length));
  }
}
