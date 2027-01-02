/**
 * The room TV (stage 3, 4 Dec 2026; docs/live/README.md "The room TV"): a TV or second screen in the same place as a room
 * shows the room for everyone in it. A seated player makes a TV code (tvCodeFn); the TV opens joulz.uk/tv, enters it and
 * polls tvViewFn, which answers this view, built on the server under the room's own rules (tv.server.ts). Display only:
 * nothing here is read by a sim, a grader, a deal, a ranking or a timer. Shared rules and the view's shape; pure.
 */
import { CHALLENGE_CODE_ALPHABET } from "@/lib/duel/challenge";
import type { PuzzleData } from "@/lib/duel/types";
import type { PartyType } from "@/lib/party/catalogue";

export const TV_CODE_LENGTH = 6;
const TV_CODE_RE = new RegExp(`^[${CHALLENGE_CODE_ALPHABET}]{${TV_CODE_LENGTH}}$`);
/** A code is good for 12 hours from its making (one evening's games, Play again included). */
export const TV_CODE_TTL_MS = 12 * 60 * 60 * 1000;
/** How often the TV asks for the room (ms). */
export const TV_POLL_MS = 2000;
/**
 * The TV also asks just after its phase is due (the rooms audit's F2, Dec 2026): this long after the due time, and once more
 * TV_DUE_FOLLOW_MS later if the room hadn't moved yet (a hand-over a phone sends a moment late). Between them the regular
 * poll is put back, so a TV asks about two more times a phase than before (well inside TV_VIEW_LIMIT's 400 a 10 minutes).
 */
export const TV_DUE_POLL_MS = 150;
export const TV_DUE_FOLLOW_MS = 700;

/** While the players draft (TvView `draft`) the TV asks this often: a turn can be over in a second or two. Under a minute of it. */
export const TV_DRAFT_POLL_MS = 1000;

/**
 * How long until the TV's next poll (ms): TV_POLL_MS, or sooner when the phase is due before then. `dueAtMs` is the view's
 * phaseDueAtMs on the server's clock and `serverNowMs` the server's now; `followed` once the follow-up has been asked.
 */
export function tvNextPollMs(dueAtMs: number | null, serverNowMs: number, followed: boolean): number {
  if (dueAtMs === null) return TV_POLL_MS;
  const untilDue = dueAtMs + TV_DUE_POLL_MS - serverNowMs;
  if (untilDue > 0) return Math.min(TV_POLL_MS, untilDue);
  // Due already and the room hasn't moved: one quicker follow-up, then the regular cadence.
  return followed ? TV_POLL_MS : Math.min(TV_POLL_MS, TV_DUE_FOLLOW_MS);
}
/**
 * A TV whose requests keep failing says so (8 Dec 2026): after this many polls in a row that fail (no answer at all, as opposed
 * to the server's refusals, which have their own lines) the entry screen shows TV_CONNECT_LINE, and the TV keeps trying behind it.
 */
export const TV_FAILS_BEFORE_LINE = 3;
/** How long the first poll waits for the TV's own guest sign-in (ms): the sign-in is best effort, never needed to see the room. */
export const TV_SIGN_IN_WAIT_MS = 3000;
/** How long after a failed sign-in the TV tries it again (ms): a TV browser that can't sign in is not asked every poll. */
export const TV_SIGN_IN_RETRY_MS = 60_000;
/**
 * A room already on screen whose polls stop being answered (24 Dec 2026): after the same TV_FAILS_BEFORE_LINE the header shows
 * this in place of LIVE, so old scores never pass for the room's. It goes with the next answer.
 */
export const TV_LOST_LINE = "Connection lost, trying again";
export const TV_CONNECT_LINE = "This screen couldn’t connect. Try a laptop or another browser.";
/** Where the TV is opened. */
export const TV_PATH = "/tv";

/** A typed code as the server reads it: capitals, spaces and dashes dropped; null when it can't be a code. */
export function normaliseTvCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.toUpperCase().replace(/[\s-]/g, "");
  return TV_CODE_RE.test(code) ? code : null;
}

/** "ABC DEF": the code as shown, in two halves. */
export function tvCodeShown(code: string): string {
  return code.length === TV_CODE_LENGTH ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

export interface TvPlayer {
  slot: number;
  name: string;
  colour: number | null;
  icon: string | null;
  /** Their answer for the current round is stored (`submitted_round`; never a score). */
  finished: boolean;
  /** Missed rounds in a row (status inactive). */
  away: boolean;
}

export interface TvStanding {
  slot: number;
  name: string;
  /** The room's total (or placing points) through the last round everyone may read. */
  total: number;
  position: number;
  /** Gone at the end (missed rounds or their phone went quiet): "Left" on the final screens; the place stands (F10). */
  left?: boolean;
}

export interface TvRoundScore {
  slot: number;
  name: string;
  score: number;
  /** The round's place as the phones show it (score, then time used; level rows and everyone on 0 share it). */
  place: number;
  /** The place is shared ("=2"). */
  shared: boolean;
  /** A race the room ran together: the final time, or how far they got ("11.24 s", "82 m"). */
  mark?: string;
}

export interface TvView {
  ok: true;
  roomCode: string;
  status: "waiting" | "countdown" | "in_progress" | "finished";
  phase: string;
  round: number;
  roundCount: number;
  /** The current round's game, once its round has begun (never a later round's). */
  game: { type: string; name: string } | null;
  /** The current round's category from its round title on (as the phones' round title shows it), never a later round's. */
  category: string | null;
  /** The phase's start and the round's clock, server ms, for the timer; serverNow to line the TV's clock up. */
  phaseStartedAtMs: number | null;
  /** When the phase is due to move on by its own timer (server ms; tvPhaseDueAtMs): the TV asks again then. */
  phaseDueAtMs: number | null;
  timeLimitMs: number | null;
  serverNowMs: number;
  players: TvPlayer[];
  /** Standings through `standingsThrough` (0: none yet). */
  standings: TvStanding[];
  standingsThrough: number;
  /** A position points room: the standings' totals are placing points (absent on a Total score room). */
  placings?: true;
  /** The current round's scores, only once everyone may read them (the final round: from the winner reveal, or its results screen in a party room that shows it). */
  roundScores: TvRoundScore[] | null;
  /** The final round's results are held (its results screen, before the winner reveal). */
  finalHeld: boolean;
  /**
   * Live scores (5 Dec 2026): the room's live topic while its race strip shows rivals' live scores (an arcade round that
   * publishes one, its puzzle phase, never the final round, never a rated or tournament room), and the game's maximum;
   * null otherwise. The TV reads it only (tvLive.ts); nothing on it is ever an answer or a stored score.
   */
  live: { topic: string; scoreMax: number; startMs: number; endMs: number } | null;
  /**
   * A live match of two (docs/live/server-plan.md section 21): which game, while it is played and at its results. Absent in
   * every other round, in a rated or tournament room, and in a last round nobody may look on at. The TV then asks to watch it.
   */
  versus?: { game: string; rev: number };
  /** The same for a room's race on one course (docs/live/races.md), with the round's public puzzle: the course the TV draws. */
  race?: { game: string; rev: number; puzzle: PuzzleData };
  /** The same for a whole room at one table (docs/live/versus/room.md), while it is played only: its results are the round's usual ones. */
  table?: { game: string; rev: number };
  /** A party game the whole room plays on this screen (lib/party/; components/tv/party/TvParty.tsx). Left out for every other round. */
  party?: { game: PartyType; rev: number };
  /**
   * The show (5 Dec 2026): the standings one open round earlier (empty before round 2's), so the TV counts totals up
   * and slides each card from its old place to its new one, as the phones' standings do.
   */
  previousStandings: { slot: number; total: number; position: number }[];
  /** The room's picks as its lobby shows them ("Mixed", "Logic, Pattern, Retro"), for Prepare to Duel. */
  picks: string;
  /**
   * Bans and picks (roomDraftConfig.ts), while the players draft: the draft as the phones have it (public to the whole room:
   * never who banned what in a room of three or more, and its picks only once all are in). Absent otherwise.
   */
  draft?: { duel: import("@/lib/duel/roomFormats/draft").DraftRoomState } | { group: import("@/lib/duel/roomFormats/groupDraft").GroupDraftState };
  /** Once the whole game is open (the winner reveal on): how it ended, for the TV's closing voice lines. */
  ending: { photoFinish: boolean; cleanSweep: boolean; sharedFirst: boolean } | null;
  /** The TV game show (docs/live/tv-show.md): only in a room that has it (show/door.server.ts), which then draws it. */
  show?: TvShowPart;
}

/** What the TV game show is told beside the view (show/facts.server.ts). */
export interface TvShowPart {
  /** The host's name, for the lobby. */
  host: string | null;
  /** The room played again with nobody new: the short line-up. */
  again: boolean;
  /** A round nobody may look on at: the lights are out and no score is shown. */
  dark: boolean;
  /** In the reveal phase, how long the phones have "Round over" and the answer; then how long the race lanes run (0: none). */
  holdMs: number;
  lanesMs: number;
  /** First place changed hands: how long the standings wait for it, who leads now, and who has just drawn level, if that is it. */
  lead: { ms: number; slots: number[]; level: number | null } | null;
  /** The round's stored scores for the race lanes, in the reveal phase alone. */
  lanes: TvRoundScore[] | null;
  /** Placing points for winning a round, in a room that counts them. */
  firstPoints: number | null;
  /** In the lobby: the seats that have said they are ready, and the host's. */
  ready?: number[];
  /** How many games this room had finished before this one. */
  games?: number;
  /** What the evening's end was, once the winner is known: one of the commentary's own moments (sound/commentaryLines.ts). */
  story?: import("@/lib/sound/commentaryLines").CommentaryMoment | null;
  /** In the standings of the game's middle round, where the room's pace has an interval (momentTimings.ts): when it begins, ms into the phase, and its awards. */
  interval?: { at: number; awards: import("./show/interval").Award[] };
  /** In a round being played that the TV may show pictures of: what each is held back by (live/show/pictured.ts), and the deal every phone holds. */
  pics?: { by: import("@/lib/live/show/pictured").PictureKind; deal: import("@/lib/duel/types").PuzzleData };
}

export type TvAnswer = TvView | { ok: false; reason: "code" | "ended" | "busy" };

export const TV_NO_CODE: TvAnswer = { ok: false, reason: "code" };

/** The line the TV shows for a refusal. */
export function tvRefusalLine(reason: "code" | "ended" | "busy"): string {
  if (reason === "ended") return "That room has closed. Ask for a new TV code.";
  if (reason === "busy") return "Too many tries. Wait a minute, then try again.";
  return "That code isn’t right. Check it on the phone.";
}

/**
 * The players' cards for the TV (the look pass, 5 Dec 2026): seat slot → stage 6's seat card (card art, frame, avatar,
 * name colour, badges, tier). A seat missing here is drawn on its colour and initial, as a guest is. Asked for once and
 * again only when the seats change (tvCardsFn), never on every poll.
 */
export type TvCards = Record<string, import("@/lib/identity/roomCards").RoomSeatCard>;

/** The seats a card answer is for: it's asked for again when this changes (someone joins or leaves). */
export function tvSeatKey(view: Pick<TvView, "players">): string {
  return view.players.map((p) => `${p.slot}:${p.name}`).join("|");
}
