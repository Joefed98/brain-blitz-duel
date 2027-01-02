/**
 * Bomb Defusal `bombVersion 4` (docs/gameplay/games/bomb.md): some cuts change the panel (move the switch, turn another
 * wire a new colour) and some actions need the panel a certain way when they are done, so the order has to be worked out
 * against a changing panel. Every change is on a card before play and shows on the case the moment it happens.
 *
 * Nothing here is secret: the clues, the changes and the panel are public, so the phone reads an attempt against the
 * clues by itself and the server replays the same log (`replayBombPlay`). The answer is every attempt in order, each
 * committed one closed by "!", then the steps entered since: `w3,bA,w1!bA,w3,w1!w2`.
 *   - Defuse commits the steps. The first clue they break ends the attempt: one failure, the panel goes back to its
 *     start, the clock runs on and the case is held for `restoreMs`.
 *   - `checks` (Expert): each step commits as it is made, so the step that breaks a clue ends the attempt at once.
 *   - Reset or rearranging uncommitted steps costs nothing and is not in the log.
 * Shared by phone and server, pure.
 */
import { roomFor } from "../longRound";
import { levelPace2Live } from "../levelPace";
import type { Level } from "@/lib/levels/levels";
import { isCut, type BombAction, type BombSwitch, type WireColour } from "../bomb";
import { parseBombClue, type BombClue } from "../bombClues";
import { puzzleScoreList } from "../scoreList";
import type { BombPuzzleData } from "../types";

export const BOMB_VERSION_PLAY = 4;

/** What a stored round is played and graded on. */
export interface BombPlayRules {
  /** Speed is full when defused within this many seconds. */
  fullByS: number;
  /** How long the case is held after a failed attempt while the panel goes back. */
  restoreMs: number;
  /** Expert: each step is checked as it is made. */
  checks?: 1;
}

export interface BombPlayLevel {
  wires: number;
  steps: number;
  /** Cuts that move the switch / turn another wire a new colour. */
  switchMoves: number;
  wireTurns: number;
  /** Actions that need the switch / a wire's colour a certain way. */
  switchNeeds: number;
  wireNeeds: number;
  /** Easy: the action that needs the panel a certain way is the step right beside the cut that changes it. */
  adjacent: boolean;
  /** Hard: one action fits only between the two changes. */
  between: boolean;
  /** The card's size without the changes themselves; every clue is needed. */
  clues: readonly [number, number];
  checks: boolean;
  timeLimitMs: number;
  fullByS: number;
}

/** Trial, all of it: the page's levels, with the needs, card sizes and full-speed times set here. */
export const BOMB_PLAY_LEVELS: Readonly<Record<Level, BombPlayLevel>> = {
  easy: { wires: 5, steps: 4, switchMoves: 1, wireTurns: 0, switchNeeds: 1, wireNeeds: 0, adjacent: true, between: false, clues: [3, 4], checks: false, timeLimitMs: 90_000, fullByS: 25 },
  normal: { wires: 7, steps: 6, switchMoves: 1, wireTurns: 0, switchNeeds: 1, wireNeeds: 0, adjacent: false, between: false, clues: [5, 7], checks: false, timeLimitMs: 75_000, fullByS: 30 },
  hard: { wires: 7, steps: 6, switchMoves: 2, wireTurns: 0, switchNeeds: 2, wireNeeds: 0, adjacent: false, between: true, clues: [5, 7], checks: false, timeLimitMs: 72_000, fullByS: 32 },
  expert: { wires: 7, steps: 6, switchMoves: 1, wireTurns: 1, switchNeeds: 1, wireNeeds: 1, adjacent: false, between: false, clues: [5, 7], checks: true, timeLimitMs: 64_000, fullByS: 32 },
};

/** The second lap of the level pace (paceRev 2, 2 Jan 2027): Easy is three steps on a shorter card, so a newcomer finishes. */
export const BOMB_PACE2_LEVELS: Readonly<Record<Level, BombPlayLevel>> = { ...BOMB_PLAY_LEVELS, easy: { ...BOMB_PLAY_LEVELS.easy, steps: 3, clues: [2, 3] } };
/** The levels dealt now. */
export const bombPlayLevels = (): Readonly<Record<Level, BombPlayLevel>> => (levelPace2Live() ? BOMB_PACE2_LEVELS : BOMB_PLAY_LEVELS);

/** Trial: long enough that trying orders blind runs out of clock (attention-play-check plays that out). */
export const BOMB_RESTORE_MS = 3_000;

/** The server's grace on those holds, for a clock read a moment early. */
export const BOMB_RESTORE_SLACK_MS = 500;

export const BOMB_PLAY_STD = {
  speed: 30,
  accuracy: 20,
  /** Off the accuracy points for each failed attempt. */
  perFail: 5,
  /** Unfinished: this many points times (best right start − failed attempts) ÷ steps. */
  share: 130,
} as const;

/** The stored rules of a bombVersion 4 round, or null for every older one. */
export function bombPlay(p: unknown): BombPlayRules | null {
  const s = p as Partial<BombPuzzleData> | null | undefined;
  return s && s.type === "bomb" && (s.bombVersion ?? 1) >= BOMB_VERSION_PLAY && s.play ? s.play : null;
}

/* ------------------------------------------------------------------ the panel and the clues */

export interface BombPanel {
  wires: WireColour[];
  switchPosition: BombSwitch;
}

/** The panel after an action: a cut's own changes, as its cards say. */
export function bombPanelAfter(panel: BombPanel, clues: readonly BombClue[], action: BombAction): BombPanel {
  let next = panel;
  for (const c of clues) {
    if (c.kind === "move" && c.a === action) next = { ...next, switchPosition: c.to };
    if (c.kind === "turn" && c.a === action) next = { ...next, wires: next.wires.map((w, i) => (i === c.wire ? c.to : w)) };
  }
  return next;
}

export function bombPanelOf(puzzle: Pick<BombPuzzleData, "wires" | "switchPosition">, clues: readonly BombClue[], actions: readonly BombAction[]): BombPanel {
  return actions.reduce((panel, a) => bombPanelAfter(panel, clues, a), { wires: puzzle.wires, switchPosition: puzzle.switchPosition } as BombPanel);
}

/** Whether step `at` of `seq` (made on `panel`) breaks the clue there and then. */
function breaksAt(clue: BombClue, seq: readonly BombAction[], at: number, panel: BombPanel, wires: readonly WireColour[]): boolean {
  const a = seq[at]!;
  switch (clue.kind) {
    case "step":
      return (at === clue.n - 1) !== (a === clue.a);
    case "before":
      return a === clue.b && !seq.slice(0, at).includes(clue.a);
    case "next":
      return (a === clue.b) !== (at > 0 && seq[at - 1] === clue.a);
    case "no":
      return a === clue.a;
    case "none":
      return isCut(a) && wires[Number(a.slice(1))] === clue.colour;
    case "cuts":
      return isCut(a) && seq.slice(0, at + 1).filter(isCut).length > clue.n;
    case "whenSwitch":
      return a === clue.a && panel.switchPosition !== clue.at;
    case "whenWire":
      return a === clue.a && panel.wires[clue.wire] !== clue.is;
    default:
      return false;
  }
}

/** Whether a whole attempt leaves the clue undone. */
function unmet(clue: BombClue, seq: readonly BombAction[], wires: readonly WireColour[]): boolean {
  switch (clue.kind) {
    case "step":
      return seq[clue.n - 1] !== clue.a;
    case "before":
    case "next":
      return !seq.includes(clue.a) || !seq.includes(clue.b);
    case "every":
      return wires.some((w, i) => w === clue.colour && !seq.includes(`w${i}`));
    case "both":
      return !seq.includes("bA") || !seq.includes("bB");
    case "cuts":
      return seq.filter(isCut).length !== clue.n;
    case "whenSwitch":
    case "whenWire":
      return !seq.includes(clue.a);
    default:
      return false;
  }
}

export interface BombBreak {
  /** The step (from 0) that broke it; the attempt's length when the steps ended with it undone. */
  step: number;
  /** The first broken clue's place on the card (-1: every clue holds but the steps are the wrong number). */
  rule: number;
}

/**
 * The first clue an attempt breaks, or null when it defuses. `whole`: the attempt was sent with Defuse, so clues left
 * undone and a wrong number of steps count too; without it only the steps made so far are read (Expert's own check).
 */
export function bombFirstBreak(puzzle: Pick<BombPuzzleData, "wires" | "switchPosition" | "stepCount">, clues: readonly BombClue[], seq: readonly BombAction[], whole = true): BombBreak | null {
  let panel: BombPanel = { wires: puzzle.wires, switchPosition: puzzle.switchPosition };
  for (let at = 0; at < seq.length; at++) {
    if (at >= puzzle.stepCount || seq.indexOf(seq[at]!) !== at) return { step: at, rule: -1 };
    const rule = clues.findIndex((c) => breaksAt(c, seq, at, panel, puzzle.wires));
    if (rule >= 0) return { step: at, rule };
    panel = bombPanelAfter(panel, clues, seq[at]!);
  }
  if (!whole) return null;
  const rule = clues.findIndex((c) => unmet(c, seq, puzzle.wires));
  if (rule >= 0) return { step: seq.length, rule };
  return seq.length === puzzle.stepCount ? null : { step: seq.length, rule: -1 };
}

/** The puzzle's clues in card order; null when one doesn't parse. */
export function bombPlayClues(puzzle: Pick<BombPuzzleData, "rules">): BombClue[] | null {
  const out = puzzle.rules.map((r) => parseBombClue(r.id));
  return out.every((c) => c !== null) ? (out as BombClue[]) : null;
}

/** Every order of `steps` actions that breaks no clue, up to `limit`: the proof's search, cut at each broken step. */
export function bombSolutions(puzzle: Pick<BombPuzzleData, "wires" | "switchPosition" | "stepCount">, clues: readonly BombClue[], limit = 2): BombAction[][] {
  const actions = [...puzzle.wires.map((_, i) => `w${i}`), "bA", "bB"];
  const found: BombAction[][] = [];
  const seq: BombAction[] = [];
  const walk = (panel: BombPanel) => {
    if (seq.length === puzzle.stepCount) {
      if (!clues.some((c) => unmet(c, seq, puzzle.wires))) found.push([...seq]);
      return;
    }
    for (const a of actions) {
      if (seq.includes(a)) continue;
      seq.push(a);
      if (!clues.some((c) => breaksAt(c, seq, seq.length - 1, panel, puzzle.wires))) walk(bombPanelAfter(panel, clues, a));
      seq.pop();
      if (found.length >= limit) return;
    }
  };
  walk({ wires: puzzle.wires, switchPosition: puzzle.switchPosition });
  return found;
}

/* ------------------------------------------------------------------ the log */

const STEP = /^(?:w[0-9]|b[AB])$/;
const LOG_ATTEMPTS = 80;

export interface BombLog {
  /** Every committed attempt, in order. */
  attempts: BombAction[][];
  /** The steps entered since the last one. */
  draft: BombAction[];
}

export function encodeBombLog(log: BombLog): string {
  return log.attempts.map((a) => `${a.join(",")}!`).join("") + log.draft.join(",");
}

export function decodeBombLog(raw: string): BombLog {
  const parts = String(raw ?? "").split("!").map((p) => p.split(",").map((s) => s.trim()).filter((s) => STEP.test(s)).slice(0, 12));
  const draft = parts.pop() ?? [];
  return { attempts: parts.slice(0, roomFor(LOG_ATTEMPTS)), draft };
}

export interface BombReplay {
  defused: boolean;
  /** Failed attempts before the defuse (or in all). */
  fails: number;
  /** The most steps any attempt, or the steps entered at the end, had right from the start. */
  best: number;
  /** The attempt the reveal shows: the defuse, else the steps entered at the end, else the last failure. */
  shown: BombAction[];
}

const prefixOf = (seq: readonly BombAction[], solution: readonly BombAction[]) => {
  let n = 0;
  while (n < seq.length && n < solution.length && seq[n] === solution[n]) n++;
  return n;
};

/** Replays a whole log against the clues; `solution` (server and reveal only) reads the right start. */
export function replayBombPlay(puzzle: BombPuzzleData, answer: string, solution: readonly BombAction[]): BombReplay {
  const clues = bombPlayClues(puzzle) ?? [];
  const log = decodeBombLog(answer);
  let fails = 0;
  let best = 0;
  for (const attempt of log.attempts) {
    best = Math.max(best, prefixOf(attempt, solution));
    if (!bombFirstBreak(puzzle, clues, attempt)) return { defused: true, fails, best: puzzle.stepCount, shown: attempt };
    fails++;
  }
  best = Math.max(best, prefixOf(log.draft, solution));
  return { defused: false, fails, best, shown: log.draft.length ? log.draft : (log.attempts.at(-1) ?? []) };
}

/* ------------------------------------------------------------------ words */

const switchWord: Record<BombSwitch, string> = { LEFT: "left", MID: "in the middle", RIGHT: "right" };
const act = (a: BombAction) => (isCut(a) ? `cut wire ${Number(a.slice(1)) + 1}` : `press ${a.slice(1)}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The new cards' words (the older kinds keep version 3's, bombLevels.server.ts). */
export function bombPlayText(clue: BombClue): string {
  switch (clue.kind) {
    case "move":
      return `Cutting wire ${Number(clue.a.slice(1)) + 1} moves the switch ${clue.to === "MID" ? "to the middle" : switchWord[clue.to]}.`;
    case "turn":
      return `Cutting wire ${Number(clue.a.slice(1)) + 1} turns wire ${clue.wire + 1} ${clue.to.toLowerCase()}.`;
    case "whenSwitch":
      return `${cap(act(clue.a))} while the switch is ${clue.at === "MID" ? "in the middle" : `on the ${switchWord[clue.at]}`}.`;
    case "whenWire":
      return `${cap(act(clue.a))} while ${clue.a === `w${clue.wire}` ? "it" : `wire ${clue.wire + 1}`} is ${clue.is.toLowerCase()}.`;
    default:
      return "";
  }
}

const secs = (ms: number) => `${ms / 1000} s`;
const STEP_WORDS: Readonly<Record<number, string>> = { 3: "three", 4: "four", 6: "six" };

/** The help at a level; `total` is the caller's (the shared texts fill their own mark in). */
export function bombPlayHelp(level: Level, total: number, levelsLine: boolean) {
  const l = bombPlayLevels();
  const row = l[level];
  return {
    goal: `Defuse the bomb in ${STEP_WORDS[row.steps] ?? row.steps} steps.`,
    how: [
      { action: "Read the cards,", detail: "then cut in the right order." },
      { action: "Some cuts change the panel:", detail: "a card shows what moves. Think ahead to the steps that need it." },
      row.checks
        ? { action: "Each step is checked", detail: "as you make it. Tap Defuse when all are done." }
        : { action: "Tap Defuse", detail: "to test your steps. The round arrow puts the panel back for free." },
      { action: "A failed attempt", detail: `shows the first clue it broke and puts the panel back. It costs ${BOMB_PLAY_STD.perFail} points and ${secs(BOMB_RESTORE_MS)}; the clock keeps running.` },
      { action: "Tap a card", detail: "to light the wires, buttons or switch it means.", helpOnly: true },
      { action: "The cards", detail: "allow one order between them.", helpOnly: true },
      { action: "Wires", detail: "are numbered from the top. A wire keeps its number if its colour changes.", helpOnly: true },
      { action: "Before", detail: "means any earlier step. “Straight after” means nothing in between.", helpOnly: true },
      { action: "Tap a card", detail: "to light the wires, buttons or switch it means.", helpOnly: true },
      { action: "On a computer,", detail: `1 to ${row.wires} cut the wires, A and B press the buttons, Enter is Defuse and R puts the panel back.`, helpOnly: true },
      ...(levelsLine
        ? [{ action: "Levels:", detail: `Easy ${l.easy.wires} wires, ${l.easy.steps} steps, ${secs(l.easy.timeLimitMs)}; Hard moves the switch twice, ${secs(l.hard.timeLimitMs)}; on Expert a cut turns another wire a new colour and each step is checked as you make it, ${secs(l.expert.timeLimitMs)}.`, helpOnly: true }]
        : []),
    ],
    score: puzzleScoreList({
      finish: "defuse the bomb",
      speed: { max: BOMB_PLAY_STD.speed, fullByS: row.fullByS },
      bonuses: [{ label: "No slips", how: `less ${BOMB_PLAY_STD.perFail} for each failed attempt`, max: BOMB_PLAY_STD.accuracy }],
      unfinished: "the steps right from the start, less one for each failed attempt",
      total,
    }),
  };
}

export const BOMB_PLAY_INTRO = "Defuse it; bonuses for speed and no failed attempts. Up to {max}.";
