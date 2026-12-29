import { usesWordPlay, wordPlayDealt } from "./wordPlay/stamps";
import { ORBIT_BELT_PERIOD_TICKS, ORBIT_BELT_REVISION } from "@/lib/arcade/orbit";
import { wordSlideSize } from "./wordSlide";
import { ANSWER_MAX, COUNT_MAX, EXTRA_MAX, FOUND_MAX, KEY_MAX, LIST_MAX, NUMBER_MAX, PATH_MAX, PUZZLE_MAX, SEALED_MAX, SHORT_MAX, WORD_MAX } from "./inputLimits";
import { bool, compact, listOf, maybe, numIn, oneOf, optional, record, sizedRecord, text, whole } from "@/lib/validate";
import { SONG_KEYS, type SongKey } from "@/lib/arcade/beatSongTuning";
import { LEVELS, NORMAL, levelOrNormal, type Level } from "@/lib/levels/levels";
import { modeLevel } from "@/lib/levels/modes";
import { createServerFn } from "@tanstack/react-start";

import { staleSubmissionNote } from "@/lib/appVersion";

import { type SubmitExtra } from "./grade";
import { mergePuzzle, splitPuzzle } from "./secrets";
import type { PracticeRunProgress } from "@/lib/practice/progress";
import type { HillRunOutcome } from "@/lib/leaderboards/hills";
import { levelOf } from "@/lib/practice/progressRules";
import { PUZZLE_TYPES, isPlayable } from "./catalogue";
import type { PuzzleData, PuzzleType } from "./types";
import { wordHuntMinLength, wordsmithMinLength } from "./types";

/* -------------------------------------------------------------------------- */
/*  Practice mode: one puzzle, on this device only.                            */
/*                                                                             */
/*  No room, players or results. Each graded play adds one practice_plays row  */
/*  (outcome only, for the beta numbers; betaRecord.server.ts). The answer half of the */
/*  puzzle travels back to the device sealed (encrypted with a server-only key) */
/*  so it stays unreadable until the practice answer has been graded here.      */
/* -------------------------------------------------------------------------- */

type Loose = Record<string, unknown>;

/* The seal and the deal digest live in practiceSeal.server.ts; loaded inside handlers only. */
const sealing = () => import("./practiceSeal.server");
async function sealDeal(pub: PuzzleData, priv: Loose, tags: Loose = {}): Promise<string> {
  return (await sealing()).sealDeal(pub, priv, tags);
}
async function openDeal(sealed: unknown, puzzle: unknown) {
  return (await sealing()).openDeal(sealed, puzzle);
}
async function openDealOrThrow(sealed: unknown, puzzle: unknown) {
  return (await sealing()).openDealOrThrow(sealed, puzzle);
}
async function unsealRaw(sealed: string): Promise<Loose> {
  return (await sealing()).unsealRaw(sealed);
}

/** Practice needs no sign-in, so it is limited per network address (rateLimit.server.ts). */
const PRACTICE_BUSY = "Practice is busy right now. Try again in a few minutes.";
async function practiceLimit(kind: "deal" | "pack" | "grade" | "check"): Promise<boolean> {
  const limits = await import("./rateLimit.server");
  const limit =
    kind === "deal" ? limits.IP_PRACTICE_DEAL_LIMIT
    : kind === "pack" ? limits.IP_PRACTICE_PACK_LIMIT
    : kind === "grade" ? limits.IP_PRACTICE_GRADE_LIMIT
    : limits.IP_PRACTICE_CHECK_LIMIT;
  return limits.withinIpRateLimit(limit);
}

function validType(type: string): PuzzleType {
  if (!(PUZZLE_TYPES as string[]).includes(type)) throw new Error("Unknown puzzle type.");
  return type as PuzzleType;
}

/** What a retired game's deal or grade answers (catalogue.ts RETIRED_TYPES: out of the app, 13 Nov 2026). */
export const PRACTICE_RETIRED = "That game isn’t available any more.";

/** A deal already graded with a different answer (L9, Dec 2026). */
export const PRACTICE_GRADED = "That round has already been scored. Play again for a new one.";

/** The run was graded but not kept: the phone holds on to it and sends it again (offline/queue.ts). */
export const PRACTICE_NOT_SAVED = "That round isn’t saved yet. It’ll be sent again in a moment.";
/** A round dealt to one player, sent while another is signed in: it stays on the phone for the one who played it. */
export const PRACTICE_NOT_YOURS = "That round belongs to another player on this phone.";

/** How long a deal waits to learn who it is for. */
const OWNER_WAIT_MS = 1_500;

/** The caller: the player a live deal is for, sealed into it, and the one a queued run is kept for. Undefined with no sign-in, no database or no answer in time. */
async function callerNow(): Promise<string | undefined> {
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { callerUserId } = await import("./betaRecord.server");
    const admin = await (await import("@/lib/data/db.server")).adminDb();
    const late = new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), OWNER_WAIT_MS)));
    return (await Promise.race([callerUserId(admin), late])) ?? undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

const hex = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

/**
 * One answer per deal (L9, Dec 2026; 20261211130000_practice_deal_once.sql): false when this sealed deal was already
 * graded with a different answer. The same answer again (a retry, an offline run sent twice) is true, graded as before.
 * Asked twice, then thrown (26 Dec 2026): a grade nobody can say is the first is not given, and the phone sends the run
 * again. True with no database, or one without the function, and for an example, which is never kept.
 */
async function dealOnce(sealed: string, answer: string, example = false): Promise<boolean> {
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"] || !sealed) return true;
  const { claimPracticeDeal } = await import("@/lib/data/practice.server");
  const { isMissingRelation } = await import("./dbError");
  const admin = await (await import("@/lib/data/db.server")).adminDb();
  const ask = async () => claimPracticeDeal(admin, await hex(sealed), await hex(answer));
  let claim = await ask();
  if (claim.error && !isMissingRelation(claim.error)) claim = await ask();
  if (!claim.error || isMissingRelation(claim.error)) return claim.data !== "other";
  console.warn(`[practice] deal claim: ${claim.error.message}`);
  if (example) return true;
  throw new Error(PRACTICE_NOT_SAVED);
}

/**
 * What a practice deal's live check was asked (askedMoves.server.ts), keyed by its sealed token. Null with no database
 * (dev servers in checks).
 */
async function practiceAsked(sealed: string) {
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"] || !sealed) return null;
  const asked = await import("./askedMoves.server");
  return { ...asked, admin: await (await import("@/lib/data/db.server")).adminDb(), dealKey: await hex(sealed) };
}

/** The answer to grade: the tries, keys or blast the live check was asked, put back in when a list leaves them out. */
async function practiceAskedAnswer(sealed: string, puzzle: PuzzleData, answer: string): Promise<string> {
  const asked = await practiceAsked(sealed);
  return asked ? asked.gradedAnswerFor(asked.admin, asked.askedKey.practice(asked.dealKey), puzzle, answer) : answer;
}

/** Whether a deal's answer is in (Word Thief's best words show only after that); true with no database. */
async function practiceGraded(sealed: string): Promise<boolean> {
  const asked = await practiceAsked(sealed);
  if (!asked) return true;
  const { readPracticeDealGraded } = await import("@/lib/data/askedMoves.server");
  const { data, error } = await readPracticeDealGraded(asked.admin, asked.dealKey);
  return !error && data === true;
}

/** A game Practice may deal and grade: a live id that isn't retired (validType stays for the dev demo saves). */
function playableType(type: string): PuzzleType {
  const valid = validType(type);
  if (!isPlayable(valid)) throw new Error(PRACTICE_RETIRED);
  return valid;
}

/**
 * A no-clock deal (noClock.server.ts) is graded, started and ended by its own three calls below and by nothing else: here
 * it is refused before anything is read, graded or stored, whatever phone sent it.
 */
export const PRACTICE_NO_CLOCK = "That puzzle had no clock, so it has no score.";
function refuseNoClock(opened: { noClock?: true }): void {
  if (opened.noClock) throw new Error(PRACTICE_NO_CLOCK);
}

/** What the phone shows when Practice is asked for a game held back for Joulz Plus members (wave 2 E2). */
const EARLY_ACCESS_HELD = "That game is in early access for Joulz Plus members. Everyone can play it soon.";

/**
 * The games early access holds back from this caller today (src/lib/plus/access.server.ts): none unless a game is
 * marked; then every marked game for anyone but a member. Never an error: a failed read holds nothing back.
 */
async function heldGames(): Promise<string[]> {
  try {
    const { adminDb } = await import("@/lib/data/db.server");
    const client = await adminDb();
    const { earlyAccessGames, heldGamesFor } = await import("@/lib/plus/access.server");
    if (!(await earlyAccessGames(client, Date.now())).length) return [];
    const { callerUserId } = await import("./betaRecord.server");
    return await heldGamesFor(client, await callerUserId(client), Date.now());
  } catch {
    return [];
  }
}
async function heldBack(type: string): Promise<boolean> {
  return (await heldGames()).includes(type);
}

/**
 * A practice deal at a level (the difficulty framework, 15 Nov 2026): Normal is dealPractice exactly (kept as it was,
 * round-engine-parity-check reads it); another level the same deal with the level in its context.
 */
async function dealPracticeAt(type: PuzzleType, unblockRow: unknown, level: Level, track?: SongKey): Promise<{ pub: PuzzleData; priv: Loose; seed: number }> {
  if (level === NORMAL && !track) return dealPractice(type, unblockRow);
  const { dealOne } = await import("./generate.server");
  const { newRoomSeed } = await import("./selection");
  const seed = newRoomSeed();
  const { pub, priv } = splitPuzzle(dealOne(type, { unblockRow: unblockRow as never, bankSeed: seed, level, track }));
  return { pub: pub as PuzzleData, priv: priv as Loose, seed };
}

/** One fresh practice deal of a type (the board picked by a new seed), split into its public and private halves. */
async function dealPractice(type: PuzzleType, unblockRow: unknown): Promise<{ pub: PuzzleData; priv: Loose; seed: number }> {
  // The round engine's single deal (src/lib/round/deal.server.ts): no tie-break stamp, a fresh bank seed.
  const { dealOne } = await import("./generate.server");
  const { newRoomSeed } = await import("./selection");
  const seed = newRoomSeed();
  const { pub, priv } = splitPuzzle(dealOne(type, { unblockRow: unblockRow as never, bankSeed: seed }));
  return { pub: pub as PuzzleData, priv: priv as Loose, seed };
}

/** Generates one puzzle of the requested type with the same code rooms use. */
/** This week's hill deal for a game (Stage 7 PR 6, hills.server.ts), dealt once and stored for every player. */
async function weekHill(type: PuzzleType) {
  const { adminDb } = await import("@/lib/data/db.server");
  const { weekHillDeal } = await import("@/lib/leaderboards/hills.server");
  return weekHillDeal(await adminDb(), type);
}

export const practiceGenerateFn = createServerFn({ method: "POST" })
  .inputValidator((input: { type: string; example?: boolean; level?: string; hill?: boolean; shown?: boolean; track?: string }) => {
    const b = record(input);
    return compact({
      type: text(b["type"], SHORT_MAX, "type"),
      example: optional(b["example"], (x) => bool(x, "example")),
      // King of the Hill (Stage 7 PR 6): this week's shared hill deal, at Expert, sealed with its hill mark.
      hill: optional(b["hill"], (x) => bool(x, "hill")),
      // The phone has already shown this week's deal: a one-try hill's try is used (hills.server.ts openHillTryDeal).
      shown: optional(b["shown"], (x) => bool(x, "shown")),
      // The level asked for (src/lib/levels/): any of the four; the deal plays a level the game doesn't offer as Normal.
      level: optional(b["level"], (x) => oneOf(x, LEVELS, "level")),
      // Tempo's track (beatRev 16); left out is a shuffle, and no other game reads it.
      track: optional(b["track"], (x) => oneOf(x, SONG_KEYS, "track")),
    });
  })
  .handler(async ({ data }) => {
    const type = playableType(data.type);
    if (!(await practiceLimit("deal"))) throw new Error(PRACTICE_BUSY);
    const { generatePuzzle } = await import("./generate.server");
    const example = data.example === true;
    // Asked while the round is dealt, so the deal waits on it as little as it can.
    const owner = example && data.hill !== true ? undefined : callerNow();
    let unblockRow = null;
    if (type === "unblock" && data.hill !== true) {
      const { adminDb } = await import("@/lib/data/db.server");
      const supabaseAdmin = await adminDb();
      if (example) {
        // The fixed example always uses the bank's first board, without marking it used.
        const { readFirstUnblockRows } = await import("@/lib/data/practice.server");
        const { data: rows } = await readFirstUnblockRows(supabaseAdmin);
        unblockRow = (rows?.[0] as never) ?? null;
      } else {
        const { drawUnblockRow } = await import("./unblock.server");
        unblockRow = await drawUnblockRow(supabaseAdmin);
      }
    }
    if (!example || data.hill === true) {
      // Early access (Joulz Plus, wave 2 E2): a game marked for members is held back from everyone else until its day.
      if (await heldBack(type)) throw new Error(EARLY_ACCESS_HELD);
      // Slow types come from their precomputed bank; a fresh seed picks the board.
      // Practice offers every level the game has, all open from the start (src/lib/levels/modes.ts).
      // King of the Hill (Stage 7 PR 6): this week's shared hill deal, at Expert, sealed with its hill mark.
      const hill = data.hill === true ? await weekHill(type) : null;
      const { pub, priv } = hill ?? (await dealPracticeAt(type, unblockRow, modeLevel("practice", data.level ?? null), type === "beat" ? data.track : undefined));
      if (hill && (await import("@/lib/leaderboards/hills")).hillRule(type) === "first") {
        // Opening it uses the week's one try, so who is asking is known for sure, and written down, before it goes.
        const admin = await (await import("@/lib/data/db.server")).adminDb();
        const { openHillTryDeal, HILL_NOT_LOADED } = await import("@/lib/leaderboards/hills.server");
        const user = await (await import("./betaRecord.server")).callerOrThrow(admin).catch(() => {
          throw new Error(HILL_NOT_LOADED);
        });
        const sealed = await sealDeal(pub, priv, { __hill: hill.mark, __hillTry: 1, ...(user ? { __owner: user } : {}), __dealtAt: Date.now() });
        await openHillTryDeal(admin, { mark: hill.mark, user, dealKey: await hex(sealed), shown: data.shown === true });
        return { puzzle: pub, sealed };
      }
      const to = await owner;
      const mine = to ? { __owner: to } : null;
      const tags = hill ? { __hill: hill.mark } : {};
      return { puzzle: pub, sealed: await sealDeal(pub, priv, { ...tags, ...mine, __dealtAt: Date.now() }) };
    }
    const { withSeededRandom } = await import("./random");
    const { INTRO_EXAMPLE_ID, INTRO_EXAMPLE_SEED, LIVE_INTRO_EXAMPLE_TYPES } = await import("./puzzleDemo");
    const { generateWordsmithExample } = await import("./wordsmith.server");
    // The Word overhaul (15 Nov 2026): Nucleus's example takes today's stamp too (its letters unchanged), as every other
    // game's example does through generatePuzzle's layers.
    const { dealWordOverhaul } = await import("./wordOverhaul.server");
    // …and the D1 refit's (21 Nov 2026, wordStar.ts: wordsmithRev 6), as rooms deal it.
    const { dealWordStar } = await import("./wordStar");
    const { dealWordRedesign } = await import("./wordRedesign.server");
    // The six banked types store their example, so it needs no live solve.
    const { bankedIntroExample } = await import("./puzzleBank.server");
    // Skid, Chroma Lines and Tessellate (puzzle polish, 3 Nov 2026): their live boards come from the depth banks, which
    // deal only from a bank seed, so the stored example (the bank's first board) carried none of the live stamps and
    // graded on the older 120 + 30 shape (the audit's "150 at par"). Their example is the live deal at the example seed.
    // Lamplighter too (15 Nov 2026): its bank board carried no notesRev, so its intro demo would play older rules.
    const liveFromBank = LIVE_INTRO_EXAMPLE_TYPES.has(type);
    const made = liveFromBank
      ? withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle(type, { bankSeed: INTRO_EXAMPLE_SEED }))
      : bankedIntroExample(type) ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => type === "wordsmith" && !wordPlayDealt("wordsmith") ? dealWordRedesign(dealWordStar(dealWordOverhaul(generateWordsmithExample()))) : generatePuzzle(type, { unblockRow }));
    const { pub, priv } = splitPuzzle(made);
    return { puzzle: pub as PuzzleData, sealed: await sealDeal(pub as PuzzleData, priv as Loose, { __example: INTRO_EXAMPLE_ID, __dealtAt: Date.now() }) };
  });

/**
 * The deal just played, sealed again for another go at it (practiceSameDeal.ts). Marked as an example is, so its run
 * never counts; a hill's deal is refused.
 */
export const practiceSameDealFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; sealed: string }) => {
    const b = record(input);
    return { puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, sealed: text(b["sealed"], SEALED_MAX, "sealed") };
  })
  .handler(async ({ data }) => {
    if (!(await practiceLimit("deal"))) throw new Error(PRACTICE_BUSY);
    const { SAME_DEAL_ID, SAME_DEAL_TYPES } = await import("./practiceSameDeal");
    const type = playableType(String(data.puzzle?.type ?? ""));
    const opened = await openDealOrThrow(data.sealed, data.puzzle);
    refuseNoClock(opened);
    const { pub, priv, hill } = opened;
    if (!SAME_DEAL_TYPES.has(type) || hill !== undefined) throw new Error("That game deals a new round each time.");
    return { puzzle: pub, sealed: await sealDeal(pub, priv, { __example: SAME_DEAL_ID, __dealtAt: Date.now() }) };
  });

/**
 * The round's clock has started on the phone (practiceReceipt.ts): the server's time, sealed for this deal, sent back
 * with the answer. Best effort on the phone; the grade bounds the claim without it too.
 */
export const practiceStartFn = createServerFn({ method: "POST" })
  .inputValidator((input: { sealed: string }) => {
    const b = record(input);
    return { sealed: text(b["sealed"], SEALED_MAX, "sealed") };
  })
  .handler(async ({ data }) => {
    const seals = await sealing();
    refuseNoClock({ ...(seals.isNoClockDeal(await seals.unsealRaw(String(data.sealed ?? ""))) ? { noClock: true as const } : {}) });
    const start = await seals.sealStart(String(data.sealed ?? ""));
    await startHillTryOf(data.sealed);
    await recordPracticeEvent("game_started", data.sealed);
    return { start };
  });

/** The puzzle of the week's one try has shown: no other opening of it can count (hills.server.ts). Never fails the start. */
async function startHillTryOf(sealed: string): Promise<void> {
  try {
    const raw = await unsealRaw(sealed);
    if (raw["__hillTry"] === undefined) return;
    const { startHillTryDeal } = await import("@/lib/leaderboards/hills.server");
    await startHillTryDeal(await (await import("@/lib/data/db.server")).adminDb(), { mark: raw["__hill"], user: raw["__owner"], dealKey: await hex(sealed) });
  } catch (err) {
    console.warn(`[hills] try not started: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/**
 * Analytics (src/lib/data/events.server.ts): practice's game_started / game_finished, fire-and-forget. The player is
 * the caller's anonymous id, read from its token in the background; the game from the sealed deal it played.
 */
async function recordPracticeEvent(
  event: "game_started" | "game_finished",
  sealed: unknown,
  finished?: () => Promise<{ score: number; isCorrect: boolean; durationMs: number; inputType?: unknown }>,
): Promise<void> {
  try {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return;
    const outcome = finished ? await finished() : undefined;
    const raw = await unsealRaw(String(sealed ?? ""));
    const { recordEvents } = await import("@/lib/data/events.server");
    const { callerUserId } = await import("./betaRecord.server");
    const admin = await (await import("@/lib/data/db.server")).adminDb();
    recordEvents({
      event,
      playerId: () => callerUserId(admin),
      game: typeof raw["type"] === "string" ? raw["type"] : null,
      mode: "practice",
      score: outcome?.score ?? null,
      completed: outcome ? outcome.isCorrect : null,
      durationMs: outcome?.durationMs ?? null,
      inputType: outcome?.inputType,
      // The level it was dealt at (difficulty framework; Normal when the deal carries none).
      props: { ...(raw["__example"] !== undefined ? { example: true } : {}), level: levelOrNormal(raw["level"]) },
    });
  } catch {
    /* analytics never fails a practice call */
  }
}

/** Checks and scores a practice answer, then hands back the full puzzle. */
export const practiceGradeFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; sealed: string; answer: string; msRemaining: number; extra?: SubmitExtra; clientVersion?: string; inputType?: string; start?: string }) => {
    const b = record(input);
    return compact({ puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, sealed: text(b["sealed"], SEALED_MAX, "sealed"), answer: text(b["answer"], ANSWER_MAX, "answer"), msRemaining: numIn(b["msRemaining"], -NUMBER_MAX, NUMBER_MAX, "msRemaining"), extra: maybe(b["extra"], (x) => sizedRecord(x, EXTRA_MAX, "extra")) as SubmitExtra | undefined, clientVersion: optional(b["clientVersion"], (x) => text(x, SHORT_MAX, "clientVersion")), inputType: optional(b["inputType"], (x) => text(x, SHORT_MAX, "inputType")), start: optional(b["start"], (x) => text(x, SEALED_MAX, "start")) });  })
  .handler(async ({ data }) => {
    const nowMs = Date.now();
    // Log only: grading never depends on the client's version.
    const staleNote = staleSubmissionNote("practice_grade", data.clientVersion, data.puzzle.type);
    if (staleNote) console.warn(staleNote);
    if (!(await practiceLimit("grade"))) throw new Error(PRACTICE_BUSY);
    // A retired game is never graded (a deal dealt before it retired counts for nothing).
    if (!isPlayable(data.puzzle?.type)) throw new Error(PRACTICE_RETIRED);
    const opened = await openDealOrThrow(data.sealed, data.puzzle);
    refuseNoClock(opened);
    const { priv, pub, example, dealtAt, hill, classicClockRev } = opened;
    // One answer per deal (L9): a deal graded once (its solution handed back) is never graded with another answer.
    if (!(await dealOnce(data.sealed, data.answer, example !== undefined))) throw new Error(PRACTICE_GRADED);
    const puzzle = mergePuzzle(pub, priv);
    // The claim held to the server's receipt, as in a room (practiceReceipt.ts).
    const { practiceReceiptMsRemaining } = await import("./practiceReceipt");
    const startAt = await (await sealing()).startAtFor(data.start, String(data.sealed ?? ""));
    const received = practiceReceiptMsRemaining(puzzle, { dealtAt, startAt, nowMs });
    const result = await gradePracticeRun({ ...data, answer: await practiceAskedAnswer(data.sealed, puzzle, data.answer) }, puzzle, example !== undefined, received, hill, classicClockRev, "server", hill, opened.hillTry);
    // Sent again: its first time was logged and recorded.
    if (result.repeat) return result;
    // The arcade wall-clock trial (log only, src/lib/round/wallClock.ts): timed from the server's start for the round.
    const { practiceStartMs } = await import("./practiceReceipt");
    const { noteSlowArcadeRun } = await import("@/lib/round/wallClock.server");
    noteSlowArcadeRun({ mode: "practice", puzzle, startMs: practiceStartMs({ dealtAt, startAt, nowMs }), nowMs, dealtAtMs: dealtAt });
    // The early-arrival trial (L8, log only): a run that arrived before its own play could have finished.
    const { noteEarlyArcadeRun } = await import("@/lib/round/wallClock.server");
    noteEarlyArcadeRun({ mode: "practice", puzzle, startMs: practiceStartMs({ dealtAt, startAt, nowMs }), nowMs, extra: result.extraJson ? (JSON.parse(result.extraJson) as Record<string, unknown>) : null });
    await recordPracticeEvent("game_finished", data.sealed, async () => {
      const { playedMs } = await import("@/lib/data/events.server");
      const { puzzleTimeLimitMs } = await import("./catalogue");
      return {
        score: result.score,
        isCorrect: result.isCorrect,
        durationMs: playedMs(
          puzzleTimeLimitMs(puzzle),
          result.msRemaining,
          result.extraJson ? (JSON.parse(result.extraJson) as Record<string, unknown>) : null,
        ),
        inputType: data.inputType,
      };
    });
    return result;
  });

interface PracticeRunInput {
  answer: string;
  /** The sealed deal (its digest keys the coin challenges' first-run rule). */
  sealed?: string;
  msRemaining: number;
  extra?: SubmitExtra;
  inputType?: string;
}

/**
 * Grades a practice run on its full puzzle (practice's own grading, the same for a live deal and a pack deal). `dealMark` is
 * the deal's own hill mark, whether or not this run may count there (`hillMark`): while that hill's week is open, the
 * answer goes back to nobody.
 */
async function gradePracticeRun(data: PracticeRunInput, puzzle: PuzzleData, example: boolean, received: number | undefined, hillMark: unknown, classicClockRev: 1 | undefined, timing: "server" | "phone", dealMark: unknown = hillMark, hillTry = false) {
  const locked = dealMark === undefined ? null : (await import("@/lib/leaderboards/hills.server")).lockedHillAnswer(dealMark, puzzle);
  // Speed fix 7: practice keeps reading gradeAnswer through generate.server (its deal loads that chunk anyway), which
  // also keeps the built generate.server chunk exporting gradeAnswer by name (standard-live-check grades with it).
  const { gradeAnswer } = await import("./generate.server");
  const { practiceTrustedMs } = await import("./practiceReceipt");
  // A live deal: the claim held to the server's receipt as in a room (practiceReceipt.ts); else the length clamp alone.
  const { ms, received: bound } = practiceTrustedMs(puzzle, data.msRemaining, received);
  const graded = gradeAnswer(puzzle, data.answer, ms, data.extra, bound);
  // Derive elapsed time from the trusted grade, never the raw client time or rounded speed points.
  const classicClock = classicClockRev === 1 ? {
    rev: classicClockRev,
    correct: graded.isCorrect,
    exactPar: (await import("./numberRedesign")).exactParDealt(puzzle),
    elapsedMs: (await import("./catalogue")).puzzleTimeLimitMs(puzzle) - Math.min(ms, graded.storedMs),
  } : undefined;
  // Practice progress (wave 2 C1a): the row also stores the grade's breakdown and level, and is counted towards the
  // player's stars and bests on the server (never the intro example; see the migration for what never counts).
  let progress: PracticeRunProgress | null = null;
  // The counted play (its player and stored row), or one stored and still to be counted (progress.pending).
  let counted: CountedPlay | null = null;
  // The stored play's id, whatever the count said (King of the Hill reads the stored row by it).
  let storedPlayId: number | null = null;
  // The same run sent again (a lost reply, the offline queue): its first play is answered, nothing is counted twice.
  let again: RunAgain | null = null;
  // Who the play was stored for.
  let player: string | null = null;
  // Beta recording (practice_plays): the outcome only, best-effort, never blocks the answer.
  // Skipped where there is no database (local dev servers in checks).
  if (process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    const { practicePlayRow, recordPracticePlay } = await import("./betaRecord.server");
    const { PENDING_RUN, runProgressOf, recordProgressEvents } = await import("@/lib/practice/progress.server");
    const { puzzleTimeLimitMs } = await import("./catalogue");
    const supabaseAdmin = await (await import("@/lib/data/db.server")).adminDb();
    const dealKey = data.sealed ? await hex(data.sealed) : null;
    const level = levelOf((puzzle as unknown as Loose)["level"]);
    const checked = !example && graded.extra?.["flagged"] !== true && level === "classic";
    const record = async () => await recordPracticePlay(supabaseAdmin, (userId) =>
      practicePlayRow({
        userId,
        puzzle: puzzle as unknown as Record<string, unknown> & { type: string },
        example,
        claimedMsRemaining: ms,
        timeLimitMs: puzzleTimeLimitMs(puzzle),
        graded,
      }),
      undefined,
      data.inputType,
      {
        breakdown: graded.extra ?? null,
        level: levelOf((puzzle as unknown as Loose)["level"]),
        timing,
        run: checked ? { reactionAvgMs: graded.reactionAvgMs, ...(classicClock ? { classicClock } : {}), ...(timing === "phone" ? { phoneTimed: true as const } : {}) } : null,
        dealKey,
        onStored: (userId, playId, stored) => {
          storedPlayId = playId;
          player = userId;
          if (stored.repeat) again = stored;
          // Stored and due to count (its own player's, not the example, not flagged): until the count answers, the
          // phone is told the run is still being saved, and its challenges are checked on the stored row all the same.
          if (example || graded.extra?.["flagged"] === true) return;
          progress = PENDING_RUN(level);
          counted = { userId, playId };
        },
        onCounted: (outcome, userId, playId) => {
          progress = runProgressOf(outcome);
          counted = outcome.counted ? { userId, playId } : null;
          // Sent again: its events, deal and badges were its first time's (a tab page's sync catches a missed badge).
          if (again) return;
          void recordProgressEvents(outcome, userId);
          // Rated matchmaking (wave 3 W3b): a counted play's deal is kept, so it can be a recorded-run fallback
          // (src/lib/rated/practiceDeals.server.ts; best effort, never awaited by the grade). Never an offline round: its
          // time is the phone's word, and nobody should have to race it. Never this week's hill with an answer to hide: both would show it.
          if (outcome.counted && !example && !locked && timing === "server")
            void import("@/lib/rated/practiceDeals.server")
              .then((d) => d.storePracticeDeal(supabaseAdmin, { playId, userId, puzzle, graded }))
              .catch(() => {});
          // C2: a new star or gem can earn First Star, All-Rounder or Gem Hunter at once (never awaited: the grade
          // answers first; the badge's moment shows on the next tab page, and a tab page's sync catches any miss).
          if (outcome.star_earned || (outcome.gems_unlocked?.length ?? 0) > 0)
            void import("@/lib/badges/badges.server").then((b) => b.evaluateBadges(supabaseAdmin, userId)).catch(() => {});
        },
      },
    );
    let receipt = await record();
    // Nobody can be told a round is done that isn't kept (the phone forgets it then): asked once more under the same key,
    // then thrown, and the phone keeps the run and sends it again. An example is kept by nobody.
    if (receipt === "unsaved" && dealKey && !example) receipt = await record();
    if (receipt === "unsaved" && !example) throw new Error(PRACTICE_NOT_SAVED);
  }
  // Practice challenges (wave 2 C1b): the server's checker on a play C1a counted (never the intro example, a flagged
  // run, a play with no player or one graded before the fresh start), read from that play's stored breakdown.
  const countedPlay = counted as CountedPlay | null;
  const repeat = again as RunAgain | null;
  if (repeat?.grade) {
    // The stored grade is the run's: a second send never reads the clock again (rule 7).
    const { score, isCorrect, msRemaining, breakdown } = repeat.grade;
    Object.assign(graded, { score, isCorrect, storedMs: msRemaining, extra: breakdown });
  }
  // Who timed it is the stored play's too: a round timed online and sent again from the queue is still timed online.
  const phoneTimed = repeat?.grade ? repeat.grade.phoneTimed : timing === "phone";
  const challenges = countedPlay && !example ? await practiceChallengesFor(countedPlay, graded, data.sealed ?? "", classicClock, repeat, phoneTimed) : [];
  // King of the Hill (Stage 7 PR 6): a run on the sealed hill deal is recorded from its stored row (the SQL decides
  // what counts: accounts only, the week still on, the game's rule). Never fails the grade.
  const playId = storedPlayId as number | null;
  let hill: HillRunOutcome | null = null;
  if (hillMark !== undefined && playId !== null && !example) {
    const { recordHillOutcome } = await import("@/lib/leaderboards/hills.server");
    const { hillRule } = await import("@/lib/leaderboards/hills");
    const admin = await (await import("@/lib/data/db.server")).adminDb();
    hill = await recordHillOutcome(admin, { playId, mark: hillMark, game: puzzle.type, ...(hillTry ? { tryKey: await hex(data.sealed ?? "") } : {}) });
    // Sent again: its first send already took the try, which is what the phone is told (as when it was a second play).
    if (repeat && hill?.reason === "already" && hillRule(puzzle.type) === "first") hill = { counted: false, reason: "not_first" };
  }
  // This week's hill: the phone keeps the half it was dealt, and the run's figures without anything sealed.
  const held: { puzzle?: PuzzleData; extraJson?: string | null; solutionLocked: boolean } = { solutionLocked: locked !== null };
  if (locked) {
    const shown = (await import("./asyncRoom.server")).lockedExtra((graded.extra ?? null) as Record<string, unknown> | null, locked);
    held.puzzle = splitPuzzle(puzzle).pub;
    held.extraJson = shown ? JSON.stringify(shown) : null;
  }
  return {
    puzzle,
    isCorrect: graded.isCorrect,
    score: graded.score,
    msRemaining: graded.storedMs,
    ...(classicClock ? { classicClock } : {}),
    reactionAvgMs: graded.reactionAvgMs,
    // The stored counts the performance box may show (the play's own row holds the same two).
    correctCount: graded.correctCount,
    errors: graded.errors,
    answer: graded.answer,
    // Serialised as JSON text so the RPC boundary sees a plain string.
    extraJson: graded.extra ? JSON.stringify(graded.extra) : null,
    // What the run did to the player's stars and bests (`pending`: stored, not counted yet; null: no database or player).
    progress: progress as PracticeRunProgress | null,
    // The challenges this run completed ({ id, coins, paid }); the phone shows its small moment from these alone.
    challenges,
    // What the run did on its hill (null for any other deal).
    hill,
    // The counted play (its deal kept for 15 days): the reveal's "Challenge a friend" names it (stage 8 PR 8).
    playId: countedPlay && !example && !locked ? countedPlay.playId : null,
    // This run had been stored before (it was sent again).
    repeat: repeat !== null,
    // Who it was stored for (null: a caller with no sign-in). The phone's own copy of a player's progress is theirs alone.
    player: player as string | null,
    ...held,
  };
}

/** A play C1a's practice_record_play counted: its player and its practice_plays row. */
interface CountedPlay {
  userId: string;
  playId: number;
}

/** A run whose play an earlier send stored: the challenges that send completed (null: never checked) and its grade. */
type RunAgain = Pick<import("@/lib/data/practiceProgress.server").StoredPlay, "challenges" | "grade">;

/**
 * Checks a counted Practice play against its game's challenges (src/lib/challenges/challenges.server.ts): the play's
 * stored breakdown, score and level (C1a's practice_plays row), with the grade's correctness and reaction time, which
 * the row doesn't keep. Never fails the grade: a missing row or any error gives no completions.
 */
async function practiceChallengesFor(
  play: CountedPlay,
  graded: { isCorrect: boolean; reactionAvgMs: number | null },
  sealed: string,
  classicClock?: import("./practiceChallenges").ClassicClock,
  again: RunAgain | null = null,
  phoneTimed = false,
): Promise<{ id: string; coins: number; paid: boolean }[]> {
  try {
    const admin = await (await import("@/lib/data/db.server")).adminDb();
    const { answerAgain, checkPlayChallenges, challengeDealKey } = await import("@/lib/challenges/challenges.server");
    // Sent again: the challenges it completed the first time.
    if (again?.challenges) return await answerAgain(admin, play.userId, again.challenges);
    const { readPracticePlayBreakdown } = await import("@/lib/data/practiceProgress.server");
    let stored = await readPracticePlayBreakdown(admin, play.playId);
    if (stored.error) stored = await readPracticePlayBreakdown(admin, play.playId);
    if (stored.error || !stored.data || stored.data.user_id !== play.userId) {
      console.warn(`[challenges] not checked: ${stored.error?.message ?? "no stored play"}`);
      return [];
    }
    const row = stored.data;
    // Challenges stay on Normal (the difficulty framework, 15 Nov 2026): a run at any other level completes none.
    if (levelOf(row.level) !== "classic") return [];
    // Whatever doesn't finish here is owed, and checked again from the stored play (settleOwedChallenges).
    return await checkPlayChallenges(admin, play.userId, {
      playId: play.playId,
      dealKey: await challengeDealKey(String(sealed ?? "")),
      game: row.game_id,
      level: row.level,
      score: row.score,
      isCorrect: graded.isCorrect,
      breakdown: row.breakdown && typeof row.breakdown === "object" && !Array.isArray(row.breakdown) ? (row.breakdown as Record<string, unknown>) : null,
      run: { reactionAvgMs: graded.reactionAvgMs, ...(classicClock ? { classicClock } : {}), ...(phoneTimed ? { phoneTimed: true as const } : {}) },
      storedAt: row.created_at,
    });
  } catch (err) {
    console.warn(`[challenges] not checked: ${err instanceof Error ? err.message : String(err)}`);
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/*  Offline practice (31 Oct 2026): packs of deals for playing with no signal, */
/*  and the grading of runs queued on the phone.                               */
/*                                                                             */
/*  A pack deal is a practice deal like any other: the public half the phone   */
/*  plays and the private half sealed with the server-only key (unreadable on  */
/*  the phone, exactly what every online practice round already carries). Its  */
/*  sealed half also holds a digest of the public half, so a queued run whose  */
/*  deal was changed on the phone is rejected, never graded.                   */
/* -------------------------------------------------------------------------- */

/** Up to PACK_MAX_DEALS fresh deals for each of up to PACK_MAX_TYPES games (games that fail to deal are left out). */
export const practicePackFn = createServerFn({ method: "POST" })
  .inputValidator((input: { types: string[]; count?: number }) => {
    const b = record(input);
    return compact({ types: listOf(b["types"], LIST_MAX, (x, f) => text(x, SHORT_MAX, f), "types"), count: optional(b["count"], (x) => numIn(x, -NUMBER_MAX, NUMBER_MAX, "count")) });  })
  .handler(async ({ data }) => {
    // Over the limit: no packs this time (the phone tops up again on a later visit).
    if (!(await practiceLimit("pack"))) return { packs: [] };
    const { PACK_MAX_DEALS, PACK_MAX_TYPES, offlineStatusOf } = await import("@/lib/offline/offlineStatus");
    const count = Math.max(1, Math.min(PACK_MAX_DEALS, Math.floor(Number(data.count) || PACK_MAX_DEALS)));
    const types = [...new Set((Array.isArray(data.types) ? data.types : []).map(String))].slice(0, PACK_MAX_TYPES);
    const packs: { type: PuzzleType; deals: { id: number; puzzle: PuzzleData; sealed: string }[] }[] = [];
    // Early access (wave 2 E2): no offline pack of a game held back from this caller.
    const held = await heldGames();
    for (const raw of types) {
      // Never a pack of a retired game (catalogue.ts isPlayable).
      if (!isPlayable(raw)) continue;
      if (held.includes(raw)) continue;
      const type = raw as PuzzleType;
      // Games that ask the server during play are online only: no pack.
      if (offlineStatusOf(type) === "online") continue;
      const deals: { id: number; puzzle: PuzzleData; sealed: string }[] = [];
      try {
        for (let i = 0; i < count; i++) {
          let unblockRow = null;
          if (type === "unblock") {
            const supabaseAdmin = await (await import("@/lib/data/db.server")).adminDb();
            const { drawUnblockRow } = await import("./unblock.server");
            unblockRow = await drawUnblockRow(supabaseAdmin);
          }
          const { pub, priv, seed } = await dealPractice(type, unblockRow);
          deals.push({ id: seed, puzzle: pub, sealed: await sealDeal(pub, priv, { __pack: seed }) });
        }
      } catch (error) {
        console.warn(`[offline] no pack for ${type}: ${String(error)}`);
        if (deals.length === 0) continue;
      }
      packs.push({ type, deals });
    }
    return { packs };
  });

/**
 * Grades one run played away from the server (a pack deal, or a live deal whose answer couldn't be sent),
 * exactly as practiceGradeFn would. A run that can't be trusted comes back as rejected, never as an error,
 * so the phone knows to stop sending it; any other failure is thrown and the phone tries again later.
 */
export const practiceGradeQueuedFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; sealed: string; answer: string; msRemaining: number; extra?: SubmitExtra; clientVersion?: string; player?: string }) => {
    const b = record(input);
    return compact({ puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, sealed: text(b["sealed"], SEALED_MAX, "sealed"), answer: text(b["answer"], ANSWER_MAX, "answer"), msRemaining: numIn(b["msRemaining"], -NUMBER_MAX, NUMBER_MAX, "msRemaining"), extra: maybe(b["extra"], (x) => sizedRecord(x, EXTRA_MAX, "extra")) as SubmitExtra | undefined, clientVersion: optional(b["clientVersion"], (x) => text(x, SHORT_MAX, "clientVersion")), player: optional(b["player"], (x) => text(x, SHORT_MAX, "player")) });  })
  .handler(async ({ data }) => {
    const staleNote = staleSubmissionNote("practice_grade", data.clientVersion, data.puzzle?.type);
    if (staleNote) console.warn(staleNote);
    // Thrown, not rejected: the phone keeps the run and sends it again later.
    if (!(await practiceLimit("grade"))) throw new Error(PRACTICE_BUSY);
    let raw: Loose;
    try {
      raw = await unsealRaw(String(data.sealed ?? ""));
    } catch {
      return { status: "rejected" as const, reason: "seal" };
    }
    if (!data.puzzle || raw["type"] !== data.puzzle.type) return { status: "rejected" as const, reason: "type" };
    // A queued run of a game retired since it was played counts for nothing: rejected, so the phone stops sending it.
    if (!isPlayable(data.puzzle.type)) return { status: "rejected" as const, reason: "retired" };
    // Every deal, pack or live, must match the digest it was sealed with (practiceSeal.server.ts openDeal); a token
    // without the digest, or a deal that differs, is answered "rejected".
    const opened = await openDeal(data.sealed, data.puzzle);
    if (!opened) return { status: "rejected" as const, reason: "deal" };
    // A no-clock deal is never queued, graded or counted here (noClock.server.ts).
    if (opened.noClock) return { status: "rejected" as const, reason: "noclock" };
    // Thrown, so the phone keeps it: a round goes only to the player it was dealt to, or whom the phone says played it.
    const owner = data.player ?? opened.owner;
    const caller = await callerNow();
    if (owner && caller !== owner) throw new Error(PRACTICE_NOT_YOURS);
    // With nobody to keep it for, a graded run would be gone from the phone and in nobody's progress.
    if (!caller && opened.example === undefined && process.env["SUPABASE_SERVICE_ROLE_KEY"]) throw new Error(PRACTICE_NOT_SAVED);
    // One answer per deal (L9): the same run sent again is graded as before; a different answer is rejected.
    if (!(await dealOnce(data.sealed, data.answer, opened.example !== undefined))) return { status: "rejected" as const, reason: "graded" };
    const puzzle = mergePuzzle(opened.pub, opened.priv);
    // Only the phone timed a queued run, so it never counts on King of the Hill, a board shared with everyone
    // (26 Dec 2026), unless it arrived while the server's own time for the deal still allows its claim.
    const { practiceReceiptMsRemaining, practiceTrustedMs } = await import("./practiceReceipt");
    const received = opened.dealtAt === undefined ? undefined : practiceReceiptMsRemaining(puzzle, { dealtAt: opened.dealtAt, nowMs: Date.now() });
    const timed = received !== undefined && !practiceTrustedMs(puzzle, data.msRemaining, received).clamped;
    // Graded on what its live check was asked, if anything was (askedMoves.server.ts).
    data = { ...data, answer: await practiceAskedAnswer(data.sealed, puzzle, data.answer) };
    const graded = await gradePracticeRun(data, mergePuzzle(opened.pub, opened.priv), opened.example !== undefined, undefined, timed ? opened.hill : undefined, opened.classicClockRev, "phone", opened.hill, opened.hillTry);
    return { status: "graded" as const, ...graded };
  });

/** Word puzzles: checks one word using server-only vocabulary. */
export const practiceCheckWordFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; word: string; found: string[]; path?: number[]; sealed?: string }) => {
    const b = record(input);
    return compact({ puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, word: text(b["word"], WORD_MAX, "word"), found: listOf(b["found"], FOUND_MAX, (x, f) => text(x, WORD_MAX, f), "found"), path: optional(b["path"], (x) => listOf(x, PATH_MAX, (y, f) => whole(y, -COUNT_MAX, COUNT_MAX, f), "path")), sealed: optional(b["sealed"], (x) => text(x, SEALED_MAX, "sealed")) });  })
  .handler(async ({ data }) => {
    // Speed fix F10 (Dec 2026): the per-network limit is asked alongside the word's check, not before it, so a word
    // waits for one database call less; an answer over the limit is still withheld ("busy").
    const allowed = practiceLimit("check");
    allowed.catch(() => undefined);
    const answer = await checkPracticeWord(data);
    if (!(await allowed)) return { valid: false as const, points: 0, word: "", reason: PRACTICE_BUSY };
    return answer;
  });

/** practiceCheckWordFn's check of one word (the server's dictionary and the sealed answer half). */
async function checkPracticeWord(data: { puzzle: PuzzleData; word: string; found: string[]; path?: number[]; sealed?: string }) {
  const found = Array.isArray(data.found) ? data.found.slice(0, 200).map(String) : [];
  if (data.puzzle.type === "letterwheel") {
    const { priv, pub } = await openDealOrThrow(data.sealed, data.puzzle);
    if (priv["type"] !== "letterwheel") throw new Error("That puzzle didn’t load. Try another.");
    const puzzle = mergePuzzle(pub, priv);
    if (puzzle.type !== "letterwheel") return { valid: false as const, points: 0, word: "" };
    const { checkLetterWheelWord } = await import("./letterWheel");
    const { isWord } = await import("./dictionary.server");
    const word = String(data.word ?? "").trim().toLowerCase();
    return checkLetterWheelWord(puzzle.words ?? [], word, found, word.length >= 3 && isWord(word));
  }
  if (data.puzzle.type === "wordsearch") {
    const { priv, pub } = await openDealOrThrow(data.sealed, data.puzzle);
    if (priv["type"] !== "wordsearch") throw new Error("That puzzle didn’t load. Try another.");
    const puzzle = mergePuzzle(pub, priv);
    if (puzzle.type !== "wordsearch") return { valid: false as const, points: 0, word: "" };
    const { checkLookoutSpacing, LOOKOUT_SPACE } = await import("./wordPlay/lookout");
    const { checkLookoutClues, LOOKOUT_CLUE, usesLookoutClues, withLookoutClue } = await import("./wordPlay/lookoutClues");
    if (usesLookoutClues(puzzle) && (data.word === LOOKOUT_SPACE || data.word === LOOKOUT_CLUE)) return checkLookoutClues(puzzle, data.word, found, Array.isArray(data.path) ? data.path.map(Number) : []);
    if (data.word === LOOKOUT_SPACE) return checkLookoutSpacing(puzzle, found, Array.isArray(data.path) ? data.path.map(Number) : []);
    const { checkWordSearchPath, wsRowsOf, checkLookoutHint, LOOKOUT_HINT } = await import("./wordSearch");
    if (data.word === LOOKOUT_HINT) return checkLookoutHint(puzzle, found);
    const path = Array.isArray(data.path) ? data.path.slice(0, 16).map(Number) : [];
    return withLookoutClue(puzzle, found, checkWordSearchPath(puzzle.placements ?? [], puzzle.size, path, found, puzzle.bonus, wsRowsOf(puzzle)));
  }
  if (data.puzzle.type === "wordhunt") {
    const { checkWordHuntPath } = await import("./wordHunt.server");
    const path = Array.isArray(data.path) ? data.path.slice(0, 16).map(Number) : [];
    return checkWordHuntPath(data.puzzle.grid, path, found, wordHuntMinLength(data.puzzle));
  }
  if (data.puzzle.type === "tilegrid") {
    if (usesWordPlay(data.puzzle, "tilegrid")) return (await import("./wordPlay/interlock.server")).checkInterlockWord(data.puzzle, String(data.word ?? ""));
    const { checkTileGridWord } = await import("./tileGrid.server");
    return checkTileGridWord(String(data.word ?? ""));
  }
  if (data.puzzle.type === "wordslide") {
    const { checkWordSlideRow } = await import("./wordSlide.server");
    return checkWordSlideRow(String(data.word ?? ""), wordSlideSize(data.puzzle));
  }
  if (data.puzzle.type !== "wordsmith") {
    return { valid: false as const, points: 0, word: "", reason: "Not this round." };
  }
  if (usesWordPlay(data.puzzle, "wordsmith")) return (await import("./wordPlay/nucleus.server")).checkNucleusWord(data.puzzle, String(data.word ?? ""), found);
  const { checkWordsmithWord } = await import("./wordsmith.server");
  return checkWordsmithWord(data.puzzle.letters, String(data.word ?? ""), found, data.puzzle.wordsmithRev, wordsmithMinLength(data.puzzle));
}

/** Strikeout, Cryptogrid and Swapword practice: replays the moves against the sealed answer half. */
export const practiceCheckMovesFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; sealed: string; moves: string; start?: string }) => {
    const b = record(input);
    return compact({ puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, sealed: text(b["sealed"], SEALED_MAX, "sealed"), moves: text(b["moves"], ANSWER_MAX, "moves"), start: optional(b["start"], (x) => text(x, SEALED_MAX, "start")) });
  })
  .handler(async ({ data }) => {
    const type = data.puzzle?.type;
    if (type !== "strikeout" && type !== "codeword" && type !== "swapword" && type !== "wordthief" && type !== "codebreaker" && !(type === "bomb" && data.puzzle.bombInstant) && !(type === "safe" && data.puzzle.safeRev)) return null;
    // Speed fix F10: the limit alongside the moves' replay, the answer withheld over it, as practiceCheckWordFn.
    const allowed = practiceLimit("check");
    allowed.catch(() => undefined);
    const answer = await (async () => {
      const { priv, pub, noClock, hill } = await openDealOrThrow(data.sealed, data.puzzle);
      const { checkPuzzleMoves } = await import("./moves.server");
      // Word Thief's dripped letters run on the round's sealed start token (practiceStartFn), the server's own time;
      // without a valid token for this deal there is no clock, so no letter.
      const startAt = type === "wordthief" ? await (await sealing()).startAtFor(data.start, String(data.sealed ?? "")) : undefined;
      const puzzle = mergePuzzle(pub, priv);
      const elapsedMs = startAt === undefined ? null : Date.now() - startAt;
      // This week's hill keeps its answer, as a room does: no code on a loss, no best words.
      const locked = hill !== undefined && (await import("@/lib/leaderboards/hills.server")).lockedHillAnswer(hill, puzzle) !== null;
      const asked = noClock === true ? null : await practiceAsked(data.sealed);
      if (asked?.asksCount(puzzle)) return asked.checkAskedMoves(asked.admin, asked.askedKey.practice(asked.dealKey), puzzle, data.moves, elapsedMs, { practice: !locked });
      const view = await checkPuzzleMoves(puzzle, data.moves, elapsedMs, { practice: !locked, noClock: noClock === true });
      if (view?.type !== "wordthief" || !view.couldHave || noClock === true || (!locked && (await practiceGraded(data.sealed)))) return view;
      return (await import("./wordThief")).withoutBestWords(view);
    })();
    if (!(await allowed)) return null;
    return answer;
  });

/* -------------------------------------------------------------------------- */
/*  No clock (25 Dec 2026; noClock.ts, noClock.server.ts): a practice puzzle   */
/*  with all the time in the world, no score and nothing recorded.             */
/* -------------------------------------------------------------------------- */

/** Deals one puzzle to play with no clock: today's deal at the level asked for, with a day's limit and the sealed mark. */
export const practiceNoClockDealFn = createServerFn({ method: "POST" })
  .inputValidator((input: { type: string; level?: string }) => {
    const b = record(input);
    return compact({ type: text(b["type"], SHORT_MAX, "type"), level: optional(b["level"], (x) => oneOf(x, LEVELS, "level")) });
  })
  .handler(async ({ data }) => {
    const type = playableType(data.type);
    const { offersNoClock } = await import("./noClock");
    if (!offersNoClock(type)) throw new Error("That game can’t be played with no clock.");
    if (!(await practiceLimit("deal"))) throw new Error(PRACTICE_BUSY);
    if (await heldBack(type)) throw new Error(EARLY_ACCESS_HELD);
    let unblockRow = null;
    if (type === "unblock") {
      const { drawUnblockRow } = await import("./unblock.server");
      unblockRow = await drawUnblockRow(await (await import("@/lib/data/db.server")).adminDb());
    }
    const dealt = await dealPracticeAt(type, unblockRow, modeLevel("practice", data.level ?? null));
    const { withNoClockLimit } = await import("./noClock.server");
    const { NO_CLOCK_MARK } = await sealing();
    const pub = withNoClockLimit(dealt.pub);
    const dealtAt = Date.now();
    return { puzzle: pub, sealed: await sealDeal(pub, dealt.priv, { [NO_CLOCK_MARK]: 1, __dealtAt: dealtAt }) };
  });

/** The board is up: the server's time, sealed for this deal (only ever used for "You took"). Records nothing. */
export const practiceNoClockStartFn = createServerFn({ method: "POST" })
  .inputValidator((input: { sealed: string }) => {
    const b = record(input);
    return { sealed: text(b["sealed"], SEALED_MAX, "sealed") };
  })
  .handler(async ({ data }) => ({ start: await (await sealing()).sealStart(data.sealed) }));

/**
 * Ends a no-clock round: solved, out of moves, or "Show answer". Answers whether it was solved, the time it took, the
 * game's own figure and the answer, and no score. Only a deal sealed with the no-clock mark is taken, and it is spent
 * (the deal-once fingerprint), so an answer that has been shown can't then be sent as a solve.
 */
export const practiceNoClockEndFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; sealed: string; answer: string; shown: boolean; extra?: SubmitExtra; start?: string }) => {
    const b = record(input);
    return compact({ puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, sealed: text(b["sealed"], SEALED_MAX, "sealed"), answer: text(b["answer"], ANSWER_MAX, "answer"), shown: bool(b["shown"], "shown"), extra: maybe(b["extra"], (x) => sizedRecord(x, EXTRA_MAX, "extra")) as SubmitExtra | undefined, start: optional(b["start"], (x) => text(x, SEALED_MAX, "start")) });
  })
  .handler(async ({ data }) => {
    const nowMs = Date.now();
    if (!(await practiceLimit("grade"))) throw new Error(PRACTICE_BUSY);
    if (!isPlayable(data.puzzle?.type)) throw new Error(PRACTICE_RETIRED);
    const { priv, pub, dealtAt, noClock } = await openDealOrThrow(data.sealed, data.puzzle);
    // A timed deal is never opened here: its answer comes only with its score.
    if (!noClock) throw new Error("That puzzle didn’t load. Try another.");
    if (!(await dealOnce(data.sealed, data.answer))) throw new Error(PRACTICE_GRADED);
    const startAt = (await (await sealing()).startAtFor(data.start, data.sealed)) ?? dealtAt ?? nowMs;
    const { noClockResult } = await import("./noClock.server");
    const result = noClockResult(mergePuzzle(pub, priv), data.answer, Math.max(0, nowMs - startAt), data.extra);
    await recordNoClockEvent(result, data.shown);
    return result;
  });

/** Analytics: a no-clock round's own event, so no count, average or round length of timed play ever moves. */
async function recordNoClockEvent(result: { puzzle: PuzzleData; solved: boolean; tookMs: number }, shown: boolean): Promise<void> {
  try {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return;
    const { recordEvents } = await import("@/lib/data/events.server");
    const { callerUserId } = await import("./betaRecord.server");
    const admin = await (await import("@/lib/data/db.server")).adminDb();
    recordEvents({
      event: "no_clock_played",
      playerId: () => callerUserId(admin),
      game: result.puzzle.type,
      mode: "practice",
      completed: result.solved && !shown,
      durationMs: result.tookMs,
      props: { shown, level: levelOrNormal((result.puzzle as unknown as Loose)["level"]) },
    });
  } catch {
    /* analytics never fails a practice call */
  }
}

async function demoKeyOk(key: unknown): Promise<boolean> {
  const expected = process.env["INTRO_DEMO_KEY"];
  if (!expected || typeof key !== "string" || !key) return false;
  const { createHash, timingSafeEqual } = await import("crypto");
  const a = createHash("sha256").update(key).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * Demo saves in a production build are taken only when the server sets INTRO_DEMO_SAVES=1 (demoSaves.server.ts),
 * whatever the client's `dev` flag says, and tries at the key are limited per network address.
 */
async function demoSavesAllowed(): Promise<boolean> {
  const { demoSavesOpen } = await import("./demoSaves.server");
  return demoSavesOpen(import.meta.env.PROD, process.env["INTRO_DEMO_SAVES"]);
}
const DEMO_SAVES_CLOSED = "Demo saving is only available in dev practice.";

/** Whether the ?key= on the URL is the private intro-demo key. */
export const checkDemoKeyFn = createServerFn({ method: "POST" })
  .inputValidator((input: { key: string }) => {
    const b = record(input);
    return { key: text(b["key"], KEY_MAX, "key") };
  })
  .handler(async ({ data }) => {
    const { IP_DEMO_KEY_LIMIT, withinIpRateLimit } = await import("./rateLimit.server");
    if (!(await withinIpRateLimit(IP_DEMO_KEY_LIMIT))) return { ok: false };
    return { ok: await demoKeyOk(data.key) };
  });

/**
 * Dev-only save (?dev=1&key=… practice reveal). Requires the private
 * INTRO_DEMO_KEY. The run must belong to a puzzle this server issued (the
 * sealed practice half), and only the public half is kept.
 */
export const saveIntroDemoFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; sealed: string; answer: string; dev: boolean; key: string }) => {
    const b = record(input);
    return { puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, sealed: text(b["sealed"], SEALED_MAX, "sealed"), answer: text(b["answer"], ANSWER_MAX, "answer"), dev: bool(b["dev"], "dev"), key: text(b["key"], KEY_MAX, "key") };
  })
  .handler(async ({ data }) => {
    if (data.dev !== true || !(await demoSavesAllowed())) throw new Error(DEMO_SAVES_CLOSED);
    if (!(await demoKeyOk(data.key))) throw new Error("Forbidden");
    const { ARCADE_REVEAL_RENDERERS } = await import("@/lib/arcade/revealRenderers");
    const { DEMO_LENGTH_TICKS, DEMO_MAX_CHARS, DEMO_START_TICK, runSeed } = await import(
      "@/lib/arcade/introDemo"
    );
    const type = String(data.puzzle?.type ?? "");
    if (!ARCADE_REVEAL_RENDERERS[type]) throw new Error("Only engine games have intro demos.");
    const run = String(data.answer ?? "");
    if (!run || run.length > DEMO_MAX_CHARS) throw new Error("Run log is empty or too long.");
    const opened = await openDealOrThrow(data.sealed, data.puzzle);
    refuseNoClock(opened);
    const { pub } = opened;
    await refuseOverStaged(type);
    const { adminDb } = await import("@/lib/data/db.server");
    const { upsertIntroDemo } = await import("@/lib/data/practice.server");
    const { error } = await upsertIntroDemo(await adminDb(), {
      game_type: type,
      seed: runSeed(run),
      puzzle: pub,
      input_log: { run, ...(type === "orbit" ? { orbitBeltPeriodTicks: ORBIT_BELT_PERIOD_TICKS, orbitBeltRevision: ORBIT_BELT_REVISION } : {}) },
      start_tick: DEMO_START_TICK,
      length_ticks: DEMO_LENGTH_TICKS,
      recorded_at: new Date().toISOString(),
    });
    if (error) throw new Error("Could not save the demo.");
    return { ok: true };
  });

/**
 * A saved staged demo that still plays is never replaced by a one-take demo: the older save scripts run from the same
 * places as the staged one, so running them all in any order leaves the staged demos in place.
 */
async function refuseOverStaged(type: string): Promise<void> {
  const [{ adminDb }, { readIntroDemo }, { isStagedDemo, stagedDemoPlays }] = await Promise.all([import("@/lib/data/db.server"), import("@/lib/data/practice.server"), import("@/lib/demo/staged")]);
  const { data: row } = await readIntroDemo(await adminDb(), type);
  if (row && isStagedDemo(row.input_log) && stagedDemoPlays(type, row.puzzle)) throw new Error("A staged demo is saved for this game and still plays.");
}

/**
 * Dev-only save of a puzzle intro demo: the touches from a practice run on the
 * fixed intro example. Same private key as the engine demos; the sealed half
 * must carry the intro-example tag, so only fixed examples can be saved.
 */
export const savePuzzleDemoFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; sealed: string; log: unknown; dev: boolean; key: string }) => {
    const b = record(input);
    return { puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, sealed: text(b["sealed"], SEALED_MAX, "sealed"), log: sizedRecord(b["log"], ANSWER_MAX, "log"), dev: bool(b["dev"], "dev"), key: text(b["key"], KEY_MAX, "key") };
  })
  .handler(async ({ data }) => {
    if (data.dev !== true || !(await demoSavesAllowed())) throw new Error(DEMO_SAVES_CLOSED);
    if (!(await demoKeyOk(data.key))) throw new Error("Forbidden");
    const { ARCADE_REVEAL_RENDERERS } = await import("@/lib/arcade/revealRenderers");
    const { INTRO_EXAMPLE_ID, PUZZLE_DEMO_MAX_CHARS, isPuzzleDemoLog } = await import("./puzzleDemo");
    const type = validType(String(data.puzzle?.type ?? ""));
    if (ARCADE_REVEAL_RENDERERS[type]) throw new Error("Engine games use the run-log demo.");
    if (!isPuzzleDemoLog(data.log)) throw new Error("No recorded actions.");
    const text = JSON.stringify(data.log);
    if (text.length > PUZZLE_DEMO_MAX_CHARS) throw new Error("Demo is too long.");
    const { pub, example } = await openDealOrThrow(data.sealed, data.puzzle);
    if (example !== INTRO_EXAMPLE_ID) throw new Error("Only the fixed intro example can be saved.");
    const log = JSON.parse(text) as { actions: { t: number }[] };
    const lengthMs = Math.max(0, ...log.actions.map((a) => Number(a.t) || 0));
    await refuseOverStaged(type);
    const { adminDb } = await import("@/lib/data/db.server");
    const { upsertIntroDemo } = await import("@/lib/data/practice.server");
    const { error } = await upsertIntroDemo(await adminDb(), {
      game_type: type,
      seed: 0,
      puzzle: pub,
      input_log: log,
      start_tick: 0,
      length_ticks: Math.round(lengthMs),
      example_id: INTRO_EXAMPLE_ID,
      recorded_at: new Date().toISOString(),
    });
    if (error) throw new Error("Could not save the demo.");
    return { ok: true };
  });

/**
 * Dev-only save of a staged intro demo (24 Dec 2026, src/lib/demo/staged.ts), for every game: the clips recorded on the
 * fixed intro example (scripts/staged-demos-save.ts sends them). Same private key and same example tag as the two above; it
 * is refused unless the intro would play it (today's stamps, on Normal).
 */
export const saveStagedDemoFn = createServerFn({ method: "POST" })
  .inputValidator((input: { puzzle: PuzzleData; sealed: string; log: unknown; dev: boolean; key: string }) => {
    const b = record(input);
    return { puzzle: sizedRecord(b["puzzle"], PUZZLE_MAX, "puzzle") as unknown as PuzzleData, sealed: text(b["sealed"], SEALED_MAX, "sealed"), log: sizedRecord(b["log"], ANSWER_MAX, "log"), dev: bool(b["dev"], "dev"), key: text(b["key"], KEY_MAX, "key") };
  })
  .handler(async ({ data }) => {
    if (data.dev !== true || !(await demoSavesAllowed())) throw new Error(DEMO_SAVES_CLOSED);
    if (!(await demoKeyOk(data.key))) throw new Error("Forbidden");
    const [{ INTRO_EXAMPLE_ID, PUZZLE_DEMO_MAX_CHARS }, { isStagedDemo, stagedDemoPlays, stagedMs }] = await Promise.all([import("./puzzleDemo"), import("@/lib/demo/staged")]);
    const type = validType(String(data.puzzle?.type ?? ""));
    if (!isStagedDemo(data.log)) throw new Error("No recorded clips.");
    if (JSON.stringify(data.log).length > PUZZLE_DEMO_MAX_CHARS) throw new Error("Demo is too long.");
    const { pub, example } = await openDealOrThrow(data.sealed, data.puzzle);
    if (example !== INTRO_EXAMPLE_ID) throw new Error("Only the fixed intro example can be saved.");
    if (!stagedDemoPlays(type, pub)) throw new Error("Its stamps are not the ones this game deals today.");
    const { adminDb } = await import("@/lib/data/db.server");
    const { upsertIntroDemo } = await import("@/lib/data/practice.server");
    const { error } = await upsertIntroDemo(await adminDb(), {
      game_type: type,
      seed: 0,
      puzzle: pub,
      input_log: data.log,
      start_tick: 0,
      length_ticks: Math.round(stagedMs(data.log)),
      example_id: INTRO_EXAMPLE_ID,
      recorded_at: new Date().toISOString(),
    });
    if (error) throw new Error("Could not save the demo.");
    return { ok: true };
  });
