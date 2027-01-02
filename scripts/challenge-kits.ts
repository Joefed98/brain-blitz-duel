/**
 * Play kits for practice-challenges-record.ts (24 Dec 2026): the December games the puzzle-fairness kits and the skill-band
 * bots don't cover, and the four games held out of the challenge pool until they had one (Ball Tracker, Three Cups, Top Bins
 * and Turntable). Each plays the live deal it is given with the game's own proof player, or its own check's careful player,
 * and gives the answer the phone sends with the ms left on the clock when it was sent. Script-only.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { btlBoard, btlChanges, btlDealOf, btlGroups, btlHome, btlTap, encodeBtl, type BtlAction } from "../src/lib/duel/ballTrackLogic";
import { COMMON_GROUND_LOCK_MS, commonSymbol, encodeCommonGroundTaps, type CommonGroundTap } from "../src/lib/duel/commonGround";
import { dealLanding } from "../src/lib/arcade/landingDeal";
import { opCrossingDeal } from "../src/lib/arcade/outpost";
import { decodeQueens, encodeQueens } from "../src/lib/duel/queens";
import { encodeGear, gearDealOf, gearSolution, gearTrainOf, type GearAction } from "../src/lib/duel/ringsGear";
import { encodeFlowPaths } from "../src/lib/duel/flow";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { encodeRoundTrip, heldKarp, roundTripCosts, type RoundTripEvent } from "../src/lib/duel/roundTrip";
import { TC_FIRST_MS, TC_FLIP_MS, TC_LOCK_MS, encodeTrueColours, type TrueColoursTap } from "../src/lib/duel/trueColours";
import type { PuzzleData } from "../src/lib/duel/types";
import { bestRun4 } from "./chargebank4-lib";
import { provedRun3 } from "./circuit3-lib";
import { cupsKitLog } from "./cups-kits";
import { divide3Proof } from "./divide3-deal";
import { goldrush2OracleRun } from "./goldrush2-oracle";
import { proveRun as proveHit } from "./hitme-lib";
import { proveRun as proveBolt } from "./onebolt-lib";
import { landingPhoneRun } from "./landing-run";
import { timed } from "./logic-agreed-b-kit";
import { nightshiftOracleRun } from "./nightshift-oracle";
import { OP_PROOF_STYLES, crossingRunString } from "./outpost-crossing-deal";
import { oneMatchLog, oneMatchPhoneRun } from "./onematch-run";
import { opFull, playCrossing } from "./outpost-crossing-player";
import { puckRushOracleRun } from "./puckrush-oracle";
import { tightFitLog, tightFitPhoneRun } from "./tightfit-run";
import { provedRun } from "./reactor2-lib";
import { playRummyKit } from "./rummy-kits";
import { slipstreamEncodeAndReplay, slipstreamRideEvents } from "./slipstream-oracle";
import { blowPlayer } from "./blowfirst-players";
import { stampedeBest } from "./stampede-players";
import { encodeBlowTaps } from "../src/lib/duel/blowFirst";
import { patientRun } from "../src/lib/duel/blowFirst.server";
import { planOf, readWitness } from "./slipstream-witness-v2";
import { snapKitLog, trioKitLog } from "./snap-trio-kits";
import { phoneAnswer, type GameplayProof } from "./sports-gameplay/proof";
import { sprintKitLog } from "./sprint-kits";
import { stormThreeRun } from "./storm-oracle";
import { touchdown2OracleRun } from "./touchdown2-oracle";
import { bringdownOracle } from "./bringdown-player";
import { fragileOracle } from "./fragile-player";
import { pastOracleRun } from "./pastlives-oracle";
import { senderOracleRun } from "./sender-oracle";
import { volleyWin } from "./sender-volley-runs";
import { swallowProof } from "./space-runs";
import { flailThrowProof, flailThrowThroughServer } from "./flail-throw-deal";
import { swallowThroughServer } from "./swallow-deal";
import { vertigoDragProof } from "./vertigo-drag-deal";
import { thiefKitLog } from "./wordthief-kits";

export interface KitAnswer {
  answer: string;
  /** Ms left on the clock when it was sent (0 for a run the server times itself). */
  left: number;
}
/** `best`: the game's own proof or perfect player. `careful`: the same with a slip, for the puzzles whose kit has one. */
export type KitPlayer = "best" | "careful";
type Kit = (p: any, by: KitPlayer, seed: number) => KitAnswer | Promise<KitAnswer>;

const run = (raw: string): KitAnswer => ({ answer: raw, left: 0 });
const named = (by: KitPlayer) => (by === "best" ? "perfect" : "good") as "perfect" | "good";
/** A sports game's run by its own proof (scripts/sports-controls). */
const sports = async (type: string, p: any, from = `./sports-controls/${type}.ts`): Promise<KitAnswer> => {
  const { proof } = (await import(from)) as { proof: GameplayProof };
  const events = proof.oracle("normal", p.seed);
  if (!events) throw new Error(`${type}: no proof run on seed ${p.seed}`);
  return run(phoneAnswer(proof, "normal", p, events).raw);
};

export const CHALLENGE_KITS: Readonly<Record<string, Kit>> = {
  /* arcade: one run each, the deal's own proof player */
  puckrush: (p) => run(puckRushOracleRun(p.seed, "normal", p.puckRev).raw),
  vertigo: (p) => run(vertigoDragProof(p.seed, "normal", "drag").raw),
  fragile: (p) => run(fragileOracle(p.seed, "normal", p.fragileRev)!.raw),
  bringdown: (p) => run(bringdownOracle(p.seed, "normal", p.bringdownRev)!.raw),
  touchdown: (p) => run(touchdown2OracleRun(p.seed, "normal").raw),
  pastlives: (p) => run(pastOracleRun(p.seed, p.level ?? "normal", 6, p.pastRev).answer),
  sender: (p) => run(p.senderRev === 3 ? volleyWin(p.seed, p.level ?? "normal").answer : senderOracleRun(p.seed, p.level ?? "normal", 3, 260, p.senderRev).answer),
  swallow: (p) => run(swallowThroughServer(p.seed, "normal", swallowProof(p.seed)).raw),
  flail: (p) => run(flailThrowThroughServer(p.seed, "normal", flailThrowProof(p.seed)).raw),
  reactor: (p) => run(provedRun(p.seed, "normal", 400, p.reactorRev).raw),
  outpost: (p) => {
    const deal = opCrossingDeal(p.seed, "normal");
    const played = OP_PROOF_STYLES.map((style) => playCrossing(deal, p.seed, "normal", style));
    return run(crossingRunString(p.seed, "normal", (played.find((r) => opFull(deal, r.state)) ?? played[0]!).events));
  },
  downhill: (p) => sports("downhill", p, "./downhill-race/proof.ts"),
  stampede: (p) => run(stampedeBest(p.seed, "normal", p.stampedeRev).raw),
  slipstream: (p) => {
    const row = readWitness().normal.find((r) => r[0] === p.seed);
    if (!row) throw new Error(`slipstream: no stored plan for seed ${p.seed}`);
    return run(slipstreamEncodeAndReplay(p.seed, slipstreamRideEvents(p.seed, planOf(row), "normal", p.slipstreamRev).events, "normal", p.slipstreamRev).raw);
  },
  goldrush: (p) => run(goldrush2OracleRun(p.seed, "normal", p.goldrushRev).raw),
  rummy: (p) => run(playRummyKit("witness", p.seed, null, p.seed, p.rummyRev).answer),
  nightshift: (p) => run(nightshiftOracleRun(p.seed, "normal", p.shiftRev).raw),
  storm: (p) => run(stormThreeRun(p.seed, "normal").raw),
  chargebank: (p) => run(bestRun4(p.seed).raw),
  circuit: (p) => run(provedRun3(p.seed, puzzleLevel(p)).raw),
  landing: (p) => run(landingPhoneRun(p, dealLanding(p.seed, "normal", p.landingRev).events).answer),
  onematch: (p) => run(oneMatchPhoneRun(p, oneMatchLog(p, 90)).answer),
  tightfit: (p) => run(tightFitPhoneRun(p, tightFitLog(p, 12)).answer),
  divide: (p) => run(divide3Proof(p.seed, "normal").raw),
  onebolt: (p) => run(proveBolt(p.seed, "normal")!.raw),
  hitme: (p) => run(proveHit(p.seed, "normal").raw),
  freekick: (p) => sports("freekick", p),

  /* puzzles: the best player, and a careful one with a slip */
  wordthief: (p, by, seed) => run(thiefKitLog(p, named(by), seed)),
  snap: (p, by, seed) => run(snapKitLog(p, named(by), seed)),
  blowfirst: (p, by, seed) => run(encodeBlowTaps(by === "best" ? patientRun(p).taps : blowPlayer(p, "good", seed))),
  trio: (p, by, seed) => run(trioKitLog(p, named(by), seed)),
  sprint: (p, by, seed) => run(sprintKitLog(p, named(by), seed)),
  cups: (p, by, seed) => run(cupsKitLog(p, named(by), seed)),
  queens: (p, by) => {
    const sol = p.solution as number[];
    const board = (crowns: readonly number[]) => {
      const s = decodeQueens("", p.size);
      for (const c of crowns) s[c] = 1;
      return encodeQueens(s);
    };
    const drafts = sol.map((_, i) => board(sol.slice(0, i + 1)));
    // The slip: a crown beside the first one, taken back.
    if (by === "careful") drafts.splice(1, 0, board([sol[0]!, sol[0]! + ((sol[0]! + 1) % p.size === 0 ? -1 : 1)]));
    const r = timed(drafts, by === "best" ? 4000 : 7000);
    return { answer: r.answer, left: puzzleTimeLimitMs(p) - r.endMs };
  },
  commonground: (p, by) => {
    const taps: CommonGroundTap[] = [];
    let t = 0;
    const gap = by === "best" ? 1600 : 2400;
    for (let i = 0; i + 1 < p.cards.length; i++) {
      const common = commonSymbol(p.cards[i], p.cards[i + 1])!;
      if (by === "careful" && i % 6 === 5) {
        taps.push({ s: p.cards[i].find((s: number) => s !== common), t: t + gap });
        t += gap + COMMON_GROUND_LOCK_MS;
      }
      t += gap;
      if (t > puzzleTimeLimitMs(p)) break;
      taps.push({ s: common, t });
    }
    return run(encodeCommonGroundTaps(taps));
  },
  roundtrip: (p, by) => {
    const tour = heldKarp(roundTripCosts(p)).tour.slice();
    // The slip: two neighbouring towns the wrong way round.
    if (by === "careful") [tour[4], tour[5]] = [tour[5]!, tour[4]!];
    const gap = by === "best" ? 2000 : 4000;
    const ev: RoundTripEvent[] = tour.slice(1).map((town, i) => ({ k: "join", town, t: (i + 1) * gap }));
    const end = tour.length * gap;
    ev.push({ k: "join", town: 0, t: end });
    return { answer: encodeRoundTrip(ev), left: puzzleTimeLimitMs(p) - end };
  },
  truecolours: (p, by) => {
    const taps: TrueColoursTap[] = [];
    let start = TC_FIRST_MS;
    let end = start;
    (p.answers as number[]).forEach((o, i) => {
      let t = start + 300;
      if (by === "careful" && i % 7 === 6) {
        taps.push({ o: (o + 1) % 5, t });
        t += TC_LOCK_MS;
      }
      taps.push({ o, t });
      end = t;
      start = t + TC_FLIP_MS;
    });
    return { answer: encodeTrueColours(taps), left: puzzleTimeLimitMs(p) - end - 300 };
  },
  balltrack: (p, by) => {
    const d = btlDealOf(p)!;
    const b = btlBoard(d.level);
    const groups = btlGroups(b);
    const wins = [];
    for (let m = 0; m < 1 << groups.length; m++) {
      const cfg = d.start.slice();
      groups.forEach((g, k) => m & (1 << k) && btlTap(b, cfg, g));
      if (btlHome(b, cfg, d.colours) === d.colours.length) wins.push({ cfg, cost: btlChanges(b, d.start, cfg) });
    }
    const best = wins.sort((x, y) => x.cost - y.cost)[0]!;
    const taps: BtlAction[] = groups.filter((g) => d.start[g] !== best.cfg[g]).map((g, i) => ({ k: "t", i: g, t: 1500 * (i + 1) }));
    // The slip: a Go before every paddle is set.
    const slip: BtlAction[] = by === "best" ? [] : [{ k: "g", t: 1000 }];
    const end = by === "best" ? 12_000 : 40_000;
    return { answer: encodeBtl([...slip, ...taps, { k: "g", t: end }]), left: puzzleTimeLimitMs(p) - end };
  },
  rings: (p, by) => {
    const d = gearDealOf(p)!;
    const turns = gearSolution(gearTrainOf(d), d.start)!;
    const gap = by === "best" ? 2500 : 6000;
    // The slip: the first ring turned the wrong way and back.
    const all = by === "best" ? turns : [{ ring: turns[0]!.ring, dir: -turns[0]!.dir }, turns[0]!, ...turns];
    const acts: GearAction[] = all.map((x, i) => ({ k: x.dir === 1 ? "r" : "l", i: x.ring, t: (i + 1) * gap }));
    return { answer: encodeGear(acts), left: puzzleTimeLimitMs(p) - all.length * gap };
  },
};

/** The puzzles, which also have a careful player. */
export const KIT_PUZZLES: ReadonlySet<string> = new Set(["wordthief", "blowfirst", "snap", "trio", "sprint", "cups", "queens", "commonground", "roundtrip", "truecolours", "balltrack", "rings"]);

/** A kit's answer on a live deal, or null for a game with none here. */
export async function kitAnswer(puzzle: PuzzleData, by: KitPlayer, seed: number): Promise<KitAnswer | null> {
  const kit = Object.hasOwn(CHALLENGE_KITS, puzzle.type) ? CHALLENGE_KITS[puzzle.type]! : null;
  return kit ? kit(puzzle, by, seed) : null;
}

/** Puzzles whose speed goal practice-challenges-check proves with a finish from here: the fairness kits have none for them, or
 *  (Chroma Lines) theirs seldom finishes a live deal. */
export const SPEED_PROOF_GAMES: ReadonlySet<string> = new Set(["queens", "balltrack", "rings", "flow"]);

/** A finished answer to a live deal sent `seconds` in, with the ms left on the clock then. */
export async function kitFinishAt(puzzle: any, seconds: number, seed: number): Promise<KitAnswer> {
  const left = puzzleTimeLimitMs(puzzle) - seconds * 1000;
  if (puzzle.type === "flow") return { answer: encodeFlowPaths(puzzle.solution), left };
  const best = await kitAnswer(puzzle, "best", seed);
  if (!best) throw new Error(`${puzzle.type}: no kit`);
  // Turntable's log carries each turn's time: the same turns, paced to end then.
  if (puzzle.type === "rings") {
    const end = Math.max(...best.answer.split(",").map((e) => Number(e.split(".")[1])));
    return { answer: best.answer.split(",").map((e) => { const [turn, at] = e.split("."); return `${turn}.${Math.round((Number(at) * seconds * 1000) / end)}`; }).join(","), left };
  }
  // Ball Tracker's log carries its own release time.
  return { answer: puzzle.type === "balltrack" ? best.answer.replace(/g\.\d+$/, `g.${seconds * 1000}`) : best.answer, left };
}
