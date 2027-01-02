/**
 * The 1v1 draft, shared half (stage 9 PR 5; docs/stage9-rooms-tournaments/README.md): what a draft room's two phones
 * read in `duels.format_state.draft`, and the timings both phones and the server keep. Room formats are switched off
 * (ROOM_FORMATS_ON), so no live room has a draft.
 *
 * A room of two with the draft on bans and picks its match from a pool of six (rules.ts DRAFT_STEPS: ban, ban, pick,
 * pick, in turn, the first player the room's seed's); each turn has 15 s, and a missed turn is filled from the open
 * games by the room's seed (open question 12). The wheel then shows the decider from the two left (the server decided
 * it), and the match is a best of three in the order pick, pick, decider, stopping once one player has won two.
 * Everything in the draft is public: both players see every ban and pick as it lands.
 *
 * Since bans and picks (2 Jan 2027, `rev` 2; docs/stage9-rooms-tournaments/draft.md) this is Joe's signed draft: a pool of seven
 * with what each player averages at each game, 10 s a turn, and the decider drawn in front of both players as the draft ends.
 * A state without `rev` is the draft above and keeps its pool, its timings and its wheel. Three or more: groupDraft.ts.
 */
import type { PuzzleType } from "../types";
import type { DraftScout } from "./draftScout";
import { DRAFT_STEPS, draftOpen, type DraftAction, type DraftState } from "./rules";

export interface DraftRoomState extends DraftState {
  /** The two players' slots: `seats[0]` goes first (draftFirst), `seats[1]` second. */
  seats: [number, number];
  /** For each step taken: true when the room's seed filled a missed turn. */
  filled: boolean[];
  /**
   * Once closed: the two games left, one of which is the decider. Which one stays the server's (round 3 is the room's
   * masked Mystery round, `format_state.mystery` with `decider: true`) until its wheel, which spins only if the match is
   * still open after game 2.
   */
  left?: PuzzleType[];
  /** 2: the signed draft (absent: the draft before it). */
  rev?: 2;
  /** Rev 2: what each seat averages at each game of the pool, where there is enough to say. */
  scout?: DraftScout;
  /** Rev 2, once closed: the third game, drawn by the room's seed from the three left. */
  decider?: PuzzleType;
}

/** 15 s a turn. */
export const DRAFT_TURN_MS = 15_000;
/** A choice reaching the server this long after the bar runs out still counts. */
export const DRAFT_GRACE_MS = 500;
/** The server fills a missed turn only after the grace has passed. */
export const DRAFT_FILL_MS = DRAFT_TURN_MS + DRAFT_GRACE_MS + 300;

/** The reveal: the match's lineup lands card by card (Game 1, Game 2, the decider face down), then holds. */
export const DRAFT_CARD_STEP_MS = 420;
export const DRAFT_REVEAL_HOLD_MS = 3_400;
export const DRAFT_REVEAL_MS = 3 * DRAFT_CARD_STEP_MS + DRAFT_REVEAL_HOLD_MS;

/** The signed draft: 10 s a turn, so four turns and the draw stay under a minute even when nobody touches it. */
export const DUEL_TURN_MS = 10_000;
/** Its end: the light runs over the three games left and lands on the decider, then the match is held on screen. */
export const DUEL_DRAW_MS = 1_600;
export const DUEL_DRAW_HOP_MS = 200;
export const DUEL_LINEUP_MS = DUEL_DRAW_MS + 3_400;

/** A turn's length, and the reveal's, for this room's draft. */
export const draftTurnMs = (state: DraftRoomState): number => (state.rev === 2 ? DUEL_TURN_MS : DRAFT_TURN_MS);
export const draftRevealMs = (state: DraftRoomState): number => (state.rev === 2 ? DUEL_LINEUP_MS : DRAFT_REVEAL_MS);

/**
 * Where the decider's light is, `t` ms into the signed draft's reveal: hopping over the games left and landing on the
 * decider (`landed`). Display only: the server has drawn it already.
 */
export function deciderLight(state: DraftRoomState, t: number): { on: PuzzleType | null; landed: boolean } {
  const left = draftLeft(state);
  if (!state.decider || !left.length) return { on: null, landed: false };
  const hops = Math.round(DUEL_DRAW_MS / DUEL_DRAW_HOP_MS);
  const hop = Math.floor(t / DUEL_DRAW_HOP_MS);
  if (hop >= hops) return { on: state.decider, landed: true };
  const at = left.indexOf(state.decider) - (hops - Math.max(0, hop));
  return { on: left[((at % left.length) + left.length) % left.length]!, landed: false };
}

/** A room's draft, or null (read defensively: format_state is jsonb). */
export function draftStateOf(formatState: unknown): DraftRoomState | null {
  const d = (formatState as { draft?: Partial<DraftRoomState> } | null | undefined)?.draft;
  if (!d || !Array.isArray(d.pool) || !Array.isArray(d.seats) || d.seats.length !== 2) return null;
  return {
    pool: d.pool as PuzzleType[],
    banned: Array.isArray(d.banned) ? (d.banned as PuzzleType[]) : [],
    picked: Array.isArray(d.picked) ? (d.picked as PuzzleType[]) : [],
    seats: [Number(d.seats[0]), Number(d.seats[1])],
    filled: Array.isArray(d.filled) ? d.filled.map(Boolean) : [],
    ...(Array.isArray(d.left) ? { left: d.left as PuzzleType[] } : {}),
    ...(d.rev === 2 ? { rev: 2 as const } : {}),
    ...(d.scout && typeof d.scout === "object" ? { scout: d.scout } : {}),
    ...(typeof d.decider === "string" ? { decider: d.decider } : {}),
  };
}

/** Steps taken so far. */
export const draftSteps = (state: DraftState): number => state.banned.length + state.picked.length;

/** The turn now: who acts and what they do, or null once all four steps are taken. */
export function draftTurn(state: DraftRoomState): { step: number; slot: number; action: DraftAction } | null {
  const step = draftSteps(state);
  const s = DRAFT_STEPS[step];
  return s ? { step, slot: state.seats[s.by], action: s.action } : null;
}

/** Whose each step is and what it took, for the screens' step row and the reveal. */
export function draftHistory(
  state: DraftRoomState,
): { action: DraftAction; slot: number; game: PuzzleType | null; filled: boolean }[] {
  let ban = 0;
  let pick = 0;
  return DRAFT_STEPS.map((s, i) => {
    const game = s.action === "ban" ? (state.banned[ban++] ?? null) : (state.picked[pick++] ?? null);
    return { action: s.action, slot: state.seats[s.by], game, filled: !!state.filled[i] };
  });
}

/** What happened to a pool game: banned or picked, by whom; or open. */
export function draftMark(
  state: DraftRoomState,
  game: PuzzleType,
): { action: DraftAction; slot: number; filled: boolean } | null {
  const step = draftHistory(state).find((h) => h.game === game);
  return step ? { action: step.action, slot: step.slot, filled: step.filled } : null;
}

/** The games still open (neither banned nor picked). */
export const draftLeft = (state: DraftRoomState): PuzzleType[] => draftOpen(state);

/** The turn may be filled by the room: its time (and the grace) has passed. */
export function draftFillDue(elapsedMs: number, turnMs: number = DRAFT_TURN_MS): boolean {
  return elapsedMs >= turnMs + (DRAFT_FILL_MS - DRAFT_TURN_MS);
}

/** The step row's label: "Ban 1", "Ban 2", "Pick 1", "Pick 2". */
export function draftStepLabel(step: number): string {
  const s = DRAFT_STEPS[step];
  if (!s) return "";
  const nth = DRAFT_STEPS.slice(0, step + 1).filter((x) => x.action === s.action).length;
  return `${s.action === "ban" ? "Ban" : "Pick"} ${nth}`;
}

/** The match's two picked games and who picked each (the reveal): Game 1, then Game 2. The decider follows, unknown. */
export function draftMatch(state: DraftRoomState): { game: PuzzleType; by: number; label: string }[] | null {
  if (state.picked.length < 2) return null;
  return [
    { game: state.picked[0]!, by: state.seats[0], label: "Game 1" },
    { game: state.picked[1]!, by: state.seats[1], label: "Game 2" },
  ];
}
