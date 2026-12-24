/**
 * The proof runs the intro-demo recorders use for games on a December 2026 gameplay stamp (22 Dec 2026). The skill-band
 * bots (scripts/arcade-skill-bands/bots) were written for the rules before, and can't play some of the new ones; each of
 * these games has its own proof player instead, the one its gameplay check and arcade-standard-check prove 200 with.
 * `proofDemoRun` gives that player's run on a puzzle, encoded as the phone sends it, or null for a game that has none
 * here (its recorder then uses the skill-band bot, as before). Used by the *-demos-record.ts tools and
 * practice-challenges-record.ts; script-only.
 */
import type { PuzzleData } from "../src/lib/duel/types";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

type Proof = (seed: number, puzzle: PuzzleData) => Promise<string | null | undefined>;
type Win = { seed: number; raw: string };

/** A stored winning run for the seed (the fixtures the deal lists are built from). */
const won = (list: readonly Win[], seed: number) => list.find((w) => w.seed === seed)?.raw;

const PROOFS: Record<string, { field: string; rev: number; run: Proof }> = {
  hover: { field: "hoverRev", rev: 16, run: async (seed) => (await import("./hoverRace-oracle")).hoverRaceOracleRun(seed, "normal")?.raw },
  breaker: { field: "brkRev", rev: 16, run: async (seed) => (await import("./breaker16-oracle")).breaker16Oracle(seed, "normal").raw },
  blockfall: { field: "blockfallRev", rev: 6, run: async (seed) => (await import("./blockzone6-oracle")).blockzone6OracleRun(seed, "normal").raw },
  rally: { field: "rallyRev", rev: 17, run: async (seed) => won((await import("./rally17-deal")).readWins().normal, seed) },
  wavefront: { field: "wavRev", rev: 19, run: async (seed) => won((await import("./wavefront19-deal")).readWins().normal, seed) },
  cross: { field: "crossRev", rev: 18, run: async (seed) => won((await import("./cross18-deal")).readWins().normal, seed) },
  beat: {
    field: "beatRev",
    rev: 16,
    run: async (seed) => {
      const { playEvents, runOf } = await import("./beat-song-player");
      return runOf(seed, "normal", playEvents(seed, "normal")).raw;
    },
  },
  fivehands: {
    field: "fiveHandsRev",
    rev: 5,
    run: async (seed) => {
      const { fhDraftEncode, fhDraftProofs } = await import("./cards/fiveHandsDraftBots");
      const proof = fhDraftProofs("normal").find((p) => p.seed === seed);
      return proof ? fhDraftEncode(seed, "normal", proof.line) : null;
    },
  },
  bastion: {
    field: "bastionRev",
    rev: 8,
    run: async (seed) => {
      const { PROOF_HANDS, valleyRun } = await import("./bastion-valley-oracle");
      return bastionValleyRaw(seed, valleyRun(seed, "normal", PROOF_HANDS).events);
    },
  },
  homerun: {
    field: "homerunRev",
    rev: 8,
    run: async (seed) => {
      const { oracleRunV8 } = await import("./homerun-v8-oracle");
      return (await import("./homerun-v8-deal")).rawV8(seed, oracleRunV8(seed, "normal", "power").events, "normal");
    },
  },
  racing: {
    field: "racingRev",
    rev: 6,
    run: async (seed) => {
      const { racingSubmission } = await import("./racing-deal");
      return racingSubmission(seed, (await import("./racing-oracle")).oracleRun(seed, 6), 6);
    },
  },
  curling: { field: "curlRev", rev: 6, run: (seed, puzzle) => sportsProof("curling", seed, puzzle) },
  // freekickRev 10 (the flick, 23 Dec 2026): its own oracle; rev 9's stays in sports-gameplay/freekick.ts.
  freekick: { field: "freekickRev", rev: 10, run: (seed, puzzle) => controlsProof("freekick", seed, puzzle) },
  bintoss: { field: "binRev", rev: 11, run: (seed, puzzle) => sportsProof("bintoss", seed, puzzle) },
};

async function sportsProof(type: string, seed: number, puzzle: PuzzleData): Promise<string | null> {
  const { phoneAnswer, proofFor } = await import("./sports-gameplay/proof");
  const proof = await proofFor(type);
  const events = proof.oracle("normal", seed);
  return events ? phoneAnswer(proof, "normal", puzzle, events).raw : null;
}

/** The proof player of a game whose stamp came with the new controls of 23 Dec 2026 (scripts/sports-controls). */
async function controlsProof(type: "freekick", seed: number, puzzle: PuzzleData): Promise<string | null> {
  const { phoneAnswer } = await import("./sports-gameplay/proof");
  const { proof } = await import(`./sports-controls/${type}`) as { proof: import("./sports-gameplay/proof").GameplayProof };
  const events = proof.oracle("normal", seed);
  return events ? phoneAnswer(proof, "normal", puzzle, events).raw : null;
}

/** A River Valley log (bastionRev 8) encoded with the checkpoints the phone sends. */
export async function bastionValleyRaw(seed: number, events: ArcadeInputEvent[]): Promise<string> {
  const { bastionValleyGames, valleyCheckpoint, VALLEY_CHECKPOINT_INTERVAL } = await import("../src/lib/arcade/bastionValley");
  const { encodeBastionValleyRun } = await import("../src/lib/duel/bastion");
  const game = bastionValleyGames.normal;
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % VALLEY_CHECKPOINT_INTERVAL === 0) checkpoints.push(valleyCheckpoint(s));
  }
  return encodeBastionValleyRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
}

/** The proof player's run on this Normal deal, or null when the game (or its stamp) has none here. */
export async function proofDemoRun(type: string, puzzle: PuzzleData): Promise<string | null> {
  const proof = Object.hasOwn(PROOFS, type) ? PROOFS[type]! : null;
  const loose = puzzle as unknown as Record<string, unknown>;
  if (!proof || loose[proof.field] !== proof.rev || loose["level"] !== undefined) return null;
  const run = await proof.run(Number(loose["seed"]), puzzle);
  if (!run) throw new Error(`${type}: no proof run on seed ${String(loose["seed"])}`);
  return run;
}
