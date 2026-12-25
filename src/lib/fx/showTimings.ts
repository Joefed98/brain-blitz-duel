/**
 * Stage 8's show moments, timed in one table (stage 8 PR 1; Joe's approved plan v5, 30 Nov 2026, with the stakes line
 * dropped the same day). Pure and display only: nothing here reaches a score, a grade, a rating or a deal.
 *
 *  - the versus screen and the lineup, inside today's Prepare to Duel phase (DUEL_START_MS, 6.0 s, unchanged);
 *  - the kit's arrivals: a card sliding in or dropping with a 2 px settle (never a bounce), a medal swinging in on its
 *    ribbon (a name landing on a blank card is stage 6's own landing);
 *  - the winner reveal and podium as one scene, names last: `scenePlan` and `winnerRevealMs`.
 *
 * PR 1 only defines the plan. Nothing reads `winnerRevealMs` yet: the server and the room still use WINNER_REVEAL_MS
 * until PR 3 switches both to it (that PR changes the server's timing between screens and needs the full suite).
 */
import { DUEL_START_MS } from "@/lib/duel/startPresentation";
import { PHOTO_FINISH_POINTS, isPhotoFinish } from "@/lib/fx/roomVoices";
import type { MomentSpec } from "@/lib/fx/roomMoments";

/** A card's arrival: slide (versus, lineup) or drop (onto a podium block); both carry 2 px past and come back. */
export const SHOW_SETTLE_PX = 2;
export const SHOW_SLIDE_MS = 420;
export const SHOW_DROP_MS = 340;
export const SHOW_DROP_FROM_PX = 20;
/* A name landing on a blank card is stage 6's own landing (MiniPlayerCard `landing`, card.css): its timing lives there. */
/** A medal swinging in on its ribbon: from −26°, 5° past, at rest. */
export const SHOW_MEDAL_MS = 460;
export const SHOW_MEDAL_FROM_DEG = -26;
export const SHOW_MEDAL_PAST_DEG = 5;
/** The gold rule drawing out from its centre. */
export const SHOW_RULE_MS = 280;

/** The versus screen, ms from the phase's start (rooms of two and rated matches). */
export const VERSUS = {
  chipsAt: 120,
  cardsAt: 300,
  ruleAt: 760,
  arcAt: 1080,
  arcMs: 220,
  vsAt: 1300,
  vsMs: 200,
  /** The cyan arc dims to a third once it has struck (it strikes once, then rests lit). */
  arcDimAt: 2400,
  /** Rated only: the form line, the stakes chips, the head to head. */
  linesAt: [2200, 2320, 2440] as const,
  countdownAt: 2600,
  fadeOutAt: 5650,
  fadeOutMs: 350,
} as const;

/** The lineup (rooms of three or more), ms from the phase's start: the rule, then a card every 80 ms. */
export const LINEUP = {
  headAt: 100,
  ruleAt: 200,
  cardsAt: 520,
  gapMs: 80,
  cardMs: 360,
  nextAt: 1500,
  fadeOutAt: 5650,
} as const;

/** The scene's steps, ms (Joe's plan v5; no stakes step, 30 Nov 2026). */
export const SCENE = {
  rowMs: 450,
  /** Rooms of 7+: the bottom rows show 4th–6th one by one after 7th and below land together. */
  maxRowSteps: 4,
  podiumsMs: 900,
  thirdMs: 1000,
  countMs: 2000,
  closeCountMs: 3000,
  goldBeatMs: 700,
  silenceMs: 1000,
  winnerNameMs: 1400,
  secondNameMs: 1200,
} as const;

export interface ScenePlan {
  players: number;
  close: boolean;
  /** Rooms of two skip the bottom rows, the podiums' own step and 3rd. */
  two: boolean;
  /** How many bottom-row steps (0 for rooms of three or fewer). */
  rowSteps: number;
  /** Each step's start, ms from the phase's start. */
  rows: number;
  podiums: number;
  third: number;
  /** The blank cards drop and both counts start. */
  count: number;
  /** Silver's count stops. */
  secondStop: number;
  /** Gold's count lands, a beat later. */
  goldStop: number;
  /** The winner's name drops onto the gold card (after the silence). */
  winnerName: number;
  /** 2nd's name settles onto silver. */
  secondName: number;
  /** The phase ends; the buttons come in. */
  end: number;
}

/**
 * The winner reveal and podium, names last, for a room of `players` (2–16); `close` when the top two are within the
 * photo-finish margin. It opens straight on the bottom rows (three players: the podiums rising; two players: the blank
 * cards), as stage 4's held "Scores are in" frame dims.
 */
export function scenePlan(players: number, close: boolean): ScenePlan {
  const n = Math.max(2, Math.min(16, Math.floor(players)));
  const two = n === 2;
  const rowSteps = n >= 4 ? Math.min(n - 3, SCENE.maxRowSteps) : 0;
  let t = 0;
  const rows = t;
  t += rowSteps * SCENE.rowMs;
  const podiums = t;
  if (!two) t += SCENE.podiumsMs;
  const third = t;
  if (!two) t += SCENE.thirdMs;
  const count = t;
  const secondStop = count + (close ? SCENE.closeCountMs : SCENE.countMs);
  const goldStop = secondStop + SCENE.goldBeatMs;
  const winnerName = goldStop + SCENE.silenceMs;
  const secondName = winnerName + SCENE.winnerNameMs;
  const end = secondName + SCENE.secondNameMs;
  return { players: n, close, two, rowSteps, rows, podiums, third, count, secondStop, goldStop, winnerName, secondName, end };
}

/** The winner reveal's length (it now includes the podium's entrance): 2 players 6.3 s, 3 8.2 s, 6 9.55 s, 16 10.0 s; a close finish adds 1 s. */
export function winnerRevealMs(players: number, close: boolean): number {
  return scenePlan(players, close).end;
}

/** A close finish: the photo-finish rule on the top two finals (roomVoices.ts, as the voice line; `placings`: on points). */
export function closeFinish(totals: readonly number[], placings = false): boolean {
  return isPhotoFinish(totals, placings);
}

export const CLOSE_FINISH_POINTS = PHOTO_FINISH_POINTS;

/** The versus fade ends exactly at the phase's end. */
export const VERSUS_ENDS_AT = VERSUS.fadeOutAt + VERSUS.fadeOutMs;
export const VERSUS_PHASE_MS = DUEL_START_MS;

/** Rated duels' bottom line: "Game 1 starts in 3 s", counting 3, 2, 1 from 2.8 s (never 0 on screen). */
export function gameStartsInSeconds(elapsedMs: number): number {
  const x = Math.max(0, Math.min(1, (elapsedMs - 2_800) / 3_000));
  return Math.max(1, 3 - Math.floor(x * 3));
}

/** The lineup's mini card height: 72 px on a tablet or computer, 56 on a phone, 48 from 11 players (16 fit in two columns). */
export function lineupCardHeight(players: number, wide: boolean): number {
  if (wide) return 72;
  return players > 10 ? 48 : 56;
}

/**
 * Prepare to Duel's sound cues while it draws the versus screen or the lineup (stage 8 PR 2): the build-up from the
 * start, as today, and the room's hit as VS lands (in place of the bolt's landing at 5.55 s; it stands in for
 * show.vs.land until Joe's recording). The lineup has no VS, so no hit. No parts: the show kit draws the screen.
 * Today's PREPARE_SPEC is unchanged and still drawn with the celebrations off.
 */
export const SHOW_VERSUS_SPEC: MomentSpec = {
  moment: "prepare",
  effect: "show-versus",
  phaseMs: DUEL_START_MS,
  parts: [],
  cues: [
    { cue: "room.prepare", atMs: 0 },
    { cue: "room.prepare.flash", atMs: VERSUS.vsAt },
  ],
};
export const SHOW_LINEUP_SPEC: MomentSpec = {
  moment: "prepare",
  effect: "show-lineup",
  phaseMs: DUEL_START_MS,
  parts: [],
  cues: [{ cue: "room.prepare", atMs: 0 }],
};
