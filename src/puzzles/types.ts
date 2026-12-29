import type { Achieved } from "@/lib/finish/achieved";
import type { ScoreParts } from "@/lib/duel/puzzleScoreRev";
import type { ComponentType } from "react";
import type { RoundEndDefinition } from "@/lib/roundEnd/types";
import type { Level } from "@/lib/levels/levels";

import type {
  PlayerRoundDetail,
  PuzzleCategory,
  PuzzleData,
  PuzzleType,
  RoundResultRow,
} from "@/lib/duel/types";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { MovesView } from "@/lib/duel/moves";
import type { LookoutClue } from "@/lib/duel/wordPlay/lookoutClues";

/**
 * Per-type detail sent with a submission. Correctness and score are worked out
 * on the server from the stored puzzle, never sent by the client.
 */
export interface SubmitMeta {
  /** Not read by the server (Go / No-Go, the last game that sent it, was deleted on 14 Oct 2026); kept so older phones still type-check. */
  reactionAvgMs?: number | undefined;
  /** Not read by the server (as above). */
  correctCount?: number;
  /** Number Hunt: how many wrong taps the player made. */
  errors?: number;
  /** Target Number: the combining steps taken, replayed and checked server-side. */
  steps?: { a: number; b: number; operator: string }[];
}

/** The live-checked word games (Wordsmith, Word Hunt, Tile Grid, Word Slide, Roundabout, Word Search): asks the server whether one word counts. */
export type CheckWord = (
  word: string,
  found: string[],
  /** Word Hunt only: the traced path, re-walked on the server. */
  path?: number[],
) => Promise<{ valid: boolean; points: number; word: string; reason?: string; bonus?: boolean; line?: { lengths: number[]; bonusAt: number }; /** Nucleus wordsmithRev 8: nothing left to make. */ stuck?: boolean; /** Lookout wordSearchRev 9: what the words found have earned of the message. */ clue?: LookoutClue }>;

/** Strikeout, Cryptogrid and Swapword: the server replays every move so far (null = no answer, e.g. round over). */
export type CheckMoves = (moves: string) => Promise<MovesView | null>;

export interface PuzzleStageProps {
  puzzle: PuzzleData;
  /**
   * Identifies this round's inputs — room id plus round number, or one practice
   * run. In-progress answers are stored under it, outside the component tree,
   * so a room update mid-round cannot reset them.
   */
  stateKey?: string;
  /** This is a Practice round (a game may offer aids there that no other mode has). */
  practice?: boolean;
  /** Server-synced timestamp the puzzle phase started on both phones. */
  phaseStartedAt: number;
  /** Read the same clock as phaseStartedAt between renders. Local for practice and recorded demos. */
  roundNow?: () => number;
  now: number;
  locked: boolean;
  onSubmit: (answer: string, meta?: SubmitMeta) => void;
  /** Keeps an incomplete answer available for server grading if the timer expires. */
  onDraftAnswer?: (answer: string) => void;
  /** Word games with live server-side word checking (Wordsmith, Word Hunt, Tile Grid, Word Slide, Roundabout, Word Search). */
  checkWord?: CheckWord;
  /** Strikeout, Cryptogrid and Swapword: live server checks of the move list. */
  checkMoves?: CheckMoves;
}

/** What an arcade game's RunPicture is drawn from: the stored puzzle and the player's own stored answer (stage 2). */
export interface RunPictureProps {
  puzzle: PuzzleData;
  myAnswer: string;
}

export interface PuzzleRevealProps {
  puzzle: PuzzleData;
  /** The player's own submitted answer, or null if they never submitted. */
  myAnswer: string | null;
  myCorrect: boolean;
  myReactionAvgMs: number | null;
  myMsRemaining?: number | undefined;
  /** The round length from the registry — the same limit the server grades against. */
  timeLimitMs: number;
  /** Server-checked row indices for the Word Slide reveal. */
  validRows?: number[] | undefined;
  /** The stored score breakdown (puzzleScoreRev 1 rounds; null on older rounds). */
  scoreParts?: ScoreParts | null | undefined;
  /** The player's stored round extra (display only; e.g. Flash's false-start cost, Bang On's distances). */
  myExtra?: Record<string, unknown> | null | undefined;
  /**
   * The reveal's win moment (P2, 22 Nov 2026, for A2's Pattern boards, G4): a board calls it once when its own finish
   * animation lands, and the reveal plays the effects kit's "win" payoff on the board's card. Display only; may be absent.
   */
  onWin?: (() => void) | undefined;
}

/**
 * A self-contained puzzle type. Everything the app knows about a puzzle type
 * comes through this interface — adding a new type means adding one file and
 * registering it in `src/lib/duel/registry.ts`.
 */
export interface PuzzleDefinition {
  key: PuzzleType;
  name: string;
  category: PuzzleCategory;
  /** How long the player has on the clock. 30s for almost every type. */
  timeLimitMs: number;
  /** How long the answer reveal remains visible. Defaults to five seconds. */
  revealMs?: number;
  /** Generated once, when the duel is created, and stored in the database. */
  generate: () => PuzzleData;
  check: (answer: string, puzzle: PuzzleData) => boolean;
  /** Built on the server after the round ends; never called during play. */
  roundSummary?: (
    result: RoundResultRow,
    puzzle: PuzzleData,
  ) => Omit<PlayerRoundDetail, "playerSlot">;
  /** Correct-answer text for the compact result heading, where meaningful. */
  correctAnswer?: (puzzle: PuzzleData) => string | null;
  /** Milliseconds of preparation before the clock starts. */
  prepMs?: (puzzle: PuzzleData) => number;
  /** Total length of the puzzle phase. Defaults to prep + the type's time limit. */
  durationMs?: (puzzle: PuzzleData) => number;
  /** Heading shown above the answer reveal. Defaults to "The answer was". */
  revealHeading?: string;
  /** True for a non-arcade-category type that runs on the arcade engine. */
  arcadeRun?: boolean;
  /** False for types that are not on a countdown clock. */
  showTimer?: boolean;
  /** True for a type kept for practice only — never drawn in rooms. */
  retired?: boolean;
  /** Shared GOAL / HOW / SCORE copy used by the intro and in-round help. */
  instructions?: PuzzleInstructions;
  /** Fixed intro example — identical every single time (at a difficulty level, `level` names it; most games ignore it). */
  IntroExample: ComponentType<{ level?: Level | null }>;
  /** Optional puzzle-specific intro line (e.g. "4 pegs"), same for every player. */
  introLine?: (puzzle: PuzzleData) => string | null;
  Stage: ComponentType<PuzzleStageProps>;
  Reveal: ComponentType<PuzzleRevealProps>;
  /**
   * The Action overhaul, stage 2 (15 Nov 2026): an arcade game's own visual summary of the run, drawn by ArcadeReveal
   * under the score and breakdown (GameRunPicture); its key numbers replace the reveal's stat tiles. Display only: from
   * the stored answer and the stored score, never a grade.
   */
  RunPicture?: ComponentType<RunPictureProps>;
  /**
   * Stage 12's shared finish (4 Dec 2026): what an answer achieved, in plain words ("3 of 15 pairs"), from the puzzle the
   * phone holds and an answer: the stage's draft at the buzzer (the time-out finish, public half only) or the stored
   * answer on the reveal (the full puzzle, the miss headline). Display only; src/lib/finish/achieved.ts.
   */
  achieved?: (puzzle: PuzzleData, answer: string) => Achieved | null;
  /**
   * The December 2026 looks build: the game's own finish and performance box, between play and the answer reveal
   * (src/lib/roundEnd/types.ts; docs/build-dec-2026/README.md). Display only. Left out: the round ends as it always has.
   */
  roundEnd?: RoundEndDefinition;
}
