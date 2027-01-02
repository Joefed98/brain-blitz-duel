/**
 * Bans and picks for three players or more, the shared half (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md): what the room's
 * phones and its TV read in `duels.format_state.draft`, and the timings they and the server keep. Behind roomDraftConfig.ts.
 *
 *   ban    10 s   everyone bans one of the twelve games at once (changeable, then locked in)
 *   out    ~3 s   the three most-banned go, with their counts; the room's seed settles a tie, the light landing on its choice
 *   pick   10 s   everyone picks one of the games left
 *   lineup ~5 s   the most-picked games become the rounds, the favourite last, each with who picked it
 *
 * A step ends early once everyone still in has locked in. A player who does nothing bans and picks nothing, and the room's
 * seed fills any round nobody picked for. Bans are counts only, as in the veto: who banned what is never shown and is
 * deleted when the draft ends. Picks are shown with their players, once all are in.
 */
import type { PuzzleType } from "../types";
import type { DraftScout } from "./draftScout";
import type { DraftedRound } from "./rules";

export type GroupDraftStep = "ban" | "out" | "pick" | "done";

export interface GroupDraftState {
  rev: 2;
  group: true;
  /** The games shown, in the dealt order. */
  shown: PuzzleType[];
  /** The most the bans take out. */
  bans: number;
  /** How many rounds the draft sets. */
  rounds: number;
  step: GroupDraftStep;
  /** The seats locked in on this step (never what they chose). */
  in: number[];
  /** What each seat averages at each game shown, where there is enough to say (draftScout.ts). */
  scout?: DraftScout;
  /** Once the bans close: bans for each game shown, and the games that went. */
  counts?: number[];
  out?: PuzzleType[];
  /** A tie at the cut: the games level, and the ones of them the room's seed took out. */
  tie?: { games: PuzzleType[]; goes: PuzzleType[] } | null;
  /** Once the picks close: every round, in playing order; `drawn` ones were the room's own from the start. */
  lineup?: (DraftedRound & { drawn?: true })[];
}

export const GROUP_BAN_MS = 10_000;
export const GROUP_PICK_MS = 10_000;
/** A choice reaching the server this long after the bar runs out still counts. */
export const GROUP_GRACE_MS = 500;
/** The server closes a step only after the grace, so a counted choice never arrives after it. */
export const GROUP_CLOSE_AFTER_MS = GROUP_GRACE_MS + 300;

/** The bans' reveal: the counts land, the light runs over a tie, the slashes fall, then a hold. */
export const GROUP_COUNTS_MS = 700;
export const GROUP_TIE_HOP_MS = 150;
/** The light's hops before each game it takes. */
export const GROUP_TIE_HOPS = 5;
export const GROUP_OUT_HOLD_MS = 2_000;

/** The line-up: one card after another, all within this long, then a hold on the whole of it. */
export const GROUP_CARD_MS = 420;
export const GROUP_CARDS_MAX_MS = 2_600;
export const GROUP_LINEUP_HOLD_MS = 3_200;

const numbers = (v: unknown): number[] => (Array.isArray(v) ? v.map(Number).filter(Number.isFinite) : []);
const STEPS: readonly GroupDraftStep[] = ["ban", "out", "pick", "done"];

/** A room's draft of three or more, or null (read defensively: format_state is jsonb). */
export function groupDraftOf(formatState: unknown): GroupDraftState | null {
  const d = (formatState as { draft?: Partial<GroupDraftState> } | null | undefined)?.draft;
  if (!d || d.group !== true || !Array.isArray(d.shown) || !STEPS.includes(d.step as GroupDraftStep)) return null;
  return { ...(d as GroupDraftState), bans: Number(d.bans) || 0, rounds: Number(d.rounds) || 0, in: numbers(d.in) };
}

/** The games still in: everything shown before the bans close. */
export const groupOpen = (s: GroupDraftState): PuzzleType[] => s.shown.filter((t) => !s.out?.includes(t));

/** How long a step is open for choices. */
export const groupWindowMs = (step: GroupDraftStep): number => (step === "pick" ? GROUP_PICK_MS : GROUP_BAN_MS);

/** When the bans' slashes fall: after the counts and, in a tie, the light's run. */
export function groupSlashAt(s: GroupDraftState): number {
  return GROUP_COUNTS_MS + (s.tie?.goes.length ?? 0) * GROUP_TIE_HOPS * GROUP_TIE_HOP_MS;
}
export const groupOutMs = (s: GroupDraftState): number => groupSlashAt(s) + GROUP_OUT_HOLD_MS;

/**
 * Where a tie's light is, `t` ms into the bans' reveal, and the tied games it has already taken. It hops over the games
 * still level and lands on the ones the server took out, in order. Display only: the server has decided already.
 */
export function groupTieLight(s: GroupDraftState, t: number): { on: PuzzleType | null; taken: PuzzleType[] } {
  const tie = s.tie;
  if (!tie) return { on: null, taken: [] };
  const hop = Math.floor((t - GROUP_COUNTS_MS) / GROUP_TIE_HOP_MS);
  if (hop < 0) return { on: null, taken: [] };
  const turn = Math.floor(hop / GROUP_TIE_HOPS);
  if (turn >= tie.goes.length) return { on: null, taken: tie.goes };
  const taken = tie.goes.slice(0, turn);
  const left = tie.games.filter((g) => !taken.includes(g));
  // Counted back from where it lands, so the last hop is always the game that goes.
  const back = GROUP_TIE_HOPS - 1 - (hop % GROUP_TIE_HOPS);
  const at = left.indexOf(tie.goes[turn]!) - back;
  return { on: left[((at % left.length) + left.length) % left.length]!, taken };
}

/** The gap between the line-up's cards, and the whole line-up's length. */
export const groupCardGapMs = (rounds: number): number => Math.min(GROUP_CARD_MS, GROUP_CARDS_MAX_MS / Math.max(1, rounds));
export const groupLineupMs = (rounds: number): number => Math.round(rounds * groupCardGapMs(rounds)) + GROUP_LINEUP_HOLD_MS;

/** Whether the step now may close: everyone still in has locked in, or its time (and the grace) has passed. */
export function groupStepDue(s: GroupDraftState, elapsedMs: number, activeSlots: readonly number[]): boolean {
  if (s.step === "out") return elapsedMs >= groupOutMs(s);
  if (s.step !== "ban" && s.step !== "pick") return false;
  return elapsedMs >= groupWindowMs(s.step) + GROUP_CLOSE_AFTER_MS || (activeSlots.length > 0 && activeSlots.every((x) => s.in.includes(x)));
}

/** The longest a draft of three or more can take, ms (every step run out, a tie for every game that goes). */
export const GROUP_DRAFT_MOST_MS =
  GROUP_BAN_MS + GROUP_PICK_MS + 2 * GROUP_CLOSE_AFTER_MS + GROUP_COUNTS_MS + 3 * GROUP_TIE_HOPS * GROUP_TIE_HOP_MS + GROUP_OUT_HOLD_MS + GROUP_CARDS_MAX_MS + GROUP_LINEUP_HOLD_MS;
