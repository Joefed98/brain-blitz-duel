/**
 * Don't Break the Chain. Follow the current row, including its direction.
 * Revision 5 introduced board recovery. In revision 6 a deliberate drag
 * submits two ordinary timed taps, one at either end. Both go through the
 * same replay on the stage and the server, with no special scoring path.
 */

import { finishParts, partialParts, scoreRev1 } from "./puzzleScoreRev";
import { speedBonusCurve } from "./speedPar";
import {
  CHAIN_BLOCK,
  CHAIN_CYCLE,
  CHAIN_CYCLE_REV,
  CHAIN_LENGTH,
  CHAIN_REVERSE_AT,
  CHAIN_REVERSE_LINKS,
  CHAIN_LINK_POINTS,
  CHAIN_FINISH_BONUS,
  CHAIN_RULES_VERSION,
  CHAIN_FASTER_AT,
  CHAIN_MOMENTUM_MS,
  CHAIN_TIME_MS,
  type ChainBreak,
  type ChainPuzzleData,
  type ChainRuleItem,
} from "./types";

/** What the next tap has to be, after `links` correct taps. */
export function chainRequired(cycle: ChainRuleItem[], links: number): ChainRuleItem | undefined {
  return cycle[links % CHAIN_CYCLE];
}

/** Stored per-board rule, with the original rule retained for older rounds. */
export function chainCycleAt(puzzle: ChainPuzzleData, links: number): ChainRuleItem[] {
  return puzzle.cycles?.[chainBoardIndex(links, puzzle)] ?? puzzle.cycle;
}

/**
 * Links per board: a D3 level deal's own (`chainLevel.block`, a new board every cycle: 4 on Easy, 6 on Hard, 7 on
 * Expert), else five (every older round and Normal).
 */
export function chainBlockOf(puzzle: ChainPuzzleData | null | undefined): number {
  const own = (puzzle?.chainLevel as { block?: unknown } | undefined)?.block;
  return typeof own === "number" && Number.isInteger(own) && own >= 2 && own <= 8 ? own : CHAIN_BLOCK;
}

/** Wrong taps a D3 level deal forgives (`chainLevel.spare`, Easy's spare link); absent = none (the chain breaks). */
export function chainSpareOf(puzzle: ChainPuzzleData | null | undefined): number {
  const own = (puzzle?.chainLevel as { spare?: unknown } | undefined)?.spare;
  return typeof own === "number" && Number.isInteger(own) && own > 0 && own <= 3 ? own : 0;
}

/** Each new board starts its new cycle at the first symbol. */
export function chainRuleStep(puzzle: ChainPuzzleData, links: number): number {
  return puzzle.cycles ? links % chainBlockOf(puzzle) : links;
}

/** chainCycleRev 1: five-symbol cycles, reversed on the board from CHAIN_REVERSE_AT. */
export function chainLongCycles(puzzle: ChainPuzzleData | undefined): boolean {
  return puzzle?.chainCycleRev === CHAIN_CYCLE_REV;
}

/** chainCycleRev 1: this link (0-based, the links already made) is on the reversed board. */
export function chainReversedAt(puzzle: ChainPuzzleData | undefined, links: number): boolean {
  if (!chainLongCycles(puzzle)) return false;
  // The levels (the Speed overhaul): the level's own reversed runs, 1-based and inclusive; 0-based `links` + 1 is the link.
  if (puzzle?.chainLevel) return puzzle.chainLevel.reverse.some(([from, to]) => links + 1 >= from && links + 1 <= to);
  return links >= CHAIN_REVERSE_AT && links < CHAIN_REVERSE_AT + CHAIN_REVERSE_LINKS;
}

/** The links made (0-based) at which a reversed run starts: today's link 20, or each of a level's runs. */
export function chainReverseStarts(puzzle: ChainPuzzleData | undefined): number[] {
  if (!chainLongCycles(puzzle)) return [];
  if (puzzle?.chainLevel) return puzzle.chainLevel.reverse.map(([from]) => from - 1);
  return [CHAIN_REVERSE_AT];
}

/** A chain's clock: its level's own (`timeLimitMs`), else today's 45 s. */
export function chainTimeLimitMs(puzzle: ChainPuzzleData | undefined): number {
  return typeof puzzle?.timeLimitMs === "number" && puzzle.timeLimitMs > 0 ? puzzle.timeLimitMs : CHAIN_TIME_MS;
}

/** The most links any chain holds (Expert's 50): the decoder keeps one tap past it. */
export const CHAIN_MAX_LINKS = 60;

/** Which preview item the next tap needs: its index in the board's cycle. */
export function chainCycleIndex(puzzle: ChainPuzzleData, links: number): number {
  if (!chainLongCycles(puzzle)) return chainRuleStep(puzzle, links) % CHAIN_CYCLE;
  const cycle = chainCycleAt(puzzle, links);
  const step = chainRuleStep(puzzle, links) % cycle.length;
  return chainReversedAt(puzzle, links) ? cycle.length - 1 - step : step;
}

export function chainRequiredAt(puzzle: ChainPuzzleData, links: number): ChainRuleItem | undefined {
  if (chainLongCycles(puzzle)) return chainCycleAt(puzzle, links)[chainCycleIndex(puzzle, links)];
  return chainRequired(chainCycleAt(puzzle, links), chainRuleStep(puzzle, links));
}

/** Resolve old rounds from their stored board count, never today's constants. */
export function chainRules(puzzle?: ChainPuzzleData) {
  const legacyLength = puzzle && puzzle.rulesVersion !== CHAIN_RULES_VERSION
    ? puzzle.boards.length * CHAIN_BLOCK : 0;
  if (legacyLength === 25 || legacyLength === 30) {
    return {
      length: legacyLength,
      points: legacyLength === 25 ? 6 : 5,
      bonus: 0,
      bands: [{ upTo: 10, ms: 3000 }, { upTo: 18, ms: 2500 }, { upTo: legacyLength, ms: 2000 }],
      fasterAt: [10, 18, 26] as readonly number[],
    };
  }
  // The levels (the Speed overhaul): the level's length and windows, stamped on the puzzle.
  if (puzzle?.chainLevel) {
    const bands = puzzle.chainLevel.bands;
    return { length: puzzle.chainLevel.links, points: CHAIN_LINK_POINTS, bonus: CHAIN_FINISH_BONUS,
      bands, fasterAt: bands.slice(0, -1).map((band) => band.upTo) as readonly number[] };
  }
  return { length: CHAIN_LENGTH, points: CHAIN_LINK_POINTS, bonus: CHAIN_FINISH_BONUS,
    bands: CHAIN_MOMENTUM_MS, fasterAt: CHAIN_FASTER_AT as readonly number[] };
}

/** Momentum window for the next 1-based link; the first tap is untimed. */
export function chainWindowMs(link: number, puzzle?: ChainPuzzleData): number {
  const bands = chainRules(puzzle).bands;
  for (const band of bands) if (link <= band.upTo) return band.ms;
  return bands.at(-1)?.ms ?? 2000;
}

/** The board shown after `links` correct taps. */
export function chainBoardIndex(links: number, puzzle?: ChainPuzzleData): number {
  const block = chainBlockOf(puzzle);
  return Math.min(Math.floor(links / block), Math.floor((chainRules(puzzle).length - 1) / block));
}

/**
 * chainCycleRev 1: unfinished credit by links made: 4 a link to 20 at five links,
 * then floor(20 + 59 × ((links − 5) ÷ 14)^0.95) to 79 at 19 links, then
 * floor(79 + 31 × ((links − 19) ÷ 20)^0.7) to 110 at 39, so the early links pay a
 * little and the curve flattens towards one short. Written out so phone and server
 * never depend on Math.pow rounding.
 */
export const CHAIN_CYCLE_REV_CREDIT: readonly number[] = [
  0, 4, 8, 12, 16, 20, 24, 29, 33, 37, 42, 46, 50, 54, 58, 62, 66, 70, 74, 79,
  82, 85, 87, 89, 90, 92, 93, 95, 96, 98, 99, 100, 101, 103, 104, 105, 106, 107, 108, 110,
];

/** Shared server-scoring rule, with the original rule for stored rounds. */
export function chainScore(links: number, msRemaining = 0, puzzle?: ChainPuzzleData): number {
  const rules = chainRules(puzzle);
  const count = Math.max(0, Math.min(rules.length, Math.floor(links)));
  if (scoreRev1()) {
    // Rev 1: all links = 120 + PAR(30); otherwise 110 × links ÷ (links − 1) of the chain, so one short is 110.
    if (count === rules.length) return finishParts(speedBonusCurve(30, msRemaining, CHAIN_TIME_MS));
    // chainCycleRev 1: the same 110 one short, on a concave curve, so a chain that
    // breaks at the reversed board (link 20) keeps most of its credit.
    if (chainLongCycles(puzzle)) return partialParts(CHAIN_CYCLE_REV_CREDIT[count] ?? 110);
    return partialParts(Math.floor((110 * count) / Math.max(1, rules.length - 1)));
  }
  const bonus = count === rules.length
    ? speedBonusCurve(rules.bonus, msRemaining, CHAIN_TIME_MS) : 0;
  return Math.min(150, Math.floor(rules.points * count) + bonus);
}

/**
 * Old recordings use the old timing bands (or, before chainCycleRev 1, three-symbol cycles) and must be recorded again;
 * since Depth to 200 (25 Oct 2026) a demo must also be on chainDepthRev 1, which shows the milestone pips.
 */
export function chainDemoCompatible(puzzle: ChainPuzzleData): boolean {
  return puzzle.rulesVersion === CHAIN_RULES_VERSION && puzzle.boards.length === CHAIN_LENGTH / CHAIN_BLOCK && chainLongCycles(puzzle) && (puzzle.chainDepthRev ?? 0) >= 1;
}

/** One tap: node index on the board showing at the time, ms since the round began. */
export interface ChainTap {
  node: number;
  t: number;
}

export interface ChainAnswer {
  taps: ChainTap[];
  /** The phone's stated reason; the server re-derives what it can. */
  reason: ChainBreak;
}

/**
 * The agreed gameplay (22 Dec 2026, `chainDepthRev 5`, docs/gameplay/games/chain.md): a break no longer ends the round.
 * A wrong charm or an expired window snaps the chain and restarts the current board from its first charm; the boards
 * already finished stay made, and the round clock keeps running. Trial values, in one place (the points are
 * standard/attention.ts CHAIN_AGREED).
 */
export const CHAIN_DEPTH_REV_RECOVER = 5;
/** After a break the snapped chain takes no taps for this long, so one failed tap is never two breaks. */
export const CHAIN_SNAP_MS = 340;
export const CHAIN_PAIRS_REV = 6;

export function chainPairs(puzzle: Pick<ChainPuzzleData, "chainDepthRev"> | null | undefined): boolean {
  return (puzzle?.chainDepthRev ?? 0) >= CHAIN_PAIRS_REV;
}

export function chainSnapMs(puzzle: ChainPuzzleData): number {
  return chainPairs(puzzle) ? CHAIN_SNAP_MS : 600;
}

/** Even a whole round of 340 ms restarts stays far under this. */
export const CHAIN_RECOVER_TAPS_MAX = 1_000;

export function chainRecovers(puzzle: Pick<ChainPuzzleData, "chainDepthRev"> | null | undefined): boolean {
  return (puzzle?.chainDepthRev ?? 0) >= CHAIN_DEPTH_REV_RECOVER;
}

const REASONS: ChainBreak[] = ["wrong", "momentum", "timer", "complete"];

/** "node@ms,node@ms|reason" */
export function encodeChainAnswer(answer: ChainAnswer): string {
  return `${answer.taps.map((tap) => `${tap.node}@${Math.round(tap.t)}`).join(",")}|${answer.reason}`;
}

export function decodeChainAnswer(raw: string, puzzle?: ChainPuzzleData | null): ChainAnswer {
  const cap = chainRecovers(puzzle) ? CHAIN_RECOVER_TAPS_MAX : CHAIN_MAX_LINKS + 1;
  const [list = "", reasonRaw = "timer"] = String(raw ?? "").split("|");
  const taps: ChainTap[] = [];
  for (const part of list.split(",")) {
    const [nodeRaw, timeRaw] = part.split("@");
    const node = Number.parseInt(nodeRaw ?? "", 10);
    const t = Number.parseInt(timeRaw ?? "", 10);
    if (!Number.isInteger(node) || !Number.isInteger(t) || node < 0 || t < 0) continue;
    taps.push({ node, t });
    // A tap past the longest chain is never needed (the replay stops at its last link); every older chain is 40 or less.
    if (taps.length >= cap) break;
  }
  const reason = REASONS.includes(reasonRaw as ChainBreak) ? (reasonRaw as ChainBreak) : "timer";
  return { taps, reason };
}

export interface ChainReplay {
  /** Correct links made before the chain ended. */
  links: number;
  /** D3's spare link: wrong taps forgiven so far (absent before any). */
  spared?: number;
  /** Why the chain ended (or "timer" while it is still live). */
  reason: ChainBreak;
  /** Node indices used on each board, in order. */
  used: number[][];
  /** Time (ms) of the last correct tap, or null before the first. */
  lastT: number | null;
  /** True once the chain is over (broken or complete). */
  over: boolean;
  /** chainDepthRev 5: the breaks and the recovery (absent on every older chain). */
  recover?: ChainRecovery;
}

/** One break: the link it came at (0-based, the links then made), the charm tapped (null: the window ran out). */
export interface ChainSnap {
  kind: "wrong" | "momentum";
  at: number;
  link: number;
  /** The links left standing: the start of that board. */
  backTo: number;
  node: number | null;
  /** The charms linked on that board when it broke, in order (the snapped line). */
  path: number[];
}

export interface ChainRecovery {
  snaps: ChainSnap[];
  wrong: number;
  lapses: number;
  /** The uninterrupted chain now, and the longest, across boards. */
  run: number;
  best: number;
  /** Taps before this round-clock ms do nothing (the chain is snapping); 0 = none. */
  lockedUntil: number;
  /** What each tap did, in log order. */
  outcomes: ("ok" | "wrong" | "ignored")[];
}

/**
 * chainDepthRev 5's walk up to round-clock `upTo` (the phone's live picture; the server walks to the round's end).
 *  - The next charm inside its window adds a link; the first tap of the round, and the first after a break, is untimed.
 *  - A window that runs out is one break, at the moment it ran out. A tap on any other charm is one break. Each break
 *    takes the links back to the start of the board on screen, and taps in the restart interval after it do nothing.
 *  - A charm already linked on this board does nothing when tapped again.
 */
function replayChainRecovering(puzzle: ChainPuzzleData, taps: readonly ChainTap[], upTo: number): ChainReplay {
  const limit = Math.min(upTo, chainTimeLimitMs(puzzle));
  const total = chainRules(puzzle).length;
  const block = chainBlockOf(puzzle);
  const r: ChainRecovery = { snaps: [], wrong: 0, lapses: 0, run: 0, best: 0, lockedUntil: 0, outcomes: [] };
  const replay: ChainReplay = { links: 0, reason: "timer", used: [], lastT: null, over: false, recover: r };
  const snap = (kind: ChainSnap["kind"], at: number, node: number | null) => {
    const backTo = Math.floor(replay.links / block) * block;
    r.snaps.push({ kind, at, link: replay.links, backTo, node, path: replay.used[chainBoardIndex(replay.links, puzzle)] ?? [] });
    if (kind === "wrong") r.wrong++;
    else r.lapses++;
    r.run = 0;
    r.lockedUntil = at + chainSnapMs(puzzle);
    replay.used[chainBoardIndex(replay.links, puzzle)] = [];
    replay.links = backTo;
    replay.lastT = null;
  };
  /** The live window's end, when it has run out by `t` (the last ms of a window still counts). */
  const lapse = (t: number) => {
    if (replay.over || replay.lastT === null) return;
    const ends = replay.lastT + chainWindowMs(replay.links + 1, puzzle);
    if (t > ends) snap("momentum", ends, null);
  };
  let previousT = -1;
  for (const tap of taps) {
    if (replay.over || tap.t < previousT || tap.t > limit) break;
    previousT = tap.t;
    lapse(tap.t);
    const board = chainBoardIndex(replay.links, puzzle);
    if (tap.t < r.lockedUntil || replay.used[board]?.includes(tap.node)) {
      r.outcomes.push("ignored");
      continue;
    }
    const node = puzzle.boards[board]?.[tap.node];
    const need = chainRequiredAt(puzzle, replay.links);
    if (!node || !need || node.shape !== need.shape || node.colour !== need.colour) {
      r.outcomes.push("wrong");
      snap("wrong", tap.t, tap.node);
      continue;
    }
    r.outcomes.push("ok");
    (replay.used[board] ??= []).push(tap.node);
    replay.links += 1;
    replay.lastT = tap.t;
    r.best = Math.max(r.best, ++r.run);
    if (replay.links >= total) {
      replay.reason = "complete";
      replay.over = true;
    }
  }
  lapse(limit);
  return replay;
}

/** Validates one tap against a live replay; does not mutate. */
export function chainTapVerdict(
  puzzle: ChainPuzzleData,
  replay: ChainReplay,
  tap: ChainTap,
): "ok" | "wrong" | "momentum" | "spare" {
  if (replay.lastT !== null && tap.t - replay.lastT > chainWindowMs(replay.links + 1, puzzle)) {
    return "momentum";
  }
  const board = chainBoardIndex(replay.links, puzzle);
  const node = puzzle.boards[board]?.[tap.node];
  const need = chainRequiredAt(puzzle, replay.links);
  // D3's spare link (chainSpareOf): a wrong tap while a spare is left is forgiven; the chain goes on.
  const wrong = (): "wrong" | "spare" => ((replay.spared ?? 0) < chainSpareOf(puzzle) ? "spare" : "wrong");
  if (!node || !need) return wrong();
  if (replay.used[board]?.includes(tap.node)) return wrong();
  return node.shape === need.shape && node.colour === need.colour ? "ok" : wrong();
}

/** The one place a timed tap list becomes a chain — used on the phone and the server. */
export function replayChain(puzzle: ChainPuzzleData, answer: ChainAnswer, upTo = Number.POSITIVE_INFINITY): ChainReplay {
  if (chainRecovers(puzzle)) return replayChainRecovering(puzzle, answer.taps, upTo);
  const replay: ChainReplay = { links: 0, reason: "timer", used: [], lastT: null, over: false };
  let previousT = -1;
  for (const tap of answer.taps) {
    if (replay.over) break;
    // Times must run forwards and stay inside the round.
    if (tap.t < previousT || tap.t > chainTimeLimitMs(puzzle)) break;
    previousT = tap.t;
    const verdict = chainTapVerdict(puzzle, replay, tap);
    if (verdict === "spare") {
      replay.spared = (replay.spared ?? 0) + 1;
      continue;
    }
    if (verdict !== "ok") {
      replay.reason = verdict;
      replay.over = true;
      break;
    }
    const board = chainBoardIndex(replay.links, puzzle);
    (replay.used[board] ??= []).push(tap.node);
    replay.links += 1;
    replay.lastT = tap.t;
    if (replay.links >= chainRules(puzzle).length) {
      replay.reason = "complete";
      replay.over = true;
    }
  }
  // A lapse after the last tap leaves no tap to prove it; trust only a momentum claim.
  if (!replay.over && answer.reason === "momentum" && replay.links > 0) {
    replay.reason = "momentum";
    replay.over = true;
  }
  return replay;
}

/**
 * Which momentum band the next link is in (0 = the first window), for the link after `links` made (speed review
 * fixes, 15 Nov 2026; display only): the ring's tier and the FASTER banner follow the windows the replay uses.
 */
export function chainWindowTier(links: number, puzzle?: ChainPuzzleData): number {
  const bands = chainRules(puzzle).bands;
  const link = links + 1;
  const index = bands.findIndex((band) => link <= band.upTo);
  return index === -1 ? Math.max(0, bands.length - 1) : index;
}

/** True when the link after `made` has a shorter window than the one just made: the FASTER banner's moment. */
export function chainWindowShrinksAfter(made: number, puzzle?: ChainPuzzleData): boolean {
  return made >= 1 && chainWindowMs(made + 1, puzzle) < chainWindowMs(made, puzzle);
}
