/**
 * Knockout rooms, shared half (stage 9 PR 4; docs/stage9-rooms-tournaments/README.md): what a knockout room's phones
 * read in `duels.format_state.knockout` and the rules both sides keep. Room formats are switched off
 * (ROOM_FORMATS_ON), so no live room has a knockout state.
 *
 * After each round the lowest round scores go out (`knockoutOut` in rules.ts: on the line, a live match's loser goes
 * first, then more time used,
 * then the room's seed). How many go out is spread so one player is left after the last round (`knockoutDrops`,
 * worked out from the players still in, so a player leaving never strands the room). Out players stay as watchers:
 * results, standings and chat, no rounds. Final places come from the shared ranking (ranking.ts): the later round
 * out first, then that round's score, then the total and the tie-break time.
 */
import { matchAhead, type LiveVerdict } from "../roundRank";
import { knockoutDrops } from "./rules";

export interface KnockoutOut {
  slot: number;
  /** The round they went out in. */
  round: number;
}

export interface KnockoutState {
  /** Everyone knocked out so far, in the order they went (each round's lowest first). */
  out: KnockoutOut[];
}

/** A room's knockout state, or null (read defensively: format_state is jsonb). */
export function knockoutStateOf(formatState: unknown): KnockoutState | null {
  const k = (formatState as { knockout?: { out?: unknown } } | null | undefined)?.knockout;
  if (!k) return null;
  const out = Array.isArray(k.out)
    ? (k.out as KnockoutOut[]).filter((o) => typeof o?.slot === "number" && typeof o?.round === "number")
    : [];
  return { out };
}

/** Slot → the round they went out in (standings' `knockout`). */
export function knockoutOutMap(state: KnockoutState | null): Map<number, number> | undefined {
  return state ? new Map(state.out.map((o) => [o.slot, o.round])) : undefined;
}

/** True when `slot` has been knocked out (by the end of `round`, when given). */
export function isKnockedOut(state: KnockoutState | null, slot: number, round = Infinity): boolean {
  return !!state?.out.some((o) => o.slot === slot && o.round <= round);
}

/** How many go out in `round`, from the players still in when it starts (the round title's line). */
export function knockoutDropsFor(stillIn: number, round: number, roundCount: number): number {
  return knockoutDrops(stillIn, roundCount - round + 1);
}

/** The round title's line: "2 players knocked out this round" (Joe's answer to question 9). */
export function knockoutTitleLine(drops: number): string | null {
  if (drops <= 0) return null;
  return `${drops} ${drops === 1 ? "player" : "players"} knocked out this round`;
}

/** The players still in a knockout room's rounds (every player in any other room): who a round's intro waits for. */
export function stillInPlayers<P extends { player_slot: number }>(players: readonly P[], formatState: unknown): P[] {
  const state = knockoutStateOf(formatState);
  return state ? players.filter((p) => !isKnockedOut(state, p.player_slot)) : [...players];
}

/** A room's knockout list for `standings()` (undefined for every room that isn't a knockout room). */
export function roomKnockout(room: { format_state?: unknown } | null | undefined): Map<number, number> | undefined {
  return knockoutOutMap(knockoutStateOf(room?.format_state));
}

export interface KnockoutRow {
  slot: number;
  name: string;
  /** This round's score (0 for no answer). */
  score: number;
  /** The room total through this round. */
  total: number;
  /** Time used this round, ms (the round's clock for no answer): the drop line's tie-break. */
  timeMs: number;
  /** A live round: how their own match ended, which breaks a tie before the time does. */
  match?: LiveVerdict | null;
}

const listOf = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/**
 * The tie on the drop line, in one sentence, or null: "Sam and Priya were level on 80 points. Sam used less time and
 * stays." When their times are level too, the room's draw (its seed) settled it. In a live round their own match comes first:
 * "Sam won their match and stays."
 */
export function knockoutTieLine(stayed: readonly KnockoutRow[], went: readonly KnockoutRow[]): string | null {
  const lastIn = stayed[stayed.length - 1];
  const firstOut = went[0];
  if (!lastIn || !firstOut || lastIn.score !== firstOut.score) return null;
  const points = `${lastIn.score} ${lastIn.score === 1 ? "point" : "points"}`;
  const split = matchAhead(lastIn.match, firstOut.match) > 0;
  // Level on the score and, when their matches don't split them, level on those too: what the line itself turned on.
  const onLine = (r: KnockoutRow) => r.score === lastIn.score && (split || matchAhead(r.match, lastIn.match) === 0);
  const kept = stayed.filter(onLine);
  const gone = went.filter(onLine);
  const level = `${listOf([...kept, ...gone].map((r) => r.name))} were level on ${points}.`;
  if (split) {
    const won = lastIn.match === "win";
    const who = won ? kept : gone;
    const does = won ? (who.length === 1 ? "stays" : "stay") : who.length === 1 ? "goes out" : "go out";
    return `${level} ${listOf(who.map((r) => r.name))} ${won ? "won" : "lost"} their ${who.length === 1 ? "match" : "matches"} and ${does}.`;
  }
  const byTime = kept.every((k) => gone.every((w) => k.timeMs < w.timeMs));
  const names = listOf(kept.map((r) => r.name));
  return `${level} ${
    byTime ? `${names} used less time and ${kept.length === 1 ? "stays" : "stay"}.` : `The room’s draw kept ${names}.`
  }`;
}
