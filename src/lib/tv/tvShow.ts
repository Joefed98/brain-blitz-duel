/**
 * The TV as the show (5 Dec 2026, Joe: families watch every screen on the TV and play on their phones). Pure rules the TV,
 * the server and the phones share; nothing here is read by a sim, a grader, a deal, a ranking or a timer.
 *
 *  - Which moment the TV is showing, from the server's view (`tvMomentOf`), each on the room's own timings (types.ts,
 *    showTimings.ts) since every moment starts at the phase's own `phaseStartedAtMs`.
 *  - The bed each moment plays from the TV, the same beds the room's phones play today (duel.$code.tsx).
 *  - "Attached": a TV that asked for the room within TV_ATTACHED_MS with its sound on. While one is, the room's phones
 *    leave the room's own sounds to it (music, voice lines, the crowd, room moments' stings, the tier stings) and keep
 *    only their own game's sounds (`isRoomLevelSound`, read by the sound gate in src/lib/sound.ts).
 */
import type { TvView } from "./tv";

/** A TV is attached while it asked within this long, ms (five polls). */
export const TV_ATTACHED_MS = 10_000;
/** The server notes a TV's poll at most this often, ms (one write every two or three polls). */
export const TV_SEEN_EVERY_MS = 5_000;
/** One moment hands over to the next over this long, ms (never a hard cut; reduced motion: a plain fade as long). */
export const TV_MOMENT_FADE_MS = 600;

/** Whether the room's TV is attached with its sound on, from its stored row. */
export function tvSounding(row: { last_seen_at?: string | null; sound_on?: boolean | null } | null | undefined, nowMs: number): boolean {
  if (!row || row.sound_on !== true || !row.last_seen_at) return false;
  const seen = Date.parse(row.last_seen_at);
  return Number.isFinite(seen) && nowMs - seen <= TV_ATTACHED_MS && seen - nowMs <= TV_ATTACHED_MS;
}

/** Whether a poll should be written down: the first, a sound change, a new watching device, or the last note older than TV_SEEN_EVERY_MS. */
export function tvSeenDue(
  row: { last_seen_at?: string | null; sound_on?: boolean | null; watcher_user_id?: string | null },
  sound: boolean,
  nowMs: number,
  watcher?: string,
): boolean {
  if ((row.sound_on === true) !== sound) return true;
  if (watcher && row.watcher_user_id !== watcher) return true;
  const seen = row.last_seen_at ? Date.parse(row.last_seen_at) : Number.NaN;
  return !Number.isFinite(seen) || nowMs - seen >= TV_SEEN_EVERY_MS;
}

/** The sounds a phone leaves to an attached TV: the room's, never a game's own (its slots, arcade and puzzle feedback, its clock). */
const ROOM_SOUND_PREFIXES = ["room.", "crowd.", "shared.tier.", "shared.celebrate", "shared.roundResults"] as const;
const ROOM_SOUNDS = new Set(["winner_drumroll", "winner_crash", "podium_fanfare", "round_won", "player_joined"]);
export function isRoomLevelSound(id: string, channel: string | undefined): boolean {
  if (channel === "music" || channel === "voice") return true;
  return ROOM_SOUNDS.has(id) || ROOM_SOUND_PREFIXES.some((p) => id.startsWith(p));
}

export type TvMoment =
  | "lobby"
  | "prepare"
  | "title"
  | "intro"
  | "live"
  | "reveal"
  | "round"
  | "standings"
  | "held"
  | "winner"
  | "podium";

/** The moment the TV shows for a view: one for each of the room's screens. */
export function tvMomentOf(view: Pick<TvView, "status" | "phase" | "finalHeld" | "roundScores" | "standings">): TvMoment {
  if (view.status === "waiting" || view.status === "countdown") return "lobby";
  if (view.status === "finished") return "podium";
  if (view.phase === "winner_reveal") return "winner";
  if (view.finalHeld) return "held";
  if (view.phase === "starting") return "prepare";
  if (view.phase === "round_title") return "title";
  if (view.phase === "intro") return "intro";
  if (view.phase === "puzzle") return "live";
  if (view.phase === "reveal") return "reveal";
  if (view.phase === "result" && view.roundScores) return "round";
  if (view.phase === "standings" && view.standings.length) return "standings";
  return "live";
}

/**
 * The bed each moment plays from the TV: the room's own screen beds (duel.$code.tsx's musicScreen), the intro's bed
 * (RoundIntro) and, in the live round, the game's round music (null here: useRoundMusic owns it).
 */
export const TV_BEDS: Record<TvMoment, string | null> = {
  lobby: "lobby_loop",
  prepare: "music_prepare",
  title: "music_round_title",
  intro: "intro_loop",
  live: null,
  reveal: "music_reveal",
  round: "standings_loop",
  standings: "standings_loop",
  held: "standings_loop",
  winner: "music_winner",
  podium: "podium_loop",
};

/** A key for a moment's showing: a new key is a new moment to hand over to (the same moment of the next round too). */
export function tvMomentKey(view: Pick<TvView, "round" | "phaseStartedAtMs">, moment: TvMoment): string {
  return `${moment}:${view.round}:${moment === "lobby" || moment === "podium" ? "" : (view.phaseStartedAtMs ?? "")}`;
}
