/**
 * Prints the one run replay-check needs on a Joulz arcade game's new revision (22 Dec 2026), for appending once at the
 * end of scripts/fixtures/replay-runs.json's `runs` (never rebuilding the file). Deterministic.
 * The Storm and The Reactor, and since 24 Dec 2026 the eight games that gained a replay stepper (REPLAY_TYPES) then.
 *
 *   bun scripts/joulz-replay-entry.ts storm            # print it
 *   bun scripts/joulz-replay-entry.ts storm --append   # add it at the end, unless the same stamp is already there
 */
import { readFileSync, writeFileSync } from "node:fs";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { STORM_THREE_DEAL } from "../src/lib/duel/stormThreeDeal.server";
import REACTOR_PROOFS from "./fixtures/reactor3-proofs.json";
import { proofOf } from "./reactor2-lib";
import type { PuzzleData, SwervePuzzleData } from "../src/lib/duel/types";
import { dealLanding } from "../src/lib/arcade/landingDeal";
import { LANDING_REV } from "../src/lib/arcade/landing";
import type { LandingPuzzleData } from "../src/lib/duel/landing";
import type { OneMatchPuzzleData } from "../src/lib/duel/onematch";
import type { TightFitPuzzleData } from "../src/lib/duel/tightfit";
import { TOUCHDOWN2_DEALS } from "../src/lib/duel/touchdownDealV2.server";
import { DOWNHILL5_DEAL } from "../src/lib/duel/downhillDealV5.server";
import { GOLDRUSH3_DEALS } from "../src/lib/duel/goldrushDealV3.server";
import { CHARGEBANK4_DEALS } from "../src/lib/duel/chargebank4Deal.server";
import { CIRCUIT3_DEALS } from "../src/lib/duel/circuit3Deal.server";
import { divide3DealAt } from "../src/lib/duel/divide3Deal.server";
import { touchdown2OracleRun } from "./touchdown2-oracle";
import { PAST_DEALS } from "../src/lib/duel/pastlivesDeal.server";
import { SENDER_VOLLEY_DEALS } from "../src/lib/duel/senderVolleyDeal.server";
import { pastOracleRun } from "./pastlives-oracle";
import { volleyWin } from "./sender-volley-runs";
import { FLAIL_THROW_DEALS } from "../src/lib/duel/flailDealV3.server";
import { SWALLOW_DEALS } from "../src/lib/duel/swallowDeal.server";
import { flailThrowProof, flailThrowThroughServer } from "./flail-throw-deal";
import { swallowThroughServer } from "./swallow-deal";
import { swallowProof } from "./space-runs";
import { bestEvents, proof as downhillRace } from "./downhill-race/proof";
import { phoneAnswer } from "./sports-gameplay/proof";
import { slipstreamEncodeAndReplay, slipstreamRideEvents } from "./slipstream-oracle";
import { stampedeBest } from "./stampede-players";
import { STAMPEDE_DEAL } from "../src/lib/duel/stampedeDeal.server";
import { divePlan } from "./slipstream-v3-plans";
import { readWitness } from "./slipstream-witness-v2";
import { BUBBLE_DEAL_V17 } from "../src/lib/duel/bubbleDealV17.server";
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { SHOTS_BANK, shotsRunString } from "./coral-shots-deal";
import { goldrush2OracleRun } from "./goldrush2-oracle";
import { bestRun4 } from "./chargebank4-lib";
import { provedRun3 } from "./circuit3-lib";
import { divide3Proof } from "./divide3-deal";
import { proveRun as proveHit } from "./hitme-lib";
import { proveRun as proveRounder } from "./allrounder-lib";
import { proveRun as proveBolt } from "./onebolt-lib";
import { HITME_DEALS } from "../src/lib/duel/hitmeDeal.server";
import { ALLROUNDER_DEALS } from "../src/lib/duel/allrounderDeal.server";
import { ONEBOLT_DEALS } from "../src/lib/duel/oneboltDeal.server";
import { landingPhoneRun } from "./landing-run";
import { oneMatchLog, oneMatchPhoneRun } from "./onematch-run";
import { tightFitLog, tightFitPhoneRun } from "./tightfit-run";
import { stormThreeRun } from "./storm-oracle";
import { bringdownOracle } from "./bringdown-player";
import { fragileOracle } from "./fragile-player";
import { BRINGDOWN_DEAL } from "../src/lib/duel/bringdownDeal.server";
import { FRAGILE_DEAL } from "../src/lib/duel/fragileDeal.server";
import { SWERVE_V7_DEAL } from "../src/lib/duel/swerveDealV7.server";
import { fly } from "./swerve-race/pilot";
import { PLAYERS } from "./swerve-race/players";
import { raceAnswer } from "./swerve-race/log";

const SOURCES: Record<string, () => { seed: number; raw: string; label: string; puzzle?: PuzzleData }> = {
  swerve: () => {
    const [seed, best] = SWERVE_V7_DEAL.normal[7]!;
    const flown = fly(seed, "normal", PLAYERS.good, 8);
    const puzzle = { ...(generatePuzzle("swerve") as SwervePuzzleData), seed, best } as PuzzleData;
    return { seed, raw: raceAnswer(seed, "normal", best, flown.events), label: "good player", puzzle };
  },
  storm: () => {
    const seed = STORM_THREE_DEAL[7]!;
    return { seed, raw: stormThreeRun(seed, "normal").raw, label: "oracle run" };
  },
  reactor: () => {
    const [seed, pc] = REACTOR_PROOFS.normal[7] as [number, number[]];
    return { seed, raw: proofOf(seed, "normal", pc, 3).raw, label: "two-thumb run" };
  },
  fragile: () => {
    const seed = FRAGILE_DEAL.normal[7]!;
    return { seed, raw: fragileOracle(seed, "normal", 2)!.raw, label: "proved run" };
  },
  bringdown: () => {
    const seed = BRINGDOWN_DEAL.normal[7]!;
    return { seed, raw: bringdownOracle(seed, "normal", 2)!.raw, label: "proved run" };
  },
  pastlives: () => {
    const seed = PAST_DEALS.normal[7]!;
    return { seed, raw: pastOracleRun(seed, "normal", 6, 2).answer, label: "proved run" };
  },
  sender: () => {
    const seed = SENDER_VOLLEY_DEALS.normal[7]!;
    return { seed, raw: volleyWin(seed, "normal").answer, label: "proved run" };
  },
  swallow: () => {
    const seed = SWALLOW_DEALS.normal[7]!;
    return { seed, raw: swallowThroughServer(seed, "normal", swallowProof(seed)).raw, label: "proved run" };
  },
  flail: () => {
    const seed = FLAIL_THROW_DEALS.normal[7]!;
    return { seed, raw: flailThrowThroughServer(seed, "normal", flailThrowProof(seed)).raw, label: "proved run" };
  },
  touchdown: () => {
    const seed = TOUCHDOWN2_DEALS.normal[7]!;
    return { seed, raw: touchdown2OracleRun(seed, "normal").raw, label: "proved run" };
  },
  downhill: () => {
    const seed = DOWNHILL5_DEAL.normal[7]![0]!;
    return { seed, raw: phoneAnswer(downhillRace, "normal", downhillRace.puzzle("normal", seed), bestEvents("normal", seed)!).raw, label: "proved run" };
  },
  stampede: () => {
    const seed = STAMPEDE_DEAL.normal[7]!;
    return { seed, raw: stampedeBest(seed, "normal", 2).raw, label: "proved run" };
  },
  slipstream: () => {
    const seed = readWitness().normal[7]![0]!;
    return { seed, raw: slipstreamEncodeAndReplay(seed, slipstreamRideEvents(seed, divePlan("normal", seed), "normal", 3).events, "normal", 3).raw, label: "proved run" };
  },
  bubble: () => {
    const seed = BUBBLE_DEAL_V17.normal[7]!;
    return { seed, raw: shotsRunString(seed, "normal", decodeInputEvents(SHOTS_BANK.solve(seed, "normal")!)).raw, label: "proved run" };
  },
  goldrush: () => {
    const seed = GOLDRUSH3_DEALS.normal[7]!;
    return { seed, raw: goldrush2OracleRun(seed, "normal", 3).raw, label: "proved run" };
  },
  chargebank: () => {
    const seed = CHARGEBANK4_DEALS.normal[7]!;
    return { seed, raw: bestRun4(seed).raw, label: "the deal's best run" };
  },
  circuit: () => {
    const seed = CIRCUIT3_DEALS.normal[7]!;
    return { seed, raw: provedRun3(seed).raw, label: "proved run" };
  },
  divide: () => {
    const seed = divide3DealAt(7, "normal");
    return { seed, raw: divide3Proof(seed, "normal").raw, label: "proving run" };
  },
  onebolt: () => {
    const seed = ONEBOLT_DEALS.normal[7]!;
    return { seed, raw: proveBolt(seed, "normal")!.raw, label: "proved run" };
  },
  hitme: () => {
    const seed = HITME_DEALS.normal[7]!;
    return { seed, raw: proveHit(seed, "normal", undefined, 2).raw, label: "proved run" };
  },
  allrounder: () => {
    const seed = ALLROUNDER_DEALS.normal[7]!;
    return { seed, raw: proveRounder(seed, "normal")!.raw, label: "proved run" };
  },
  landing: () => {
    const dealt = generatePuzzle("landing", { bankSeed: 0x4c11 }) as LandingPuzzleData;
    return { seed: dealt.seed, raw: landingPhoneRun(dealt, dealLanding(dealt.seed, "normal", LANDING_REV).events).answer, label: "planner's run", puzzle: dealt as PuzzleData };
  },
  onematch: () => {
    const dealt = generatePuzzle("onematch", { bankSeed: 0x4d61 }) as OneMatchPuzzleData;
    return { seed: dealt.seed, raw: oneMatchPhoneRun(dealt, oneMatchLog(dealt, 240)).answer, label: "every board cleared", puzzle: dealt as PuzzleData };
  },
  tightfit: () => {
    const dealt = generatePuzzle("tightfit", { bankSeed: 0x7166 }) as TightFitPuzzleData;
    return { seed: dealt.seed, raw: tightFitPhoneRun(dealt, tightFitLog(dealt, 30)).answer, label: "every wall fitted", puzzle: dealt as PuzzleData };
  },
};

const type = process.argv[2] ?? "";
const source = SOURCES[type];
if (!source) throw new Error(`no entry for "${type}": ${Object.keys(SOURCES).join(", ")}`);
const live = generatePuzzle(type as "storm") as unknown as Record<string, unknown>;
const { seed, raw, label, puzzle: dealt } = source();
const puzzle = { ...(dealt ?? live), seed } as unknown as Parameters<typeof gradeAnswer>[0];
const entry = { type, label: `${label}, today's revision (added 2027-01-02)`, puzzle, answer: raw, score: gradeAnswer(puzzle, raw, 0).score };
if (process.argv.includes("--append")) {
  const file = new URL("./fixtures/replay-runs.json", import.meta.url).pathname;
  const text = readFileSync(file, "utf8");
  const stamps = (p: object) => JSON.stringify(Object.entries(p).filter(([k]) => /Rev$/.test(k)).sort());
  const runs = (JSON.parse(text) as { runs: { type: string; puzzle: object }[] }).runs;
  if (runs.some((r) => r.type === type && stamps(r.puzzle) === stamps(puzzle))) throw new Error(`${type} already has a run on ${stamps(puzzle)}`);
  // The runs are followed by "puzzles": put the entry after the last run and leave every other byte alone.
  const at = text.indexOf(JSON.stringify(runs[runs.length - 1])) + JSON.stringify(runs[runs.length - 1]).length;
  if (at < 1000 || text[at] !== "]") throw new Error("the runs don't end where expected");
  writeFileSync(file, `${text.slice(0, at)},${JSON.stringify(entry)}${text.slice(at)}`);
  console.log(`${type}: appended (${entry.score} points)`);
} else console.log(JSON.stringify(entry));
