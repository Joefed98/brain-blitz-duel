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
 */
import type { PuzzleType } from "../types";
import { WHEEL_HOLD_MS, WHEEL_SPIN_MS } from "./extras";
import { DRAFT_STEPS, draftOpen, type DraftAction, type DraftState } from "./rules";

export interface DraftRoomState extends DraftState {
  /** The two players' slots: `seats[0]` goes first (draftFirst), `seats[1]` second. */
  seats: [number, number];
  /** For each step taken: true when the room's seed filled a missed turn. */
  filled: boolean[];
  /** Once closed: the decider, and the wheel's two games in wheel order. */
  decider?: PuzzleType;
  wheel?: PuzzleType[];
}

/** 15 s a turn. */
export const DRAFT_TURN_MS = 15_000;
/** A choice reaching the server this long after the bar runs out still counts. */
export const DRAFT_GRACE_MS = 500;
/** The server fills a missed turn only after the grace has passed. */
export const DRAFT_FILL_MS = DRAFT_TURN_MS + DRAFT_GRACE_MS + 300;

/** The reveal: the bans and picks settle, then the wheel over the two left, then the match's three games. */
export const DRAFT_LINEUP_MS = 1_400;
export const DRAFT_REVEAL_MS = DRAFT_LINEUP_MS + WHEEL_SPIN_MS + WHEEL_HOLD_MS;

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
    ...(typeof d.decider === "string" ? { decider: d.decider as PuzzleType } : {}),
    ...(Array.isArray(d.wheel) ? { wheel: d.wheel as PuzzleType[] } : {}),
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

/** The turn may be filled by the room: its 15 s (and grace) have passed. */
export function draftFillDue(elapsedMs: number): boolean {
  return elapsedMs >= DRAFT_FILL_MS;
}

/** The step row's label: "Ban 1", "Ban 2", "Pick 1", "Pick 2". */
export function draftStepLabel(step: number): string {
  const s = DRAFT_STEPS[step];
  if (!s) return "";
  const nth = DRAFT_STEPS.slice(0, step + 1).filter((x) => x.action === s.action).length;
  return `${s.action === "ban" ? "Ban" : "Pick"} ${nth}`;
}

/** The match's three games and who brought each (the reveal and the round titles): pick, pick, decider. */
export function draftMatch(state: DraftRoomState): { game: PuzzleType; by: number | "wheel"; label: string }[] | null {
  if (state.picked.length < 2 || !state.decider) return null;
  return [
    { game: state.picked[0]!, by: state.seats[0], label: "Game 1" },
    { game: state.picked[1]!, by: state.seats[1], label: "Game 2" },
    { game: state.decider, by: "wheel", label: "Decider" },
  ];
}
