/**
 * What a live check gives away, held to what the round allows (security fixes, 26 Dec 2026; audit finding 7).
 *
 * The check (moves.server.ts) replays whatever list it is sent, so many different lists could learn the answer and a
 * clean list be sent for the grade. The server now keeps what it has answered for each seat's round:
 *  - Codebreaker: the tries it has marked. No more different tries than the board has rows.
 *  - Safe Cracker's slips: the slips it has opened (an extra key costs points, so none is refused).
 *  - The instant bomb: the first list that set it off. Nothing is live after that.
 * The grade reads the same record: tries, keys or a blast missing from the answer are put back in. An honest list only
 * ever grows, so it is answered and graded exactly as before; a page refreshed mid-round goes on with what is left.
 */
import { putAskedMoves, readAskedMoves } from "@/lib/data/askedMoves.server";
import type { Db } from "@/lib/data/db.server";

import { checkBombPlan, decodeBombActions, decodeBombConstraints } from "./bomb";
import { decodeCodebreakerLog, encodeCodebreakerLog, replayCodebreaker, type CodebreakerTry } from "./codebreaker";
import { dbError, isMissingRelation } from "./dbError";
import { slipsOpened } from "./logicDec22/safeRules";
import type { MovesView } from "./moves";
import { checkPuzzleMoves } from "./moves.server";
import type { PuzzleData } from "./types";

/** Whether a puzzle's live check gives away something the round charges for. */
export function asksCount(p: PuzzleData): boolean {
  return p.type === "codebreaker" || (p.type === "safe" && !!p.safeRev) || (p.type === "bomb" && !!p.bombInstant);
}

const LAST = Number.MAX_SAFE_INTEGER;
const pegs = (x: CodebreakerTry) => x.pegs.join("");
const triesOf = (p: Extract<PuzzleData, { type: "codebreaker" }>, log: string) => (log ? decodeCodebreakerLog(log, p, LAST).tries : []);
const slipLetters = (opened: readonly number[]) => opened.map((i) => String.fromCharCode(97 + i)).join("");
const bombLive = (p: Extract<PuzzleData, { type: "bomb" }>, moves: string) => {
  const actions = decodeBombActions(moves);
  return checkBombPlan(decodeBombActions(p.required ?? p.sequence ?? ""), decodeBombConstraints(p.constraints ?? ""), actions).correctPrefix === actions.length;
};

/**
 * One check: the record after it (`log`), the list to answer (`answer`), and `spent` when the list asks for more than
 * the round has left. Pure.
 */
export function askMoves(p: PuzzleData, stored: string, moves: string): { log: string; answer: string; spent: boolean } {
  if (p.type === "codebreaker") {
    const asked = triesOf(p, stored);
    const log = [...asked];
    const answer: CodebreakerTry[] = [];
    let spent = false;
    const cracked = () => replayCodebreaker(p.code ?? [], log, p.tries).cracked;
    for (const x of triesOf(p, moves)) {
      if (!log.some((y) => pegs(y) === pegs(x))) {
        if (log.length >= p.tries || cracked()) {
          spent = true;
          break;
        }
        log.push(x);
      }
      answer.push(x);
    }
    return { log: log.length ? encodeCodebreakerLog(log) : "", answer: encodeCodebreakerLog(answer), spent };
  }
  if (p.type === "safe") return { log: slipLetters(slipsOpened(p, stored + moves.split("|")[0]!)), answer: moves, spent: false };
  if (p.type === "bomb") {
    if (stored) return { log: stored, answer: stored, spent: false };
    return { log: bombLive(p, moves) ? "" : moves.slice(0, 200), answer: moves, spent: false };
  }
  return { log: stored, answer: moves, spent: false };
}

/** The answer the grade reads: what was sent, with anything asked and left out put back in. Pure. */
export function gradedMoves(p: PuzzleData, stored: string, answer: string): string {
  if (!stored) return answer;
  if (p.type === "codebreaker") {
    const sent = triesOf(p, answer);
    const left = triesOf(p, stored).filter((x) => !sent.some((y) => pegs(y) === pegs(x)));
    return left.length ? encodeCodebreakerLog([...left, ...sent]) : answer;
  }
  if (p.type === "safe") {
    const sent = slipsOpened(p, answer);
    const left = slipsOpened(p, stored).filter((i) => !sent.includes(i));
    return left.length ? slipLetters(left) + answer : answer;
  }
  if (p.type === "bomb") return stored;
  return answer;
}

/** Where a round's record is kept: a room seat's round, an async attempt's round, or one sealed practice deal. */
export const askedKey = {
  room: (roomId: string, game: number, round: number, slot: number) => `r:${roomId}:${game}:${round}:${slot}`,
  async: (attemptId: string, round: number) => `a:${attemptId}:${round}`,
  practice: (dealKey: string) => `p:${dealKey}`,
};

/**
 * The live check through the record. A failed read or write is an error (the phone asks again), never an unrecorded
 * answer; a database without the table yet answers as before.
 */
export async function checkAskedMoves(client: Db, key: string, puzzle: PuzzleData, moves: string, elapsedMs: number | null, opts: { practice?: boolean } = {}): Promise<MovesView | null> {
  if (!asksCount(puzzle)) return checkPuzzleMoves(puzzle, moves, elapsedMs, opts);
  const read = await readAskedMoves(client, key);
  if (read.error) {
    if (isMissingRelation(read.error)) return checkPuzzleMoves(puzzle, moves, opts);
    throw dbError(read.error, "asked moves");
  }
  let stored = read.data;
  for (let go = 0; go < 4; go++) {
    const { log, answer, spent } = askMoves(puzzle, stored, moves);
    if (log !== stored) {
      const put = await putAskedMoves(client, key, stored, log);
      if (put.error) throw dbError(put.error, "asked moves");
      if (put.data !== log) {
        // Another check of this round got in first: read again from what it stored.
        stored = put.data ?? "";
        continue;
      }
    }
    const view = await checkPuzzleMoves(puzzle, answer, opts);
    return spent && view?.type === "codebreaker" && !view.cracked ? { ...view, out: true } : view;
  }
  throw dbError({ message: `asked moves: ${key} kept changing` }, "asked moves");
}

/** The answer to grade for a round (gradedMoves), read before it is graded. A failed read is an error: the phone sends it again. */
export async function gradedAnswerFor(client: Db, key: string, puzzle: PuzzleData, answer: string): Promise<string> {
  if (!asksCount(puzzle)) return answer;
  const { data, error } = await readAskedMoves(client, key);
  if (error && !isMissingRelation(error)) throw dbError(error, "asked moves");
  return gradedMoves(puzzle, error ? "" : data, answer);
}
