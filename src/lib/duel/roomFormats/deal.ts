/**
 * The formats' deal (stage 9 PR 1): what a format room deals at its start, from the room seed and its settings, on
 * its own salted seed (rules.ts SALT.deal), so a room with no format never comes here and deals exactly as
 * dealRoomRounds does today. Nothing calls this yet; the flows (PRs 2–5) store its answer in duel_secrets at the
 * start, as today's rounds are, and every phone sees only what each moment reveals.
 *
 * One deal of every game the format needs, in dealRoomRounds' seeded order, then sliced:
 *  - the veto's shown games (8, or every game the picks hold) and the rounds before the final come from them;
 *  - without the veto, the rounds before the final are the first ones dealt;
 *  - the underdog's three options are the next three, games no earlier round can use;
 *  - a room of two with the draft deals only its pool: seven since bans and picks (2 Jan 2027), six before (`roomPreDraft`);
 *  - a bigger room with the draft deals the games it bans and picks from, then the rounds it draws for itself;
 *  - the Mystery round is a seeded middle round.
 */
import { dealPinned } from "../dealEra";
import { dealRoomRounds, dealWithJoulz } from "../roomDeal";
import { clampRounds, eligibleCount, inRoomsEra, type RoomSettings } from "../roomSettings";
import type { RecentRounds } from "../selection";
import type { PuzzleType } from "../types";
import {
  DRAFT_POOL,
  DUEL_DRAFT_POOL,
  UNDERDOG_OPTIONS,
  formatAtStart,
  groupDraftPlan,
  hasExtra,
  roomDraftOn,
  roundsBeforeFinal,
  vetoShown,
  type DraftRev,
  type RoomFormat,
} from "./format";
import { SALT, knockoutRounds, mysteryRound } from "./rules";

export interface FormatDeal {
  /** The format as played with this many players (formatAtStart). */
  format: RoomFormat;
  /** The rounds the room plays (a knockout room's may be fewer than its setting). */
  rounds: number;
  /** The veto's shown games, or null without the veto. */
  vetoShown: PuzzleType[] | null;
  /** The rounds before the final when there is no veto (the veto's kept games fill them otherwise). */
  roundsBefore: PuzzleType[] | null;
  /** The underdog's three options, or null. */
  finalOptions: PuzzleType[] | null;
  /** The draft's pool (a room of two's, or the games a bigger room bans and picks from), or null. */
  draftPool: PuzzleType[] | null;
  /** A bigger room's draft: the most its bans take out, how many rounds it sets, and the rounds the room draws for itself. */
  group?: { bans: number; drafted: number; drawn: PuzzleType[] };
  /** The Mystery round (1-based), or null. */
  mystery: number | null;
}

/** The draft dealt now: bans and picks for any room, or the pool of six before them (the switch off, or the era pinned). */
export const draftRevNow = (): DraftRev => (roomDraftOn() && !dealPinned("roomPreDraft") ? 2 : 1);

export function dealFormat(
  room: RoomSettings,
  format: RoomFormat,
  options: { seed: number; players: number; recent?: RecentRounds },
): FormatDeal {
  return inRoomsEra(room, () => dealFormatRounds(room, format, options));
}

function dealFormatRounds(
  room: RoomSettings,
  format: RoomFormat,
  options: { seed: number; players: number; recent?: RecentRounds },
): FormatDeal {
  // Formats choose their own final (the veto, the underdog's three), so a room under the Joulz switch plays no Joulz game
  // in one until formats are switched on and Joe says how the two meet.
  const settings: RoomSettings = room.joulz === undefined ? room : { ...room, joulz: false };
  const draftRev = draftRevNow();
  const played = formatAtStart(format, options.players, draftRev);
  const seed = (options.seed ^ SALT.deal) >>> 0;
  const deal = (n: number) =>
    dealRoomRounds({ ...settings, rounds: n }, { seed, ...(options.recent ? { recent: options.recent } : {}) }).types;
  const eligible = eligibleCount(settings.picks, settings.joulz);

  const none = { vetoShown: null, roundsBefore: null, finalOptions: null, mystery: null };
  if (hasExtra(played, "draft") && draftRev === 2) {
    // As checkFormat counts them: no Joulz games. Past the 12 rounds a room may play, since most of these games are only shown.
    const games = eligibleCount(settings.picks, false);
    const draw = (n: number) =>
      dealWithJoulz({ ...settings, joulz: false }, n, { seed, ...(options.recent ? { recent: options.recent } : {}) }).types;
    if (options.players === 2) return { format: played, rounds: 3, ...none, draftPool: dealAll(draw, Math.min(DUEL_DRAFT_POOL, games)) };
    const set = clampRounds(settings.rounds, settings.picks, false);
    const rounds = played.mode === "knockout" ? knockoutRounds(options.players, set) : set;
    const plan = groupDraftPlan(rounds, games);
    const types = dealAll(draw, plan.shown + plan.drawn);
    return {
      format: played,
      rounds,
      ...none,
      draftPool: types.slice(0, plan.shown),
      group: { bans: plan.bans, drafted: plan.drafted, drawn: types.slice(plan.shown) },
    };
  }
  if (hasExtra(played, "draft")) {
    return {
      format: played,
      rounds: 3,
      vetoShown: null,
      roundsBefore: null,
      finalOptions: null,
      draftPool: deal(Math.min(DRAFT_POOL, eligible)),
      mystery: null,
    };
  }

  const rounds = played.mode === "knockout" ? knockoutRounds(options.players, clampRounds(settings.rounds, settings.picks, settings.joulz)) : clampRounds(settings.rounds, settings.picks, settings.joulz);
  const before = roundsBeforeFinal(played, rounds);
  const veto = hasExtra(played, "veto");
  const underdog = hasExtra(played, "underdog");
  const head = veto ? vetoShown(eligible) : before;
  const total = Math.min(eligible, head + (underdog ? UNDERDOG_OPTIONS : 0));
  const types = dealAll(deal, total);
  return {
    format: played,
    rounds,
    vetoShown: veto ? types.slice(0, head) : null,
    roundsBefore: veto ? null : types.slice(0, before),
    finalOptions: underdog ? types.slice(head, head + UNDERDOG_OPTIONS) : null,
    draftPool: null,
    mystery: hasExtra(played, "mystery") ? mysteryRound(rounds, options.seed) : null,
  };
}

/**
 * Up to `total` games with no repeats: dealRoomRounds never repeats a game within a room while its picks hold
 * others, and `total` never exceeds the picks' games (checkFormat refuses a format they can't fill).
 */
function dealAll(deal: (n: number) => PuzzleType[], total: number): PuzzleType[] {
  const types = deal(Math.max(0, total));
  return types.filter((t, i) => types.indexOf(t) === i);
}
